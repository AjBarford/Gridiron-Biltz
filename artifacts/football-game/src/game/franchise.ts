// FRANCHISE MODE — 2026 Season Simulation
// ─────────────────────────────────────────────────────────────────────────────
// Pure data + functions for a single-season Franchise Mode:
//   • Division/conference layout derived from TEAMS array order (4 per div).
//   • Schedule generator: 17 regular-season weeks. Within-conference round-
//     robin (15 weeks × 8 games) + 2 cross-conference random pairings.
//   • Sim engine: ratings-based with home-field bump + coach mods + RNG.
//   • Standings, tiebreakers (W%/PD), 7-seed AFC + NFC playoff bracket.
//   • All state JSON-serializable for localStorage persistence.
// No canvas / React / engine imports — GameEngine drives the UI on top.
// ─────────────────────────────────────────────────────────────────────────────

import { TEAMS } from './teams';
import { ROSTER_DB_2026, getStarter, type RatedPlayer, type Position, type Archetype, type CoachingStaff } from './roster2026';

// ── Last season's Big Game champion (alt-universe 2025 result) ────────────
// Used by Franchise Hub "Defending champ" card before any history is built.
export const PRIOR_CHAMPION_2025_ABBR = 'SEA'; // Seattle Seahawks won The Pixel Bowl, February 2026

// ── Division / conference layout ────────────────────────────────────────────
export const DIVISION_NAMES = [
  'AFC East', 'AFC North', 'AFC South', 'AFC West',
  'NFC East', 'NFC North', 'NFC South', 'NFC West',
] as const;
export const CONFERENCE_NAMES = ['AFC', 'NFC'] as const;

export const divIdxOf       = (teamIdx: number): number => Math.floor(teamIdx / 4);
export const confIdxOf      = (teamIdx: number): number => Math.floor(teamIdx / 16);
export const divisionTeams  = (divIdx: number): number[] =>
  [divIdx * 4, divIdx * 4 + 1, divIdx * 4 + 2, divIdx * 4 + 3];
export const conferenceTeams = (confIdx: number): number[] => {
  const out: number[] = [];
  for (let i = confIdx * 16; i < confIdx * 16 + 16; i++) out.push(i);
  return out;
};

// ── Types ───────────────────────────────────────────────────────────────────
export interface Matchup {
  week: number;          // 1..17 regular, 18=WC, 19=Div, 20=Conf, 21=SB
  homeIdx: number;
  awayIdx: number;
  homeScore: number | null;
  awayScore: number | null;
  played: boolean;
  // Playoff metadata (only set on playoff matchups)
  round?: 'WC' | 'DIV' | 'CONF' | 'SB';
  conference?: 0 | 1;    // 0=AFC, 1=NFC; SB has no conference
}

export interface SeasonRecord {
  season: number;
  champion: number;
  runnerUp: number;
  userTeamIdx: number;
  userRecord: string;     // e.g. "11-6"
  userMadePlayoffs: boolean;
  userWonChampionship: boolean;
}

/** Per-player season-cumulative stat line. */
export interface SeasonStat {
  games: number;
  passYds: number; passTD: number; passInt: number;
  rushYds: number; rushTD: number;
  rec: number; recYds: number; recTD: number;
  sacks: number; ints: number; tackles: number;
  fgMade: number; fgAtt: number;
  // ── Extended (optional, populated where tracked) ──────────────────────
  passAtt?: number; passCmp?: number; rushAtt?: number; recTgt?: number;
  tfl?: number; pbu?: number; ff?: number;
  xpMade?: number; xpAtt?: number; fgLong?: number;
  fumbles?: number; fumLost?: number;
}

/** One season's stat line stored in history (includes which season + team). */
export interface SeasonStatEntry {
  season: number;
  abbr: string;
  stat: SeasonStat;
}

/** A single game stat entry in a player's game-by-game log. */
export interface PlayerGameLog {
  week: number;
  season: number;
  oppAbbr: string;
  isHome: boolean;
  won: boolean;
  teamScore: number;
  oppScore: number;
  stat: SeasonStat;
}

export function emptyStat(): SeasonStat {
  return { games: 0, passYds: 0, passTD: 0, passInt: 0, rushYds: 0, rushTD: 0,
    rec: 0, recYds: 0, recTD: 0, sacks: 0, ints: 0, tackles: 0, fgMade: 0, fgAtt: 0 };
}

/** A single record-book entry (e.g. "Most passing yards in a season"). */
export interface StatRecord {
  /** Human-readable label. */
  label: string;
  /** Stat category key matching SeasonStat fields. */
  stat: keyof SeasonStat;
  playerName: string;
  teamAbbr: string;
  season: number;
  value: number;
}

/** Hall of Fame inductee — automatically nominated when career thresholds met. */
export interface HallOfFameEntry {
  playerName: string;
  pos: string;
  teamAbbr: string;
  inductionSeason: number;
  /** Reason for induction (e.g. "3× Champion", "12,000+ Career Pass Yards"). */
  reason: string;
  /** Career seasons played. */
  seasons: number;
}

/** Award category names handed out at season end. */
export type AwardName =
  | 'MVP'
  | 'Offensive Player of the Year'
  | 'Defensive Player of the Year'
  | 'Offensive Rookie of the Year'
  | 'Defensive Rookie of the Year'
  | 'Pixel Bowl MVP'
  | 'Offensive Rookie of the Year'
  | 'Defensive Rookie of the Year'
  | 'Coach of the Year';

/** A single seasonal award — stored in fr.awards[] and surfaced on player cards. */
export interface AwardEntry {
  season: number;
  award: AwardName;
  playerName: string;
  pos: string;
  teamAbbr: string;
  /** Short stat summary for display, e.g. "4,820 yds · 38 TD". */
  statLine: string;
}

/** Salary cap per season (millions). NFL-modeled figure. */
export const SALARY_CAP_M = 255;

/** Compute the user team's current total cap hit (FA signings only, as a proxy). */
export function computeCapHit(fr: FranchiseState): number {
  const abbr = TEAMS[fr.userTeamIdx]?.abbr ?? '';
  const signings = fr.signings[abbr] ?? [];
  // Each signed player contributes their estimated salary based on OVR
  return signings.reduce((sum, p) => {
    const salaryM = +(((p.ovr - 65) * 0.7 + 2).toFixed(1));
    return sum + Math.max(0.5, salaryM);
  }, 0);
}

/** Remaining cap space for the user's team (millions). Negative = over the cap. */
export function capSpaceRemaining(fr: FranchiseState): number {
  return SALARY_CAP_M - computeCapHit(fr);
}

/** Check if signing a FA would put the user over the cap. */
export function canAffordFA(fr: FranchiseState, faIdx: number): boolean {
  const fa = fr.freeAgents[faIdx];
  if (!fa) return false;
  const cm = fr.staffProfile?.attributes.capManagement ?? 70;
  const discount = Math.max(0, (cm - 70) / 145);
  const effectiveCost = fa.salaryM * (1 - discount);
  return capSpaceRemaining(fr) >= effectiveCost;
}

/** Free-agent pool entry: a RatedPlayer plus an asking salary (visual only). */
export interface FreeAgent {
  player: RatedPlayer;
  /** Asking annual salary in millions. */
  salaryM: number;
  /** True once a team has signed them. */
  signed: boolean;
  signedTeamIdx?: number;
  // --- New Advanced Logic Fields ---
  demandedYears: number;
  loyaltyModifier: number; // 0.8 (money first) to 1.2 (wants to win championships)
  marketInterest: number;  // Tracks how many teams are actively bidding to optimize CPU speed
}

export type PersonalityTrait = 'Mercenary' | 'Loyalist' | 'Leader' | 'Diva' | 'Workhorse';
export type TeamArchetype = 'Contender' | 'Rebuilding' | 'Treadmill' | 'AllIn';

/** Evaluates the team's context to determine how it manages its roster */
export function determineTeamArchetype(teamIdx: number, fr: FranchiseState): TeamArchetype {
  const team = TEAMS[teamIdx];
  if (!team) return 'Treadmill';

  const standings = fr.history.filter(h => h.champion === teamIdx || h.runnerUp === teamIdx).length;
  const rating = teamRating(teamIdx, fr); // Accurate roster valuation [cite: 873]

  if (rating > 84) return standings > 0 ? 'AllIn' : 'Contender';
  if (rating < 73) return 'Rebuilding';
  return 'Treadmill';
}

/** * HIGH FREQUENCY CPU FREE AGENCY LOGIC
 * Replaces broken, random signings with real-life evaluation matrix 
 */
export function runCpuFreeAgencyStep(fr: FranchiseState): void {
  if (!fr.freeAgents || fr.freeAgents.length === 0) return;

  for (let teamIdx = 0; teamIdx < TEAMS.length; teamIdx++) {
    if (teamIdx === fr.userTeamIdx) continue; // Let the human user think

    const team = TEAMS[teamIdx]!;
    const archetype = fr.teamArchetypes?.[team.abbr] || determineTeamArchetype(teamIdx, fr);
    const budgetRemaining = SALARY_CAP_M - (fr.capHits?.[team.abbr] ?? 60); // Real time cap visibility [cite: 40, 823]

    if (budgetRemaining < 5.0) continue; // Avoid hitting hard caps

    // Sort free agents by top true positional team needs [cite: 642]
    const viableTargets = fr.freeAgents
      .map((fa, idx) => ({ fa, idx }))
      .filter(item => !item.fa.signed && item.fa.salaryM <= budgetRemaining)
      .sort((a, b) => {
        const needA = teamNeedScore(teamIdx, a.fa.player.pos, fr); // Prioritize positional vacancies [cite: 642]
        const needB = teamNeedScore(teamIdx, b.fa.player.pos, fr);
        return (b.fa.player.ovr * 0.6 + needB * 0.4) - (a.fa.player.ovr * 0.6 + needA * 0.4);
      });

    const target = viableTargets[0];
    if (target && target.fa.player.ovr > 70) {
      // Personality and Archetype Compatibility Check
      const trait = fr.playerPersonalities?.[`${team.abbr}|${target.fa.player.num}`] || 'Workhorse';
      let interestBonus = 1.0;

      if (archetype === 'Rebuilding' && trait === 'Mercenary') interestBonus = 0.7; // Elites avoid bad teams
      if (archetype === 'AllIn' && target.fa.player.ovr > 85) interestBonus = 1.3;     // Contenders overpay for rings

      if (Math.random() * interestBonus > 0.45) {
        // Execute cleanly with zero mutation errors
        target.fa.signed = true;
        target.fa.signedTeamIdx = teamIdx;
        if (!fr.signings[team.abbr]) fr.signings[team.abbr] = [];
        fr.signings[team.abbr].push(target.fa.player);

        fr.capHits = fr.capHits || {};
        fr.capHits[team.abbr] = (fr.capHits[team.abbr] ?? 60) + target.fa.salaryM;

        pushFeed(fr, `🏈 ${team.abbr} signed star FA ${target.fa.player.name} (${target.fa.player.pos}) for $${target.fa.salaryM}M`); // Concise retro ticker [cite: 60]
        break; // Process next team sequentially to completely clear main-thread lag
      }
    }
  }
}

/** * Calculates the exact economic cost of the Franchise Tag for a given position.
 * Takes the average value of the top 5 highest-rated players at that position.
 */
export function calculateFranchiseTagValue(pos: string, fr: FranchiseState): number {
  let totalSalary = 0;
  let count = 0;

  // Scans all teams to find current premium standard salaries [cite: 43]
  for (const team of TEAMS) {
    const signedPlayers = fr.signings[team.abbr] ?? [];
    const matchingPos = signedPlayers.filter(p => p.pos === pos).sort((a, b) => b.ovr - a.ovr);

    for (let i = 0; i < Math.min(2, matchingPos.length); i++) {
      const p = matchingPos[i]!;
      const inferredSalary = +(((p.ovr - 65) * 0.75 + 4).toFixed(1)); // Higher floor curve for elite tiers
      totalSalary += Math.max(1.0, inferredSalary);
      count++;
    }
  }

  const average = count > 0 ? totalSalary / count : 12.5;
  return +average.toFixed(1);
}

/** Executes a Franchise Tag application from a team front office */
export function applyFranchiseTag(teamAbbr: string, playerKey: string, fr: FranchiseState): boolean {
  fr.franchiseTagsUsed = fr.franchiseTagsUsed || {};

  if (fr.franchiseTagsUsed[teamAbbr]) {
    pushFeed(fr, `⚠️ ${teamAbbr} already used their Franchise Tag this season.`);
    return false;
  }

  const parts = playerKey.split('|');
  const pos = parts[2] ?? 'QB';
  const cost = calculateFranchiseTagValue(pos, fr);

  const currentCap = fr.capHits?.[teamAbbr] ?? 0;
  if (currentCap + cost > SALARY_CAP_M) {
    pushFeed(fr, `⚠️ Tagging failed: Insufficient salary cap space.`);
    return false;
  }

  fr.franchiseTagsUsed[teamAbbr] = playerKey;
  fr.capHits = fr.capHits || {};
  fr.capHits[teamAbbr] = currentCap + cost;

  pushFeed(fr, `🔒 ${teamAbbr} placed the Franchise Tag on ${parts[1]} ($${cost}M).`);
  return true;
}

// ── Franchise role / era types (imported by GameEngine + saveSlots) ──────────
export type FranchiseRole = 'owner' | 'gm' | 'coach' | 'march_to_october';
export type WeeklyFocus =
  | 'balanced'
  | 'run_stop'        // +5 run-defense this week
  | 'pass_rush'       // +5 DL pass-rush pressure
  | 'red_zone'        // +5 red-zone TD conversion
  | 'cover_2'         // +5 coverage / INT rate
  | 'tempo'           // +5 offensive pace (faster plays)
  | 'power_run';      // +5 run-offense YPC

export interface FranchiseState {
  /** Format version — bump when shape changes so old saves are dropped. */
  v: 3;
  season: number;                 // 2026, 2027, ...
  week: number;                   // 1..21 (1-17 reg, 18-21 playoff)
  userTeamIdx: number;
  schedule: Matchup[];            // regular-season games
  playoffs: Matchup[];            // grows as bracket plays out
  champion: number | null;        // teamIdx of SB winner (null until done)
  runnerUp: number | null;
  history: SeasonRecord[];
  /** Recent results / notifications — newest first, capped at 8. */
  feed: string[];
  /** Per-player season-cumulative stats. Key = `${abbr}|${num}|${pos}`. */
  seasonStats: Record<string, SeasonStat>;
  /** Historical stat archive — one SeasonStatEntry per completed season per player.
   *  Key = playerKey (`${abbr}|${num}|${pos}`), value = array newest-first after sort. */
  seasonStatHistory?: Record<string, SeasonStatEntry[]>;
  /** Free-agent market for the current season. */
  freeAgents: FreeAgent[];
  /** Per-team list of FAs the user (or CPU) has signed this season.
   *  Adds a small rating boost via teamRating(). */
  signings: Record<string, RatedPlayer[]>;
  /** Defending champion abbr (carried into next season). */
  defendingChampAbbr: string;
  /** Optional: rookie draft class (lazy-generated after The Big Game). */
  draftClass?: DraftClass;
  /** Optional: user-edited custom prospects (override draftClass.prospects when set). */
  customDraftClass?: Prospect[];

  // ── Era & Role (added v2.1 — optional so old saves migrate gracefully) ──
  /** Era ID — defaults to 'modern'. */
  eraId?: string;
  /** User role — defaults to 'coach'. */
  role?: FranchiseRole;
  /** Weekly gameplan focus — bonus applied during the user's game this week. */
  weeklyFocus?: WeeklyFocus;
  /** Owner mode: budget in millions (starts at $200M). */
  budget?: number;
  /** Hot Seat: set true when `evaluateHotSeat` fires the user at season end. */
  fired?: boolean;
  /** Owner mode: stadium rating 1-100 (affects home field bonus in sim). */
  stadiumRating?: number;
  /** Coach mode: training boost applied to position group this week (abbr like 'WR'). */
  trainingBoost?: string;
  /** GM mode: pending trade offers from CPU teams. */
  tradeOffers?: TradeOffer[];
  /** Completed user-initiated trades — applied to ROSTER_DB_2026 on hub visit. */
  completedTrades?: CompletedTrade[];
  /** Slot this save occupies (0-5) — used for save/load UI. */
  slotNum?: number;
  /** User-visible save label. */
  displayName?: string;
  /** True once the user has visited the coaching carousel before the draft. */
  coachingCarouselDone?: boolean;
  /** Per-save coaching overrides — applied on top of ROSTER_DB_2026 defaults. */
  userCoaching?: Partial<CoachingStaff>;
  /** Staff Identity System — locked in at franchise creation (custom or inherited). */
  staffProfile?: import('./staffProfile').StaffProfile;
  /** Active player injuries. Key = `${abbr}|${num}|${pos}`. */
  injuries?: Array<{ playerKey: string; weeksOut: number; severity: 'minor' | 'major' }>;
  /** Per-player fatigue (0=fresh, 100=exhausted). Key = `${abbr}|${num}|${pos}`. */
  fatigue?: Record<string, number>;
  /** Injury Reserve (IR) slots — players on IR don't count toward the active 53-man roster.
   *  Teams may have up to 8 IR slots. A player on IR misses at least 4 weeks. */
  irSlots?: Array<{
    playerKey: string;  // `${abbr}|${num}|${pos}`
    name: string;
    pos: string;
    ovr: number;
    weeksRemaining: number;
    /** true = designated for return (max 1 per team per season) */
    designatedReturn?: boolean;
  }>;
  /** Per-team salary cap tracking (millions). Cap is $255M/season.
   *  Key = team abbr. Populated when the user manages the salary. */
  capHits?: Record<string, number>;
  /** Franchise facility upgrade levels (1–5 each). */
  facilitiesTraining?: number;
  facilitiesMedical?: number;
  facilitiesScouting?: number;
  facilitiesStadium?: number;
  /** Gridiron Coins — shared currency for franchise upgrades, earned by wins / awards / milestones. */
  gridironCoins?: number;
  /** Hall of Fame tracker — players with outstanding cumulative stats get inducted. */
  hallOfFame?: HallOfFameEntry[];
  /** Season-best stat records for each category. Updated after every sim game. */
  seasonRecords?: StatRecord[];
  /** Fan engagement meter (0-100, starts 50). +3 on user wins, -2 on losses. */
  fanEngagement?: number;
  /** Seasonal awards (MVP, OPOY, DPOY, etc.) — appended after each season end. */
  awards?: AwardEntry[];
  /** Per-team morale (0-100). Affects sim output by up to ±2 pts. Default 70. */
  teamMorale?: Record<string, number>;
  /** Win/loss streak per team. Key = teamIdx as string. +N = win streak, -N = loss streak. */
  teamStreaks?: Record<string, number>;
  /** Per-team chemistry (0-100). Affects depth/bench performance. Default 70. */
  teamChemistry?: Record<string, number>;
  franchiseTagsUsed?: Record<string, string>; // Maps teamAbbr -> playerKey
  teamArchetypes?: Record<string, TeamArchetype>; // Behavior profiles for front offices
  playerPersonalities?: Record<string, PersonalityTrait>; // Behavior profiles for athletes
  /** Draft picks owed in pending/future trades. */
  draftPicksOwed?: DraftPickObligation[];
  /** User-customised depth chart slot order.
   *  Key = `${abbr}|${posGroup}` (e.g. "NYG|QB").
   *  Value = ordered array of playerKeys `${num}|${name}` — starter at index 0. */
  depthChartOrder?: Record<string, string[]>;
  /** Game-by-game stat logs for each player.
   *  Key = playerKey (`${abbr}|${num}|${pos}`), value = array newest-first. */
  playerGameLogs?: Record<string, PlayerGameLog[]>;
  /** Coordinator overrides per team — extends CoachingStaff ocName/dcName.
   *  Key = teamAbbr. Stores name + aggressiveness for OC, DC, STC. */
  coordinatorOverrides?: Record<string, {
    ocName?: string; ocAggr?: number;
    dcName?: string; dcAggr?: number;
    stcName?: string; stcAggr?: number;
  }>;
}

