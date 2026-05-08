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
import { ROSTER_DB_2026 } from './roster2026';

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

export interface FranchiseState {
  /** Format version — bump when shape changes so old saves are dropped. */
  v: 1;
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
/** Composite team rating 0-99: top-22 OVR avg + small coach bump. Falls back
 *  to 75 (league average) if the team has no rating DB entry. */
export function teamRating(teamIdx: number): number {
  const team = TEAMS[teamIdx];
  if (!team) return 75;
  const db = ROSTER_DB_2026[team.abbr];
  if (!db) return 75;
  const sorted = db.players.slice().sort((a, b) => b.ovr - a.ovr);
  const top = sorted.slice(0, Math.min(22, sorted.length));
  if (!top.length) return 75;
  const avg = top.reduce((s, p) => s + p.ovr, 0) / top.length;
  // Small coaching bump (gameAdjustment + hcAggressiveness contribute marginally)
  const c = db.coaching;
  const coachBoost =
    ((c.gameAdjustment ?? 75) - 75) * 0.04 +
    ((c.hcAggressiveness ?? 75) - 75) * 0.02;
  return avg + coachBoost;
}

/** Simulate a single game. Pure function (uses Math.random internally).
 *  Returns realistic scores in the 7-42 typical NFL range. */
export function simGame(homeIdx: number, awayIdx: number): { homeScore: number; awayScore: number } {
  const homeR = teamRating(homeIdx) + 2.5; // home-field bump (~2.5 pts)
  const awayR = teamRating(awayIdx);
  const diff = homeR - awayR;              // typically -25..+25
  // Base expected points around 22 each, modulated by rating diff
  const baseHome = 22 + diff * 0.45;
  const baseAway = 22 - diff * 0.45;
  // RNG: big spread for upsets (±13)
  const homeScore = Math.max(0, Math.round(baseHome + (Math.random() - 0.5) * 26));
  const awayScore = Math.max(0, Math.round(baseAway + (Math.random() - 0.5) * 26));
  // Avoid ties most of the time — bump the higher-rated team by a FG
  if (homeScore === awayScore && Math.random() < 0.85) {
    return diff >= 0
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
  const played: Matchup[] = [];
  for (const m of fr.schedule) {
    if (m.week !== week || m.played) continue;
    if (skipUserTeamIdx !== null && (m.homeIdx === skipUserTeamIdx || m.awayIdx === skipUserTeamIdx)) continue;
    const { homeScore, awayScore } = simGame(m.homeIdx, m.awayIdx);
    m.homeScore = homeScore;
    m.awayScore = awayScore;
    m.played = true;
    played.push(m);
  }
  return played;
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
  });
  const standings: TeamStanding[] = [];
  for (let i = 0; i < 32; i++) standings.push(init(i));
  for (const m of fr.schedule) {
    if (!m.played || m.homeScore === null || m.awayScore === null) continue;
    const h = standings[m.homeIdx]!, a = standings[m.awayIdx]!;
    h.pf += m.homeScore; h.pa += m.awayScore;
    a.pf += m.awayScore; a.pa += m.homeScore;
    const sameDiv  = divIdxOf(m.homeIdx)  === divIdxOf(m.awayIdx);
    const sameConf = confIdxOf(m.homeIdx) === confIdxOf(m.awayIdx);
    if (m.homeScore > m.awayScore) {
      h.wins++; a.losses++;
      if (sameDiv)  { h.divWins++;  a.divLosses++; }
      if (sameConf) { h.confWins++; a.confLosses++; }
    } else if (m.homeScore < m.awayScore) {
      a.wins++; h.losses++;
      if (sameDiv)  { a.divWins++;  h.divLosses++; }
      if (sameConf) { a.confWins++; h.confLosses++; }
    } else {
      h.ties++; a.ties++;
      if (sameDiv)  { h.divTies++;  a.divTies++; }
      if (sameConf) { h.confTies++; a.confTies++; }
    }
  }
  return standings;
}

export function winPct(s: TeamStanding): number {
  const g = s.wins + s.losses + s.ties;
  return g === 0 ? 0 : (s.wins + s.ties * 0.5) / g;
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
    let { homeScore, awayScore } = simGame(m.homeIdx, m.awayIdx);
    // Playoffs cannot tie — overtime: bump the higher-rated team by 3
    if (homeScore === awayScore) {
      const diff = teamRating(m.homeIdx) - teamRating(m.awayIdx);
      if (diff >= 0) homeScore += 3; else awayScore += 3;
    }
    m.homeScore = homeScore; m.awayScore = awayScore; m.played = true;
    played.push(m);
  }
  return played;
}

// ── Franchise lifecycle ─────────────────────────────────────────────────────
export function createFranchise(userTeamIdx: number, season = 2026): FranchiseState {
  return {
    v: 1, season, week: 1, userTeamIdx,
    schedule: generateSchedule(),
    playoffs: [],
    champion: null, runnerUp: null,
    history: [],
    feed: [`Welcome to the ${season} season, Coach.`],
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
    const parsed = JSON.parse(raw) as FranchiseState;
    if (parsed?.v !== 1) return null;
    return parsed;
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
  if (week === 21) return 'Super Bowl';
  return 'Offseason';
}