export interface CompletedTrade {
  fromAbbr: string;
  toAbbr: string;
  playerNum: number;
  playerPos: string;
  playerName: string;
  playerOvr: number;
}

/** A draft pick owed as part of a trade deal. */
export interface DraftPickObligation {
  fromAbbr: string;   // team giving the pick
  toAbbr: string;     // team receiving the pick
  round: 1 | 2 | 3;
  season: number;
  used?: boolean;
}

export interface TradeOffer {
  id: string;
  fromTeamIdx: number;
  /** Player(s) the CPU is offering (RatedPlayer-like summaries). */
  offering: { name: string; pos: string; ovr: number }[];
  /** Player(s) the CPU wants from the user. */
  requesting: { name: string; pos: string; ovr: number }[];
  /** Overall value delta from user's perspective (positive = good deal). */
  valueDelta: number;
  expires: number;   // week number after which the offer lapses
}

export interface TeamStanding {
  teamIdx: number;
  wins: number;
  losses: number;
  ties: number;
  pf: number;             // points for
  pa: number;             // points against
  divWins: number; divLosses: number; divTies: number;
  confWins: number; confLosses: number; confTies: number;
  // Part 25 — enhanced standings columns
  homeWins: number; homeLosses: number; homeTies: number;
  awayWins: number; awayLosses: number; awayTies: number;
  /** Last 5 game results: 1=W, 0=T, -1=L, newest first. */
  last5: number[];
}

// ── Schedule generation ─────────────────────────────────────────────────────
/** Standard circle-method round-robin for an even number of teams.
 *  Returns rounds[r] = [[teamA, teamB], ...] of n/2 matchups per round. */
function roundRobin(teams: number[]): number[][][] {
  const n = teams.length;
  const arr = teams.slice();
  const rounds: number[][][] = [];
  for (let r = 0; r < n - 1; r++) {
    const round: number[][] = [];
    for (let i = 0; i < n / 2; i++) round.push([arr[i], arr[n - 1 - i]]);
    rounds.push(round);
    // Rotate: keep arr[0] fixed, rotate the rest by one position
    const last = arr.pop()!;
    arr.splice(1, 0, last);
  }
  return rounds;
}

/** Fisher-Yates shuffle (mutates + returns). */
function shuffle<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Generate a 17-week regular-season schedule for all 32 teams.
 *  Weeks 1-15: in-conference round-robin (each conf plays its own round-robin).
 *  Weeks 16-17: random cross-conference pairings (AFC team vs NFC team). */
export function generateSchedule(): Matchup[] {
  const out: Matchup[] = [];
  const afc = conferenceTeams(0);
  const nfc = conferenceTeams(1);

  // Within-conference round-robin → 15 weeks
  const afcRounds = roundRobin(afc);
  const nfcRounds = roundRobin(nfc);
  for (let r = 0; r < 15; r++) {
    const week = r + 1;
    for (const [a, b] of afcRounds[r]!) {
      // Alternate home/away by round to balance
      const homeFirst = (a + r) % 2 === 0;
      out.push({ week, homeIdx: homeFirst ? a : b, awayIdx: homeFirst ? b : a, homeScore: null, awayScore: null, played: false });
    }
    for (const [a, b] of nfcRounds[r]!) {
      const homeFirst = (a + r) % 2 === 0;
      out.push({ week, homeIdx: homeFirst ? a : b, awayIdx: homeFirst ? b : a, homeScore: null, awayScore: null, played: false });
    }
  }

  // Weeks 16-17: cross-conference random pairings (each team plays 2 cross-conf games)
  for (let w = 0; w < 2; w++) {
    const week = 16 + w;
    const afcShuf = shuffle(afc.slice());
    const nfcShuf = shuffle(nfc.slice());
    for (let i = 0; i < 16; i++) {
      const a = afcShuf[i]!, n = nfcShuf[i]!;
      // Alternate home each week
      const afcAtHome = (i + w) % 2 === 0;
      out.push({
        week,
        homeIdx: afcAtHome ? a : n,
        awayIdx: afcAtHome ? n : a,
        homeScore: null, awayScore: null, played: false,
      });
    }
  }
  return out;
}



// ── Sim engine ──────────────────────────────────────────────────────────────
/** Composite team rating 0-99 built from positional group averages.
 *
 *  Weighting:
 *    40% — top-22 depth average (baseline talent)
 *    20% — OL group avg (LT/LG/C/RG/RT) — protection & run lanes
 *    15% — WR/TE target quality — QB efficiency support
 *    15% — defensive front (DL + LBs) — run/pass rush control
 *    10% — secondary (CB/FS/SS) — pass coverage
 *
 *  Plus a small coach bump (gameAdjustment / hcAggressiveness).
 *  Optionally augmented with FA signings from the franchise save.
 *  Injured starters are excluded from rating pools.
 */
export function teamRating(teamIdx: number, fr?: FranchiseState | null): number {
  const team = TEAMS[teamIdx];
  if (!team) return 75;

  const db = ROSTER_DB_2026[team.abbr];
  if (!db) return 75;

  // ==========================================================================
  // SECTION 1: ROSTER ASSEMBLY & INJURY PRUNING
  // ==========================================================================
  const baseRoster = db.players.slice();
  if (fr) {
    const signed = fr.signings[team.abbr] ?? [];
    for (const p of signed) baseRoster.push(p);
  }

  const injuredKeys = new Set((fr?.injuries ?? []).map(i => i.playerKey));
  const irKeys = new Set((fr?.irSlots ?? []).map(s => s.playerKey));

  const available = baseRoster.filter(p => {
    const key = `${team.abbr}|${p.num}|${p.pos}`;
    return !injuredKeys.has(key) && !irKeys.has(key);
  });

  // Structural extraction lookups
  const getPosRating = (pos: string, depthRank: number, fallback = 65): number => {
    const sorted = available.filter(p => p.pos === pos).sort((a, b) => b.ovr - a.ovr);
    return sorted[depthRank - 1]?.ovr ?? fallback;
  };

  const getGroupAvg = (positions: string[], n: number, fallback = 65): number => {
    const matches = available
      .filter(p => positions.includes(p.pos))
      .sort((a, b) => b.ovr - a.ovr)
      .slice(0, n);
    return matches.length ? matches.reduce((s, p) => s + p.ovr, 0) / matches.length : fallback;
  };

  // ==========================================================================
  // SECTION 2: THE PASSER ENGINE (QB IMPACT)
  // ==========================================================================
  const qb1 = getPosRating('QB', 1, 68);
  const qb2 = getPosRating('QB', 2, 58);
  // Elite QB1 heavily drives performance; a terrible backup tanks readiness if forced in
  const qbRating = (qb1 * 0.92) + (qb2 * 0.08);

  // ==========================================================================
  // SECTION 3: TRENCH WARFARE MAPPING (OFFENSIVE LINE)
  // ==========================================================================
  const lt = getPosRating('LT', 1, 66);
  const rt = getPosRating('RT', 1, 66);
  const c  = getPosRating('C', 1, 66);
  const lg = getPosRating('LG', 1, 64);
  const rg = getPosRating('RG', 1, 64);
  // Tackles receive a premium weight due to edge rusher isolation in the modern NFL
  const olRating = (lt * 0.32) + (rt * 0.26) + (c * 0.18) + (lg * 0.12) + (rg * 0.12);

  // ==========================================================================
  // SECTION 4: SKILL WEAPONRY EVALUATION (WR/TE/RB)
  // ==========================================================================
  const wr1 = getPosRating('WR', 1, 68);
  const wr2 = getPosRating('WR', 2, 65);
  const wr3 = getPosRating('WR', 3, 60); // Essential slot target evaluation
  const te1 = getPosRating('TE', 1, 65);
  const rb1 = getPosRating('RB', 1, 68);
  const weaponsRating = (wr1 * 0.35) + (wr2 * 0.23) + (wr3 * 0.14) + (te1 * 0.18) + (rb1 * 0.10);

  // ==========================================================================
  // SECTION 5: DEFENSIVE FRONT & SCHEME SCHEDULING
  // ==========================================================================
  const BASE_34_TEAMS = new Set(['PIT', 'BAL', 'NE', 'MIA', 'LAR', 'DEN', 'LAC', 'ARI', 'GB']);
  const is34Scheme = BASE_34_TEAMS.has(team.abbr);
  let dFrontRating = 0;

  if (is34Scheme) {
    const dt = getPosRating('DT', 1, 66);
    const deAvg = getGroupAvg(['LE', 'RE'], 2, 66);
    const ilbAvg = getGroupAvg(['MLB'], 2, 64);
    const olbAvg = getGroupAvg(['OLB'], 2, 68); // Outboard edge pass rushers
    dFrontRating = (dt * 0.12) + (deAvg * 0.24) + (ilbAvg * 0.24) + (olbAvg * 0.40);
  } else {
    const dtAvg = getGroupAvg(['DT'], 2, 66);
    const deAvg = getGroupAvg(['LE', 'RE'], 2, 68);
    const lbAvg = getGroupAvg(['MLB', 'OLB'], 3, 66);
    dFrontRating = (dtAvg * 0.28) + (deAvg * 0.42) + (lbAvg * 0.30);
  }

  // Secondary Coverage Mechanics
  const cb1 = getPosRating('CB', 1, 68);
  const cb2 = getPosRating('CB', 2, 65);
  const cb3 = getPosRating('CB', 3, 60); // Nickel cornerback utility
  const fs = getPosRating('FS', 1, 66);
  const ss = getPosRating('SS', 1, 66);
  const secRating = (cb1 * 0.32) + (cb2 * 0.24) + (cb3 * 0.14) + (fs * 0.15) + (ss * 0.15);

  // ==========================================================================
  // SECTION 6: INTANGIBLES, MORALE & COACHING ADJUSTMENTS
  // ==========================================================================
  const depthAvg = (() => {
    const top = available.slice().sort((a, b) => b.ovr - a.ovr).slice(0, Math.min(22, available.length));
    return top.length ? top.reduce((s, p) => s + p.ovr, 0) / top.length : 68;
  })();

  const coach = db.coaching;
  const coachBoost = ((coach.gameAdjustment ?? 75) - 75) * 0.06; 

  const morale = fr?.teamMorale?.[team.abbr] ?? 70;
  const moraleBoost = (morale - 70) * 0.05; 

  // ==========================================================================
  // SECTION 7: POSITION WEIGHT MATRIX SYNTHESIS
  // ==========================================================================
  const composite = 
    (qbRating * 0.26) +       
    (depthAvg * 0.18) +       
    (olRating * 0.16) +       
    (weaponsRating * 0.13) +  
    (dFrontRating * 0.14) +   
    (secRating * 0.13);       

  return Math.min(99, Math.max(45, composite + coachBoost + moraleBoost));
}

// ── Per-player stat sim ─────────────────────────────────────────────────────

/**
 * Pick the highest-OVR active starter at a position; accounting for injury status.
 */
export function topAt(abbr: string, pos: string, fr?: FranchiseState | null): RatedPlayer | null {
  const db = ROSTER_DB_2026[abbr];
  if (!db) return null;

  const injuredKeys = new Set((fr?.injuries ?? []).map(i => i.playerKey));
  const irKeys = new Set((fr?.irSlots ?? []).map(s => s.playerKey));

  const matches = db.players.filter(p => {
    if (p.pos !== pos) return false;
    const key = `${abbr}|${p.num}|${p.pos}`;
    return !injuredKeys.has(key) && !irKeys.has(key);
  });

  if (!matches.length) return null;
  return matches.slice().sort((a, b) => b.ovr - a.ovr)[0]!;
}

/**
 * Pick top-N active players by OVR at a position.
 */
export function topNAt(abbr: string, pos: string, n: number, fr?: FranchiseState | null): RatedPlayer[] {
  const db = ROSTER_DB_2026[abbr];
  if (!db) return [];

  const injuredKeys = new Set((fr?.injuries ?? []).map(i => i.playerKey));
  const irKeys = new Set((fr?.irSlots ?? []).map(s => s.playerKey));

  return db.players
    .filter(p => {
      if (p.pos !== pos) return false;
      const key = `${abbr}|${p.num}|${p.pos}`;
      return !injuredKeys.has(key) && !irKeys.has(key);
    })
    .sort((a, b) => b.ovr - a.ovr)
    .slice(0, n);
}

const playerKey = (abbr: string, p: RatedPlayer) => `${abbr}|${p.num}|${p.pos}`;

function addStat(fr: FranchiseState, abbr: string, p: RatedPlayer, partial: Partial<SeasonStat>) {
  const k = playerKey(abbr, p);
  if (!fr.seasonStats[k]) fr.seasonStats[k] = emptyStat();
  const s = fr.seasonStats[k]!;
  for (const key of Object.keys(partial) as (keyof SeasonStat)[]) {
    s[key] = (s[key] ?? 0) + (partial[key] ?? 0);
  }
}

const rnd = (lo: number, hi: number) => lo + Math.random() * (hi - lo);
const ri  = (lo: number, hi: number) => Math.floor(rnd(lo, hi + 1));

// ── Madden-style realism caps ───────────────────────────────────────────────
// Per-game ceilings — even an outlier monster game can't exceed these.
const PG_CAP = {
  passYds: 480, passTD: 6, passInt: 4,
  rushYds: 220, rushTD: 4,
  recYds:  230, recTD: 4, rec: 14,
};
// Season totals — match historical NFL outlier maxes (Manning '13, Dickerson '84, Calvin '12).
const SEASON_CAP = {
  passYds: 6800, passTD: 60, passInt: 30,
  rushYds: 2200, rushTD: 28,
  recYds:  2300, recTD: 22,
};

/** Soft-cap add: never exceeds per-game cap, never pushes season total above cap.
 *  Within the last 20% of the season cap, output is gently scaled (1.0× → 0.5×)
 *  so credits taper smoothly instead of slamming into the ceiling. The final
 *  `room` clamp guarantees the season total can't exceed seasonCap. */
function capAdd(cur: number, add: number, perGame: number, seasonCap: number): number {
  if (add <= 0) return 0;
  const capped = Math.min(add, perGame);
  const room = Math.max(0, seasonCap - cur);
  if (room <= 0) return 0;
  const softZone = seasonCap * 0.20;
  if (room < softZone) {
    // Smooth 1.0× (at edge of soft zone) → 0.5× (at the cap itself)
    const factor = 0.5 + 0.5 * (room / softZone);
    return Math.min(capped, room, Math.round(capped * factor));
  }
  return Math.min(capped, room);
}

/** Rating-driven multiplier — ovr 99 ≈ 1.20× baseline, ovr 70 ≈ 0.80×, ovr 60 ≈ 0.70×. */
function ratingMult(ovr: number): number {
  return 0.70 + Math.max(0, Math.min(40, ovr - 60)) * 0.0125;
}

/** Game-script variance: ~70% normal, ~20% off day (floor), ~10% breakout (ceiling). */
function gameScriptMult(): number {
  const r = Math.random();
  if (r < 0.20) return 0.55 + Math.random() * 0.25;   // off day  (0.55-0.80)
  if (r < 0.90) return 0.85 + Math.random() * 0.30;   // average  (0.85-1.15)
  return 1.20 + Math.random() * 0.25;                 // breakout (1.20-1.45)
}

/** Get current season stats for a player (or empty) */
function getCurrentStat(fr: FranchiseState, abbr: string, p: RatedPlayer): SeasonStat {
  const k = playerKey(abbr, p);
  return fr.seasonStats[k] ?? emptyStat();
}
/**
 * Distribute a team's per-game offensive output to skill-position stars.
 * scored = team points, opp = opponent points.
 *
 * Improvements over v1:
 *  • OL protection factor — elite OL raises QB volume & RB production
 *  • WR/TE target quality factor — good receivers lift QB efficiency
 *  • Coaching scheme fit — matching QB arch to scheme gives natural bonus
 *  • Individual attribute contributions: THA/THP for QBs, SPD/AGI for RBs,
 *    RTE/CAT for WRs, CAT/RTE + arch role for TEs
 *  • RBs now accumulate receiving stats (pass-catching backs are rewarded)
 *  • All existing cap logic, TD budget, and staff IQ bias preserved
 */
export function creditOffense(
  fr: FranchiseState,
  abbr: string,
  scored: number,
  opp: number
) {
  const qb  = topAt(abbr, 'QB');
  const rb  = topAt(abbr, 'RB');
  const wrs = topNAt(abbr, 'WR', 3);
  const te  = topAt(abbr, 'TE');

  // ── OL Group — affects QB protection and RB running lanes ────────────────
  // 70 avg OL → ~0.96×, 80 avg → ~1.00×, 90 avg → ~1.04×  (tight range by design)
  const olPlayers = [
    ...topNAt(abbr, 'LT', 1), ...topNAt(abbr, 'LG', 1), ...topNAt(abbr, 'C', 1),
    ...topNAt(abbr, 'RG', 1), ...topNAt(abbr, 'RT', 1),
  ];
  const olAvg      = olPlayers.length ? olPlayers.reduce((s, p) => s + p.ovr, 0) / olPlayers.length : 75;
  const olPassFactor = 0.76 + olAvg * 0.0032;   // 70→0.984  80→1.016  90→1.048
  const olRunFactor  = 0.72 + olAvg * 0.0037;   // 70→0.979  80→1.016  90→1.053

  // ── WR/TE Target Quality — affects QB receiving options ───────────────────
  // 70 avg → ~0.98×, 80 → ~1.00×, 90 → ~1.02×
  const wrTePlayers = [...topNAt(abbr, 'WR', 3), ...topNAt(abbr, 'TE', 1)];
  const wrTeAvg    = wrTePlayers.length ? wrTePlayers.reduce((s, p) => s + p.ovr, 0) / wrTePlayers.length : 75;
  const wrTeFactor = 0.82 + wrTeAvg * 0.0024;   // 70→0.988  80→1.012  90→1.036

  // ── Staff Identity + Play-Calling IQ Bias (user team only) ───────────────
  let passMult = 1.0;
  let rushMult = 1.0;
  const userAbbr = TEAMS[fr.userTeamIdx]?.abbr;
  if (fr.staffProfile && abbr === userAbbr) {
    const philoBias: Record<string, [number, number]> = {
      air_raid:      [1.18, 0.90],
      west_coast:    [1.08, 1.00],
      pro_style:     [1.00, 1.00],
      run_heavy:     [0.88, 1.20],
      spread_option: [1.05, 1.12],
      innovative:    [1.12, 0.95],
    };
    const [pBias, rBias] = philoBias[fr.staffProfile.philosophy.off] ?? [1, 1];
    const iqMult = 1 + (fr.staffProfile.attributes.playCallingIQ - 70) / 600;
    passMult = pBias * iqMult;
    rushMult = rBias * iqMult;
  }

  // ── Coaching scheme fit (CPU teams) ──────────────────────────────────────
  // Matching QB archetype to the team's offensive scheme gives a natural boost.
  const dbOff = ROSTER_DB_2026[abbr]?.coaching.off ?? 'Balanced';
  let schemeFit = 1.0;
  if (qb) {
    const qbArch0 = (qb as any).arch ?? '';
    const FITS: [string, string[], number][] = [
      ['Air Raid',        ['Field General', 'Gunslinger'],          1.10],
      ['West Coast',      ['Field General', 'Mobile Passer'],       1.07],
      ['Vertical Attack', ['Gunslinger'],                           1.09],
      ['Run Heavy',       ['Mobile Passer', 'Scrambler', 'Dual Threat'],                    1.07],
      ['RPO-focused',     ['Mobile Passer', 'Scrambler', 'Dual Threat'],                    1.10],
      ['Balanced',        ['Field General','Gunslinger','Mobile Passer','Scrambler','Dual Threat'], 1.04],
    ];
    for (const [scheme, archs, bonus] of FITS) {
      if (dbOff === scheme && archs.includes(qbArch0)) { schemeFit = bonus; break; }
    }
  }

  // ── Base volume (incorporates all team-level multipliers) ─────────────────
  const basePass = (148 + scored * 4.2 + opp * 0.9 + rnd(-20, 34)) * passMult * olPassFactor * wrTeFactor * schemeFit;
  const baseRush = (58  + scored * 1.65 + rnd(-15, 22)) * rushMult * olRunFactor;

  // ── Shared TD Budget (prevents position-stacking inflation) ──────────────
  const tdBudget   = Math.max(0, Math.round(scored / 7.5 + (Math.random() < 0.5 ? 0.4 : -0.4)));
  const rushTDBudg = Math.max(0, Math.min(tdBudget, Math.round(tdBudget * 0.38 + (Math.random() - 0.5) * 0.6)));
  const passTDBudg = Math.max(0, tdBudget - rushTDBudg);
  const teTDBudg   = passTDBudg > 0 && Math.random() < 0.28 ? 1 : 0;
  const wrTDBudg   = Math.max(0, passTDBudg - teTDBudg);
  const wrTDBySlot = [
    Math.round(wrTDBudg * 0.55),
    Math.round(wrTDBudg * 0.30),
    Math.max(0, wrTDBudg - Math.round(wrTDBudg * 0.55) - Math.round(wrTDBudg * 0.30)),
  ];

  // ── QB ────────────────────────────────────────────────────────────────────
  if (qb) {
    const rm  = ratingMult(qb.ovr);
    const gs  = gameScriptMult();
    // THA (accuracy) boosts yardage; THP (power) boosts deep-ball efficiency.
    const tha = (qb as any).tha ?? 72;
    const thp = (qb as any).thp ?? 72;
    const accuracyFactor = 0.88 + Math.max(0, tha - 65) * 0.003;  // 65→0.88, 99→0.982
    const depthFactor    = 0.90 + Math.max(0, thp - 65) * 0.002;  // 65→0.90, 99→0.958
    const rawPass = Math.max(120, basePass * rm * gs * accuracyFactor * depthFactor);
    // AWR reduces interceptions (smarter decisions).
    const awr     = (qb as any).awr ?? 72;
    const intBase = ri(0, 1) + (gs < 0.85 ? 1 : 0);
    const rawInt  = Math.max(0, Math.round(intBase * (1.40 - awr / 100)));
    // QB scramble rush — scramblers and mobile QBs pick up yards in sim.
    const qbSpd  = (qb as any).spd ?? 70;
    const qbArch = (qb as any).arch ?? '';
    const qbTend = (qb as any).tend ?? [];
    const hasScrTend = Array.isArray(qbTend) && qbTend.includes('scramble_often');
    let rawQBRush = 0;
    if (hasScrTend)               rawQBRush += rnd(12, 28);
    if (qbSpd >= 85)              rawQBRush += rnd(10, 20);
    else if (qbSpd >= 80)         rawQBRush += rnd(5, 14);
    else if (qbSpd >= 75)         rawQBRush += rnd(0, 8);
    if (qbArch === 'Scrambler')          rawQBRush += rnd(8, 18);
    else if (qbArch === 'Dual Threat')   rawQBRush += rnd(6, 15);
    else if (qbArch === 'Mobile Passer') rawQBRush += rnd(4, 12);
    const qbRushYds = Math.round(rawQBRush * gs * ratingMult(qb.ovr));
    const qbRushTD  = qbRushYds > 45 && Math.random() < 0.22 ? 1 : 0;
    // Completion % and attempts derived from accuracy rating
    const cmpPct = Math.min(0.76, Math.max(0.54, 0.61 + Math.max(0, tha - 65) * 0.0045));
    const ypa    = Math.max(6.5, 7.5 + Math.max(0, tha - 65) * 0.028);
    const pgAtt  = Math.max(22, Math.round(rawPass / ypa + rnd(-3, 5)));
    const pgCmp  = Math.round(pgAtt * cmpPct);
    addStat(fr, abbr, qb, {
      games: 1,
      passYds: capAdd(getCurrentStat(fr, abbr, qb).passYds, Math.round(rawPass), PG_CAP.passYds, SEASON_CAP.passYds),
      passTD:  capAdd(getCurrentStat(fr, abbr, qb).passTD,  passTDBudg,          PG_CAP.passTD,  SEASON_CAP.passTD),
      passInt: capAdd(getCurrentStat(fr, abbr, qb).passInt, rawInt,              PG_CAP.passInt, SEASON_CAP.passInt),
      rushYds: capAdd(getCurrentStat(fr, abbr, qb).rushYds, qbRushYds,           70,             900),
      rushTD:  capAdd(getCurrentStat(fr, abbr, qb).rushTD,  qbRushTD,            1,              12),
      passAtt: capAdd(getCurrentStat(fr, abbr, qb).passAtt ?? 0, pgAtt,  48, 650),
      passCmp: capAdd(getCurrentStat(fr, abbr, qb).passCmp ?? 0, pgCmp,  34, 460),
    });
  }

  // ── RB ────────────────────────────────────────────────────────────────────
  if (rb) {
    const rm  = ratingMult(rb.ovr);
    const gs  = gameScriptMult();
    // SPD and AGI make backs break away; good OL opens bigger holes.
    const rbSpd = (rb as any).spd ?? 72;
    const rbAgi = (rb as any).agi ?? 72;
    const breakout = 0.88 + (rbSpd - 70) * 0.0025 + (rbAgi - 70) * 0.0015;
    const rawRush = Math.max(10, baseRush * rm * gs * breakout);
    // Pass-catching backs generate receiving stats.
    const rbCat  = (rb as any).cat ?? 65;
    const rbArch = (rb as any).arch ?? '';
    const recMult = rbArch === 'Receiving' ? 1.35 : rbArch === 'Elusive' ? 1.10 : 0.90;
    const rawRBRecYds = Math.max(0, basePass * 0.08 * ratingMult(rbCat) * gs * recMult);
    const rawRBRec    = Math.max(0, Math.round(rawRBRecYds / 10) + ri(-1, 2));
    const ypc     = Math.max(3.0, 3.8 + rnd(-0.5, 1.2));
    const pgRushA = Math.max(8, Math.round(rawRush / ypc));
    addStat(fr, abbr, rb, {
      games: 1,
      rushYds: capAdd(getCurrentStat(fr, abbr, rb).rushYds, Math.round(rawRush),    PG_CAP.rushYds, SEASON_CAP.rushYds),
      rushTD:  capAdd(getCurrentStat(fr, abbr, rb).rushTD,  rushTDBudg,             PG_CAP.rushTD,  SEASON_CAP.rushTD),
      rec:     capAdd(getCurrentStat(fr, abbr, rb).rec,     Math.max(0, rawRBRec),  6,              80),
      recYds:  capAdd(getCurrentStat(fr, abbr, rb).recYds,  Math.round(rawRBRecYds), 60,            700),
      rushAtt: capAdd(getCurrentStat(fr, abbr, rb).rushAtt ?? 0, pgRushA, 30, 400),
    });
  }

  // ── WRs ───────────────────────────────────────────────────────────────────
  const wrSplits = [0.44, 0.27, 0.14];
  for (let i = 0; i < wrs.length && i < 3; i++) {
    const wr  = wrs[i]!;
    const rm  = ratingMult(wr.ovr);
    const gs  = gameScriptMult();
    // Route running drives separation; catching drives completion; speed adds YAC.
    const wrRte = (wr as any).rte ?? 72;
    const wrCat = (wr as any).cat ?? 72;
    const wrSpd = (wr as any).spd ?? 72;
    const routeFactor = 0.88 + Math.max(0, wrRte - 70) * 0.004;
    const catchFactor = 0.88 + Math.max(0, wrCat - 70) * 0.003;
    const spdYAC      = 1.00 + Math.max(0, wrSpd - 80) * 0.004;
    const rawRecYds = Math.max(6, basePass * wrSplits[i]! * rm * gs * routeFactor * catchFactor * spdYAC);
    const rawRec    = Math.max(0, Math.round(rawRecYds / 14) + ri(-1, 2));
    const wrTgt = rawRec + ri(0, 4);
    addStat(fr, abbr, wr, {
      games: 1,
      rec:    capAdd(getCurrentStat(fr, abbr, wr).rec,    rawRec,                PG_CAP.rec,    400),
      recYds: capAdd(getCurrentStat(fr, abbr, wr).recYds, Math.round(rawRecYds), PG_CAP.recYds, SEASON_CAP.recYds),
      recTD:  capAdd(getCurrentStat(fr, abbr, wr).recTD,  wrTDBySlot[i] ?? 0,   PG_CAP.recTD,  SEASON_CAP.recTD),
      recTgt: capAdd(getCurrentStat(fr, abbr, wr).recTgt ?? 0, wrTgt, 16, 180),
    });
  }

  // ── TE ────────────────────────────────────────────────────────────────────
  if (te) {
    const rm  = ratingMult(te.ovr);
    const gs  = gameScriptMult();
    const teCat  = (te as any).cat ?? 72;
    const teRte  = (te as any).rte ?? 68;
    const teArch = (te as any).arch ?? '';
    // Receiving/Vertical TEs get used a lot; Blocking TEs are red-zone/run only.
    const teUseFactor = teArch === 'Receiving' ? 1.22 : teArch === 'Vertical' ? 1.15 : 0.88;
    const rawRecYds = Math.max(4, basePass * 0.14 * ratingMult((teCat + teRte) / 2) * gs * teUseFactor);
    const rawRec    = ri(2, 5);
    addStat(fr, abbr, te, {
      games: 1,
      rec:    capAdd(getCurrentStat(fr, abbr, te).rec,    rawRec,                PG_CAP.rec,    220),
      recYds: capAdd(getCurrentStat(fr, abbr, te).recYds, Math.round(rawRecYds), PG_CAP.recYds, 1600),
      recTD:  capAdd(getCurrentStat(fr, abbr, te).recTD,  teTDBudg,             PG_CAP.recTD,  14),
      recTgt: capAdd(getCurrentStat(fr, abbr, te).recTgt ?? 0, rawRec + ri(0, 3), 12, 140),
    });
  }
}


/**
 * Credit defensive stats (sacks, TFL, tackles, INTs, PBUs) for a team after a game.
 * oppScored = points allowed by this defense.
 *
 * Improvements:
 *  • Coordinator scheme bias — Blitz Heavy boosts sacks; Zone/Man boosts INTs
 *  • Individual PSR attribute drives sack probability for DL/Edge
 *  • Individual COV attribute drives INT/PBU probability for CBs and Safeties
 *  • Individual TAK attribute modulates LB/S tackle volume
 *  • OLBs in blitz-heavy schemes earn LB sacks
 *  • WeeklyFocus bonuses stack on top of scheme baseline
 */
export function creditDefense(
  fr: FranchiseState,
  abbr: string,
  oppScored: number
) {
  // Higher points allowed = worse overall defensive production this game.
  const defMult = Math.max(0.35, 1 - oppScored / 55);

  // ── Coordinator scheme baseline ───────────────────────────────────────────
  const defScheme    = ROSTER_DB_2026[abbr]?.coaching.def ?? 'Hybrid';
  const blitzFocused = defScheme === 'Blitz Heavy';
  const coverFocused = defScheme === 'Zone Coverage' || defScheme === 'Man Coverage';

  // ── Weekly Focus Bonus (stacks on scheme) ────────────────────────────────
  let passRushBonus = blitzFocused ? 1.15 : 1.0;
  let runStopBonus  = 1.0;
  let coverageBonus = coverFocused ? 1.15 : 1.0;
  if (fr.weeklyFocus) {
    if (fr.weeklyFocus === 'pass_rush') passRushBonus *= 1.35;
    if (fr.weeklyFocus === 'run_stop')  runStopBonus  *= 1.30;
    if (fr.weeklyFocus === 'cover_2')   coverageBonus *= 1.25;
  }

  // ── Pass Rushers (Edge + DT) ──────────────────────────────────────────────
  const edges = [
    ...topNAt(abbr, 'RE', 2), ...topNAt(abbr, 'LE', 2), ...topNAt(abbr, 'DT', 2),
  ];
  for (const p of edges) {
    const rm  = ratingMult(p.ovr);
    // PSR attribute (pass rush rating) amplifies sack probability.
    const psr = (p as any).psr ?? 72;
    const psrBoost = 0.80 + Math.max(0, psr - 60) * 0.005;  // 60→0.80, 90→0.95
    const sackBase = ri(0, 1) + (Math.random() < 0.40 * defMult * passRushBonus * rm * psrBoost ? 1 : 0);
    const tfl      = Math.random() < 0.30 * defMult * rm * psrBoost ? 1 : 0;
    const ffRoll = Math.random() < 0.12 * defMult * rm * psrBoost ? 1 : 0;
    addStat(fr, abbr, p, {
      games: 1,
      sacks: capAdd(getCurrentStat(fr, abbr, p).sacks,      Math.round(sackBase), 4, 28),
      tfl:   capAdd(getCurrentStat(fr, abbr, p).tfl ?? 0,   tfl,                  4, 28),
      ff:    capAdd(getCurrentStat(fr, abbr, p).ff  ?? 0,   ffRoll,               2, 14),
    });
  }

  // ── Linebackers ──────────────────────────────────────────────────────────
  const lbs = topNAt(abbr, 'MLB', 1).concat(topNAt(abbr, 'OLB', 2));
  for (const lb of lbs) {
    const rm  = ratingMult(lb.ovr);
    const tak = (lb as any).tak ?? 72;
    const cov = (lb as any).cov ?? 68;
    const takBoost = 0.85 + Math.max(0, tak - 60) * 0.003;
    const covBoost = 0.85 + Math.max(0, cov - 60) * 0.003;
    const tackles  = ri(5, 13) * (runStopBonus * 0.9 + 0.1) * takBoost;
    const ints     = Math.random() < 0.09 * defMult * rm * coverageBonus * covBoost ? 1 : 0;
    // OLBs in blitz schemes occasionally register sacks.
    const lbSacks  = lb.pos === 'OLB' && blitzFocused && Math.random() < 0.22 * defMult * rm ? 1 : 0;
    addStat(fr, abbr, lb, {
      games: 1,
      tackles: capAdd(getCurrentStat(fr, abbr, lb).tackles, Math.round(tackles), 20, 180),
      ints:    capAdd(getCurrentStat(fr, abbr, lb).ints,    ints,                2,  12),
      sacks:   capAdd(getCurrentStat(fr, abbr, lb).sacks,   lbSacks,             2,  14),
    });
  }

  // ── Secondary (CB) ────────────────────────────────────────────────────────
  const cbs = topNAt(abbr, 'CB', 3);
  for (const cb of cbs) {
    const rm  = ratingMult(cb.ovr);
    const cov = (cb as any).cov ?? 72;
    const spd = (cb as any).spd ?? 72;
    const covBoost = 0.80 + Math.max(0, cov - 60) * 0.005;
    const spdBoost = 0.90 + Math.max(0, spd - 70) * 0.003;
    const tackles  = ri(3, 8);
    const ints     = Math.random() < 0.22 * defMult * rm * coverageBonus * covBoost * spdBoost ? 1 : 0;
    const pbu      = Math.random() < 0.40 * defMult * rm * covBoost ? 1 : 0;
    addStat(fr, abbr, cb, {
      games: 1,
      tackles: capAdd(getCurrentStat(fr, abbr, cb).tackles, Math.round(tackles), 15, 140),
      ints:    capAdd(getCurrentStat(fr, abbr, cb).ints,    ints,                2,  12),
      pbu:     capAdd(getCurrentStat(fr, abbr, cb).pbu ?? 0, pbu,                3,  22),
    });
  }

  // ── Secondary (Safeties) ──────────────────────────────────────────────────
  const safeties = [...topNAt(abbr, 'FS', 1), ...topNAt(abbr, 'SS', 1)];
  for (const s of safeties) {
    const rm  = ratingMult(s.ovr);
    const cov = (s as any).cov ?? 72;
    const tak = (s as any).tak ?? 72;
    const covBoost = 0.82 + Math.max(0, cov - 60) * 0.004;
    const takBoost = 0.85 + Math.max(0, tak - 60) * 0.003;
    const tackles  = ri(4, 10) * takBoost;
    const ints     = Math.random() < 0.18 * defMult * rm * coverageBonus * covBoost ? 1 : 0;
    addStat(fr, abbr, s, {
      games: 1,
      tackles: capAdd(getCurrentStat(fr, abbr, s).tackles, Math.round(tackles), 15, 150),
      ints:    capAdd(getCurrentStat(fr, abbr, s).ints,    ints,                2,  12),
    });
  }
}

/** 
 * Credit kicking stats (FG, XP, punts) — Madden / MLB The Show style realism.
 * Uses team points scored and opponent strength for volume & accuracy.
 */
export function creditKicking(
  fr: FranchiseState,
  abbr: string,
  scored: number,        // Team points scored
  oppScored: number      // Points allowed
) {
  const kicker = topAt(abbr, 'K');
  if (!kicker) return;

  const rm = ratingMult(kicker.ovr);
  const gameScript = gameScriptMult();

  // Realistic volume
  const fgAtt = ri(1, 4) + (scored > 27 ? 1 : 0);
  const xpAtt = Math.floor(scored / 7) + ri(0, 2); // ~1 XP per TD

  // Accuracy tuned like real NFL (elite kickers ~88-94%)
  let fgPct = 0.78 + (kicker.ovr - 70) * 0.0035; // base + OVR scaling
  fgPct = Math.min(0.96, Math.max(0.62, fgPct * rm * gameScript));

  const fgMade = Math.round(fgAtt * fgPct);
  const xpMade = Math.round(xpAtt * 0.97); // XP is more automatic

  addStat(fr, abbr, kicker, {
    games: 1,
    fgMade: capAdd(getCurrentStat(fr, abbr, kicker).fgMade, fgMade, 7, 55),
    fgAtt:  capAdd(getCurrentStat(fr, abbr, kicker).fgAtt,  fgAtt,  8, 60),
    xpMade: capAdd(getCurrentStat(fr, abbr, kicker).xpMade ?? 0, xpMade, 8, 55),
    xpAtt:  capAdd(getCurrentStat(fr, abbr, kicker).xpAtt  ?? 0, xpAtt,  8, 56),
    fgLong: Math.max(getCurrentStat(fr, abbr, kicker).fgLong ?? 0, fgMade > 0 ? ri(35, 55) : 0),
  });

  // Optional: Credit punter if you have one in roster
  const punter = topAt(abbr, 'P');
  if (punter) {
    const puntYds = Math.round(42 + (punter.ovr - 75) * 0.6 + rnd(-8, 12));
    addStat(fr, abbr, punter, {
      games: 1,
      // You can extend SeasonStat with puntYds / puntAvg later if needed
    });
  }
}

function clampN(v: number, lo: number, hi: number) { return Math.max(lo, Math.min(hi, v)); }

/** Apply per-player stat credits for a completed game. Idempotent if called
 *  more than once with the same matchup — only the FIRST call should fire. */
export function creditGameStats(fr: FranchiseState, m: Matchup): void {
  if (m.homeScore === null || m.awayScore === null) return;
  const homeAbbr = TEAMS[m.homeIdx]!.abbr;
  const awayAbbr = TEAMS[m.awayIdx]!.abbr;
  creditOffense(fr, homeAbbr, m.homeScore, m.awayScore);
  creditOffense(fr, awayAbbr, m.awayScore, m.homeScore);
  creditDefense(fr, homeAbbr, m.awayScore);
  creditDefense(fr, awayAbbr, m.homeScore);
  creditKicking(fr, homeAbbr, m.homeScore, m.awayScore);
  creditKicking(fr, awayAbbr, m.awayScore, m.homeScore);
}

// ── League leaders / MVP race ───────────────────────────────────────────────
export interface LeaderRow {
  key: string;        // playerKey
  abbr: string;
  num: number;
  pos: string;
  name: string;
  value: number;
  stat: SeasonStat;
}

function leaderRows(fr: FranchiseState): LeaderRow[] {
  const out: LeaderRow[] = [];
  for (const [k, s] of Object.entries(fr.seasonStats)) {
    const [abbr, numStr, pos] = k.split('|');
    const db = ROSTER_DB_2026[abbr!];
    const p = db?.players.find(pp => pp.num === parseInt(numStr!, 10) && pp.pos === pos);
    // Fall back to FA signings
    const sig = fr.signings[abbr!] ?? [];
    const fa = sig.find(pp => pp.num === parseInt(numStr!, 10) && pp.pos === pos);
    const found = p ?? fa;
    if (!found) continue;
    out.push({ key: k, abbr: abbr!, num: found.num, pos: found.pos, name: found.name, value: 0, stat: s });
  }
  return out;
}

export function leadersByCategory(
  fr: FranchiseState,
  cat: 'passYds'  | 'passTD' | 'rushYds' | 'rushTD' | 'recYds' | 'recTD' | 'sacks' | 'ints',
  limit = 10,
): LeaderRow[] {
  return leaderRows(fr)
    .map(r => ({ ...r, value: r.stat[cat] }))
    .filter(r => r.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
}

/** MVP composite score: heavily favours QB efficiency, then RB/WR production. */
export function mvpRace(fr: FranchiseState, limit = 5): LeaderRow[] {
  return leaderRows(fr)
    .map(r => {
      const s = r.stat;
      let v = 0;
      if (r.pos === 'QB') v = s.passYds * 0.04 + s.passTD * 8 - s.passInt * 4 + s.rushYds * 0.05 + s.rushTD * 6;
      else if (r.pos === 'RB') v = s.rushYds * 0.06 + s.rushTD * 6 + s.recYds * 0.04;
      else if (r.pos === 'WR' || r.pos === 'TE') v = s.recYds * 0.05 + s.recTD * 6 + s.rec * 0.5;
      else v = s.sacks * 5 + s.ints * 6 + s.tackles * 0.3;
      return { ...r, value: Math.round(v) };
    })
    .filter(r => r.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
}

// ── Free agent pool ─────────────────────────────────────────────────────────
const FA_FIRSTS = ['M.', 'J.', 'D.', 'T.', 'C.', 'A.', 'B.', 'R.', 'K.', 'S.', 'L.', 'N.', 'E.', 'P.'];
const FA_LASTS  = ['Reynolds', 'Mason', 'Caldwell', 'Bishop', 'Crawford', 'Holt', 'Pierce', 'Strickland',
  'Thornton', 'Mendez', 'Hawkins', 'Acker', 'Boone', 'Cobb', 'Doss', 'Fields', 'Greer', 'Henson',
  'Idris', 'Jett', 'Kingsley', 'Lattimore', 'Mosby', 'Ngata Jr.', 'Okonkwo', 'Pena', 'Quincy',
  'Rashad', 'Solomon', 'Tatum', 'Underwood', 'Vega', 'Whittaker', 'Yates'];

function pick<T>(a: readonly T[]): T { return a[Math.floor(Math.random() * a.length)]!; }

/** Generate a one-time pool of ~30 unsigned free agents at varying ratings. */
export function generateFreeAgents(seed = 0): FreeAgent[] {
  void seed;
  const positions: { pos: RatedPlayer['pos']; arch: RatedPlayer['arch']; tier: number }[] = [
    { pos: 'QB',  arch: 'Field General',  tier: 78 },
    { pos: 'QB',  arch: 'Mobile Passer',  tier: 72 },
    { pos: 'RB',  arch: 'Power',          tier: 80 },
    { pos: 'RB',  arch: 'Elusive',        tier: 82 },
    { pos: 'RB',  arch: 'Receiving',      tier: 76 },
    { pos: 'WR',  arch: 'Deep Threat',    tier: 84 },
    { pos: 'WR',  arch: 'Possession',     tier: 80 },
    { pos: 'WR',  arch: 'Route Technician', tier: 82 },
    { pos: 'WR',  arch: 'Deep Threat',    tier: 76 },
    { pos: 'TE',  arch: 'Receiving',      tier: 80 },
    { pos: 'TE',  arch: 'Blocking',       tier: 74 },
    { pos: 'LT',  arch: 'Pass Protector', tier: 82 },
    { pos: 'RG',  arch: 'Run Blocker',    tier: 78 },
    { pos: 'C',   arch: 'Pass Protector', tier: 80 },
    { pos: 'LE',  arch: 'Pass Rusher',    tier: 84 },
    { pos: 'RE',  arch: 'Pass Rusher',    tier: 82 },
    { pos: 'DT',  arch: 'Run Stopper',    tier: 80 },
    { pos: 'MLB', arch: 'Hybrid',         tier: 82 },
    { pos: 'OLB', arch: 'Pass Rusher',    tier: 80 },
    { pos: 'CB',  arch: 'Ball Hawk',      tier: 84 },
    { pos: 'CB',  arch: 'Hybrid',         tier: 78 },
    { pos: 'FS',  arch: 'Ball Hawk',      tier: 80 },
    { pos: 'SS',  arch: 'Run Stopper',    tier: 78 },
    { pos: 'K',   arch: 'Power Leg',      tier: 84 },
    { pos: 'K',   arch: 'Accuracy',       tier: 78 },
    { pos: 'P',   arch: 'Directional',    tier: 80 },
    // A handful of higher-tier headliners
    { pos: 'WR',  arch: 'Possession',     tier: 88 },
    { pos: 'RB',  arch: 'Power',          tier: 87 },
    { pos: 'QB',  arch: 'Gunslinger',     tier: 85 },
    { pos: 'LE',  arch: 'Pass Rusher',    tier: 89 },
  ];
const pool: FreeAgent[] = positions.map((spec, i) => {
  const ovr = clampN(spec.tier + ri(-4, 5), 65, 92);
  
  const player: RatedPlayer = {
    num: 80 + i,
    name: `${pick(FA_FIRSTS)} ${pick(FA_LASTS)}`,
    pos: spec.pos,
    ovr,
    arch: spec.arch,
    spd: clampN(70 + ri(-6, 18), 60, 99),
    str: clampN(70 + ri(-6, 18), 60, 99),
    awr: clampN(70 + ri(-6, 18), 60, 99),
    tend: [],
  };

  // Base contract evaluation curves
  let baseSalaryM = ((ovr - 65) * 0.7 + Math.random() * 3);
  
  // High overall sets loyalty parameters early
  const loyaltyModifier = ovr >= 85 ? 1.25 : 1.0; 

  // Parse season history performance trends safely
  const stats = (player as any).stats || (player as any).history || {};
  let performancePenalties = 0;

  if (stats && Object.keys(stats).length > 0) {
    // Standard system property names evaluation fallback
    if (spec.pos === 'QB' && (stats.ints || stats.interceptions) > (stats.tds || stats.touchdowns)) {
      performancePenalties += 0.20;
    }
    if (spec.pos === 'RB' && (stats.fumbles || stats.fum) > 2) {
      performancePenalties += 0.15;
    }
    if (spec.pos === 'WR' && (stats.drops || stats.drp) > 7) {
      performancePenalties += 0.10;
    }
    if (['CB', 'FS', 'SS'].includes(spec.pos) && (stats.burns || stats.allowedTds) > 4) {
      performancePenalties += 0.15;
    }

    // Loyalty modifier offsets performance penalty drops cleanly
    if (loyaltyModifier > 1.1) {
      performancePenalties = Math.max(0, performancePenalties - 0.15);
    }

    // Deduct calculated penalties from valuation curve
    if (performancePenalties > 0) {
      baseSalaryM *= Math.max(0.4, 1 - performancePenalties);
    }
  }

  const salaryM = Number(Math.max(1.0, baseSalaryM).toFixed(1));

  // Scale contract expectations to prevent player dumps
  let demandedYears = 1;
  if (ovr >= 88) {
    demandedYears = 5; // Franchise cornerstones
  } else if (ovr >= 82) {
    demandedYears = Math.floor(Math.random() * 2) + 3; // 3-4 years
  } else if (ovr >= 74) {
    demandedYears = Math.floor(Math.random() * 2) + 2; // 2-3 years
  } else {
    demandedYears = Math.floor(Math.random() * 2) + 1; // 1-2 year flyers
  }

  // Market competitive tracking profiles
  const baselineInterest = ovr >= 80 ? 75 : 45;
  const marketInterest = Math.min(100, baselineInterest + Math.floor(Math.random() * 25));

  return {
    player,
    salaryM,
    signed: false,
    demandedYears,
    loyaltyModifier,
    marketInterest
  };
});

return pool;
}

/** 
 * Sign a free-agent into a team. Handles user limits, CPU choices, and contract processing.
 * Returns false with reason 'cap' if the signing team would exceed the salary cap. 
 */
export function signFreeAgent(fr: FranchiseState, faIdx: number, teamIdx: number): boolean | 'cap' {
  // 1. Structural Protection Guards
  if (!fr) return false;
  const fa = fr.freeAgents?.[faIdx];
  if (!fa || fa.signed) return false;

  const team = TEAMS[teamIdx];
  if (!team) return false;

  // 2. Dynamic Contract Pricing Adjustments
  const cm = fr.staffProfile?.attributes?.capManagement ?? 70;
  const discount = Math.max(0, (cm - 70) / 145); // 99 -> ~0.20, 70 -> 0
  
  // Apply a dynamic market premium if interest is ultra-high across the league
  const marketPremium = fa.marketInterest > 85 ? 1.10 : 1.0;
  const effectiveCost = Number((fa.salaryM * (1 - discount) * marketPremium).toFixed(1));

  // 3. Realistic Symmetrical Salary Cap Enforcement (Handles CPU & User Teams)
  const remaining = capSpaceRemaining(fr);
  if (teamIdx === fr.userTeamIdx) {
    if (remaining < effectiveCost) return 'cap';
  } else {
    // Prevent CPU from over-signing past the league cap if marketInterest isn't worth it
    const cpuRosterUrgencyFactor = fa.player.ovr > 80 ? 0.95 : 1.05;
    if (remaining * cpuRosterUrgencyFactor < effectiveCost) return false;
  }

  // 4. Owner Mode Financial Auditing
  if (fr.budget !== undefined && teamIdx === fr.userTeamIdx) {
    fr.budget = Math.max(0, fr.budget - effectiveCost);
  }

  // 5. State Changes & Binding
  fa.signed = true;
  fa.signedTeamIdx = teamIdx;

  // Initialize roster arrays if missing to safeguard deep object mutations
  if (!fr.signings) fr.signings = {};
  if (!fr.signings[team.abbr]) fr.signings[team.abbr] = [];
  
  // Push player object safely
  fr.signings[team.abbr]!.push(fa.player);

  // 6. News Feed & Analytical Outputs
  const capLeft = Math.round(capSpaceRemaining(fr) - effectiveCost);
  const statusPrefix = teamIdx === fr.userTeamIdx ? '✅' : '🤖 [CPU]';
  
  pushFeed(fr, `${statusPrefix} Signed ${fa.player.name} (${fa.player.pos}, OVR ${fa.player.ovr}) — $${effectiveCost}M/yr | Cap: $${capLeft}M left`);

  return true;
}

/** Evaluates team needs based on active roster depth configurations */
function evaluateTeamPositionNeed(fr: FranchiseState, teamAbbr: string, pos: string): number {
  const activeSignings = fr.signings?.[teamAbbr]?.filter(p => p.pos === pos).length ?? 0;

  // Positional roster limits tracking matrix
  const limits: Record<string, { min: number }> = {
    QB: { min: 2 }, RB: { min: 3 }, WR: { min: 5 }, TE: { min: 2 },
    LT: { min: 2 }, RG: { min: 2 }, C: { min: 1 }, LE: { min: 2 },
    RE: { min: 2 }, DT: { min: 2 }, MLB: { min: 2 }, OLB: { min: 3 },
    CB: { min: 4 }, FS: { min: 1 }, SS: { min: 1 }, K: { min: 1 }, P: { min: 1 }
  };

  const target = limits[pos]?.min ?? 2;
  if (activeSignings < target) return 2.5; // Desperate structural need multiplier
  if (activeSignings >= target + 2) return 0.4; // Roster logjam penalty
  return 1.0; 
}

// ── Injury Reserve (IR) Management ──────────────────────────────────────────
export const IR_MAX_SLOTS = 8;

/** Place an injured player on the IR list. Returns false if IR is full or player already on IR. */
export function placeOnIR(fr: FranchiseState, playerKey: string, name: string, pos: string, ovr: number, weeksRemaining: number, designatedReturn = false): boolean {
  if (!fr.irSlots) fr.irSlots = [];
  if (fr.irSlots.length >= IR_MAX_SLOTS) return false;
  if (fr.irSlots.some(s => s.playerKey === playerKey)) return false;
  fr.irSlots.push({ playerKey, name, pos, ovr, weeksRemaining, designatedReturn });
  // Remove from active injury list once placed on IR
  if (fr.injuries) {
    fr.injuries = fr.injuries.filter(i => i.playerKey !== playerKey);
  }
  pushFeed(fr, `🚑 ${name} (${pos}) placed on IR — ${weeksRemaining} week${weeksRemaining !== 1 ? 's' : ''} out.`);
  return true;
}

/** Activate a player from IR (Designated for Return only, or when weeksRemaining reaches 0). */
export function activateFromIR(fr: FranchiseState, playerKey: string): boolean {
  if (!fr.irSlots) return false;
  const idx = fr.irSlots.findIndex(s => s.playerKey === playerKey);
  if (idx === -1) return false;
  const slot = fr.irSlots[idx]!;
  if (!slot.designatedReturn && slot.weeksRemaining > 0) return false;
  fr.irSlots.splice(idx, 1);
  pushFeed(fr, `✅ ${slot.name} (${slot.pos}) activated from IR.`);
  return true;
}

/** Advance IR week counter at the start of each new week. */
export function advanceIRWeek(fr: FranchiseState): void {
  if (!fr.irSlots) return;
  for (const slot of fr.irSlots) {
    slot.weeksRemaining = Math.max(0, slot.weeksRemaining - 1);
  }
}

// ── Hall of Fame & Season Records ────────────────────────────────────────────

// ── Season Awards ────────────────────────────────────────────────────────────
/**
 * Evaluate and store season awards (MVP, OPOY, DPOY, Big Game MVP).
 * Call once at season end — after all stats and SB result are finalised.
 * Results are appended to `fr.awards[]` and pushed to the news feed.
 * Returns an array of the newly created AwardEntry objects.
 */
export function awardSeasonAwards(fr: FranchiseState): AwardEntry[] {
  if (!fr.awards) fr.awards = [];
  const awarded: AwardEntry[] = [];

  const fmtQB  = (s: SeasonStat) => `${(s.passYds).toLocaleString()} yds · ${s.passTD} TD · ${s.passInt} INT`;
  const fmtSkl = (s: SeasonStat, pos: string) =>
    pos === 'RB'
      ? `${(s.rushYds).toLocaleString()} rush · ${s.rushTD} TD`
      : `${s.rec} rec · ${(s.recYds).toLocaleString()} yds · ${s.recTD} TD`;
  const fmtDef = (s: SeasonStat) =>
    `${s.sacks ?? 0} sacks · ${s.ints ?? 0} INTs · ${s.tackles} tkl`;

  const add = (award: AwardName, row: LeaderRow, statLine: string) => {
    const entry: AwardEntry = {
      season: fr.season, award,
      playerName: row.name, pos: row.pos, teamAbbr: row.abbr, statLine,
    };
    fr.awards!.push(entry);
    awarded.push(entry);
    pushFeed(fr, `🏆 ${award}: ${row.name} (${row.pos}, ${row.abbr})`);
  };

  // ── MVP (all positions, composite scoring from existing mvpRace) ──────────
  const mvp = mvpRace(fr, 1)[0];
  if (mvp) {
    const line = mvp.pos === 'QB' ? fmtQB(mvp.stat) : fmtSkl(mvp.stat, mvp.pos);
    add('MVP', mvp, line);
  }

  // ── Offensive Player of the Year (skill positions, separate scoring) ──────
  const offBest = leaderRows(fr)
    .filter(r => ['QB','RB','WR','TE'].includes(r.pos))
    .map(r => {
      const s = r.stat;
      let v = 0;
      if (r.pos === 'QB')      v = s.passYds * 0.05 + s.passTD * 9 - s.passInt * 5 + s.rushYds * 0.04;
      else if (r.pos === 'RB') v = s.rushYds * 0.07 + s.rushTD * 7 + s.recYds * 0.04;
      else                     v = s.recYds * 0.06 + s.recTD * 7 + s.rec * 0.6;
      return { ...r, value: Math.round(v) };
    })
    .sort((a, b) => b.value - a.value)[0];
  if (offBest && (!mvp || offBest.name !== mvp.name)) {
    const line = offBest.pos === 'QB' ? fmtQB(offBest.stat) : fmtSkl(offBest.stat, offBest.pos);
    add('Offensive Player of the Year', offBest, line);
  }

  // ── Defensive Player of the Year (DL/LB/DB) ──────────────────────────────
  const defBest = leaderRows(fr)
    .filter(r => ['LE','RE','DT','MLB','OLB','CB','FS','SS'].includes(r.pos))
    .map(r => {
      const s = r.stat;
      const v = (s.sacks ?? 0) * 6 + (s.ints ?? 0) * 7 + s.tackles * 0.35 + (s.tfl ?? 0) * 1.5;
      return { ...r, value: Math.round(v) };
    })
    .sort((a, b) => b.value - a.value)[0];
  if (defBest) {
    add('Defensive Player of the Year', defBest, fmtDef(defBest.stat));
  }

  // ── Big Game MVP (top performer from the championship-winning team) ───────
  if (fr.champion !== null) {
    const winAbbr = TEAMS[fr.champion]?.abbr ?? '';
    const sbMvp = leaderRows(fr)
      .filter(r => r.abbr === winAbbr && ['QB','RB','WR','TE'].includes(r.pos))
      .map(r => {
        const s = r.stat;
        let v = 0;
        if (r.pos === 'QB')      v = s.passYds * 0.04 + s.passTD * 8 - s.passInt * 5;
        else if (r.pos === 'RB') v = s.rushYds * 0.06 + s.rushTD * 7;
        else                     v = s.recYds * 0.06 + s.recTD * 7;
        return { ...r, value: Math.round(v) };
      })
      .sort((a, b) => b.value - a.value)[0];
    if (sbMvp) {
      const line = sbMvp.pos === 'QB' ? fmtQB(sbMvp.stat) : fmtSkl(sbMvp.stat, sbMvp.pos);
      add('Pixel Bowl MVP', sbMvp, line);
    }
  }

  // ── Offensive Rookie of the Year (low-OVR skill players with high production) ─
  // Proxy for "rookie": OVR ≤ 82 in the base roster (young/developing players).
  const rookieOffCands = leaderRows(fr)
    .filter(r => ['QB','RB','WR','TE'].includes(r.pos))
    .map(r => {
      const db  = ROSTER_DB_2026[r.abbr];
      const p   = db?.players.find(pp => pp.num === r.num && pp.pos === r.pos);
      const ovr = p?.ovr ?? 99;
      if (ovr > 83) return { ...r, value: -1 };
      const s = r.stat;
      let v = 0;
      if (r.pos === 'QB')      v = s.passYds * 0.04 + s.passTD * 8 - s.passInt * 4;
      else if (r.pos === 'RB') v = s.rushYds * 0.07 + s.rushTD * 7;
      else                     v = s.recYds * 0.06 + s.recTD * 7 + s.rec * 0.5;
      return { ...r, value: Math.round(v) };
    })
    .filter(r => r.value > 0)
    .sort((a, b) => b.value - a.value);
  const rookieOff = rookieOffCands[0];
  if (rookieOff && (!mvp || rookieOff.name !== mvp.name)) {
    const line = rookieOff.pos === 'QB' ? fmtQB(rookieOff.stat) : fmtSkl(rookieOff.stat, rookieOff.pos);
    add('Offensive Rookie of the Year', rookieOff, line);
  }

  // ── Defensive Rookie of the Year ──────────────────────────────────────────
  const rookieDefCands = leaderRows(fr)
    .filter(r => ['LE','RE','DT','MLB','OLB','CB','FS','SS'].includes(r.pos))
    .map(r => {
      const db  = ROSTER_DB_2026[r.abbr];
      const p   = db?.players.find(pp => pp.num === r.num && pp.pos === r.pos);
      const ovr = p?.ovr ?? 99;
      if (ovr > 82) return { ...r, value: -1 };
      const s = r.stat;
      const v = (s.sacks ?? 0) * 6 + (s.ints ?? 0) * 7 + s.tackles * 0.35 + (s.tfl ?? 0) * 1.5;
      return { ...r, value: Math.round(v) };
    })
    .filter(r => r.value > 0)
    .sort((a, b) => b.value - a.value);
  const rookieDef = rookieDefCands[0];
  if (rookieDef) {
    add('Defensive Rookie of the Year', rookieDef, fmtDef(rookieDef.stat));
  }

  return awarded;
}

/** HOF induction thresholds by position for BLF career play. */
const HOF_THRESHOLDS: Partial<Record<string, { stat: keyof SeasonStat; value: number; label: string }[]>> = {
  QB:  [{ stat: 'passYds', value: 4200, label: '4,200+ Pass Yds Season' }, { stat: 'passTD', value: 35, label: '35+ TD Season' }],
  RB:  [{ stat: 'rushYds', value: 1500, label: '1,500+ Rush Yds Season' }, { stat: 'rushTD', value: 14, label: '14+ Rush TD Season' }],
  WR:  [{ stat: 'recYds',  value: 1400, label: '1,400+ Rec Yds Season' }, { stat: 'rec',    value: 100, label: '100+ Receptions' }],
  TE:  [{ stat: 'recYds',  value: 1100, label: '1,100+ Rec Yds Season' }],
  LB:  [{ stat: 'tackles', value: 120,  label: '120+ Tackles Season' }, { stat: 'sacks', value: 12, label: '12+ Sacks' }],
  DE:  [{ stat: 'sacks',   value: 14,   label: '14+ Sacks Season' }],
  CB:  [{ stat: 'ints',    value: 8,    label: '8+ Interceptions Season' }],
  S:   [{ stat: 'ints',    value: 6,    label: '6+ Interceptions Season' }, { stat: 'tackles', value: 100, label: '100+ Tackles' }],
};

/** Check all players' season stats and induct any HOF-worthy performers. */
export function evaluateHallOfFame(fr: FranchiseState): HallOfFameEntry[] {
  const induced: HallOfFameEntry[] = [];
  if (!fr.hallOfFame) fr.hallOfFame = [];
  const alreadyIn = new Set(fr.hallOfFame.map(h => h.playerName));
  for (const [key, stat] of Object.entries(fr.seasonStats)) {
    const parts = key.split('|');
    const abbr = parts[0] ?? '';
    const pos = parts[2] ?? '';
    const thresholds = HOF_THRESHOLDS[pos] ?? HOF_THRESHOLDS[pos.replace(/[0-9]/g, '')] ?? [];
    for (const t of thresholds) {
      const v = (stat as SeasonStat)[t.stat] as number ?? 0;
      if (v >= t.value) {
        // Try to get player name from key or signings
        let playerName = 'Unknown';
        const signed = Object.values(fr.signings).flat().find(p => `${abbr}|${p.num}|${p.pos}` === key);
        if (signed) playerName = signed.name;
        if (alreadyIn.has(playerName)) continue;
        const entry: HallOfFameEntry = {
          playerName, pos, teamAbbr: abbr,
          inductionSeason: fr.season,
          reason: t.label, seasons: 1,
        };
        fr.hallOfFame.push(entry);
        alreadyIn.add(playerName);
        induced.push(entry);
        pushFeed(fr, `🏛️ HOF: ${playerName} (${pos}) — ${t.label}`);
      }
    }
  }
  return induced;
}

/** Update season records after simming games. */
export function updateSeasonRecords(fr: FranchiseState): void {
  if (!fr.seasonRecords) fr.seasonRecords = [];
  const RECORD_CATS: { label: string; stat: keyof SeasonStat }[] = [
    { label: 'Most Passing Yards',    stat: 'passYds' },
    { label: 'Most Passing TDs',      stat: 'passTD' },
    { label: 'Most Rush Yards',       stat: 'rushYds' },
    { label: 'Most Rush TDs',         stat: 'rushTD' },
    { label: 'Most Receiving Yards',  stat: 'recYds' },
    { label: 'Most Receptions',       stat: 'rec' },
    { label: 'Most Sacks',            stat: 'sacks' },
    { label: 'Most Interceptions',    stat: 'ints' },
    { label: 'Most Tackles',          stat: 'tackles' },
  ];
  for (const cat of RECORD_CATS) {
    let best: StatRecord | null = null;
    for (const [key, stat] of Object.entries(fr.seasonStats)) {
      const v = (stat as SeasonStat)[cat.stat] as number ?? 0;
      if (v === 0) continue;
      const parts = key.split('|');
      const abbr = parts[0] ?? '';
      const existing = fr.seasonRecords.find(r => r.stat === cat.stat);
      if (!best || v > best.value) {
        let playerName = key;
        const signed = Object.values(fr.signings).flat().find(p => `${abbr}|${p.num}|${p.pos}` === key);
        if (signed) playerName = signed.name;
        best = { label: cat.label, stat: cat.stat, playerName, teamAbbr: abbr, season: fr.season, value: v };
        void existing;
      }
    }
    if (best) {
      const idx = fr.seasonRecords.findIndex(r => r.stat === cat.stat);
      if (idx === -1) fr.seasonRecords.push(best);
      else if (best.value > (fr.seasonRecords[idx]?.value ?? 0)) fr.seasonRecords[idx] = best;
    }
  }
}

// ── NFL 2K5-style Simulation Engine ─────────────────────────────────────────
// Separate OFF/DEF composites, controlled variance, modifiers, random events.
// ─────────────────────────────────────────────────────────────────────────────

/** Dome stadiums — no weather penalty for home games. */
const DOME_TEAMS = new Set([
  'NOS', 'ATL', 'DAL', 'DET', 'HOU', 'IND', 'LVR', 'LAR', 'MIN', 'ARI', 'LAC', 'SF',
]);

/** Classic NFL rivalry pairs — generate extra variance (±8 pts) when matched. */
const RIVALRY_PAIRS = new Set([
  'NE|NYJ','NYJ|NE','NE|MIA','MIA|NE','NE|BUF','BUF|NE',
  'BAL|PIT','PIT|BAL','CLE|PIT','PIT|CLE','CIN|BAL','BAL|CIN',
  'KC|LVR','LVR|KC','KC|LAC','LAC|KC','LVR|LAC','LAC|LVR',
  'PHI|DAL','DAL|PHI','NYG|DAL','DAL|NYG','PHI|NYG','NYG|PHI',
  'GB|CHI','CHI|GB','GB|MIN','MIN|GB','CHI|MIN','MIN|CHI',
  'SF|SEA','SEA|SF','LAR|SF','SF|LAR','SEA|LAR','LAR|SEA',
]);

function isRivalGame(homeAbbr: string, awayAbbr: string): boolean {
  return RIVALRY_PAIRS.has(`${homeAbbr}|${awayAbbr}`);
}

/**
 * Offensive composite rating.
 * QB 28% + OL 20% + WR corps 18% + RB 16% + TE 10% + coaching IQ 8%.
 * Weights sum to 1.0 → output stays in same 72–88 range as player ratings.
 */
export function teamOffRating(teamIdx: number, fr?: FranchiseState | null): number {
  const team = TEAMS[teamIdx];
  if (!team) return 72;
  const db = ROSTER_DB_2026[team.abbr];
  if (!db) return 72;
  const roster = db.players.slice();
  if (fr) for (const p of (fr.signings[team.abbr] ?? [])) roster.push(p);
  const injKeys = new Set([
    ...(fr?.injuries ?? []).map(i => i.playerKey),
    ...(fr?.irSlots   ?? []).map(s => s.playerKey),
  ]);
  const avail = roster.filter(p => !injKeys.has(`${team.abbr}|${p.num}|${p.pos}`));
  const grp = (pos: string[], n: number, fb = 72) => {
    const ms = avail.filter(p => pos.includes(p.pos)).sort((a, b) => b.ovr - a.ovr).slice(0, n);
    return ms.length ? ms.reduce((s, p) => s + p.ovr, 0) / ms.length : fb;
  };
  const c = db.coaching;
  return (
    grp(['QB'], 1) * 0.28 +
    grp(['LT','LG','C','RG','RT'], 5) * 0.20 +
    grp(['WR'], 3) * 0.18 +
    grp(['RB'], 1) * 0.16 +
    grp(['TE'], 1) * 0.10 +
    (c.gameAdjustment ?? 75) * 0.08
  );
}

/**
 * Defensive composite rating.
 * CB 22% + DL 22% + LB 20% + S 16% + HC aggressiveness 12% + scheme 8%.
 * Weights sum to 1.0.
 */
export function teamDefRating(teamIdx: number, fr?: FranchiseState | null): number {
  const team = TEAMS[teamIdx];
  if (!team) return 72;
  const db = ROSTER_DB_2026[team.abbr];
  if (!db) return 72;
  const roster = db.players.slice();
  if (fr) for (const p of (fr.signings[team.abbr] ?? [])) roster.push(p);
  const injKeys = new Set([
    ...(fr?.injuries ?? []).map(i => i.playerKey),
    ...(fr?.irSlots   ?? []).map(s => s.playerKey),
  ]);
  const avail = roster.filter(p => !injKeys.has(`${team.abbr}|${p.num}|${p.pos}`));
  const grp = (pos: string[], n: number, fb = 72) => {
    const ms = avail.filter(p => pos.includes(p.pos)).sort((a, b) => b.ovr - a.ovr).slice(0, n);
    return ms.length ? ms.reduce((s, p) => s + p.ovr, 0) / ms.length : fb;
  };
  const c = db.coaching;
  const schemePts = c.def === 'Blitz Heavy' ? 78 : (c.def === 'Zone Coverage' || c.def === 'Man Coverage') ? 76 : 74;
  return (
    grp(['CB'], 3) * 0.22 +
    grp(['LE','RE','DT'], 4) * 0.22 +
    grp(['MLB','OLB'], 3) * 0.20 +
    grp(['FS','SS'], 2) * 0.16 +
    (c.hcAggressiveness ?? 75) * 0.12 +
    schemePts * 0.08
  );
}

// ── QB Tier System (Part 19) ─────────────────────────────────────────────────
// OVR → tier → collapse/bigGame probability windows.
// Below-avg QBs collapse more often (bad game multiplier); elite QBs are more
// consistent but still occasionally have off days. Applied in simGame as a
// per-QB multiplier on top of the AWR IQ modifier.
type QBTier = 'ELITE' | 'ABOVE_AVG' | 'AVERAGE' | 'BELOW_AVG' | 'BACKUP';
function getQBTier(ovr: number): QBTier {
  if (ovr >= 90) return 'ELITE';
  if (ovr >= 83) return 'ABOVE_AVG';
  if (ovr >= 75) return 'AVERAGE';
  if (ovr >= 67) return 'BELOW_AVG';
  return 'BACKUP';
}
const QB_TIER_PROFILE: Record<QBTier, {
  collapseChance: number; bigGameChance: number;
  collapseMult: number;   bigMult: number;
}> = {
  ELITE:     { collapseChance: 0.06, bigGameChance: 0.18, collapseMult: 0.82, bigMult: 1.16 },
  ABOVE_AVG: { collapseChance: 0.12, bigGameChance: 0.10, collapseMult: 0.78, bigMult: 1.12 },
  AVERAGE:   { collapseChance: 0.20, bigGameChance: 0.06, collapseMult: 0.72, bigMult: 1.10 },
  BELOW_AVG: { collapseChance: 0.30, bigGameChance: 0.04, collapseMult: 0.65, bigMult: 1.08 },
  BACKUP:    { collapseChance: 0.40, bigGameChance: 0.02, collapseMult: 0.58, bigMult: 1.07 },
};
/**
 * Roll a QB tier performance multiplier.
 * ELITE QBs: rare collapse (6%), occasional explosion (18%), usually consistent.
 * BACKUP QBs: frequent collapse (40%), almost never explode (2%).
 */
function rollQBTierMult(ovr: number): number {
  const prof = QB_TIER_PROFILE[getQBTier(ovr)];
  const roll = Math.random();
  if (roll < prof.collapseChance)        return prof.collapseMult;
  if (roll > 1 - prof.bigGameChance)     return prof.bigMult;
  return 1.0;
}
/** Exported for player card display — returns human-readable tier label. */
export function getQBTierLabel(ovr: number): string {
  const map: Record<QBTier, string> = {
    ELITE: 'Elite', ABOVE_AVG: 'Above Average', AVERAGE: 'Average',
    BELOW_AVG: 'Below Average', BACKUP: 'Backup',
  };
  return map[getQBTier(ovr)];
}

/**
 * NFL 2K5-style variance system — controlled chaos.
 *  5%  blowout: team goes off (+0 to +18 pts on top of base).
 *  5%  collapse: catastrophic day (-0 to -14 pts on top of base).
 * 12%  upset window: underdog fires up (+0 to +8 extra).
 * 78%  normal: base ±5 pts noise.
 */
function rollVariance(_offR: number): number {
  const base = (Math.random() - 0.5) * 14;
  const roll = Math.random();
  if (roll > 0.97) return base + 14 + Math.random() * 20;  // 3% blowout — dominant performance
  if (roll < 0.03) return base - 12 - Math.random() * 18;  // 3% collapse — disaster game
  if (roll > 0.92) return base + 8 + Math.random() * 12;   // 8% strong day
  if (roll < 0.08) return base - 8 - Math.random() * 10;   // 8% off day — defensive shutout
  if (roll > 0.82) return base + Math.random() * 9;         // 10% slight edge
  if (roll > 0.70) return base + (Math.random() - 0.5) * 5; // 12% shootout toss-up
  return base;
}

/** Current win/loss streak for a team. +N = win streak, -N = loss streak. */
function getStreak(fr: FranchiseState | null | undefined, teamIdx: number): number {
  if (!fr) return 0;
  return fr.teamStreaks?.[String(teamIdx)] ?? 0;
}

/** Update team streak records after a completed matchup. */
function updateStreaks(fr: FranchiseState, homeIdx: number, awayIdx: number, homeScore: number, awayScore: number): void {
  if (!fr.teamStreaks) fr.teamStreaks = {};
  const homeWon = homeScore > awayScore;
  const hk = String(homeIdx), ak = String(awayIdx);
  const hc = fr.teamStreaks[hk] ?? 0, ac = fr.teamStreaks[ak] ?? 0;
  fr.teamStreaks[hk] = homeWon ? (hc >= 0 ? hc + 1 : 1) : (hc <= 0 ? hc - 1 : -1);
  fr.teamStreaks[ak] = !homeWon ? (ac >= 0 ? ac + 1 : 1) : (ac <= 0 ? ac - 1 : -1);
}

/**
 * Simulate a single game — NFL 2K5-style upgraded engine.
 *
 * Architecture:
 *  1. Split OFF/DEF composite ratings (offense vs opposing defense matchup).
 *  2. QB AWR IQ modifier (smarter QBs = more consistent scoring).
 *  3. Eight sim modifiers: HFA 3.5 pts · rivalry ±8 variance · hot/cold streak
 *     ±4% · weather (rain/snow/wind) · dome bypass · playoff defense +5% ·
 *     Super Bowl +8% · underdog 7+ pts +5% upset bonus.
 *  4. NFL 2K5 variance: 5% blowout · 5% collapse · 12% upset window.
 *  5. Random events: overtime · ejection · flag storm · walk-off FG · historic.
 *  6. Full sim injury rolls (preserved from v1).
 *  7. Validation: no negatives, no ties.
 */
export function simGame(
  homeIdx: number,
  awayIdx: number,
  fr?: FranchiseState | null,
): { homeScore: number; awayScore: number } {
  const homeAbbr = TEAMS[homeIdx]?.abbr ?? '';
  const awayAbbr = TEAMS[awayIdx]?.abbr ?? '';

  // ── 1. Split OFF / DEF composites ─────────────────────────────────────
  const homeOff = teamOffRating(homeIdx, fr);
  const homeDef = teamDefRating(homeIdx, fr);
  const awayOff = teamOffRating(awayIdx, fr);
  const awayDef = teamDefRating(awayIdx, fr);

  // ── 2. QB game-management IQ (AWR attribute) ──────────────────────────
  const injSet = new Set<string>();
  const homeQB = homeAbbr ? getStarter(homeAbbr, 'QB', injSet) : null;
  const awayQB = awayAbbr ? getStarter(awayAbbr, 'QB', injSet) : null;
  const homeAWR = (homeQB as any)?.awr ?? 72;
  const awayAWR = (awayQB as any)?.awr ?? 72;
  const homeQBOvr = (homeQB as any)?.ovr ?? 72;
  const awayQBOvr = (awayQB as any)?.ovr ?? 72;
  // QB tier multiplier (Part 19) — BACKUP QBs collapse often; ELITE rarely.
  const homeIQ  = (0.93 + Math.max(0, homeAWR - 50) * (0.13 / 49)) * rollQBTierMult(homeQBOvr);
  const awayIQ  = (0.93 + Math.max(0, awayAWR - 50) * (0.13 / 49)) * rollQBTierMult(awayQBOvr);

  // ── 3. Base expected scores (OFF vs opposing DEF) ─────────────────────
  const HFA = 3.5;
  const baseHome = (homeOff - awayDef) * 0.45 + 18 + HFA;
  const baseAway = (awayOff - homeDef) * 0.45 + 18;

  // ── Sim modifiers ─────────────────────────────────────────────────────
  // Hot / cold streak (±4% scoring confidence)
  const homeStreak = getStreak(fr, homeIdx);
  const awayStreak = getStreak(fr, awayIdx);
  const homeStreakMod = homeStreak >= 3 ? 1.04 : homeStreak <= -3 ? 0.96 : 1.0;
  const awayStreakMod = awayStreak >= 3 ? 1.04 : awayStreak <= -3 ? 0.96 : 1.0;

  // Weather — dome teams are shielded
  const homeIsDome = DOME_TEAMS.has(homeAbbr);
  let homePassW = 1.0, awayPassW = 1.0;
  let homeRushW = 1.0, awayRushW = 1.0;
  let weatherTag = '';
  if (!homeIsDome) {
    const wr = Math.random();
    if (wr < 0.10)      { homePassW = awayPassW = 0.88; homeRushW = awayRushW = 1.06; weatherTag = '🌧️'; }  // rain  −12% pass, +6% run
    else if (wr < 0.18) { homePassW = awayPassW = 0.84; homeRushW = awayRushW = 1.06; weatherTag = '❄️'; }  // snow  −16% pass, +6% run
    else if (wr < 0.24) { homePassW = awayPassW = 0.80; weatherTag = '💨'; }                                   // wind  −20% pass/kick
  }

  // Playoffs: defenses tighten → scoring ~4% lower
  const isPlayoff = fr ? fr.week >= 18 : false;
  const isSB      = fr ? fr.week === 21 : false;
  const playoffMod = isPlayoff ? 0.96 : 1.0;
  const sbMod      = isSB     ? 1.08 : 1.0;  // both teams elevated +8%

  // Rivalry: extra ±8 pts variance
  const rivalry = isRivalGame(homeAbbr, awayAbbr);

  // Underdog (7+ pt disadvantage): +5% upset bonus variance
  const ratingGap   = baseHome - baseAway;
  const homeUnderdogBonus = ratingGap <= -7 && Math.random() < 0.05 ? Math.random() * 10 : 0;
  const awayUnderdogBonus = ratingGap >=  7 && Math.random() < 0.05 ? Math.random() * 10 : 0;

  // ── 4. NFL 2K5 variance system ────────────────────────────────────────
  let hVar = rollVariance(homeOff) * homeRushW;
  let aVar = rollVariance(awayOff) * awayRushW;
  if (rivalry) { hVar += (Math.random() - 0.5) * 16; aVar += (Math.random() - 0.5) * 16; }
  hVar += homeUnderdogBonus;
  aVar += awayUnderdogBonus;

  // ── Final raw scores ───────────────────────────────────────────────────
  let homeScore = Math.max(0, Math.round(
    baseHome * homeIQ * homeStreakMod * homePassW * playoffMod * sbMod + hVar,
  ));
  let awayScore = Math.max(0, Math.round(
    baseAway * awayIQ * awayStreakMod * awayPassW * playoffMod * sbMod + aVar,
  ));

  // ── 5. Random events ──────────────────────────────────────────────────
  if (fr) {
    // Overtime — ~11% of close contests
    if (homeScore === awayScore || (Math.abs(homeScore - awayScore) <= 3 && Math.random() < 0.28)) {
      if (homeScore === awayScore) {
        // True tie → OT winner scores
        const otHome = Math.random() < 0.52;
        const otPts  = Math.random() < 0.60 ? 3 : 6;
        if (otHome) homeScore += otPts; else awayScore += otPts;
        const winN = TEAMS[otHome ? homeIdx : awayIdx]?.abbr ?? '';
        pushFeed(fr, `⏱️ OT — ${winN} wins ${homeScore}-${awayScore}`);
      }
    }

    // Ejection / 1-game suspension (0.8%)
    if (Math.random() < 0.008) {
      const ejAbbr = Math.random() < 0.5 ? homeAbbr : awayAbbr;
      const ejDb   = ROSTER_DB_2026[ejAbbr];
      if (ejDb) {
        const cands = ejDb.players.filter(p =>
          (['LE','RE','DT','OLB','MLB','CB'] as string[]).includes(p.pos));
        const ejP = cands.length ? cands[Math.floor(Math.random() * cands.length)] : null;
        if (ejP) {
          const ejKey = `${ejAbbr}|${ejP.num}|${ejP.pos}`;
          if (!fr.injuries) fr.injuries = [];
          if (!fr.injuries.some(i => i.playerKey === ejKey)) {
            fr.injuries.push({ playerKey: ejKey, weeksOut: 1, severity: 'minor' });
            pushFeed(fr, `🟥 EJECTED: ${ejP.name} (${ejP.pos}, ${ejAbbr}) — 1-game suspension`);
          }
        }
      }
    }

    // Flag storm (8%) — narrative only
    if (Math.random() < 0.08) {
      pushFeed(fr, `🚩 FLAG STORM — ${homeAbbr} vs ${awayAbbr}: 18+ penalties called`);
    }

    // Walk-off FG (6% chance on a 3-pt finish)
    if (Math.abs(homeScore - awayScore) === 3 && Math.random() < 0.06) {
      const wN = homeScore > awayScore ? homeAbbr : awayAbbr;
      pushFeed(fr, `🎯 WALK-OFF FG — ${wN} kicks the winner as time expires!`);
    }

    // Historic performance (0.5%)
    if (Math.random() < 0.005) {
      const hN = Math.random() < 0.5 ? homeAbbr : awayAbbr;
      pushFeed(fr, `📜 HISTORIC PERFORMANCE by ${hN} — record-setting game`);
    }

    // Weather notice (if significant)
    if (weatherTag) {
      // Only push occasionally (20%) to avoid feed spam
      if (Math.random() < 0.20) {
        pushFeed(fr, `${weatherTag} WEATHER — ${homeAbbr} vs ${awayAbbr} affected by conditions`);
      }
    }
  }

  // ── 6. Injury rolls (fully preserved from v1) ─────────────────────────
  if (fr) {
    if (!fr.injuries) fr.injuries = [];
    const POS_RISK: Partial<Record<Position, number>> = {
      QB: 0.016, RB: 0.048, WR: 0.026, TE: 0.022,
      LT: 0.019, LG: 0.017, C: 0.016, RG: 0.017, RT: 0.019,
      LE: 0.031, DT: 0.028, RE: 0.031,
      MLB: 0.036, OLB: 0.033,
      CB: 0.027, FS: 0.029, SS: 0.031,
    };
    const checkTeam = (abbr: string) => {
      const injuredKeys = new Set((fr.injuries ?? []).map(i => i.playerKey));
      for (const pos of Object.keys(POS_RISK) as Position[]) {
        const starter = getStarter(abbr, pos, injuredKeys);
        if (!starter) continue;
        const baseRisk = POS_RISK[pos] ?? 0.020;
        const injR = (starter as any).inj ?? 70;
        const durMult = Math.max(0.55, 1.30 - injR / 90);
        if (Math.random() >= baseRisk * durMult) continue;
        const pk = `${abbr}|${starter.num}|${starter.pos}`;
        if (injuredKeys.has(pk)) continue;
        const roll = Math.random();
        const severity: 'minor' | 'major' = roll < 0.62 ? 'minor' : 'major';
        const weeksOut = roll < 0.62 ? 1 : roll < 0.90 ? 2 + Math.floor(Math.random() * 4) : 6 + Math.floor(Math.random() * 7);
        fr.injuries!.push({ playerKey: pk, weeksOut, severity });
        injuredKeys.add(pk);
      }
    };
    if (homeAbbr) checkTeam(homeAbbr);
    if (awayAbbr) checkTeam(awayAbbr);
  }

  // ── 7. Validation ─────────────────────────────────────────────────────
  homeScore = Math.max(0, homeScore);
  awayScore = Math.max(0, awayScore);

  // Avoid ties (prefer rating-favorite wins by FG)
  if (homeScore === awayScore && Math.random() < 0.85) {
    return (homeOff - awayOff) >= 0
      ? { homeScore: homeScore + 3, awayScore }
      : { homeScore, awayScore: awayScore + 3 };
  }
  return { homeScore, awayScore };
}

/** Sim every unplayed game in a given week (regular season).
 *  Pass `skipUserTeamIdx` to leave the user's own game unplayed for them. */
export function simWeek(
  fr: FranchiseState,
  week: number,
  skipUserTeamIdx: number | null,
): Matchup[] {
  // ── Injury recovery: tick down weeks-out for all injured players each week ──
  if (fr.injuries && fr.injuries.length > 0) {
    fr.injuries = fr.injuries
      .map(i => ({ ...i, weeksOut: i.weeksOut - 1 }))
      .filter(i => i.weeksOut > 0);
  }
  const played: Matchup[] = [];
  for (const m of fr.schedule) {
    if (m.week !== week || m.played) continue;
    if (skipUserTeamIdx !== null && (m.homeIdx === skipUserTeamIdx || m.awayIdx === skipUserTeamIdx)) continue;
    const { homeScore, awayScore } = simGame(m.homeIdx, m.awayIdx, fr);
    m.homeScore = homeScore;
    m.awayScore = awayScore;
    m.played = true;
    creditGameStats(fr, m);
    updateStreaks(fr, m.homeIdx, m.awayIdx, homeScore, awayScore);
    played.push(m);
  }
  return played;
}

/** Simulates a weekly free agency period with user priority routing */
export function processWeeklyFreeAgencyPeriod(fr: FranchiseState) {
  if (!fr || !fr.freeAgents) return;

  // Filter available items cleanly
  const availableFAs = fr.freeAgents
    .map((fa, originalIdx) => ({ fa, originalIdx }))
    .filter(item => !item.fa.signed);

  // Sort by market talent level tiering structures
  availableFAs.sort((a, b) => b.fa.player.ovr - a.fa.player.ovr);

  for (const { fa, originalIdx } of availableFAs) {
    // 1. User Priority Window: Let players offer to user first if team has space
    if (fa.marketInterest > 65) {
      const userNeed = evaluateTeamPositionNeed(fr, TEAMS[fr.userTeamIdx].abbr, fa.player.pos);
      if (userNeed >= 1.0) {
        // Player holds out on signing with CPU to wait for user interface action
        fa.marketInterest -= 5; 
        continue; 
      }
    }

    // 2. CPU Bidding War Engine Execution
    let bestTeamIdx = -1;
    let highestBidScore = 0;

    TEAMS.forEach((team, tIdx) => {
      if (tIdx === fr.userTeamIdx) return; // Skip user team during automated loop

      const needMultiplier = evaluateTeamPositionNeed(fr, team.abbr, fa.player.pos);
      const capSpace = capSpaceRemaining(fr); // Fetches live remaining funds

      // Compute how much the team wants this player
      const teamDesireScore = fa.player.ovr * needMultiplier * (fa.marketInterest / 100);

      if (teamDesireScore > highestBidScore && capSpace >= fa.salaryM) {
        highestBidScore = teamDesireScore;
        bestTeamIdx = tIdx;
      }
    });

    // 3. Complete Roster Allocation Bind
    if (bestTeamIdx !== -1 && highestBidScore > 45) {
      signFreeAgent(fr, originalIdx, bestTeamIdx);
    }
  }
}

/** Record a user-played game's final score into the franchise schedule. */
export function recordUserResult(
  fr: FranchiseState,
  week: number,
  userTeamIdx: number,
  userIsHome: boolean,
  userScore: number,
  oppScore: number,
): Matchup | null {
  const m = fr.schedule.find(mm =>
    mm.week === week && !mm.played &&
    (mm.homeIdx === userTeamIdx || mm.awayIdx === userTeamIdx),
  );
  if (!m) return null;
  if (userIsHome) { m.homeScore = userScore; m.awayScore = oppScore; }
  else            { m.homeScore = oppScore;  m.awayScore = userScore; }
  m.played = true;
  // User-played games count toward MVP race + league leaders too.
  creditGameStats(fr, m);
  updateStreaks(fr, m.homeIdx, m.awayIdx, m.homeScore!, m.awayScore!);
  return m;
}

/** Find the user's matchup for a given week (regular season or playoffs). */
export function userMatchupForWeek(fr: FranchiseState, week: number): Matchup | null {
  const pool = week >= 18 ? fr.playoffs : fr.schedule;
  return pool.find(m =>
    m.week === week && (m.homeIdx === fr.userTeamIdx || m.awayIdx === fr.userTeamIdx),
  ) ?? null;
}

// ── Standings ───────────────────────────────────────────────────────────────
export function computeStandings(fr: FranchiseState): TeamStanding[] {
  const init = (i: number): TeamStanding => ({
    teamIdx: i, wins: 0, losses: 0, ties: 0, pf: 0, pa: 0,
    divWins: 0, divLosses: 0, divTies: 0,
    confWins: 0, confLosses: 0, confTies: 0,
    homeWins: 0, homeLosses: 0, homeTies: 0,
    awayWins: 0, awayLosses: 0, awayTies: 0,
    last5: [],
  });
  const standings: TeamStanding[] = [];
  for (let i = 0; i < 32; i++) standings.push(init(i));
  // Collect games in chronological order so last5 is accurate
  const played = fr.schedule.filter(m => m.played && m.homeScore !== null && m.awayScore !== null);
  played.sort((a, b) => a.week - b.week);
  for (const m of played) {
    const h = standings[m.homeIdx]!, a = standings[m.awayIdx]!;
    h.pf += m.homeScore!; h.pa += m.awayScore!;
    a.pf += m.awayScore!; a.pa += m.homeScore!;
    const sameDiv  = divIdxOf(m.homeIdx)  === divIdxOf(m.awayIdx);
    const sameConf = confIdxOf(m.homeIdx) === confIdxOf(m.awayIdx);
    if (m.homeScore! > m.awayScore!) {
      h.wins++; a.losses++;
      h.homeWins++; a.awayLosses++;
      if (sameDiv)  { h.divWins++;  a.divLosses++; }
      if (sameConf) { h.confWins++; a.confLosses++; }
      h.last5 = [1,  ...h.last5].slice(0, 5);
      a.last5 = [-1, ...a.last5].slice(0, 5);
    } else if (m.homeScore! < m.awayScore!) {
      a.wins++; h.losses++;
      a.awayWins++; h.homeLosses++;
      if (sameDiv)  { a.divWins++;  h.divLosses++; }
      if (sameConf) { a.confWins++; h.confLosses++; }
      a.last5 = [1,  ...a.last5].slice(0, 5);
      h.last5 = [-1, ...h.last5].slice(0, 5);
    } else {
      h.ties++; a.ties++;
      h.homeTies++; a.awayTies++;
      if (sameDiv)  { h.divTies++;  a.divTies++; }
      if (sameConf) { h.confTies++; a.confTies++; }
      h.last5 = [0, ...h.last5].slice(0, 5);
      a.last5 = [0, ...a.last5].slice(0, 5);
    }
  }
  return standings;
}

export function winPct(s: TeamStanding): number {
  const g = s.wins + s.losses + s.ties;
  return g === 0 ? 0 : (s.wins + s.ties * 0.5) / g;
}

/**
 * Pre-game win probability preview (Part 20).
 * Returns home/away win percentages (sum to 100), Vegas-style spread, and over/under.
 * This is a forecast, not a predetermined result — variance still applies.
 */
export function computeWinProbability(
  homeIdx: number,
  awayIdx: number,
  fr?: FranchiseState | null,
): { homeWinPct: number; awayWinPct: number; spread: number; overUnder: number } {
  const homeOff = teamOffRating(homeIdx, fr);
  const homeDef = teamDefRating(homeIdx, fr);
  const awayOff = teamOffRating(awayIdx, fr);
  const awayDef = teamDefRating(awayIdx, fr);
  const baseHome = (homeOff - awayDef) * 0.45 + 18 + 3.5; // HFA included
  const baseAway = (awayOff - homeDef) * 0.45 + 18;
  // Logistic-style conversion: each expected-point advantage ≈ 2.5% win probability
  const diff = baseHome - baseAway;
  const homeWinPct = Math.round(Math.min(95, Math.max(5, 50 + diff * 2.5)));
  const spread     = Math.round(diff * 10) / 10; // positive = home favored
  const overUnder  = Math.round((baseHome + baseAway) * 10) / 10;
  return { homeWinPct, awayWinPct: 100 - homeWinPct, spread, overUnder };
}

/**
 * Return top-N players by a SeasonStat key across all teams (Part 12 — League Leaders).
 * Useful for standings display and franchise hub stat panels.
 */
export function getLeagueLeaders(
  fr: FranchiseState,
  stat: keyof SeasonStat,
  n = 5,
): Array<{ name: string; abbr: string; pos: string; value: number }> {
  const out: Array<{ name: string; abbr: string; pos: string; value: number }> = [];
  for (const [key, s] of Object.entries(fr.seasonStats)) {
    const val = s[stat] as number | undefined;
    if (!val || val <= 0) continue;
    const parts = key.split('|');
    const abbr = parts[0] ?? '';
    const numStr = parts[1] ?? '';
    const pos = parts[2] ?? '';
    const db = abbr ? ROSTER_DB_2026[abbr] : null;
    const player = db?.players.find(p => String(p.num) === numStr && p.pos === pos);
    if (!player) continue;
    out.push({ name: player.name, abbr, pos, value: val });
  }
  return out.sort((a, b) => b.value - a.value).slice(0, n);
}

/** Sort by Win% → division W% → conference W% → point differential.
 *  Returns a NEW sorted array. */
export function sortByStandings(rows: TeamStanding[]): TeamStanding[] {
  const divPct = (s: TeamStanding) => {
    const g = s.divWins + s.divLosses + s.divTies;
    return g === 0 ? 0 : (s.divWins + s.divTies * 0.5) / g;
  };
  const confPct = (s: TeamStanding) => {
    const g = s.confWins + s.confLosses + s.confTies;
    return g === 0 ? 0 : (s.confWins + s.confTies * 0.5) / g;
  };
  return rows.slice().sort((a, b) => {
    const wp = winPct(b) - winPct(a); if (Math.abs(wp) > 1e-9) return wp;
    const dp = divPct(b) - divPct(a); if (Math.abs(dp) > 1e-9) return dp;
    const cp = confPct(b) - confPct(a); if (Math.abs(cp) > 1e-9) return cp;
    return (b.pf - b.pa) - (a.pf - a.pa);
  });
}

export function divisionStandings(fr: FranchiseState, divIdx: number): TeamStanding[] {
  const all = computeStandings(fr);
  return sortByStandings(all.filter(s => divIdxOf(s.teamIdx) === divIdx));
}

export function conferenceStandings(fr: FranchiseState, confIdx: number): TeamStanding[] {
  const all = computeStandings(fr);
  return sortByStandings(all.filter(s => confIdxOf(s.teamIdx) === confIdx));
}

// ── Playoff bracket ─────────────────────────────────────────────────────────
/** 7-seed format per conference: 4 division winners (seeds 1-4) + 3 wild cards
 *  (seeds 5-7). Seed 1 gets a bye. WC matchups: 2v7, 3v6, 4v5. */
export function computeSeeds(fr: FranchiseState, confIdx: number): TeamStanding[] {
  const all = computeStandings(fr);
  // Step 1: pick the 4 division winners in this conference
  const divWinners: TeamStanding[] = [];
  for (let d = confIdx * 4; d < confIdx * 4 + 4; d++) {
    const sorted = sortByStandings(all.filter(s => divIdxOf(s.teamIdx) === d));
    if (sorted[0]) divWinners.push(sorted[0]);
  }
  const sortedDivWinners = sortByStandings(divWinners);
  // Step 2: 3 wild cards = best 3 non-division-winners in conference
  const winnerSet = new Set(divWinners.map(s => s.teamIdx));
  const wildCards = sortByStandings(
    all.filter(s => confIdxOf(s.teamIdx) === confIdx && !winnerSet.has(s.teamIdx)),
  ).slice(0, 3);
  return [...sortedDivWinners, ...wildCards]; // length 7
}

/** Build wild-card round matchups for both conferences. Seed 1 gets a bye and
 *  is NOT included in WC games (they appear in DIV round). */
export function buildWildCardRound(fr: FranchiseState): Matchup[] {
  const out: Matchup[] = [];
  for (const conf of [0, 1] as const) {
    const seeds = computeSeeds(fr, conf);
    if (seeds.length < 7) continue;
    // 2 vs 7, 3 vs 6, 4 vs 5  — higher seed always at home
    const pairs: [number, number][] = [[1, 6], [2, 5], [3, 4]];
    for (const [hi, lo] of pairs) {
      out.push({
        week: 18, homeIdx: seeds[hi]!.teamIdx, awayIdx: seeds[lo]!.teamIdx,
        homeScore: null, awayScore: null, played: false,
        round: 'WC', conference: conf,
      });
    }
  }
  return out;
}

/** After WC complete, build divisional round (4 games): top seed remaining
 *  vs lowest seed remaining in each conference, etc. */
export function buildDivisionalRound(fr: FranchiseState): Matchup[] {
  const out: Matchup[] = [];
  for (const conf of [0, 1] as const) {
    const seeds = computeSeeds(fr, conf);
    if (seeds.length < 7) continue;
    const top = seeds[0]!.teamIdx;
    // Find WC winners in this conference
    const wcWinners: number[] = [];
    for (const m of fr.playoffs) {
      if (m.round !== 'WC' || m.conference !== conf || !m.played) continue;
      const winnerIdx = (m.homeScore ?? 0) >= (m.awayScore ?? 0) ? m.homeIdx : m.awayIdx;
      wcWinners.push(winnerIdx);
    }
    // Re-seed: collect [topSeed1, ...wcWinners] sorted by their original seed
    const seedOf = new Map<number, number>();
    seeds.forEach((s, i) => seedOf.set(s.teamIdx, i + 1));
    const remaining = [top, ...wcWinners].sort((a, b) => (seedOf.get(a) ?? 99) - (seedOf.get(b) ?? 99));
    if (remaining.length !== 4) continue;
    // 1 vs 4, 2 vs 3 — higher seed at home
    out.push({
      week: 19, homeIdx: remaining[0]!, awayIdx: remaining[3]!,
      homeScore: null, awayScore: null, played: false,
      round: 'DIV', conference: conf,
    });
    out.push({
      week: 19, homeIdx: remaining[1]!, awayIdx: remaining[2]!,
      homeScore: null, awayScore: null, played: false,
      round: 'DIV', conference: conf,
    });
  }
  return out;
}

export function buildConferenceRound(fr: FranchiseState): Matchup[] {
  const out: Matchup[] = [];
  for (const conf of [0, 1] as const) {
    const seeds = computeSeeds(fr, conf);
    const seedOf = new Map<number, number>();
    seeds.forEach((s, i) => seedOf.set(s.teamIdx, i + 1));
    const divWinners: number[] = [];
    for (const m of fr.playoffs) {
      if (m.round !== 'DIV' || m.conference !== conf || !m.played) continue;
      const w = (m.homeScore ?? 0) >= (m.awayScore ?? 0) ? m.homeIdx : m.awayIdx;
      divWinners.push(w);
    }
    if (divWinners.length !== 2) continue;
    divWinners.sort((a, b) => (seedOf.get(a) ?? 99) - (seedOf.get(b) ?? 99));
    out.push({
      week: 20, homeIdx: divWinners[0]!, awayIdx: divWinners[1]!,
      homeScore: null, awayScore: null, played: false,
      round: 'CONF', conference: conf,
    });
  }
  return out;
}

export function buildSuperBowl(fr: FranchiseState): Matchup[] {
  const champs: number[] = [];
  for (const conf of [0, 1] as const) {
    const m = fr.playoffs.find(mm => mm.round === 'CONF' && mm.conference === conf && mm.played);
    if (!m) return [];
    champs.push((m.homeScore ?? 0) >= (m.awayScore ?? 0) ? m.homeIdx : m.awayIdx);
  }
  if (champs.length !== 2) return [];
  // Higher overall seed gets home (use computed standings PD as proxy)
  const all = computeStandings(fr);
  const pdOf = (i: number) => {
    const s = all[i]!;
    return winPct(s) * 1000 + (s.pf - s.pa);
  };
  const [a, b] = pdOf(champs[0]!) >= pdOf(champs[1]!) ? [champs[0]!, champs[1]!] : [champs[1]!, champs[0]!];
  return [{
    week: 21, homeIdx: a, awayIdx: b,
    homeScore: null, awayScore: null, played: false,
    round: 'SB',
  }];
}

/** Sim every unplayed game in a playoff round, optionally skipping the user's. */
export function simPlayoffWeek(fr: FranchiseState, week: number, skipUserTeamIdx: number | null): Matchup[] {
  const played: Matchup[] = [];
  for (const m of fr.playoffs) {
    if (m.week !== week || m.played) continue;
    if (skipUserTeamIdx !== null && (m.homeIdx === skipUserTeamIdx || m.awayIdx === skipUserTeamIdx)) continue;
    let { homeScore, awayScore } = simGame(m.homeIdx, m.awayIdx, fr);
    // Playoffs cannot tie — overtime: bump the higher-rated team by 3
    if (homeScore === awayScore) {
      const diff = teamRating(m.homeIdx, fr) - teamRating(m.awayIdx, fr);
      if (diff >= 0) homeScore += 3; else awayScore += 3;
    }
    m.homeScore = homeScore; m.awayScore = awayScore; m.played = true;
    creditGameStats(fr, m);
    updateStreaks(fr, m.homeIdx, m.awayIdx, homeScore, awayScore);
    played.push(m);
  }
  return played;
}


// ── Franchise lifecycle ─────────────────────────────────────────────────────
export function createFranchise(userTeamIdx: number, season = 2026): FranchiseState {
  return {
    v: 3, season, week: 1, userTeamIdx,
    schedule: generateSchedule(),
    playoffs: [],
    champion: null, runnerUp: null,
    history: [],
    feed: [`Welcome to the ${season} season, Coach.`],
    seasonStats: {},
    freeAgents: generateFreeAgents(),
    signings: {},
    defendingChampAbbr: PRIOR_CHAMPION_2025_ABBR,
    fanEngagement: 50,
  };
}

/** Push a feed message (newest first, capped at 8). */
export function pushFeed(fr: FranchiseState, msg: string): void {
  fr.feed.unshift(msg);
  if (fr.feed.length > 8) fr.feed.length = 8;
}

/** Compute the user's current W-L-T record string, e.g. "9-7-1". */
export function userRecord(fr: FranchiseState): string {
  const s = computeStandings(fr).find(x => x.teamIdx === fr.userTeamIdx);
  if (!s) return '0-0';
  return s.ties > 0 ? `${s.wins}-${s.losses}-${s.ties}` : `${s.wins}-${s.losses}`;
}

/** True if the user's team made the playoffs (top-7 in conference). */
export function userMadePlayoffs(fr: FranchiseState): boolean {
  const seeds = computeSeeds(fr, confIdxOf(fr.userTeamIdx));
  return seeds.some(s => s.teamIdx === fr.userTeamIdx);
}

/** Localstorage key for franchise persistence. */
export const FRANCHISE_STORAGE_KEY = 'gridiron_franchise_v1';

export function saveFranchise(fr: FranchiseState): void {
  try { localStorage.setItem(FRANCHISE_STORAGE_KEY, JSON.stringify(fr)); }
  catch { /* quota / disabled — silently ignore */ }
}

export function loadFranchise(): FranchiseState | null {
  try {
    const raw = localStorage.getItem(FRANCHISE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { v?: number };
    if (parsed?.v !== 3) {
      // Migration cliff: v:1/v:2 saves are silently dropped. Log for devtools.
      if (typeof console !== 'undefined' && parsed?.v) {
        console.warn(`[Franchise] Dropping incompatible save (v:${parsed.v}). Starting fresh.`);
      }
      return null;
    }
    return parsed as FranchiseState;
  } catch { return null; }
}

export function clearFranchise(): void {
  try { localStorage.removeItem(FRANCHISE_STORAGE_KEY); } catch { /* ignore */ }
}

/** Phase label for the bottom-of-screen feed. */
export function phaseLabel(week: number): string {
  if (week <= 17) return `Week ${week}`;
  if (week === 18) return 'Wild Card';
  if (week === 19) return 'Divisional';
  if (week === 20) return 'Conference Championship';
  if (week === 21) return 'The Big Game';
  return 'Offseason';
}

// ═══════════════════════════════════════════════════════════════════════════
//   ROOKIE DRAFT MODULE
// ═══════════════════════════════════════════════════════════════════════════

export interface Prospect {
  id: string;
  name: string;
  pos: Position;
  age: number;            // 20-23
  college: string;
  hometown: string;
  arch: Archetype;
  /** Hidden true overall — only fully revealed at scoutGrade=100. */
  trueOvr: number;
  /** Public estimate that converges toward trueOvr as scoutGrade rises. */
  scoutedOvr: number;
  /** 0..100 — how much the user knows about this prospect. CPU teams have
   *  their own scoutGrade per prospect (not modelled, treated as 60 baseline). */
  scoutGrade: number;
  /** True hidden ratings (revealed proportionally with scoutGrade). */
  trueRatings: {
    spd?: number; str?: number; agi?: number; awr?: number;
    tha?: number; thp?: number; cat?: number; rte?: number;
    tak?: number; psr?: number; cov?: number;
  };
  /** Set after the prospect is drafted. */
  pickedBy?: number;       // teamIdx
  pickNum?: number;        // 1-based overall pick
}

export interface DraftClass {
  year: number;            // draft year, e.g. 2027 for the 2026 season's draft
  prospects: Prospect[];
  /** Length 224 (32×7). Each entry = teamIdx of who picks at that overall position. */
  draftOrder: number[];
  /** 0-based overall pick index (0..223). */
  pickIdx: number;
  /** User's remaining scout points (earned weekly during the season). */
  scoutPoints: number;
  completed: boolean;
}

const COLLEGES = [
  'Alabama', 'Georgia', 'Ohio State', 'Michigan', 'Texas', 'Oregon', 'LSU',
  'Penn State', 'Notre Dame', 'USC', 'Florida', 'Clemson', 'Tennessee',
  'Oklahoma', 'Miami', 'Auburn', 'Wisconsin', 'Iowa', 'Washington', 'Utah',
  'Texas A&M', 'Florida State', 'Stanford', 'TCU', 'North Carolina',
  'Pittsburgh', 'Mississippi', 'Kentucky', 'Indiana', 'Boise State',
  'Colorado', 'Arizona', 'Cincinnati', 'NC State', 'Kansas State',
];

const HOMETOWNS = [
  'Houston, TX', 'Atlanta, GA', 'Miami, FL', 'Los Angeles, CA',
  'Chicago, IL', 'Detroit, MI', 'Philadelphia, PA', 'Dallas, TX',
  'Phoenix, AZ', 'Charlotte, NC', 'Tampa, FL', 'Jacksonville, FL',
  'Cleveland, OH', 'Cincinnati, OH', 'Pittsburgh, PA', 'St. Louis, MO',
  'Memphis, TN', 'Nashville, TN', 'Seattle, WA', 'Denver, CO',
  'New Orleans, LA', 'Baltimore, MD', 'Buffalo, NY', 'Newark, NJ',
];

const PROSPECT_FIRSTS = [
  'Tyrese', 'Marcus', 'Devin', 'Jalen', 'Cam', 'Drake', 'Trey', 'Khalil',
  'Brock', 'Jaxon', 'Quinn', 'Reggie', 'Malachi', 'Rashawn', 'Bryce',
  'Tariq', 'Amarius', 'Ladd', 'Kayvon', 'Will', 'Travon', 'Emeka',
  'Damar', 'Xavier', 'Jameson', 'Zion', 'Caleb', 'Bo', 'Drew', 'Anthony',
  'Marvin', 'Rome', 'Olu', 'JJ', 'Joe', 'Garrett', 'Spencer', 'Tre',
];

const PROSPECT_LASTS = [
  'Carter', 'Williams', 'Robinson', 'Henderson', 'Worthy', 'Bowers',
  'Penix', 'Harrison', 'Daniels', 'McCarthy', 'Maye', 'Mitchell',
  'Latham', 'Alt', 'Fashanu', 'Sanders', 'Verse', 'Newton', 'Wiggins',
  'Arnold', 'Kelly', 'Robinson', 'Powers', 'McConkey', 'Pearsall',
  'Coleman', 'Franklin', 'Burton', 'Wilson', 'Murphy', 'Trice', 'Latu',
  'Booker', 'Mims', 'Thomas', 'Estime', 'Allen', 'Tracy',
];

/** Position weights for a realistic 224-prospect class (rough NFL distribution). */
const POS_WEIGHTS: Array<{ pos: Position; w: number }> = [
  { pos: 'QB', w: 14 },  { pos: 'RB', w: 18 },
  { pos: 'WR', w: 30 },  { pos: 'TE', w: 12 },
  { pos: 'LT', w: 10 },  { pos: 'LG', w: 10 }, { pos: 'C', w: 8 },
  { pos: 'RG', w: 10 },  { pos: 'RT', w: 10 },
  { pos: 'LE', w: 12 },  { pos: 'DT', w: 18 }, { pos: 'RE', w: 12 },
  { pos: 'MLB', w: 14 }, { pos: 'OLB', w: 18 },
  { pos: 'CB', w: 22 },  { pos: 'FS', w: 8 },  { pos: 'SS', w: 8 },
  { pos: 'K', w: 4 },    { pos: 'P', w: 4 },
];

function pickPos(): Position {
  const total = POS_WEIGHTS.reduce((a, b) => a + b.w, 0);
  let r = Math.random() * total;
  for (const e of POS_WEIGHTS) { r -= e.w; if (r <= 0) return e.pos; }
  return 'WR';
}

const ARCH_BY_POS: Record<string, Archetype[]> = {
  QB: ['Scrambler', 'Field General', 'Gunslinger', 'Mobile Passer'],
  RB: ['Power', 'Elusive', 'Receiving'],
  WR: ['Deep Threat', 'Route Technician', 'Possession'],
  TE: ['Vertical', 'Blocking', 'Receiving'],
  LT: ['Pass Protector', 'Run Blocker', 'Athletic'],
  LG: ['Pass Protector', 'Run Blocker', 'Athletic'],
  C:  ['Pass Protector', 'Run Blocker', 'Athletic'],
  RG: ['Pass Protector', 'Run Blocker', 'Athletic'],
  RT: ['Pass Protector', 'Run Blocker', 'Athletic'],
  LE: ['Pass Rusher', 'Run Stopper', 'Hybrid'],
  DT: ['Run Stopper', 'Pass Rusher', 'Hybrid'],
  RE: ['Pass Rusher', 'Run Stopper', 'Hybrid'],
  MLB:['Run Stopper', 'Hybrid', 'Ball Hawk'],
  OLB:['Pass Rusher', 'Hybrid', 'Run Stopper'],
  CB: ['Ball Hawk', 'Hybrid', 'Run Stopper'],
  FS: ['Ball Hawk', 'Hybrid'],
  SS: ['Run Stopper', 'Ball Hawk', 'Hybrid'],
  K:  ['Power Leg', 'Accuracy', 'Directional'],
  P:  ['Power Leg', 'Directional', 'Accuracy'],
};

/** Distribution of true OVR across the 224-pick class:
 *  ~6 elite (90-95), ~18 high (85-89), ~36 solid (80-84),
 *  ~60 starter (74-79), ~70 dev (66-73), rest (60-65). */
function rollTrueOvr(overallPickIdx: number): number {
  // First 32 trend much higher; later picks trail off.
  if (overallPickIdx < 6)   return ri(89, 95);
  if (overallPickIdx < 24)  return ri(83, 90);
  if (overallPickIdx < 60)  return ri(78, 85);
  if (overallPickIdx < 110) return ri(72, 80);
  if (overallPickIdx < 170) return ri(66, 74);
  return ri(58, 68);
}

function rollTrueRatings(pos: Position, ovr: number) {
  const base = ovr;
  const j = (delta: number) => clampN(base + ri(-8, 8) + delta, 35, 99);
  const r: Prospect['trueRatings'] = {};
  if (pos === 'QB') {
    r.thp = j(2); r.tha = j(1); r.awr = j(-2); r.spd = j(-12); r.agi = j(-6);
  } else if (pos === 'RB') {
    r.spd = j(4); r.agi = j(3); r.str = j(-2); r.cat = j(-8); r.awr = j(-6);
  } else if (pos === 'WR') {
    r.spd = j(5); r.cat = j(2); r.rte = j(0); r.agi = j(2); r.str = j(-12);
  } else if (pos === 'TE') {
    r.cat = j(0); r.str = j(-2); r.spd = j(-6); r.rte = j(-2);
  } else if (['LT','LG','C','RG','RT'].includes(pos)) {
    r.str = j(6); r.awr = j(-2); r.spd = j(-22); r.agi = j(-10);
  } else if (['LE','DT','RE'].includes(pos)) {
    r.str = j(5); r.psr = j(2); r.spd = j(-8); r.tak = j(2);
  } else if (['MLB','OLB'].includes(pos)) {
    r.tak = j(3); r.awr = j(0); r.spd = j(-2); r.cov = j(-4); r.str = j(-2);
  } else if (pos === 'CB') {
    r.spd = j(5); r.cov = j(3); r.tak = j(-6); r.agi = j(2);
  } else if (['FS','SS'].includes(pos)) {
    r.spd = j(2); r.cov = j(0); r.tak = j(0); r.awr = j(0);
  } else {
    r.awr = j(2); r.str = j(0);
  }
  return r;
}

let _prospectCounter = 0;
function makeProspect(overallIdx: number): Prospect {
  const pos = pickPos();
  const trueOvr = rollTrueOvr(overallIdx);
  const archs = ARCH_BY_POS[pos] ?? ['Hybrid'];
  const arch = archs[ri(0, archs.length - 1)]!;
  const first = PROSPECT_FIRSTS[ri(0, PROSPECT_FIRSTS.length - 1)]!;
  const last  = PROSPECT_LASTS[ri(0, PROSPECT_LASTS.length - 1)]!;
  // Initial public estimate: noisy +/- 8 wobble around true. Scouting tightens.
  const noise = ri(-8, 8);
  const scoutedOvr = clampN(trueOvr + noise, 50, 99);
  _prospectCounter++;
  return {
    id: `p${_prospectCounter}_${Date.now() % 100000}`,
    name: `${first} ${last}`,
    pos,
    age: ri(20, 23),
    college: COLLEGES[ri(0, COLLEGES.length - 1)]!,
    hometown: HOMETOWNS[ri(0, HOMETOWNS.length - 1)]!,
    arch,
    trueOvr,
    scoutedOvr,
    scoutGrade: 0,
    trueRatings: rollTrueRatings(pos, trueOvr),
  };
}

/** Build the 224-pick draft order: non-playoff teams worst→best (1-18),
 *  then losers of each playoff round (WC=19-30, DIV=31-38, CC=39-40, SB=41-42),
 *  then the SB winner picks last (32). For rounds 2-7, repeat the same
 *  round-1 order. */
export function computeDraftOrder(fr: FranchiseState): number[] {
  const standings = computeStandings(fr);
  const sorted = sortByStandings(standings.slice());
  // Playoff finishes for tie-breaker:
  const seedsAFC = computeSeeds(fr, 0);
  const seedsNFC = computeSeeds(fr, 1);
  const playoffSet = new Set<number>([
    ...seedsAFC.map(s => s.teamIdx),
    ...seedsNFC.map(s => s.teamIdx),
  ]);
  // Non-playoff teams: worst record first (reverse standings).
  const nonPlayoff = sorted.filter(s => !playoffSet.has(s.teamIdx)).reverse().map(s => s.teamIdx);
  // Playoff teams: order by exit round (earlier exit = earlier pick).
  // Use playoff matchups to determine who lost where.
  const lostInWC: number[] = [], lostInDIV: number[] = [], lostInCC: number[] = [];
  let lostInSB: number | null = null;
  let wonSB: number | null = fr.champion;
  for (const m of fr.playoffs) {
    if (!m.played || m.homeScore === null || m.awayScore === null) continue;
    const loser = m.homeScore < m.awayScore ? m.homeIdx : m.awayIdx;
    if (m.week === 18) lostInWC.push(loser);
    else if (m.week === 19) lostInDIV.push(loser);
    else if (m.week === 20) lostInCC.push(loser);
    else if (m.week === 21) lostInSB = loser;
  }
  // Sort each tier worst→best by record (reuse standings order).
  const sortedIdxOf = (idx: number) => sorted.findIndex(s => s.teamIdx === idx);
  const sortByRecAsc = (arr: number[]) => arr.slice().sort((a, b) => sortedIdxOf(b) - sortedIdxOf(a));
  const round1: number[] = [
    ...nonPlayoff,
    ...sortByRecAsc(lostInWC),
    ...sortByRecAsc(lostInDIV),
    ...sortByRecAsc(lostInCC),
    ...(lostInSB !== null ? [lostInSB] : []),
    ...(wonSB !== null ? [wonSB] : []),
  ];
  // Pad in case some teams missing (shouldn't happen but defensive)
  for (let i = 0; i < TEAMS.length; i++) {
    if (!round1.includes(i)) round1.unshift(i);
  }
  // Repeat round 1 order for 7 rounds = 224 picks
  const out: number[] = [];
  for (let r = 0; r < 7; r++) out.push(...round1);
  return out;
}

/** Canon rookie prospects — real-world names anchored at known board slots.
 *  Seeded into every generated draft class so users see familiar names. */
const CANON_PROSPECTS: Array<{ name: string; pos: Position; arch: Archetype; trueOvr: number; college: string; age: number }> = [
  { name: 'Jeremiah Love',  pos: 'RB', arch: 'Elusive',           trueOvr: 88, college: 'Notre Dame', age: 21 },
  { name: 'Drew Allar',     pos: 'QB', arch: 'Gunslinger',        trueOvr: 84, college: 'Penn State', age: 22 },
  { name: 'Caleb Downs',    pos: 'FS', arch: 'Ball Hawk',         trueOvr: 90, college: 'Ohio State', age: 21 },
  { name: 'Ryan Williams',  pos: 'WR', arch: 'Deep Threat',       trueOvr: 86, college: 'Alabama',    age: 20 },
];

/** Generate a fresh 224-prospect class for the given draft year. */
export function generateDraftClass(year: number): DraftClass {
  const prospects: Prospect[] = [];
  // Seed canon names first (locked into the top of the board)
  for (const c of CANON_PROSPECTS) {
    _prospectCounter++;
    const noise = ri(-4, 4);
    prospects.push({
      id: `p${_prospectCounter}_${Date.now() % 100000}`,
      name: c.name,
      pos: c.pos,
      age: c.age,
      college: c.college,
      hometown: HOMETOWNS[ri(0, HOMETOWNS.length - 1)]!,
      arch: c.arch,
      trueOvr: c.trueOvr,
      scoutedOvr: clampN(c.trueOvr + noise, 50, 99),
      scoutGrade: 0,
      trueRatings: rollTrueRatings(c.pos, c.trueOvr),
    });
  }
  for (let i = CANON_PROSPECTS.length; i < 224; i++) prospects.push(makeProspect(i));
  // Sort by true OVR descending so the natural order roughly matches "consensus board"
  prospects.sort((a, b) => b.trueOvr - a.trueOvr);
  return {
    year,
    prospects,
    draftOrder: [],         // populated when entering draft (needs final standings)
    pickIdx: 0,
    scoutPoints: 0,
    completed: false,
  };
}

/** Spend N scout points to raise scoutGrade on a prospect.
 *  Raises grade by ~5 per point, max 100. Tightens scoutedOvr toward trueOvr. */
export function scoutProspect(dc: DraftClass, prospectId: string, points: number): boolean {
  if (points <= 0 || dc.scoutPoints < points) return false;
  const p = dc.prospects.find(x => x.id === prospectId);
  if (!p || p.pickedBy !== undefined) return false;
  const newGrade = Math.min(100, p.scoutGrade + points * 5);
  p.scoutGrade = newGrade;
  // scoutedOvr converges: at grade 0 we keep the noisy value; at grade 100 we know exact.
  const t = newGrade / 100;
  p.scoutedOvr = Math.round(p.scoutedOvr * (1 - t) + p.trueOvr * t);
  dc.scoutPoints -= points;
  return true;
}

/** Award scouting points to the user (called weekly in regular season).
 *  Bonus: a high `scoutingAccuracy` attribute on the user's staff profile
 *  yields up to +50% extra points. Floor at the base rate so a low-rated
 *  staff never dips below the standard award. */
export function awardWeeklyScoutPoints(fr: FranchiseState, points = 5): void {
  if (!fr.draftClass) return;
  let total = points;
  const sa = fr.staffProfile?.attributes.scoutingAccuracy;
  if (sa !== undefined) {
    // 70 = neutral baseline, 99 = +50%, 40 = baseline (no penalty)
    const bonus = Math.max(0, (sa - 70) / 60);
    total = Math.round(points * (1 + bonus));
  }
  fr.draftClass.scoutPoints = Math.min(120, fr.draftClass.scoutPoints + total);
}

/** Heuristic: a team's positional need score (higher = bigger hole). */
function teamNeedScore(teamIdx: number, pos: Position, fr: FranchiseState): number {
  const abbr = TEAMS[teamIdx]!.abbr;
  const roster = ROSTER_DB_2026[abbr];
  if (!roster) return 5;
  // Best player at this position currently on roster
  const same = roster.players.filter(p => p.pos === pos);
  // Add this season's signings/draftees too
  const extras = (fr.signings[abbr] ?? []).filter(p => p.pos === pos);
  const all = same.concat(extras);
  if (all.length === 0) return 35;        // gaping hole
  const top = Math.max(...all.map(p => p.ovr));
  // Lower top = bigger need
  return clampN(95 - top, 0, 40);
}

/** CPU pick logic: best available scaled by team need. Uses scoutedOvr-equivalent
 *  (CPU treated as ~70 grade so they have decent but imperfect info).
 *
 *  Staff Identity: when picking on behalf of the user's team (auto-pick / sim-mode),
 *  `attributes.draftStrategy` reduces the random-noise band so a high-DS GM makes
 *  more disciplined, less-random picks (99 DS → ±2, 70 DS → ±4, 40 DS → ±6). */
export function cpuPickProspect(teamIdx: number, dc: DraftClass, fr: FranchiseState): Prospect | null {
  const available = dc.prospects.filter(p => p.pickedBy === undefined);
  if (available.length === 0) return null;
  // CPU "knows" 70% of the gap between scoutedOvr and trueOvr
  const cpuView = (p: Prospect) => Math.round(p.scoutedOvr * 0.3 + p.trueOvr * 0.7);
  // Best 12 by CPU view
  const top = available.slice().sort((a, b) => cpuView(b) - cpuView(a)).slice(0, 12);
  // Staff Identity: noise band scaled by user's draftStrategy when this is the
  // user's team being CPU-picked (auto-pick or sim mode). CPU teams keep ±4.
  let randomBand = 4;
  if (teamIdx === fr.userTeamIdx && fr.staffProfile) {
    const ds = fr.staffProfile.attributes.draftStrategy;
    randomBand = Math.max(1, Math.min(6, 4 - (ds - 70) / 15));
  }
  let best: Prospect | null = null;
  let bestScore = -1;
  for (const p of top) {
    const score = cpuView(p) + teamNeedScore(teamIdx, p.pos, fr) * 0.55 + Math.random() * randomBand;
    if (score > bestScore) { bestScore = score; best = p; }
  }
  return best;
}

/** Hot Seat evaluation — call at end of season (after SB) to determine if the
 *  user's coach gets fired. Threshold defaults to .350 win-pct; a high
 *  `lockerRoomControl` attribute lowers the threshold (more rope), a low one
 *  raises it (tighter leash). No-op when hotSeatModeOn=false; mutates fr.fired. */
export function evaluateHotSeat(fr: FranchiseState, hotSeatModeOn: boolean): {
  fired: boolean; threshold: number; winPct: number;
} {
  const standings = computeStandings(fr);
  const me = standings.find(s => s.teamIdx === fr.userTeamIdx);
  const games = me ? (me.wins + me.losses + me.ties) : 0;
  const winPct = games > 0 && me ? (me.wins + me.ties * 0.5) / games : 1;
  // 70 LRC = baseline .350; 99 = ~.250 (more rope); 40 = ~.453 (tight leash)
  const lrc = fr.staffProfile?.attributes.lockerRoomControl ?? 70;
  const threshold = Math.max(0.15, Math.min(0.55, 0.350 - (lrc - 70) / 290));
  const fired = !!hotSeatModeOn && winPct < threshold;
  if (fired) {
    fr.fired = true;
    pushFeed(fr, `🔥 HOT SEAT: Ownership has fired you after a ${(winPct * 100).toFixed(1)}% season.`);
  }
  return { fired, threshold, winPct };
}

/** Assign a pick to a team. Mutates the prospect + adds them to the team's
 *  roster signings so they show up in future ratings. */
export function makePick(fr: FranchiseState, dc: DraftClass, prospect: Prospect, teamIdx: number): void {
  const overall = dc.pickIdx + 1;
  prospect.pickedBy = teamIdx;
  prospect.pickNum = overall;
  // Add to team signings (uses RatedPlayer shape from the prospect's true ratings)
  const abbr = TEAMS[teamIdx]!.abbr;
  if (!fr.signings[abbr]) fr.signings[abbr] = [];
  // Generate a unique jersey number not already on roster
  const used = new Set<number>([
    ...(ROSTER_DB_2026[abbr]?.players.map(p => p.num) ?? []),
    ...fr.signings[abbr].map(p => p.num),
  ]);
  let num = ri(20, 95);
  for (let tries = 0; tries < 50 && used.has(num); tries++) num = ri(1, 99);
  // Deterministic fallback: walk 1..99 to guarantee uniqueness if random missed.
  if (used.has(num)) {
    for (let n = 1; n <= 99; n++) { if (!used.has(n)) { num = n; break; } }
  }
  const rated: RatedPlayer = {
    num,
    name: prospect.name,
    pos: prospect.pos,
    ovr: prospect.trueOvr,
    arch: prospect.arch,
    ...prospect.trueRatings,
  };
  fr.signings[abbr].push(rated);
  dc.pickIdx += 1;
  if (dc.pickIdx >= dc.draftOrder.length) dc.completed = true;
}

/** Apply per-season aging to all NFL rosters.
 *  OVR peaks around age 27, then declines steadily.
 *  Call once per franchise season rollover (`advanceToNewSeason`).
 *
 *  Birthday-aware age: if `p.birthday` is set (ISO "YYYY-MM-DD") and
 *  `seasonYear` is provided, the player's age is derived exactly from their
 *  birth year so ages stay accurate across multi-season franchises.
 *  Players with a birthday on or after Sept 17 in the current season
 *  (i.e. the NFL season year) will have that birthday reflected.
 *
 *  DEVELOPER NOTE — to update ages:
 *    Simply set `birthday` in the player's roster2026.ts entry; this function
 *    will derive the correct age automatically each offseason rollover.
 */
export function ageRostersForNewSeason(seasonYear?: number): void {
  for (const abbr of Object.keys(ROSTER_DB_2026)) {
    const db = ROSTER_DB_2026[abbr];
    if (!db) continue;
    const toRetire: number[] = [];
    db.players.forEach((p, idx) => {
      if (!p.age) return;
      // Birthday-aware: derive exact age from birth year if data available
      if (p.birthday && seasonYear) {
        const birthYear = parseInt(p.birthday.slice(0, 4), 10);
        // Season N runs Sep N – Feb N+1. Age as of this season = N – birthYear.
        // (Their Nth-year birthday occurs during the season they are that age.)
        p.age = seasonYear - birthYear;
      } else {
        p.age += 1;
      }
      const a = p.age;
      if (a <= 24) {
        // Still developing — possible +1-2 OVR
        p.ovr = Math.min(99, p.ovr + (Math.random() < 0.55 ? 1 : 0) + (Math.random() < 0.25 ? 1 : 0));
      } else if (a <= 27) {
        // Prime years — slight upside
        if (Math.random() < 0.25) p.ovr = Math.min(99, p.ovr + 1);
      } else if (a <= 30) {
        // Post-prime plateau — mild decline risk
        p.ovr = Math.max(60, p.ovr - (Math.random() < 0.45 ? 1 : 0));
      } else if (a <= 34) {
        // Early decline ~1pt/yr average
        p.ovr = Math.max(55, p.ovr - 1 - (Math.random() < 0.35 ? 1 : 0));
      } else {
        // Steep decline ~2-3pt/yr
        p.ovr = Math.max(50, p.ovr - 2 - (Math.random() < 0.45 ? 1 : 0));
        // Retirement eligibility: 38+ with OVR < 72
        if (a >= 38 && p.ovr < 72 && Math.random() < 0.70) toRetire.push(idx);
      }
    });
    // Remove retirees (highest index first to preserve positions)
    for (const idx of [...toRetire].sort((a, b) => b - a)) {
      db.players.splice(idx, 1);
    }
  }
}

/** Roll the franchise into a fresh new season: age rosters, reset schedule,
 *  increment season counter, clear per-season data. */
export function advanceToNewSeason(fr: FranchiseState): void {
  // ── Archive current-season stats into history before wiping ──────────────
  if (!fr.seasonStatHistory) fr.seasonStatHistory = {};
  for (const [key, stat] of Object.entries(fr.seasonStats)) {
    if (stat.games === 0) continue;
    const abbr = key.split('|')[0] ?? '';
    if (!fr.seasonStatHistory[key]) fr.seasonStatHistory[key] = [];
    fr.seasonStatHistory[key]!.push({ season: fr.season, abbr, stat: { ...stat } });
    // Keep at most 15 historical seasons per player
    if (fr.seasonStatHistory[key]!.length > 15) fr.seasonStatHistory[key]!.shift();
  }

  fr.season += 1;
  fr.week = 1;
  fr.champion = null;
  fr.runnerUp = null;
  fr.seasonStats = {};
  fr.signings = {};
  fr.freeAgents = generateFreeAgents(fr.season);
  fr.schedule = generateSchedule();
  fr.playoffs = [];
  fr.feed = [`Season ${fr.season} is underway — good luck, Coach!`];
  fr.draftClass = undefined;
  // Fan engagement regresses slightly to 50 each off-season
  fr.fanEngagement = Math.round(((fr.fanEngagement ?? 50) * 0.80) + 50 * 0.20);
  ageRostersForNewSeason(fr.season);
}

/** Returns the team currently on the clock, or null when draft is over. */
export function teamOnClock(dc: DraftClass): number | null {
  if (dc.completed || dc.pickIdx >= dc.draftOrder.length) return null;
  return dc.draftOrder[dc.pickIdx] ?? null;
}

/** Round number (1-7) for the current pick. */
export function currentRound(dc: DraftClass): number {
  return Math.floor(dc.pickIdx / 32) + 1;
}

/** Pick number within the current round (1-32). */
export function pickInRound(dc: DraftClass): number {
  return (dc.pickIdx % 32) + 1;
}


// ═══════════════════════════════════════════════════════════════════════════
//   QUERY HELPERS  —  roster · player cards · team history · injury reports
// ═══════════════════════════════════════════════════════════════════════════

/** Full combined roster for any team: base DB players + current FA signings.
 *  Safe to call with or without a franchise save (fr = null → base only). */
export function getAnyTeamRoster(abbr: string, fr?: FranchiseState | null): RatedPlayer[] {
  const base   = ROSTER_DB_2026[abbr]?.players ?? [];
  const extras = fr ? (fr.signings[abbr] ?? []) : [];
  return [...base, ...extras];
}

/** Rich player summary card. Combines live OVR, season stats, history, awards,
 *  and current injury/IR status into a single convenient object for the UI. */
export interface PlayerCard {
  name: string;
  pos: string;
  ovr: number;
  abbr: string;
  /** Season-to-date stats (null if not yet tracked). */
  currentSeason: SeasonStat | null;
  /** Historical season entries from previous seasons (newest first). */
  history: SeasonStatEntry[];
  /** All awards this player has won across all seasons in this franchise. */
  awards: AwardEntry[];
  /** True if the player is currently on the Injury Reserve list. */
  onIR: boolean;
  /** True if the player has an active week-to-week injury. */
  injured: boolean;
  /** Weeks remaining on a w2w injury (undefined if healthy). */
  weeksOut?: number;
}

/** Build a PlayerCard for a given playerKey (`${abbr}|${num}|${pos}`).
 *  Returns null if the player cannot be found on any roster. */
export function getPlayerCard(fr: FranchiseState, key: string): PlayerCard | null {
  const parts = key.split('|');
  if (parts.length < 3) return null;
  const [abbr, numStr, pos] = parts as [string, string, string];
  const num = parseInt(numStr, 10);
  if (isNaN(num)) return null;
  const allPlayers = getAnyTeamRoster(abbr, fr);
  const p = allPlayers.find(pp => pp.num === num && pp.pos === pos);
  if (!p) return null;
  const injEntry = (fr.injuries ?? []).find(i => i.playerKey === key);
  return {
    name:          p.name,
    pos:           p.pos,
    ovr:           p.ovr,
    abbr,
    currentSeason: fr.seasonStats[key] ?? null,
    history:       fr.seasonStatHistory?.[key] ?? [],
    awards:        (fr.awards ?? []).filter(a => a.playerName === p.name),
    onIR:          (fr.irSlots ?? []).some(s => s.playerKey === key),
    injured:       !!injEntry,
    weeksOut:      injEntry?.weeksOut,
  };
}

/** Summary of a team's franchise history (seasons, championships, W-L). */
export interface TeamHistorySummary {
  abbr: string;
  /** Number of seasons this team has been the user's franchise team. */
  seasonCount: number;
  championships: number;
  playoffAppearances: number;
  allTimeWins: number;
  allTimeLosses: number;
}

/** Build a history summary for a given teamIdx within this franchise save.
 *  Only counts seasons where the user controlled that team. */
export function getTeamHistory(fr: FranchiseState, teamIdx: number): TeamHistorySummary {
  const abbr      = TEAMS[teamIdx]?.abbr ?? '';
  const mySeasons = fr.history.filter(h => h.userTeamIdx === teamIdx);
  let wins = 0, losses = 0;
  for (const h of mySeasons) {
    const [w, l] = h.userRecord.split('-').map(n => parseInt(n, 10));
    wins   += isNaN(w!) ? 0 : w!;
    losses += isNaN(l!) ? 0 : l!;
  }
  return {
    abbr,
    seasonCount:         mySeasons.length,
    championships:       mySeasons.filter(h => h.userWonChampionship).length,
    playoffAppearances:  mySeasons.filter(h => h.userMadePlayoffs).length,
    allTimeWins:  wins,
    allTimeLosses: losses,
  };
}

/** Active injury + IR status for one team (or the whole league if abbr omitted). */
export interface InjuryReport {
  /** Week-to-week / game-time injuries still counting down. */
  active: Array<{
    playerKey: string;
    pos: string;
    weeksOut: number;
    severity: 'minor' | 'major';
  }>;
  /** Players on the Injury Reserve list. */
  onIR: Array<{
    playerKey: string;
    pos: string;
    name: string;
    ovr: number;
    weeksRemaining: number;
    designatedReturn?: boolean;
  }>;
}

/** Build an injury report.  Pass a team abbr to filter to one team,
 *  or omit it to get the full league injury picture. */
export function getInjuryReport(fr: FranchiseState, abbr?: string): InjuryReport {
  const match = (key: string) => !abbr || key.startsWith(abbr + '|');
  return {
    active: (fr.injuries ?? [])
      .filter(i => match(i.playerKey))
      .map(i => ({
        playerKey: i.playerKey,
        pos:       i.playerKey.split('|')[2] ?? '',
        weeksOut:  i.weeksOut,
        severity:  i.severity,
      })),
    onIR: (fr.irSlots ?? [])
      .filter(s => match(s.playerKey))
      .map(s => ({
        playerKey:        s.playerKey,
        pos:              s.pos,
        name:             s.name,
        ovr:              s.ovr,
        weeksRemaining:   s.weeksRemaining,
        designatedReturn: s.designatedReturn,
      })),
  };
}

