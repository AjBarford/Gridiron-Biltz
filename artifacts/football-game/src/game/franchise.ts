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
import { SHARED_FIRST_NAMES, SHARED_LAST_NAMES, SHARED_HOMETOWNS } from './identityCatalog';
import type { PlayerStatLine } from './types';
import {
  ROSTER_DB_2026,
  getStarter,
  validateRatedPlayer,
  type RatedPlayer,
  type Position,
  type Archetype,
  type CoachingStaff,
  type TeamRoster2026,
  type SharedPlayerPersonality,
} from './roster2026';
import { sharedIdentityFromCareer, type CareerSaveSlot } from './career';
import {
  getEra, getEraYearProfile, generateOffseasonRecap,
  type EraId,
} from './eras';
import { getEraLeagueRosters } from './eraRosters';
import {
  resolveFranchiseMomentumMoment,
  type FranchiseMomentumMoment,
  type SimulatedDriveSummary,
} from './world/momentumMoments';
import {
  applyGMOverride,
  getGMOverride,
} from './gmOverrides';
import {
  createTeamGMProfile,
  gmRatingsFor,
  normalizeStaffAssignments,
  resolveStaffEffects,
  type StaffAssignments,
  type StaffProfile,
  type TeamGMProfile,
} from './staffProfile';
import {
  badgeDevelopmentMultiplier,
  evolveRankedBadges,
  materializeGameplayDNA,
  rankedBadgesForPlayer,
  type RankedBadge,
} from './dna';
import {
  advanceFromPreseasonCutWeek,
  assignByeWeeks,
  franchiseSeasonRules,
  generatePreseasonSchedule,
  manualPreseasonCutsBlockAction,
  manualPreseasonCutsPending,
  phaseLabel,
  repairByeWeeks,
  resolveFranchiseOvertimeScore,
  resolvePlayoffResultWithRatings,
  shuffleSchedule as shuffle,
  type OvertimePoints,
  type OvertimeTeamSide,
  type PlayoffResolution,
} from './franchise/scheduleSimulation';
import {
  salaryCapSummaryForRoster,
} from './franchise/rosterContracts';
import {
  addOwnerCurrency,
  awardFranchiseGridironCoinsInState,
  normalizeSharedGridironCoinsInState,
  ownerPromotionCode,
  ownerPromotionCost,
  ownerPromotionImpact,
  ownerPromotionLabel,
  ownerPromotionOperatingExpense,
  roundOwnerCurrency,
  spendFranchiseGridironCoinsInState,
} from './franchise/ownerEconomy';
import {
  completeQueuedStadiumUpgrades,
  scheduleStadiumUpgrade,
} from './franchise/stadiumUpgrades';
import {
  persistSharedGridironCoins,
  readFranchiseSnapshot,
  removeFranchiseSnapshot,
  storeFranchiseSnapshot,
} from './franchise/persistence';

export {
  advanceFromPreseasonCutWeek,
  assignByeWeeks,
  franchiseSeasonRules,
  generatePreseasonSchedule,
  manualPreseasonCutsBlockAction,
  manualPreseasonCutsPending,
  phaseLabel,
  PRESEASON_CUTS_REQUIRED_MESSAGE,
  repairByeWeeks,
  resolveFranchiseOvertimeScore,
  resolvePlayoffResultWithRatings,
} from './franchise/scheduleSimulation';
export type {
  FranchiseSeasonRules,
  OvertimePoints,
  OvertimeTeamSide,
  PlayoffRatingResolver,
  PlayoffResolution,
} from './franchise/scheduleSimulation';
import {
  contractGuaranteeTypeLabel,
  contractValuePresentation,
  hasSeasonalGuaranteeSchedule,
  SALARY_CAP_M,
  seasonalGuaranteeLabel,
  TRADE_PICK_VALUES,
  tradePackageValue,
  tradePlayerValue,
  TOP22_ROSTER_SLOTS,
  TOP22_SALARY_SCALE_M_PER_OVR,
} from './franchise/rosterContracts';
export {
  contractGuaranteeTypeLabel,
  contractValuePresentation,
  hasSeasonalGuaranteeSchedule,
  SALARY_CAP_M,
  seasonalGuaranteeLabel,
  TRADE_PICK_VALUES,
  tradePackageValue,
  tradePlayerValue,
  TOP22_ROSTER_SLOTS,
  TOP22_SALARY_SCALE_M_PER_OVR,
};
export type { ContractValuePresentation, SalaryCapSummary } from './franchise/rosterContracts';
export {
  addOwnerCurrency,
  ownerPromotionCode,
  ownerPromotionCost,
  ownerPromotionImpact,
  ownerPromotionLabel,
  ownerPromotionOperatingExpense,
  roundOwnerCurrency,
} from './franchise/ownerEconomy';
export {
  STADIUM_PROJECTS,
  canScheduleStadiumUpgrade,
  completeQueuedStadiumUpgrades,
  scheduleStadiumUpgrade,
  stadiumProjectLevel,
  stadiumUpgradeCost,
  snapshotStadiumRenovation,
} from './franchise/stadiumUpgrades';
export type {
  StadiumProjectDef,
  StadiumProjectId,
  StadiumQueuedUpgrade,
  StadiumRenovationState,
} from './types';
export {
  compactFranchiseForPersistence,
  FRANCHISE_STORAGE_KEY,
} from './franchise/persistence';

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

// ── Era-aware roster database resolution ────────────────────────────────────
/**
 * Returns the roster database (abbr → TeamRoster2026) that should back all
 * sim/rating lookups for a franchise: the hand-authored modern ROSTER_DB_2026
 * for 'modern'/unset eras, or a procedurally generated era/year-specific
 * league for historical eras. The generated league is deterministic + cached
 * (keyed by era + the franchise's creation year), so in-place edits made via
 * normal roster mutation (signings, cuts, draft picks) persist for the
 * lifetime of the franchise.
 */
export function rosterDbFor(fr?: FranchiseState | null): Record<string, TeamRoster2026> {
  if (fr?.leagueRosterDb) return fr.leagueRosterDb;
  const eraId = fr?.eraId ?? 'modern';
  if (eraId === 'modern') return ROSTER_DB_2026;
  const profile = getEraYearProfile(eraId, fr?.eraStartYear ?? fr?.season ?? 2026);
  const year = profile.year;
  // No franchise context (e.g. an era preview before any franchise exists) —
  // fall back to the shared, era/year-keyed generation cache.
  if (!fr) return getEraLeagueRosters(eraId, year);
  // Give the franchise its own persisted copy the first time it's read, so
  // in-game mutations (trades, cuts, signings, OVR drift) survive reloads
  // and never bleed into another franchise sharing the same era + year, nor
  // get discarded by a later Era Roster Editor template edit.
  if (!fr.eraRosterDb) {
    fr.eraRosterDb = cloneRosterDb(getEraLeagueRosters(eraId, year));
  }
  return fr.eraRosterDb;
}

/** Deep-clone a generated roster DB so a franchise's copy is fully
 *  independent of the shared template cache in eraRosters.ts. */
function cloneRosterDb(db: Record<string, TeamRoster2026>): Record<string, TeamRoster2026> {
  if (typeof structuredClone === 'function') return structuredClone(db);
  return JSON.parse(JSON.stringify(db));
}

export function applyLeagueStartOptions(fr: FranchiseState, opts: {
  ownerMode?: boolean;
  salaryCapOn?: boolean;
  fantasyDraftOn?: boolean;
}): void {
  fr.ownerMode = opts.ownerMode === true;
  fr.salaryCapOn = opts.salaryCapOn !== false;
  fr.fantasyDraftOn = opts.fantasyDraftOn === true;
  if (fr.salaryCapOn === false) {
    fr.feed = [`Salary cap is OFF — spend like an arcade GM.`, ...(fr.feed ?? [])].slice(0, 8);
  }
  if (fr.fantasyDraftOn) runOpeningFantasyDraft(fr);
}

export function toggleSalaryCap(fr: FranchiseState, on: boolean): void {
  fr.salaryCapOn = on;
  fr.feed = [`Salary cap ${on ? 'ON' : 'OFF — arcade spending'}.`, ...(fr.feed ?? [])].slice(0, 8);
}

/** Snake-deal current league talent so every club starts from a mixed board. */
export function runOpeningFantasyDraft(fr: FranchiseState): void {
  const probe: FranchiseState = { ...fr, leagueRosterDb: undefined };
  const template = cloneRosterDb(rosterDbFor(probe));
  const order = TEAMS.map(team => team.abbr);
  const userAbbr = TEAMS[fr.userTeamIdx]?.abbr;
  if (userAbbr) {
    const idx = order.indexOf(userAbbr);
    if (idx > 0) {
      order.splice(idx, 1);
      order.unshift(userAbbr);
    }
  }
  const pool = order.flatMap(abbr => (template[abbr]?.players ?? []).slice());
  pool.sort((a, b) => (Number(b.ovr) || 0) - (Number(a.ovr) || 0));
  const buckets: Record<string, typeof pool> = {};
  for (const abbr of order) buckets[abbr] = [];
  let pick = 0;
  while (pool.length) {
    const round = Math.floor(pick / order.length);
    const slot = pick % order.length;
    const abbr = round % 2 === 0 ? order[slot]! : order[order.length - 1 - slot]!;
    buckets[abbr]!.push(pool.shift()!);
    pick += 1;
  }
  for (const abbr of order) {
    const roster = template[abbr];
    if (!roster) continue;
    template[abbr] = { ...roster, players: buckets[abbr] ?? [] };
  }
  fr.leagueRosterDb = template;
  fr.fantasyDraftOn = true;
  fr.feed = [
    `Fantasy draft locked — ${userAbbr ?? 'you'} picked first in a 32-team snake.`,
    ...(fr.feed ?? []),
  ].slice(0, 8);
}

// ── Types ───────────────────────────────────────────────────────────────────
/** Exact conversion outcomes attached to a completed game's summary. */
export interface ConversionSummary {
  extraPointAttempts: number;
  extraPointsMade: number;
  twoPointAttempts: number;
  twoPointsMade: number;
}

export function emptyConversionSummary(): ConversionSummary {
  return {
    extraPointAttempts: 0,
    extraPointsMade: 0,
    twoPointAttempts: 0,
    twoPointsMade: 0,
  };
}

/** Apply one already-resolved live conversion without introducing another roll. */
export function applyConversionResult(
  summary: ConversionSummary,
  conversion: 'extra_point' | 'two_point',
  succeeded: boolean,
): ConversionSummary {
  return {
    extraPointAttempts: summary.extraPointAttempts + (conversion === 'extra_point' ? 1 : 0),
    extraPointsMade: summary.extraPointsMade + (conversion === 'extra_point' && succeeded ? 1 : 0),
    twoPointAttempts: summary.twoPointAttempts + (conversion === 'two_point' ? 1 : 0),
    twoPointsMade: summary.twoPointsMade + (conversion === 'two_point' && succeeded ? 1 : 0),
  };
}

export function conversionPoints(summary: ConversionSummary): number {
  return summary.extraPointsMade + summary.twoPointsMade * 2;
}

/**
 * Build the replay-safe conversion record used for matchups saved before
 * exact live conversion outcomes were persisted.
 *
 * A final score cannot prove how many touchdowns, missed kicks, or two-point
 * tries occurred. We therefore only credit complete seven-point scoring
 * blocks as made extra points, leave any remainder unclassified, and never
 * manufacture a two-point attempt. This is deterministic and intentionally
 * conservative: historical box scores do not present an invented miss or
 * two-point result as fact.
 */
export function historicalConversionSummary(score: number): ConversionSummary {
  const safeScore = Number.isFinite(score) ? Math.max(0, Math.floor(score)) : 0;
  const inferredExtraPoints = Math.floor(safeScore / 7);
  return {
    extraPointAttempts: inferredExtraPoints,
    extraPointsMade: inferredExtraPoints,
    twoPointAttempts: 0,
    twoPointsMade: 0,
  };
}

/**
 * Interface representing a scheduled game matchup.
 */
export interface Matchup {
  week: number;
  homeIdx: number;
  awayIdx: number;
  homeScore: number | null;
  awayScore: number | null;
  played: boolean;
  kickoffTime?: 'TNF' | 'SNF' | 'MNF' | 'Sunday_1pm' | 'Sunday_4pm';
  isRivalry?: boolean;
  rewardsApplied?: boolean;
  /** Persisted owner-mode gate metrics for this home game. */
  ownerAttendance?: number;
  ownerCapacity?: number;
  ownerSalesRevenue?: number;
  ownerUnitsSold?: number;
  ownerProfit?: number;
  ownerRevenue?: number;
  /** Saved pre-game owner forecast for this home date's active pricing plan. */
  ownerForecastAttendance?: number;
  ownerForecastRevenue?: number;
  /** Persisted guard against crediting the same completed home game twice. */
  ownerRevenueCredited?: boolean;
  /** Bounded deterministic drive evidence for simulated-game recaps. */
  driveSummary?: SimulatedDriveSummary[];
  /** Resolved recap moment derived from saved game evidence. */
  momentumMoment?: FranchiseMomentumMoment;
  /** Playoff round label when applicable (e.g. 'WC', 'DIV', 'CONF', 'SB'). */
  round?: string | number;
  /** Conference index (0 = AFC, 1 = NFC) for playoff matchups. */
  conference?: number;
  /** Conversion breakdown for the home team (persisted after migration). */
  homeConversionSummary?: ConversionSummary;
  /** Conversion breakdown for the away team (persisted after migration). */
  awayConversionSummary?: ConversionSummary;
}

/**
 * Add missing conversion summaries to one completed matchup.
 *
 * Existing summaries are exact live-game data and must never be replaced.
 * Each side is migrated independently so a partially written historical
 * record can be repaired without disturbing the side that is already exact.
 */
export function migrateMatchupConversions(matchup: Matchup): boolean {
  if (!matchup.played ||
      typeof matchup.homeScore !== 'number' || !Number.isFinite(matchup.homeScore) ||
      typeof matchup.awayScore !== 'number' || !Number.isFinite(matchup.awayScore)) {
    return false;
  }

  let changed = false;
  if (!matchup.homeConversionSummary) {
    matchup.homeConversionSummary = historicalConversionSummary(matchup.homeScore);
    changed = true;
  }
  if (!matchup.awayConversionSummary) {
    matchup.awayConversionSummary = historicalConversionSummary(matchup.awayScore);
    changed = true;
  }
  return changed;
}

/** Rich news feed item with interactive metadata */
export interface FeedItem {
  id: string;
  timestamp: number;      // ms since epoch
  type: 'game_result' | 'injury' | 'signing' | 'trade' | 'award' | 'milestone' | 'draft' | 'rumor' | 'hof';
  headline: string;
  body: string;
  /** Player names that are clickable (linked to player cards) */
  playerTags?: { name: string; abbr: string; pos: string; ovr?: number }[];
  teamTag?: string;       // team abbr
  icon?: string;          // emoji prefix
  week?: number;
  season?: number;
  /** Opaque prospect identity for disclosure-safe scouting wire actions. */
  prospectId?: string;
  /** Draft class that owns prospectId; prevents old notes opening a new class. */
  draftClassYear?: number;
  /** Fantasy-football flavor callout shown on the FANTASY tab (immersion only). */
  fantasyAdvice?: string;
}

export interface SeasonRecord {
  season: number;
  champion: number;
  runnerUp: number;
  userTeamIdx: number;
  userRecord: string; // e.g. "11-6"
  userMadePlayoffs: boolean;
  userWonChampionship: boolean;

  // ── High-IQ Tiebreakers & Stat Tracking ──
  pointsFor?: number;         // Total points scored by user team across the season
  pointsAgainst?: number;     // Total points allowed by user team across the season
  pointDifferential?: number; // Net score (PF - PA) used for official playoff tiebreakers

  // ── Record Splits & Streaks ──
  homeRecord?: string;        // e.g., "6-2" home-field breakdown
  awayRecord?: string;        // e.g., "5-4" road breakdown
  divRecord?: string;         // e.g., "4-2" internal division record tracking
  confRecord?: string;        // e.g., "8-4" conference record for wild-card seeding
  streak?: string;            // e.g., "W3" or "L1" momentum indicator for hub display
}

/** Per-player season-cumulative stat line. */
export interface SeasonStat {
  games: number;

  // ── Passing ──
  passYds: number;
  passTD: number;
  passInt: number;
  passAtt?: number;  // Moved from optional group down below if needed, or kept consistent
  passCmp?: number;

  // ── Rushing ──
  rushYds: number;
  rushTD: number;
  rushAtt?: number;
  rushLng?: number;   // Added high-IQ longest run metric

  // ── Receiving ──
  rec: number;
  recYds: number;
  recTD: number;
  recTgt?: number;
  recLng?: number;   // Added high-IQ longest catch metric

  // ── Defense & Turnovers ──
  sacks: number;
  ints: number;      // Interceptions caught
  tackles: number;
  tfl?: number;
  pbu?: number;      // Pass breakups
  ff?: number;       // Forced fumbles
  fr?: number;       // Added fumble recoveries
  defensiveTD?: number; // Added pick-six / scoop-and-score tracker
  fumbles?: number;  // Total fumbles put on the ground
  fumLost?: number;  // Fumbles lost to opponents

  // ── Special Teams (Kicking/Punting) ──
  fgMade: number;
  fgAtt: number;
  fgLong?: number;
  xpMade?: number;
  xpAtt?: number;
  punts?: number;     // Added punter tracking
  puntYds?: number;
  puntLng?: number;
  puntI20?: number;   // Punts inside the 20

  // ── Return Game ──
  kickRet?: number;   // Kick returns
  kickRetYds?: number;
  kickRetTD?: number;  // Return touchdowns
  puntRet?: number;   // Punt returns
  puntRetYds?: number;
  puntRetTD?: number;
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

// ── Player Personality System ──────────────────────────────────────────────────
export type PlayerPersonalityData = SharedPlayerPersonality;

const _TRAITS = [ 'Leader', 'Quiet Pro', 'Mentor', 'Competitor', 'Team Player', 'Grinder', 'Veteran Presence', 'Game Changer', 'Gunslinger', 'Clutch Performer', 'Film Room Junkie', 'Cap-Friendly', 'Locker Room Glue', 'Workaholic', 'Raw Prospect', 'System Player', 'Iron Man', 'Boom or Bust', 'High-IQ Tactical', 'Showman', 'Underdog Mentality', 'Legacy Builder', 'Media Darling', 'Consistent Performer', 'Rivalry-Driven', 'Speed Demon', 'Technician', 'Tone Setter', 'Chess Player', 'Alpha Closer', 'Blue-Collar Ace',

  // New Additions: Inspired by Real NFL Personalities & Playstyles
  'Ice Water',               // Inspired by cool, unflappable QBs (e.g., Tom Brady, Joe Burrow, Jalen Hurts)
  'Gridiron Showman',        // Flashy playmaker who loves the spotlight and end-zone celebrations (e.g., Travis Kelce, Deion Sanders)
  'Big Game Hunter',         // Elevates play drastically during primetime or playoffs
  'Hyper-Competitive',       // Intense drive that sometimes borders on fiery or eccentric (e.g., Tom Brady, Michael Jordan-esque intensity)
  'Clipboard General',       // Exceptional understanding of the playbook, acts like an extra coach
  'Locker Room Spark',       // High energy, keeps morale up, massive personality (e.g., Jameis Winston, Chad Ochocinco vibes)
  'Social Media Savvy',      // Thrives on public attention, brand building, and media presence
  'Relentless Motor',        // Never stops hustling on every single snap, whistle to whistle (e.g., T.J. Watt, J.J. Watt)
  'Loose Cannon',            // High-variance player; can pull off a miracle play or a devastating mistake (e.g., Johnny Manziel, Jameis Winston style)
  'Procrastinator',          // Talented athlete who might slack off in practice or film study until game day wakes them up
  'Chip on Shoulder',        // Fueled entirely by perceived slights, draft drops, or doubters
  'Stoic Assassin',          // Quiet, low-key, killer instinct on the field, says little to the media
  'Fashion Icon',            // Arrives at stadium tunnel walks dressed to steal the show
  'Fan Favorite',            // Beloved by the local fanbase, jersey seller, heart of the community
  'Contract Year Surge',     // Plays noticeably harder when a massive payday or extension is on the line
  'Fad Diet Devotee',        // Quirk/Habit: Obsessed with intense wellness routines, extreme diets, or biohacking
  'Old-School Grit',         // Hates modern analytics, values mud, blood, and physical toughness (e.g., Walter Payton style)
  'Stat Padder',             // Cares deeply about individual milestones, records, and personal accolades
  'Streak Dependent',        // Confidence-driven; plays like a god when hot, struggles heavily after a bad mistake
  'Red-Carpet Royalty',      // Enjoys celebrity culture, high-profile events, and commercial endorsements
  // Legendary Hall of Famers (Jerry Rice, Lawrence Taylor, etc.)
   'First In, Last Out',      // Inspired by Jerry Rice: Legendary practice habits that elevate surrounding teammates' work ethics
    'Nightmare Disruptor',     // Inspired by Lawrence Taylor: Unstoppable defensive force who completely alters opposing offensive gameplans and forces constant double-teams
    'Gridiron General',  // Demands absolute perfection from everyone; zero tolerance for lazy teammates
    'Physical Enforcer',     // Imposes a terrifying physical toll on opponents; changes how wide receivers run routes across the middle

    // Busts, Wild Cards & Season-Wreckers (Risk Elements)
    'Loose Cannon',            // High variance: pulls off miracles or devastating penalties/turnovers (e.g., Johnny Manziel)
     'Procrastinator',          // Immense raw talent, but slacks off in practice and film study until game day
    'Stat Padder',             // Cares more about individual records and milestones than team wins
     'Locker Room Cancer',      // **Season Wrecker:** Creates constant drama, complains to the media about touches/money, tanks team chemistry
     'Off-Field Distraction',   // **Season Wrecker:** Prone to suspension, curfew violations, or viral scandals that drain team focus
     'Holdout Risk',            // **Season Wrecker:** Threatens to sit out games or skips mandatory camp unless given a new deal immediately
    'Lazy Work Ethic',         // **Season Wrecker:** Resting entirely on physical talent; regresses quickly or gets exposed as they age
    'Glass Mentality',         // **Season Wrecker:** Quits on routes/plays when the team falls behind by multiple scores; folds under adversity
    'Bust Potential',          // High draft capital with a massive ceiling, but a high chance of completely flaming out of the league
    'Uncoachable'      // Refuses to listen to scheme adjustments, clashes directly with the coaching staff
                  ];

const _MOTIVES = [ 'Winning', 'Money', 'Legacy', 'Loyalty', 'Proving Doubters Wrong', 'Competition', 'Making History', 'Family First', 'Hall of Fame', 'Contract Year Boom', 'Pixel Bowl Ring', 'Rivalry Dominance', 'Marketability', 'Personal Records', 'Franchise Savior', 'Championship Standard', 'Coach Loyalty', 'Hometown Pride', 'One More Run', 'Starting Job', 'Scheme Fit', 'Defensive Identity', 'Feature Role'
];

const _INTERESTS = [ 'Music', 'Finance', 'Family', 'Social Media', 'Gaming', 'Fitness', 'Fashion', 'Film', 'Food', 'Cars', 'Business', 'Community Work', 'Real Estate', 'Sports Cards Collector', 'Volger', 
  // Expanded & Realistic Additions
  'Golf', 'Venture Capital', 'Podcasting', 'Tech Investing', 'Sneaker Collecting', 
  'Charity Foundations', 'Coaching/Mentoring', 'Esports', 'Streaming', 
  'High-End Apparel', 'Autograph Shows', 'Broadcasting', 'Restaurateur'
];

const _PERSONS = [
  'Extrovert', 'Introvert', 'Ambivert',
  'Vocal Leader', 'Silent Operator', 'Media Darling', 'Enigmatic', 'Hype Man',
  'Locker Room Comic', 'Film Junkie', 'Quiet Assassin', 'Alpha Veteran', 'Gym Rat',
];

const _COACH_STYLES = [
  // Original
  'Player-Friendly', 'Disciplinarian', 'Innovator', 'Mentor', 'Tactician',
  // Expanded & Realistic Additions
  'Air Raid Guru', 'Analytics Driven', 'Old-School Power', 'Schematic Mastermind', 
  'QB Whisperer', 'High-Tempo Aggressive', 'Defensive Mind'
];

const _ENVS = [
  // Original
  'Winning Culture', 'Big Market', 'Rebuilding Team', 'Quiet Contender', 'Legacy Franchise',
  // Expanded & Realistic Additions
  'Small Market Pride', 'High-Pressure Media', 'Warm Weather', 'Dome Stadium', 
  'Pass-Heavy Offense', 'Run-First System', 'Contender Window'
];

const _HOMETOWNS = [
  // Original
  'Atlanta, GA', 'Houston, TX', 'Los Angeles, CA', 'New York, NY', 'Chicago, IL',
  'Miami, FL', 'Dallas, TX', 'Philadelphia, PA', 'Detroit, MI', 'Memphis, TN',
  'New Orleans, LA', 'Cleveland, OH', 'Denver, CO', 'Seattle, WA', 'Phoenix, AZ',
  'Baltimore, MD', 'Charlotte, NC', 'Nashville, TN', 'Indianapolis, IN', 'Tampa, FL',
  'Kansas City, MO', 'Pittsburgh, PA', 'Oakland, CA', 'Cincinnati, OH', 'Buffalo, NY',
  'Washington, DC', 'Minneapolis, MN', 'Las Vegas, NV', 'Jacksonville, FL', 'San Antonio, TX',
  // Expanded Additions (Famous Football Hubs & Notable Birthplaces)
  'Tyler, TX', 'Firebaugh, CA', 'Baton Rouge, LA', 'St. Louis, MO', 'San Diego, CA',
  'Columbus, OH', 'Pittsburgh, KS', 'Mobile, AL', 'Virginia Beach, VA', 'Honolulu, HI',
  'Austin, TX', 'Orlando, FL', 'Salt Lake City, UT', 'Milwaukee, WI', 'Oklahoma City, OK', 'Sacramento, CA', 'Portland, OR', 'Boston, MA', 'San Francisco, CA', 'Nashville, TN', 'Richmond, VA', 'Birmingham, AL', 'New Orleans, LA', 'Seattle, WA', 'Bakersfield, CA', 'Boise, ID', 'Des Moines, IA', 'Fresno, CA', 'Little Rock, AR', 'Louisville, KY', 'Raleigh, NC', 'Albuquerque, NM', 'Spokane, WA', 'Tulsa, OK', 'Wichita, KS', 'Omaha, NE', 'Madison, WI', 'Anchorage, AK', 'Jackson, MS', 'Pompano Beach, FL'
];

const _COLLEGES = [
  // Original
  'State University', 'University of the South', 'Central College', 'Eastern University',
  'Pacific University', 'Northern State', 'Southern College', 'Tech University',
  'Western University', 'Midland College', 'Valley State', 'Coastal University',
  'Highland University', 'Lakeside College', 'Metro University', 'Prairie State',
  'Mountain West University', 'Gulf Coast College', 'Riverland University', 'Central Tech',
  // Realistic Alma Mater Stand-Ins & Real Powerhouses
  'Texas Tech', 'Wyoming', 'Alabama', 'Ohio State', 'Georgia', 'LSU', 
  'USC', 'Oregon', 'Oklahoma', 'Michigan', 'Notre Dame', 'Penn State', 
  'Clemson', 'Florida State', 'Tennessee', 'Texas A&M', 'Iowa', 'Wisconsin'
];

/** Generate deterministic personality data for a player from their identity. */
export function generatePersonality(abbr: string, num: number, pos: string): PlayerPersonalityData {
  // Hardcoded profile for Nathan Brooks based on Josh Allen
  // (Gunslinger, Firebaugh, Wyoming, Golf/Community Work, etc.)
  if (abbr === 'BUF' && num === 17 && pos === 'QB') { 
    return { trait: 'Gunslinger', motivation: 'Pixel Bowl Ring',
      interests: ['Golf', 'Community Work', 'Gaming'],
      personality: 'Vocal Leader',
      hometown: 'Firebaugh, CA',
      college: 'Wyoming',
      favCoachStyle: 'Air Raid Guru',
      tradeRequestRisk: 2,
      preferredEnv: 'Small Market Pride'
    };
  }

  // Standard deterministic RNG generator for all other players
  let s = (((abbr.charCodeAt(0) ?? 65) * 1009) ^ (num * 997) ^ ((pos.charCodeAt(0) ?? 81) * 317)) >>> 0;
  const rng = (): number => { 
    s = (Math.imul(1664525, s) + 1013904223) >>> 0; 
    return s / 0xffffffff; 
  };

  const trait      = _TRAITS[Math.floor(rng() * _TRAITS.length)]!;
  const motivation = _MOTIVES[Math.floor(rng() * _MOTIVES.length)]!;
  const iCount     = Math.floor(rng() * 2) + 2;
  const used       = new Set<number>();
  const interests: string[] = [];

  for (let i = 0; i < iCount + 5 && interests.length < iCount; i++) {
    const idx = Math.floor(rng() * _INTERESTS.length);
    if (!used.has(idx)) { 
      used.add(idx); 
      interests.push(_INTERESTS[idx]!); 
    }
  }

  const personality   = _PERSONS[Math.floor(rng() * _PERSONS.length)]!;
  const hometown      = _HOMETOWNS[Math.floor(rng() * _HOMETOWNS.length)]!;
  const college       = _COLLEGES[Math.floor(rng() * _COLLEGES.length)]!;
  const favCoachStyle = _COACH_STYLES[Math.floor(rng() * _COACH_STYLES.length)]!;
  const tradeRequestRisk = Math.round(rng() * 60);
  const preferredEnv  = _ENVS[Math.floor(rng() * _ENVS.length)]!;

  return { trait, motivation, interests, personality, hometown, college, favCoachStyle, tradeRequestRisk, preferredEnv };
}

export function emptyStat(): SeasonStat {
  return { games: 0, passYds: 0, passTD: 0, passInt: 0, rushYds: 0, rushTD: 0, rec: 0, recYds: 0, recTD: 0, sacks: 0, ints: 0, tackles: 0, fgMade: 0, fgAtt: 0,
    // ── Upgraded Passing/Rushing ──
    passAtt: 0,
    passCmp: 0,
    rushAtt: 0,
    rushLng: 0,

    // ── Upgraded Receiving ──
    recTgt: 0,
    recLng: 0,

    // ── Upgraded Defense & Turnovers ──
    tfl: 0,
    pbu: 0,
    ff: 0,
    fr: 0,
    defensiveTD: 0,
    fumbles: 0,
    fumLost: 0,

    // ── Upgraded Special Teams ──
    xpMade: 0,
    xpAtt: 0,
    fgLong: 0,
    punts: 0,
    puntYds: 0,
    puntLng: 0,
    puntI20: 0,

    // ── Upgraded Return Game ──
    kickRet: 0,
    kickRetYds: 0,
    kickRetTD: 0,
    puntRet: 0,
    puntRetYds: 0,
    puntRetTD: 0
  };
}

/** A single record-book entry (e.g. "Most passing yards in a season"). */
export interface StatRecord {
  /** Human-readable description of the achievement. */
  label: string;
  /** Stat category key matching verified SeasonStat properties. */
  stat: keyof SeasonStat;
  playerName: string;
  teamAbbr: string;
  season: number;
  value: number;

  // ── High-IQ Record Distinctions ──
  playerId?: number;       // Links directly to the player profile view handler
  recordType: 'SINGLE_GAME' | 'SINGLE_SEASON' | 'CAREER_ALL_TIME'; // Prevents mixups in the record room
  isUserPlayer?: boolean;  // Visually highlights your own players with special trophies/colors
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
  /** Career-origin identity remains available after active-roster retirement. */
  sharedIdentity?: RatedPlayer['sharedIdentity'];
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

/**
 * Compatibility facade for the top-22 roster cap model. Roster lookup stays
 * with Franchise while the typed calculation boundary lives in rosterContracts.
 */
export function salaryCapSummary(
  fr: FranchiseState,
  teamIdx: number = fr.userTeamIdx,
): import('./franchise/rosterContracts').SalaryCapSummary {
  const team = TEAMS[teamIdx];
  const teamAbbr = team?.abbr ?? '';
  const roster = teamAbbr ? (rosterDbFor(fr)[teamAbbr]?.players ?? []) : [];
  return salaryCapSummaryForRoster(fr, teamIdx, teamAbbr, roster);
}

/** Current top-22 cap hit for the requested team (millions). */
export function computeCapHit(fr: FranchiseState, teamIdx: number = fr.userTeamIdx): number {
  return salaryCapSummary(fr, teamIdx).capHitM;
}

/** Remaining top-22 cap space. Negative means the roster is over budget. */
export function capSpaceRemaining(fr: FranchiseState, teamIdx: number = fr.userTeamIdx): number {
  return salaryCapSummary(fr, teamIdx).remainingM;
}

function effectiveFreeAgentCost(fr: FranchiseState, fa: FreeAgent, teamIdx: number): number {
  const team = TEAMS[teamIdx];
  if (!team) return Number.POSITIVE_INFINITY;
  const capManagementSkill = teamIdx === fr.userTeamIdx
    ? (fr.staffProfile?.attributes?.capManagement ?? 70)
    : (fr.teamGMs?.[team.abbr]?.gmRatings?.contracts ?? 70);
  const contractDiscount = Math.max(0, (capManagementSkill - 70) / 145);
  const marketPremium = fa.marketInterest > 85 ? 1.10 : 1.0;
  const cultureFit = resolvePlayerChemistryEffects(fr, fa.player, team.abbr, {
    isFreeAgent: true, targetTeamIdx: teamIdx, event: 'signing',
  });
  const teamFit = evaluatePlayerTeamFit(fr, teamIdx, fa.player, { isFreeAgent: true });
  const fitPremium = 1 + CULTURE_CLAMP(
    (50 - teamFit.score) / 1000 + (50 - cultureFit.freeAgentFit) / 2000,
    -0.05,
    0.08,
  );
  return Number((fa.salaryM * (1 - contractDiscount) * marketPremium * fitPremium).toFixed(1));
}

/** Check if signing a free agent would put a team over the salary cap. Supports user and CPU evaluation. */
export function canAffordFA(fr: FranchiseState, faIdx: number, teamIdx: number = fr.userTeamIdx): boolean {
  const fa = fr.freeAgents[faIdx];
  if (!fa || fa.signed) return false;
  if (fr.salaryCapOn === false) return true;

  // Get the target team structure
  const team = TEAMS[teamIdx];
  if (!team) return false;

  return capSpaceRemaining(fr, teamIdx) >= effectiveFreeAgentCost(fr, fa, teamIdx);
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

/** Stable, player-facing explanation for the generated trait vocabulary. */
export const PLAYER_TRAIT_DESCRIPTIONS: Record<string, string> = {
  // Core Traits
  Leader: 'Raises the room and responds well to responsibility.',
  Diva: 'Needs attention, production, and a clear sense of importance.',
  'Quiet Pro': 'Keeps their head down and values a calm, competent operation.',
  Mentor: 'Invests in teammates and thrives when veterans can teach.',
  Competitor: 'Feeds on meaningful games, winning streaks, and strong production.',
  'Team Player': 'Prioritizes shared success and is quick to support a good fit.',
  Grinder: 'Rewards steady work, development reps, and reliable coaching.',
  'Drama Queen': 'Emotions run hot when role, results, or recognition slip.',
  'Veteran Presence': 'Values respect, stability, and a voice in the locker room.',
  'Game Changer': 'Expects impact opportunities and wants the ball in big moments.',
  Gunslinger: 'Wants freedom to attack and is energized by aggressive schemes.',
  'Clutch Performer': 'Cares most about late-game trust and championship pressure.',
  'Film Room Junkie': 'Responds to smart preparation and detail-oriented coaches.',
  'Cap-Friendly': 'Gives the team flexibility, but still expects fair treatment.',
  'Locker Room Glue': 'Connects groups and turns a healthy room into an advantage.',
  Hothead: 'Can spark the team, but reacts sharply to losing and reduced roles.',
  Workaholic: 'Wants high standards, purposeful work, and a path to improve.',
  'Raw Prospect': 'Needs patience, teaching, and a visible development plan.',
  'System Player': 'Performs best when the scheme and coaching match their strengths.',
  'Iron Man': 'Values availability, trust, and being counted on every week.',
  'Boom or Bust': 'Wants a chance to make explosive plays and accepts volatility.',
  'High-IQ Tactical': 'Prefers organized teams, preparation, and schematic clarity.',
  Showman: 'Likes bright lights, recognition, and an environment with reach.',
  'Underdog Mentality': 'Responds to belief, opportunity, and a chance to prove people wrong.',
  'Legacy Builder': 'Chases winning, records, and a durable place in team history.',
  'Media Darling': 'Values visibility, market reach, and a team that tells their story.',
  'Rebel Spirit': 'Needs autonomy and pushes back against rigid, low-trust leadership.',
  'Consistent Performer': 'Rewards stability, clear expectations, and dependable teammates.',
  'Rivalry-Driven': 'Gets an extra edge from divisional stakes and meaningful opponents.',
  'Born leader': 'Naturally assumes responsibility and wants a standard-setter role.',
  'Speed Demon': 'Wants a scheme that lets them run and finish in space.',
  'Technician': 'Lives in details — footwork, leverage, and assignment football.',
  'Tone Setter': 'Sets the physical standard and wants teammates to match it.',
  'Chess Player': 'Reads the game early and wants coaches who trust the check.',
  'Alpha Closer': 'Wants the snap when the game is on the line.',
  'Blue-Collar Ace': 'Shows up every week and expects the same from the building.',
  'Ice Water': 'Unflappable under heavy pressure; unfazed by a hostile stadium or tight score.',
  'Gridiron Showman': 'Flashy playmaker who thrives on end-zone celebrations and the spotlight.',
  'Big Game Hunter': 'Elevates play drastically during primetime, rivalries, or playoff pushes.',
  'Hyper-Competitive': 'Driven by an intense, obsessive, borderline eccentric desire to win every rep.',
  'Clipboard General': 'Possesses elite playbook command; practically functions as an extra coach.',
  'Locker Room Spark': 'High-energy personality who keeps team morale vibrant and loose.',
  'Social Media Savvy': 'Thrives on public attention, online presence, and personal brand building.',
  'Relentless Motor': 'Never stops hustling from the first whistle to the last, play after grueling play.',
  'Chip on Shoulder': 'Fueled entirely by perceived slights, draft drops, and doubters.',
  'Stoic Assassin': 'Quiet, low-key killer instinct; does their talking entirely between the white lines.',
  'Fashion Icon': 'Arrival tunnel-walk royalty; treats game day like a runway.',
  'Fan Favorite': 'The heartbeat of the local fanbase and a massive jersey seller.',
  'Contract Year Surge': 'Plays noticeably harder when a massive extension or payday is on the line.',
  'Fad Diet Devotee': 'Obsessed with extreme wellness routines, biohacking, and specialized diets.',
  'Streak Dependent': 'Confidence-driven; looks superhuman when hot, but spirals after a bad mistake.',
  'Red-Carpet Royalty': 'Enjoys celebrity culture, high-profile events, and commercial endorsements.',

  // Legendary Hall of Famers
  'First In, Last Out': 'Legendary practice habits inspired by the greats; elevates the work ethic of everyone nearby.',
  'Nightmare Disruptor': 'Unstoppable defensive force who completely wrecks offensive game plans and demands double-teams.',
  'Gridiron General': 'Demands absolute perfection from teammates; exhibits zero tolerance for lazy preparation.',
  'Physical Enforcer': 'Imposes a terrifying physical toll on opponents across the middle of the field.',

  // Busts, Wild Cards & Season-Wreckers (Risk Elements)
  'Loose Cannon': 'High-variance wild card; capable of miraculous heroics or devastating penalties and turnovers.',
  'Procrastinator': 'Immense raw talent, but tends to coast through practice and film study until game day wakes them up.',
  'Stat Padder': 'Cares more about individual milestones, touches, and records than team success.',
  'Locker Room Cancer': 'Creates constant drama, complains publicly about his role, and actively poisons team chemistry.',
  'Off-Field Distraction': 'Prone to curfew violations, suspensions, or viral scandals that drain team focus.',
  'Holdout Risk': 'Threatens to sit out games or skips mandatory camp unless given a new deal immediately.',
  'Lazy Work Ethic': 'Rests entirely on raw physical talent; regresses rapidly or gets exposed as age catches up.',
  'Glass Mentality': 'Folds under adversity and quits on routes or plays when the team falls behind.',
  'Bust Potential': 'Carries elite physical upside and high draft capital, but has a major chance of flaming out.',
  'Uncoachable': 'Refuses to adapt to scheme adjustments and clashes directly with the coaching staff.'
};

export function playerTraitDescription(trait: string): string {
  return PLAYER_TRAIT_DESCRIPTIONS[trait] ?? 'A distinct voice whose fit depends on role, results, and environment.';
}

export type PlayerCultureEvent = 'weekly' | 'win' | 'loss' | 'tie' | 'signing' | 'role_change' | 'staff_change' | 'training';

export interface PlayerChemistryEffects {
  moraleDelta: number;
  chemistryDelta: number;
  freeAgentFit: number;
  contractPressure: number;
  tradeRequestRisk: number;
  roleLabel: string;
  traitDescription: string;
  reasons: string[];
}

const CULTURE_CLAMP = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, Number.isFinite(value) ? value : 0));

const TRAIT_CHEMISTRY: Record<string, number> = {
  // Core & Positive Culture Traits
  Leader: 4, Mentor: 4, 'Team Player': 5, 'Locker Room Glue': 6, 'Veteran Presence': 3, 'Born leader': 4, 'Quiet Pro': 1, 'Consistent Performer': 2, 'Film Room Junkie': 2, Grinder: 2, Workaholic: 1, 'High-IQ Tactical': 2, 'Cap-Friendly': 2,

  // Modern Stars & Personalities
  'Ice Water': 3, 'Gridiron Showman': 0, 'Big Game Hunter': 2, 'Hyper-Competitive': 1, 'Clipboard General': 3, 'Locker Room Spark': 4, 'Social Media Savvy': -1, 'Relentless Motor': 3, 'Chip on Shoulder': 1, 'Stoic Assassin': 1, 'Fashion Icon': 0, 'Fan Favorite': 2, 'Contract Year Surge': 0, 'Fad Diet Devotee': -1, 'Streak Dependent': -1, 'Red-Carpet Royalty': -2,

  // Legendary Hall of Famers
  'First In, Last Out': 6, 'Nightmare Disruptor': 3, 'Gridiron General': 4, 'Physical Enforcer': 3,

  // Negative / Volatile & Season-Wreckers
  'Drama Queen': -5, Hothead: -3, 'Rebel Spirit': -2, 'Boom or Bust': -1, 'Loose Cannon': -3, Procrastinator: -2, 'Stat Padder': -3, 'Locker Room Cancer': -7, 'Off-Field Distraction': -6, 'Holdout Risk': -5, 'Lazy Work Ethic': -4, 'Glass Mentality': -4, 'Bust Potential': -2, Uncoachable: -6,
};

const TRAIT_MORALE: Record<string, number> = {
  // Core & Positive Culture Traits
  Leader: 2, Mentor: 1, Competitor: 2, 'Game Changer': 2, 'Clutch Performer': 1, 'Underdog Mentality': 1, 'Legacy Builder': 1, 'Iron Man': 1, 'Locker Room Glue': 2, 'Quiet Pro': 1, 'Consistent Performer': 1, 'Film Room Junkie': 1, Grinder: 1, Workaholic: 1, 'High-IQ Tactical': 1, 'Cap-Friendly': 1, 'Born leader': 2, 'Team Player': 1, 'Veteran Presence': 1,

  // Modern Stars & Personalities
  'Ice Water': 2, 'Gridiron Showman': 2, 'Big Game Hunter': 2, 'Hyper-Competitive': 1, 'Clipboard General': 1, 'Locker Room Spark': 2, 'Social Media Savvy': 1, 'Relentless Motor': 1, 'Chip on Shoulder': 0, 'Stoic Assassin': 0, 'Fashion Icon': 1, 'Fan Favorite': 2, 'ContractYear Surge': 1, 'Fad Diet Devotee': 0, 'Streak Dependent': -2, 'Red-Carpet Royalty': 1,

  // Legendary Hall of Famers
  'First In, Last Out': 2, 'Nightmare Disruptor': 2, 'Gridiron General': 1, 'Physical Enforcer': 2,

  // Negative / Volatile & Season-Wreckers
  Diva: -1, 'Drama Queen': -2, Hothead: -1, 'Raw Prospect': -1, 'Rebel Spirit': -1, 'Loose Cannon': -1, Procrastinator: -1, 'Stat Padder': 1,          // They're happy if they get their stats, but it hurts the team chemistry
  'Locker Room Cancer': -4, 'Off-Field Distraction': -3, 'Holdout Risk': -3, 'Lazy Work Ethic': -2, 'Glass Mentality': -3, 'Bust Potential': -1, Uncoachable: -3,
};

function culturePlayerKey(abbr: string, player: RatedPlayer): string {
  return `${abbr}|${player.num}|${player.pos}`;
}

function cultureProductionScore(fr: FranchiseState, abbr: string, player: RatedPlayer): number {
  const stat = fr.seasonStats?.[culturePlayerKey(abbr, player)] as (SeasonStat & Record<string, number>) | undefined;
  if (!stat || (stat.games ?? 0) <= 0) return 0;
  const games = Math.max(1, stat.games ?? 1);
  let perGame = 0;
  if (player.pos === 'QB') perGame = (stat.passYds ?? 0) / games / 25 + (stat.passTD ?? 0) / games * 3 - (stat.passInt ?? 0) / games * 2;
  else if (player.pos === 'RB') perGame = (stat.rushYds ?? 0) / games / 9 + (stat.rushTD ?? 0) / games * 4;
  else if (player.pos === 'WR' || player.pos === 'TE') perGame = (stat.recYds ?? 0) / games / 8 + (stat.recTD ?? 0) / games * 4;
  else if (['LE', 'RE', 'DE', 'DT', 'EDGE', 'MLB', 'OLB', 'LB'].includes(player.pos)) perGame = (stat.tackles ?? 0) / games * 0.7 + (stat.sacks ?? 0) / games * 4;
  else if (['CB', 'FS', 'SS', 'DB'].includes(player.pos)) perGame = (stat.tackles ?? 0) / games * 0.5 + (stat.ints ?? 0) / games * 5;
  else perGame = (stat.fgMade ?? 0) / games * 1.5;
  return CULTURE_CLAMP((perGame - 5) / 2.5, -5, 5);
}

function cultureRole(fr: FranchiseState, abbr: string, player: RatedPlayer): { score: number; label: string } {
  const roster = rosterDbFor(fr)[abbr]?.players ?? [];
  const samePos = roster.filter(p => p.pos === player.pos).sort((a, b) => b.ovr - a.ovr);
  const rank = samePos.findIndex(p => p.num === player.num && p.pos === player.pos);
  if (rank < 0) return { score: 0, label: 'New addition' };
  const starterSlots: Record<string, number> = { QB: 1, RB: 1, FB: 1, WR: 3, TE: 1, CB: 2, LB: 3, OLB: 2, EDGE: 2, DT: 2, DE: 2, K: 1, P: 1, LS: 1 };
  const slots = starterSlots[player.pos] ?? 1;
  if (rank < slots) return { score: 4, label: 'Starter' };
  if (rank < slots + 2) return { score: 0, label: 'Rotation' };
  return { score: -3, label: 'Depth' };
}

function cultureEnvironmentFit(fr: FranchiseState, teamIdx: number, preferredEnv: string): number {
  const team = TEAMS[teamIdx];
  const rating = team ? teamRating(teamIdx, fr) : 75;
  const standing = computeStandings(fr).find(s => s.teamIdx === teamIdx);
  const games = (standing?.wins ?? 0) + (standing?.losses ?? 0) + (standing?.ties ?? 0);
  const winPct = games ? ((standing?.wins ?? 0) + (standing?.ties ?? 0) * 0.5) / games : 0.5;
  const contender = rating >= 84 || winPct >= 0.62;
  const rebuilding = rating < 73 || winPct < 0.38;
  if (preferredEnv === 'Winning Culture' || preferredEnv === 'Contender Window' || preferredEnv === 'Legacy Franchise') return contender ? 5 : rebuilding ? -4 : 1;
  if (preferredEnv === 'Rebuilding Team') return rebuilding ? 5 : contender ? -2 : 2;
  if (preferredEnv === 'Big Market' || preferredEnv === 'High-Pressure Media') {
    return [0, 1, 4, 5, 8, 24, 25, 28].includes(teamIdx) ? 4 : -1;
  }
  if (preferredEnv === 'Small Market Pride') return [0, 1, 4, 5, 8, 24, 25, 28].includes(teamIdx) ? -1 : 3;
  if (preferredEnv === 'Warm Weather') return team?.city && /Miami|Tampa|Jacksonville|Los Angeles|San Diego|Phoenix|Las Vegas|New Orleans/i.test(team.city) ? 4 : 0;
  return 0;
}

/**
 * Shared personality/culture resolver. Every consumer uses this same bounded
 * vocabulary so morale, chemistry, free agency, and trade requests cannot
 * stack unrelated bonuses.
 */
export function resolvePlayerChemistryEffects(
  fr: FranchiseState,
  player: RatedPlayer,
  teamAbbr: string,
  options: { event?: PlayerCultureEvent; isFreeAgent?: boolean; targetTeamIdx?: number } = {},
): PlayerChemistryEffects {
  const teamIdx = options.targetTeamIdx ?? TEAMS.findIndex(t => t.abbr === teamAbbr);
  const bio = player.sharedIdentity?.personality ?? generatePersonality(teamAbbr, player.num, player.pos);
  const teamMorale = fr.teamMorale?.[teamAbbr] ?? 70;
  const teamChemistry = fr.teamChemistry?.[teamAbbr] ?? 70;
  const standing = computeStandings(fr).find(s => s.teamIdx === teamIdx);
  const games = (standing?.wins ?? 0) + (standing?.losses ?? 0) + (standing?.ties ?? 0);
  const winPct = games ? ((standing?.wins ?? 0) + (standing?.ties ?? 0) * 0.5) / games : 0.5;
  const role = options.isFreeAgent ? { score: 0, label: 'Potential addition' } : cultureRole(fr, teamAbbr, player);
  const production = options.isFreeAgent ? 0 : cultureProductionScore(fr, teamAbbr, player);
  const staff = resolveStaffEffects(staffAssignmentsForTeam(fr, teamAbbr), player.pos);
  const staffTrust = (staff.trust - 1) * 22;
  const staffOpportunity = (staff.opportunity - 1) * 18;
  const envFit = teamIdx >= 0 ? cultureEnvironmentFit(fr, teamIdx, bio.preferredEnv) : 0;
  const traitChem = TRAIT_CHEMISTRY[bio.trait] ?? 0;
  const traitMorale = TRAIT_MORALE[bio.trait] ?? 0;
  const motivationWinning = /Winning|Competition|Championship|Ring|History|Rivalry|Records|Legacy|Hall of Fame/i.test(bio.motivation) ? (winPct - 0.5) * 10 : 0;
  const motivationMoney = /Money|Contract|Marketability|Records/i.test(bio.motivation) ? 2 : 0;
  const contract = player.contract;
  const yearsLeft = contract?.yearsRemaining ?? 0;
  const salary = contract?.annualBreakdown?.[0]?.cash
    ?? (contract?.totalValue && contract.yearsRemaining ? contract.totalValue / contract.yearsRemaining : 0);
  const fairSalary = Math.max(1, (player.ovr - 65) * 0.7 + 2);
  const contractPressure = CULTURE_CLAMP(
    motivationMoney + (yearsLeft <= 1 ? 3 : 0) + (salary > 0 && salary < fairSalary * 0.72 ? 2 : 0) -
    (/Loyalty|Family|Coach Loyalty/i.test(bio.motivation) ? 2 : 0), -8, 10,
  );
  const eventMorale = options.event === 'win' ? 2 : options.event === 'loss' ? -2 : options.event === 'tie' ? 0 : 0;
  const moraleDelta = CULTURE_CLAMP(
    traitMorale + (teamMorale - 70) / 12 + (teamChemistry - 70) / 14 +
    (winPct - 0.5) * 8 + role.score / 2 + production + envFit / 2 +
    staffTrust / 4 + staffOpportunity / 5 + motivationWinning + eventMorale,
    -12, 12,
  );
  const chemistryDelta = CULTURE_CLAMP(
    traitChem + (role.score / 2) + production / 2 + (teamMorale - 70) / 20 +
    (staffTrust + staffOpportunity) / 10 + (envFit / 2) +
    (options.event === 'win' ? 1 : options.event === 'loss' ? -1 : 0),
    -8, 8,
  );
  const fit = CULTURE_CLAMP(
    50 + moraleDelta * 2.2 + chemistryDelta * 2 + envFit * 3 +
    staffTrust * 0.7 + staffOpportunity * 0.5 - contractPressure * 1.4,
    0, 100,
  );
  const tradeRisk = CULTURE_CLAMP(
    bio.tradeRequestRisk + Math.max(0, -moraleDelta) * 2.2 + Math.max(0, -chemistryDelta) * 1.5 +
    (role.score < 0 ? 8 : 0) + (winPct < 0.4 ? 10 : 0),
    0, 100,
  );
  const reasons: string[] = [];
  if (role.score > 0) reasons.push(`${role.label} role earns trust`);
  else if (role.score < 0) reasons.push(`${role.label} role limits weekly opportunity`);
  if (production >= 3) reasons.push('recent production is being rewarded');
  else if (production <= -3) reasons.push('production has not matched expectations');
  if (envFit >= 3) reasons.push(`${bio.preferredEnv} matches this team`);
  else if (envFit <= -2) reasons.push(`${bio.preferredEnv} is a weak team fit`);
  if (staffTrust >= 2) reasons.push('players trust the coaching staff');
  else if (staffTrust <= -2) reasons.push('coaching trust is dragging the fit');
  if (teamChemistry >= 78) reasons.push('the locker room is connected');
  else if (teamChemistry <= 58) reasons.push('the locker room is unsettled');
  if (options.event === 'win') reasons.push('the win lifted the room');
  if (options.event === 'loss') reasons.push('the loss tested the room');
  if (contractPressure >= 4) reasons.push('contract expectations are rising');
  return {
    moraleDelta: Math.round(moraleDelta * 10) / 10,
    chemistryDelta: Math.round(chemistryDelta * 10) / 10,
    freeAgentFit: Math.round(fit),
    contractPressure: Math.round(contractPressure * 10) / 10,
    tradeRequestRisk: Math.round(tradeRisk),
    roleLabel: role.label,
    traitDescription: playerTraitDescription(bio.trait),
    reasons: reasons.slice(0, 4),
  };
}

/** Initialize optional culture fields without changing deterministic identity data. */
export function normalizePlayerCulture(fr: FranchiseState): void {
  if (!fr.teamMorale) fr.teamMorale = {};
  if (!fr.teamChemistry) fr.teamChemistry = {};
  if (!fr.playerMorale) fr.playerMorale = {};
  for (const team of TEAMS) {
    fr.teamMorale[team.abbr] = CULTURE_CLAMP(fr.teamMorale[team.abbr] ?? 70, 20, 100);
    fr.teamChemistry[team.abbr] = CULTURE_CLAMP(fr.teamChemistry[team.abbr] ?? 70, 20, 100);
    const players = [
      ...(rosterDbFor(fr)[team.abbr]?.players ?? []),
      ...(fr.signings?.[team.abbr] ?? []),
    ];
    for (const player of players) {
      const key = culturePlayerKey(team.abbr, player);
      fr.playerMorale[key] = CULTURE_CLAMP(fr.playerMorale[key] ?? 70, 25, 100);
    }
  }
}

/** Apply one completed game's bounded culture response to both teams. */
export function applyPlayerCultureAfterGame(fr: FranchiseState, matchup: Matchup): void {
  if (!matchup.played || matchup.homeScore == null || matchup.awayScore == null) return;
  normalizePlayerCulture(fr);
  const sides = [
    { idx: matchup.homeIdx, abbr: TEAMS[matchup.homeIdx]?.abbr ?? '', score: matchup.homeScore, opp: matchup.awayScore },
    { idx: matchup.awayIdx, abbr: TEAMS[matchup.awayIdx]?.abbr ?? '', score: matchup.awayScore, opp: matchup.homeScore },
  ];
  for (const side of sides) {
    if (!side.abbr) continue;
    const event: PlayerCultureEvent = side.score > side.opp ? 'win' : side.score < side.opp ? 'loss' : 'tie';
    const players = rosterDbFor(fr)[side.abbr]?.players ?? [];
    const effects = players.map(player => ({
      player,
      effects: resolvePlayerChemistryEffects(fr, player, side.abbr, { event, targetTeamIdx: side.idx }),
    }));
    const oldChem = fr.teamChemistry![side.abbr] ?? 70;
    const averageChem = effects.length ? effects.reduce((sum, item) => sum + item.effects.chemistryDelta, 0) / effects.length : 0;
    const resultChem = event === 'win' ? 1.2 : event === 'loss' ? -1.2 : 0;
    fr.teamChemistry![side.abbr] = Math.round(CULTURE_CLAMP(oldChem + CULTURE_CLAMP(averageChem * 0.20 + resultChem, -3, 3), 20, 100));
    let notable: { player: RatedPlayer; delta: number; effects: PlayerChemistryEffects } | null = null;
    for (const item of effects) {
      const key = culturePlayerKey(side.abbr, item.player);
      const oldMorale = fr.playerMorale![key] ?? 70;
      const delta = CULTURE_CLAMP(item.effects.moraleDelta * 0.35, -4, 4);
      fr.playerMorale![key] = Math.round(CULTURE_CLAMP(oldMorale + delta, 25, 100));
      if (!notable || Math.abs(delta) > Math.abs(notable.delta)) notable = { player: item.player, delta, effects: item.effects };
    }
    if (side.abbr === TEAMS[fr.userTeamIdx]?.abbr && notable && Math.abs(notable.delta) >= 2.5) {
      const direction = notable.delta > 0 ? 'up' : 'down';
      const why = notable.effects.reasons[0] ?? (event === 'win' ? 'the team secured a win' : 'the result exposed a concern');
      pushRichFeed(fr, {
        type: 'milestone',
        headline: `🧠 ${notable.player.name} morale ${direction} ${Math.abs(notable.delta).toFixed(1)} after ${event}`,
        body: `${notable.player.name} (${notable.player.pos}) — ${why}. Locker-room chemistry is now ${fr.teamChemistry![side.abbr]}.`,
        playerTags: [{ name: notable.player.name, abbr: side.abbr, pos: notable.player.pos, ovr: notable.player.ovr }],
        teamTag: side.abbr, icon: direction === 'up' ? '📈' : '📉', week: fr.week, season: fr.season,
      });
    }
  }
}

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
  normalizePlayerCulture(fr);

  for (let teamIdx = 0; teamIdx < TEAMS.length; teamIdx++) {
    // Let the human user think, unless Auto-GM Free Agency is enabled for their team
    if (teamIdx === fr.userTeamIdx && !fr.autoGmFreeAgency) continue;

    const team = TEAMS[teamIdx]!;
    const gm = getTeamGM(fr, team.abbr);
    const archetype = fr.teamArchetypes?.[team.abbr] || determineTeamArchetype(teamIdx, fr);
    const budgetRemaining = capSpaceRemaining(fr, teamIdx);

    if (budgetRemaining < 5.0) continue; // Avoid hitting hard caps

    // Sort free agents by top true positional team needs [cite: 642]
    const viableTargets = fr.freeAgents
      .map((fa, idx) => ({ fa, idx }))
      .filter(item => !item.fa.signed && item.fa.salaryM <= budgetRemaining)
      .sort((a, b) => {
        const fitA = evaluatePlayerTeamFit(fr, teamIdx, a.fa.player, { isFreeAgent: true });
        const fitB = evaluatePlayerTeamFit(fr, teamIdx, b.fa.player, { isFreeAgent: true });
        return (fitB.score * (0.55 + gm.gmRatings.scouting / 350) + b.fa.player.ovr * 0.25)
          - (fitA.score * (0.55 + gm.gmRatings.scouting / 350) + a.fa.player.ovr * 0.25);
      });

    const target = viableTargets[0];
    if (target && target.fa.player.ovr > 65) {
      // All teams use the same personality/team fit resolver. GM philosophy
      // remains an additional front-office choice, not a duplicate personality system.
      const fit = resolvePlayerChemistryEffects(fr, target.fa.player, team.abbr, {
        isFreeAgent: true, targetTeamIdx: teamIdx, event: 'signing',
      });
      const teamFit = evaluatePlayerTeamFit(fr, teamIdx, target.fa.player, { isFreeAgent: true });
      let interestBonus = 0.72 + fit.freeAgentFit / 250;
      interestBonus += (teamFit.score - 50) / 350;
      if (archetype === 'AllIn' && target.fa.player.ovr > 85) interestBonus += 0.12;
      if (gm.philosophy.identity === 'rebuild' && target.fa.player.ovr < 78) interestBonus += 0.08;
      if (gm.philosophy.identity === 'cap_discipline') interestBonus *= 0.82 + gm.gmRatings.contracts / 500;
      if (gm.personality === 'risk_taker') interestBonus *= 1.12;

      const signingThreshold = Math.max(0.22, 0.58 - gm.gmRatings.trades / 250 - gm.gmRatings.riskManagement / 500);
      if (Math.random() * interestBonus > signingThreshold) {
        // Execute cleanly with zero mutation errors
        target.fa.signed = true;
        target.fa.signedTeamIdx = teamIdx;
        if (!fr.signings[team.abbr]) fr.signings[team.abbr] = [];
        fr.signings[team.abbr].push(target.fa.player);

        fr.capHits = fr.capHits || {};
        fr.capHits[team.abbr] = (fr.capHits[team.abbr] ?? 60) + target.fa.salaryM;
        const cultureKey = culturePlayerKey(team.abbr, target.fa.player);
        fr.playerMorale![cultureKey] = Math.round(CULTURE_CLAMP(
          (fr.playerMorale![cultureKey] ?? 70) + CULTURE_CLAMP((fit.freeAgentFit - 50) / 12, -4, 4),
          25, 100,
        ));
        fr.teamChemistry![team.abbr] = Math.round(CULTURE_CLAMP(
          (fr.teamChemistry![team.abbr] ?? 70) + CULTURE_CLAMP((fit.freeAgentFit - 50) / 25, -2, 2),
          20, 100,
        ));

        pushFeed(fr, `🏈 ${team.abbr} signed ${target.fa.player.name} (${target.fa.player.pos}) — ${fit.freeAgentFit}% culture fit for $${target.fa.salaryM}M`);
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

// ── Coaching system types ─────────────────────────────────────────────────────
export type CoachRole = 'HC' | 'OC' | 'DC' | 'STC';

/** Full record for one coach's tenure with a team. Key = `${role}:${abbr}`. */
export interface CoachProfileEntry {
  name: string;
  role: CoachRole;
  abbr: string;
  wins: number;
  losses: number;
  seasons: number;
  approval: number;           // 0-100 fan/team approval
  approvalTrend: 1 | 0 | -1;
  contractYears: number;      // remaining contract years
  contractSalary: number;     // millions per year
  yearHired: number;          // franchise season number when hired
  overallRating: number;      // 50-99
  // HC-specific
  clockMgmt?: number;
  riskTolerance?: number;
  playerDevRating?: number;
  gameAdjustment?: number;
  // OC-specific
  offIQ?: number;
  passGame?: number;
  runGame?: number;
  // DC-specific
  pressureRate?: number;
  coverageIQ?: number;
  blitzPackages?: number;
  // STC-specific
  kickoffMgmt?: number;
  returnGame?: number;
  // All coordinators
  aggressiveness?: number;
  /** Stable identity retained when a retired Career player becomes a coach. */
  formerPlayerIdentity?: RatedPlayer['sharedIdentity'];
  /** Explainable playing legacy shown on the coach card. */
  playingLegacy?: string;
  /** Leadership/personality context that explains the transition. */
  leadershipContext?: string;
  /** The league-history link for a player-to-coach transition. */
  careerTransition?: {
    stableId: string;
    playerName: string;
    position: string;
    season: number;
    teamAbbr: string;
    note: string;
  };
  history: Array<{ season: number; wins: number; losses: number; note: string }>;
}

/** A coach available in the hire flow. Career-origin candidates carry enough
 * context for the front office to explain why the role fits. */
export interface CoachCandidate {
  name: string;
  ovr: number;
  salary: number;
  years: number;
  specialty: string;
  source?: 'free_agent' | 'career';
  position?: string;
  formerPlayerIdentity?: RatedPlayer['sharedIdentity'];
  playingLegacy?: string;
  leadershipContext?: string;
  recommendation?: string;
  fitScore?: number;
}

/** League history link created when an eligible Career player enters coaching. */
export interface CoachingTransitionEntry {
  stableId: string;
  playerName: string;
  position: string;
  role: CoachRole;
  teamAbbr: string;
  season: number;
  note: string;
  /** Career playing legacy retained for history after the player leaves the roster. */
  playingLegacy?: string;
}

/** A fired-coach log entry. */
export interface FiredCoachEntry {
  role: CoachRole;
  name: string;
  abbr: string;
  season: number;
  week: number;
  recordStr: string;
  reason: string;
}

/** A vacant coaching slot awaiting hire. */
export interface VacantSlotEntry {
  role: CoachRole;
  abbr: string;
  since: number;          // week number when vacancy was created
  interimName?: string;
}

// ── Franchise role / era types (imported by GameEngine + saveSlots) ──────────
export type FranchiseRole = 'owner' | 'gm' | 'coach' | 'road_to_pixel_bowl';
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
  /** Seed for the current regular-season schedule; optional for legacy saves. */
  scheduleSeed?: number;
  playoffs: Matchup[];            // grows as bracket plays out
  champion: number | null;        // teamIdx of SB winner (null until done)
  runnerUp: number | null;
  history: SeasonRecord[];
  /** Recent results / notifications — newest first, capped at 8. */
  feed: string[];
  /** Rich interactive news feed — newest first, capped at 50. */
  richFeed?: FeedItem[];
  /** Season calendar: maps week → { startDate: ISO string, preseasonStartDate? } */
  seasonCalendar?: { preseasonStart: string; regularSeasonStart: string; season: number };
  /** Coach contracts — HC, OC, DC, STC, GM */
  coachContracts?: {
    hc?:  { name: string; salary: number; yearsLeft: number; role: 'HC'  };
    oc?:  { name: string; salary: number; yearsLeft: number; role: 'OC'  };
    dc?:  { name: string; salary: number; yearsLeft: number; role: 'DC'  };
    stc?: { name: string; salary: number; yearsLeft: number; role: 'STC' };
    gm?:  { name: string; salary: number; yearsLeft: number; role: 'GM'  };
  };
  /** Per-player season-cumulative stats. Key = `${abbr}|${num}|${pos}`. */
  seasonStats: Record<string, SeasonStat>;
  /** Team-level EPA / success / explosives for the current season. Key = team abbr. */
  teamAnalytics?: Record<string, import('./analytics').TeamSeasonAnalytics>;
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
  eraId?: EraId;
  /** True when roster/dev/FA edits exist since the last explicit save. */
  unsavedChanges?: boolean;
  /** Calendar year the franchise was created in — fixed at creation time so a
   *  franchise's generated era roster stays stable as `season` advances.
   *  Defaults to `season` for older saves that predate this field. */
  eraStartYear?: number;
  /** Franchise-owned snapshot of the generated era league (abbr → roster).
   *  Lazily populated by `rosterDbFor()` the first time a historical-era
   *  franchise reads its roster DB, then persisted with the rest of the
   *  franchise save. Having its own copy (instead of always reading the
   *  shared era/year generation cache) means in-game roster mutations
   *  (trades, cuts, signings, stat-driven OVR changes) survive reloads and
   *  never bleed into a different franchise that happens to share the same
   *  era + start year, and are never discarded by an Era Roster Editor
   *  template edit made mid-game. Undefined for 'modern' franchises, which
   *  continue to share the single hand-authored ROSTER_DB_2026. */
  eraRosterDb?: Record<string, TeamRoster2026>;
  /** User role — defaults to 'coach'. */
  role?: FranchiseRole;
  /** Enables the Owner office even when the primary role is GM or coach. */
  ownerMode?: boolean;
  /** When false, signings ignore the salary cap (arcade GM). Default true. */
  salaryCapOn?: boolean;
  /** Opening snake redistribution of league rosters. */
  fantasyDraftOn?: boolean;
  /** Franchise-owned roster book used after a fantasy draft so modern 2026 is not mutated. */
  leagueRosterDb?: Record<string, TeamRoster2026>;
  /** Weekly gameplan focus — bonus applied during the user's game this week. */
  weeklyFocus?: WeeklyFocus;
  /** Owner mode: budget in millions (starts at $200M). */
  budget?: number;
  /** Hot Seat: set true when `evaluateHotSeat` fires the user at season end. */
  fired?: boolean;
  /** Owner mode: stadium rating 1-100 (affects home field bonus in sim). */
  stadiumRating?: number;
  /** Owner mode: live price controls and stadium operations. */
  ownerPricing?: OwnerPricingPlan;
  /** Owner mode: saved plan for the following season. It never affects the
   * current season until advanceToNewSeason() promotes it. */
  ownerNextPricing?: OwnerPricingPlan;
  ticketPrice?: number;
  parkingPrice?: number;
  sodaPrice?: number;
  promoType?: OwnerPromotion;
  /** Owner-mode promotion bookings keyed by schedule slot, e.g. regular:1. */
  ownerPromotions?: Record<string, OwnerPromotion>;
  gateLevel?: number;
  renovationPending?: boolean;
  tvDealSigned?: boolean;
  /** Signed media contract terms; legacy saves are migrated from tvDealSigned. */
  tvDeal?: {
    network: string;
    years: number;
    annualValue: number;
    signedSeason: number;
  };
  /** Recognized owner income/expense categories for the current season. */
  ownerTvRevenueSeason?: number;
  ownerExpensesSeason?: number;
  /** Itemized operating charges for the current season. Aggregate-only legacy
   * amounts remain valid and are exposed as an unitemized game-day charge. */
  ownerOperatingExpenseEntries?: OwnerOperatingExpenseEntry[];
  ownerCapitalSpendingSeason?: number;
  ownerStaffSpendingSeason?: number;
  /** Read-only income statements, newest completed season first. */
  ownerIncomeStatementHistory?: OwnerIncomeStatementArchive[];
  /** Compatibility alias for the newest completed season's statement. */
  priorOwnerIncomeStatement?: OwnerIncomeStatementArchive;
  /** Completed owner home dates retained when a season schedule is replaced. */
  ownerHomeGameHistory?: OwnerHomeGameArchive[];
  /** Base seating capacity, increased when an offseason renovation completes. */
  stadiumCapacity?: number;
  /** Cumulative owner-mode home-game revenue for the current season, in millions. */
  ownerRevenueSeason?: number;
  /** Ticket price tier: 0=Budget, 1=Standard, 2=Premium. Higher = more $ per game, lower fan engagement growth. */
  ticketPriceTier?: number;
  /** Merch price tier: 0=Budget, 1=Standard, 2=Premium. Higher = more $ per game, small fan engagement hit. */
  merchPriceTier?: number;
  /** Coach mode: training boost applied to position group this week (abbr like 'WR'). */
  trainingBoost?: string;
  /** GM mode: pending trade offers from CPU teams. */
  tradeOffers?: TradeOffer[];
  /** Player keys the user has publicly placed on the trade block. */
  tradeBlock?: string[];
  /** Player keys that must never be included in any trade package. */
  untouchables?: string[];
  /** Position groups the user wants the CPU to prioritize in offers and searches. */
  tradeNeeds?: string[];
  /** Completed user-initiated trades — applied to ROSTER_DB_2026 on hub visit. */
  completedTrades?: CompletedTrade[];
  /** Franchise Hub HOME tab — up to 3 pinned sub-menu shortcut ids (null = empty slot). */
  pinnedButtons?: (string | null)[];
  /** Slot this save occupies (0-5) — used for save/load UI. */
  slotNum?: number;
  /** User-visible save label. */
  displayName?: string;
  /** True once the user has visited the coaching carousel before the draft. */
  coachingCarouselDone?: boolean;
  /** True once the off-season free-agency window has been acknowledged (set when "Proceed to Draft" is clicked). */
  offseasonFADone?: boolean;
  pendingRetirements?: Array<{ name: string; abbr: string; pos: string; age: number; ovr: number; sharedIdentity?: RatedPlayer['sharedIdentity'] }>;
  /** Active star-player trade demands. Key = playerKey. */
  tradeRequests?: Record<string, { reason: string; week: number }>;
  /** Per-player personality overrides (e.g. tradeRequest:true set by game logic). */
  personalityFlags?: Record<string, { tradeRequest?: boolean; contractDemand?: number }>;
  /** Per-save coaching overrides — applied on top of ROSTER_DB_2026 defaults. */
  userCoaching?: Partial<CoachingStaff>;
  /** Staff Identity System — locked in at franchise creation (custom or inherited). */
  staffProfile?: StaffProfile;
  /** Complete department map. Optional so v3 saves remain readable. */
  staffAssignments?: StaffAssignments;
  /** Persistent team-keyed front-office profiles for all active teams. */
  teamGMs?: Record<string, TeamGMProfile>;
  /** Active player injuries. Key = `${abbr}|${num}|${pos}`. */
  injuries?: Array<{
    playerKey: string; weeksOut: number; severity: 'minor' | 'major' | 'critical'; description: string;
    /** How this injury happened — drives the "how/when" detail shown in News. */
    cause?: 'game' | 'practice' | 'training_camp';
    week?: number; season?: number;
    /** Opponent team abbr — only set for cause:'game'. */
    opponent?: string;
    /** Snapshot of the player's accumulated live-game stat line at the moment of injury (cause:'game' only). */
    statsAtInjury?: Record<string, number>;
  }>;
  /** Team training intensity: 0=Very Low .. 4=Very High. Scales development speed,
   *  bye-week/camp training boost odds, and practice/game injury risk. Default 2 (Medium). */
  trainingIntensity?: number;
  /** Player-focused development room state. Optional for legacy saves. */
  playerDevelopment?: PlayerDevelopmentState;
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
  /** Legacy per-team cap ledger retained for tags and imported saves.
   *  Free-agent eligibility uses salaryCapSummary() from the live roster. */
  capHits?: Record<string, number>;
  /** Franchise facility upgrade levels (1–5 each). */
  facilitiesTraining?: number;
  facilitiesMedical?: number;
  facilitiesScouting?: number;
  facilitiesStadium?: number;
  /** Per-project stadium construction levels (bowl, suites, boards, turf, club). */
  stadiumProjects?: Partial<Record<import('./types').StadiumProjectId, number>>;
  /** Paid construction that finishes when the next season starts. */
  stadiumUpgradeQueue?: import('./types').StadiumQueuedUpgrade[];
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
  /** Season whose end-of-year awards and milestone coins have been applied. */
  seasonRewardsApplied?: number;
  /** Per-team morale (0-100). Affects sim output by up to ±2 pts. Default 70. */
  teamMorale?: Record<string, number>;
  /** Per-player morale (0-100). Key = playerKey. Affects performance and contract demands. */
  playerMorale?: Record<string, number>;
  /** Current offseason step once the season ends. */
  offseasonStep?: 'awards' | 'retirements' | 'free_agency' | 'draft' | 'roster_cuts' | 'training_camp' | 'done';
  /** Front-office consequences from controversial roster decisions. */
  ownerApproval?: number;
  jobSecurity?: number;
  /** Last week (franchise week number) the user checked in with a player. Key = playerKey. */
  lastCheckIn?: Record<string, number>;
  /** Win/loss streak per team. Key = teamIdx as string. +N = win streak, -N = loss streak. */
  teamStreaks?: Record<string, number>;
  /** Per-team chemistry (0-100). Affects depth/bench performance. Default 70. */
  teamChemistry?: Record<string, number>;
  /** Short, explainable culture notes for the latest meaningful player changes. */
  cultureNotes?: Record<string, { week: number; season: number; delta: number; reason: string }>;
  /** Disclosure-safe scouting notes already surfaced for each draft class. */
  scoutingCheckIns?: Record<string, number>;
  /** Prevents a retry or alternate caller from adding another batch this week. */
  scoutingCheckInLastWeek?: string;
  /** Dead cap hits: key = teamAbbr, value = total dead cap $ millions this season */
  deadCapHits?: Record<string, number>;
  /** Team captains: key = teamAbbr, value = playerKey of the designated captain */
  teamCaptains?: Record<string, string>;
  /** Captain impact boosts: morale +8, leadership aura in-game, +5% team-wide OVR sim boost */
  captainBoosts?: Record<string, number>; // key=teamAbbr, value=boost amount (0-10)
  franchiseTagsUsed?: Record<string, string>; // Maps teamAbbr -> playerKey
  teamArchetypes?: Record<string, TeamArchetype>; // Behavior profiles for front offices
  playerPersonalities?: Record<string, PersonalityTrait>; // Behavior profiles for athletes
  /** Draft picks owed in pending/future trades. */
  draftPicksOwed?: DraftPickObligation[];
  /** User-customised depth chart slot order.
   *  Key = `${abbr}|${posGroup}` (e.g. "NYE|QB").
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

  playerOfTheWeek?: { playerKey: string; name: Record<string, string>; teamAbbr: string; statLine: string; };
  /** League-wide Offensive/Defensive Player of the Week winners, newest first (max 40). */
  weeklyAwards?: WeeklyAwardEntry[];
  /** League-wide Offensive/Defensive Player of the Month winners, newest first (max 20). */
  monthlyAwards?: MonthlyAwardEntry[];

  // ── Season calendar (added v3.1) ──────────────────────────────────────────
  /** Current preseason week (1..preseason game count = game weeks,
   * following week = roster-cut week).
   *  undefined / 0 means regular season is underway. */
  preseasonWeek?: number;
  /** Era-appropriate random-matchup preseason schedule. */
  preseasonSchedule?: Matchup[];
  /** Bye week assignment. Key = teamIdx, value = regular-season week. */
  byeWeeks?: Record<number, number>;
  /** Set to true after Week 10 regular-season sim — trades lock out. */
  tradeDeadlinePassed?: boolean;
  /** Practice squad (max 16 per team). Key = team abbr. */
  practiceSquad?: Record<string, RatedPlayer[]>;
  /** Per-coach profile. Key = `${role}:${abbr}`. */
  coachProfiles?: Record<string, CoachProfileEntry>;
  /** Fired coaches log (newest first). */
  firedCoaches?: FiredCoachEntry[];
  /** Vacant coaching slots awaiting hire. Key = `${role}:${abbr}`. */
  vacantSlots?: Record<string, VacantSlotEntry>;
  /** Career player-to-coach transitions, retained as part of league history. */
  coachingTransitions?: CoachingTransitionEntry[];

  // ── Realistic preseason snap-share & GM-AI cuts (added 2026) ────────────
  /** Weighted preseason performance grade per team/player, accumulated across
   *  the 3 preseason weeks. Key = teamAbbr, then playerKey `${num}|${pos}`.
   *  Used by performPostPreseasonCuts() as the "Preseason Stats" input. */
  preseasonPerf?: Record<string, Record<string, { totalWeighted: number; totalWeight: number }>>;
  /** True once the post-Week-3 53-man roster cuts have run for this preseason. */
  preseasonCutsApplied?: boolean;
  /** True once CPU teams have been auto-cut to 53, while the user's own team is
   *  still awaiting manual cuts (only used when autoManagePreseasonCuts is off). */
  preseasonCpuCutsApplied?: boolean;
  /** When true, the GM AI auto-cuts the user's own roster to 53 like every CPU
   *  team. When false/undefined (default), the user must manually cut their own
   *  roster down to 53 after preseason Week 3 via franchise_roster_cuts. */
  autoManagePreseasonCuts?: boolean;

  // ── Auto-GM (2026): optional per-duty automation for the user's own team ──
  /** When true, the GM AI signs free agents for the user's own team alongside
   *  every CPU team (same budget/need/archetype logic). When false/undefined
   *  (default), free agents reserved for the user's positional needs wait for
   *  a manual decision on the Free Agency screen. */
  autoGmFreeAgency?: boolean;
  /** When true, "Sim Round"/"Sim All" on the draft screen also auto-picks for
   *  the user's own team (via cpuPickProspect) instead of pausing on their
   *  turn. When false/undefined (default), the user picks manually. */
  autoGmDraft?: boolean;
}

/** Repair/migrate the league-wide GM map without replacing saved edits. */
export function normalizeTeamGMs(fr: FranchiseState): Record<string, TeamGMProfile> {
  const out: Record<string, TeamGMProfile> = { ...(fr.teamGMs ?? {}) };
  const db = rosterDbFor(fr);
  for (const abbr of Object.keys(db)) {
    const existing = out[abbr];
    if (existing && typeof existing === 'object') {
      const normalized = {
        ...existing,
        role: 'gm' as const,
        gmRatings: gmRatingsFor(existing),
      } as TeamGMProfile;
      // Local roster edits are the portable customization layer. Apply only
      // their explicit fields; generated/save-backed fields remain untouched.
      out[abbr] = applyGMOverride(normalized, getGMOverride(abbr));
    } else {
      out[abbr] = applyGMOverride(
        createTeamGMProfile(abbr, fr.eraStartYear ?? fr.season, fr.eraId ?? 'modern'),
        getGMOverride(abbr),
      );
    }
  }
  fr.teamGMs = out;
  return out;
}

/** Return the GM responsible for a team, repairing legacy/incomplete saves. */
export function getTeamGM(fr: FranchiseState, teamAbbr: string): TeamGMProfile {
  const map = normalizeTeamGMs(fr);
  return map[teamAbbr] ?? applyGMOverride(
    createTeamGMProfile(teamAbbr, fr.eraStartYear ?? fr.season, fr.eraId ?? 'modern'),
    getGMOverride(teamAbbr),
  );
}

function gmRating(fr: FranchiseState, teamAbbr: string, key: keyof TeamGMProfile['gmRatings']): number {
  return getTeamGM(fr, teamAbbr).gmRatings[key] ?? 70;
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
  round: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  season: number;
  used?: boolean;
}

/**
 * Resolve the CPU's fairness gate for a user-proposed trade.
 *
 * The random roll is an argument on purpose: the game can still pass
 * Math.random(), while regression checks can exercise the boundary without
 * depending on browser timing or persisted franchise state.
 */
export function resolveTradeAcceptance(
  valueDelta: number,
  fairnessRoll: number,
  forced = false,
): boolean {
  if (forced) return true;
  if (!Number.isFinite(valueDelta) || !Number.isFinite(fairnessRoll)) return false;
  if (valueDelta < -20) return false;
  return fairnessRoll < 0.80 + valueDelta * 0.004;
}

export type TradeOfferRejectionReason = 'protected_player' | 'pick_already_traded';

export interface TradeOfferGuardInput {
  selectedPlayers: Array<{
    num: number;
    pos: string;
    contract?: { noTradeClause?: boolean };
  }>;
  userAbbr: string;
  untouchables?: readonly string[];
  offeredPickRounds?: readonly number[];
  season: number;
  draftPicksOwed?: readonly DraftPickObligation[];
}

/**
 * Validate the two hard-stop rules shared by the proposal UI and tests.
 * Returns null when the package may proceed to valuation/fairness.
 */
export function tradeOfferRejectionReason(
  input: TradeOfferGuardInput,
): TradeOfferRejectionReason | null {
  const untouchables = new Set(input.untouchables ?? []);
  const protectedPlayer = input.selectedPlayers.some(player =>
    player.contract?.noTradeClause ||
    untouchables.has(`${input.userAbbr}|${player.num}|${player.pos}`),
  );
  if (protectedPlayer) return 'protected_player';

  const alreadyTradedRounds = new Set(
    (input.draftPicksOwed ?? [])
      .filter(pick =>
        pick.fromAbbr === input.userAbbr &&
        pick.season === input.season &&
        !pick.used,
      )
      .map(pick => pick.round),
  );
  if ((input.offeredPickRounds ?? []).some(round =>
    alreadyTradedRounds.has(round as DraftPickObligation['round']),
  )) {
    return 'pick_already_traded';
  }
  return null;
}

export interface TradeOffer {
  id: string;
  fromTeamIdx: number;
  /** Player(s) the CPU is offering (RatedPlayer-like summaries). May be empty for pick-only offers. */
  offering: { name: string; pos: string; ovr: number }[];
  /** Player(s) the CPU wants from the user. May be empty for pick-only requests. */
  requesting: { name: string; pos: string; ovr: number }[];
  /** Draft pick the CPU is including in their offer (optional). */
  offeringPick?: { round: 1 | 2 | 3 | 4 | 5 | 6 | 7; season: number };
  /** Draft pick the CPU wants from the user (optional). */
  requestingPick?: { round: 1 | 2 | 3; season: number };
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

function seededRandom(seed: number): () => number {
  let state = (Math.trunc(seed) >>> 0) || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function scheduleSeedHash(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0 || 1;
}

function legacyScheduleSeed(fr: FranchiseState): number {
  const games = (fr.schedule ?? [])
    .map(matchup => `${matchup.week}:${matchup.homeIdx}:${matchup.awayIdx}`)
    .join('|');
  return scheduleSeedHash(`${fr.season}|${fr.userTeamIdx}|${fr.eraId ?? 'modern'}|${games}`);
}

function scheduleSeedFor(fr: FranchiseState): number {
  return Number.isFinite(fr.scheduleSeed) ? Math.trunc(fr.scheduleSeed!) >>> 0 : legacyScheduleSeed(fr);
}

function nextSeasonScheduleSeedFor(fr: FranchiseState): number {
  return scheduleSeedHash(`${scheduleSeedFor(fr)}|${fr.season + 1}|regular-season`);
}

function ensureScheduleSeed(fr: FranchiseState): void {
  if (!Number.isFinite(fr.scheduleSeed)) fr.scheduleSeed = legacyScheduleSeed(fr);
}

/** Helper to generate consistent, symmetric lookup keys for team pairs */
function getPairKey(a: number, b: number): string {
  return a < b ? `${a}_${b}` : `${b}_${a}`;
}

function teamsForWeek(
  teamCount: number,
  week: number,
  byeWeeks: Record<number, number>,
  random: () => number = Math.random,
): number[] {
  const active: number[] = [];
  for (let teamIdx = 0; teamIdx < teamCount; teamIdx++) {
    if (byeWeeks[teamIdx] !== week) active.push(teamIdx);
  }
  return shuffle(active, random);
}

/** Immutable owner comparison data for a completed home date from a prior season. */
export interface OwnerHomeGameArchive {
  season: number;
  slot: 'preseason' | 'regular' | 'playoff';
  matchup: Matchup;
}

/**
 * Real-Life 2026 Week 1 Matchup Configuration Definition
 */
const REAL_2026_WEEK_1: Array<{ away: string; home: string; slot: Matchup['kickoffTime'] }> = [
  { away: 'NEP', home: 'SEA', slot: 'TNF' },
  { away: 'SF4', home: 'LAR', slot: 'TNF' },
  { away: 'BAL', home: 'IND', slot: 'Sunday_1pm' },
  { away: 'BUF', home: 'HOU', slot: 'Sunday_1pm' },
  { away: 'CLE', home: 'JAX', slot: 'Sunday_1pm' },
  { away: 'NYA', home: 'TEN', slot: 'Sunday_1pm' },
  { away: 'ATL', home: 'PIT', slot: 'Sunday_1pm' },
  { away: 'CHI', home: 'CAP', slot: 'Sunday_1pm' },
  { away: 'TAM', home: 'CIN', slot: 'Sunday_1pm' },
  { away: 'NOS', home: 'DET', slot: 'Sunday_1pm' },
  { away: 'ARC', home: 'LAS', slot: 'Sunday_4pm' },
  { away: 'GBP', home: 'MIN', slot: 'Sunday_4pm' },
  { away: 'MIA', home: 'LVR', slot: 'Sunday_4pm' },
  { away: 'WAS', home: 'PHI', slot: 'Sunday_4pm' },
  { away: 'DAL', home: 'NYE', slot: 'SNF' },
  { away: 'DEN', home: 'KCM', slot: 'MNF' },
];

/** User-requested 2026 early-season schedule continuation. */
const REAL_2026_WEEKS_2_3: Array<{ week: number; away: string; home: string; slot: Matchup['kickoffTime'] }> = [
  { week: 2, away: 'NYE', home: 'LAR', slot: 'MNF' },
  { week: 3, away: 'TEN', home: 'NYE', slot: 'Sunday_1pm' },
];

/**
 * Generate an era-appropriate regular-season schedule.
 * For 2026, it enforces the authored early-season matchups and kickoff windows.
 */
export function generateSchedule18(
  userTeamIdx = 0,
  seasonYear = 2026,
  eraId?: EraId,
  scheduleSeed?: number,
): { schedule: Matchup[]; byeWeeks: Record<number, number> } {
  const profile = getEraYearProfile(eraId ?? 'modern', seasonYear);
  const rules = franchiseSeasonRules(profile.year, profile.eraId);
  const random = Number.isFinite(scheduleSeed) ? seededRandom(scheduleSeed!) : Math.random;
  const byeWeeks = assignByeWeeks(rules.regularSeasonWeeks, rules, random);

  // No-bye eras map cleanly to complete weekly rounds: every team plays once
  // in each selected round. This avoids the impossible-to-repair gaps that a
  // shuffled pair-by-pair allocator can create when it stops at 14 or 16
  // games per team.
  if (!rules.hasByeWeeks) {
    const teams = [...Array(TEAMS.length).keys()];
    const rounds = roundRobin(teams);
    const usedPrimetimeSlots = { snf: 0, mnf: 0, tnf: 0 };
    const teamPrimetimeTracker = new Map<number, { snf: number; mnf: number; tnf: number }>();
    const schedule: Matchup[] = [];
    for (let round = 0; round < rules.regularSeasonGames; round++) {
      for (const pair of rounds[round] ?? []) {
        const a = pair?.[0];
        const b = pair?.[1];
        if (a === undefined || b === undefined) continue;
        // The fixed team in the circle method always has a+b equal to the
        // same value, so using their sum can strand it on the road for every
        // round. Alternate by round and the first team's stable index instead
        // to keep no-bye schedules balanced for every team.
        const homeFirst = (round + a) % 2 === 0;
        const homeIdx = homeFirst ? a : b;
        const awayIdx = homeFirst ? b : a;
        const isRivalry = divIdxOf(a) === divIdxOf(b);
        schedule.push({
          week: round + 1,
          homeIdx,
          awayIdx,
          homeScore: null,
          awayScore: null,
          played: false,
          kickoffTime: assignPrimetimeSlot(
            round + 1,
            homeIdx,
            awayIdx,
            usedPrimetimeSlots,
            teamPrimetimeTracker,
            isRivalry,
            userTeamIdx,
          ),
          isRivalry,
        });
      }
    }
    return { schedule, byeWeeks: {} };
  }

  // Bye-based calendars build each week as a matching of all
  // non-bye teams. Every active team is paired exactly once in that week, so
  // the 16-game/17-week and 17-game/18-week formats cannot strand teams.
  if (rules.hasByeWeeks) {
    const previousMeetings = new Map<string, number>();
    const schedule: Matchup[] = [];
    const usedPrimetimeSlots = { snf: 0, mnf: 0, tnf: 0 };
    const teamPrimetimeTracker = new Map<number, { snf: number; mnf: number; tnf: number }>();
    for (let week = 1; week <= rules.regularSeasonWeeks; week++) {
      const forcedTeams = new Set<number>();
      if (seasonYear === 2026) {
        const forcedGames = week === 1
          ? REAL_2026_WEEK_1.map(rule => ({ ...rule, week: 1 }))
          : REAL_2026_WEEKS_2_3.filter(rule => rule.week === week);
        for (const rule of forcedGames) {
          const homeIdx = TEAMS.findIndex(t => t.abbr === rule.home);
          const awayIdx = TEAMS.findIndex(t => t.abbr === rule.away);
          if (homeIdx < 0 || awayIdx < 0 || forcedTeams.has(homeIdx) || forcedTeams.has(awayIdx)) continue;
          forcedTeams.add(homeIdx);
          forcedTeams.add(awayIdx);
          const isRivalry = divIdxOf(homeIdx) === divIdxOf(awayIdx);
          previousMeetings.set(getPairKey(homeIdx, awayIdx), 1);
          schedule.push({
            week,
            homeIdx,
            awayIdx,
            homeScore: null,
            awayScore: null,
            played: false,
            kickoffTime: rule.slot,
            isRivalry,
          });
        }
      }
      const active = teamsForWeek(TEAMS.length, week, byeWeeks, random)
        .filter(teamIdx => !forcedTeams.has(teamIdx));
      while (active.length >= 2) {
        // Pair the most constrained team first, preferring an opponent it has
        // not already faced. Random tie-breaking keeps seasons varied.
        const a = active.shift()!;
        active.sort((left, right) => {
          const leftKey = getPairKey(a, left);
          const rightKey = getPairKey(a, right);
          return (previousMeetings.get(leftKey) ?? 0) - (previousMeetings.get(rightKey) ?? 0);
        });
        const b = active.shift()!;
        const pairKey = getPairKey(a, b);
        previousMeetings.set(pairKey, (previousMeetings.get(pairKey) ?? 0) + 1);
        const isRivalry = divIdxOf(a) === divIdxOf(b);
        const homeFirst = (week + a + b) % 2 === 0;
        const homeIdx = homeFirst ? a : b;
        const awayIdx = homeFirst ? b : a;
        schedule.push({
          week,
          homeIdx,
          awayIdx,
          homeScore: null,
          awayScore: null,
          played: false,
          kickoffTime: assignPrimetimeSlot(
            week,
            homeIdx,
            awayIdx,
            usedPrimetimeSlots,
            teamPrimetimeTracker,
            isRivalry,
            userTeamIdx,
          ),
          isRivalry,
        });
      }
    }
    return { schedule, byeWeeks };
  }

  // Track which weeks each team has used (start with a bye blocked where
  // applicable), plus the exact number of games each team has scheduled.
  const used: Record<number, Set<number>> = {};
  const homeGamesCount: Record<number, number> = {};
  const awayGamesCount: Record<number, number> = {};
  const gamesScheduled: Record<number, number> = {};

  for (let i = 0; i < TEAMS.length; i++) {
    const byeWeek = byeWeeks[i];
    used[i] = byeWeek === undefined ? new Set() : new Set([byeWeek]);
    homeGamesCount[i] = 0;
    awayGamesCount[i] = 0;
    gamesScheduled[i] = 0;
  }

  const out: Matchup[] = [];
  const divisionPairsUsed = new Map<string, { home: number; away: number }[]>();
  const pairs: { a: number; b: number; isDivRivalry: boolean }[] = [];

  // Track primetime distribution
  const usedPrimetimeSlots = { snf: 0, mnf: 0, tnf: 0 };
  const teamPrimetimeTracker = new Map<number, { snf: number; mnf: number; tnf: number }>();

  // ── 1. Apply Real-Life 2026 Week 1 First if 2026 Season ─────────────────────
  if (seasonYear === 2026 && rules.regularSeasonWeeks === 18) {
    for (const rule of REAL_2026_WEEK_1) {
      const homeIdx = TEAMS.findIndex((t) => t.abbr === rule.home);
      const awayIdx = TEAMS.findIndex((t) => t.abbr === rule.away);

      if (homeIdx >= 0 && awayIdx >= 0) {
        const isDivRivalry = divIdxOf(homeIdx) === divIdxOf(awayIdx);
        if (gamesScheduled[homeIdx] >= rules.regularSeasonGames ||
            gamesScheduled[awayIdx] >= rules.regularSeasonGames) continue;
        used[homeIdx]?.add(1);
        used[awayIdx]?.add(1);
        gamesScheduled[homeIdx] = (gamesScheduled[homeIdx] ?? 0) + 1;
        gamesScheduled[awayIdx] = (gamesScheduled[awayIdx] ?? 0) + 1;
        homeGamesCount[homeIdx] = (homeGamesCount[homeIdx] ?? 0) + 1;
        awayGamesCount[awayIdx] = (awayGamesCount[awayIdx] ?? 0) + 1;

        const pairKey = getPairKey(homeIdx, awayIdx);
        if (isDivRivalry) {
          divisionPairsUsed.set(pairKey, [{ home: homeIdx, away: awayIdx }]);
        }

        out.push({
          week: 1,
          homeIdx,
          awayIdx,
          homeScore: null,
          awayScore: null,
          played: false,
          kickoffTime: rule.slot,
          isRivalry: isDivRivalry,
        });
      }
    }
  }

  // ── 2. Build In-Conference & Cross-Conference Matchups Pool ────────────────
  const afc = conferenceTeams(0);
  const nfc = conferenceTeams(1);
  const afcRounds = roundRobin(afc);
  const nfcRounds = roundRobin(nfc);

  // In-conference round robin pairings
  for (let r = 0; r < 15; r++) {
    if (afcRounds[r]) {
      for (const pair of afcRounds[r]) {
        if (pair && pair[0] !== undefined && pair[1] !== undefined) {
          pairs.push({ a: pair[0], b: pair[1], isDivRivalry: divIdxOf(pair[0]) === divIdxOf(pair[1]) });
        }
      }
    }
    if (nfcRounds[r]) {
      for (const pair of nfcRounds[r]) {
        if (pair && pair[0] !== undefined && pair[1] !== undefined) {
          pairs.push({ a: pair[0], b: pair[1], isDivRivalry: divIdxOf(pair[0]) === divIdxOf(pair[1]) });
        }
      }
    }
  }

  // Double division rivalry games (ensure 2 games per division rival)
  const divPairCounts = new Map<string, number>();
  for (const { a, b, isDivRivalry } of pairs) {
    if (isDivRivalry) {
      const key = getPairKey(a, b);
      divPairCounts.set(key, (divPairCounts.get(key) ?? 0) + 1);
    }
  }

  for (const [key, count] of divPairCounts) {
    if (count < 2) {
      const [aStr, bStr] = key.split('_');
      if (aStr && bStr) {
        pairs.push({ a: parseInt(aStr, 10), b: parseInt(bStr, 10), isDivRivalry: true });
      }
    }
  }

  // Cross-conference games
  for (let w = 0; w < 2; w++) {
    const afcShuf = shuffle(afc.slice(), random);
    const nfcShuf = shuffle(nfc.slice(), random);
    for (let i = 0; i < Math.min(afcShuf.length, nfcShuf.length); i++) {
      if (afcShuf[i] !== undefined && nfcShuf[i] !== undefined) {
        pairs.push({ a: afcShuf[i]!, b: nfcShuf[i]!, isDivRivalry: false });
      }
    }
  }

  // ── 3. Schedule remaining matchups within the era's calendar ─────────────
  for (const { a, b, isDivRivalry } of shuffle(pairs, random)) {
    if ((gamesScheduled[a] ?? 0) >= rules.regularSeasonGames ||
        (gamesScheduled[b] ?? 0) >= rules.regularSeasonGames) continue;
    // If this specific matchup was already scheduled in Week 1 (e.g. 2026 real schedule)
    const pairKey = getPairKey(a, b);
    const priorGames = divisionPairsUsed.get(pairKey) ?? [];
    if (seasonYear === 2026 && priorGames.length > 0 && !isDivRivalry) {
      continue; // Skip single cross-conference matchups already placed in week 1
    }

    // Find the earliest valid week where both teams are available
    let week = (seasonYear === 2026 && rules.regularSeasonWeeks === 18) ? 2 : 1;
    while (week <= rules.regularSeasonWeeks &&
           (used[a]?.has(week) || used[b]?.has(week))) {
      week++;
    }

    // Fallback search if no open week found sequentially
    if (week > 18) {
      for (let w = 1; w <= rules.regularSeasonWeeks; w++) {
        if (!used[a]?.has(w) && !used[b]?.has(w)) {
          week = w;
          break;
        }
      }
    }

    if (week > rules.regularSeasonWeeks) continue; // Safety guard

    used[a]?.add(week);
    used[b]?.add(week);
    gamesScheduled[a] = (gamesScheduled[a] ?? 0) + 1;
    gamesScheduled[b] = (gamesScheduled[b] ?? 0) + 1;

    // Balance Home/Away hosting logic
    let homeFirst: boolean;
    if (isDivRivalry && priorGames.length > 0) {
      const first = priorGames[0]!;
      homeFirst = first.home !== a;
    } else {
      // Pick team with fewer home games so far
      homeFirst = (homeGamesCount[a] ?? 0) <= (homeGamesCount[b] ?? 0);
    }

    const homeIdx = homeFirst ? a : b;
    const awayIdx = homeFirst ? b : a;

    homeGamesCount[homeIdx] = (homeGamesCount[homeIdx] ?? 0) + 1;
    awayGamesCount[awayIdx] = (awayGamesCount[awayIdx] ?? 0) + 1;

    if (isDivRivalry) {
      divisionPairsUsed.set(pairKey, [...priorGames, { home: homeIdx, away: awayIdx }]);
    }

    const kickoffTime = assignPrimetimeSlot(
      week,
      homeIdx,
      awayIdx,
      usedPrimetimeSlots,
      teamPrimetimeTracker,
      isDivRivalry,
      userTeamIdx
    );

    out.push({
      week,
      homeIdx,
      awayIdx,
      homeScore: null,
      awayScore: null,
      played: false,
      kickoffTime,
      isRivalry: isDivRivalry,
    });
  }

  // The historical formats intentionally stop before the full round-robin
  // pool is exhausted. A greedy shuffled pass can strand a few teams with an
  // open week but no remaining pool entry against another under-target team.
  // Fill those slots from the complete league pair set, without duplicate
  // opponents, until every team reaches the era's exact game count.
  const scheduledPairKeys = new Set(
    out.map(m => getPairKey(m.homeIdx, m.awayIdx)),
  );
  const fallbackPairs: Array<[number, number]> = [];
  for (let a = 0; a < TEAMS.length; a++) {
    for (let b = a + 1; b < TEAMS.length; b++) fallbackPairs.push([a, b]);
  }
  let madeProgress = true;
  while (madeProgress && Object.values(gamesScheduled).some(
    count => count < rules.regularSeasonGames,
  )) {
    madeProgress = false;
    for (const [a, b] of shuffle(fallbackPairs.slice(), random)) {
      if ((gamesScheduled[a] ?? 0) >= rules.regularSeasonGames ||
          (gamesScheduled[b] ?? 0) >= rules.regularSeasonGames) continue;
      const pairKey = getPairKey(a, b);
      if (scheduledPairKeys.has(pairKey)) continue;
      let week = 1;
      while (week <= rules.regularSeasonWeeks &&
             (used[a]?.has(week) || used[b]?.has(week))) week++;
      if (week > rules.regularSeasonWeeks) continue;

      used[a]?.add(week);
      used[b]?.add(week);
      gamesScheduled[a] = (gamesScheduled[a] ?? 0) + 1;
      gamesScheduled[b] = (gamesScheduled[b] ?? 0) + 1;
      let homeFirst = (homeGamesCount[a] ?? 0) <= (homeGamesCount[b] ?? 0);
      // Keep late fallback games from creating a systematic home advantage
      // when the home totals happen to be tied.
      if ((homeGamesCount[a] ?? 0) === (homeGamesCount[b] ?? 0)) {
        homeFirst = random() < 0.5;
      }
      const homeIdx = homeFirst ? a : b;
      const awayIdx = homeFirst ? b : a;
      homeGamesCount[homeIdx] = (homeGamesCount[homeIdx] ?? 0) + 1;
      awayGamesCount[awayIdx] = (awayGamesCount[awayIdx] ?? 0) + 1;
      const isDivRivalry = divIdxOf(a) === divIdxOf(b);
      out.push({
        week,
        homeIdx,
        awayIdx,
        homeScore: null,
        awayScore: null,
        played: false,
        kickoffTime: assignPrimetimeSlot(
          week,
          homeIdx,
          awayIdx,
          usedPrimetimeSlots,
          teamPrimetimeTracker,
          isDivRivalry,
          userTeamIdx,
        ),
        isRivalry: isDivRivalry,
      });
      scheduledPairKeys.add(pairKey);
      madeProgress = true;
    }
  }

  // Sort games chronologically by week
  out.sort((a, b) => a.week - b.week);

  return { schedule: out, byeWeeks };
}

/** Generate an era-appropriate regular-season schedule. */
export function generateSchedule(
  userTeamIdx = 0,
  seasonYear = 2026,
  eraId?: EraId,
): Matchup[] {
  return generateSchedule18(userTeamIdx, seasonYear, eraId).schedule;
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

  const db = rosterDbFor(fr ?? undefined)[team.abbr];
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
    const olbAvg = getGroupAvg(['OLB', 'EDGE'], 2, 68); // Outboard edge pass rushers
    dFrontRating = (dt * 0.12) + (deAvg * 0.24) + (ilbAvg * 0.24) + (olbAvg * 0.40);
  } else {
    const dtAvg = getGroupAvg(['DT'], 2, 66);
    const deAvg = getGroupAvg(['LE', 'RE'], 2, 68);
    const lbAvg = getGroupAvg(['MLB', 'OLB', 'EDGE'], 3, 66);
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

/**
 * Resolve a playoff score before it is used to advance a bracket.
 *
 * Playoff games cannot end as ties. A tied score is treated as an overtime
 * result using the same deterministic rating tiebreaker for simulated and
 * user-played games. Team index is the final stable tiebreaker when ratings
 * are identical, so the home slot never silently decides the championship.
 */
export function resolvePlayoffResult(
  homeIdx: number,
  awayIdx: number,
  homeScore: number,
  awayScore: number,
  fr?: FranchiseState | null,
): PlayoffResolution {
  return resolvePlayoffResultWithRatings(homeIdx, awayIdx, homeScore, awayScore, fr, {
    teamRating,
    teamOffRating,
    teamDefRating,
  });
}

/** Apply the playoff resolver to a persisted matchup before reading its winner. */
export function resolvePlayoffMatchup(
  matchup: Matchup,
  fr?: FranchiseState | null,
): PlayoffResolution | null {
  if (matchup.homeScore == null || matchup.awayScore == null) return null;
  const result = resolvePlayoffResult(
    matchup.homeIdx,
    matchup.awayIdx,
    matchup.homeScore,
    matchup.awayScore,
    fr,
  );
  matchup.homeScore = result.homeScore;
  matchup.awayScore = result.awayScore;
  return result;
}

// ── Per-player stat sim ─────────────────────────────────────────────────────

/**
 * Pick the highest-OVR active starter at a position; accounting for injury status.
 */
export function topAt(abbr: string, pos: string, fr?: FranchiseState | null): RatedPlayer | null {
  const db = rosterDbFor(fr ?? undefined)[abbr];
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
  const db = rosterDbFor(fr ?? undefined)[abbr];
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

export const OWNER_PRICE_LIMITS = {
  ticketPrice: { min: 50, max: 400, step: 10 },
  parkingPrice: { min: 10, max: 100, step: 5 },
  sodaPrice: { min: 2, max: 18, step: 1 },
} as const;

/** Active-season ticket prices can be changed during preseason planning only. */
// The active plan is locked as soon as regular season play begins. Keep this
// exported for save/UI compatibility; it now describes the first locked week.
export const OWNER_PRICING_LOCK_WEEK = 1;

export type OwnerPriceField = keyof typeof OWNER_PRICE_LIMITS;
export type OwnerPromotion =
  | 'bobblehead'
  | 'tshirt'
  | 'mittens'
  | 'alumni'
  | 'scarf'
  | 'hoodie'
  | 'hat'
  | 'beanie'
  | 'poster'
  | 'pennant'
  | 'none';
export type OwnerPricingTarget = 'current' | 'next';
export type OwnerPricingSection = 'tickets' | 'concessions';

export const OWNER_PROMOTION_OPTIONS: readonly OwnerPromotion[] = [
  'none',
  'bobblehead',
  'tshirt',
  'mittens',
  'alumni',
  'scarf',
  'hoodie',
  'hat',
  'beanie',
  'poster',
  'pennant',
];

function ownerPromotionAttendanceMultiplier(promo: OwnerPromotion): number {
  return 1 + ownerPromotionImpact(promo) / 100;
}

/** Individual seating tiers shown in the Owner Office price board. */
export type OwnerSeatPriceField =
  | 'fieldView'
  | 'lowerSeats'
  | 'lowerBowl'
  | 'middleBowl'
  | 'secondDeck'
  | 'upperBowl'
  | 'clubSeats'
  | 'suites'
  | 'executiveSuites';

/** Individual concession items shown in the Owner Office price board. */
export type OwnerConcessionPriceField =
  | 'soda'
  | 'softDrink'
  | 'fountainDrink'
  | 'water'
  | 'pretzel'
  | 'hotdog'
  | 'burger'
  | 'salad'
  | 'barbecueRibs'
  | 'other';

/** Every editable persisted category, including legacy summary fields. */
export type OwnerPricingField =
  | OwnerSeatPriceField
  | OwnerConcessionPriceField
  | 'parking'
  | 'concessions';

export interface OwnerPricingPlan {
  /** Bump when category names or the seating mix changes. */
  version: 1;
  lowerBowl: number;
  middleBowl: number;
  upperBowl: number;
  clubSeats: number;
  suites: number;
  parking: number;
  concessions: number;
  /** Detailed tiers added after the original three-price Owner screen. */
  seatPrices: Record<OwnerSeatPriceField, number>;
  /** Detailed stand items; `concessions` remains the legacy average. */
  concessionPrices: Record<OwnerConcessionPriceField, number>;
}

export interface OwnerPricingStatus {
  currentSeason: number;
  nextSeason: number;
  /** Which planning state the Owner Office should lead with. */
  seasonPhase: 'preseason' | 'regular' | 'offseason';
  currentSeasonLocked: boolean;
  currentSeasonLockWeek: number;
  nextSeasonPlanningOpen: boolean;
}

export const OWNER_PRICING_LIMITS: Record<OwnerPricingField, {
  min: number;
  max: number;
  step: number;
}> = {
  lowerBowl: { min: 40, max: 350, step: 10 },
  middleBowl: { min: 30, max: 400, step: 10 },
  upperBowl: { min: 20, max: 240, step: 10 },
  fieldView: { min: 75, max: 600, step: 25 },
  lowerSeats: { min: 55, max: 450, step: 10 },
  secondDeck: { min: 35, max: 280, step: 10 },
  clubSeats: { min: 100, max: 550, step: 25 },
  suites: { min: 300, max: 1800, step: 50 },
  executiveSuites: { min: 500, max: 3000, step: 100 },
  parking: { min: 10, max: 100, step: 5 },
  concessions: { min: 2, max: 20, step: 1 },
  soda: { min: 2, max: 15, step: 1 },
  softDrink: { min: 2, max: 15, step: 1 },
  fountainDrink: { min: 2, max: 18, step: 1 },
  water: { min: 1, max: 10, step: 1 },
  pretzel: { min: 2, max: 14, step: 1 },
  hotdog: { min: 3, max: 18, step: 1 },
  burger: { min: 5, max: 24, step: 1 },
  salad: { min: 5, max: 24, step: 1 },
  barbecueRibs: { min: 8, max: 36, step: 1 },
  other: { min: 2, max: 28, step: 1 },
};

export const OWNER_SEAT_PRICE_FIELDS: readonly OwnerSeatPriceField[] = [
  'fieldView', 'lowerSeats', 'lowerBowl', 'middleBowl', 'secondDeck',
  'upperBowl', 'clubSeats', 'suites', 'executiveSuites',
];

export const OWNER_CONCESSION_PRICE_FIELDS: readonly OwnerConcessionPriceField[] = [
  'soda', 'softDrink', 'fountainDrink', 'water', 'pretzel',
  'hotdog', 'burger', 'salad', 'barbecueRibs', 'other',
];

const OWNER_SEAT_MIX: Record<OwnerSeatPriceField, number> = {
  fieldView: 0.10,
  lowerSeats: 0.16,
  lowerBowl: 0.09,
  middleBowl: 0.22,
  secondDeck: 0.16,
  upperBowl: 0.12,
  clubSeats: 0.08,
  suites: 0.045,
  executiveSuites: 0.025,
};

const OWNER_CONCESSION_MIX: Record<OwnerConcessionPriceField, number> = {
  soda: 0.08,
  softDrink: 0.08,
  fountainDrink: 0.18,
  water: 0.12,
  pretzel: 0.12,
  hotdog: 0.14,
  burger: 0.10,
  salad: 0.05,
  barbecueRibs: 0.04,
  other: 0.09,
};

const OWNER_PRICING_FIELDS: readonly OwnerPricingField[] = [
  ...OWNER_SEAT_PRICE_FIELDS,
  'parking',
  ...OWNER_CONCESSION_PRICE_FIELDS,
];

function finitePrice(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function clampPricingValue(value: unknown, field: OwnerPricingField): number {
  const limits = OWNER_PRICING_LIMITS[field];
  return Math.min(limits.max, Math.max(limits.min, Math.round(finitePrice(value, limits.min))));
}

function isSeatPriceField(field: OwnerPricingField): field is OwnerSeatPriceField {
  return (OWNER_SEAT_PRICE_FIELDS as readonly string[]).includes(field);
}

function isConcessionPriceField(field: OwnerPricingField): field is OwnerConcessionPriceField {
  return (OWNER_CONCESSION_PRICE_FIELDS as readonly string[]).includes(field);
}

function averageConcessionPrice(prices: Record<OwnerConcessionPriceField, number>): number {
  return Math.round(OWNER_CONCESSION_PRICE_FIELDS.reduce(
    (sum, field) => sum + prices[field] * OWNER_CONCESSION_MIX[field],
    0,
  ));
}

export function ownerPricingValue(plan: OwnerPricingPlan, field: OwnerPricingField): number {
  if (isSeatPriceField(field)) return plan.seatPrices[field];
  if (isConcessionPriceField(field)) return plan.concessionPrices[field];
  return plan[field];
}

/** Build the v1 plan that a legacy three-price save should receive. */
export function defaultOwnerPricingPlan(
    ticketPrice = 200,
    parkingPrice = 40,
    concessions = 8,
): OwnerPricingPlan {
  const base = clampOwnerPrice(ticketPrice, 'ticketPrice');
  const seatPrices: Record<OwnerSeatPriceField, number> = {
    fieldView: clampPricingValue(base * 1.65, 'fieldView'),
    lowerSeats: clampPricingValue(base * 1.30, 'lowerSeats'),
    lowerBowl: clampPricingValue(base * 1.20, 'lowerBowl'),
    middleBowl: clampPricingValue(base, 'middleBowl'),
    secondDeck: clampPricingValue(base * 0.88, 'secondDeck'),
    upperBowl: clampPricingValue(base * 0.75, 'upperBowl'),
    clubSeats: clampPricingValue(base * 1.85, 'clubSeats'),
    suites: clampPricingValue(base * 4.0, 'suites'),
    executiveSuites: clampPricingValue(base * 5.5, 'executiveSuites'),
  };
  const concessionPrices: Record<OwnerConcessionPriceField, number> = {
    soda: clampPricingValue(concessions * 0.90, 'soda'),
    softDrink: clampPricingValue(concessions * 0.90, 'softDrink'),
    fountainDrink: clampPricingValue(concessions, 'fountainDrink'),
    water: clampPricingValue(concessions * 0.70, 'water'),
    pretzel: clampPricingValue(concessions * 0.85, 'pretzel'),
    hotdog: clampPricingValue(concessions * 1.10, 'hotdog'),
    burger: clampPricingValue(concessions * 1.35, 'burger'),
    salad: clampPricingValue(concessions * 1.20, 'salad'),
    barbecueRibs: clampPricingValue(concessions * 1.80, 'barbecueRibs'),
    other: clampPricingValue(concessions * 0.90, 'other'),
  };
  return {
    version: 1,
    lowerBowl: seatPrices.lowerBowl,
    middleBowl: seatPrices.middleBowl,
    upperBowl: seatPrices.upperBowl,
    clubSeats: seatPrices.clubSeats,
    suites: seatPrices.suites,
    parking: clampPricingValue(parkingPrice, 'parking'),
    concessions: clampPricingValue(concessions, 'concessions'),
    seatPrices,
    concessionPrices,
  };
}

export function cloneOwnerPricingPlan(plan: OwnerPricingPlan): OwnerPricingPlan {
  return normalizeOwnerPricingPlan(plan);
}

function normalizeOwnerPricingPlan(plan: Partial<OwnerPricingPlan>): OwnerPricingPlan {
  const defaults = defaultOwnerPricingPlan(
    plan.middleBowl ?? 200,
    plan.parking ?? 40,
    plan.concessions ?? 8,
  );
  const seatPrices: Record<OwnerSeatPriceField, number> = {
    ...defaults.seatPrices,
    ...(plan.seatPrices ?? {}),
    lowerBowl: plan.lowerBowl ?? plan.seatPrices?.lowerBowl ?? defaults.seatPrices.lowerBowl,
    middleBowl: plan.middleBowl ?? plan.seatPrices?.middleBowl ?? defaults.seatPrices.middleBowl,
    upperBowl: plan.upperBowl ?? plan.seatPrices?.upperBowl ?? defaults.seatPrices.upperBowl,
    clubSeats: plan.clubSeats ?? plan.seatPrices?.clubSeats ?? defaults.seatPrices.clubSeats,
    suites: plan.suites ?? plan.seatPrices?.suites ?? defaults.seatPrices.suites,
  };
  for (const field of OWNER_SEAT_PRICE_FIELDS) {
    seatPrices[field] = clampPricingValue(seatPrices[field], field);
  }
  const concessionPrices: Record<OwnerConcessionPriceField, number> = {
    ...defaults.concessionPrices,
    ...(plan.concessionPrices ?? {}),
  };
  for (const field of OWNER_CONCESSION_PRICE_FIELDS) {
    concessionPrices[field] = clampPricingValue(concessionPrices[field], field);
  }
  return {
    version: 1,
    lowerBowl: seatPrices.lowerBowl,
    middleBowl: seatPrices.middleBowl,
    upperBowl: seatPrices.upperBowl,
    clubSeats: seatPrices.clubSeats,
    suites: seatPrices.suites,
    parking: clampPricingValue(plan.parking ?? defaults.parking, 'parking'),
    concessions: averageConcessionPrice(concessionPrices),
    seatPrices,
    concessionPrices,
  };
}

export function ownerPricingPlanFor(fr: FranchiseState): OwnerPricingPlan {
  normalizeOwnerEconomy(fr);
  return cloneOwnerPricingPlan(fr.ownerPricing!);
}

export function ownerNextPricingPlanFor(fr: FranchiseState): OwnerPricingPlan {
  normalizeOwnerEconomy(fr);
  return cloneOwnerPricingPlan(fr.ownerNextPricing!);
}

/**
 * Return the seasonal pricing rules used by the Owner Office.
 *
 * Preseason is the only planning period for the active season. Once the regular
 * season begins, the active plan is fixed for every game. Next-season planning
 * opens only after the season handoff so owners never confuse a future draft
 * with prices that are already driving live attendance.
 */
export function ownerPricingStatus(fr: FranchiseState): OwnerPricingStatus {
  const rules = franchiseSeasonRules(fr.season, fr.eraId);
  const preseason = (fr.preseasonWeek ?? 0) > 0 &&
    (fr.preseasonWeek ?? 0) <= rules.preseasonGames;
  const offseason = fr.champion !== null ||
    fr.week > rules.playoffStartWeek + 3;
  const seasonPhase: OwnerPricingStatus['seasonPhase'] = offseason
    ? 'offseason'
    : preseason
      ? 'preseason'
      : 'regular';
  const currentSeasonLocked = offseason || !preseason;
  return {
    currentSeason: fr.season,
    nextSeason: fr.season + 1,
    seasonPhase,
    currentSeasonLocked,
    currentSeasonLockWeek: OWNER_PRICING_LOCK_WEEK,
    nextSeasonPlanningOpen: offseason,
  };
}

export function canEditCurrentOwnerPricing(fr: FranchiseState): boolean {
  return !ownerPricingStatus(fr).currentSeasonLocked;
}

export function canPlanNextSeasonPricing(fr: FranchiseState): boolean {
  return ownerPricingStatus(fr).nextSeasonPlanningOpen;
}

export function adjustOwnerPricingDraft(
  plan: OwnerPricingPlan,
  field: OwnerPricingField,
  direction: -1 | 1,
): OwnerPricingPlan {
  const limits = OWNER_PRICING_LIMITS[field];
  const next = clampPricingValue(ownerPricingValue(plan, field) + limits.step * direction, field);
  if (isSeatPriceField(field)) {
    const seatPrices = { ...plan.seatPrices, [field]: next };
    const legacySync = ['lowerBowl', 'middleBowl', 'upperBowl', 'clubSeats', 'suites'].includes(field)
      ? { [field]: next }
      : {};
    return cloneOwnerPricingPlan({ ...plan, ...legacySync, seatPrices });
  }
  if (isConcessionPriceField(field)) {
    const concessionPrices = { ...plan.concessionPrices, [field]: next };
    return cloneOwnerPricingPlan({ ...plan, concessionPrices });
  }
  if (field === 'concessions') {
    const delta = next - plan.concessions;
    const concessionPrices = { ...plan.concessionPrices };
    for (const item of OWNER_CONCESSION_PRICE_FIELDS) {
      concessionPrices[item] = clampPricingValue(concessionPrices[item] + delta, item);
    }
    return cloneOwnerPricingPlan({ ...plan, concessionPrices });
  }
  return cloneOwnerPricingPlan({ ...plan, [field]: next });
}

/** Recommend a restrained plan from current football and stadium context.
 * The result is intentionally a draft: the Owner must still review and SAVE. */
export function autoSetOwnerPricingPlan(fr: FranchiseState): OwnerPricingPlan {
  normalizeOwnerEconomy(fr);
  const plan = ownerPricingPlanFor(fr);
  return autoSetOwnerPricingFromPlan(fr, plan);
}

function autoSetOwnerPricingFromPlan(fr: FranchiseState, plan: OwnerPricingPlan): OwnerPricingPlan {
  const strength = teamRating(fr.userTeamIdx, fr);
  const ratingLift = Math.round((strength - 75) / 10) * 5;
  const qualityLift = Math.round(((fr.stadiumRating ?? 50) - 50) / 20) * 5;
  const marketLift = [0, 4, 5, 8, 12, 14, 15, 18].includes(fr.userTeamIdx) ? 5 : 0;
  const lift = Math.max(-10, Math.min(15, ratingLift + qualityLift + marketLift));
  const seatPrices = { ...plan.seatPrices };
  for (const field of OWNER_SEAT_PRICE_FIELDS) {
    const factor = field === 'executiveSuites' ? 2 : field === 'suites' ? 1.6 : field === 'clubSeats' ? 1.25 : 0.75;
    seatPrices[field] = clampPricingValue(seatPrices[field] + Math.round(lift * factor), field);
  }
  const concessionPrices = { ...plan.concessionPrices };
  for (const field of OWNER_CONCESSION_PRICE_FIELDS) {
    concessionPrices[field] = clampPricingValue(concessionPrices[field] + Math.round(lift * 0.15), field);
  }
  return cloneOwnerPricingPlan({
    ...plan,
    lowerBowl: seatPrices.lowerBowl,
    middleBowl: seatPrices.middleBowl,
    upperBowl: seatPrices.upperBowl,
    clubSeats: seatPrices.clubSeats,
    suites: seatPrices.suites,
    seatPrices,
    concessionPrices,
  });
}

/** Recommend a next-season draft without touching the active game-day plan. */
export function autoSetOwnerNextPricingPlan(fr: FranchiseState): OwnerPricingPlan {
  normalizeOwnerEconomy(fr);
  return autoSetOwnerPricingFromPlan(fr, ownerNextPricingPlanFor(fr));
}

export function validateOwnerPricingPlan(plan: OwnerPricingPlan): string | null {
  if (!plan || plan.version !== 1) return 'Pricing plan version is not supported.';
  const legacyFields = ['lowerBowl', 'middleBowl', 'upperBowl', 'clubSeats', 'suites', 'parking', 'concessions'] as const;
  for (const field of legacyFields) {
    const value = plan[field];
    const limits = OWNER_PRICING_LIMITS[field];
    if (value !== undefined && (!Number.isFinite(value) || value < limits.min || value > limits.max)) {
      return `${field} must be between ${limits.min} and ${limits.max}.`;
    }
  }
  for (const field of OWNER_PRICING_FIELDS) {
    const value = ownerPricingValue(plan, field);
    const limits = OWNER_PRICING_LIMITS[field];
    if (!Number.isFinite(value) || value < limits.min || value > limits.max) {
      return `${field} must be between ${limits.min} and ${limits.max}.`;
    }
  }
  return null;
}

/** Apply a validated granular plan and update legacy summary fields. */
export function setOwnerPricingPlan(fr: FranchiseState, plan: OwnerPricingPlan): boolean {
  const error = validateOwnerPricingPlan(plan);
  if (error) return false;
  const normalized = cloneOwnerPricingPlan(plan);
  normalizeOwnerEconomy(fr);
  if (!canEditCurrentOwnerPricing(fr)) return false;
  fr.ownerPricing = normalized;
  // The legacy ticket field represents the old general-admission price. Keep
  // it aligned to the middle bowl instead of a weighted average so older
  // screens and saves retain their familiar value after migration.
  fr.ticketPrice = clampOwnerPrice(fr.ownerPricing.middleBowl, 'ticketPrice');
  fr.parkingPrice = clampOwnerPrice(fr.ownerPricing.parking, 'parkingPrice');
  fr.sodaPrice = clampOwnerPrice(fr.ownerPricing.concessions, 'sodaPrice');
  return true;
}

/** Apply a validated plan for next season without changing this season's
 * game-day prices or any revenue already credited to the save. */
export function setOwnerNextPricingPlan(fr: FranchiseState, plan: OwnerPricingPlan): boolean {
  const error = validateOwnerPricingPlan(plan);
  if (error) return false;
  const normalized = cloneOwnerPricingPlan(plan);
  normalizeOwnerEconomy(fr);
  if (!canPlanNextSeasonPricing(fr)) return false;
  fr.ownerNextPricing = normalized;
  return true;
}

/** Fill in owner fields for v3 saves created before the Owner office existed. */
export function normalizeOwnerEconomy(fr: FranchiseState): void {
  if (fr.ownerMode === undefined) fr.ownerMode = fr.role === 'owner';
  if (fr.salaryCapOn === undefined) fr.salaryCapOn = true;
  if (fr.fantasyDraftOn === undefined) fr.fantasyDraftOn = false;
  fr.gridironCoins = Math.max(0, Math.round(fr.gridironCoins ?? 0));
  fr.budget = Math.max(0, roundOwnerCurrency(fr.budget ?? 200));
  fr.stadiumRating = Math.min(100, Math.max(1, fr.stadiumRating ?? 50));
  fr.ticketPrice = clampOwnerPrice(fr.ticketPrice ?? 75, 'ticketPrice');
  fr.parkingPrice = clampOwnerPrice(fr.parkingPrice ?? 25, 'parkingPrice');
  fr.sodaPrice = clampOwnerPrice(fr.sodaPrice ?? 5, 'sodaPrice');
  const currentPlan = fr.ownerPricing?.version === 1
    ? normalizeOwnerPricingPlan(fr.ownerPricing)
    : defaultOwnerPricingPlan(fr.ticketPrice, fr.parkingPrice, fr.sodaPrice);
  fr.ownerPricing = currentPlan;
  fr.ownerNextPricing = fr.ownerNextPricing?.version === 1
    ? normalizeOwnerPricingPlan(fr.ownerNextPricing)
    : cloneOwnerPricingPlan(currentPlan);
  // Keep old callers/save exports meaningful after a granular plan is loaded.
  // Do this directly rather than through setOwnerPricingPlan: a saved Week 3+
  // franchise is intentionally locked, but normalization must still repair
  // legacy summary fields without attempting a user edit.
  fr.ticketPrice = clampOwnerPrice(currentPlan.middleBowl, 'ticketPrice');
  fr.parkingPrice = clampOwnerPrice(currentPlan.parking, 'parkingPrice');
  fr.sodaPrice = clampOwnerPrice(currentPlan.concessions, 'sodaPrice');
  fr.promoType = fr.promoType ?? 'none';
  fr.ownerPromotions = fr.ownerPromotions ?? {};
  fr.gateLevel = Math.min(5, Math.max(1, Math.round(fr.gateLevel ?? 1)));
  fr.renovationPending = fr.renovationPending === true;
  fr.tvDealSigned = fr.tvDealSigned === true;
  if (fr.tvDealSigned && !fr.tvDeal) {
    fr.tvDeal = { network: 'GRIDIRON NATIONAL', years: 3, annualValue: 30, signedSeason: fr.season };
  }
  fr.ownerTvRevenueSeason = Math.max(0, roundOwnerCurrency(
    fr.ownerTvRevenueSeason ?? (fr.tvDealSigned ? (fr.tvDeal?.annualValue ?? 30) : 0),
  ));
  fr.ownerExpensesSeason = Math.max(0, roundOwnerCurrency(fr.ownerExpensesSeason ?? 0));
  fr.ownerOperatingExpenseEntries = (Array.isArray(fr.ownerOperatingExpenseEntries)
    ? fr.ownerOperatingExpenseEntries
    : [])
    .map(raw => {
      const entry = raw as Partial<OwnerOperatingExpenseEntry>;
      const amount = roundOwnerCurrency(Math.max(0, Number(entry.amount) || 0));
      const label = typeof entry.label === 'string' ? entry.label.trim().slice(0, 80) : '';
      if (!label || amount <= 0) return null;
      return {
        category: entry.category === 'promotion' ? 'promotion' as const : 'gameDay' as const,
        label,
        amount,
      };
    })
    .filter((entry): entry is OwnerOperatingExpenseEntry => entry !== null);
  fr.ownerCapitalSpendingSeason = Math.max(0, roundOwnerCurrency(fr.ownerCapitalSpendingSeason ?? 0));
  fr.ownerStaffSpendingSeason = Math.max(0, roundOwnerCurrency(fr.ownerStaffSpendingSeason ?? 0));
  type NormalizedStatementCandidate = {
    statement: OwnerIncomeStatementArchive;
    completeness: number;
  };
  const normalizeStatement = (raw: unknown): NormalizedStatementCandidate | null => {
    if (!raw || typeof raw !== 'object') return null;
    const statement = raw as Partial<OwnerIncomeStatementArchive>;
    if (!Number.isFinite(Number(statement.season))) return null;
    const gateRevenue = roundOwnerCurrency(Math.max(0, Number(statement.gateRevenue) || 0));
    const tvRevenue = roundOwnerCurrency(Math.max(0, Number(statement.tvRevenue) || 0));
    const declaredOperatingExpenses = roundOwnerCurrency(Math.max(0, Number(statement.operatingExpenses) || 0));
    const normalizedEntries = (Array.isArray(statement.operatingExpenseEntries)
      ? statement.operatingExpenseEntries
      : [])
      .map(raw => {
        const entry = raw as Partial<OwnerOperatingExpenseEntry>;
        const amount = roundOwnerCurrency(Math.max(0, Number(entry.amount) || 0));
        const label = typeof entry.label === 'string' ? entry.label.trim().slice(0, 80) : '';
        if (!label || amount <= 0) return null;
        return {
          category: entry.category === 'promotion' ? 'promotion' as const : 'gameDay' as const,
          label,
          amount,
        };
      })
      .filter((entry): entry is OwnerOperatingExpenseEntry => entry !== null);
    const itemizedTotal = normalizedEntries.reduce(
      (sum, entry) => addOwnerCurrency(sum, entry.amount),
      0,
    );
    // Some early archives persisted the itemized charges without updating the
    // aggregate. Never let that leave the statement showing less operating
    // expense than its own visible entries.
    const operatingExpenses = Math.max(declaredOperatingExpenses, itemizedTotal);
    const legacyRemainder = roundOwnerCurrency(Math.max(0, operatingExpenses - itemizedTotal));
    const operatingExpenseEntries = legacyRemainder > 0
      ? [...normalizedEntries, {
          category: 'gameDay' as const,
          label: 'OTHER GAME-DAY OPERATIONS',
          amount: legacyRemainder,
        }]
      : normalizedEntries;
    const capitalSpending = roundOwnerCurrency(Math.max(0, Number(statement.capitalSpending) || 0));
    const staffSpending = roundOwnerCurrency(Math.max(0, Number(statement.staffSpending) || 0));
    const totalIncome = addOwnerCurrency(gateRevenue, tvRevenue);
    const totalSpending = addOwnerCurrency(
      addOwnerCurrency(operatingExpenses, capitalSpending),
      staffSpending,
    );
    const hasValidAmount = (value: unknown): boolean => {
      if (typeof value !== 'number' && typeof value !== 'string') return false;
      if (typeof value === 'string' && value.trim() === '') return false;
      const numeric = Number(value);
      return Number.isFinite(numeric) && numeric >= 0;
    };
    return {
      statement: {
        season: Math.round(Number(statement.season)),
        gateRevenue,
        tvRevenue,
        totalIncome,
        operatingExpenses,
        operatingExpenseEntries,
        capitalSpending,
        staffSpending,
        totalSpending,
        netIncome: roundOwnerCurrency(totalIncome - totalSpending),
      },
      completeness: [
        statement.gateRevenue,
        statement.tvRevenue,
        statement.operatingExpenses,
        statement.capitalSpending,
        statement.staffSpending,
      ].filter(hasValidAmount).length + (Array.isArray(statement.operatingExpenseEntries) ? 1 : 0),
    };
  };
  const historyCandidates = (Array.isArray(fr.ownerIncomeStatementHistory)
    ? fr.ownerIncomeStatementHistory
    : [])
    .map(normalizeStatement)
    .filter((candidate): candidate is NormalizedStatementCandidate => candidate !== null);
  const legacyPrior = normalizeStatement(fr.priorOwnerIncomeStatement);
  const statementsBySeason = new Map<number, NormalizedStatementCandidate>();
  for (const candidate of historyCandidates) {
    const season = candidate.statement.season;
    const existing = statementsBySeason.get(season);
    if (!existing || candidate.completeness > existing.completeness) {
      statementsBySeason.set(season, candidate);
    }
  }
  if (legacyPrior) {
    const season = legacyPrior.statement.season;
    const existing = statementsBySeason.get(season);
    // A legacy save may contain both a partial history entry and the fuller
    // compatibility prior field for the same completed season. Prefer the
    // fuller record so loading cannot discard the latest season's categories.
    if (!existing || legacyPrior.completeness > existing.completeness) {
      statementsBySeason.set(season, legacyPrior);
    }
  }
  const history = [...statementsBySeason.values()]
    .map(candidate => candidate.statement);
  history.sort((a, b) => b.season - a.season);
  fr.ownerIncomeStatementHistory = history;
  if (history[0]) {
    fr.priorOwnerIncomeStatement = { ...history[0] };
  } else {
    delete fr.priorOwnerIncomeStatement;
  }
  fr.stadiumCapacity = Math.max(40000, Math.round(fr.stadiumCapacity ?? 60000));
  fr.ownerRevenueSeason = Math.max(0, roundOwnerCurrency(fr.ownerRevenueSeason ?? 0));
}

/** Visual investment levels that have actually been completed for the home venue. */
export interface StadiumPresentationState {
  gateLevel: number;
  completedRenovations: number;
}

/**
 * Resolve the persisted owner investments that should be visible on game day.
 *
 * Renovations are intentionally inferred from capacity rather than the pending
 * flag: scheduling a renovation spends budget now, but the building should not
 * change until advanceToNewSeason() has completed it and increased capacity.
 */
export function stadiumPresentationFor(
  fr: Pick<FranchiseState, 'gateLevel' | 'stadiumCapacity' | 'renovationPending'>,
): StadiumPresentationState {
  const gateLevel = Math.min(5, Math.max(1, Math.round(fr.gateLevel ?? 1)));
  const completedRenovations = Math.min(
    3,
    Math.max(0, Math.floor(((fr.stadiumCapacity ?? 60000) - 60000) / 10000)),
  );
  return { gateLevel, completedRenovations };
}

function clampOwnerPrice(value: number, field: OwnerPriceField): number {
  const limits = OWNER_PRICE_LIMITS[field];
  const safeValue = Number.isFinite(value) ? value : limits.min;
  return Math.min(limits.max, Math.max(limits.min, Math.round(safeValue)));
}

export function adjustOwnerPrice(fr: FranchiseState, field: OwnerPriceField, direction: -1 | 1): number {
  normalizeOwnerEconomy(fr);
  if (!canEditCurrentOwnerPricing(fr)) return fr[field] as number;
  const limits = OWNER_PRICE_LIMITS[field];
  const next = clampOwnerPrice((fr[field] as number) + limits.step * direction, field);
  fr[field] = next;
  if (field === 'ticketPrice') {
    fr.ownerPricing = {
      ...fr.ownerPricing!,
      middleBowl: clampPricingValue(next, 'middleBowl'),
    };
  } else if (field === 'parkingPrice') {
    fr.ownerPricing = { ...fr.ownerPricing!, parking: clampPricingValue(next, 'parking') };
  } else {
    fr.ownerPricing = { ...fr.ownerPricing!, concessions: clampPricingValue(next, 'concessions') };
  }
  return next;
}

export interface OwnerRevenueProjection {
  attendance: number;
  capacity: number;
  opponentLabel: string;
  opponentStrength: number;
  opponentPriceFactor: number;
  engagementImpact: number;
  categoryRevenue: Pick<Record<OwnerPricingField, number>, 'lowerBowl' | 'middleBowl' | 'upperBowl' | 'clubSeats' | 'suites'>;
  ticketRevenue: number;
  parkingRevenue: number;
  concessionRevenue: number;
  gateBonus: number;
  totalRevenue: number;
  /** Ticket sales and units sold are the values used by owner rankings. */
  salesRevenue: number;
  unitsSold: number;
  profit: number;
}

export interface OwnerGameMetrics {
  attendance: number;
  capacity: number;
  salesRevenue: number;
  unitsSold: number;
  profit: number;
  totalRevenue: number;
}

export interface OwnerGameForecast {
  attendance: number;
  totalRevenue: number;
}

export interface OwnerHomeIncomeSeasonSummary {
  season: number;
  completedDates: number;
  forecastAttendance: number;
  actualAttendance: number;
  attendanceVariance: number;
  forecastRevenue: number;
  actualRevenue: number;
  incomeVariance: number;
}

export interface OwnerLeagueRanking extends OwnerGameMetrics {
  teamIdx: number;
  teamAbbr: string;
  games: number;
  profitRank: number;
  salesRevenueRank: number;
  unitsSoldRank: number;
  attendanceRank: number;
}

export type OwnerRankingMetric = 'profit' | 'salesRevenue' | 'unitsSold' | 'attendance';

export const OWNER_RANKING_METRICS: readonly OwnerRankingMetric[] = [
  'profit',
  'salesRevenue',
  'unitsSold',
  'attendance',
];

export interface OwnerPromotionForecast {
  promotion: OwnerPromotion;
  cost: number;
  attendance: number;
  attendanceLift: number;
  engagementLift: number;
}

export interface OwnerPricingForecastComparison {
  active: OwnerRevenueProjection;
  proposed: OwnerRevenueProjection;
  attendanceDelta: number;
  totalRevenueDelta: number;
}

export interface OwnerPricingSeasonForecastTotals {
  games: number;
  attendance: number;
  totalRevenue: number;
  averageAttendance: number;
  averageRevenue: number;
}

export interface OwnerPricingSeasonForecastGame {
  week: number;
  opponentLabel: string;
  opponentStrength: number;
  active: OwnerRevenueProjection;
  proposed: OwnerRevenueProjection;
}

export interface OwnerPricingSeasonForecastComparison {
  active: OwnerPricingSeasonForecastTotals;
  proposed: OwnerPricingSeasonForecastTotals;
  games: OwnerPricingSeasonForecastGame[];
  attendanceDelta: number;
  totalRevenueDelta: number;
}

/**
 * Compare a read-only pricing proposal with the active game-day plan.
 *
 * This is intentionally a forecast helper rather than a setter. Owner Office
 * uses it while editing next-season prices so the comparison cannot update
 * the active plan, legacy price summaries, or credited revenue.
 */
export function ownerPricingForecastComparison(
  fr: FranchiseState,
  proposedPlan: OwnerPricingPlan,
): OwnerPricingForecastComparison {
  const active = ownerHomeGameProjection(fr, ownerPricingPlanFor(fr));
  const proposed = ownerHomeGameProjection(fr, proposedPlan);
  return {
    active,
    proposed,
    attendanceDelta: proposed.attendance - active.attendance,
    totalRevenueDelta: proposed.totalRevenue - active.totalRevenue,
  };
}

/**
 * Compare a next-season pricing proposal across every scheduled regular-season
 * home date. The next schedule is generated from the same deterministic
 * scheduler used at the season handoff, so the editor can show a complete
 * season before the handoff creates that schedule on the saved franchise.
 *
 * This function is deliberately read-only. Economy normalization and
 * projection work on a shallow franchise copy with cloned pricing objects;
 * no current-season revenue, pricing summary, or game-day state is changed.
 */
export function ownerPricingSeasonForecastComparison(
  fr: FranchiseState,
  proposedPlan: OwnerPricingPlan,
): OwnerPricingSeasonForecastComparison {
  const forecastBase: FranchiseState = {
    ...fr,
    ownerPricing: fr.ownerPricing ? cloneOwnerPricingPlan(fr.ownerPricing) : undefined,
    ownerNextPricing: fr.ownerNextPricing ? cloneOwnerPricingPlan(fr.ownerNextPricing) : undefined,
    ownerPromotions: { ...(fr.ownerPromotions ?? {}) },
  };
  normalizeOwnerEconomy(forecastBase);
  const activePlan = ownerPricingPlanFor(forecastBase);
  const draftPlan = cloneOwnerPricingPlan(proposedPlan);
  // Forecasts are reopened repeatedly while an owner edits pricing. Use the
  // saved schedule seed so a read-only preview cannot draw a new opponent list
  // or a different bye assignment on each render.
  const nextSchedule = generateSchedule18(
    fr.userTeamIdx,
    fr.season + 1,
    fr.eraId,
    nextSeasonScheduleSeedFor(fr),
  ).schedule
    .filter(matchup => matchup.homeIdx === fr.userTeamIdx);
  const projectPlan = (plan: OwnerPricingPlan, matchup: Matchup): OwnerRevenueProjection => {
    const simulated: FranchiseState = {
      ...forecastBase,
      season: fr.season + 1,
      week: matchup.week,
      preseasonWeek: 0,
      schedule: nextSchedule,
      playoffs: [],
      ownerPricing: cloneOwnerPricingPlan(plan),
      ownerNextPricing: cloneOwnerPricingPlan(plan),
      ownerPromotions: {},
    };
    return ownerHomeGameProjection(simulated, plan, 'none');
  };
  const games = nextSchedule.map(matchup => ({
    week: matchup.week,
    opponentLabel: TEAMS[matchup.awayIdx]?.abbr ?? 'AWAY OPPONENT',
    opponentStrength: teamRating(matchup.awayIdx, fr),
    active: projectPlan(activePlan, matchup),
    proposed: projectPlan(draftPlan, matchup),
  }));
  const totalsFor = (key: 'active' | 'proposed'): OwnerPricingSeasonForecastTotals => {
    const attendance = games.reduce((sum, game) => sum + game[key].attendance, 0);
    const totalRevenue = games.reduce((sum, game) => sum + game[key].totalRevenue, 0);
    const count = games.length;
    return {
      games: count,
      attendance,
      totalRevenue,
      averageAttendance: count ? Math.round(attendance / count) : 0,
      averageRevenue: count ? totalRevenue / count : 0,
    };
  };
  const active = totalsFor('active');
  const proposed = totalsFor('proposed');
  return {
    active,
    proposed,
    games,
    attendanceDelta: proposed.attendance - active.attendance,
    totalRevenueDelta: proposed.totalRevenue - active.totalRevenue,
  };
}

function ownerCurrentMatchup(fr: FranchiseState): Matchup | null {
  const pool = fr.preseasonWeek && fr.preseasonWeek <= franchiseSeasonRules(fr.season, fr.eraId).preseasonGames
    ? fr.preseasonSchedule
    : fr.week >= franchiseSeasonRules(fr.season, fr.eraId).playoffStartWeek ? fr.playoffs : fr.schedule;
  return (pool ?? []).find(matchup =>
    matchup.homeIdx === fr.userTeamIdx && matchup.week === (fr.preseasonWeek || fr.week) && !matchup.played,
  ) ?? null;
}

function clampDemand(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Calculate a transparent per-home-game projection in millions of dollars. */
export function ownerHomeGameProjection(
  fr: FranchiseState,
  proposedPlan?: OwnerPricingPlan,
  promotionOverride?: OwnerPromotion,
): OwnerRevenueProjection {
  normalizeOwnerEconomy(fr);
  const plan = proposedPlan ? cloneOwnerPricingPlan(proposedPlan) : fr.ownerPricing!;
  const capacity = fr.stadiumCapacity!;
  const matchup = ownerCurrentMatchup(fr);
  const homeStrength = teamRating(fr.userTeamIdx, fr);
  const opponentStrength = matchup ? teamRating(matchup.awayIdx, fr) : 75;
  const standing = computeStandings(fr).find(item => item.teamIdx === fr.userTeamIdx);
  const playedGames = standing ? standing.wins + standing.losses + standing.ties : 0;
  const recordFactor = playedGames ? clampDemand(0.94 + winPct(standing!) * 0.16, 0.94, 1.10) : 1;
  const teamFactor = clampDemand(0.94 + (homeStrength - 75) * 0.003, 0.86, 1.10);
  const opponentFactor = clampDemand(0.97 + (opponentStrength - 70) * 0.002, 0.92, 1.08);
  const eraFactor = fr.eraId === '70s' ? 0.96 : fr.eraId === '80s' ? 0.98 : fr.eraId === '90s' ? 0.99 : 1;
  const promotion = promotionOverride
    ?? fr.ownerPromotions?.[ownerCurrentGameKey(fr) ?? '']
    ?? fr.promoType
    ?? 'none';
  const promotionFactor = ownerPromotionAttendanceMultiplier(promotion);
  const weightedTicketPrice = Object.entries(OWNER_SEAT_MIX).reduce(
    (sum, [field, share]) => sum + plan.seatPrices[field as OwnerSeatPriceField] * share, 0,
  );
  const opponentPriceFactor = clampDemand(0.88 + (opponentStrength - 70) * 0.005, 0.82, 1.20);
  const effectiveTicketPrice = weightedTicketPrice * opponentPriceFactor;
  const priceResponse = clampDemand(1.08 - (effectiveTicketPrice / 200 - 1) * 0.32, 0.66, 1.16);
  const engagementFactor = 0.76 + clampDemand(fr.fanEngagement ?? 50, 0, 100) / 100 * 0.28;
  const attendance = Math.round(Math.min(
    capacity,
    capacity * engagementFactor * (0.84 + (fr.stadiumRating! / 100) * 0.12)
      * teamFactor * opponentFactor * recordFactor * promotionFactor * eraFactor * priceResponse,
  ));
  const categoryRevenue = {
    lowerBowl: attendance * (
      OWNER_SEAT_MIX.fieldView * plan.seatPrices.fieldView
      + OWNER_SEAT_MIX.lowerSeats * plan.seatPrices.lowerSeats
      + OWNER_SEAT_MIX.lowerBowl * plan.seatPrices.lowerBowl
    ) * opponentPriceFactor / 1_000_000,
    middleBowl: attendance * (
      OWNER_SEAT_MIX.middleBowl * plan.seatPrices.middleBowl
      + OWNER_SEAT_MIX.secondDeck * plan.seatPrices.secondDeck
    ) * opponentPriceFactor / 1_000_000,
    upperBowl: attendance * OWNER_SEAT_MIX.upperBowl * plan.seatPrices.upperBowl * opponentPriceFactor / 1_000_000,
    clubSeats: attendance * OWNER_SEAT_MIX.clubSeats * plan.seatPrices.clubSeats * opponentPriceFactor / 1_000_000,
    suites: attendance * (
      OWNER_SEAT_MIX.suites * plan.seatPrices.suites
      + OWNER_SEAT_MIX.executiveSuites * plan.seatPrices.executiveSuites
    ) * opponentPriceFactor / 1_000_000,
  };
  const ticketRevenue = Object.values(categoryRevenue).reduce((sum, value) => sum + value, 0);
  const parkingRevenue = attendance * 0.38 * plan.parking / 1_000_000;
  const concessionRevenue = attendance * 0.82 * averageConcessionPrice(plan.concessionPrices) / 1_000_000;
  const gateBonus = attendance * fr.gateLevel! * 0.02 / 1_000_000;
  const engagementImpact = clampDemand(
    (1 - effectiveTicketPrice / 200) * 10
      + ownerPromotionImpact(promotion) * 0.25
      + (fr.stadiumRating! - 50) * 0.04
      + (homeStrength - 75) * 0.025,
    -12,
    12,
  );
  return {
    attendance,
    capacity,
    opponentLabel: matchup ? TEAMS[matchup.awayIdx]?.abbr ?? 'AWAY OPPONENT' : 'NEXT HOME OPPONENT',
    opponentStrength,
    opponentPriceFactor,
    engagementImpact,
    categoryRevenue,
    ticketRevenue,
    parkingRevenue,
    concessionRevenue,
    gateBonus,
    totalRevenue: ticketRevenue + parkingRevenue + concessionRevenue + gateBonus,
    salesRevenue: ticketRevenue,
    unitsSold: attendance,
    profit: ticketRevenue + parkingRevenue + concessionRevenue + gateBonus,
  };
}

/**
 * Project a specific home matchup with the same owner simulation used by the
 * live game's current-home projection. CPU teams use a neutral owner plan and
 * a team-rating-derived venue profile so rankings cover the entire league.
 */
export function ownerGameProjectionForMatchup(
  fr: FranchiseState,
  matchup: Matchup,
  promotionOverride?: OwnerPromotion,
): OwnerRevenueProjection {
  const isUserTeam = matchup.homeIdx === fr.userTeamIdx;
  const homeRating = teamRating(matchup.homeIdx, fr);
  const plan = isUserTeam
    ? ownerPricingPlanFor(fr)
    : defaultOwnerPricingPlan(clampDemand(75 + (homeRating - 75) * 0.18, 60, 95), 25, 5);
  const simulated: FranchiseState = {
    ...fr,
    userTeamIdx: matchup.homeIdx,
    week: matchup.week,
    ownerPricing: plan,
    ownerNextPricing: plan,
    preseasonWeek: fr.preseasonSchedule?.includes(matchup) ? matchup.week : fr.preseasonWeek,
    stadiumCapacity: isUserTeam
      ? fr.stadiumCapacity
      : Math.round(clampDemand(60000 + (homeRating - 75) * 180, 45000, 76000)),
    stadiumRating: isUserTeam
      ? fr.stadiumRating
      : clampDemand(50 + (homeRating - 75) * 0.35, 35, 75),
    fanEngagement: isUserTeam
      ? fr.fanEngagement
      : clampDemand(50 + (homeRating - 75) * 0.45, 35, 75),
    // The projection resolver intentionally looks for an unplayed current
    // matchup. Keep the save immutable while presenting this one matchup as
    // the current game to that resolver.
    schedule: fr.schedule.map(item => item === matchup ? { ...item, played: false } : item),
    preseasonSchedule: fr.preseasonSchedule?.map(item => item === matchup ? { ...item, played: false } : item),
    playoffs: fr.playoffs.map(item => item === matchup ? { ...item, played: false } : item),
  };
  const promotion = promotionOverride
    ?? (isUserTeam
      ? Object.entries(fr.ownerPromotions ?? {}).find(([key]) => key.endsWith(`:${matchup.week}`))?.[1]
        ?? fr.promoType
        ?? 'none'
      : 'none');
  return ownerHomeGameProjection(simulated, plan, promotion);
}

/**
 * Return the forecast saved for a home date before it was played.
 *
 * Older saves did not persist forecasts, so their comparison remains useful
 * by falling back to the same read-only projection used before this field was
 * added. New schedules receive an immutable snapshot through
 * recordOwnerHomeForecasts().
 */
export function ownerForecastForMatchup(
  fr: FranchiseState,
  matchup: Matchup,
): OwnerGameForecast {
  if (
    Number.isFinite(matchup.ownerForecastAttendance) &&
    Number.isFinite(matchup.ownerForecastRevenue)
  ) {
    return {
      attendance: matchup.ownerForecastAttendance!,
      totalRevenue: matchup.ownerForecastRevenue!,
    };
  }
  const projection = ownerGameProjectionForMatchup(fr, matchup, 'none');
  return {
    attendance: projection.attendance,
    totalRevenue: projection.totalRevenue,
  };
}

/** Persist the active pricing forecast on each unplayed home date. */
export function recordOwnerHomeForecasts(fr: FranchiseState): void {
  normalizeOwnerEconomy(fr);
  const matchups = [...(fr.preseasonSchedule ?? []), ...fr.schedule, ...fr.playoffs];
  for (const matchup of matchups) {
    if (matchup.homeIdx !== fr.userTeamIdx || matchup.played) continue;
    if (
      Number.isFinite(matchup.ownerForecastAttendance) &&
      Number.isFinite(matchup.ownerForecastRevenue)
    ) {
      continue;
    }
    const projection = ownerGameProjectionForMatchup(fr, matchup, 'none');
    matchup.ownerForecastAttendance = projection.attendance;
    matchup.ownerForecastRevenue = projection.totalRevenue;
  }
}

/**
 * Preserve completed home dates before a season rollover replaces the active
 * preseason, regular-season, and playoff schedules. The matchup snapshot keeps
 * the forecast and actual metrics together so the Owner Office can show the
 * comparison after reload without touching current-season accounting.
 */
export function archiveOwnerHomeGames(fr: FranchiseState): void {
  const scheduleGroups: Array<{
    slot: OwnerHomeGameArchive['slot'];
    games: Matchup[] | undefined;
  }> = [
    { slot: 'preseason', games: fr.preseasonSchedule },
    { slot: 'regular', games: fr.schedule },
    { slot: 'playoff', games: fr.playoffs },
  ];
  const entries = (fr.ownerHomeGameHistory ?? []).filter(entry =>
    Number.isFinite(entry.season)
    && (entry.slot === 'preseason' || entry.slot === 'regular' || entry.slot === 'playoff')
    && entry.matchup
    && entry.matchup.homeIdx === fr.userTeamIdx
    && entry.matchup.played,
  );
  const byKey = new Map<string, OwnerHomeGameArchive>();
  for (const entry of entries) {
    const key = `${entry.season}:${entry.slot}:${entry.matchup.week}:${entry.matchup.homeIdx}:${entry.matchup.awayIdx}`;
    byKey.set(key, {
      season: Math.round(entry.season),
      slot: entry.slot,
      matchup: { ...entry.matchup },
    });
  }
  for (const { slot, games } of scheduleGroups) {
    for (const matchup of games ?? []) {
      if (matchup.homeIdx !== fr.userTeamIdx || !matchup.played) continue;
      const metrics = ownerGameMetricsForMatchup(fr, matchup);
      const forecast = ownerForecastForMatchup(fr, matchup);
      const snapshot: Matchup = {
        ...matchup,
        ownerAttendance: Number.isFinite(matchup.ownerAttendance)
          ? matchup.ownerAttendance
          : metrics.attendance,
        ownerCapacity: Number.isFinite(matchup.ownerCapacity)
          ? matchup.ownerCapacity
          : metrics.capacity,
        ownerSalesRevenue: Number.isFinite(matchup.ownerSalesRevenue)
          ? matchup.ownerSalesRevenue
          : metrics.salesRevenue,
        ownerUnitsSold: Number.isFinite(matchup.ownerUnitsSold)
          ? matchup.ownerUnitsSold
          : metrics.unitsSold,
        ownerProfit: Number.isFinite(matchup.ownerProfit)
          ? matchup.ownerProfit
          : metrics.profit,
        ownerRevenue: Number.isFinite(matchup.ownerRevenue)
          ? matchup.ownerRevenue
          : metrics.totalRevenue,
        ownerForecastAttendance: forecast.attendance,
        ownerForecastRevenue: forecast.totalRevenue,
      };
      const key = `${fr.season}:${slot}:${matchup.week}:${matchup.homeIdx}:${matchup.awayIdx}`;
      byKey.set(key, { season: fr.season, slot, matchup: snapshot });
    }
  }
  fr.ownerHomeGameHistory = [...byKey.values()]
    .sort((a, b) =>
      b.season - a.season
      || b.matchup.week - a.matchup.week
      || a.slot.localeCompare(b.slot),
    )
    .slice(0, 160);
}

export function ownerGameMetricsForMatchup(
  fr: FranchiseState,
  matchup: Matchup,
  promotionOverride?: OwnerPromotion,
): OwnerGameMetrics {
  if (
    Number.isFinite(matchup.ownerAttendance) &&
    Number.isFinite(matchup.ownerCapacity) &&
    Number.isFinite(matchup.ownerSalesRevenue) &&
    Number.isFinite(matchup.ownerUnitsSold) &&
    Number.isFinite(matchup.ownerProfit) &&
    Number.isFinite(matchup.ownerRevenue)
  ) {
    return {
      attendance: matchup.ownerAttendance!,
      capacity: matchup.ownerCapacity!,
      salesRevenue: matchup.ownerSalesRevenue!,
      unitsSold: matchup.ownerUnitsSold!,
      profit: matchup.ownerProfit!,
      totalRevenue: matchup.ownerRevenue!,
    };
  }
  const projection = ownerGameProjectionForMatchup(fr, matchup, promotionOverride);
  return {
    attendance: projection.attendance,
    capacity: projection.capacity,
    salesRevenue: projection.salesRevenue,
    unitsSold: projection.unitsSold,
    profit: projection.profit,
    totalRevenue: projection.totalRevenue,
  };
}

/**
 * Return the read-only forecast-versus-actual home-income rollup for one
 * season. Completed dates are sourced from the active schedule for the current
 * season and from ownerHomeGameHistory for prior seasons. The per-game
 * forecast and actual fields remain authoritative; this helper only totals
 * them and never changes accounting state.
 */
export function ownerHomeIncomeSeasonSummary(
  fr: FranchiseState,
  season = fr.season,
): OwnerHomeIncomeSeasonSummary {
  const targetSeason = Math.round(season);
  const seen = new Set<string>();
  const totals = {
    completedDates: 0,
    forecastAttendance: 0,
    actualAttendance: 0,
    forecastRevenue: 0,
    actualRevenue: 0,
  };
  const add = (
    matchup: Matchup,
    matchupSeason: number,
    slot: OwnerHomeGameArchive['slot'],
  ): void => {
    if (
      matchupSeason !== targetSeason
      || matchup.homeIdx !== fr.userTeamIdx
      || !matchup.played
    ) return;
    const key = `${matchupSeason}:${slot}:${matchup.week}:${matchup.homeIdx}:${matchup.awayIdx}`;
    if (seen.has(key)) return;
    seen.add(key);
    const forecast = ownerForecastForMatchup(fr, matchup);
    const actual = ownerGameMetricsForMatchup(fr, matchup);
    totals.completedDates += 1;
    totals.forecastAttendance += forecast.attendance;
    totals.actualAttendance += actual.attendance;
    totals.forecastRevenue += forecast.totalRevenue;
    totals.actualRevenue += actual.totalRevenue;
  };

  if (targetSeason === fr.season) {
    for (const [slot, games] of [
      ['preseason', fr.preseasonSchedule],
      ['regular', fr.schedule],
      ['playoff', fr.playoffs],
    ] as const) {
      for (const matchup of games ?? []) add(matchup, fr.season, slot);
    }
  }
  for (const entry of fr.ownerHomeGameHistory ?? []) {
    add(entry.matchup, entry.season, entry.slot);
  }

  const round = (value: number): number => Math.round(value * 100) / 100;
  const forecastRevenue = round(totals.forecastRevenue);
  const actualRevenue = round(totals.actualRevenue);
  return {
    season: targetSeason,
    completedDates: totals.completedDates,
    forecastAttendance: totals.forecastAttendance,
    actualAttendance: totals.actualAttendance,
    attendanceVariance: totals.actualAttendance - totals.forecastAttendance,
    forecastRevenue,
    actualRevenue,
    incomeVariance: round(actualRevenue - forecastRevenue),
  };
}

/** Persist one completed game's owner metrics on its matchup. */
export function recordOwnerGameMetrics(
  fr: FranchiseState,
  matchup: Matchup,
  promotionOverride?: OwnerPromotion,
): OwnerGameMetrics {
  const metrics = ownerGameMetricsForMatchup(fr, matchup, promotionOverride);
  matchup.ownerAttendance = metrics.attendance;
  matchup.ownerCapacity = metrics.capacity;
  matchup.ownerSalesRevenue = metrics.salesRevenue;
  matchup.ownerUnitsSold = metrics.unitsSold;
  matchup.ownerProfit = metrics.profit;
  matchup.ownerRevenue = metrics.totalRevenue;
  return metrics;
}

/** Return all teams ranked from the current season's home-game metrics. */
export function ownerLeagueRankings(fr: FranchiseState): OwnerLeagueRanking[] {
  normalizeOwnerEconomy(fr);
  const totals = Array.from({ length: 32 }, (_, teamIdx) => ({
    teamIdx,
    teamAbbr: TEAMS[teamIdx]?.abbr ?? `T${teamIdx + 1}`,
    games: 0,
    attendance: 0,
    capacity: 0,
    salesRevenue: 0,
    unitsSold: 0,
    profit: 0,
    totalRevenue: 0,
  }));
  const matchups = [...(fr.preseasonSchedule ?? []), ...fr.schedule, ...fr.playoffs];
  for (const matchup of matchups) {
    if (matchup.homeIdx < 0 || matchup.homeIdx >= totals.length) continue;
    const metrics = ownerGameMetricsForMatchup(fr, matchup);
    const total = totals[matchup.homeIdx]!;
    total.games += 1;
    total.attendance += metrics.attendance;
    total.capacity += metrics.capacity;
    total.salesRevenue += metrics.salesRevenue;
    total.unitsSold += metrics.unitsSold;
    total.profit += metrics.profit;
    total.totalRevenue += metrics.totalRevenue;
  }
  const rankBy = (field: keyof OwnerGameMetrics): Map<number, number> => {
    const ordered = totals.slice().sort((a, b) =>
      (b[field] as number) - (a[field] as number) || a.teamIdx - b.teamIdx,
    );
    return new Map(ordered.map((row, index) => [row.teamIdx, index + 1]));
  };
  const profitRanks = rankBy('profit');
  const salesRanks = rankBy('salesRevenue');
  const unitsRanks = rankBy('unitsSold');
  const attendanceRanks = rankBy('attendance');
  return totals.map(row => ({
    ...row,
    profitRank: profitRanks.get(row.teamIdx)!,
    salesRevenueRank: salesRanks.get(row.teamIdx)!,
    unitsSoldRank: unitsRanks.get(row.teamIdx)!,
    attendanceRank: attendanceRanks.get(row.teamIdx)!,
  }));
}

/** Return the league table ordered by the selected Owner Office metric. */
export function ownerLeagueRankingsForMetric(
  fr: FranchiseState,
  metric: OwnerRankingMetric = 'profit',
): OwnerLeagueRanking[] {
  return ownerLeagueRankings(fr).slice().sort((a, b) =>
    b[metric] - a[metric] || a.teamIdx - b.teamIdx,
  );
}

/**
 * Compare one giveaway with the same game without a promotion. This is a
 * read-only forecast for the Owner Office; it never spends coins or changes
 * the saved booking and its attendance remains capacity-capped by the shared
 * projection path.
 */
export function ownerPromotionForecast(
  fr: FranchiseState,
  promo: OwnerPromotion,
): OwnerPromotionForecast {
  const baseline = ownerHomeGameProjection(fr, undefined, 'none');
  const proposed = ownerHomeGameProjection(fr, undefined, promo);
  return {
    promotion: promo,
    cost: ownerPromotionCost(promo),
    attendance: proposed.attendance,
    attendanceLift: proposed.attendance - baseline.attendance,
    engagementLift: Math.round((proposed.engagementImpact - baseline.engagementImpact) * 10) / 10,
  };
}

/** Credit the user's operating budget after an actual home game. */
export function creditOwnerHomeGameRevenue(
  fr: FranchiseState,
  homeTeamIdx: number,
  completedMatchup?: Matchup,
): number {
  // A live host may retry its final-whistle callback after the first callback
  // has already been saved. Keep the accounting guard on the matchup itself so
  // it survives the save/reload boundary and protects this helper even when a
  // caller bypasses the higher-level `played` check.
  if (completedMatchup?.ownerRevenueCredited) return 0;
  normalizeOwnerEconomy(fr);
  if ((!fr.ownerMode && fr.role !== 'owner') || homeTeamIdx !== fr.userTeamIdx) return 0;
  const scheduledPromo = fr.ownerPromotions?.[ownerCurrentGameKey(fr) ?? ''];
  if (scheduledPromo && scheduledPromo !== 'none' && fr.promoType !== scheduledPromo) {
    fr.promoType = scheduledPromo;
    fr.fanEngagement = Math.min(100, (fr.fanEngagement ?? 50) + ownerPromotionImpact(scheduledPromo));
  }
  const matchup = completedMatchup ?? ownerCurrentMatchup(fr);
  if (matchup) recordOwnerGameMetrics(fr, matchup, scheduledPromo);
  const projection = matchup
    ? ownerGameProjectionForMatchup(fr, matchup)
    : ownerHomeGameProjection(fr);
  const credited = roundOwnerCurrency(projection.totalRevenue);
  fr.budget = addOwnerCurrency(fr.budget, credited);
  fr.ownerRevenueSeason = addOwnerCurrency(fr.ownerRevenueSeason, credited);
  if (completedMatchup) completedMatchup.ownerRevenueCredited = true;
  fr.promoType = 'none';
  pushFeed(fr, `💵 Home gate: ${projection.attendance.toLocaleString()} fans generated $${credited.toFixed(2)}M.`);
  return credited;
}

export interface OwnerIncomeStatement {
  gateRevenue: number;
  tvRevenue: number;
  totalIncome: number;
  operatingExpenses: number;
  operatingExpenseEntries: OwnerOperatingExpenseEntry[];
  capitalSpending: number;
  staffSpending: number;
  totalSpending: number;
  netIncome: number;
}

export interface OwnerOperatingExpenseEntry {
  category: 'promotion' | 'gameDay';
  label: string;
  amount: number;
}

export interface OwnerIncomeStatementArchive extends OwnerIncomeStatement {
  season: number;
}

/** Return completed owner statements newest first without exposing save state. */
export function ownerIncomeStatementHistory(fr: FranchiseState): OwnerIncomeStatementArchive[] {
  normalizeOwnerEconomy(fr);
  return (fr.ownerIncomeStatementHistory ?? []).map(statement => ({
    ...statement,
    operatingExpenseEntries: statement.operatingExpenseEntries.map(entry => ({ ...entry })),
  }));
}

/**
 * Return a stable, spreadsheet-friendly export of completed owner statements.
 *
 * The export is deliberately archive-only: current-season totals are mutable
 * and must never become a historical row just because an owner downloads a
 * report. Rows are chronological even though the in-game archive is newest
 * first, which makes season-to-season comparison easier outside the game.
 */
export function ownerIncomeStatementCsv(fr: FranchiseState): string {
  const history = ownerIncomeStatementHistory(fr)
    .slice()
    .sort((a, b) => a.season - b.season);
  const rows = [
    ['Season', 'Income ($M)', 'Spending ($M)', 'Net ($M)'],
    ...history.map(statement => [
      String(statement.season),
      statement.totalIncome.toFixed(2),
      statement.totalSpending.toFixed(2),
      statement.netIncome.toFixed(2),
    ]),
  ];
  return `${rows.map(row => row.join(',')).join('\r\n')}\r\n`;
}

export interface OwnerIncomeStatementTrendPoint {
  season: number;
  gateRevenue: number;
  operatingExpenses: number;
  netIncome: number;
  gateDelta: number | null;
  operatingExpensesDelta: number | null;
  netIncomeDelta: number | null;
}
export function ownerIncomeStatement(fr: FranchiseState): OwnerIncomeStatement {
  normalizeOwnerEconomy(fr);
  const gateRevenue = roundOwnerCurrency(fr.ownerRevenueSeason);
  const tvRevenue = roundOwnerCurrency(fr.ownerTvRevenueSeason);
  const operatingExpenses = roundOwnerCurrency(fr.ownerExpensesSeason);
  const recordedEntries = (fr.ownerOperatingExpenseEntries ?? []).map(entry => ({ ...entry }));
  const recordedTotal = recordedEntries.reduce(
    (sum, entry) => addOwnerCurrency(sum, entry.amount),
    0,
  );
  const unitemizedAmount = roundOwnerCurrency(Math.max(0, operatingExpenses - recordedTotal));
  const operatingExpenseEntries = unitemizedAmount > 0
    ? [
        ...recordedEntries,
        { category: 'gameDay' as const, label: 'OTHER GAME-DAY OPERATIONS', amount: unitemizedAmount },
      ]
    : recordedEntries;
  const capitalSpending = roundOwnerCurrency(fr.ownerCapitalSpendingSeason);
  const staffSpending = roundOwnerCurrency(fr.ownerStaffSpendingSeason);
  const totalIncome = addOwnerCurrency(gateRevenue, tvRevenue);
  const totalSpending = addOwnerCurrency(
    addOwnerCurrency(operatingExpenses, capitalSpending),
    staffSpending,
  );
  return {
    gateRevenue,
    tvRevenue,
    totalIncome,
    operatingExpenses,
    operatingExpenseEntries,
    capitalSpending,
    staffSpending,
    totalSpending,
    netIncome: roundOwnerCurrency(totalIncome - totalSpending),
  };
}

/** Return the last completed season's statement without exposing mutable save state. */
export function ownerPriorIncomeStatement(fr: FranchiseState): OwnerIncomeStatementArchive | null {
  const history = ownerIncomeStatementHistory(fr);
  return history[0]
    ? { ...history[0] }
    : null;
}

/** Spend Gridiron Coins on a game-day promotion and immediately lift engagement. */
export function activateOwnerPromotion(fr: FranchiseState, promo: OwnerPromotion): boolean {
  normalizeOwnerEconomy(fr);
  if (promo === 'none' || fr.promoType === promo) return false;
  const cost = ownerPromotionCost(promo);
  if ((fr.gridironCoins ?? 0) < cost) return false;
  if (!spendFranchiseGridironCoins(fr, cost)) return false;
  fr.promoType = promo;
  fr.fanEngagement = Math.min(100, (fr.fanEngagement ?? 50) + ownerPromotionImpact(promo));
  pushFeed(fr, `Promotion booked — fan engagement boosted by ${ownerPromotionImpact(promo)} points.`);
  return true;
}

/** Book a promotion for one home-game schedule slot. */
export function scheduleOwnerPromotion(
  fr: FranchiseState,
  gameKey: string,
  promo: OwnerPromotion,
): boolean {
  normalizeOwnerEconomy(fr);
  if (promo === 'none') {
    if (!fr.ownerPromotions![gameKey]) return false;
    delete fr.ownerPromotions![gameKey];
    if (ownerCurrentGameKey(fr) === gameKey) fr.promoType = 'none';
    return true;
  }
  if (fr.ownerPromotions![gameKey] === promo) return false;
  const cost = ownerPromotionCost(promo);
  if ((fr.gridironCoins ?? 0) < cost) return false;
  const operatingExpense = ownerPromotionOperatingExpense(promo);
  if ((fr.budget ?? 0) < operatingExpense) return false;
  if (!spendFranchiseGridironCoins(fr, cost)) return false;
  fr.budget = addOwnerCurrency(fr.budget, -operatingExpense);
  fr.ownerExpensesSeason = addOwnerCurrency(fr.ownerExpensesSeason, operatingExpense);
  const [gamePhase, gameWeek = ''] = gameKey.split(':');
  const gameLabel = gamePhase === 'preseason'
    ? 'PRE'
    : gamePhase === 'playoff'
      ? 'POST'
      : 'REG';
  fr.ownerOperatingExpenseEntries!.push({
    category: 'promotion',
    label: `${gameLabel} ${gameWeek} · ${ownerPromotionLabel(promo)} PROMOTION`,
    amount: operatingExpense,
  });
  fr.ownerPromotions![gameKey] = promo;
  if (ownerCurrentGameKey(fr) === gameKey) {
    fr.promoType = promo;
    fr.fanEngagement = Math.min(100, (fr.fanEngagement ?? 50) + ownerPromotionImpact(promo));
  }
  pushFeed(fr, `Promotion booked for ${gameKey} — ${ownerPromotionImpact(promo)} point crowd lift.`);
  return true;
}

function ownerCurrentGameKey(fr: FranchiseState): string | null {
  const rules = franchiseSeasonRules(fr.season, fr.eraId);
  if (fr.preseasonWeek && fr.preseasonWeek <= rules.preseasonGames) {
    return `preseason:${fr.preseasonWeek}`;
  }
  return fr.week >= rules.playoffStartWeek
    ? `playoff:${fr.week}`
    : `regular:${fr.week}`;
}

/** Upgrade entry gates with coins; each level improves access and the revenue bonus. */
export function upgradeOwnerGate(fr: FranchiseState): boolean {
  normalizeOwnerEconomy(fr);
  if (fr.gateLevel! >= 5) return false;
  const cost = fr.gateLevel! * 25;
  if ((fr.gridironCoins ?? 0) < cost) return false;
  if (!spendFranchiseGridironCoins(fr, cost)) return false;
  fr.gateLevel! += 1;
  fr.stadiumRating = Math.min(100, fr.stadiumRating! + 3);
  fr.fanEngagement = Math.min(100, (fr.fanEngagement ?? 50) + 2);
  return true;
}

/** Reserve a bowl expansion for the next offseason (legacy $40M renovation). */
export function scheduleOwnerRenovation(fr: FranchiseState): boolean {
  normalizeOwnerEconomy(fr);
  if (fr.renovationPending) return false;
  if (scheduleStadiumUpgrade(fr, 'bowl')) return true;
  if ((fr.budget ?? 0) < 40) return false;
  fr.budget = addOwnerCurrency(fr.budget, -40);
  fr.ownerCapitalSpendingSeason = addOwnerCurrency(fr.ownerCapitalSpendingSeason, 40);
  fr.renovationPending = true;
  pushFeed(fr, '🏗️ $40M stadium renovation scheduled for the offseason.');
  return true;
}

/** Every position that can occupy a regular simulated starting slot. */
const SIM_STARTER_POSITIONS: readonly Position[] = [
  'QB', 'RB', 'FB', 'WR', 'TE',
  'LT', 'LG', 'C', 'RG', 'RT',
  'LE', 'DT', 'RE', 'EDGE', 'MLB', 'OLB', 'LB',
  'CB', 'FS', 'SS', 'K', 'P',
];

function unavailablePlayerKeys(fr: FranchiseState): string[] {
  return [
    ...(fr.injuries ?? []).map(i => i.playerKey),
    ...(fr.irSlots ?? []).map(i => i.playerKey),
  ];
}

/** Add 10 fatigue points to each healthy starter who played for a team. */
export function applyGameFatigue(fr: FranchiseState, abbr: string): void {
  if (!abbr) return;
  if (!fr.fatigue) fr.fatigue = {};

  const unavailable = unavailablePlayerKeys(fr);
  for (const pos of SIM_STARTER_POSITIONS) {
    const starter = getStarter(abbr, pos, unavailable);
    if (!starter) continue;
    const key = playerKey(abbr, starter);
    fr.fatigue[key] = Math.min(100, Math.max(0, (fr.fatigue[key] ?? 0) + 10));
  }
}

/** Recover 20% of accumulated fatigue for every team on its scheduled bye. */
export function recoverByeWeekFatigue(fr: FranchiseState, week: number): void {
  if (!fr.fatigue || !fr.byeWeeks) return;

  for (let teamIdx = 0; teamIdx < TEAMS.length; teamIdx++) {
    if (fr.byeWeeks[teamIdx] !== week) continue;
    const abbr = TEAMS[teamIdx]?.abbr;
    if (!abbr) continue;
    const prefix = `${abbr}|`;

    for (const [key, value] of Object.entries(fr.fatigue)) {
      if (!key.startsWith(prefix)) continue;
      const safeValue = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
      fr.fatigue[key] = Math.round(safeValue * 0.80);
    }
  }
}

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
  const qb  = topAt(abbr, 'QB', fr);
  const rb  = topAt(abbr, 'RB', fr);
  const wrs = topNAt(abbr, 'WR', 3, fr);
  const te  = topAt(abbr, 'TE', fr);

  // ── OL Group — affects QB protection and RB running lanes ────────────────
  // 70 avg OL → ~0.96×, 80 avg → ~1.00×, 90 avg → ~1.04×  (tight range by design)
  const olPlayers = [
    ...topNAt(abbr, 'LT', 1, fr), ...topNAt(abbr, 'LG', 1, fr), ...topNAt(abbr, 'C', 1, fr),
    ...topNAt(abbr, 'RG', 1, fr), ...topNAt(abbr, 'RT', 1, fr),
  ];
  const olAvg      = olPlayers.length ? olPlayers.reduce((s, p) => s + p.ovr, 0) / olPlayers.length : 75;
  const olPassFactor = 0.76 + olAvg * 0.0032;   // 70→0.984  80→1.016  90→1.048
  const olRunFactor  = 0.72 + olAvg * 0.0037;   // 70→0.979  80→1.016  90→1.053

  // ── WR/TE Target Quality — affects QB receiving options ───────────────────
  // 70 avg → ~0.98×, 80 → ~1.00×, 90 → ~1.02×
  const wrTePlayers = [...topNAt(abbr, 'WR', 3, fr), ...topNAt(abbr, 'TE', 1, fr)];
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
  const dbOff = rosterDbFor(fr)[abbr]?.coaching.off ?? 'Balanced';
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
  const defScheme    = rosterDbFor(fr)[abbr]?.coaching.def ?? 'Hybrid';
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
    ...topNAt(abbr, 'EDGE', 2, fr), ...topNAt(abbr, 'RE', 2, fr), ...topNAt(abbr, 'LE', 2, fr), ...topNAt(abbr, 'DT', 2, fr),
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
  const lbs = topNAt(abbr, 'MLB', 1, fr)
    .concat(topNAt(abbr, 'EDGE', 1, fr), topNAt(abbr, 'OLB', 1, fr));
  for (const lb of lbs) {
    const rm  = ratingMult(lb.ovr);
    const tak = (lb as any).tak ?? 72;
    const cov = (lb as any).cov ?? 68;
    const takBoost = 0.85 + Math.max(0, tak - 60) * 0.003;
    const covBoost = 0.85 + Math.max(0, cov - 60) * 0.003;
    const tackles  = ri(5, 13) * (runStopBonus * 0.9 + 0.1) * takBoost;
    const ints     = Math.random() < 0.09 * defMult * rm * coverageBonus * covBoost ? 1 : 0;
    // OLBs in blitz schemes occasionally register sacks.
    const lbSacks  = (lb.pos === 'OLB' || lb.pos === 'EDGE') && blitzFocused && Math.random() < 0.22 * defMult * rm ? 1 : 0;
    addStat(fr, abbr, lb, {
      games: 1,
      tackles: capAdd(getCurrentStat(fr, abbr, lb).tackles, Math.round(tackles), 20, 180),
      ints:    capAdd(getCurrentStat(fr, abbr, lb).ints,    ints,                2,  12),
      sacks:   capAdd(getCurrentStat(fr, abbr, lb).sacks,   lbSacks,             2,  14),
    });
  }

  // ── Secondary (CB) ────────────────────────────────────────────────────────
  const cbs = topNAt(abbr, 'CB', 3, fr);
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
  const safeties = [...topNAt(abbr, 'FS', 1, fr), ...topNAt(abbr, 'SS', 1, fr)];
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
  const kicker = topAt(abbr, 'K', fr);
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
  const punter = topAt(abbr, 'P', fr);
  if (punter) {
    const puntYds = Math.round(42 + (punter.ovr - 75) * 0.6 + rnd(-8, 12));
    addStat(fr, abbr, punter, {
      games: 1,
      // You can extend SeasonStat with puntYds / puntAvg later if needed
    });
  }
}

function clampN(v: number, lo: number, hi: number) { return Math.max(lo, Math.min(hi, v)); }

/** Apply per-player stat credits for a completed (CPU-simulated) game and return
 *  the exact per-player deltas that were applied, keyed by `abbr|num|pos`.
 *
 *  Idempotent if called more than once with the same matchup — only the FIRST
 *  call should fire (callers must guard on `m.played`).
 *
 *  The returned deltas are the single source of truth for that game's stat
 *  line — `generateSimPlayerGameLogs` must build the per-game log directly
 *  from this map (never re-roll independent random numbers), or the game log
 *  will drift from the season/career cumulative totals. */
export function creditGameStats(fr: FranchiseState, m: Matchup): Record<string, Partial<SeasonStat>> {
  if (m.homeScore === null || m.awayScore === null) return {};
  const before: Record<string, SeasonStat> = {};
  for (const k of Object.keys(fr.seasonStats)) before[k] = { ...fr.seasonStats[k]! };

  const homeAbbr = TEAMS[m.homeIdx]!.abbr;
  const awayAbbr = TEAMS[m.awayIdx]!.abbr;
  creditOffense(fr, homeAbbr, m.homeScore, m.awayScore);
  creditOffense(fr, awayAbbr, m.awayScore, m.homeScore);
  creditDefense(fr, homeAbbr, m.awayScore);
  creditDefense(fr, awayAbbr, m.homeScore);
  creditKicking(fr, homeAbbr, m.homeScore, m.awayScore);
  creditKicking(fr, awayAbbr, m.awayScore, m.homeScore);

  const deltas: Record<string, Partial<SeasonStat>> = {};
  for (const k of Object.keys(fr.seasonStats)) {
    const b = before[k] ?? emptyStat();
    const a = fr.seasonStats[k]!;
    const d: Partial<SeasonStat> = {};
    let any = false;
    for (const field of Object.keys(a) as (keyof SeasonStat)[]) {
      const diff = (a[field] ?? 0) - (b[field] ?? 0);
      if (diff !== 0) { (d as any)[field] = diff; any = true; }
    }
    if (any) deltas[k] = d;
  }
  return deltas;
}

/** Directly credit a season-stat delta for a player identified by number+position,
 *  bypassing the random simulation generators. Used to credit REAL, live-gameplay
 *  box-score lines (user-played games) so the season/career totals match the
 *  per-game log exactly — no independent re-roll, no drift. */
export function creditLiveStatLine(fr: FranchiseState, abbr: string, num: number, pos: string, partial: Partial<SeasonStat>) {
  const k = `${abbr}|${num}|${pos}`;
  if (!fr.seasonStats[k]) fr.seasonStats[k] = emptyStat();
  const s = fr.seasonStats[k]!;
  for (const key of Object.keys(partial) as (keyof SeasonStat)[]) {
    s[key] = (s[key] ?? 0) + (partial[key] ?? 0);
  }
}

export interface LiveGameStatContext {
  week: number;
  homeAbbr: string;
  awayAbbr: string;
  homeScore: number;
  awayScore: number;
}

/**
 * Commit the exact per-player scorebook lines from a played game.
 *
 * Both the legacy engine and v2 use this boundary. Keeping it here ensures
 * game logs, season totals, award inputs, and recap text all consume the same
 * stat values instead of maintaining separate mappers.
 */
export function creditLiveGameStats(
  fr: FranchiseState,
  gameStats: Readonly<Record<string, PlayerStatLine>>,
  context: LiveGameStatContext,
): void {
  if (!fr.playerGameLogs) fr.playerGameLogs = {};

  for (const stat of Object.values(gameStats)) {
    if (!stat) continue;

    const isHome = stat.team === 'home';
    const teamAbbr = isHome ? context.homeAbbr : context.awayAbbr;
    const oppAbbr = isHome ? context.awayAbbr : context.homeAbbr;
    const teamScore = isHome ? context.homeScore : context.awayScore;
    const oppScore = isHome ? context.awayScore : context.homeScore;

    // A line can be created by a target/fumble event without conventional
    // yardage, so include every tracked scoring/turnover category here.
    const hasActivity =
      (stat.passYds ?? 0) + (stat.passTD ?? 0) + (stat.passInt ?? 0) +
      (stat.passAtt ?? 0) + (stat.passComp ?? 0) +
      (stat.rushYds ?? 0) + (stat.rushTD ?? 0) + (stat.rushAtt ?? 0) +
      (stat.rec ?? 0) + (stat.recYds ?? 0) + (stat.recTD ?? 0) +
      (stat.tackles ?? 0) + (stat.sacks ?? 0) + (stat.ints ?? 0) +
      (stat.fumbles ?? 0) + (stat.fumblesLost ?? 0) + (stat.fr ?? 0) +
      (stat.defensiveTD ?? 0) + (stat.ff ?? 0) +
      (stat.fgMade ?? 0) + (stat.fgAtt ?? 0) + (stat.xpMade ?? 0) +
      (stat.xpAtt ?? 0) + (stat.punts ?? 0) + (stat.puntYds ?? 0) +
      (stat.kickRet ?? 0) + (stat.kickRetYds ?? 0) +
      (stat.puntRet ?? 0) + (stat.puntRetYds ?? 0) > 0;
    if (!hasActivity) continue;

    const key = `${teamAbbr}|${stat.num}|${stat.role}`;
    const logStat: SeasonStat = {
      ...emptyStat(),
      games: 1,
      passYds: stat.passYds ?? 0,
      passTD: stat.passTD ?? 0,
      passInt: stat.passInt ?? 0,
      passAtt: stat.passAtt ?? 0,
      passCmp: stat.passComp ?? 0,
      rushYds: stat.rushYds ?? 0,
      rushTD: stat.rushTD ?? 0,
      rushAtt: stat.rushAtt ?? 0,
      rec: stat.rec ?? 0,
      recYds: stat.recYds ?? 0,
      recTD: stat.recTD ?? 0,
      recTgt: stat.recTgt ?? 0,
      sacks: stat.sacks ?? 0,
      ints: stat.ints ?? 0,
      tackles: stat.tackles ?? 0,
      tfl: stat.tfl ?? 0,
      pbu: stat.pbu ?? 0,
      ff: stat.ff ?? 0,
      fr: stat.fr ?? 0,
      defensiveTD: stat.defensiveTD ?? 0,
      fumbles: stat.fumbles ?? 0,
      fumLost: stat.fumblesLost ?? 0,
      fgMade: stat.fgMade ?? 0,
      fgAtt: stat.fgAtt ?? 0,
      fgLong: stat.fgLng ?? 0,
      xpMade: stat.xpMade ?? 0,
      xpAtt: stat.xpAtt ?? 0,
      punts: stat.punts ?? 0,
      puntYds: stat.puntYds ?? 0,
      puntLng: stat.puntLng ?? 0,
      puntI20: stat.puntI20 ?? 0,
      kickRet: stat.kickRet ?? 0,
      kickRetYds: stat.kickRetYds ?? 0,
      kickRetTD: stat.kickRetTD ?? 0,
      puntRet: stat.puntRet ?? 0,
      puntRetYds: stat.puntRetYds ?? 0,
      puntRetTD: stat.puntRetTD ?? 0,
    };
    const log: PlayerGameLog = {
      week: context.week,
      season: fr.season,
      oppAbbr,
      isHome,
      won: teamScore > oppScore,
      teamScore,
      oppScore,
      stat: logStat,
    };

    const existing = fr.playerGameLogs[key] ?? [];
    fr.playerGameLogs[key] = [log, ...existing].slice(0, 20);
    creditLiveStatLine(fr, teamAbbr, stat.num, stat.role, logStat);
  }

  computeWeeklyPlayersOfWeek(fr, context.week);
  computeMonthlyPlayerOfMonth(fr, context.week);
}

/**
 * Award Franchise coins and mirror the same delta into the cross-mode wallet.
 *
 * The domain mutation is isolated in ownerEconomy; browser storage stays behind
 * the persistence boundary for legacy callers that still use this facade.
 */
export function awardFranchiseGridironCoins(fr: FranchiseState, amount: number): number {
  const awarded = awardFranchiseGridironCoinsInState(fr, amount);
  if (awarded > 0) persistSharedGridironCoins(fr.gridironCoins ?? 0);
  return awarded;
}

/** Spend Franchise coins and mirror the resulting active-save balance. */
export function spendFranchiseGridironCoins(fr: FranchiseState, amount: number): boolean {
  const spent = spendFranchiseGridironCoinsInState(fr, amount);
  if (spent) persistSharedGridironCoins(fr.gridironCoins ?? 0);
  return spent;
}

/**
 * Make the selected Franchise save authoritative for the cross-mode wallet.
 *
 * Each save slot owns its Franchise balance. Mirroring the resulting balance,
 * rather than adding a delta to whichever slot was previously active, keeps a
 * slot switch from leaking rewards between saves.
 */
export function alignSharedGridironCoins(fr: FranchiseState): number {
  const balance = normalizeSharedGridironCoinsInState(fr);
  persistSharedGridironCoins(balance);
  return balance;
}

function applyV2LiveGameRewards(
  fr: FranchiseState,
  m: Matchup,
  gameStats: Readonly<Record<string, PlayerStatLine>>,
): void {
  // Matchup state is persisted with the save, so a retried host callback cannot
  // award the same game to either wallet twice.
  if (m.rewardsApplied) return;

  const userIsHome = m.homeIdx === fr.userTeamIdx;
  const userIsAway = m.awayIdx === fr.userTeamIdx;
  if (!userIsHome && !userIsAway) {
    m.rewardsApplied = true;
    return;
  }

  const userScore = userIsHome ? (m.homeScore ?? 0) : (m.awayScore ?? 0);
  const opponentScore = userIsHome ? (m.awayScore ?? 0) : (m.homeScore ?? 0);
  const isPreseason = fr.preseasonSchedule?.includes(m) === true ||
    ((fr.preseasonWeek ?? 0) > 0 &&
      m.week === fr.preseasonWeek &&
      !fr.schedule.includes(m));
  const isRegularSeason = fr.schedule.includes(m);

  if (isPreseason) {
    // Match the legacy preseason participation reward: wins pay 25, all other
    // appearances pay 5. Unlike the old host, also mirror it to the global
    // wallet so v2 rewards are not stranded in the save.
    awardFranchiseGridironCoins(fr, userScore > opponentScore ? 25 : 5);
  } else if (isRegularSeason) {
    const won = userScore > opponentScore;
    const tied = userScore === opponentScore;

    // Legacy live games move engagement only for decisive regular-season
    // results; ties leave the meter unchanged.
    if (!tied) {
      fr.fanEngagement = Math.min(100, Math.max(0,
        (fr.fanEngagement ?? 50) + (won ? 3 : -2)));
    }

    let coinsEarned = won ? 50 : tied ? 0 : 10;
    const userSide = userIsHome ? 'home' : 'away';
    const userQB = Object.values(gameStats).find(
      (stat) => stat.team === userSide && stat.role === 'QB',
    );
    if (userQB && userQB.passYds >= 200) coinsEarned += 25;
    awardFranchiseGridironCoins(fr, coinsEarned);
  }

  m.rewardsApplied = true;
}

export interface V2FranchiseGameContext {
  matchup: Matchup;
  homeAbbr: string;
  awayAbbr: string;
  weatherTag?: string;
}

/**
 * Fold a completed v2 scorebook into an active franchise matchup.
 *
 * The caller owns the broader franchise flow (week advancement, playoff
 * round construction, persistence). This boundary owns the data that must
 * agree across the schedule, player game logs, season totals, and recap.
 * A played matchup is rejected so a retry cannot double-credit the game.
 */
export function commitV2GameToFranchise(
  fr: FranchiseState,
  context: V2FranchiseGameContext,
  scorebook: Pick<LiveGameStatContext, 'homeScore' | 'awayScore'> & {
    gameStats: Readonly<Record<string, PlayerStatLine>>;
  },
): Matchup | null {
  const m = context.matchup;
  if (m.played || m.homeIdx < 0 || m.awayIdx < 0) return null;

  const isPlayoff = fr.playoffs.includes(m) || m.round !== undefined;
  if (isPlayoff) {
    const resolved = resolvePlayoffResult(
      m.homeIdx,
      m.awayIdx,
      scorebook.homeScore,
      scorebook.awayScore,
      fr,
    );
    m.homeScore = resolved.homeScore;
    m.awayScore = resolved.awayScore;
  } else {
    m.homeScore = scorebook.homeScore;
    m.awayScore = scorebook.awayScore;
  }
  m.played = true;

  // Preseason is a separate lifecycle from the regular season. Its live
  // score belongs in the preseason schedule and drives snap-share evaluation,
  // but it must not affect standings or regular-season player totals.
  const isPreseason = fr.preseasonSchedule?.includes(m) === true ||
    ((fr.preseasonWeek ?? 0) > 0 &&
      m.week === fr.preseasonWeek &&
      !fr.schedule.includes(m));
  if (isPreseason) {
    // Preseason home dates are still owner business events. Persist their gate
    // metrics and credit revenue before returning to the camp lifecycle.
    if (m.homeIdx === fr.userTeamIdx) creditOwnerHomeGameRevenue(fr, m.homeIdx, m);
    else recordOwnerGameMetrics(fr, m);
    creditPreseasonSnaps(fr, m.week, m.homeIdx, m.awayIdx);

    const userIsHome = m.homeIdx === fr.userTeamIdx;
    const userScore = userIsHome ? m.homeScore : m.awayScore;
    const opponentScore = userIsHome ? m.awayScore : m.homeScore;
    const opponentIdx = userIsHome ? m.awayIdx : m.homeIdx;
    const result = userScore > opponentScore ? 'W' : userScore < opponentScore ? 'L' : 'T';
    pushFeed(
      fr,
      `Pre Wk ${m.week}: ${result} ${userScore}-${opponentScore} vs ${TEAMS[opponentIdx]?.abbr ?? '??'}`,
    );
    applyV2LiveGameRewards(fr, m, scorebook.gameStats);
    return m;
  }

  // Persist owner metrics for every completed home matchup, including live
  // playoff games. The Owner Office reads these values from the matchup after
  // save/load, so the v2 final-whistle boundary must not leave playoff games
  // as projections while regular-season games are recorded.
  if (m.homeIdx === fr.userTeamIdx) creditOwnerHomeGameRevenue(fr, m.homeIdx, m);
  else recordOwnerGameMetrics(fr, m);

  // Fatigue remains a regular-season-only adjustment in this handoff. Playoff
  // completion still gets owner metrics and all scorebook/stat processing.
  if (fr.schedule.includes(m)) {
    applyGameFatigue(fr, TEAMS[m.homeIdx]?.abbr ?? '');
    applyGameFatigue(fr, TEAMS[m.awayIdx]?.abbr ?? '');
  }
  updateStreaks(fr, m.homeIdx, m.awayIdx, m.homeScore, m.awayScore);
  creditLiveGameStats(fr, scorebook.gameStats, {
    week: m.week,
    homeAbbr: context.homeAbbr,
    awayAbbr: context.awayAbbr,
    homeScore: m.homeScore,
    awayScore: m.awayScore,
  });
  applyV2LiveGameRewards(fr, m, scorebook.gameStats);
  generateGameRecap(fr, m, context.weatherTag);
  return m;
}

/**
 * Resolve the unplayed Franchise matchup that a v2 host should own.
 *
 * A saved Franchise does not need a second "active game" flag: an unplayed
 * user matchup in the current regular-season/playoff week is the same durable
 * boundary used by the legacy game launcher. Preseason uses its separate
 * schedule and cutdown lifecycle but is also safe to launch through v2.
 */
export function activeV2FranchiseGame(fr: FranchiseState | null | undefined): {
  franchise: FranchiseState;
  context: V2FranchiseGameContext;
} | null {
  if (!fr) return null;
  const rules = franchiseSeasonRules(fr.season, fr.eraId);
  const preseasonWeek = fr.preseasonWeek ?? 0;
  if (preseasonWeek > rules.preseasonGames) return null;
  const pool = preseasonWeek >= 1 && preseasonWeek <= rules.preseasonGames
    ? (fr.preseasonSchedule ?? [])
    : fr.week >= rules.playoffStartWeek
    ? fr.playoffs : fr.schedule;
  const matchup = pool.find((m) =>
    m.week === (preseasonWeek >= 1 && preseasonWeek <= rules.preseasonGames
      ? preseasonWeek
      : fr.week) &&
    !m.played &&
    (m.homeIdx === fr.userTeamIdx || m.awayIdx === fr.userTeamIdx),
  );
  if (!matchup) return null;

  const homeAbbr = TEAMS[matchup.homeIdx]?.abbr;
  const awayAbbr = TEAMS[matchup.awayIdx]?.abbr;
  if (!homeAbbr || !awayAbbr) return null;
  return {
    franchise: fr,
    context: { matchup, homeAbbr, awayAbbr },
  };
}

/**
 * Advance the Franchise calendar after a v2 game has been committed.
 *
 * Scorebook writes and per-game rewards happen in commitV2GameToFranchise(),
 * while this function owns calendar/bracket transitions and season-end
 * rewards. Keeping each boundary idempotent makes a final-whistle retry safe
 * and keeps the legacy engine's richer presentation hooks unchanged.
 */
export function advanceFranchiseAfterV2Game(fr: FranchiseState, matchup: Matchup): void {
  const rules = franchiseSeasonRules(fr.season, fr.eraId);

  // Preseason games advance the camp/cutdown lifecycle rather than the
  // regular-season week. Leave the save at the cut-week marker so the normal
  // roster-cut flow can either be completed manually or transitioned by the
  // hub's existing Week 4 action.
  const preseasonWeek = fr.preseasonWeek ?? 0;
  const isPreseason = fr.preseasonSchedule?.includes(matchup) === true ||
    (preseasonWeek > 0 && matchup.week === preseasonWeek && !fr.schedule.includes(matchup));
  if (isPreseason) {
    fr.preseasonWeek = Math.max(preseasonWeek, matchup.week) + 1;
    if (fr.preseasonWeek === rules.cutWeek) {
      if (fr.autoManagePreseasonCuts) {
        const cuts = performPostPreseasonCuts(fr);
        pushFeed(fr, `Preseason complete — GM AI cut ${cuts.length} players league-wide to reach the 53-man limit.`);
      } else {
        const cuts = performPostPreseasonCuts(fr, true);
        pushFeed(fr, `Preseason complete — CPU teams cut ${cuts.length} players. Set your own 53-man roster now.`);
      }
    } else {
      pushFeed(fr, `Preseason Week ${fr.preseasonWeek} ahead.`);
    }
    return;
  }

  if (matchup.week < rules.playoffStartWeek) {
    if (fr.week < rules.regularSeasonWeeks) {
      fr.week += 1;
      awardWeeklyScoutPoints(fr, 5);
    } else if (fr.week === rules.regularSeasonWeeks) {
      fr.playoffs = buildWildCardRound(fr, rules.playoffStartWeek);
      recordOwnerHomeForecasts(fr);
      fr.week = rules.playoffStartWeek;
      awardWeeklyScoutPoints(fr, 5);
      if (fr.playoffs.some((m) => m.homeIdx === fr.userTeamIdx || m.awayIdx === fr.userTeamIdx)) {
        awardFranchiseGridironCoins(fr, 75);
        pushFeed(fr, '🪙 +75 Gridiron Coins (playoff berth!)');
      }
      pushRichFeed(fr, {
        type: 'milestone',
        headline: 'Regular season complete — Playoffs begin.',
        body: 'The playoff bracket is ready.',
        icon: '🏈',
        week: fr.week,
        season: fr.season,
      });
    }
    return;
  }

  const games = fr.playoffs.filter((m) => m.week === fr.week);
  if (games.length === 0 || games.some((m) => !m.played)) return;

  if (fr.week === rules.playoffStartWeek) {
    fr.playoffs.push(...buildDivisionalRound(fr, rules.playoffStartWeek));
    recordOwnerHomeForecasts(fr);
    fr.week = rules.playoffStartWeek + 1;
  } else if (fr.week === rules.playoffStartWeek + 1) {
    fr.playoffs.push(...buildConferenceRound(fr, rules.playoffStartWeek));
    recordOwnerHomeForecasts(fr);
    fr.week = rules.playoffStartWeek + 2;
  } else if (fr.week === rules.playoffStartWeek + 2) {
    fr.playoffs.push(...buildSuperBowl(fr, rules.playoffStartWeek));
    recordOwnerHomeForecasts(fr);
    fr.week = rules.playoffStartWeek + 3;
  } else if (fr.week === rules.playoffStartWeek + 3) {
    const sb = fr.playoffs.find((m) => m.round === 'SB' && m.played);
    if (!sb || sb.homeScore === null || sb.awayScore === null) return;
    const resolved = resolvePlayoffMatchup(sb, fr);
    if (!resolved) return;
    const { winnerIdx: winner, loserIdx: loser } = resolved;
    fr.champion = winner;
    fr.runnerUp = loser;
    if (fr.seasonRewardsApplied !== fr.season) {
      const userAbbr = TEAMS[fr.userTeamIdx]?.abbr ?? '';
      const newAwards = awardSeasonAwards(fr);
      let seasonCoins = newAwards.reduce(
        (total, award) => total + (award.teamAbbr === userAbbr ? 100 : 0),
        0,
      );

      if (winner === fr.userTeamIdx) {
        seasonCoins += 300;
        pushFeed(fr, '🪙 +300 Gridiron Coins (Big Game Champions!)');
      } else if (sb.homeIdx === fr.userTeamIdx || sb.awayIdx === fr.userTeamIdx) {
        seasonCoins += 150;
        pushFeed(fr, '🪙 +150 Gridiron Coins (Big Game appearance)');
      }

      const leaderCategories: Array<keyof SeasonStat> = [
        'passYds', 'rushYds', 'recYds', 'passTD', 'sacks', 'ints',
      ];
      let leaderCoins = 0;
      for (const category of leaderCategories) {
        let bestValue = -1;
        let bestIsUser = false;
        for (const [key, stat] of Object.entries(fr.seasonStats ?? {})) {
          const value = (stat[category] as number | undefined) ?? 0;
          if (value > bestValue) {
            bestValue = value;
            bestIsUser = key.startsWith(`${userAbbr}|`);
          }
        }
        if (bestIsUser && bestValue > 0) leaderCoins += 50;
      }
      if (leaderCoins > 0) {
        seasonCoins += leaderCoins;
        pushFeed(fr, `🪙 +${leaderCoins} Gridiron Coins (stat leaders!)`);
      }

      if (newAwards.some((award) => award.teamAbbr === userAbbr)) {
        pushFeed(fr, `🪙 +${newAwards.filter((award) => award.teamAbbr === userAbbr).length * 100} Gridiron Coins (season awards!)`);
      }
      awardFranchiseGridironCoins(fr, seasonCoins);
      fr.seasonRewardsApplied = fr.season;
    }
    fr.week = rules.playoffStartWeek + 4;
    fr.pendingRetirements = previewRetirements(fr);
    pushRichFeed(fr, {
      type: 'milestone',
      headline: `🏆 ${TEAMS[winner]!.city} ${TEAMS[winner]!.name} win The Pixel Bowl!`,
      body: 'The season is complete.',
      icon: '🏆',
      week: fr.week,
      season: fr.season,
    });
    pushRichFeed(fr, {
      type: 'milestone',
      headline: `Offseason week 1 — ${fr.pendingRetirements.length} retirement announcements.`,
      body: 'Review the offseason retirement report.',
      icon: '📋',
      week: fr.week,
      season: fr.season,
    });
  }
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
  const db_ = rosterDbFor(fr);
  for (const [k, s] of Object.entries(fr.seasonStats)) {
    const [abbr, numStr, pos] = k.split('|');
    const db = db_[abbr!];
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

/** 
 * Formats a real player profile into an active open-market FreeAgent record.
 * This evaluates performance histories and prepares them for contract tracking.
 */
export function createFreeAgentFromPlayer(player: RatedPlayer): FreeAgent {
  const ovr = player.ovr;

  // Base cost calculation determined entirely by true player skill metrics
  let baseSalaryM = ((ovr - 65) * 0.7 + Math.random() * 3);
  const loyaltyModifier = ovr >= 85 ? 1.25 : 1.0;

  // Evaluate structural seasonal statistical performance parameters securely
  const stats = (player as any).stats || (player as any).history || {};
  let performancePenalties = 0;

  if (stats && Object.keys(stats).length > 0) {
    if (player.pos === 'QB' && (stats.ints || stats.interceptions) > (stats.tds || stats.touchdowns)) {
      performancePenalties += 0.20;
    }
    if (player.pos === 'RB' && (stats.fumbles || stats.fum) > 2) {
      performancePenalties += 0.15;
    }
    if (player.pos === 'WR' && (stats.drops || stats.drp) > 7) {
      performancePenalties += 0.10;
    }
    if (['CB', 'FS', 'SS'].includes(player.pos) && (stats.burns || stats.allowedTds) > 4) {
      performancePenalties += 0.15;
    }

    // Core value balancing offsets 
    if (loyaltyModifier > 1.1) {
      performancePenalties = Math.max(0, performancePenalties - 0.15);
    }
    if (performancePenalties > 0) {
      baseSalaryM *= Math.max(0.4, 1 - performancePenalties);
    }
  }

  const salaryM = Number(Math.max(1.0, baseSalaryM).toFixed(1));
  let demandedYears = 1;

  // Segment market target lengths symmetrically based on true skill thresholds
  if (ovr >= 88) demandedYears = 5;
  else if (ovr >= 82) demandedYears = Math.floor(Math.random() * 2) + 3;
  else if (ovr >= 74) demandedYears = Math.floor(Math.random() * 2) + 2;
  else demandedYears = Math.floor(Math.random() * 2) + 1;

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
}
/** 
 * Scans all active rosters to build the current free agency market entirely from 
 * real league players whose contracts have expired or are unassigned.
 */
function modernFaPersonality(partial: Partial<SharedPlayerPersonality>): SharedPlayerPersonality {
  return {
    trait: partial.trait ?? 'Veteran Presence',
    motivation: partial.motivation ?? 'One More Run',
    interests: partial.interests ?? ['Fitness', 'Family'],
    personality: partial.personality ?? 'Alpha Veteran',
    hometown: partial.hometown ?? 'Atlanta, GA',
    college: partial.college ?? 'State U',
    favCoachStyle: partial.favCoachStyle ?? 'Player-Friendly',
    tradeRequestRisk: partial.tradeRequestRisk ?? 18,
    preferredEnv: partial.preferredEnv ?? 'Contender Window',
  };
}

function modernFaPlayer(input: {
  name: string;
  pos: Position;
  arch: Archetype;
  num: number;
  age: number;
  ovr: number;
  spd: number;
  str: number;
  awr: number;
  height: number;
  weight: number;
  college: string;
  draft: string;
  personality: SharedPlayerPersonality;
  badges?: { id: string; rank: string }[];
  extras?: Partial<RatedPlayer>;
}): RatedPlayer {
  return {
    name: input.name,
    pos: input.pos,
    arch: input.arch,
    num: input.num,
    age: input.age,
    ovr: input.ovr,
    spd: input.spd,
    acc: Math.min(99, input.spd - 1),
    agi: Math.min(99, input.spd - 2),
    str: input.str,
    awr: input.awr,
    height: input.height,
    weight: input.weight,
    college: input.college,
    draftYear: Number(input.draft.slice(0, 4)) || 2016,
    experience_years: Math.max(1, 2026 - (Number(input.draft.slice(0, 4)) || 2016)),
    potential: Math.min(99, input.ovr + 2),
    rankedBadges: (input.badges ?? []).map((b) => ({
      id: b.id as any,
      rank: b.rank as any,
      progress: 40,
    })),
    sharedIdentity: {
      stableId: `modern-fa-${input.name.toLowerCase().replace(/\s+/g, '-')}`,
      origin: 'franchise',
      personality: input.personality,
      roleLabel: 'Veteran free agent',
      developmentOutlook: 'Proven starter looking for a fit',
    },
    ...input.extras,
  };
}

/** Hand-authored modern-era free agents with generic names. */
export function modernEraFreeAgentBoard(): RatedPlayer[] {
  return [
    modernFaPlayer({
      name: 'Tyson Hill', pos: 'WR', arch: 'Deep Threat', num: 10, age: 32, ovr: 92,
      spd: 98, str: 64, awr: 90, height: 70, weight: 191, college: 'West Alabama',
      draft: '2016 / Round 5 / Pick 165',
      personality: modernFaPersonality({
        trait: 'Speed Demon', motivation: 'Feature Role', personality: 'Media Darling',
        hometown: 'Pearson, GA', college: 'West Alabama', interests: ['Track', 'Fashion', 'Family'],
        preferredEnv: 'Pass-Heavy Offense', tradeRequestRisk: 28,
      }),
      badges: [{ id: 'track_star', rank: 'Elite' }, { id: 'deep_threat_menace', rank: 'Superstar' }, { id: 'yac_machine', rank: 'Star' }],
      extras: { cat: 90, rte: 88, release: 93 },
    }),
    modernFaPlayer({
      name: 'Darian Slayton', pos: 'WR', arch: 'Deep Threat', num: 18, age: 29, ovr: 80,
      spd: 91, str: 68, awr: 82, height: 73, weight: 198, college: 'Penn State',
      draft: '2019 / Round 5 / Pick 171',
      personality: modernFaPersonality({
        trait: 'Quiet Pro', motivation: 'Starting Job', personality: 'Silent Operator',
        hometown: 'Norristown, PA', college: 'Penn State', interests: ['Music', 'Family'],
      }),
      badges: [{ id: 'deep_threat_menace', rank: 'Star' }, { id: 'contested_specialist', rank: 'Starter' }],
      extras: { cat: 82, rte: 80 },
    }),
    modernFaPlayer({
      name: 'Kevin Moore', pos: 'CB', arch: 'Man Coverage Corner', num: 23, age: 30, ovr: 85,
      spd: 89, str: 58, awr: 88, height: 69, weight: 190, college: 'Valdosta State',
      draft: '2017 / Undrafted',
      personality: modernFaPersonality({
        trait: 'Technician', motivation: 'Scheme Fit', personality: 'Film Junkie',
        hometown: 'Little Rock, AR', college: 'Valdosta State', favCoachStyle: 'Defensive Mind',
      }),
      badges: [{ id: 'slot_lockdown', rank: 'Superstar' }, { id: 'veteran_instinct', rank: 'Star' }],
      extras: { cov: 88, manCoverage: 86, zoneCoverage: 87, press: 84 },
    }),
    modernFaPlayer({
      name: 'Tyler Decker', pos: 'LT', arch: 'Pass Protector', num: 68, age: 32, ovr: 86,
      spd: 68, str: 90, awr: 91, height: 79, weight: 318, college: 'Ohio State',
      draft: '2016 / Round 1 / Pick 16',
      personality: modernFaPersonality({
        trait: 'Blue-Collar Ace', motivation: 'Championship Standard', personality: 'Alpha Veteran',
        hometown: 'Vandalia, OH', college: 'Ohio State', preferredEnv: 'Run-First System',
      }),
      badges: [{ id: 'set_edge', rank: 'Star' }, { id: 'pocket_anchor', rank: 'Star' }],
      extras: { blk: 88, pbp: 87, pbf: 86 },
    }),
    modernFaPlayer({
      name: 'Braden Wagner', pos: 'MLB', arch: 'Run Stopper', num: 54, age: 36, ovr: 84,
      spd: 80, str: 83, awr: 96, height: 72, weight: 242, college: 'Utah State',
      draft: '2012 / Round 2 / Pick 47',
      personality: modernFaPersonality({
        trait: 'Tone Setter', motivation: 'One More Run', personality: 'Vocal Leader',
        hometown: 'Ogden, UT', college: 'Utah State', favCoachStyle: 'Old-School Power',
      }),
      badges: [{ id: 'veteran_instinct', rank: 'Elite' }, { id: 'green_dot', rank: 'Superstar' }, { id: 'tackle_machine', rank: 'Star' }],
      extras: { tak: 92, cov: 82, playRecognition: 94 },
    }),
    modernFaPlayer({
      name: 'Jon Bosa', pos: 'EDGE', arch: 'Speed Rusher', num: 97, age: 30, ovr: 88,
      spd: 82, str: 86, awr: 90, height: 77, weight: 280, college: 'Ohio State',
      draft: '2016 / Round 1 / Pick 3',
      personality: modernFaPersonality({
        trait: 'Technician', motivation: 'Defensive Identity', personality: 'Quiet Assassin',
        hometown: 'Fort Lauderdale, FL', college: 'Ohio State',
      }),
      badges: [{ id: 'edge_bend', rank: 'Superstar' }, { id: 'qb_hunter', rank: 'Star' }],
      extras: { psr: 91, tak: 84, powerMoves: 88, finesseMoves: 90 },
    }),
    modernFaPlayer({
      name: 'Brennan Cooks', pos: 'WR', arch: 'Deep Threat', num: 12, age: 32, ovr: 81,
      spd: 93, str: 62, awr: 84, height: 70, weight: 189, college: 'Oregon State',
      draft: '2014 / Round 1 / Pick 20',
      personality: modernFaPersonality({
        trait: 'Speed Demon', motivation: 'Starting Job', personality: 'Silent Operator',
        hometown: 'Stockton, CA', college: 'Oregon State',
      }),
      badges: [{ id: 'track_star', rank: 'Star' }, { id: 'deep_threat_menace', rank: 'Star' }],
      extras: { cat: 83, rte: 84 },
    }),
    modernFaPlayer({
      name: 'Rahim Mostert', pos: 'RB', arch: 'Elusive', num: 31, age: 34, ovr: 79,
      spd: 93, str: 72, awr: 84, height: 70, weight: 205, college: 'Purdue',
      draft: '2015 / Undrafted',
      personality: modernFaPersonality({
        trait: 'Workaholic', motivation: 'One More Run', personality: 'Gym Rat',
        hometown: 'New Smyrna Beach, FL', college: 'Purdue',
      }),
      badges: [{ id: 'track_star', rank: 'Star' }, { id: 'second_gear', rank: 'Starter' }],
      extras: { juke: 84, elusiveness: 86, breakTackle: 78 },
    }),
    modernFaPlayer({
      name: 'Kellan Hunt', pos: 'RB', arch: 'Power', num: 27, age: 31, ovr: 80,
      spd: 88, str: 84, awr: 83, height: 71, weight: 216, college: 'Toledo',
      draft: '2017 / Round 3 / Pick 86',
      personality: modernFaPersonality({
        trait: 'Competitor', motivation: 'Feature Role', personality: 'Hype Man',
        hometown: 'Willoughby, OH', college: 'Toledo',
      }),
      badges: [{ id: 'vision_back', rank: 'Star' }, { id: 'contact_balance', rank: 'Starter' }],
      extras: { breakTackle: 84, cat: 78, juke: 80 },
    }),
    modernFaPlayer({
      name: 'Julian Smith', pos: 'WR', arch: 'Possession', num: 19, age: 29, ovr: 79,
      spd: 87, str: 70, awr: 83, height: 73, weight: 215, college: 'USC',
      draft: '2017 / Round 2 / Pick 62',
      personality: modernFaPersonality({
        trait: 'Showman', motivation: 'Marketability', personality: 'Media Darling',
        hometown: 'Long Beach, CA', college: 'USC', interests: ['Music', 'Fashion', 'Social Media'],
      }),
      badges: [{ id: 'yac_machine', rank: 'Star' }, { id: 'slot_wizard', rank: 'Starter' }],
      extras: { cat: 84, rte: 81 },
    }),
    modernFaPlayer({
      name: 'Colton Robinson', pos: 'LT', arch: 'Run Blocker', num: 74, age: 30, ovr: 80,
      spd: 71, str: 88, awr: 83, height: 78, weight: 320, college: 'Alabama',
      draft: '2017 / Round 2 / Pick 34',
      personality: modernFaPersonality({
        trait: 'Grinder', motivation: 'Starting Job', personality: 'Quiet Assassin',
        hometown: 'Monroe, LA', college: 'Alabama',
      }),
      badges: [{ id: 'set_edge', rank: 'Starter' }, { id: 'mountain', rank: 'Starter' }],
      extras: { blk: 82, pbp: 84, rbp: 85 },
    }),
    modernFaPlayer({
      name: 'Hudson Reddick', pos: 'EDGE', arch: 'Speed Rusher', num: 7, age: 31, ovr: 86,
      spd: 87, str: 82, awr: 88, height: 73, weight: 240, college: 'Temple',
      draft: '2017 / Round 1 / Pick 13',
      personality: modernFaPersonality({
        trait: 'Alpha Closer', motivation: 'Defensive Identity', personality: 'Vocal Leader',
        hometown: 'Camden, NJ', college: 'Temple',
      }),
      badges: [{ id: 'edge_demon', rank: 'Superstar' }, { id: 'strip_sack', rank: 'Star' }],
      extras: { psr: 90, tak: 82, finesseMoves: 89 },
    }),
    modernFaPlayer({
      name: 'Landon Floyd', pos: 'OLB', arch: 'Speed Rusher', num: 56, age: 33, ovr: 81,
      spd: 84, str: 80, awr: 85, height: 77, weight: 240, college: 'Georgia',
      draft: '2016 / Round 1 / Pick 9',
      personality: modernFaPersonality({
        trait: 'System Player', motivation: 'Scheme Fit', personality: 'Silent Operator',
        hometown: 'East Point, GA', college: 'Georgia',
      }),
      badges: [{ id: 'qb_hunter', rank: 'Starter' }, { id: 'edge_demon', rank: 'Starter' }],
      extras: { psr: 84, tak: 80, cov: 74 },
    }),
    modernFaPlayer({
      name: 'Jalen Poyer', pos: 'FS', arch: 'Coverage Safety', num: 21, age: 35, ovr: 82,
      spd: 86, str: 70, awr: 91, height: 72, weight: 191, college: 'Oregon State',
      draft: '2013 / Round 7 / Pick 218',
      personality: modernFaPersonality({
        trait: 'Chess Player', motivation: 'Championship Standard', personality: 'Film Junkie',
        hometown: 'Dallas, OR', college: 'Oregon State',
      }),
      badges: [{ id: 'veteran_instinct', rank: 'Superstar' }, { id: 'robber', rank: 'Star' }],
      extras: { cov: 86, tak: 84, zoneCoverage: 88 },
    }),
    modernFaPlayer({
      name: 'Jaden Peppers', pos: 'SS', arch: 'Run-Stuffing Safety', num: 5, age: 30, ovr: 81,
      spd: 88, str: 74, awr: 84, height: 71, weight: 215, college: 'Michigan',
      draft: '2017 / Round 1 / Pick 25',
      personality: modernFaPersonality({
        trait: 'Boom or Bust', motivation: 'Starting Job', personality: 'Enigmatic',
        hometown: 'East Orange, NJ', college: 'Michigan',
      }),
      badges: [{ id: 'alley_enforcer', rank: 'Star' }, { id: 'veteran_instinct', rank: 'Starter' }],
      extras: { tak: 83, cov: 80, hitPower: 84 },
    }),
  ];
}

function mergeModernFreeAgents(existing: FreeAgent[]): FreeAgent[] {
  const renamed: Record<string, string> = {
    'Colten Robinson': 'Colton Robinson',
    'Darien Slayton': 'Darian Slayton',
  };
  for (const fa of existing) {
    const next = renamed[fa.player?.name];
    if (next) fa.player.name = next;
  }
  const names = new Set(existing.map((fa) => fa.player?.name));
  const extras = modernEraFreeAgentBoard()
    .filter((p) => !names.has(p.name))
    .map((player) => createFreeAgentFromPlayer(player));
  return extras.length ? [...existing, ...extras] : existing;
}

export function generateFreeAgents(fr: FranchiseState): FreeAgent[] {
  if (!fr) return [];

  if (fr.freeAgents && fr.freeAgents.length > 0) {
    if ((fr.eraId ?? 'modern') === 'modern') {
      fr.freeAgents = mergeModernFreeAgents(fr.freeAgents);
    }
    return fr.freeAgents;
  }

  const collectedPlayers: RatedPlayer[] = [];

  // ── GENERIC LICENSING SAFE MARQUEE REGISTRY (HEIGHTS IN INCHES & PlayerSeasonStat[]) ──
  const MARQUEE_REGISTRY: Record<string, Partial<any>> = {
    // ── ORIGINAL SKILL STARS ──
    'Tyson Hill': { 
      age: 32, ovr: 98, spd: 99, str: 64, awr: 97, height: 70, weight: 191, draft: "2016 / Round 5 / Pick 165",
      careerStats: [{ year: 2025, team: 'MIA', gp: 16, gs: 16, rec: 119, recyds: 1799, rectd: 13, awards: ['Super Bowl Champion', 'First-Team All-Pro'] }]
    },
    'Damian Cross': { 
      age: 30, ovr: 91, spd: 93, str: 78, awr: 92, height: 72, weight: 215, draft: "2019 / Round 2 / Pick 36",
      careerStats: [{ year: 2025, team: 'SF', gp: 15, gs: 15, rec: 60, recyds: 892, rectd: 7, ratt: 37, ryds: 225, rtd: 5, awards: ['First-Team All-Pro'] }]
    },
    'Keaton Cross': { 
      age: 34, ovr: 88, spd: 87, str: 68, awr: 95, height: 74, weight: 211, draft: "2013 / Round 3 / Pick 76",
      careerStats: [{ year: 2025, team: 'CHI', gp: 13, gs: 13, rec: 108, recyds: 1243, rectd: 7, awards: ['Comeback Player of the Year'] }]
    },
    'Nate Chubb': { 
      age: 30, ovr: 90, spd: 91, str: 89, awr: 91, height: 71, weight: 227, draft: "2018 / Round 2 / Pick 35",
      careerStats: [{ year: 2025, team: 'CLE', gp: 14, gs: 14, ratt: 220, ryds: 1140, rtd: 8, awards: ['Pro Bowl Selection'] }]
    },
    'Jaden Mixon': { 
      age: 29, ovr: 87, spd: 89, str: 82, awr: 88, height: 73, weight: 220, draft: "2017 / Round 2 / Pick 48",
      careerStats: [{ year: 2025, team: 'HOU', gp: 17, gs: 17, ratt: 257, ryds: 1034, rtd: 9, rec: 52, recyds: 376, rectd: 3, awards: ['Pro Bowl Selection'] }]
    },
    'Jonah Smith': { 
      age: 30, ovr: 81, spd: 89, str: 76, awr: 82, height: 75, weight: 248, draft: "2017 / Round 3 / Pick 100",
      careerStats: [{ year: 2025, team: 'MIA', gp: 16, gs: 6, rec: 50, recyds: 582, rectd: 3, awards: [] }]
    },

    // ── ORIGINAL LINEMEN & DEFENDERS ──
    'Jon Bosa': { 
      age: 30, ovr: 89, spd: 82, str: 86, awr: 90, height: 77, weight: 280, draft: "2016 / Round 1 / Pick 3",
      careerStats: [{ year: 2025, team: 'LAC', gp: 9, gs: 9, sk: 6.5, tck: 30, pdef: 1, awards: ['Defensive Rookie of the Year'] }]
    },
    'Trevor Diggs': { 
      age: 28, ovr: 89, spd: 93, str: 62, awr: 87, height: 74, weight: 195, draft: "2020 / Round 2 / Pick 51",
      careerStats: [{ year: 2025, team: 'DAL', gp: 16, gs: 16, int: 4, tck: 45, pdef: 14, awards: ['First-Team All-Pro'] }]
    },
    'Hudson Reddick': { 
      age: 31, ovr: 90, spd: 87, str: 82, awr: 89, height: 73, weight: 240, draft: "2017 / Round 1 / Pick 13",
      careerStats: [{ year: 2025, team: 'NYA', gp: 17, gs: 17, sk: 11.0, tck: 38, pdef: 0, awards: ['Second-Team All-Pro'] }]
    },
    'Tyler Decker': { 
      age: 32, ovr: 86, spd: 68, str: 90, awr: 91, height: 79, weight: 318, draft: "2016 / Round 1 / Pick 16",
      careerStats: [{ year: 2025, team: 'DET', gp: 15, gs: 15, awards: [] }]
    },
    'Colton Robinson': { 
      age: 30, ovr: 81, spd: 71, str: 88, awr: 83, height: 78, weight: 320, draft: "2017 / Round 2 / Pick 34",
      careerStats: [{ year: 2025, team: 'JAX', gp: 12, gs: 12, awards: [] }]
    },
    'Kaleb Zeitler': { 
      age: 36, ovr: 82, spd: 55, str: 91, awr: 93, height: 76, weight: 315, draft: "2012 / Round 1 / Pick 27",
      careerStats: [{ year: 2025, team: 'DET', gp: 16, gs: 16, awards: ['Pro Bowl Selection'] }]
    },
    'Mason Becton': { 
      age: 27, ovr: 80, spd: 74, str: 95, awr: 79, height: 79, weight: 363, draft: "2020 / Round 1 / Pick 11",
      careerStats: [{ year: 2025, team: 'PHI', gp: 14, gs: 13, awards: [] }]
    },
    'Jase Clowney': { 
      age: 33, ovr: 83, spd: 84, str: 87, awr: 85, height: 77, weight: 266, draft: "2014 / Round 1 / Pick 1",
      careerStats: [{ year: 2025, team: 'CAR', gp: 16, gs: 16, sk: 9.5, tck: 43, pdef: 2, awards: ['Pro Bowl Selection'] }]
    },
    'Vance Miller': { 
      age: 37, ovr: 81, spd: 80, str: 81, awr: 94, height: 75, weight: 250, draft: "2011 / Round 1 / Pick 2",
      careerStats: [{ year: 2025, team: 'BUF', gp: 12, gs: 0, sk: 3.0, tck: 15, pdef: 1, awards: ['2x Super Bowl Champion'] }]
    },
    'Braden Wagner': { 
      age: 36, ovr: 85, spd: 81, str: 83, awr: 96, height: 72, weight: 242, draft: "2012 / Round 2 / Pick 47",
      careerStats: [{ year: 2025, team: 'WAS', gp: 17, gs: 17, sk: 3.5, tck: 154, pdef: 3, awards: ['Super Bowl Champion', '6x First-Team All-Pro'] }]
    },
    'Kevin Moore': { 
      age: 30, ovr: 85, spd: 89, str: 58, awr: 88, height: 69, weight: 190, draft: "2017 / Undrafted Free Agent",
      careerStats: [{ year: 2025, team: 'IND', gp: 16, gs: 16, int: 3, tck: 93, pdef: 11, awards: ['Pro Bowl Selection'] }]
    },

    // ── NEW SECONDARY STARS (DEFENSIVE BACKS) ──
    'Marcus Lattimore': {
      age: 29, ovr: 88, spd: 91, str: 65, awr: 90, height: 72, weight: 193, draft: "2017 / Round 1 / Pick 11",
      careerStats: [{ year: 2025, team: 'NO', gp: 14, gs: 14, int: 1, tck: 48, pdef: 8, awards: ['Defensive Rookie of the Year'] }]
    },
    'Rashaad Douglas': {
      age: 31, ovr: 85, spd: 89, str: 62, awr: 87, height: 74, weight: 202, draft: "2017 / Round 3 / Pick 99",
      careerStats: [{ year: 2025, team: 'MIA', gp: 15, gs: 15, int: 4, tck: 61, pdef: 10, awards: [] }]
    },
    'Jaden Peppers': {
      age: 30, ovr: 84, spd: 88, str: 74, awr: 85, height: 71, weight: 215, draft: "2017 / Round 1 / Pick 25",
      careerStats: [{ year: 2025, team: 'NE', gp: 15, gs: 15, int: 2, tck: 78, sk: 1.0, awards: [] }]
    },
    'Xander Woods': {
      age: 30, ovr: 82, spd: 87, str: 60, awr: 84, height: 71, weight: 204, draft: "2017 / Round 6 / Pick 191",
      careerStats: [{ year: 2025, team: 'CAR', gp: 16, gs: 16, int: 2, tck: 65, pdef: 7, awards: [] }]
    },
    'Aaron Jackson': {
      age: 30, ovr: 80, spd: 92, str: 56, awr: 81, height: 71, weight: 185, draft: "2017 / Round 1 / Pick 18",
      careerStats: [{ year: 2025, team: 'NYE', gp: 14, gs: 13, int: 1, tck: 40, pdef: 8, awards: [] }]
    },

    // ── INTERIOR DEFENSIVE LINEMEN ──
    'Chris Wilkins': {
      age: 30, ovr: 92, spd: 77, str: 92, awr: 93, height: 76, weight: 310, draft: "2019 / Round 1 / Pick 13",
      careerStats: [{ year: 2025, team: 'LV', gp: 17, gs: 17, sk: 9.0, tck: 65, pdef: 2, awards: ['Pro Bowl Selection'] }]
    },
    'Darius Jones': {
      age: 33, ovr: 84, spd: 58, str: 94, awr: 86, height: 76, weight: 320, draft: "2014 / Round 4 / Pick 112",
      careerStats: [{ year: 2025, team: 'BUF', gp: 16, gs: 16, sk: 2.5, tck: 34, awards: [] }]
    },
    'Lance Ogunjobi': {
      age: 32, ovr: 81, spd: 68, str: 89, awr: 82, height: 75, weight: 305, draft: "2017 / Round 3 / Pick 65",
      careerStats: [{ year: 2025, team: 'PIT', gp: 17, gs: 17, sk: 3.0, tck: 43, awards: [] }]
    },

    // ── NEW OFFENSIVE LINEMEN ──
    'Wesley Hernandez': {
      age: 30, ovr: 83, spd: 52, str: 93, awr: 85, height: 74, weight: 332, draft: "2018 / Round 2 / Pick 34",
      careerStats: [{ year: 2025, team: 'ARI', gp: 16, gs: 16, awards: [] }]
    },
    'Jalen Williams': {
      age: 28, ovr: 81, spd: 72, str: 87, awr: 84, height: 77, weight: 312, draft: "2019 / Round 1 / Pick 11",
      careerStats: [{ year: 2025, team: 'CIN', gp: 17, gs: 17, awards: [] }]
    },
    'Jackson Conklin': {
      age: 31, ovr: 85, spd: 65, str: 91, awr: 89, height: 78, weight: 308, draft: "2016 / Round 1 / Pick 8",
      careerStats: [{ year: 2025, team: 'CLE', gp: 13, gs: 13, awards: ['First-Team All-Pro'] }]
    },

    // ── REMAINING RUNNING BACKS & TIGHT ENDS ──
    'Nate Harris': {
      age: 28, ovr: 84, spd: 88, str: 85, awr: 86, height: 73, weight: 242, draft: "2021 / Round 1 / Pick 24",
      careerStats: [{ year: 2025, team: 'PIT', gp: 17, gs: 17, ratt: 255, ryds: 1035, rtd: 8, rec: 29, recyds: 170, rectd: 0, awards: ['Pro Bowl Selection'] }]
    },
    'Darren Wells': {
      age: 33, ovr: 85, spd: 88, str: 75, awr: 88, height: 78, weight: 255, draft: "2015 / Round 6 / Pick 204",
      careerStats: [{ year: 2025, team: 'NYE', gp: 12, gs: 12, rec: 52, recyds: 552, rectd: 4, awards: ['Pro Bowl Selection'] }]
    }
  };

  // Marquee (modern, hand-authored flavor) registry only applies to the
  // modern-day roster — era franchises use fully procedural players instead.
  const isModernEra = (fr.eraId ?? 'modern') === 'modern';
  const TARGET_NAMES = isModernEra ? new Set(Object.keys(MARQUEE_REGISTRY)) : new Set<string>();
  const seasonDb = rosterDbFor(fr);

  if (typeof TEAMS !== 'undefined') {
    for (const teamInfo of TEAMS) {
      if (!teamInfo || !teamInfo.abbr) continue;

  const dbTeam = seasonDb[teamInfo.abbr];
  // Safely fall back to either .players or .roster array
  const rosterList = dbTeam?.players ?? (dbTeam as any)?.roster;
  if (!rosterList || !Array.isArray(rosterList)) continue;

  for (let i = rosterList.length - 1; i >= 0; i--) {
    const p = rosterList[i];
    if (!p) continue; // Safety guard against undefined items

    const isMarquee = !!(p.name && TARGET_NAMES.has(p.name));

    // FIX: Only treat as expired if they explicitly have a contract AND years remaining is 0.
    // If they have no contract object, they are a default team player—not a free agent.
    const isExpired = p.contract !== undefined && p.contract !== null && p.contract.yearsRemaining === 0;

    if (isMarquee || isExpired) {
      // Remove cleanly from their existing team's roster list array
      rosterList.splice(i, 1);

      // Only inject the custom registry stats if they are actually a marquee player
      if (isMarquee && MARQUEE_REGISTRY[p.name]) {
        Object.assign(p, MARQUEE_REGISTRY[p.name]);
      }

      // Safely remove contract object using type casting to avoid compiler errors
      if ('contract' in p) {
        delete (p as any).contract;
      }

      collectedPlayers.push(p);
    }
  }
    }
  }

  const pool: FreeAgent[] = collectedPlayers.map((player) => {
    return createFreeAgentFromPlayer(player);
  });

  if (isModernEra) return mergeModernFreeAgents(pool);
  return pool;
}

/**
 * Call this at the end of a season stage to clear out expired contracts.
 * Expired contracts do NOT trigger any dead cap penalties for teams.
 */
export function processExpiredContracts(fr: FranchiseState): void {
  if (!fr || typeof TEAMS === 'undefined') return;
  if (!fr.freeAgents) fr.freeAgents = [];
  const seasonDb = rosterDbFor(fr);

  for (const teamInfo of TEAMS) {
    if (!teamInfo || !teamInfo.abbr) continue;

    const dbTeam = seasonDb[teamInfo.abbr];
    const rosterList: RatedPlayer[] = dbTeam?.players || (dbTeam as any)?.roster;
    if (!rosterList) continue;

    // Iterate backwards across the array list to handle real-time splicing safely
    for (let i = rosterList.length - 1; i >= 0; i--) {
      const p = rosterList[i]!;

      // Target players whose contract years have reached absolute zero
      if (p.contract && p.contract.yearsRemaining === 0) {
        // Splice out of the roster bounds without applying any dead cap penalty
        rosterList.splice(i, 1);

        // Strip out the empty contract structure object
        delete (p as any).contract;

        // Append them cleanly onto the ongoing live free agent market wire
        fr.freeAgents.push(createFreeAgentFromPlayer(p));
      }
    }
  }
}


// ─── ACTIVE ROSTER CEILING ───────────────────────────────────────────────────
/** Maximum active roster spots (NFL regulation). */
export const ACTIVE_ROSTER_CAP = 53;

/** 
 * Sign a free-agent into a team. Handles user limits, CPU choices, and contract processing.
 * Returns:
 *   true         — signing succeeded
 *   'cap'        — signing team over salary cap
 *   'roster_full'— user team is at the 53-man active roster limit
 *
 * @param autoCutLowest When true and roster is full, automatically release the
 *   lowest-overall player on the roster to make room (engine fallback mode).
 */
export function signFreeAgent(
  fr: FranchiseState,
  faIdx: number,
  teamIdx: number,
  autoCutLowest = false,
): boolean | 'cap' | 'roster_full' {
  // 1. Structural Protection Guards
  if (!fr) return false;
  const fa = fr.freeAgents?.[faIdx];
  if (!fa || fa.signed) return false;

  const team = TEAMS[teamIdx];
  if (!team) return false;

  // Cap preflight is deliberately the first stateful guard. The cost and
  // top-22 snapshot are read-only, so an over-cap attempt cannot initialize
  // culture maps, repair a player, spend budget, or mark the FA signed.
  const effectiveCost = effectiveFreeAgentCost(fr, fa, teamIdx);
  const remaining = capSpaceRemaining(fr, teamIdx);
  if (teamIdx === fr.userTeamIdx) {
    if (remaining < effectiveCost) return 'cap';
  } else {
    const cpuRosterUrgencyFactor = fa.player.ovr > 80 ? 0.95 : 1.05;
    if (remaining * cpuRosterUrgencyFactor < effectiveCost) return false;
  }

  normalizePlayerCulture(fr);

  // Schema validation remains before roster/ledger mutations, but after the
  // cap preflight so malformed/over-cap calls are both side-effect free.
  if (!validatePlayerSlot(fa.player as Partial<RatedPlayer>, 'signFreeAgent:pre')) {
    console.warn('[signFreeAgent] Rejected malformed player before any mutations:', fa.player);
    return false;
  }
  const cultureFit = resolvePlayerChemistryEffects(fr, fa.player, team.abbr, {
    isFreeAgent: true, targetTeamIdx: teamIdx, event: 'signing',
  });

  // 4. Active Roster Ceiling — 53-man limit enforcement
  const destDb = rosterDbFor(fr)[team.abbr];
  if (destDb && destDb.players.length >= ACTIVE_ROSTER_CAP) {
    if (teamIdx !== fr.userTeamIdx) return false; // CPU skips overfull rosters silently

    if (!autoCutLowest) return 'roster_full'; // Signal UI to show cut-down prompt

    // Engine fallback: auto-cut the lowest-rated player (excluding starters by position)
    const sorted = [...destDb.players].sort((a, b) => (a.ovr ?? 60) - (b.ovr ?? 60));
    const cutPlayer = sorted[0];
    if (cutPlayer) {
      const cutIdx = destDb.players.findIndex(p => p.num === cutPlayer.num && p.pos === cutPlayer.pos);
      if (cutIdx >= 0) {
        console.log(
          `[FA AUTO-CUT] Released ${cutPlayer.name} (${cutPlayer.pos}, OVR ${cutPlayer.ovr}) from ${team.abbr} to make room.`
        );
        destDb.players.splice(cutIdx, 1);
        // Clean out of signings ledger if they were a prior FA signing
        if (fr.signings?.[team.abbr]) {
          const sIdx = fr.signings[team.abbr]!.findIndex(p => p.num === cutPlayer.num && p.pos === cutPlayer.pos);
          if (sIdx >= 0) fr.signings[team.abbr]!.splice(sIdx, 1);
        }
        pushFeed(fr, `✂️ ${cutPlayer.name} (${cutPlayer.pos}) released to make room on the active roster.`);
      }
    }
  }

  // 5. Duplicate Player ID Validation — block ghost duplicates across all 32 rosters
  //    If the exact same name+pos+num combo already exists on another team, reassign number.
  if (destDb) {
    const nameKey = fa.player.name.toLowerCase();
    let isDuplicate = false;
    for (const [abbr, db] of Object.entries(rosterDbFor(fr))) {
      if (abbr === team.abbr) continue;
      if (db.players.some(p => p.name.toLowerCase() === nameKey && p.pos === fa.player.pos)) {
        isDuplicate = true;
        break;
      }
    }
    if (isDuplicate) {
      // Reassign jersey number to prevent roster keying collision
      const usedNums = new Set<number>(destDb.players.map(p => p.num));
      let newNum = ri(1, 99);
      for (let t = 0; t < 50 && usedNums.has(newNum); t++) newNum = ri(1, 99);
      if (usedNums.has(newNum)) { for (let n = 1; n <= 99; n++) { if (!usedNums.has(n)) { newNum = n; break; } } }
      fa.player.num = newNum;
    }
  }

  if (teamIdx !== fr.userTeamIdx) {
    if (!fr.capHits) fr.capHits = {};
    fr.capHits[team.abbr] = (fr.capHits[team.abbr] ?? 60) + effectiveCost;
  }

  // 6. Owner Mode Financial Auditing
  if (fr.budget !== undefined && teamIdx === fr.userTeamIdx) {
    fr.budget = Math.max(0, fr.budget - effectiveCost);
  }

  // 7. Contract Execution — bind player to team identity
  fa.signed = true;
  fa.signedTeamIdx = teamIdx;

  // Explicitly tag team ownership on the player data model
  (fa.player as any).teamId   = team.abbr;
  (fa.player as any).teamOwner = `${team.city} ${team.name}`;

  // 8. Initialize signing ledger if missing
  if (!fr.signings) fr.signings = {};
  if (!fr.signings[team.abbr]) fr.signings[team.abbr] = [];

  if (destDb) {
    // Guarantee unique jersey number on destination roster before pushing
    const used = new Set<number>(destDb.players.map(p => p.num));
    if (used.has(fa.player.num)) {
      let num = ri(1, 99);
      for (let tries = 0; tries < 50 && used.has(num); tries++) num = ri(1, 99);
      if (used.has(num)) { for (let n = 1; n <= 99; n++) { if (!used.has(n)) { num = n; break; } } }
      fa.player.num = num;
    }
    // Validate schema (fills any remaining defaults, warns on rating gaps)
    const _signErrs = validateRatedPlayer(fa.player as Partial<RatedPlayer>, destDb.players.map(p => p.num));
    if (_signErrs.length) console.warn('[signFreeAgent] validateRatedPlayer warnings:', _signErrs);
    // Push player into live roster DB — appears in roster screen, depth chart, and gameplay
    destDb.players.push(fa.player);
  }

  // Append to signing ledger (cap-hit tracking + "Your Signings" feed panel)
  fr.signings[team.abbr]!.push(fa.player);
  const signedKey = culturePlayerKey(team.abbr, fa.player);
  fr.playerMorale![signedKey] = Math.round(CULTURE_CLAMP(
    (fr.playerMorale![signedKey] ?? 70) + CULTURE_CLAMP((cultureFit.freeAgentFit - 50) / 12, -4, 4),
    25, 100,
  ));

  // 9. Splice player completely out of freeAgents pool — prevents ghost entries and stale UI rows.
  //    Use object-reference indexOf so the splice is index-safe even if earlier entries shifted.
  const spliceIdx = fr.freeAgents.indexOf(fa);
  if (spliceIdx >= 0) fr.freeAgents.splice(spliceIdx, 1);

  // 10. Structured console transaction log (player ID, team ID, cap hit, salary)
  const capAfterSigning = Math.round(capSpaceRemaining(fr));
  console.log(
    `[FA SIGNING] Player: "${fa.player.name}" | ID: ${fa.player.pos}#${fa.player.num}` +
    ` | Team: ${team.abbr} (idx:${teamIdx}) | OVR: ${fa.player.ovr}` +
    ` | Cap Hit: ${effectiveCost}M/yr | Cap Remaining: ${capAfterSigning}M` +
    ` | Contract: ${fa.demandedYears}yr | Market Interest: ${fa.marketInterest}% | Culture Fit: ${cultureFit.freeAgentFit}%`
  );

  // 11. News Feed
  const statusPrefix = teamIdx === fr.userTeamIdx ? '✅' : '🤖 [CPU]';
  pushFeed(fr, `${statusPrefix} Signed ${fa.player.name} (${fa.player.pos}, OVR ${fa.player.ovr}) — ${effectiveCost}M/yr | ${cultureFit.freeAgentFit}% culture fit | Cap: ${capAfterSigning}M left`);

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
    pushRichFeed(fr, {
      type: 'award',
      headline: `🏆 ${award.toUpperCase()}: ${row.name} (${row.pos}, ${row.abbr})`,
      body: `${row.name} takes home the ${fr.season} ${award} — ${statLine}.`,
      playerTags: [{ name: row.name, abbr: row.abbr, pos: row.pos }],
      teamTag: row.abbr, icon: '🏆', week: fr.week, season: fr.season,
    });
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
    .filter(r => ['LE','RE','DT','EDGE','MLB','OLB','CB','FS','SS'].includes(r.pos))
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
      const db  = rosterDbFor(fr)[r.abbr];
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
    .filter(r => ['LE','RE','DT','EDGE','MLB','OLB','CB','FS','SS'].includes(r.pos))
    .map(r => {
      const db  = rosterDbFor(fr)[r.abbr];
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
          sharedIdentity: signed?.sharedIdentity,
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
        best = { label: cat.label, stat: cat.stat, playerName, teamAbbr: abbr, season: fr.season, recordType: 'SINGLE_SEASON', value: v };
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

// ── Stadium Climate System ────────────────────────────────────────────────────
/** Climate zone for each team's home stadium.
 *  'dome'     → always Clear (climate-controlled)
 *  'cold'     → snow-prone in late season (BUF, GB, CHI, CLE, PIT, NEP, etc.)
 *  'cool'     → rainy, rarely snows (SEA, SF Bay, Carolina)
 *  'temperate'→ moderate rain chance mid/late season (PHI, WAS, KC, CIN, TEN)
 *  'warm'     → mostly clear, brief early-season rain (MIA, JAX, TAM)
 *  'thin_air' → always Thin Air (Denver altitude)
 */
export type ClimateZone = 'dome' | 'cold' | 'cool' | 'temperate' | 'warm' | 'thin_air';

export const STADIUM_CLIMATE: Record<string, ClimateZone> = {
  // AFC East
  BUF: 'cold',      MIA: 'warm',       NEP: 'cold',      NYA: 'cold',
  // AFC North
  BAL: 'cold',      CIN: 'temperate',  CLE: 'cold',      PIT: 'cold',
  // AFC South
  HOU: 'dome',      IND: 'dome',       JAX: 'warm',      TEN: 'temperate',
  // AFC West
  DEN: 'thin_air',  KCM: 'temperate',  LVR: 'dome',      LAS: 'dome',
  // NFC East
  DAL: 'dome',      NYE: 'cold',       PHI: 'temperate', WAS: 'temperate',
  // NFC North
  CHI: 'cold',      DET: 'dome',       GBP: 'cold',      MIN: 'dome',
  // NFC South
  ATL: 'dome',      CAP: 'cool',       NOS: 'dome',      TAM: 'warm',
  // NFC West
  ARC: 'dome',      LAR: 'dome',       SF4: 'cool',      SEA: 'cool',
};

/**
 * Sample a default weather condition for a home team + franchise week.
 * Returns one of: 'Clear' | 'Rain' | 'Snow' | 'Thin Air'.
 * Dome teams always return 'Clear'. Denver always returns 'Thin Air'.
 * Other climates use a week-based probability table.
 *
 * @param homeAbbr  Team abbreviation of the home team.
 * @param week      Franchise week (1–22). Use 9 as a neutral default for quick play.
 */
export function sampleClimateWeather(homeAbbr: string, week: number): string {
  const zone: ClimateZone = STADIUM_CLIMATE[homeAbbr] ?? 'temperate';

  if (zone === 'dome')     return 'Clear';
  if (zone === 'thin_air') return 'Thin Air';

  // Phase of season: 0=Sep(wk1-4), 1=Oct(5-8), 2=Nov(9-12), 3=Dec(5-18), 4=Jan/playoffs(19+)
  const phase = week <= 4 ? 0 : week <= 8 ? 1 : week <= 12 ? 2 : week <= 18 ? 3 : 4;
  const r = Math.random();

  // Each row: [clearThreshold, rainThreshold] — snow fills the rest to 1.0
  if (zone === 'cold') {
    const t = [[0.92, 0.98], [0.75, 0.88], [0.52, 0.68], [0.38, 0.53], [0.28, 0.43]][phase]!;
    return r < t[0] ? 'Clear' : r < t[1] ? 'Rain' : 'Snow';
  }
  if (zone === 'cool') {
    // Pacific NW / Bay Area: lots of rain, almost never snows
    const t = [[0.82, 0.97], [0.62, 0.93], [0.45, 0.88], [0.35, 0.83], [0.30, 0.80]][phase]!;
    return r < t[0] ? 'Clear' : r < t[1] ? 'Rain' : 'Snow';
  }
  if (zone === 'temperate') {
    const t = [[0.88, 0.97], [0.80, 0.93], [0.66, 0.88], [0.56, 0.82], [0.50, 0.78]][phase]!;
    return r < t[0] ? 'Clear' : r < t[1] ? 'Rain' : 'Snow';
  }
  if (zone === 'warm') {
    // Miami, JAX, Tampa: mostly clear year-round; slight early-season rain chance
    const t = [[0.78, 1.00], [0.88, 1.00], [0.93, 1.00], [0.95, 1.00], [0.95, 1.00]][phase]!;
    return r < t[0] ? 'Clear' : 'Rain';
  }
  return 'Clear';
}

/**
 * Classic rivalry pairs — generate extra variance (±8 pts) when matched.
 * Keyed on the current fictional team abbreviations (see teams.ts). These
 * must be updated in lockstep with any future team abbreviation rename —
 * a stale abbreviation here silently drops that pair's rivalry treatment
 * (extra variance, "RIVALRY NIGHT" broadcast framing) with no type error.
 */
const RIVALRY_PAIRS = new Set([
  'NEP|NYA','NYA|NEP','NEP|MIA','MIA|NEP','NEP|BUF','BUF|NEP',
  'BAL|PIT','PIT|BAL','CLE|PIT','PIT|CLE','CIN|BAL','BAL|CIN',
  'CLE|CIN','CIN|CLE','CLE|BAL','BAL|CLE',
  'KCM|LVR','LVR|KCM','KCM|LAS','LAS|KCM','LVR|LAS','LAS|LVR',
  'PHI|DAL','DAL|PHI','NYE|DAL','DAL|NYE','PHI|NYE','NYE|PHI',
  'NYA|NYE','NYE|NYA',
  'GBP|CHI','CHI|GBP','GBP|MIN','MIN|GBP','CHI|MIN','MIN|CHI',
  'SF4|SEA','SEA|SF4','LAR|SF4','SF4|LAR','SEA|LAR','LAR|SEA',
  'NOS|ATL','ATL|NOS','TAM|NOS','NOS|TAM',
  'DEN|KCM','KCM|DEN','HOU|IND','IND|HOU',
]);

export function isRivalGame(homeAbbr: string, awayAbbr: string): boolean {
  return RIVALRY_PAIRS.has(`${homeAbbr}|${awayAbbr}`);
}

export function rivalryMatchup(homeAbbr: string, awayAbbr: string): {
  isRivalry: boolean;
  intensity: number;
  label: string;
} {
  const isRivalry = isRivalGame(homeAbbr, awayAbbr);
  return {
    isRivalry,
    intensity: isRivalry ? 0.82 : 0.18,
    label: isRivalry ? `${homeAbbr} vs ${awayAbbr} rivalry` : `${homeAbbr} vs ${awayAbbr}`,
  };
}

/**
 * Offensive composite rating.
 * QB 28% + OL 20% + WR corps 18% + RB 16% + TE 10% + coaching IQ 8%.
 * Weights sum to 1.0 → output stays in same 72–88 range as player ratings.
 */
export function teamOffRating(teamIdx: number, fr?: FranchiseState | null): number {
  const team = TEAMS[teamIdx];
  if (!team) return 72;
  const db = rosterDbFor(fr ?? undefined)[team.abbr];
  if (!db) return 72;
  // NOTE: signed FAs and drafted rookies are pushed directly into db.players
  // (see signFreeAgent/makePick), so they're already present here — do not
  // also merge fr.signings or every signing will double-count in the avg.
  const roster = db.players.slice();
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
  const db = rosterDbFor(fr ?? undefined)[team.abbr];
  if (!db) return 72;
  // NOTE: see teamOffRating — signings/draft picks already live in db.players.
  const roster = db.players.slice();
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
      grp(['MLB','OLB','EDGE'], 3) * 0.20 +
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
export function staffAssignmentsForTeam(
  fr: FranchiseState | null | undefined,
  teamAbbr: string,
): StaffAssignments {
  // Only the active franchise team can have custom persisted staff. Opponents
  // receive neutral complete defaults, which keeps quick-play and old saves
  // deterministic without inventing staff data in the save.
  if (fr && TEAMS[fr.userTeamIdx]?.abbr === teamAbbr) {
    fr.staffAssignments = normalizeStaffAssignments(fr.staffAssignments, teamAbbr, fr.staffProfile);
    return fr.staffAssignments;
  }
  return normalizeStaffAssignments(undefined, teamAbbr);
}

const SIMULATED_DRIVES_PER_TEAM = 10;

export interface SimulatedTeamScoringLines {
  touchdowns: number;
  fieldGoals: number;
  extraPoints?: number;
}

function simulatedDriveHash(seed: number, teamIdx: number, driveIdx: number, salt: number): number {
  let value = (
    seed ^
    Math.imul(teamIdx + 1, 0x9e3779b1) ^
    Math.imul(driveIdx + 1, 0x85ebca6b) ^
    salt
  ) >>> 0;
  value ^= value >>> 16;
  value = Math.imul(value, 0x7feb352d);
  value ^= value >>> 15;
  value = Math.imul(value, 0x846ca68b);
  value ^= value >>> 16;
  return value >>> 0;
}

/**
 * Build a bounded, score-reconciling drive record without consuming RNG.
 *
 * When available, player scoring lines determine touchdown, extra-point, and
 * field-goal drives; any scorebook remainder stays an explicit other score.
 * Callers without game logs get a deterministic score-only approximation.
 * Saved drive facts are the source for third-down, red-zone, and explosive-play
 * recaps; this summary never feeds back into a game's result.
 */
export function buildSimulatedDriveSummary(
  homeIdx: number,
  awayIdx: number,
  homeScore: number,
  awayScore: number,
  week: number,
  season: number,
  scoringLines?: Partial<Record<'home' | 'away', SimulatedTeamScoringLines>>,
): SimulatedDriveSummary[] {
  const seed = (
    Math.imul(season | 0, 0x27d4eb2d) ^
    Math.imul(week | 0, 0x165667b1) ^
    Math.imul(homeIdx + 1, 0x9e3779b1) ^
    Math.imul(awayIdx + 1, 0x85ebca6b) ^
    Math.imul(Math.max(0, Math.floor(homeScore)), 0xc2b2ae35) ^
    Math.imul(Math.max(0, Math.floor(awayScore)), 0x7feb352d)
  ) >>> 0;

  const buildTeamDrives = (
    team: 'home' | 'away',
    teamIdx: number,
    score: number,
  ): SimulatedDriveSummary[] => {
    const pointsByDrive = Array.from({ length: SIMULATED_DRIVES_PER_TEAM }, () => 0);
    const resultByDrive: Array<SimulatedDriveSummary['result'] | undefined> =
      Array.from({ length: SIMULATED_DRIVES_PER_TEAM }, () => undefined);
    const safeScore = Math.max(0, Math.floor(Number.isFinite(score) ? score : 0));
    const rotation = simulatedDriveHash(seed, teamIdx, 0, 0x51ed270b) % SIMULATED_DRIVES_PER_TEAM;
    const loggedScoring = scoringLines?.[team];
    if (loggedScoring) {
      const maxTouchdowns = Math.min(
        SIMULATED_DRIVES_PER_TEAM,
        Math.max(0, Math.floor(loggedScoring.touchdowns || 0)),
        Math.floor(safeScore / 6),
      );
      const maxFieldGoals = Math.min(
        SIMULATED_DRIVES_PER_TEAM,
        Math.max(0, Math.floor(loggedScoring.fieldGoals || 0)),
        Math.floor(safeScore / 3),
      );
      const maxExtraPoints = Math.max(0, Math.floor(loggedScoring.extraPoints || 0));
      let best: { touchdowns: number; fieldGoals: number; extraPoints: number; points: number; omitted: number } | null = null;

      // Keep only logged scoring events that fit the scoreboard. Any remaining
      // points stay explicit as other_score rather than becoming invented TDs
      // or field goals.
      for (let touchdowns = 0; touchdowns <= maxTouchdowns; touchdowns++) {
        for (let fieldGoals = 0; fieldGoals <= maxFieldGoals; fieldGoals++) {
          for (let extraPoints = 0; extraPoints <= Math.min(touchdowns, maxExtraPoints); extraPoints++) {
            const points = touchdowns * 6 + fieldGoals * 3 + extraPoints;
            const remainingPoints = safeScore - points;
            if (remainingPoints < 0) continue;
            const scoringDrives = touchdowns + fieldGoals + (remainingPoints > 0 ? 1 : 0);
            if (scoringDrives > SIMULATED_DRIVES_PER_TEAM) continue;
            const omitted =
              (Math.max(0, Math.floor(loggedScoring.touchdowns || 0)) - touchdowns) +
              (Math.max(0, Math.floor(loggedScoring.fieldGoals || 0)) - fieldGoals) +
              (Math.max(0, Math.floor(loggedScoring.extraPoints || 0)) - extraPoints);
            if (
              !best ||
              omitted < best.omitted ||
              (omitted === best.omitted && points > best.points) ||
              (omitted === best.omitted && points === best.points && touchdowns > best.touchdowns)
            ) {
              best = { touchdowns, fieldGoals, extraPoints, points, omitted };
            }
          }
        }
      }

      const scoringEvents: Array<{ points: number; result: SimulatedDriveSummary['result'] }> = [];
      if (best) {
        for (let i = 0; i < best.touchdowns; i++) {
          scoringEvents.push({
            points: 6 + (i < best.extraPoints ? 1 : 0),
            result: 'touchdown',
          });
        }
        for (let i = 0; i < best.fieldGoals; i++) {
          scoringEvents.push({ points: 3, result: 'field_goal' });
        }
        const unaccountedPoints = safeScore - best.points;
        if (unaccountedPoints > 0) scoringEvents.push({ points: unaccountedPoints, result: 'other_score' });
      }
      scoringEvents.forEach((event, eventIdx) => {
        const spread = Math.floor((eventIdx * SIMULATED_DRIVES_PER_TEAM) / Math.max(1, scoringEvents.length));
        const driveIdx = (rotation + spread) % SIMULATED_DRIVES_PER_TEAM;
        pointsByDrive[driveIdx] = event.points;
        resultByDrive[driveIdx] = event.result;
      });
    } else {
      // Callers without a generated box score retain a deterministic,
      // score-only approximation.
      const scoringChunks: number[] = [];
      let remaining = safeScore;
      while (remaining > 0) {
        const points = remaining >= 7 ? 7 : remaining >= 3 ? 3 : remaining >= 2 ? 2 : 1;
        scoringChunks.push(points);
        remaining -= points;
      }
      scoringChunks.forEach((points, chunkIdx) => {
        const spread = Math.floor((chunkIdx * SIMULATED_DRIVES_PER_TEAM) / Math.max(1, scoringChunks.length));
        const driveIdx = (rotation + spread) % SIMULATED_DRIVES_PER_TEAM;
        pointsByDrive[driveIdx] = (pointsByDrive[driveIdx] ?? 0) + points;
        resultByDrive[driveIdx] = (pointsByDrive[driveIdx] ?? 0) >= 7
          ? 'touchdown'
          : pointsByDrive[driveIdx] === 3
            ? 'field_goal'
            : 'other_score';
      });
    }

    return pointsByDrive.map((points, driveIdx) => {
      const hash = simulatedDriveHash(seed, teamIdx, driveIdx, 0x3c6ef372);
      const plays = 4 + (hash % 9);
      const thirdDownAttempts = 1 + ((hash >>> 4) % 3);
      const result: SimulatedDriveSummary['result'] = resultByDrive[driveIdx] ?? (points >= 7
        ? 'touchdown'
        : points === 3
          ? 'field_goal'
          : points > 0
            ? 'other_score'
            : 'punt');
      const thirdDownStop = result === 'punt' && (hash % 4 !== 0);
      const thirdDownConversions = thirdDownStop
        ? Math.max(0, thirdDownAttempts - 1)
        : Math.min(thirdDownAttempts, (hash >>> 7) % (thirdDownAttempts + 1));
      const redZoneTrip = result === 'touchdown' ||
        result === 'field_goal' ||
        (result === 'punt' && simulatedDriveHash(seed, teamIdx, driveIdx, 0x1b873593) % 5 === 0);
      const redZoneOutcome: SimulatedDriveSummary['redZoneOutcome'] =
        result === 'touchdown' ? 'touchdown'
          : result === 'field_goal' ? 'field_goal'
            : result === 'punt' && redZoneTrip ? 'stop'
              : undefined;
      const explosivePlay = hash % 5 === 0
        ? {
            play: 1 + ((hash >>> 10) % plays),
            yards: 15 + ((hash >>> 19) % 26),
          }
        : undefined;

      return {
        team,
        drive: driveIdx + 1,
        quarter: Math.min(4, 1 + Math.floor((driveIdx * 4) / SIMULATED_DRIVES_PER_TEAM)) as 1 | 2 | 3 | 4,
        plays,
        points,
        result,
        thirdDownAttempts,
        thirdDownConversions,
        thirdDownStop,
        redZoneTrip,
        ...(redZoneOutcome ? { redZoneOutcome } : {}),
        ...(explosivePlay ? { explosivePlay } : {}),
      };
    });
  };

  const homeDrives = buildTeamDrives('home', homeIdx, homeScore);
  const awayDrives = buildTeamDrives('away', awayIdx, awayScore);
  const summary: SimulatedDriveSummary[] = [];
  for (let driveIdx = 0; driveIdx < SIMULATED_DRIVES_PER_TEAM; driveIdx++) {
    summary.push(homeDrives[driveIdx]!, awayDrives[driveIdx]!);
  }
  return summary;
}

export function simGame(
  homeIdx: number,
  awayIdx: number,
  fr?: FranchiseState | null,
): { homeScore: number; awayScore: number; weatherTag?: string; driveSummary: SimulatedDriveSummary[] } {
  const homeAbbr = TEAMS[homeIdx]?.abbr ?? '';
  const awayAbbr = TEAMS[awayIdx]?.abbr ?? '';
  const eraProfile = getEraYearProfile(fr?.eraId ?? 'modern', fr?.season ?? 2026);

  // A simulated matchup counts as a played game for each healthy starter.
  if (fr) {
    for (const abbr of new Set([homeAbbr, awayAbbr])) {
      applyGameFatigue(fr, abbr);
    }
  }

  // ── 1. Split OFF / DEF composites ─────────────────────────────────────
  const homeStaff = resolveStaffEffects(staffAssignmentsForTeam(fr, homeAbbr));
  const awayStaff = resolveStaffEffects(staffAssignmentsForTeam(fr, awayAbbr));
  // Staff domains are applied exactly once here: OC play calling shapes
  // offense, while HC/DC adjustment quality shapes defense. Existing roster
  // coaching ratings remain part of the composite and are not re-added.
  const homeOff = teamOffRating(homeIdx, fr) * homeStaff.playCalling;
  const homeDef = teamDefRating(homeIdx, fr) * homeStaff.adjustments;
  const awayOff = teamOffRating(awayIdx, fr) * awayStaff.playCalling;
  const awayDef = teamDefRating(awayIdx, fr) * awayStaff.adjustments;

  // ── 2. QB game-management IQ (AWR attribute) ──────────────────────────
  const unavailableKeys = fr ? unavailablePlayerKeys(fr) : [];
  const homeQB = homeAbbr ? getStarter(homeAbbr, 'QB', unavailableKeys) : null;
  const awayQB = awayAbbr ? getStarter(awayAbbr, 'QB', unavailableKeys) : null;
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

  // Weather — dome teams are shielded; other teams use climate-weighted probabilities
  const homeIsDome = DOME_TEAMS.has(homeAbbr) || STADIUM_CLIMATE[homeAbbr] === 'dome';
  let homePassW = 1.0, awayPassW = 1.0;
  let homeRushW = 1.0, awayRushW = 1.0;
  let weatherTag = '';
  if (!homeIsDome) {
    const simWeek = fr ? fr.week : 9;
    const wx = sampleClimateWeather(homeAbbr, simWeek);
    if (wx === 'Rain')     { homePassW = awayPassW = 0.88; homeRushW = awayRushW = 1.06; weatherTag = '🌧️'; }
    else if (wx === 'Snow') { homePassW = awayPassW = 0.84; homeRushW = awayRushW = 1.06; weatherTag = '❄️'; }
    else {
      // Thin Air / wind: pass penalty, no rush bonus
      if (wx === 'Thin Air') { homePassW = awayPassW = 0.80; weatherTag = '💨'; }
    }
  }

  // Playoffs: defenses tighten → scoring ~4% lower
  const rules = fr ? franchiseSeasonRules(fr.season, fr.eraId) : franchiseSeasonRules();
  const isPlayoff = fr ? fr.week >= rules.playoffStartWeek : false;
  const isSB      = fr ? fr.week === rules.playoffStartWeek + 3 : false;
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
    baseHome * homeIQ * homeStreakMod * homePassW * playoffMod * sbMod * (0.97 + homeStaff.specialTeams * 0.03) + hVar,
  ));
  let awayScore = Math.max(0, Math.round(
    baseAway * awayIQ * awayStreakMod * awayPassW * playoffMod * sbMod * (0.97 + awayStaff.specialTeams * 0.03) + aVar,
  ));

  // ── 5. Random events ──────────────────────────────────────────────────
  if (fr) {
    // Overtime — ~11% of close contests
    if (homeScore === awayScore || (Math.abs(homeScore - awayScore) <= 3 && Math.random() < 0.28)) {
      if (homeScore === awayScore) {
        const firstTeam: OvertimeTeamSide = Math.random() < 0.52 ? 'home' : 'away';
        const firstPoints: Exclude<OvertimePoints, 0> = Math.random() < 0.60 ? 3 : 6;
        let secondPoints: OvertimePoints = 0;
        if (!eraProfile.era.ruleFlags.suddenDeathOT && firstPoints === 3) {
          const replyRoll = Math.random();
          secondPoints = replyRoll < 0.22 ? 6 : replyRoll < 0.56 ? 3 : 0;
        }
        const fallbackWinner: OvertimeTeamSide = Math.random() < 0.52 ? 'home' : 'away';
        const overtime = resolveFranchiseOvertimeScore({
          homeScore,
          awayScore,
          profile: eraProfile,
          firstTeam,
          firstPoints,
          secondPoints,
          fallbackWinner,
        });
        homeScore = overtime.homeScore;
        awayScore = overtime.awayScore;
        const winN = TEAMS[overtime.winner === 'home' ? homeIdx : awayIdx]?.abbr ?? '';
        pushRichFeed(fr, {
          type: 'game_result',
          headline: `⏱️ OT — ${winN} wins ${homeScore}-${awayScore}`,
          body: `${winN} won in overtime, ${homeAbbr} ${homeScore} - ${awayAbbr} ${awayScore}, in Week ${fr.week}.`,
          icon: '⏱️', week: fr.week, season: fr.season, teamTag: winN,
        });
      }
    }

    // Ejection / 1-game suspension (0.8%)
    if (Math.random() < 0.008) {
      const ejAbbr = Math.random() < 0.5 ? homeAbbr : awayAbbr;
      const ejOpp  = ejAbbr === homeAbbr ? awayAbbr : homeAbbr;
      const ejDb   = rosterDbFor(fr)[ejAbbr];
      if (ejDb) {
        const cands = ejDb.players.filter(p =>
          (['LE','RE','DT','EDGE','OLB','MLB','CB'] as string[]).includes(p.pos));
        const ejP = cands.length ? cands[Math.floor(Math.random() * cands.length)] : null;
        if (ejP) {
          const ejKey = `${ejAbbr}|${ejP.num}|${ejP.pos}`;
          if (!fr.injuries) fr.injuries = [];
          if (!fr.injuries.some(i => i.playerKey === ejKey)) {
            fr.injuries.push({
              playerKey: ejKey, weeksOut: 1, severity: 'minor', description: 'Ejected',
              cause: 'game', week: fr.week, season: fr.season, opponent: ejOpp,
            });
            pushRichFeed(fr, {
              type: 'injury',
              headline: `🟥 EJECTED: ${ejP.name} (${ejP.pos}, ${ejAbbr}) — 1-game suspension`,
              body: `${ejP.name} was ejected during Week ${fr.week}'s game vs. ${ejOpp} and will serve a 1-game suspension.`,
              icon: '🟥', week: fr.week, season: fr.season, teamTag: ejAbbr,
              playerTags: [{ name: ejP.name, abbr: ejAbbr, pos: ejP.pos }],
            });
          }
        }
      }
    }

    // Walk-off FG (6% chance on a 3-pt finish) — tied to the real final margin, unlike
    // the old "flag storm"/"historic performance" rolls (removed: they fired regardless
    // of what actually happened in the sim and had zero connection to real gameplay).
    if (Math.abs(homeScore - awayScore) === 3 && Math.random() < 0.06) {
      const wN = homeScore > awayScore ? homeAbbr : awayAbbr;
      pushRichFeed(fr, {
        type: 'game_result',
        headline: `🎯 WALK-OFF FG — ${wN} kicks the winner as time expires!`,
        body: `${wN} won it as time expired, ${homeAbbr} ${homeScore} - ${awayAbbr} ${awayScore}, in Week ${fr.week}.`,
        icon: '🎯', week: fr.week, season: fr.season, teamTag: wN,
      });
    }
    // Real score/box-score-driven recaps (blowout/upset/nail-biter, standout & quiet
    // performances, weather) are generated in generateGameRecap() once player game
    // logs exist for this game — see simWeek()/simPlayoffWeek().
  }


  // ── 6. High-IQ Injury Simulation & Roll System ─────────────────────────
  if (fr) {
    if (!fr.injuries) fr.injuries = [];

    // Realistic positional risk tables reflecting snap counts and collision volume
    const POS_RISK: Partial<Record<Position, number>> = {
      QB: 0.016, RB: 0.048, WR: 0.026, TE: 0.022,
      LT: 0.019, LG: 0.017, C: 0.016, RG: 0.017, RT: 0.019,
      LE: 0.031, DT: 0.028, RE: 0.031,
      MLB: 0.036, OLB: 0.033, EDGE: 0.036,
      CB: 0.027, FS: 0.029, SS: 0.031,
    };

    // Immersive medical descriptions based on injury severity blocks
    const MINOR_INJURIES = ['Sprained Ankle', 'Bruised Ribs', 'Hamstring Tightness', 'Pulled Groin', 'Strained Calf'];
    const MAJOR_INJURIES = ['Torn Meniscus', 'Broken Collarbone', 'High Ankle Sprain', 'Separated Shoulder', 'Concussion Protocol'];
    const CRITICAL_INJURIES = ['ACL Tear', 'Achilles Rupture', 'Pectoral Tear', 'Broken Leg'];

    // Realistic recovery windows keyed by the specific injury name — a torn ACL
    // ends a season (25 weeks), while a sprained ankle is a week or two.
    const INJURY_DURATIONS: Record<string, [number, number]> = {
      'Sprained Ankle': [1, 1], 'Bruised Ribs': [1, 2], 'Hamstring Tightness': [1, 2], 'Pulled Groin': [1, 2], 'Strained Calf': [1, 1],
      'Torn Meniscus': [3, 5], 'Broken Collarbone': [4, 6], 'High Ankle Sprain': [3, 4], 'Separated Shoulder': [3, 5], 'Concussion Protocol': [1, 2],
      'Pectoral Tear': [8, 10], 'Broken Leg': [10, 12], 'Achilles Rupture': [20, 22], 'ACL Tear': [25, 25],
    };
    const injuryWeeksOut = (name: string, fallbackLo: number, fallbackHi: number): number => {
      const [lo, hi] = INJURY_DURATIONS[name] ?? [fallbackLo, fallbackHi];
      return lo + Math.floor(Math.random() * (hi - lo + 1));
    };

    const checkTeam = (abbr: string) => {
      // Build a set of unique player keys currently flagged as inactive
      const injuredKeys = new Set((fr.injuries ?? []).map(i => i.playerKey));
      const unavailableKeys = [
        ...injuredKeys,
        ...(fr.irSlots ?? []).map(i => i.playerKey),
      ];

      for (const pos of Object.keys(POS_RISK) as Position[]) {
        const starter = getStarter(abbr, pos, unavailableKeys);
        if (!starter) continue;

        const baseRisk = POS_RISK[pos] ?? 0.020;

        // Safely extract durability/injury rating without explicit raw 'as any' casting shifts
        const injuryResilience = starter.inj ?? 70;

        // Calculate dynamic resilience multiplier: higher rating reduces risk substantially
        const durMult = Math.max(0.55, 1.30 - injuryResilience / 90);

        // Run randomized threshold evaluation check
        const staffRisk = resolveStaffEffects(staffAssignmentsForTeam(fr, abbr), starter.pos).injuryRisk;
        if (Math.random() >= baseRisk * durMult * staffRisk) continue;

        const pk = `${abbr}|${starter.num}|${starter.pos}`;
        if (injuredKeys.has(pk)) continue;

        const severityRoll = Math.random();
        let severity: 'minor' | 'major' | 'critical' | 'season_ending' | 'Torn ACL'
        let weeksOut = 1;
        let injuryName = '';

        // Context-aware allocation sorting weeks out by historical recovery baselines
        if (severityRoll < 0.60) {
          severity = 'minor';
          injuryName = MINOR_INJURIES[Math.floor(Math.random() * MINOR_INJURIES.length)];
          weeksOut = injuryWeeksOut(injuryName, 1, 1);
        } else if (severityRoll < 0.92) {
          severity = 'major';
          injuryName = MAJOR_INJURIES[Math.floor(Math.random() * MAJOR_INJURIES.length)];
          weeksOut = injuryWeeksOut(injuryName, 2, 5);
        } else {
          severity = 'critical';
          injuryName = CRITICAL_INJURIES[Math.floor(Math.random() * CRITICAL_INJURIES.length)];
          weeksOut = injuryWeeksOut(injuryName, 6, 15);
        }

        const opponent = abbr === homeAbbr ? awayAbbr : homeAbbr;
        // Commit transaction safely directly into the layout active state arrays
        if (!fr.injuries) fr.injuries = []; // Guarantees the array exists inside the inner function scope
        fr.injuries.push({
          playerKey: pk,
          weeksOut,
          severity,
          description: injuryName, // Appends immersive labeling to expose on profile cards
          cause: 'game',
          week: fr.week,
          season: fr.season,
          opponent,
          statsAtInjury: { ...(fr.seasonStats?.[pk]) } as unknown as Record<string, number>,
        });

        injuredKeys.add(pk);

        // Generate narrative feed notices based on calculated impact metrics, with real
        // how/when/how-bad context (fixes the generic "adjust your lineup" placeholder).
        const dynamicEmoji = severity === 'minor' ? '🩹' : severity === 'major' ? '⚠️' : '🚨';
        const severityLabel = severity === 'minor' ? 'Minor' : severity === 'major' ? 'Major' : 'Season-Threatening';
        pushRichFeed(fr, {
          type: 'injury',
          headline: `${dynamicEmoji} INJURY UPDATE ── ${abbr} ${starter.pos} ${starter.name} suffered a ${injuryName}`,
          body: `${starter.name} (${starter.pos}, ${abbr}) suffered a ${severityLabel.toLowerCase()} injury — ${injuryName} — during Week ${fr.week}'s game vs. ${opponent}. Expected to miss ${weeksOut} week${weeksOut === 1 ? '' : 's'}.`,
          icon: dynamicEmoji,
          week: fr.week,
          season: fr.season,
          teamTag: abbr,
          playerTags: [{ name: starter.name, abbr, pos: starter.pos }],
          fantasyAdvice: severity === 'minor'
            ? 'LOW FANTASY IMPACT: Monitor practice reports before benching.'
            : 'HIGH FANTASY IMPACT: Check waiver wire for back-ups immediately.',
        });
      }
    };

    // Execute standard simulation routines across both squads
    if (homeAbbr) checkTeam(homeAbbr);
    if (awayAbbr) checkTeam(awayAbbr);
  }


  // ── 7. Validation ─────────────────────────────────────────────────────
  homeScore = Math.max(0, homeScore);
  awayScore = Math.max(0, awayScore);

  // Avoid ties (prefer rating-favorite wins by FG)
  if (homeScore === awayScore && Math.random() < 0.85) {
    const finalHomeScore = (homeOff - awayOff) >= 0 ? homeScore + 3 : homeScore;
    const finalAwayScore = (homeOff - awayOff) >= 0 ? awayScore : awayScore + 3;
    return {
      homeScore: finalHomeScore,
      awayScore: finalAwayScore,
      driveSummary: buildSimulatedDriveSummary(
        homeIdx, awayIdx, finalHomeScore, finalAwayScore, fr?.week ?? 9, fr?.season ?? 2026,
      ),
    };
  }
  if (fr) creditOwnerHomeGameRevenue(fr, homeIdx);
  return {
    homeScore,
    awayScore,
    weatherTag: weatherTag || undefined,
    driveSummary: buildSimulatedDriveSummary(
      homeIdx, awayIdx, homeScore, awayScore, fr?.week ?? 9, fr?.season ?? 2026,
    ),
  };
}

// ── Simulated game log generation ────────────────────────────────────────────
/**
 * Generate realistic per-game PlayerGameLog entries for key players on both
 * teams after a simulated matchup. Called by simWeek + simPlayoffWeek so the
 * "Game Log" tab on player cards is never empty for sim games.
 * Also exported so the playoff bracket click handler can call it directly.
 */
export function addSimGameLogs(fr: FranchiseState, m: Matchup): void {
  if (!m.played || m.homeScore === null || m.awayScore === null) return;
  if (!fr.playerGameLogs) fr.playerGameLogs = {};

  const pairs = [
    { abbr: TEAMS[m.homeIdx]?.abbr ?? '', score: m.homeScore, oppScore: m.awayScore, isHome: true,  oppIdx: m.awayIdx },
    { abbr: TEAMS[m.awayIdx]?.abbr ?? '', score: m.awayScore, oppScore: m.homeScore, isHome: false, oppIdx: m.homeIdx },
  ];

  for (const { abbr, score, oppScore, isHome, oppIdx } of pairs) {
    if (!abbr) continue;
    const oppAbbr = TEAMS[oppIdx]?.abbr ?? '???';
    const won = score > oppScore;

    const pushLog = (p: RatedPlayer, stat: Partial<SeasonStat>) => {
      const key = `${abbr}|${p.num}|${p.pos}`;
      const log: PlayerGameLog = {
        week: m.week, season: fr.season, oppAbbr, isHome, won,
        teamScore: score, oppScore,
        stat: { ...emptyStat(), games: 1, ...stat },
      };
      const existing = fr.playerGameLogs![key] ?? [];
      fr.playerGameLogs![key] = [log, ...existing].slice(0, 20);
    };

    // QB
    const qb = topAt(abbr, 'QB', fr);
    if (qb) {
      const passYds = Math.max(80, Math.round(score * 6.8 + rnd(-45, 65)));
      const passTD  = Math.max(0, Math.round(score / 11 + rnd(-0.4, 0.8)));
      const passInt = Math.max(0, Math.round(rnd(0, 1.4)));
      const rushYds = (qb.arch === 'Scrambler' || qb.arch === 'Dual Threat') ? ri(10, 55) : ri(0, 18);
      pushLog(qb, { passYds, passTD, passInt, rushYds });
    }

    // RB
    const rb = topAt(abbr, 'RB', fr);
    if (rb) {
      const rushYds = Math.max(18, Math.round(score * 2.3 + rnd(-22, 38)));
      const rushTD  = Math.max(0, Math.round(score / 21 + rnd(0, 0.9)));
      const rec     = ri(1, 4);
      const recYds  = rec * ri(5, 10);
      pushLog(rb, { rushYds, rushTD, rec, recYds });
    }

    // WR1
    const wr1 = topNAt(abbr, 'WR', 1, fr)[0];
    if (wr1) {
      const recYds = Math.max(18, Math.round(score * 2.9 + rnd(-28, 42)));
      const rec    = Math.max(2, Math.round(recYds / 14));
      const recTD  = Math.max(0, Math.round(score / 18 + rnd(0, 0.7)));
      pushLog(wr1, { rec, recYds, recTD });
    }

    // WR2 (smaller role)
    const wr2 = topNAt(abbr, 'WR', 2, fr)[1];
    if (wr2) {
      const recYds = Math.max(8, Math.round(score * 1.4 + rnd(-15, 25)));
      const rec    = Math.max(1, Math.round(recYds / 13));
      pushLog(wr2, { rec, recYds, recTD: Math.random() < 0.18 ? 1 : 0 });
    }

    // TE
    const te = topAt(abbr, 'TE', fr);
    if (te) {
      const rec    = ri(1, 5);
      const recYds = rec * ri(6, 12);
      pushLog(te, { rec, recYds, recTD: Math.random() < 0.20 ? 1 : 0 });
    }

    // Top pass rusher (DE/RE)
    const edge = topNAt(abbr, 'LE', 1, fr)[0] ?? topNAt(abbr, 'RE', 1, fr)[0];
    if (edge) {
      const sacks   = Math.random() < 0.38 ? 1 : 0;
      const tackles = ri(2, 6);
      pushLog(edge, { tackles, sacks });
    }

    // MLB / top LB
    const lb = topAt(abbr, 'MLB', fr) ?? topNAt(abbr, 'EDGE', 1, fr)[0] ?? topNAt(abbr, 'OLB', 1, fr)[0];
    if (lb) {
      const tackles = ri(5, 12);
      const ints    = Math.random() < 0.08 ? 1 : 0;
      pushLog(lb, { tackles, ints });
    }

    // Top CB
    const cb = topNAt(abbr, 'CB', 1, fr)[0];
    if (cb) {
      const tackles = ri(2, 6);
      const ints    = Math.random() < 0.15 ? 1 : 0;
      pushLog(cb, { tackles, ints });
    }
  }
}

/**
 * Builds real, box-score-driven News recap cards for a single completed game:
 * final score with an accurate storyline tag (upset / blowout / nail-biter),
 * a standout (or rookie breakout) offensive performance, a "quiet night" card
 * for a highly-rated QB who struggled in a loss, and a weather card — but only
 * when weather actually applied. Every card is derived from real sim data
 * (score, team ratings, per-player game logs); nothing here is a disconnected
 * random narrative roll. Must run AFTER generateSimPlayerGameLogs() for this
 * game so fr.playerGameLogs has this week's entries.
 */
export function generateGameRecap(fr: FranchiseState, m: Matchup, weatherTag?: string): void {
  const week = m.week, season = fr.season;
  const homeAbbr = TEAMS[m.homeIdx]?.abbr ?? '';
  const awayAbbr = TEAMS[m.awayIdx]?.abbr ?? '';
  const homeScore = m.homeScore ?? 0, awayScore = m.awayScore ?? 0;
  if (!homeAbbr || !awayAbbr) return;
  const margin = Math.abs(homeScore - awayScore);
  const winnerAbbr = homeScore >= awayScore ? homeAbbr : awayAbbr;
  const loserAbbr  = winnerAbbr === homeAbbr ? awayAbbr : homeAbbr;
  const isUserGame = m.homeIdx === fr.userTeamIdx || m.awayIdx === fr.userTeamIdx;
  const userAbbr = TEAMS[fr.userTeamIdx]?.abbr ?? '';
  const scoreLine = `${awayAbbr} ${awayScore} @ ${homeAbbr} ${homeScore}`;

  const gameLogTotals = (abbr: string) => Object.entries(fr.playerGameLogs ?? {})
    .filter(([key]) => key.startsWith(`${abbr}|`))
    .flatMap(([, entries]) => entries.filter(e => e.week === week && e.season === season))
    .reduce(
      (totals, entry) => ({
        turnovers: totals.turnovers + (entry.stat.ints ?? 0) + (entry.stat.fr ?? 0) + (entry.stat.ff ?? 0),
        sacks: totals.sacks + (entry.stat.sacks ?? 0),
      }),
      { turnovers: 0, sacks: 0 },
    );
  const homeLogTotals = gameLogTotals(homeAbbr);
  const awayLogTotals = gameLogTotals(awayAbbr);
  m.momentumMoment = resolveFranchiseMomentumMoment({
    homeScore,
    awayScore,
    homeTurnovers: homeLogTotals.turnovers,
    awayTurnovers: awayLogTotals.turnovers,
    homeSacks: homeLogTotals.sacks,
    awaySacks: awayLogTotals.sacks,
    driveSummary: m.driveSummary,
  }) ?? undefined;

  // ── Storyline headline (priority: upset > blowout > nail-biter > standard) ──
  const homeRating = teamRating(m.homeIdx, fr);
  const awayRating = teamRating(m.awayIdx, fr);
  const favoredAbbr = homeRating >= awayRating ? homeAbbr : awayAbbr;
  const isUpset = winnerAbbr !== favoredAbbr && Math.abs(homeRating - awayRating) >= 5;

  let headline: string, icon: string;
  if (isUpset) { headline = `😱 UPSET — ${winnerAbbr} shocks ${loserAbbr}: ${scoreLine}`; icon = '😱'; }
  else if (margin >= 21) { headline = `💥 BLOWOUT — ${winnerAbbr} routs ${loserAbbr}: ${scoreLine}`; icon = '💥'; }
  else if (margin <= 3) { headline = `😬 NAIL-BITER — ${winnerAbbr} edges ${loserAbbr}: ${scoreLine}`; icon = '😬'; }
  else { headline = `🏈 FINAL — ${winnerAbbr} defeat ${loserAbbr}: ${scoreLine}`; icon = '🏈'; }

  pushRichFeed(fr, {
    type: 'game_result', headline, icon, week, season, teamTag: winnerAbbr,
    body: `${scoreLine} in Week ${week}.${isUserGame ? ` (Your team's ${userAbbr === homeAbbr ? 'home' : 'road'} matchup.)` : ''}`,
  });
  if (m.momentumMoment) {
    const momentTeam = m.momentumMoment.team === 'home' ? homeAbbr : awayAbbr;
    pushRichFeed(fr, {
      type: 'game_result',
      headline: `⚡ ${m.momentumMoment.label} — ${momentTeam}`,
      icon: '⚡',
      week,
      season,
      teamTag: momentTeam,
      body: `${momentTeam} created the game's defining ${m.momentumMoment.detail}`,
    });
  }

  // ── Standout / rookie-breakout performer (best offensive game-score, either team) ──
  const logs = fr.playerGameLogs ?? {};
  type Cand = { key: string; abbr: string; num: number; pos: string; value: number; log: PlayerGameLog };
  let bestOff: Cand | null = null;
  for (const [key, entries] of Object.entries(logs)) {
    const [abbr, numStr, pos] = key.split('|');
    if (abbr !== homeAbbr && abbr !== awayAbbr) continue;
    const log = entries.find(e => e.week === week && e.season === season);
    if (!log || !pos) continue;
    const s = log.stat;
    let v = 0;
    if (pos === 'QB') v = s.passYds * 0.05 + s.passTD * 9 - s.passInt * 5 + s.rushYds * 0.04 + s.rushTD * 6;
    else if (pos === 'RB') v = s.rushYds * 0.09 + s.rushTD * 7 + s.recYds * 0.05 + s.recTD * 6;
    else if (pos === 'WR' || pos === 'TE') v = s.recYds * 0.08 + s.recTD * 7 + s.rec * 0.7;
    else continue;
    if (!bestOff || v > bestOff.value) bestOff = { key, abbr, num: parseInt(numStr!, 10), pos, value: v, log };
  }
  if (bestOff && bestOff.value >= 24) {
    const db = rosterDbFor(fr)[bestOff.abbr];
    const rp = db?.players.find(p => p.num === bestOff!.num && p.pos === bestOff!.pos);
    const name = rp?.name ?? `#${bestOff.num} ${bestOff.pos}`;
    const rookie = rp ? isPreseasonRookie(rp, season) : false;
    const s = bestOff.log.stat;
    const statLine = bestOff.pos === 'QB' ? `${s.passYds} pass yds, ${s.passTD} TD`
      : bestOff.pos === 'RB' ? `${s.rushYds} rush yds, ${s.rushTD} TD`
      : `${s.rec} rec, ${s.recYds} yds, ${s.recTD} TD`;
    const oppAbbr = bestOff.abbr === homeAbbr ? awayAbbr : homeAbbr;
    pushRichFeed(fr, {
      type: 'game_result',
      headline: rookie
        ? `🌱 ROOKIE BREAKOUT — ${name} (${bestOff.pos}, ${bestOff.abbr}) erupts vs. ${oppAbbr}`
        : `🔥 INCREDIBLE GAME — ${name} (${bestOff.pos}, ${bestOff.abbr}) torches ${oppAbbr}`,
      body: `${name} put up ${statLine} in Week ${week} vs. ${oppAbbr}.`,
      playerTags: [{ name, abbr: bestOff.abbr, pos: bestOff.pos }], teamTag: bestOff.abbr,
      icon: rookie ? '🌱' : '🔥', week, season,
    });
  }

  // ── Quiet night: a highly-rated starting QB who struggled in the loss ──
  const loserQB = getStarter(loserAbbr, 'QB');
  if (loserQB && (loserQB as RatedPlayer).ovr >= 80) {
    const qKey = `${loserAbbr}|${(loserQB as RatedPlayer).num}|QB`;
    const qLog = (logs[qKey] ?? []).find(e => e.week === week && e.season === season);
    if (qLog && qLog.stat.passYds < 175 && qLog.stat.passTD === 0) {
      pushRichFeed(fr, {
        type: 'game_result',
        headline: `📉 QUIET NIGHT — ${(loserQB as RatedPlayer).name} (QB, ${loserAbbr}) struggles in the loss`,
        body: `${(loserQB as RatedPlayer).name} managed just ${qLog.stat.passYds} pass yds and ${qLog.stat.passInt} INT as ${loserAbbr} fell to ${winnerAbbr}, Week ${week}.`,
        playerTags: [{ name: (loserQB as RatedPlayer).name, abbr: loserAbbr, pos: 'QB' }], teamTag: loserAbbr,
        icon: '📉', week, season,
      });
    }
  }

  // ── Weather — only reported when it actually applied to this game ──
  if (weatherTag) {
    pushRichFeed(fr, {
      type: 'game_result',
      headline: `${weatherTag} WEATHER — ${scoreLine} played through the elements`,
      body: `${homeAbbr}'s home game vs. ${awayAbbr} in Week ${week} was affected by weather conditions.`,
      icon: weatherTag, week, season, teamTag: homeAbbr,
    });
  }
}

/** Sim every unplayed game in a given week (regular season).
 *  Pass `skipUserTeamIdx` to leave the user's own game unplayed for them. */
export function simWeek(
  fr: FranchiseState,
  week: number,
  skipUserTeamIdx: number | null,
): Matchup[] {
  // Teams assigned this bye recover 20% of their accumulated fatigue.
  recoverByeWeekFatigue(fr, week);

  // ── Injury recovery: tick down weeks-out for all injured players each week ──
  if (fr.injuries && fr.injuries.length > 0) {
    fr.injuries = fr.injuries
      .map(i => {
        const teamAbbr = i.playerKey.split('|')[0] ?? '';
        const recovery = resolveStaffEffects(staffAssignmentsForTeam(fr, teamAbbr)).recovery;
        return { ...i, weeksOut: i.weeksOut - (recovery >= 1.15 ? 2 : 1) };
      })
      .filter(i => i.weeksOut > 0);
  }
  const played: Matchup[] = [];
  for (const m of fr.schedule) {
    if (m.week !== week || m.played) continue;
    if (skipUserTeamIdx !== null && (m.homeIdx === skipUserTeamIdx || m.awayIdx === skipUserTeamIdx)) continue;
    const { homeScore, awayScore, weatherTag, driveSummary } = simGame(m.homeIdx, m.awayIdx, fr);
    m.homeScore = homeScore;
    m.awayScore = awayScore;
    m.played = true;
    m.driveSummary = driveSummary;
    recordOwnerGameMetrics(fr, m);
    const statDeltas = creditGameStats(fr, m);
    updateStreaks(fr, m.homeIdx, m.awayIdx, homeScore, awayScore);
    generateSimPlayerGameLogs(fr, m, statDeltas);
    applyPlayerCultureAfterGame(fr, m);
    generateGameRecap(fr, m, weatherTag);
    played.push(m);
  }
  if (played.length) {
    computeWeeklyPlayersOfWeek(fr, week);
    computeMonthlyPlayerOfMonth(fr, week);
  }
  return played;
}

export interface WeeklyAwardEntry {
  week: number;
  season: number;
  category: 'Offensive Player of the Week' | 'Defensive Player of the Week';
  playerName: string;
  pos: string;
  teamAbbr: string;
  statLine: string;
}

export interface MonthlyAwardEntry {
  monthLabel: string; // e.g. "Weeks 1-4"
  startWeek: number;
  endWeek: number;
  season: number;
  category: 'Offensive Player of the Month' | 'Defensive Player of the Month';
  playerName: string;
  pos: string;
  teamAbbr: string;
  statLine: string;
}

/**
 * Aggregates each player's game logs across a 4-week block and crowns the
 * league's Offensive & Defensive Player of the Month once that block closes
 * (weeks 4, 8, 12, 16 of the regular season). Real, cumulative-stat-driven —
 * not a random narrative roll. Pushes richFeed 'award' cards and records
 * entries in fr.monthlyAwards (newest first, capped at 20).
 */
export function computeMonthlyPlayerOfMonth(fr: FranchiseState, throughWeek: number): void {
  if (throughWeek > 18 || throughWeek % 4 !== 0) return;
  const startWeek = throughWeek - 3;
  const logs = fr.playerGameLogs ?? {};
  const OFF_POS = ['QB', 'RB', 'WR', 'TE'];
  const DEF_POS = ['LE', 'RE', 'DT', 'EDGE', 'MLB', 'OLB', 'CB', 'FS', 'SS'];

  type Agg = { abbr: string; num: number; pos: string; value: number; agg: SeasonStat };
  let bestOff: Agg | null = null, bestDef: Agg | null = null;

  for (const [key, entries] of Object.entries(logs)) {
    const [abbr, numStr, pos] = key.split('|');
    if (!abbr || !pos) continue;
    const inRange = entries.filter(e => e.season === fr.season && e.week >= startWeek && e.week <= throughWeek);
    if (!inRange.length) continue;
    const agg = emptyStat();
    for (const e of inRange) {
      const s = e.stat;
      (Object.keys(agg) as (keyof SeasonStat)[]).forEach(k => {
        agg[k] = ((agg[k] as number) + ((s[k] as number) ?? 0)) as never;
      });
    }
    const num = parseInt(numStr!, 10);
    if (OFF_POS.includes(pos)) {
      let v = 0;
      if (pos === 'QB') v = agg.passYds * 0.05 + agg.passTD * 9 - agg.passInt * 5 + agg.rushYds * 0.04 + agg.rushTD * 6;
      else if (pos === 'RB') v = agg.rushYds * 0.09 + agg.rushTD * 7 + agg.recYds * 0.05 + agg.recTD * 6;
      else v = agg.recYds * 0.08 + agg.recTD * 7 + agg.rec * 0.7;
      if (!bestOff || v > bestOff.value) bestOff = { abbr, num, pos, value: v, agg };
    } else if (DEF_POS.includes(pos)) {
      const v = (agg.sacks ?? 0) * 7 + (agg.ints ?? 0) * 8 + agg.tackles * 0.5 + (agg.tfl ?? 0) * 2;
      if (!bestDef || v > bestDef.value) bestDef = { abbr, num, pos, value: v, agg };
    }
  }

  const monthLabel = `Weeks ${startWeek}-${throughWeek}`;
  const resolveName = (abbr: string, num: number, pos: string): string => {
    const db = rosterDbFor(fr)[abbr];
    const p = db?.players.find(pp => pp.num === num && pp.pos === pos);
    return p?.name ?? (fr.signings[abbr] ?? []).find(pp => pp.num === num && pp.pos === pos)?.name ?? `#${num} ${pos}`;
  };
  const fmtSkl = (pos: string, s: SeasonStat) =>
    pos === 'QB' ? `${s.passYds} yds · ${s.passTD} TD · ${s.passInt} INT`
    : pos === 'RB' ? `${s.rushYds} rush yds · ${s.rushTD} TD`
    : `${s.rec} rec · ${s.recYds} yds · ${s.recTD} TD`;
  const fmtDef = (s: SeasonStat) => `${s.sacks ?? 0} sacks · ${s.ints ?? 0} INT · ${s.tackles} tkl`;

  if (!fr.monthlyAwards) fr.monthlyAwards = [];

  if (bestOff && bestOff.value > 0) {
    const name = resolveName(bestOff.abbr, bestOff.num, bestOff.pos);
    const statLine = fmtSkl(bestOff.pos, bestOff.agg);
    const entry: MonthlyAwardEntry = { monthLabel, startWeek, endWeek: throughWeek, season: fr.season, category: 'Offensive Player of the Month', playerName: name, pos: bestOff.pos, teamAbbr: bestOff.abbr, statLine };
    fr.monthlyAwards.unshift(entry);
    pushRichFeed(fr, {
      type: 'award',
      headline: `🏅 OFFENSIVE PLAYER OF THE MONTH (${monthLabel}): ${name} (${bestOff.pos}, ${bestOff.abbr})`,
      body: `${name} was the league's top offensive performer over ${monthLabel} — ${statLine}.`,
      playerTags: [{ name, abbr: bestOff.abbr, pos: bestOff.pos }],
      teamTag: bestOff.abbr, icon: '🏅', week: throughWeek, season: fr.season,
    });
  }
  if (bestDef && bestDef.value > 0) {
    const name = resolveName(bestDef.abbr, bestDef.num, bestDef.pos);
    const statLine = fmtDef(bestDef.agg);
    const entry: MonthlyAwardEntry = { monthLabel, startWeek, endWeek: throughWeek, season: fr.season, category: 'Defensive Player of the Month', playerName: name, pos: bestDef.pos, teamAbbr: bestDef.abbr, statLine };
    fr.monthlyAwards.unshift(entry);
    pushRichFeed(fr, {
      type: 'award',
      headline: `🏅 DEFENSIVE PLAYER OF THE MONTH (${monthLabel}): ${name} (${bestDef.pos}, ${bestDef.abbr})`,
      body: `${name} anchored the league's top defensive month over ${monthLabel} — ${statLine}.`,
      playerTags: [{ name, abbr: bestDef.abbr, pos: bestDef.pos }],
      teamTag: bestDef.abbr, icon: '🏅', week: throughWeek, season: fr.season,
    });
  }
  if (fr.monthlyAwards.length > 20) fr.monthlyAwards.length = 20;
}

/**
 * Computes the league-wide Offensive & Defensive Player of the Week from
 * that week's per-player game logs (fr.playerGameLogs), pushes them as
 * richFeed 'award' cards (so they surface on the NEWS → AWARDS tab), and
 * records them in fr.weeklyAwards (newest first, capped at 40).
 */
export function computeWeeklyPlayersOfWeek(fr: FranchiseState, week: number): void {
  const logs = fr.playerGameLogs ?? {};
  const OFF_POS = ['QB', 'RB', 'WR', 'TE'];
  const DEF_POS = ['LE', 'RE', 'DT', 'EDGE', 'MLB', 'OLB', 'CB', 'FS', 'SS'];

  let bestOff: { key: string; abbr: string; num: number; pos: string; value: number; log: PlayerGameLog } | null = null;
  let bestDef: { key: string; abbr: string; num: number; pos: string; value: number; log: PlayerGameLog } | null = null;

  for (const [key, entries] of Object.entries(logs)) {
    const log = entries.find(e => e.week === week && e.season === fr.season);
    if (!log) continue;
    const [abbr, numStr, pos] = key.split('|');
    if (!abbr || !pos) continue;
    const num = parseInt(numStr!, 10);
    const s = log.stat;

    if (OFF_POS.includes(pos)) {
      let v = 0;
      if (pos === 'QB') v = s.passYds * 0.05 + s.passTD * 9 - s.passInt * 5 + s.rushYds * 0.04 + s.rushTD * 6;
      else if (pos === 'RB') v = s.rushYds * 0.09 + s.rushTD * 7 + s.recYds * 0.05 + s.recTD * 6;
      else v = s.recYds * 0.08 + s.recTD * 7 + s.rec * 0.7;
      if (!bestOff || v > bestOff.value) bestOff = { key, abbr, num, pos, value: v, log };
    } else if (DEF_POS.includes(pos)) {
      const v = (s.sacks ?? 0) * 7 + (s.ints ?? 0) * 8 + s.tackles * 0.5 + (s.tfl ?? 0) * 2;
      if (!bestDef || v > bestDef.value) bestDef = { key, abbr, num, pos, value: v, log };
    }
  }

  const fmtSkl = (pos: string, s: SeasonStat) =>
    pos === 'QB' ? `${s.passYds} yds · ${s.passTD} TD · ${s.passInt} INT`
    : pos === 'RB' ? `${s.rushYds} rush yds · ${s.rushTD} TD`
    : `${s.rec} rec · ${s.recYds} yds · ${s.recTD} TD`;
  const fmtDef = (s: SeasonStat) => `${s.sacks ?? 0} sacks · ${s.ints ?? 0} INT · ${s.tackles} tkl`;

  if (!fr.weeklyAwards) fr.weeklyAwards = [];

  const resolveName = (abbr: string, num: number, pos: string): string => {
    const db = rosterDbFor(fr)[abbr];
    const p = db?.players.find(pp => pp.num === num && pp.pos === pos);
    return p?.name ?? (fr.signings[abbr] ?? []).find(pp => pp.num === num && pp.pos === pos)?.name ?? `#${num} ${pos}`;
  };

  if (bestOff) {
    const name = resolveName(bestOff.abbr, bestOff.num, bestOff.pos);
    const statLine = fmtSkl(bestOff.pos, bestOff.log.stat);
    const entry: WeeklyAwardEntry = { week, season: fr.season, category: 'Offensive Player of the Week', playerName: name, pos: bestOff.pos, teamAbbr: bestOff.abbr, statLine };
    fr.weeklyAwards.unshift(entry);
    fr.playerOfTheWeek = { playerKey: bestOff.key, name: { en: name }, teamAbbr: bestOff.abbr, statLine };
    pushRichFeed(fr, {
      type: 'award',
      headline: `🌟 OFFENSIVE PLAYER OF THE WEEK (WK ${week}): ${name} (${bestOff.pos}, ${bestOff.abbr})`,
      body: `${name} headlines Week ${week} on offense — ${statLine}.`,
      playerTags: [{ name, abbr: bestOff.abbr, pos: bestOff.pos }],
      teamTag: bestOff.abbr, icon: '🌟', week, season: fr.season,
      fantasyAdvice: `Locked-in must-start heading into Week ${week + 1}.`,
    });
  }
  if (bestDef) {
    const name = resolveName(bestDef.abbr, bestDef.num, bestDef.pos);
    const statLine = fmtDef(bestDef.log.stat);
    const entry: WeeklyAwardEntry = { week, season: fr.season, category: 'Defensive Player of the Week', playerName: name, pos: bestDef.pos, teamAbbr: bestDef.abbr, statLine };
    fr.weeklyAwards.unshift(entry);
    pushRichFeed(fr, {
      type: 'award',
      headline: `🛡️ DEFENSIVE PLAYER OF THE WEEK (WK ${week}): ${name} (${bestDef.pos}, ${bestDef.abbr})`,
      body: `${name} terrorized opposing offenses in Week ${week} — ${statLine}.`,
      playerTags: [{ name, abbr: bestDef.abbr, pos: bestDef.pos }],
      teamTag: bestDef.abbr, icon: '🛡️', week, season: fr.season,
    });
  }
  if (fr.weeklyAwards.length > 40) fr.weeklyAwards.length = 40;
}

/** Simulates a weekly free agency period with user priority routing */
export function processWeeklyFreeAgencyPeriod(fr: FranchiseState) {
  if (!fr || !fr.freeAgents) return;

  // Snapshot object references (not indices) sorted by talent tier.
  // Using references means signFreeAgent's splice-by-indexOf stays safe
  // even as the freeAgents array shrinks during iteration.
  const availableFAs = fr.freeAgents
    .filter(fa => !fa.signed)
    .sort((a, b) => b.player.ovr - a.player.ovr);

  for (const fa of availableFAs) {
    // Already signed by an earlier iteration — skip
    if (fa.signed) continue;

    // 1. User Priority Window: high-interest FAs hold out for the user first
    // (skipped entirely when Auto-GM Free Agency is on — the user's team bids like any CPU team)
    if (!fr.autoGmFreeAgency && fa.marketInterest > 65) {
      const userNeed = evaluateTeamPositionNeed(fr, TEAMS[fr.userTeamIdx]!.abbr, fa.player.pos);
      if (userNeed >= 1.0) {
        fa.marketInterest -= 5; // Cool market interest each week without a deal
        continue;
      }
    }

    // 2. CPU Bidding War — find the team that values this player most
    // (includes the user's team when Auto-GM Free Agency is on)
    let bestTeamIdx = -1;
    let highestBidScore = 0;
    TEAMS.forEach((team, tIdx) => {
      if (tIdx === fr.userTeamIdx && !fr.autoGmFreeAgency) return;
      const needMultiplier = evaluateTeamPositionNeed(fr, team.abbr, fa.player.pos);
      const capSpace = capSpaceRemaining(fr, tIdx);
      const desireScore = fa.player.ovr * needMultiplier * (fa.marketInterest / 100);
      if (desireScore > highestBidScore && capSpace >= fa.salaryM) {
        highestBidScore = desireScore;
        bestTeamIdx = tIdx;
      }
    });

    // 3. Complete Roster Allocation — look up current index by object reference
    if (bestTeamIdx !== -1 && highestBidScore > 45) {
      const liveIdx = fr.freeAgents.indexOf(fa);
      if (liveIdx >= 0) signFreeAgent(fr, liveIdx, bestTeamIdx);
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
  creditOwnerHomeGameRevenue(fr, m.homeIdx, m);
  applyGameFatigue(fr, TEAMS[m.homeIdx]?.abbr ?? '');
  applyGameFatigue(fr, TEAMS[m.awayIdx]?.abbr ?? '');
  // NOTE: user-played games do NOT call creditGameStats() — that generator
  // produces independently-simulated numbers that would drift from the real
  // box score. The caller (GameEngine's _savePlayerGameLogs) credits season
  // totals directly from the actual live gameplay stat lines instead, so the
  // per-game log and the cumulative season/career totals always match exactly.
  updateStreaks(fr, m.homeIdx, m.awayIdx, m.homeScore!, m.awayScore!);
  applyPlayerCultureAfterGame(fr, m);
  return m;
}

/** Find the user's matchup for a given week (regular season or playoffs). */
export function userMatchupForWeek(fr: FranchiseState, week: number): Matchup | null {
  const pool = week >= franchiseSeasonRules(fr.season, fr.eraId).playoffStartWeek
    ? fr.playoffs : fr.schedule;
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
    const db = abbr ? rosterDbFor(fr)[abbr] : null;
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
export function buildWildCardRound(fr: FranchiseState, playoffStartWeek = 19): Matchup[] {
  const out: Matchup[] = [];
  for (const conf of [0, 1] as const) {
    const seeds = computeSeeds(fr, conf);
    if (seeds.length < 7) continue;
    // 2 vs 7, 3 vs 6, 4 vs 5  — higher seed always at home
    const pairs: [number, number][] = [[1, 6], [2, 5], [3, 4]];
    for (const [hi, lo] of pairs) {
      out.push({
        week: playoffStartWeek, homeIdx: seeds[hi]!.teamIdx, awayIdx: seeds[lo]!.teamIdx,
        homeScore: null, awayScore: null, played: false,
        round: 'WC', conference: conf,
      });
    }
  }
  return out;
}

/** After WC complete, build divisional round (4 games): top seed remaining
 *  vs lowest seed remaining in each conference, etc. */
export function buildDivisionalRound(fr: FranchiseState, playoffStartWeek = 19): Matchup[] {
  const out: Matchup[] = [];
  for (const conf of [0, 1] as const) {
    const seeds = computeSeeds(fr, conf);
    if (seeds.length < 7) continue;
    const top = seeds[0]!.teamIdx;
    // Find WC winners in this conference
    const wcWinners: number[] = [];
    for (const m of fr.playoffs) {
      if (m.round !== 'WC' || m.conference !== conf || !m.played) continue;
      const winnerIdx = resolvePlayoffMatchup(m, fr)?.winnerIdx ?? m.homeIdx;
      wcWinners.push(winnerIdx);
    }
    // Re-seed: collect [topSeed1, ...wcWinners] sorted by their original seed
    const seedOf = new Map<number, number>();
    seeds.forEach((s, i) => seedOf.set(s.teamIdx, i + 1));
    const remaining = [top, ...wcWinners].sort((a, b) => (seedOf.get(a) ?? 99) - (seedOf.get(b) ?? 99));
    if (remaining.length !== 4) continue;
    // 1 vs 4, 2 vs 3 — higher seed at home
    out.push({
      week: playoffStartWeek + 1, homeIdx: remaining[0]!, awayIdx: remaining[3]!,
      homeScore: null, awayScore: null, played: false,
      round: 'DIV', conference: conf,
    });
    out.push({
      week: playoffStartWeek + 1, homeIdx: remaining[1]!, awayIdx: remaining[2]!,
      homeScore: null, awayScore: null, played: false,
      round: 'DIV', conference: conf,
    });
  }
  return out;
}

export function buildConferenceRound(fr: FranchiseState, playoffStartWeek = 19): Matchup[] {
  const out: Matchup[] = [];
  for (const conf of [0, 1] as const) {
    const seeds = computeSeeds(fr, conf);
    const seedOf = new Map<number, number>();
    seeds.forEach((s, i) => seedOf.set(s.teamIdx, i + 1));
    const divWinners: number[] = [];
    for (const m of fr.playoffs) {
      if (m.round !== 'DIV' || m.conference !== conf || !m.played) continue;
      const w = resolvePlayoffMatchup(m, fr)?.winnerIdx ?? m.homeIdx;
      divWinners.push(w);
    }
    if (divWinners.length !== 2) continue;
    divWinners.sort((a, b) => (seedOf.get(a) ?? 99) - (seedOf.get(b) ?? 99));
    out.push({
      week: playoffStartWeek + 2, homeIdx: divWinners[0]!, awayIdx: divWinners[1]!,
      homeScore: null, awayScore: null, played: false,
      round: 'CONF', conference: conf,
    });
  }
  return out;
}

export function buildSuperBowl(fr: FranchiseState, playoffStartWeek = 19): Matchup[] {
  const champs: number[] = [];
  for (const conf of [0, 1] as const) {
    const m = fr.playoffs.find(mm => mm.round === 'CONF' && mm.conference === conf && mm.played);
    if (!m) return [];
    champs.push(resolvePlayoffMatchup(m, fr)?.winnerIdx ?? m.homeIdx);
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
    week: playoffStartWeek + 3, homeIdx: a, awayIdx: b,
    homeScore: null, awayScore: null, played: false,
    round: 'SB',
  }];
}

/** Simulate one playoff matchup through the shared stats, drive, and recap path. */
export function simPlayoffMatchup(fr: FranchiseState, m: Matchup): boolean {
  if (m.played) return false;
  const {
    homeScore: simulatedHomeScore,
    awayScore: simulatedAwayScore,
    weatherTag,
    driveSummary,
  } = simGame(m.homeIdx, m.awayIdx, fr);
  const resolved = resolvePlayoffResult(
    m.homeIdx,
    m.awayIdx,
    simulatedHomeScore,
    simulatedAwayScore,
    fr,
  );
  const { homeScore, awayScore } = resolved;
  m.homeScore = homeScore; m.awayScore = awayScore; m.played = true;
  m.driveSummary = homeScore === simulatedHomeScore && awayScore === simulatedAwayScore
    ? driveSummary
    : buildSimulatedDriveSummary(
        m.homeIdx, m.awayIdx, homeScore, awayScore, m.week, fr.season,
      );
  recordOwnerGameMetrics(fr, m);
  const statDeltas = creditGameStats(fr, m);
  updateStreaks(fr, m.homeIdx, m.awayIdx, homeScore, awayScore);
  generateSimPlayerGameLogs(fr, m, statDeltas);
  applyPlayerCultureAfterGame(fr, m);
  generateGameRecap(fr, m, weatherTag);
  return true;
}

/** Sim every unplayed game in a playoff round, optionally skipping the user's. */
export function simPlayoffWeek(fr: FranchiseState, week: number, skipUserTeamIdx: number | null): Matchup[] {
  const played: Matchup[] = [];
  for (const m of fr.playoffs) {
    if (m.week !== week || m.played) continue;
    if (skipUserTeamIdx !== null && (m.homeIdx === skipUserTeamIdx || m.awayIdx === skipUserTeamIdx)) continue;
    if (simPlayoffMatchup(fr, m)) played.push(m);
  }
  return played;
}

// ─── SIM GAME PLAYER LOGS ─────────────────────────────────────────────────────

/** Generate per-player game logs for a CPU-simmed matchup, built DIRECTLY from
 *  the exact stat deltas `creditGameStats` just applied to `fr.seasonStats`
 *  (never independently re-rolled) — this guarantees the game log always sums
 *  perfectly to the season/cumulative totals.
 *  Called by simWeek and simPlayoffWeek so player log tabs fill in even without playing. */
export function generateSimPlayerGameLogs(fr: FranchiseState, m: Matchup, deltas: Record<string, Partial<SeasonStat>>): void {
  if (!m.played || m.homeScore === undefined || m.awayScore === undefined) return;
  if (!fr.playerGameLogs) fr.playerGameLogs = {};
  const homeAbbr = TEAMS[m.homeIdx]?.abbr ?? '';
  const awayAbbr = TEAMS[m.awayIdx]?.abbr ?? '';
  const scoringLines: Partial<Record<'home' | 'away', SimulatedTeamScoringLines>> = {
    home: { touchdowns: 0, fieldGoals: 0, extraPoints: 0 },
    away: { touchdowns: 0, fieldGoals: 0, extraPoints: 0 },
  };

  for (const [key, delta] of Object.entries(deltas)) {
    const parts = key.split('|');
    const abbr = parts[0];
    if (abbr !== homeAbbr && abbr !== awayAbbr) continue; // stat from a bye/other-week credit, not this game
    const isHome    = abbr === homeAbbr;
    const teamScore = (isHome ? m.homeScore : m.awayScore) ?? 0;
    const oppScore  = (isHome ? m.awayScore : m.homeScore) ?? 0;
    const oppAbbr   = isHome ? awayAbbr : homeAbbr;
    const stat: SeasonStat = { ...emptyStat(), ...delta, games: 1 };
    const log: PlayerGameLog = { week: m.week, season: fr.season, oppAbbr, isHome, won: teamScore > oppScore, teamScore, oppScore, stat };
    const existing = fr.playerGameLogs![key] ?? [];
    fr.playerGameLogs![key] = [log, ...existing].slice(0, 20);

    const teamScoring = scoringLines[isHome ? 'home' : 'away']!;
    // Passing and rushing TDs are team scores; recTD duplicates the receiving
    // side of a passing TD and must not be counted again.
    teamScoring.touchdowns += Math.max(0, stat.passTD ?? 0) + Math.max(0, stat.rushTD ?? 0);
    teamScoring.fieldGoals += Math.max(0, stat.fgMade ?? 0);
    teamScoring.extraPoints = (teamScoring.extraPoints ?? 0) + Math.max(0, stat.xpMade ?? 0);
  }

  m.driveSummary = buildSimulatedDriveSummary(
    m.homeIdx,
    m.awayIdx,
    m.homeScore ?? 0,
    m.awayScore ?? 0,
    m.week,
    fr.season,
    scoringLines,
  );
}

// ─── CPU COACHING CHANGES ─────────────────────────────────────────────────────

/** Evaluate CPU team coaching at season end. Fire HC for teams with win% < 0.35. */
// ─── STAR PLAYER TRADE DEMAND TRIGGER ────────────────────────────────────────

/** Check every team's stars with the same morale/fit resolver.
 *  Called weekly during regular season weeks 8+. */
export function checkStarPlayerMorale(fr: FranchiseState): void {
  if (fr.week < 8) return;
  normalizePlayerCulture(fr);
  const all = computeStandings(fr);
  if (!fr.tradeRequests) fr.tradeRequests = {};
  for (const team of TEAMS) {
    const db = rosterDbFor(fr)[team.abbr];
    const rec = all.find(s => s.teamIdx === TEAMS.indexOf(team));
    if (!db || !rec) continue;
    const total = rec.wins + rec.losses + (rec.ties ?? 0);
    if (total === 0) continue;
    const pct = (rec.wins + (rec.ties ?? 0) * 0.5) / total;
    const stars = db.players.filter(p => (p.ovr ?? 0) >= 88).sort((a, b) => b.ovr - a.ovr).slice(0, 3);
    for (const star of stars) {
      const key = `${team.abbr}|${star.num}|${star.pos}`;
      if (fr.tradeRequests[key]) continue;
      const effects = resolvePlayerChemistryEffects(fr, star, team.abbr, {
        event: pct >= 0.5 ? 'win' : 'loss', targetTeamIdx: TEAMS.indexOf(team),
      });
      const teamFit = evaluatePlayerTeamFit(fr, TEAMS.indexOf(team), star);
      const morale = fr.playerMorale?.[key] ?? 70;
      if (pct >= 0.48 && morale > 52) continue;
      // One bounded risk roll: losing record, low morale, and a poor role/fit
      // all matter, but the threshold can never become an automatic demand.
      const threshold = CULTURE_CLAMP(
        effects.tradeRequestRisk * Math.max(0, 0.48 - pct) * 0.85 +
        Math.max(0, 58 - morale) * 0.55 +
        Math.max(0, 50 - teamFit.score) * 0.18,
        0, 32,
      );
      if (Math.random() * 100 < threshold) {
        const record = `${rec.wins}-${rec.losses}${rec.ties ? `-${rec.ties}` : ''}`;
        const reason = `${star.name} (${star.pos}) is unsettled at ${record}: ${teamFit.reasons[0] ?? effects.reasons[0] ?? 'the current team situation is not a good fit'}.`;
        fr.tradeRequests[key] = { reason, week: fr.week };
        if (team.abbr === TEAMS[fr.userTeamIdx]?.abbr) {
          pushFeed(fr, `⚠️ TRADE REQUEST: ${reason}`);
          pushRichFeed(fr, {
            type: 'rumor',
            headline: `⚠️ TRADE REQUEST — ${star.name} (${star.pos})`,
            body: reason,
            playerTags: [{ name: star.name, abbr: team.abbr, pos: star.pos, ovr: star.ovr }],
            teamTag: team.abbr, icon: '⚠️', week: fr.week, season: fr.season,
          });
        }
      }
    }
  }
}

// ── Franchise lifecycle ───────────────────────────────────────────────────── 
export function createFranchise(userTeamIdx: number, season = 2026, eraId?: EraId): FranchiseState {
  const profile = getEraYearProfile(eraId ?? 'modern', season);
  season = profile.year;
  eraId = profile.eraId;
  const rules = franchiseSeasonRules(season, eraId);
  const scheduleSeed = Math.floor(Math.random() * 0x100000000) >>> 0 || 1;
  const { schedule, byeWeeks } = generateSchedule18(userTeamIdx, season, eraId, scheduleSeed);

  // 1. Create the base state structure first
  const fr: FranchiseState = {
    v: 3,
    season,
    week: 1,
    userTeamIdx,
    schedule,
    scheduleSeed,
    byeWeeks,
    preseasonWeek: 1,
    preseasonSchedule: generatePreseasonSchedule(rules.preseasonGames),
    playoffs: [],
    champion: null,
    runnerUp: null,
    history: [],
    feed: [
      `Welcome to the ${season} season, Coach!`,
      `📋 Preseason Week 1 — build your roster before the regular season.`,
      `After ${rules.preseasonGames} preseason games you'll have a cut week to set your 53-man roster.`,
    ],
    seasonStats: {},
    freeAgents: [],
    signings: {},
    defendingChampAbbr: PRIOR_CHAMPION_2025_ABBR,
    fanEngagement: 50,
    ownerMode: false,
    salaryCapOn: true,
    fantasyDraftOn: false,
    budget: 200,
    stadiumRating: 50,
    gridironCoins: 0,
    ticketPrice: 200,
    parkingPrice: 40,
    sodaPrice: 8,
    ownerPricing: defaultOwnerPricingPlan(200, 40, 8),
    ownerNextPricing: defaultOwnerPricingPlan(75, 25, 5),
    promoType: 'none',
    ownerPromotions: {},
    gateLevel: 1,
    renovationPending: false,
    stadiumProjects: {},
    stadiumUpgradeQueue: [],
    tvDealSigned: false,
    stadiumCapacity: 60000,
    ownerRevenueSeason: 0,
    eraId,
    // Freeze the roster-generation year at creation so a franchise's era
    // roster DB stays stable across season rollovers within the same era
    // (see rosterDbFor). Draft classes still use the rolling current season.
    eraStartYear: season,
  };
  normalizePlayerCulture(fr);
  fr.staffAssignments = normalizeStaffAssignments(
    undefined,
    TEAMS[userTeamIdx]?.abbr ?? 'TEAM',
  );
  normalizeTeamGMs(fr);

  // 2. Initialize the dead cap tracker tracking object for real-world cut penalties
  (fr as any).deadCap = {};

  // 3. Scan the team roster databases to pull any players starting without active contracts
  fr.freeAgents = generateFreeAgents(fr);
  normalizeOwnerEconomy(fr);
  recordOwnerHomeForecasts(fr);

  return fr;
}

// ─── DEAD CAP FUNCTIONS ───────────────────────────────────────────────────────

/**
 * Calculate dead cap hit when a player is cut mid-contract.
 * Formula: remaining guaranteed salary × dead cap fraction (75% first year, 50% thereafter).
 */
export function calcDeadCap(player: RatedPlayer, yearsRemaining: number): number {
  return computeCapImpact(player, yearsRemaining).totalDeadCap;
}

export interface CapImpact {
  currentCapHit: number;       // $M this season under the current contract
  originalSigningBonus: number; // $M, real field or ~20% of totalValue estimate
  totalContractLength: number;  // total years of the deal
  remainingYears: number;       // years left including current, used for dead cap
  deadCapPerSeason: number;     // $M amortized into each affected season
  totalDeadCap: number;         // $M that will still count against the cap if cut
  netCapSavings: number;        // currentCapHit - totalDeadCap; can be negative
}

/**
 * Real cap-impact math for a cut/keep decision:
 *   Total Dead Cap   = (Original Signing Bonus / Total Contract Length) × Remaining Years
 *   Net Cap Savings  = Current Cap Hit − Total Dead Cap
 * A negative Net Cap Savings means cutting the player actually COSTS more cap
 * room this year than keeping them (common for recently-extended veterans).
 */
export function computeCapImpact(player: RatedPlayer, yearsRemainingOverride?: number): CapImpact {
  // Historical era contracts are nominal period snapshots, not modern cap
  // instruments. Keep them available on the player for historical display, but
  // do not let them feed modern cut/keep cap math.
  const contract = player.historicalIdentity ? undefined : (player as any).contract as
    | { totalValue?: number; yearsRemaining?: number; signingBonus?: number; annualBreakdown?: Array<{ year: number; cash: number }> }
    | undefined;

  const totalValue = contract?.totalValue ?? Math.round(player.ovr * 0.9 * 10) / 10;
  const totalContractLength = Math.max(1, contract?.annualBreakdown?.length || contract?.yearsRemaining || 1);
  const remainingYears = Math.max(0, yearsRemainingOverride ?? contract?.yearsRemaining ?? 0);
  const originalSigningBonus = contract?.signingBonus ?? Math.round(totalValue * 0.20 * 10) / 10;

  // Current cap hit: this season's cash from annualBreakdown if we have it,
  // otherwise the contract's straight-line annual average.
  const currentCapHit = contract?.annualBreakdown?.[0]?.cash
    ?? Math.round((totalValue / totalContractLength) * 10) / 10;

  const totalDeadCap = remainingYears > 0
    ? Math.round(((originalSigningBonus / totalContractLength) * remainingYears) * 10) / 10
    : 0;

  const netCapSavings = Math.round((currentCapHit - totalDeadCap) * 10) / 10;
  const deadCapPerSeason = remainingYears > 0
    ? Math.round((originalSigningBonus / totalContractLength) * 10) / 10
    : 0;

  return {
    currentCapHit,
    originalSigningBonus,
    totalContractLength,
    remainingYears,
    deadCapPerSeason,
    totalDeadCap,
    netCapSavings,
  };
}

// ─── REALISTIC PRESEASON SNAP-SHARE ENGINE & GM-AI 53-MAN CUTS ─────────────
//
// Real-world NFL camp/preseason logic, applied to every one of the 32 teams
// (not just the user's), so preseason performance genuinely feeds into who
// survives final cuts:
//   • Preseason Wk 1-2 — veteran starters sit. Rookies who'd otherwise start
//     get 1-2 quarters of run for evaluation. Backups/bubble players work the
//     bulk of the snaps (this IS the audition).
//   • Preseason Wk 3 (Dress Rehearsal) — starters play a short first-drive(s)
//     stint to shake off rust, then hand it to the backups for the rest.
//   • Regular Season / Playoffs — full-strength starters; see
//     shouldBenchStartersLate() for blowout/seed-locked garbage-time rest.
//
// Typical starter counts per position, used to split "starter" vs "backup/
// bubble" pools purely for snap-share purposes (not the real depth chart UI).
const PRESEASON_STARTER_SLOTS: Record<string, number> = {
  QB: 1, RB: 1, FB: 1, WR: 3, TE: 1,
  LT: 1, LG: 1, C: 1, RG: 1, RT: 1,
  DT: 2, LE: 1, RE: 1, DE: 2, MLB: 1, OLB: 2, LB: 3,
  CB: 2, FS: 1, SS: 1, K: 1, P: 1, LS: 1,
};
function preseasonStarterCount(pos: string): number {
  return PRESEASON_STARTER_SLOTS[pos] ?? 1;
}

/** A player counts as a "rookie" for snap-share purposes if they have zero
 *  prior experience or were drafted this same season. */
function isPreseasonRookie(p: RatedPlayer, season: number): boolean {
  return (p.experience_years ?? 1) <= 0 || p.draftYear === season;
}

/**
 * Roll each team's snap-share + camp performance for one preseason week and
 * accumulate it into fr.preseasonPerf. Call once per team per matchup that
 * resolves (user-played or simmed) so every team's camp battles are tracked
 * the same way regardless of how the game was resolved.
 */
export function applyPreseasonSnapsForTeam(fr: FranchiseState, abbr: string, week: number): void {
  if (week < 1 || week > 3) return;
  const db = rosterDbFor(fr)[abbr];
  if (!db) return;
  const extra = fr.signings[abbr] ?? [];
  const roster = [...db.players, ...extra];
  if (!roster.length) return;

  // Determine the "starter" pool per position (top-N by OVR).
  const byPos: Record<string, RatedPlayer[]> = {};
  for (const p of roster) (byPos[p.pos] ??= []).push(p);
  const starterKeys = new Set<string>();
  for (const pos of Object.keys(byPos)) {
    const sorted = byPos[pos]!.slice().sort((a, b) => b.ovr - a.ovr);
    for (const p of sorted.slice(0, preseasonStarterCount(pos))) starterKeys.add(`${p.num}|${p.pos}`);
  }

  if (!fr.preseasonPerf) fr.preseasonPerf = {};
  if (!fr.preseasonPerf[abbr]) fr.preseasonPerf[abbr] = {};
  const teamPerf = fr.preseasonPerf[abbr]!;

  for (const p of roster) {
    const key = `${p.num}|${p.pos}`;
    const isStarter = starterKeys.has(key);
    const rookie = isPreseasonRookie(p, fr.season);

    let snapWeight: number;
    if (week === 3) {
      // Dress rehearsal: starters get a brief warmup stint, backups close it out.
      snapWeight = isStarter ? 0.30 : 0.80;
    } else {
      // Weeks 1-2: veteran starters sit; rookie starters get run reps;
      // everyone else (backups/bubble) plays the bulk of the snaps.
      if (isStarter && !rookie) snapWeight = 0;
      else if (isStarter && rookie) snapWeight = 0.45;
      else snapWeight = 1.0;
    }
    if (snapWeight <= 0) continue;

    // Camp performance grade: base OVR + variance, with an "explosive camp
    // standout" upside bonus for rookies/backups whose potential exceeds
    // their current OVR — this is how a low-OVR player can beat out a
    // veteran on raw preseason production.
    const potentialEdge = Math.max(0, (p.potential ?? p.ovr) - p.ovr);
    const upside = (rookie || !isStarter) ? potentialEdge * 0.4 : 0;
    const variance = (Math.random() * 26) - 12; // -12 .. +14
    const grade = Math.max(35, Math.min(99, p.ovr + variance + upside));

    const entry = teamPerf[key] ?? { totalWeighted: 0, totalWeight: 0 };
    entry.totalWeighted += grade * snapWeight;
    entry.totalWeight += snapWeight;
    teamPerf[key] = entry;
  }
}

/** Credit both sides of a preseason matchup once its score is known. */
export function creditPreseasonSnaps(fr: FranchiseState, week: number, homeIdx: number, awayIdx: number): void {
  const homeAbbr = TEAMS[homeIdx]?.abbr;
  const awayAbbr = TEAMS[awayIdx]?.abbr;
  if (homeAbbr) applyPreseasonSnapsForTeam(fr, homeAbbr, week);
  if (awayAbbr) applyPreseasonSnapsForTeam(fr, awayAbbr, week);
}

export interface PreseasonCutRecord {
  abbr: string; name: string; pos: string; ovr: number; score: number;
}

/**
 * Smart GM-AI post-preseason cuts, run once for ALL 32 teams after preseason
 * Week 3. Cut score = OVR*0.65 + preseasonStat*0.35, where preseasonStat is
 * the weighted-average camp grade from applyPreseasonSnapsForTeam(). Players
 * who never logged a preseason snap (e.g. a resting franchise starter)
 * default their stat component to their own OVR — sitting out camp is never
 * punished, it just falls back to "he is who his rating says he is".
 * Lowest-scoring players are waived down to the 53-man active roster cap.
 */
export function performPostPreseasonCuts(fr: FranchiseState, skipUserTeam = false): PreseasonCutRecord[] {
  if (fr.preseasonCutsApplied) return [];
  const results: PreseasonCutRecord[] = [];
  const perf = fr.preseasonPerf ?? {};
  const userAbbr = TEAMS[fr.userTeamIdx]?.abbr;

  for (const team of TEAMS) {
    const abbr = team.abbr;
    if (skipUserTeam && abbr === userAbbr) continue; // user manually cuts their own roster
    const db = rosterDbFor(fr)[abbr];
    if (!db) continue;
    if (!fr.signings[abbr]) fr.signings[abbr] = [];
    const signedArr = fr.signings[abbr]!;

    const entries: { player: RatedPlayer; source: 'base' | 'signed' }[] = [
      ...db.players.map(p => ({ player: p, source: 'base' as const })),
      ...signedArr.map(p => ({ player: p, source: 'signed' as const })),
    ];
    if (entries.length <= ACTIVE_ROSTER_CAP) continue; // already lean enough

    const teamPerf = perf[abbr] ?? {};
    const scored = entries.map(e => {
      const key = `${e.player.num}|${e.player.pos}`;
      const rec = teamPerf[key];
      const preseasonStat = rec && rec.totalWeight > 0 ? rec.totalWeighted / rec.totalWeight : e.player.ovr;
      return { ...e, score: e.player.ovr * 0.65 + preseasonStat * 0.35 };
    });

    const gm = getTeamGM(fr, abbr);
    const developmentWeight = gm.philosophy.identity === 'development'
      ? 0.47 : gm.philosophy.identity === 'win_now' ? 0.24 : 0.35;
    scored.forEach(entry => {
      // Development-minded GMs keep upside; win-now GMs weight present OVR.
      const potential = entry.player.potential ?? entry.player.ovr;
      const campKey = `${entry.player.num}|${entry.player.pos}`;
      const camp = teamPerf[campKey];
      const preseasonStat = camp && camp.totalWeight > 0
        ? camp.totalWeighted / camp.totalWeight : entry.player.ovr;
      entry.score = entry.player.ovr * (1 - developmentWeight) +
        preseasonStat * developmentWeight +
        (potential - entry.player.ovr) * (gm.gmRatings.drafting - 70) / 180;
    });
    scored.sort((a, b) => a.score - b.score); // worst first
    const cutCount = entries.length - ACTIVE_ROSTER_CAP;
    const toCut = scored.slice(0, cutCount);

    for (const c of toCut) {
      if (c.source === 'base') {
        const idx = db.players.findIndex(p => p.num === c.player.num && p.pos === c.player.pos);
        if (idx >= 0) db.players.splice(idx, 1);
      } else {
        const idx = signedArr.findIndex(p => p.num === c.player.num && p.pos === c.player.pos);
        if (idx >= 0) signedArr.splice(idx, 1);
      }
      if (!fr.freeAgents) fr.freeAgents = [];
      fr.freeAgents.push({
        player: { ...c.player },
        salaryM: Math.round(c.player.ovr * 0.12 * 10) / 10,
        signed: false,
        demandedYears: 1,
        loyaltyModifier: 1.0,
        marketInterest: Math.max(8, c.player.ovr - 14),
      });
      results.push({ abbr, name: c.player.name, pos: c.player.pos, ovr: c.player.ovr, score: Math.round(c.score) });
    }

    if (toCut.length && abbr === userAbbr) {
      const notable = toCut.slice().sort((a, b) => b.player.ovr - a.player.ovr).slice(0, 3);
      for (const n of notable) {
        pushRichFeed(fr, {
          type: 'signing',
          headline: `✂️ CUTDOWN: ${abbr} waives ${n.player.name} (${n.player.pos}, OVR ${n.player.ovr})`,
          body: `${n.player.name} didn't survive final roster cuts as ${abbr} trimmed to the 53-man limit.`,
          playerTags: [{ name: n.player.name, abbr, pos: n.player.pos, ovr: n.player.ovr }],
          teamTag: abbr, icon: '✂️', week: fr.week, season: fr.season,
        });
      }
    } else if (toCut.length && Math.random() < 0.3) {
      pushFeed(fr, `✂️ ${abbr} trims roster to 53 — waives ${toCut.length} player${toCut.length !== 1 ? 's' : ''}.`);
    }
  }

  if (skipUserTeam) fr.preseasonCpuCutsApplied = true;
  else fr.preseasonCutsApplied = true;
  return results;
}

/** Current active-roster size (base + signed) for the user's own team — used to
 *  drive the manual "cut to 53" screen when autoManagePreseasonCuts is off. */
export function userRosterCutCount(fr: FranchiseState): number {
  const userAbbr = TEAMS[fr.userTeamIdx]?.abbr;
  if (!userAbbr) return 0;
  const db = rosterDbFor(fr)[userAbbr];
  const signed = fr.signings[userAbbr] ?? [];
  return (db?.players.length ?? 0) + signed.length;
}

/** Manually waive one player off the user's own roster (preseason cutdown flow).
 *  Mirrors the free-agent-pool side-effect of performPostPreseasonCuts. */
export function cutUserPlayer(fr: FranchiseState, num: number, pos: string): boolean {
  const userAbbr = TEAMS[fr.userTeamIdx]?.abbr;
  if (!userAbbr) return false;
  const db = rosterDbFor(fr)[userAbbr];
  if (!db) return false;
  let cutPlayer: RatedPlayer | null = null;
  const idx = db.players.findIndex(p => p.num === num && p.pos === pos);
  if (idx >= 0) { cutPlayer = db.players[idx]!; db.players.splice(idx, 1); }
  else {
    const signedArr = fr.signings[userAbbr] ?? [];
    const sIdx = signedArr.findIndex(p => p.num === num && p.pos === pos);
    if (sIdx >= 0) { cutPlayer = signedArr[sIdx]!; signedArr.splice(sIdx, 1); }
  }
  if (!cutPlayer) return false;
  if (!fr.freeAgents) fr.freeAgents = [];
  fr.freeAgents.push({
    player: { ...cutPlayer },
    salaryM: Math.round(cutPlayer.ovr * 0.12 * 10) / 10,
    signed: false, demandedYears: 1, loyaltyModifier: 1.0,
    marketInterest: Math.max(8, cutPlayer.ovr - 14),
  });
  pushRichFeed(fr, {
    type: 'signing',
    headline: `✂️ ROSTER CUT: ${userAbbr} waives ${cutPlayer.name} (${cutPlayer.pos}, OVR ${cutPlayer.ovr})`,
    body: `${cutPlayer.name} was released to reach the 53-man roster limit.`,
    playerTags: [{ name: cutPlayer.name, abbr: userAbbr, pos: cutPlayer.pos, ovr: cutPlayer.ovr }],
    teamTag: userAbbr, icon: '✂️', week: fr.week, season: fr.season,
  });
  return true;
}

/** Locks in the user's manual preseason cuts once their roster is at/under 53. */
export function finalizeUserPreseasonCuts(fr: FranchiseState): boolean {
  if (userRosterCutCount(fr) > ACTIVE_ROSTER_CAP) return false;
  fr.preseasonCutsApplied = true;
  return true;
}

/**
 * Cut (release) a player from a team's roster, applying dead cap if under contract.
 * Returns the dead cap hit in $M (0 if no contract).
 */
export function cutPlayer(fr: FranchiseState, teamAbbr: string, playerKey: string): { deadCap: number; success: boolean } {
  const db = rosterDbFor(fr)[teamAbbr];
  if (!db) return { deadCap: 0, success: false };

  const [numStr, posStr] = playerKey.split('|');
  const playerIdx = db.players.findIndex(p => String(p.num) === numStr && p.pos === posStr);
  if (playerIdx < 0) return { deadCap: 0, success: false };

  const player = db.players[playerIdx]!;
  const yearsRemaining = (player as any).contract?.yearsRemaining ?? 0;
  const deadCapHit = calcDeadCap(player, yearsRemaining);

  // Apply dead cap
  if (!fr.deadCapHits) fr.deadCapHits = {};
  fr.deadCapHits[teamAbbr] = (fr.deadCapHits[teamAbbr] ?? 0) + deadCapHit;

  // Remove from roster
  db.players.splice(playerIdx, 1);

  // Add to free agents
  if (!fr.freeAgents) fr.freeAgents = [];
  const fa: FreeAgent = {
    player: { ...player },
    salaryM: Math.round(player.ovr * 0.14 * 10) / 10,
    signed: false,
    demandedYears: 1,
    loyaltyModifier: 1.0,
    marketInterest: Math.max(10, player.ovr - 10),
  };
  fr.freeAgents.push(fa);

  const feedMsg = deadCapHit > 0
    ? `✂️ RELEASED: ${player.name} (${player.pos}, OVR ${player.ovr}) — $${deadCapHit}M dead cap hit`
    : `✂️ RELEASED: ${player.name} (${player.pos}) — expired contract, no dead cap`;
  pushRichFeed(fr, {
    type: 'signing', headline: feedMsg,
    body: `${player.name} has been released by ${teamAbbr}. ${deadCapHit > 0 ? `Dead cap penalty: $${deadCapHit}M.` : 'No dead cap penalty.'}`,
    playerTags: [{ name: player.name, abbr: teamAbbr, pos: player.pos, ovr: player.ovr }],
    teamTag: teamAbbr, icon: '✂️', week: fr.week, season: fr.season,
  });

  saveFranchise(fr);
  return { deadCap: deadCapHit, success: true };
}

/**
 * Designate a team captain. Captains get morale boosts and enhance teammates.
 */
export function setTeamCaptain(fr: FranchiseState, teamAbbr: string, playerKey: string | null): void {
  if (!fr.teamCaptains) fr.teamCaptains = {};
  if (playerKey === null) {
    delete fr.teamCaptains[teamAbbr];
    return;
  }
  fr.teamCaptains[teamAbbr] = playerKey;
  // Captain morale boost
  if (!fr.playerMorale) fr.playerMorale = {};
  fr.playerMorale[playerKey] = Math.min(100, (fr.playerMorale[playerKey] ?? 70) + 15);
  // Team morale boost
  if (!fr.teamMorale) fr.teamMorale = {};
  const abbr = teamAbbr;
  fr.teamMorale[abbr] = Math.min(100, (fr.teamMorale[abbr] ?? 70) + 5);
  pushFeed(fr, `⭐ ${playerKey.split('|')[1] ?? playerKey} named team captain of ${teamAbbr}!`);
  saveFranchise(fr);
}

/**
 * Get roster cut recommendations — low OVR, declining, or redundant players.
 */
export function getRosterCutRecommendations(fr: FranchiseState, teamAbbr: string): Array<{ playerKey: string; player: RatedPlayer; reason: string; priority: 'high' | 'medium' | 'low' }> {
  const db = rosterDbFor(fr)[teamAbbr];
  if (!db) return [];

  const recs: Array<{ playerKey: string; player: RatedPlayer; reason: string; priority: 'high' | 'medium' | 'low' }> = [];
  const posGroups: Record<string, RatedPlayer[]> = {};

  for (const p of db.players) {
    if (!posGroups[p.pos]) posGroups[p.pos] = [];
    posGroups[p.pos]!.push(p);
  }

  for (const [pos, players] of Object.entries(posGroups)) {
    const sorted = [...players].sort((a, b) => b.ovr - a.ovr);
    sorted.forEach((p, rank) => {
      const age = p.age ?? 25;
      const yearsLeft = (p as any).contract?.yearsRemaining ?? 0;
      const salary = (p as any).contract?.salary ?? 0;
      const playerKey = `${p.num}|${p.pos}`;
      const isDeclining = age >= 34 && p.ovr < 78;
      const isRedundant = rank >= 4 && ['QB', 'RB', 'WR', 'TE', 'CB', 'DE'].includes(pos);
      const isLowValue = salary > 0 && p.ovr < 70 && salary > 5;
      const isWashed = age >= 37 || (age >= 35 && p.ovr < 70);
      const fit = evaluatePlayerTeamFit(fr, TEAMS.findIndex(team => team.abbr === teamAbbr), p);
      const fitNote = fit.reasons[0] ? ` · ${fit.reasons[0]}` : '';

      if (isWashed) recs.push({ playerKey, player: p, reason: `Age ${age} — career likely over (OVR ${p.ovr})`, priority: 'high' });
      else if (isDeclining) recs.push({ playerKey, player: p, reason: `Age ${age}, declining — OVR ${p.ovr}, poor production`, priority: 'high' });
      else if (isLowValue) recs.push({ playerKey, player: p, reason: `Overpaid — OVR ${p.ovr} at $${salary}M/yr`, priority: 'medium' });
      else if (isRedundant && fit.score < 68) recs.push({ playerKey, player: p, reason: `${pos} depth — ranked ${rank + 1} on depth chart${fitNote}`, priority: 'low' });
    });
  }

  return recs.sort((a, b) => {
    const prio = { high: 0, medium: 1, low: 2 };
    return prio[a.priority] - prio[b.priority];
  });
}

// ─── Performance tier thresholds by position (Madden 08 / 2K5 style) ─────────
const PERF_ELITE: Record<string, number> = {
  QB: 22, RB: 16, WR: 16, TE: 12, DE: 14, DT: 10, MLB: 12, OLB: 10,
  CB: 10, SS: 8, FS: 8, OL: 8, K: 6, P: 5,
};
const PERF_SOLID: Record<string, number> = {
  QB: 12, RB: 9, WR: 9, TE: 7, DE: 8, DT: 6, MLB: 7, OLB: 6,
  CB: 6, SS: 5, FS: 5, OL: 5, K: 4, P: 3,
};

/**
 * Apply player progression/regression based on:
 *  - Age-bracket physical peak (Madden 08 / 2K5 curves)
 *  - Position-weighted performance score from game logs
 *  - HC playerDevRating coaching staff multiplier
 *  - Morale engagement modifier
 *  - Capped growth to prevent extreme year-over-year OVR swings
 * Called at end of season.
 */
export type TrainingFocus = 'offense' | 'defense' | 'special_teams' | 'balanced';

/** Position-aware attribute targets for the player development room. */
export type DevelopmentFocusKey =
  | 'spd' | 'agi' | 'str' | 'awr' | 'thp' | 'tha' | 'cat' | 'rte'
  | 'blk' | 'tak' | 'psr' | 'cov' | 'sta' | 'breakTackle' | 'release';

export interface DevelopmentFocusOption {
  key: DevelopmentFocusKey;
  label: string;
  positions: string[];
}

export const DEVELOPMENT_FOCUS_OPTIONS: readonly DevelopmentFocusOption[] = [
  { key: 'spd', label: 'Speed', positions: ['QB', 'RB', 'FB', 'WR', 'TE', 'OL', 'LE', 'RE', 'DT', 'EDGE', 'LB', 'MLB', 'OLB', 'CB', 'FS', 'SS'] },
  { key: 'agi', label: 'Agility', positions: ['QB', 'RB', 'FB', 'WR', 'TE', 'OL', 'CB', 'FS', 'SS'] },
  { key: 'str', label: 'Strength', positions: ['RB', 'FB', 'TE', 'OL', 'LE', 'RE', 'DT', 'EDGE', 'LB', 'MLB', 'OLB', 'FS', 'SS', 'K', 'P'] },
  { key: 'awr', label: 'Awareness', positions: ['QB', 'RB', 'WR', 'TE', 'OL', 'LE', 'RE', 'DT', 'EDGE', 'LB', 'MLB', 'OLB', 'CB', 'FS', 'SS', 'K', 'P'] },
  { key: 'thp', label: 'Throw Power', positions: ['QB'] },
  { key: 'tha', label: 'Throw Accuracy', positions: ['QB'] },
  { key: 'cat', label: 'Catching', positions: ['QB', 'RB', 'FB', 'WR', 'TE'] },
  { key: 'rte', label: 'Route Running', positions: ['RB', 'FB', 'WR', 'TE'] },
  { key: 'blk', label: 'Blocking', positions: ['RB', 'FB', 'TE', 'OL'] },
  { key: 'tak', label: 'Tackling', positions: ['LE', 'RE', 'DT', 'EDGE', 'LB', 'MLB', 'OLB', 'CB', 'FS', 'SS'] },
  { key: 'psr', label: 'Pass Rush', positions: ['LE', 'RE', 'DT', 'EDGE', 'LB', 'MLB', 'OLB'] },
  { key: 'cov', label: 'Coverage', positions: ['LB', 'MLB', 'OLB', 'EDGE', 'CB', 'FS', 'SS'] },
  { key: 'sta', label: 'Stamina', positions: ['QB', 'RB', 'FB', 'WR', 'TE', 'OL', 'LE', 'RE', 'DT', 'EDGE', 'LB', 'MLB', 'OLB', 'CB', 'FS', 'SS', 'K', 'P'] },
  { key: 'breakTackle', label: 'Break Tackle', positions: ['RB', 'FB', 'WR', 'TE'] },
  { key: 'release', label: 'Release', positions: ['WR', 'TE'] },
];

export interface PlayerDevelopmentResult {
  playerKey: string;
  playerName: string;
  focus: DevelopmentFocusKey;
  focusLabel: string;
  outcome: 'success' | 'failure' | 'growth' | 'plateau' | 'decline';
  attributeDelta: number;
  ovrDelta: number;
  message: string;
}

export interface PlayerDevelopmentState {
  manualUsedSeason?: number;
  manualUsedWeek?: number;
  simulationUsedSeason?: number;
  simulationUsedWeek?: number;
  selectedPlayerKey?: string;
  selectedFocus?: DevelopmentFocusKey;
  manualResult?: PlayerDevelopmentResult;
  simulationResults?: PlayerDevelopmentResult[];
}

/** Direct, immediate training boost applied on a bye week / offseason training
 *  session — scaled by the team's Training facility level (fr.facilitiesTraining).
 *  Distinct from applyPerformanceProgression (season-long, performance-driven). */
export const TRAINING_INTENSITY_LABELS = ['Very Low', 'Low', 'Medium', 'High', 'Very High'] as const;

export function applyTeamTraining(fr: FranchiseState, teamAbbr: string, focus: TrainingFocus): { boosted: string[]; groupLabel: string; injured: string[] } {
  const db = rosterDbFor(fr)[teamAbbr];
  if (!db) return { boosted: [], groupLabel: '', injured: [] };
  normalizePlayerCulture(fr);

  const OFF_POS = ['QB', 'RB', 'FB', 'WR', 'TE', 'OL', 'LT', 'LG', 'C', 'RG', 'RT'];
  const DEF_POS = ['DL', 'LE', 'RE', 'DT', 'EDGE', 'LB', 'MLB', 'OLB', 'CB', 'S', 'FS', 'SS'];
  const ST_POS  = ['K', 'P', 'LS'];
  const groupPos =
    focus === 'offense' ? OFF_POS :
    focus === 'defense' ? DEF_POS :
    focus === 'special_teams' ? ST_POS :
    [...OFF_POS, ...DEF_POS, ...ST_POS];

  const trainingLevel = fr.facilitiesTraining ?? 1;
  const intensity = fr.trainingIntensity ?? 2; // 0=Very Low .. 4=Very High
  // Higher intensity → more development reps, but more injury risk (risk/reward).
  const boostChance = 0.10 + trainingLevel * 0.045 + intensity * 0.03; // lvl1/VeryLow ≈14.5% .. lvl5/VeryHigh ≈44.5%
  const medicalLevel = fr.facilitiesMedical ?? 1;
  const injuryChance = Math.max(0, (0.004 + intensity * 0.006) * Math.max(0.4, 1.2 - medicalLevel * 0.15));
  const boosted: string[] = [];
  const injured: string[] = [];
  const existingKeys = new Set((fr.injuries ?? []).map(i => i.playerKey));

  for (const p of db.players) {
    if (!groupPos.includes(p.pos as string)) continue;
    const pk = `${teamAbbr}|${p.num}|${p.pos}`;
    if (existingKeys.has(pk)) continue; // already injured — skip this session entirely
    const staffEffects = resolveStaffEffects(staffAssignmentsForTeam(fr, teamAbbr), p.pos as string);
    if (Math.random() < Math.min(0.25, injuryChance * staffEffects.injuryRisk)) {
      // Practice/camp injuries are short by nature — rarely season-altering.
      const weeksOut = 1 + Math.floor(Math.random() * 2); // 1-2 weeks
      if (!fr.injuries) fr.injuries = [];
      fr.injuries.push({
        playerKey: pk, weeksOut, severity: 'minor',
        description: 'Practice Soft-Tissue Injury',
        cause: 'practice', week: fr.week, season: fr.season,
      });
      injured.push(`${p.name} (${p.pos})`);
      pushRichFeed(fr, {
        type: 'injury',
        headline: `🩹 ${teamAbbr} ${p.pos} ${p.name} tweaked in practice`,
        body: `${p.name} picked up a minor injury during a team practice session in Week ${fr.week}. Expected to miss ${weeksOut} week${weeksOut === 1 ? '' : 's'}.`,
        icon: '🩹', week: fr.week, season: fr.season, teamTag: teamAbbr,
        playerTags: [{ name: p.name, abbr: teamAbbr, pos: p.pos }],
      });
      continue; // injured players skip the boost roll this session
    }
    if (p.ovr >= 99) continue;
    if (Math.random() < Math.min(0.90, boostChance * staffEffects.training * staffEffects.development)) {
      const gain = 1 + (Math.random() < 0.25 ? 1 : 0); // mostly +1, sometimes +2
      p.ovr = Math.min(99, p.ovr + gain);
      boosted.push(`${p.name} (${p.pos}) +${gain}`);
    }
    // Training is a culture touchpoint too: coachability and preferred
    // coaching style affect morale, but the shared resolver stays bounded.
    const culture = resolvePlayerChemistryEffects(fr, p, teamAbbr, { event: 'training' });
    const moraleKey = culturePlayerKey(teamAbbr, p);
    const currentMorale = fr.playerMorale![moraleKey] ?? 70;
    fr.playerMorale![moraleKey] = Math.round(CULTURE_CLAMP(
      currentMorale + CULTURE_CLAMP(culture.moraleDelta * 0.12, -1.5, 1.5), 25, 100,
    ));
  }

  const groupLabel =
    focus === 'offense' ? 'Offense' :
    focus === 'defense' ? 'Defense' :
    focus === 'special_teams' ? 'Special Teams' :
    'Full Roster';

  return { boosted, groupLabel, injured };
}

const DEVELOPMENT_OL_POSITIONS = new Set(['LT', 'LG', 'C', 'RG', 'RT']);

function developmentPositionMatches(option: DevelopmentFocusOption, pos: string): boolean {
  return option.positions.includes(pos) || (option.positions.includes('OL') && DEVELOPMENT_OL_POSITIONS.has(pos));
}

/** Return only the targeted traits that make football sense for a position. */
export function developmentFocusOptionsForPosition(pos: string): DevelopmentFocusOption[] {
  return DEVELOPMENT_FOCUS_OPTIONS.filter(option => developmentPositionMatches(option, pos));
}

function developmentPlayerKey(teamAbbr: string, player: RatedPlayer): string {
  return `${teamAbbr}|${player.num}|${player.pos}`;
}

function developmentPlayerInjured(fr: FranchiseState, playerKey: string): boolean {
  return (fr.injuries ?? []).some(injury => injury.playerKey === playerKey);
}

/** Players eligible for an explicit development action, in a stable useful order. */
export function eligibleDevelopmentPlayers(fr: FranchiseState, teamAbbr: string): RatedPlayer[] {
  const players = rosterDbFor(fr)[teamAbbr]?.players ?? [];
  return players
    .filter(player => !developmentPlayerInjured(fr, developmentPlayerKey(teamAbbr, player)))
    .filter(player => (player.potential ?? 99) > player.ovr || player.ovr < 99)
    .slice()
    .sort((a, b) => ((b.potential ?? 99) - b.ovr) - ((a.potential ?? 99) - a.ovr) || b.ovr - a.ovr);
}

function developmentTypeModifier(player: RatedPlayer): number {
  switch (player.developmentType) {
    case 'HIGH_POTENTIAL': return 0.16;
    case 'LATE_BLOOMER': return 0.10;
    case 'STEADY': return 0.04;
    case 'BOOM_OR_BUST': return 0.02;
    case 'DECLINING_SLOWLY': return -0.05;
    case 'DECLINING_FAST': return -0.14;
    default: return 0;
  }
}

function developmentClamp(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(high, value));
}

function developmentContext(
  fr: FranchiseState,
  teamAbbr: string,
  player: RatedPlayer,
): { potential: number; morale: number; staffDevelopment: number; facility: number; badgeMultiplier: number; score: number; fit: TeamFitEvaluation } {
  normalizePlayerCulture(fr);
  const key = developmentPlayerKey(teamAbbr, player);
  const potential = developmentClamp(Math.max(player.ovr, player.potential ?? 99), 50, 99);
  const morale = developmentClamp(fr.playerMorale?.[key] ?? 70, 25, 100);
  const staff = resolveStaffEffects(staffAssignmentsForTeam(fr, teamAbbr), player.pos);
  const facility = developmentClamp(fr.facilitiesTraining ?? 1, 1, 5);
  const age = player.age ?? 25;
  const ageMod = age <= 22 ? 0.16 : age <= 25 ? 0.09 : age <= 28 ? 0.02 : age <= 31 ? -0.08 : -0.18;
  const roomMod = developmentClamp((potential - player.ovr) / 25, 0, 0.28);
  const badgeMultiplier = badgeDevelopmentMultiplier(player.rankedBadges);
  const teamIdx = TEAMS.findIndex(team => team.abbr === teamAbbr);
  const fit = teamIdx >= 0 ? evaluatePlayerTeamFit(fr, teamIdx, player) : undefined;
  const score = 0.50
    + (player.workEthic ?? 70) / 1000
    + (player.coachability ?? 70) / 1200
    + (morale - 70) / 900
    + (facility - 1) * 0.025
    + (staff.development - 1) * 0.55
    + ageMod
    + roomMod
    + developmentTypeModifier(player)
    + (badgeMultiplier - 1) * 0.6
    + ((fit?.score ?? 50) - 50) / 450;
  return { potential, morale, staffDevelopment: staff.development, facility, badgeMultiplier, score, fit: fit ?? {
    score: 50, footballValue: player.ovr, stage: 'Treadmill', need: 0, reasons: [], roleLabel: 'Developmental role',
    schemeFit: 0, capFit: 0, risk: 0,
  } };
}

function applyDevelopmentAttribute(
  player: RatedPlayer,
  focus: DevelopmentFocusKey,
  delta: number,
  potential: number,
): { attributeDelta: number; ovrDelta: number } {
  const current = Number((player as unknown as Record<string, unknown>)[focus] ?? player.ovr);
  const target = Math.max(current, potential);
  const next = developmentClamp(current + delta, 40, Math.min(99, target));
  const attributeDelta = Math.round(next - current);
  if (attributeDelta !== 0) {
    (player as unknown as Record<string, unknown>)[focus] = next;
  }
  const oldOvr = player.ovr;
  player.ovr = developmentClamp(player.ovr + (delta > 0 ? Math.min(delta, 3) : delta), 50, potential);
  return { attributeDelta, ovrDelta: player.ovr - oldOvr };
}

function saveDevelopmentResult(
  fr: FranchiseState,
  result: PlayerDevelopmentResult,
  kind: 'manual' | 'simulation',
): void {
  const state = fr.playerDevelopment ?? {};
  if (kind === 'manual') {
    state.manualUsedSeason = fr.season;
    state.manualUsedWeek = fr.week;
    state.manualResult = result;
  } else {
    state.simulationUsedWeek = fr.week;
    state.simulationResults = [result, ...(state.simulationResults ?? [])].slice(0, 16);
  }
  fr.playerDevelopment = state;
}

/** Resolve one hands-on session. It is intentionally stronger than simulation,
 * but the three-point session ceiling and potential cap prevent editing-like gains. */
export function resolveManualDevelopment(
  fr: FranchiseState,
  teamAbbr: string,
  playerKey: string,
  focus: DevelopmentFocusKey,
): PlayerDevelopmentResult {
  const existing = fr.playerDevelopment?.manualResult;
  if (fr.playerDevelopment?.manualUsedSeason === fr.season &&
      fr.playerDevelopment?.manualUsedWeek === fr.week && existing) return existing;
  const player = (rosterDbFor(fr)[teamAbbr]?.players ?? []).find(p => developmentPlayerKey(teamAbbr, p) === playerKey);
  const fallback: PlayerDevelopmentResult = {
    playerKey, playerName: 'Unavailable player', focus, focusLabel: 'Development',
    outcome: 'failure', attributeDelta: 0, ovrDelta: 0, message: 'That player is no longer available for this session.',
  };
  if (!player || developmentPlayerInjured(fr, playerKey)) {
    saveDevelopmentResult(fr, fallback, 'manual');
    return fallback;
  }
  let focusOption = DEVELOPMENT_FOCUS_OPTIONS.find(option => option.key === focus);
  if (!focusOption || !developmentPositionMatches(focusOption, player.pos)) {
    const safeFocus = developmentFocusOptionsForPosition(player.pos)[0];
    focus = safeFocus?.key ?? 'awr';
    focusOption = safeFocus;
  }
  const context = developmentContext(fr, teamAbbr, player);
  const successChance = developmentClamp(context.score + 0.04, 0.34, 0.90);
  const success = Math.random() < successChance && context.potential > player.ovr;
  let attributeDelta = 0;
  let ovrDelta = 0;
  if (success) {
    const gain = Math.min(3, context.potential - player.ovr, Math.random() < 0.38 ? 3 : 2);
    ({ attributeDelta, ovrDelta } = applyDevelopmentAttribute(player, focus, gain, context.potential));
    fr.playerMorale![playerKey] = Math.round(developmentClamp(context.morale + 3, 25, 100));
    // Badge tiers are identity milestones, not a second OVR treadmill. Keep
    // manual sessions meaningful while requiring sustained development.
    player.rankedBadges = evolveRankedBadges(player.rankedBadges ?? [], Math.max(2, attributeDelta * 2));
  } else {
    // A failed session costs time and a little confidence, never rating or potential.
    fr.playerMorale![playerKey] = Math.round(developmentClamp(context.morale - 1, 25, 100));
  }
  const focusLabel = focusOption?.label ?? focus;
  const result: PlayerDevelopmentResult = {
    playerKey, playerName: player.name, focus, focusLabel,
    outcome: success ? 'success' : 'failure', attributeDelta, ovrDelta,
    message: success
      ? `${player.name} completed the ${focusLabel} objective: +${attributeDelta} ${focusLabel}${ovrDelta ? ` · +${ovrDelta} OVR` : ''}.`
      : `${player.name} missed the ${focusLabel} benchmark. No rating lost — confidence is regrouping for next week.`,
  };
  saveDevelopmentResult(fr, result, 'manual');
  pushRichFeed(fr, {
    type: 'milestone',
    headline: success ? `🏋 ${player.name} wins a ${focusLabel} rep` : `📋 ${player.name} needs more ${focusLabel} work`,
    body: result.message, icon: success ? '📈' : '📋', week: fr.week, season: fr.season, teamTag: teamAbbr,
    playerTags: [{ name: player.name, abbr: teamAbbr, pos: player.pos, ovr: player.ovr }],
  });
  return result;
}

/** Simulate a varied multi-player development block. This is separate from
 * applyPerformanceProgression, so a weekly simulation cannot double-progress. */
export function simulatePlayerDevelopment(
  fr: FranchiseState,
  teamAbbr: string,
): PlayerDevelopmentResult[] {
  if (fr.playerDevelopment?.simulationUsedSeason === fr.season &&
      fr.playerDevelopment?.simulationUsedWeek === fr.week) {
    return fr.playerDevelopment.simulationResults ?? [];
  }
  const results: PlayerDevelopmentResult[] = [];
  for (const player of eligibleDevelopmentPlayers(fr, teamAbbr)) {
    const options = developmentFocusOptionsForPosition(player.pos);
    const option = options[Math.floor(Math.random() * Math.max(1, options.length))] ?? DEVELOPMENT_FOCUS_OPTIONS[0]!;
    const context = developmentContext(fr, teamAbbr, player);
    const declineChance = developmentClamp(
      (player.age ?? 25) >= 32 ? 0.22 + ((player.age ?? 25) - 32) * 0.06 : 0.035,
      0.02, 0.70,
    );
    const growthChance = developmentClamp(context.score - 0.12, 0.08, 0.78);
    const roll = Math.random();
    let outcome: PlayerDevelopmentResult['outcome'] = 'plateau';
    let attributeDelta = 0;
    let ovrDelta = 0;
    if (roll < growthChance && context.potential > player.ovr) {
      ({ attributeDelta, ovrDelta } = applyDevelopmentAttribute(player, option.key, 1, context.potential));
      outcome = 'growth';
      player.rankedBadges = evolveRankedBadges(player.rankedBadges ?? [], 2);
    } else if (roll >= growthChance && roll < growthChance + declineChance) {
      ({ attributeDelta, ovrDelta } = applyDevelopmentAttribute(player, option.key, -1, context.potential));
      outcome = 'decline';
    }
    const message = outcome === 'growth'
      ? `${player.name} grew in ${option.label}: +${attributeDelta} · OVR ${player.ovr}.`
      : outcome === 'decline'
        ? `${player.name} regressed in ${option.label}: ${attributeDelta} · OVR ${player.ovr}.`
        : `${player.name} held steady through the development block.`;
    results.push({
      playerKey: developmentPlayerKey(teamAbbr, player), playerName: player.name,
      focus: option.key, focusLabel: option.label, outcome, attributeDelta, ovrDelta, message,
    });
    const key = developmentPlayerKey(teamAbbr, player);
    const morale = fr.playerMorale?.[key] ?? 70;
    fr.playerMorale![key] = Math.round(developmentClamp(morale + (outcome === 'growth' ? 1 : outcome === 'decline' ? -1 : 0), 25, 100));
  }
  fr.playerDevelopment = {
    ...(fr.playerDevelopment ?? {}),
    simulationUsedSeason: fr.season,
    simulationUsedWeek: fr.week,
    simulationResults: results,
  };
  const growth = results.filter(result => result.outcome === 'growth').length;
  const decline = results.filter(result => result.outcome === 'decline').length;
  pushRichFeed(fr, {
    type: 'milestone',
    headline: `🏋 PLAYER DEVELOPMENT — ${growth} grew, ${decline} declined`,
    body: `The ${teamAbbr} development block resolved ${results.length} eligible players using potential, habits, morale, facilities, staff and age.`,
    icon: growth >= decline ? '📈' : '📋', week: fr.week, season: fr.season, teamTag: teamAbbr,
  });
  return results;
}

export function applyPerformanceProgression(fr: FranchiseState, teamAbbr: string): void {
  const db = rosterDbFor(fr)[teamAbbr];
  if (!db) return;

  // Pull HC playerDev from coaching profile — wires coaching staff to player growth
  const hcKey = coachKey('HC', teamAbbr);
  const hcPD  = fr.coachProfiles?.[hcKey]?.playerDevRating ?? 70;
  // Coaching multiplier: elite coach = +12% growth chance, poor = −10%
  const coachMult = hcPD >= 85 ? 0.12 : hcPD >= 72 ? 0.06 : hcPD >= 58 ? 0 : -0.10;

  for (const player of db.players) {
    const age        = player.age ?? 25;
    const pos        = player.pos as string;
    const playerKey  = `${teamAbbr}|${player.num}|${pos}`;
    const logs       = fr.playerGameLogs?.[playerKey] ?? [];
    const morale     = fr.playerMorale?.[playerKey] ?? 70;
    const expYears   = (player as { experience_years?: number }).experience_years ?? 3;

    // ── Performance score (position-weighted, last 10 games) ──────────────
    let perfScore = 0;
    if (logs.length > 0) {
      const recent = logs.slice(0, 10);
      for (const log of recent) {
        const st = log.stat;
        if (pos === 'QB')
          perfScore += (st?.passYds ?? 0) / 45 + (st?.passTD ?? 0) * 3.5 - (st?.passInt ?? 0) * 2.5;
        else if (pos === 'RB')
          perfScore += (st?.rushYds ?? 0) / 10 + (st?.rushTD ?? 0) * 4.5;
        else if (pos === 'WR' || pos === 'TE')
          perfScore += (st?.recYds ?? 0) / 9 + (st?.recTD ?? 0) * 4.5;
        else if (['DE', 'DT', 'EDGE', 'MLB', 'OLB'].includes(pos))
          perfScore += (st?.tackles ?? 0) * 0.9 + (st?.sacks ?? 0) * 5.5 + (st?.ints ?? 0) * 4;
        else if (['CB', 'SS', 'FS'].includes(pos))
          perfScore += (st?.tackles ?? 0) * 0.7 + (st?.ints ?? 0) * 7 + (st?.sacks ?? 0) * 3;
        else
          perfScore += 5; // OL / K / P — consistent baseline
      }
      perfScore /= Math.max(1, recent.length);
    } else {
      perfScore = 3; // No snaps — minimal baseline (still in system)
    }

    const eliteBar  = PERF_ELITE[pos] ?? 10;
    const solidBar  = PERF_SOLID[pos] ?? 6;
    const perfTier  = perfScore >= eliteBar ? 2 : perfScore >= solidBar ? 1 : 0;

    // Morale modifier: [-0.20 .. +0.20]
    const moraleMod = Math.max(-0.20, Math.min(0.20, (morale - 70) / 150));

    // ── Age-based Madden 08 / 2K5 growth/decline curve ────────────────────
    // Physical peak brackets: <23 = developing, 23-27 = prime, 28-30 = plateau,
    //                          31-33 = veteran decline, 34+ = rapid regression
    let growthChance = 0, declineChance = 0, maxGain = 1;

    if (age <= 22) {
      // Rapid development — rookies and 2nd-year players
      growthChance  = 0.65 + perfTier * 0.12 + moraleMod * 0.18 + coachMult;
      declineChance = 0.01;
      maxGain = expYears <= 1 ? 3 : 2; // Rookies can jump up to +3 on breakout seasons
    } else if (age <= 25) {
      // Ascending prime — high floor, coaching-driven ceiling
      growthChance  = 0.48 + perfTier * 0.10 + moraleMod * 0.14 + coachMult;
      declineChance = 0.04;
      maxGain = 2;
    } else if (age <= 27) {
      // Peak window — performance-gated growth only
      growthChance  = 0.28 + (perfTier === 2 ? 0.12 : perfTier === 1 ? 0.05 : 0) + moraleMod * 0.08 + coachMult * 0.7;
      declineChance = 0.10;
      maxGain = 1;
    } else if (age <= 30) {
      // Post-prime plateau — decline outweighs growth at average play
      growthChance  = 0.10 + (perfTier === 2 ? 0.08 : 0) + moraleMod * 0.04;
      declineChance = 0.25;
      maxGain = 1;
    } else if (age <= 33) {
      // Veteran regression — only elite play maintains ratings
      growthChance  = 0.03 + (perfTier === 2 ? 0.04 : 0);
      declineChance = 0.45 + (perfTier === 0 ? 0.12 : 0) + (morale < 55 ? 0.08 : 0);
      maxGain = 1;
    } else {
      // Late-career — steep physical decline
      growthChance  = 0.01;
      declineChance = 0.68 + (perfTier === 0 ? 0.15 : 0) + (morale < 50 ? 0.10 : 0);
      maxGain = 1;
    }

    // Clamp probabilities to valid range
    growthChance  = Math.max(0, Math.min(0.92, growthChance));
    declineChance = Math.max(0, Math.min(0.92, declineChance));

    const staffDevelopment = resolveStaffEffects(staffAssignmentsForTeam(fr, teamAbbr), pos).development;
    growthChance = Math.max(0, Math.min(0.98,
      growthChance * staffDevelopment * badgeDevelopmentMultiplier(player.rankedBadges)));
    const roll = Math.random();
    if (roll < growthChance) {
      // Gain — capped per age bracket; breakout only on elite perf + young
      const gain = (perfTier === 2 && maxGain >= 2) ? (Math.random() < 0.45 ? 2 : 1) :
                   (perfTier === 2 && maxGain >= 3 && expYears <= 1) ? (Math.random() < 0.25 ? 3 : 2) : 1;
      const oldOvr = player.ovr;
      player.ovr = Math.min(99, player.ovr + Math.min(gain, maxGain));
      player.rankedBadges = evolveRankedBadges(player.rankedBadges ?? [], Math.min(5, gain * 2));
      if (player.ovr - oldOvr >= 2) {
        pushFeed(fr, `📈 BREAKOUT: ${player.name} (${pos}) +${player.ovr - oldOvr} OVR → ${player.ovr}`);
      }
    } else if (roll < growthChance + declineChance) {
      // Decline — age 35+ occasionally drops 2
      const loss = (age >= 35 && Math.random() < 0.35) ? 2 : 1;
      player.ovr = Math.max(50, player.ovr - loss);
    }

    // Age players by 1 year each season
    player.age = age + 1;

    // Morale: natural decay toward 70, boosted by elite performance, dragged by poor.
    // Personality/team context supplies the additional bounded tendency.
    if (fr.playerMorale) {
      const decay  = (morale - 70) * 0.18;
      const boost  = perfTier === 2 ? 6 : perfTier === 1 ? 2 : -4;
      const culture = resolvePlayerChemistryEffects(fr, player, teamAbbr, { event: 'weekly' });
      const cultureBoost = CULTURE_CLAMP(culture.moraleDelta * 0.18, -2, 2);
      fr.playerMorale[playerKey] = Math.max(25, Math.min(100, morale - decay + boost + cultureBoost));
    }
  }
}

/** Push a plain-text feed message (newest first, capped at 30). */
export function pushFeed(fr: FranchiseState, msg: string): void {
  fr.feed.unshift(msg);
  if (fr.feed.length > 30) fr.feed.length = 30;
}

let _feedCounter = 0;
/** Push a rich interactive news item (newest first, capped at 50). */
export function pushRichFeed(fr: FranchiseState, item: Omit<FeedItem, 'id' | 'timestamp'>): void {
  if (!fr.richFeed) fr.richFeed = [];
  const rich: FeedItem = {
    id: `feed_${Date.now()}_${++_feedCounter}`,
    timestamp: Date.now(),
    ...item,
  };
  fr.richFeed.unshift(rich);
  if (fr.richFeed.length > 50) fr.richFeed.length = 50;
  // Also push to legacy feed for backward compat
  pushFeed(fr, item.headline);
}

/** Build season calendar dates for the given season year */
export function buildSeasonCalendar(season: number): { preseasonStart: string; regularSeasonStart: string; season: number } {
  // Preseason always starts August 15
  const preseasonStart = `${season}-08-15`;
  // Regular season Week 1: first Thursday after Labor Day (first Monday of September)
  // Labor Day = first Monday of September
  const sept1 = new Date(season, 8, 1); // September 1
  const laborDayOffset = (8 - sept1.getDay()) % 7; // days until Monday
  const laborDay = new Date(season, 8, 1 + laborDayOffset);
  // Week 1 starts Thursday after Labor Day (3 days after Monday)
  const week1Thursday = new Date(laborDay.getTime() + 3 * 24 * 60 * 60 * 1000);
  const regularSeasonStart = `${week1Thursday.getFullYear()}-${String(week1Thursday.getMonth() + 1).padStart(2, '0')}-${String(week1Thursday.getDate()).padStart(2, '0')}`;
  return { preseasonStart, regularSeasonStart, season };
}

/** Primetime slot pool — realistic NFL broadcast schedule logic */
const PRIMETIME_SLOTS: Matchup['kickoffTime'][] = ['SNF', 'MNF', 'TNF', 'Sunday_4pm', 'Sunday_1pm'];

function assignPrimetimeSlot(
  week: number,
  homeIdx: number,
  awayIdx: number,
  used: { snf: number; mnf: number; tnf: number },
  teamPrimetime: Map<number, { snf: number; mnf: number; tnf: number }>,
  isRivalry: boolean,
  userTeamIdx: number
): Matchup['kickoffTime'] {
  const getTPT = (i: number) => {
    if (!teamPrimetime.has(i)) teamPrimetime.set(i, { snf: 0, mnf: 0, tnf: 0 });
    return teamPrimetime.get(i)!;
  };
  const homePT = getTPT(homeIdx), awayPT = getTPT(awayIdx);
  const involvesBigMarket = [homeIdx, awayIdx].some(i => [0,1,4,5,8,24,25,28].includes(i));
  const involvesUser = homeIdx === userTeamIdx || awayIdx === userTeamIdx;

  // TNF: weeks 2-16, each team max 2 TNF appearances per season
  const teamCanTNF = homePT.tnf < 2 && awayPT.tnf < 2;
  if (week >= 2 && week <= 16 && used.tnf < 14 && teamCanTNF && (week % 2 === 1 || involvesUser)) {
    used.tnf++; homePT.tnf++; awayPT.tnf++;
    return 'TNF';
  }
  // SNF: each team max 1 SNF appearance per season — marquee matchups only
  const teamCanSNF = homePT.snf < 1 && awayPT.snf < 1;
  if (used.snf < 17 && teamCanSNF && (isRivalry || involvesBigMarket || involvesUser)) {
    used.snf++; homePT.snf++; awayPT.snf++;
    return 'SNF';
  }
  // MNF: each team max 2 MNF appearances per season
  const teamCanMNF = homePT.mnf < 2 && awayPT.mnf < 2;
  if (used.mnf < 18 && teamCanMNF && (involvesUser || involvesBigMarket) && week >= 1) {
    used.mnf++; homePT.mnf++; awayPT.mnf++;
    return 'MNF';
  }
  // Late afternoon window
  if (involvesBigMarket || involvesUser) return 'Sunday_4pm';
  return 'Sunday_1pm';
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

export function saveFranchise(fr: FranchiseState): void {
  const abbr = TEAMS[fr.userTeamIdx]?.abbr ?? 'TEAM';
  normalizePlayerCulture(fr);
  fr.staffAssignments = normalizeStaffAssignments(fr.staffAssignments, abbr, fr.staffProfile);
  normalizeTeamGMs(fr);
  normalizeOwnerEconomy(fr);
  normalizeDraftClassInsights(fr);
  migrateFranchiseConversions(fr);
  ensureScheduleSeed(fr);
  storeFranchiseSnapshot(fr);
}

export function loadFranchise(): FranchiseState | null {
  try {
    const fr = readFranchiseSnapshot();
    if (!fr) return null;
    const abbr = TEAMS[fr.userTeamIdx]?.abbr ?? 'TEAM';
    normalizePlayerCulture(fr);
    fr.staffAssignments = normalizeStaffAssignments(fr.staffAssignments, abbr, fr.staffProfile);
    normalizeTeamGMs(fr);
    normalizeOwnerEconomy(fr);
    normalizeDraftClassInsights(fr);
    const byeWeeksRepaired = repairByeWeeks(fr);
    // Persist the repair so historical box scores stay stable on later loads.
    // Always persist the normalized map so legacy saves receive deterministic
    // GMs exactly once, while existing records and overrides remain intact.
    migrateFranchiseConversions(fr);
    saveFranchise(fr);
    return fr;
  } catch { return null; }
}

/**
 * Migrate completed regular-season and playoff matchups that predate exact
 * live conversion summaries. Returns the number of matchups changed so
 * callers can persist only when the save actually needed repair.
 */
export function migrateFranchiseConversions(fr: FranchiseState): number {
  const matchups = [...(fr.schedule ?? []), ...(fr.playoffs ?? [])];
  let migratedMatchups = 0;
  for (const matchup of matchups) {
    if (migrateMatchupConversions(matchup)) migratedMatchups += 1;
  }
  return migratedMatchups;
}

/**
 * Normalize franchise data arriving through a save-slot import boundary.
 *
 * Save slots can outlive the build that created them, so imported data must
 * receive the same conservative historical conversion migration as the
 * local franchise save path before any UI consumes its matchups.
 */
export function normalizeImportedFranchise(fr: FranchiseState): FranchiseState {
  migrateFranchiseConversions(fr);
  normalizePlayerCulture(fr);
  normalizeOwnerEconomy(fr);
  normalizeDraftClassInsights(fr);
  normalizeSharedPlayerIdentities(fr);
  ensureScheduleSeed(fr);
  return fr;
}

/** Repair the optional bridge on authored, era-generated, custom, and legacy
 * players without changing their ratings or exposing hidden scouting data. */
export function normalizeSharedPlayerIdentities(fr: FranchiseState): void {
  const seen = new Set<RatedPlayer>();
  const ensure = (abbr: string, player: RatedPlayer): void => {
    if (seen.has(player)) return;
    seen.add(player);
    if (player.sharedIdentity) return;
    const personality = generatePersonality(abbr, player.num, player.pos);
    player.sharedIdentity = {
      stableId: `franchise-${abbr}-${player.num}-${player.pos}`,
      origin: 'franchise',
      personality,
      morale: fr.playerMorale?.[`${abbr}|${player.num}|${player.pos}`] ?? 70,
      chemistry: fr.teamChemistry?.[abbr] ?? 70,
      leadership: personality.trait === 'Leader' || personality.trait === 'Mentor' ? 72 : 50,
      rolePreference: player.role ?? player.pos,
      roleLabel: player.role ?? 'Roster contributor',
      contractMotivation: player.contract?.yearsRemaining && player.contract.yearsRemaining <= 1
        ? 'Contract year — wants security' : 'Stable role and fair treatment',
      schemePreferences: [String(player.arch)],
      rivalries: [],
      personalGoals: ['Contribute to team success'],
      developmentOutlook: (player.potential ?? player.ovr) > player.ovr ? 'Room to grow' : 'Established player',
      health: player.inj ?? 70,
      careerLegacy: `${player.careerStats?.length ?? 0} recorded seasons`,
      futureCoachEligible: (player.awr ?? 70) >= 82 || personality.trait === 'Leader',
      mentorScore: personality.trait === 'Mentor' || personality.trait === 'Leader' ? 70 : 35,
      history: player.careerStats?.map(stat => ({ ...stat })) ?? [],
    };
  };
  for (const [abbr, roster] of Object.entries(rosterDbFor(fr))) {
    for (const player of roster?.players ?? []) ensure(abbr, player);
  }
  for (const [abbr, players] of Object.entries(fr.signings ?? {})) {
    for (const player of players ?? []) ensure(abbr, player);
  }
  for (const freeAgent of fr.freeAgents ?? []) ensure('FA', freeAgent.player);
}

/** Backfill consensusHype/boomBustTag/devTrait on prospects saved by a build
 *  that predates them, so legacy classes and custom-edited prospects always
 *  have a stable insight signal instead of `undefined` leaking into the UI.
 *  Computed once per prospect and stored — never recomputed on every render,
 *  which would make a legacy class's hype churn on every reload. */
export function normalizeDraftClassInsights(fr: FranchiseState): void {
  const dc = fr.draftClass;
  const customProspects = Array.isArray(fr.customDraftClass) ? fr.customDraftClass : undefined;
  if (!dc && !customProspects) return;

  // Older imports may keep the edited board separately from the generated
  // DraftClass shell. The custom list is the authored source of truth when it
  // exists; attach it before repairing metadata so every scouting consumer
  // sees the same prospect identities and fields after import.
  if (dc && customProspects) dc.prospects = customProspects;
  const prospects = dc?.prospects ?? customProspects;
  if (!prospects) return;

  prospects.forEach((p, i) => {
    // Older saved classes may predate the detailed scouting-card payload.
    // Repair the optional collections at the save boundary so opening a card
    // cannot crash the whole franchise room.
    p.trueRatings ??= {};
    p.strengths ??= [];
    p.weaknesses ??= [];
    p.collegeStats ??= {};
    p.combine ??= { forty: 0, vertical: 0, bench: 0, threeCone: 0 };
    p.region ??= regionForCollege(p.college);
    if (!p.persona) p.persona = rollProspectPersona(prospectSeed(`${p.id}|${p.name}|${p.pos}`));
    if (!p.collegeRecord) {
      const games = Math.max(1, Number(p.collegeStats?.games ?? 30));
      const seed = prospectSeed(`${p.id}|record`);
      const rate = 0.40 + (seed % 31) / 100;
      const wins = Math.min(games, Math.max(0, Math.round(games * rate)));
      p.collegeRecord = { wins, losses: games - wins };
    }
    if (p.consensusHype === undefined || p.boomBustTag === undefined || p.devTrait === undefined) {
      const hype = rollHypeSignals(p.trueOvr, p.pickNum !== undefined ? p.pickNum - 1 : i);
      if (p.consensusHype === undefined) p.consensusHype = hype.consensusHype;
      if (p.boomBustTag === undefined) p.boomBustTag = hype.boomBustTag;
      if (p.devTrait === undefined) p.devTrait = hype.devTrait;
    }
    if (!p.rankedBadges?.length) {
      const seed = prospectSeed(`${p.id}|badge`);
      const dna = materializeGameplayDNA(
        { ...p.trueRatings, name: p.name, ovr: p.trueOvr },
        String(p.pos),
        seed,
      );
      p.rankedBadges = rankedBadgesForPlayer({
        name: p.name,
        role: String(p.pos),
        ovr: p.trueOvr,
        signatureBadges: dna.signatureBadges,
        seed,
      });
    }
  });
}

export function clearFranchise(): void {
  removeFranchiseSnapshot();
}

// ═══════════════════════════════════════════════════════════════════════════
//   ROOKIE DRAFT MODULE
// ═══════════════════════════════════════════════════════════════════════════

export interface Prospect {
  id: string;
  name: string;
  pos: Position;
  age: number;            // 20-23
  /** Public listed measurements from the prospect's combine profile. */
  height?: number;        // inches
  weight?: number;        // pounds
  college: string;
  hometown: string;
  arch: Archetype;
  /** Career-origin identity is public to the owning franchise, while hidden
   * scouting ratings below remain hidden until the normal scouting gates. */
  sharedIdentity?: RatedPlayer['sharedIdentity'];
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
  /** Scouting region derived from college — public info, always visible. */
  region: ScoutRegion;
  /** Scouting-book strengths/weaknesses — public flavor, but shown progressively
   *  as scoutGrade rises (see revealedTraits() in GameEngine). */
  strengths: string[];
  weaknesses: string[];
  /** College production line — public info, always visible regardless of scouting. */
  collegeStats: Record<string, number>;
  /** Pro-day / combine testing numbers — public info, always visible. */
  combine: { forty: number; vertical: number; bench: number; threeCone: number };
  /** Public "buzz" score (0-100) — media/consensus hype rolled with its own
   *  independent variance at generation time. NOT derived from trueOvr, so a
   *  prospect can be over- or under-hyped relative to their real talent —
   *  always visible (it is public chatter, not a hidden rating). Optional so
   *  legacy saves (predating this field) stay valid until normalized. */
  consensusHype?: number;
  /** Deterministic outcome-variance tag from the trueOvr/consensusHype gap,
   *  set once at generation time. Gated behind scoutGrade in reports — see
   *  prospectInsightReveal() — so it reads as a scouting conclusion, not a
   *  spoiler. */
  boomBustTag?: 'Safe' | 'Balanced' | 'Boom/Bust';
  /** Deterministic development-curve tag, independent of trueOvr magnitude.
   *  Revealed at a higher scoutGrade threshold than boomBustTag. */
  devTrait?: 'Quick Learner' | 'Standard Curve' | 'Project';
  /** Hidden until scouting unlocks the prospect's development conclusion. */
  rankedBadges?: RankedBadge[];
  /** Public college record and a separately-scoped human scouting profile.
   *  These are optional so older saved classes remain loadable. */
  collegeRecord?: { wins: number; losses: number };
  persona?: ProspectPersona;
}

export type ScoutRegion = 'Northeast' | 'Southeast' | 'Midwest' | 'Southwest' | 'West Coast';

export interface ProspectPersona {
  workEthic: 'Elite Motor' | 'Steady Professional' | 'Needs Structure' | 'Question Mark' | 'First In, Last Out' | 'Relentless Motor' | 'Lazy Work Ethic';
  coachability: 'Highly Coachable' | 'Selective Learner' | 'Independent Streak' | 'Clipboard General' | 'Uncoachable';
  competitiveness: 'Relentless Competitor' | 'Composed Competitor' | 'Volatile Competitor' | 'Hyper-Competitive' | 'Glass Mentality';
  lockerRoom: 'Connector' | 'Quiet Teammate' | 'Strong Personality' | 'Natural Leader' | 'Locker Room Spark' | 'Locker Room Cancer' | 'Stoic Assassin';
  offField: 'Grounded' | 'Private' | 'High Maintenance' | 'Community-Minded' | 'Social Media Savvy' | 'Fashion Icon' | 'Off-Field Distraction' | 'Fad Diet Devotee';
  motivation: 'Team Success' | 'Mastery' | 'Recognition' | 'Opportunity' | 'Legacy Builder' | 'Chip on Shoulder' | 'Contract Year Surge';
}

export const SCOUT_REGIONS: ScoutRegion[] = [
  'Northeast', 'Southeast', 'Midwest', 'Southwest', 'West Coast',
];

export const SCOUT_POINT_BANK_CAP = 24;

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
  scoutingLastAwardedWeek?: number;
  /** One active regional assignment; scouting actions require this region. */
  regionalFocus?: ScoutRegion;
  /** Colleges the user has attended a pro day at (scouts every prospect from that school at once). */
  proDaysAttended?: string[];
  /** Lifetime scouting points spent on this class (scout reports + film + pro
   *  days). Drives scoutingInvestmentTier() — used for report insight quality,
   *  never for the underlying trueOvr distribution, so a low-spend team keeps
   *  a real shot at a gem. */
  totalPointsSpent?: number;
}

const COLLEGES = [
  'Alabama', 'Georgia', 'Ohio State', 'Michigan', 'Texas', 'Oregon', 'LSU',
  'Penn State', 'Notre Dame', 'USC', 'Florida', 'Clemson', 'Tennessee',
  'Oklahoma', 'Miami', 'Auburn', 'Wisconsin', 'Iowa', 'Washington', 'Utah',
  'Texas A&M', 'Florida State', 'Stanford', 'TCU', 'North Carolina',
  'Pittsburgh', 'Mississippi', 'Kentucky', 'Indiana', 'Boise State',
  'Colorado', 'Arizona', 'Cincinnati', 'NC State', 'Kansas State',
];

const HOMETOWNS = [...SHARED_HOMETOWNS];
const PROSPECT_FIRSTS = [...SHARED_FIRST_NAMES];
const PROSPECT_LASTS = [...SHARED_LAST_NAMES];

/** Position weights for a realistic 224-prospect class (rough NFL distribution). */
const POS_WEIGHTS: Array<{ pos: Position; w: number }> = [
  { pos: 'QB', w: 14 },  { pos: 'RB', w: 18 },
  { pos: 'WR', w: 30 },  { pos: 'TE', w: 12 },
  { pos: 'LT', w: 10 },  { pos: 'LG', w: 10 }, { pos: 'C', w: 8 },
  { pos: 'RG', w: 10 },  { pos: 'RT', w: 10 },
  { pos: 'LE', w: 12 },  { pos: 'DT', w: 18 }, { pos: 'RE', w: 12 },
  { pos: 'MLB', w: 14 }, { pos: 'OLB', w: 18 }, { pos: 'EDGE', w: 18 },
  { pos: 'CB', w: 22 },  { pos: 'FS', w: 8 },  { pos: 'SS', w: 8 },
  { pos: 'K', w: 4 },    { pos: 'P', w: 4 },
];

/** Era-adjusted position weights: earlier (run-heavy) eras value RB/OL/DL more
 *  and pass-catchers less; later (pass-heavy) eras invert that. Scaled off
 *  each era's `ratingMods.passBonus` (-14 in the 70s up to +12 in the 10s). */
function posWeightsForEra(eraId?: EraId): Array<{ pos: Position; w: number }> {
  if (!eraId || eraId === 'modern') return POS_WEIGHTS;
  const passBonus = getEra(eraId).ratingMods.passBonus; // roughly -14..+12
  const passSkew = passBonus / 14; // -1..~0.86
  const RUN_HEAVY_POS = new Set<Position>(['RB', 'LT', 'LG', 'C', 'RG', 'RT', 'LE', 'DT', 'RE']);
  const PASS_HEAVY_POS = new Set<Position>(['WR', 'TE', 'QB', 'CB', 'FS', 'SS']);
  return POS_WEIGHTS.map(e => {
    let w = e.w;
    if (RUN_HEAVY_POS.has(e.pos))  w *= (1 - passSkew * 0.35);
    if (PASS_HEAVY_POS.has(e.pos)) w *= (1 + passSkew * 0.35);
    return { pos: e.pos, w: Math.max(1, w) };
  });
}

function pickPos(eraId?: EraId): Position {
  const weights = posWeightsForEra(eraId);
  const total = weights.reduce((a, b) => a + b.w, 0);
  let r = Math.random() * total;
  for (const e of weights) { r -= e.w; if (r <= 0) return e.pos; }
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
  EDGE:['Pass Rusher', 'Hybrid', 'Run Stopper'],
  CB: ['Ball Hawk', 'Hybrid', 'Run Stopper'],
  FS: ['Ball Hawk', 'Hybrid'],
  SS: ['Run Stopper', 'Ball Hawk', 'Hybrid'],
  K:  ['Power Leg', 'Accuracy', 'Directional'],
  P:  ['Power Leg', 'Directional', 'Accuracy'],
};

/** Distribution of true OVR across the 224-pick class. Capped at 85 overall so
 *  even the #1 pick is a projection, not a guaranteed superstar — parity with
 *  the general roster power curve. */
function rollTrueOvr(overallPickIdx: number): number {
  // First 32 trend much higher; later picks trail off.
  if (overallPickIdx < 6)   return ri(80, 85);
  if (overallPickIdx < 24)  return ri(75, 81);
  if (overallPickIdx < 60)  return ri(70, 76);
  if (overallPickIdx < 110) return ri(65, 71);
  if (overallPickIdx < 170) return ri(60, 66);
  return ri(52, 61);
}

/** Maps a college to its scouting region (public info, used for the Scouting Hub's
 *  region filter & "Regional Focus" passive scouting assignment). */
const COLLEGE_REGION: Record<string, ScoutRegion> = {
  'Alabama': 'Southeast', 'Georgia': 'Southeast', 'Ohio State': 'Midwest', 'Michigan': 'Midwest',
  'Texas': 'Southwest', 'Oregon': 'West Coast', 'LSU': 'Southeast', 'Penn State': 'Northeast',
  'Notre Dame': 'Midwest', 'USC': 'West Coast', 'Florida': 'Southeast', 'Clemson': 'Southeast',
  'Tennessee': 'Southeast', 'Oklahoma': 'Southwest', 'Miami': 'Southeast', 'Auburn': 'Southeast',
  'Wisconsin': 'Midwest', 'Iowa': 'Midwest', 'Washington': 'West Coast', 'Utah': 'West Coast',
  'Texas A&M': 'Southwest', 'Florida State': 'Southeast', 'Stanford': 'West Coast', 'TCU': 'Southwest',
  'North Carolina': 'Southeast', 'Pittsburgh': 'Northeast', 'Mississippi': 'Southeast',
  'Kentucky': 'Southeast', 'Indiana': 'Midwest', 'Boise State': 'West Coast', 'Colorado': 'Southwest',
  'Arizona': 'Southwest', 'Cincinnati': 'Midwest', 'NC State': 'Southeast', 'Kansas State': 'Southwest',
};
function regionForCollege(college: string): ScoutRegion {
  return COLLEGE_REGION[college] ?? 'Midwest';
}

function pickN<T>(arr: T[], n: number): T[] {
  const pool = [...arr]; const out: T[] = [];
  while (out.length < n && pool.length) out.push(pool.splice(ri(0, pool.length - 1), 1)[0]!);
  return out;
}

const STRENGTH_POOL: Record<string, string[]> = {
  common: ['High football IQ', 'Team-first leader', 'Durable, rarely misses games'],
  QB: ['Elite arm talent', 'Pinpoint deep accuracy', 'Extends plays with legs', 'Reads defenses quickly'],
  RB: ['Explosive burst through the hole', 'Elite contact balance', 'Reliable pass-catcher out of backfield'],
  WR: ['Elite top-end speed', 'Sticky hands, low drop rate', 'Wins contested catches'],
  TE: ['Mismatch nightmare in the seam', 'Physical, willing blocker'],
  OL: ['Anchors well vs. bull rush', 'Elite footwork in pass pro', 'Mauler in the run game'],
  DL: ['Explosive first step', 'Powerful hands, sheds blocks', 'Relentless motor'],
  LB: ['Sideline-to-sideline range', 'Instinctive run defender', 'Blitz disruptor'],
  DB: ['Elite ball skills', 'Fluid hips in coverage', 'Physical press coverage'],
  K: ['Strong leg, deep range', 'Consistent under pressure'],
  P: ['Excellent hang time', 'Pins opponents deep'],
};
const WEAKNESS_POOL: Record<string, string[]> = {
  common: ['Injury history a concern', 'Needs to add strength', 'Inconsistent effort on tape'],
  QB: ['Struggles under pressure', 'Erratic deep ball', 'Locks onto first read'],
  RB: ['Ball security issues', 'Limited receiving skillset'],
  WR: ['Route tree needs refinement', 'Struggles vs. press coverage'],
  TE: ['Below-average blocker', 'Limited route separation'],
  OL: ['Struggles vs. speed rushers', 'Needs technique polish'],
  DL: ['Loses leverage vs. double teams', 'Limited pass-rush moves'],
  LB: ['Struggles in man coverage', 'Overruns plays'],
  DB: ['Grabby, draws flags', 'Struggles vs. bigger receivers'],
  K: ['Accuracy dips beyond 50 yards'],
  P: ['Inconsistent directional placement'],
};
function posGroupKey(pos: Position): string {
  if (['LT', 'LG', 'C', 'RG', 'RT'].includes(pos)) return 'OL';
  if (['LE', 'DT', 'RE'].includes(pos)) return 'DL';
  if (['MLB', 'OLB', 'EDGE'].includes(pos)) return 'LB';
  if (['CB', 'FS', 'SS'].includes(pos)) return 'DB';
  return pos as string;
}
function generateTraits(pos: Position): { strengths: string[]; weaknesses: string[] } {
  const g = posGroupKey(pos);
  const sPool = [...(STRENGTH_POOL[g] ?? []), ...STRENGTH_POOL.common!];
  const wPool = [...(WEAKNESS_POOL[g] ?? []), ...WEAKNESS_POOL.common!];
  return { strengths: pickN(sPool, 3), weaknesses: pickN(wPool, 2) };
}

/** Public pro-day/combine testing numbers — visible regardless of scouting investment. */
function generateCombine(pos: Position, ovr: number, ratings: Prospect['trueRatings']): Prospect['combine'] {
  const spd = ratings.spd ?? ovr, str = ratings.str ?? ovr, agi = ratings.agi ?? ovr;
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  const forty = clamp(4.90 - (spd - 70) * 0.012 + ri(-4, 4) / 100, 4.25, 5.35);
  const vertical = clamp(30 + (agi - 70) * 0.25 + ri(-2, 2), 24, 44);
  const bench = clamp(15 + (str - 70) * 0.4 + ri(-2, 2), 6, 34);
  const threeCone = clamp(7.10 - (agi - 70) * 0.010 + ri(-4, 4) / 100, 6.50, 7.90);
  return {
    forty: Math.round(forty * 100) / 100,
    vertical: Math.round(vertical),
    bench: Math.round(bench),
    threeCone: Math.round(threeCone * 100) / 100,
  };
}

function generateProspectSize(pos: Position): { height: number; weight: number } {
  const ranges: Record<string, { height: [number, number]; weight: [number, number] }> = {
    QB:  { height: [73, 78], weight: [205, 245] },
    RB:  { height: [68, 73], weight: [195, 235] },
    WR:  { height: [69, 76], weight: [175, 225] },
    TE:  { height: [74, 80], weight: [235, 275] },
    OL:  { height: [75, 80], weight: [295, 345] },
    DL:  { height: [73, 79], weight: [275, 325] },
    LB:  { height: [72, 77], weight: [220, 265] },
    DB:  { height: [69, 75], weight: [175, 215] },
    K:   { height: [70, 75], weight: [175, 220] },
    P:   { height: [70, 76], weight: [185, 230] },
  };
  const range = ranges[posGroupKey(pos)] ?? { height: [71, 77], weight: [190, 250] };
  return {
    height: ri(range.height[0], range.height[1]),
    weight: ri(range.weight[0] / 5, range.weight[1] / 5) * 5,
  };
}

/** Stable name selection keeps a newly generated class varied without making
 * the name depend on a save/load-time random stream. */
function stableProspectName(year: number, index: number, used: Set<string>): string {
  const hash = (value: number): number => {
    let h = (value ^ 0x9e3779b9) >>> 0;
    h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
    h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
    return (h ^ (h >>> 16)) >>> 0;
  };
  for (let attempt = 0; attempt < PROSPECT_FIRSTS.length * PROSPECT_LASTS.length; attempt++) {
    const seed = hash(year * 997 + index * 7919 + attempt * 1013);
    const name = `${PROSPECT_FIRSTS[seed % PROSPECT_FIRSTS.length]} ${PROSPECT_LASTS[Math.floor(seed / PROSPECT_FIRSTS.length) % PROSPECT_LASTS.length]}`;
    if (!used.has(name)) {
      used.add(name);
      return name;
    }
  }
  const fallback = `${PROSPECT_FIRSTS[index % PROSPECT_FIRSTS.length]} ${PROSPECT_LASTS[Math.floor(index / PROSPECT_FIRSTS.length) % PROSPECT_LASTS.length]}`;
  used.add(fallback);
  return fallback;
}

/** Public college-production stat line — position-appropriate, visible regardless of scouting. */
function generateCollegeStats(pos: Position, ovr: number): Record<string, number> {
  const tier = clampN((ovr - 50) / 35, 0, 1);
  const g = ri(24, 38);
  if (pos === 'QB') return { games: g, passYds: Math.round(2200 + tier * 2400 + ri(-200, 200)), passTD: Math.round(16 + tier * 22 + ri(-3, 3)), passInt: Math.max(2, Math.round(12 - tier * 7 + ri(-2, 2))), cmpPct: Math.round((58 + tier * 10 + ri(-2, 2)) * 10) / 10 };
  if (pos === 'RB') return { games: g, rushYds: Math.round(1400 + tier * 1800 + ri(-150, 150)), rushTD: Math.round(10 + tier * 14 + ri(-2, 2)), ypc: Math.round((4.4 + tier * 1.6 + ri(-3, 3) / 10) * 10) / 10 };
  if (pos === 'WR' || pos === 'TE') return { games: g, rec: Math.round(80 + tier * 90 + ri(-10, 10)), recYds: Math.round(1100 + tier * 1500 + ri(-100, 100)), recTD: Math.round(8 + tier * 12 + ri(-2, 2)) };
  if (['LT', 'LG', 'C', 'RG', 'RT'].includes(pos)) return { games: g, starts: Math.round(g * 0.85), sacksAllowed: Math.max(1, Math.round(10 - tier * 8 + ri(-2, 2))) };
  if (['LE', 'DT', 'RE'].includes(pos)) return { games: g, tackles: Math.round(70 + tier * 70 + ri(-10, 10)), sacks: Math.round(6 + tier * 14 + ri(-2, 2)), tfl: Math.round(10 + tier * 12 + ri(-2, 2)) };
  if (['MLB', 'OLB', 'EDGE'].includes(pos)) return { games: g, tackles: Math.round(160 + tier * 140 + ri(-15, 15)), sacks: Math.round(3 + tier * 10 + ri(-2, 2)), ints: ri(0, 4) };
  if (pos === 'CB' || pos === 'FS' || pos === 'SS') return { games: g, tackles: Math.round(90 + tier * 70 + ri(-10, 10)), ints: Math.round(3 + tier * 8 + ri(-1, 1)), pbu: Math.round(15 + tier * 20 + ri(-3, 3)) };
  if (pos === 'K') return { games: g, fgPct: Math.round((72 + tier * 20 + ri(-3, 3)) * 10) / 10, longFG: Math.round(48 + tier * 14) };
  if (pos === 'P') return { games: g, puntAvg: Math.round((41 + tier * 7 + ri(-2, 2)) * 10) / 10 };
  return { games: g };
}

function rollTrueRatings(pos: Position, ovr: number, eraId?: EraId) {
  const base = ovr;
  const j = (delta: number) => clampN(base + ri(-8, 8) + delta, 35, 99);
  // Earlier eras had a lower passing-skill ceiling (option/run offenses,
  // less refined route trees); later eras trend higher. Modern is neutral.
  const passBonus = eraId && eraId !== 'modern' ? getEra(eraId).ratingMods.passBonus : 0;
  const passSkew = Math.round(passBonus * 0.5); // 70s ≈ -7, 10s ≈ +6
  const r: Prospect['trueRatings'] = {};
  if (pos === 'QB') {
    r.thp = j(2 + passSkew); r.tha = j(1 + passSkew); r.awr = j(-2); r.spd = j(-12); r.agi = j(-6);
  } else if (pos === 'RB') {
    r.spd = j(4); r.agi = j(3); r.str = j(-2); r.cat = j(-8); r.awr = j(-6);
  } else if (pos === 'WR') {
    r.spd = j(5); r.cat = j(2 + Math.round(passSkew * 0.6)); r.rte = j(passSkew); r.agi = j(2); r.str = j(-12);
  } else if (pos === 'TE') {
    r.cat = j(0); r.str = j(-2); r.spd = j(-6); r.rte = j(-2);
  } else if (['LT','LG','C','RG','RT'].includes(pos)) {
    r.str = j(6); r.awr = j(-2); r.spd = j(-22); r.agi = j(-10);
  } else if (['LE','DT','RE'].includes(pos)) {
    r.str = j(5); r.psr = j(2); r.spd = j(-8); r.tak = j(2);
  } else if (['MLB','OLB','EDGE'].includes(pos)) {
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

/** Rolls the independent public-hype + outcome-variance signals for a
 *  prospect at generation time. `consensusHype` is anchored loosely to draft
 *  slot (early picks draw more buzz) but carries its own noise band wide
 *  enough to diverge sharply from `trueOvr` — that gap is what produces
 *  believable hidden-gem / bust outcomes later, independent of how much a
 *  team spends scouting. Computed once and stored; never recomputed from
 *  volatile state so it survives save/reload. */
function rollHypeSignals(trueOvr: number, overallIdx: number): {
  consensusHype: number; boomBustTag: NonNullable<Prospect['boomBustTag']>; devTrait: NonNullable<Prospect['devTrait']>;
} {
  const slotHype = clampN(90 - overallIdx * 0.32, 40, 92);
  const consensusHype = clampN(slotHype + ri(-16, 16), 28, 99);
  const gap = Math.abs(trueOvr - consensusHype);
  const boomBustTag: NonNullable<Prospect['boomBustTag']> = gap >= 16 ? 'Boom/Bust' : gap >= 8 ? 'Balanced' : 'Safe';
  const devRoll = ri(1, 100);
  const devTrait: NonNullable<Prospect['devTrait']> = devRoll <= 22 ? 'Quick Learner' : devRoll <= 80 ? 'Standard Curve' : 'Project';
  return { consensusHype, boomBustTag, devTrait };
}

// Updated and expanded Prospect Persona attributes matching your new trait system

const PERSONA_WORK_ETHIC: ProspectPersona['workEthic'][] = [ 'Elite Motor', 'Steady Professional', 'Needs Structure', 'Question Mark', 'First In, Last Out', 'Relentless Motor', 'Lazy Work Ethic'
];

const PERSONA_COACHABILITY: ProspectPersona['coachability'][] = [ 'Highly Coachable', 'Selective Learner', 'Independent Streak', 'Clipboard General', 'Uncoachable' 
];

const PERSONA_COMPETITION: ProspectPersona['competitiveness'][] = [
  'Relentless Competitor', 
  'Composed Competitor', 
  'Volatile Competitor',
  'Hyper-Competitive',      // Obsessive drive to win every rep
  'Glass Mentality'         // Folds under adversity
];

const PERSONA_LOCKER: ProspectPersona['lockerRoom'][] = [ 'Connector', 'Quiet Teammate', 
  'Strong Personality', 
  'Natural Leader',
  'Locker Room Spark',      // High energy / Jameis Winston vibes
  'Locker Room Cancer',     // Drama and chemistry killer
  'Stoic Assassin'          // Quiet killer instinct
];

const PERSONA_OFF_FIELD: ProspectPersona['offField'][] = [ 'Grounded', 'Private', 'High Maintenance', 'Community-Minded', 'Social Media Savvy', 'Fashion Icon', 'Off-Field Distraction', 'Fad Diet Devotee' 
];

const PERSONA_MOTIVATION: ProspectPersona['motivation'][] = [ 'Team Success', 'Mastery', 'Recognition', 'Opportunity', 'Legacy Builder', 'Chip on Shoulder', 'Contract Year Surge' 
];

/** Stable human-profile roll that is independent of hidden football ratings.
 *  The profile is stored once on the prospect so scouting feels like learning
 *  a person instead of re-rolling a personality on every report open. */
function rollProspectPersona(seed: number): ProspectPersona {
  let s = (seed ^ 0x6d2b79f5) >>> 0;
  const next = (limit: number): number => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s % limit;
  };
  return {
    workEthic: PERSONA_WORK_ETHIC[next(PERSONA_WORK_ETHIC.length)]!,
    coachability: PERSONA_COACHABILITY[next(PERSONA_COACHABILITY.length)]!,
    competitiveness: PERSONA_COMPETITION[next(PERSONA_COMPETITION.length)]!,
    lockerRoom: PERSONA_LOCKER[next(PERSONA_LOCKER.length)]!,
    offField: PERSONA_OFF_FIELD[next(PERSONA_OFF_FIELD.length)]!,
    motivation: PERSONA_MOTIVATION[next(PERSONA_MOTIVATION.length)]!,
  };
}

function prospectSeed(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) h = Math.imul(h ^ value.charCodeAt(i), 16777619);
  return h >>> 0;
}

function generateCollegeRecord(ovr: number, games: number): { wins: number; losses: number } {
  const winRate = clampN(0.42 + (ovr - 55) * 0.008 + ri(-7, 7) / 100, 0.25, 0.85);
  const wins = Math.round(games * winRate);
  return { wins, losses: Math.max(0, games - wins) };
}

let _prospectCounter = 0;
function makeProspect(overallIdx: number, eraId?: EraId, year = 0, usedNames = new Set<string>()): Prospect {
  const pos = pickPos(eraId);
  const trueOvr = rollTrueOvr(overallIdx);
  const archs = ARCH_BY_POS[pos] ?? ['Hybrid'];
  const arch = archs[ri(0, archs.length - 1)]!;
  const name = stableProspectName(year, overallIdx, usedNames);
  // Initial public estimate: noisy +/- 8 wobble around true. Scouting tightens.
  // Note: this value stays hidden from the UI entirely until scoutGrade > 0 —
  // see revealedOvr() in GameEngine's Draft Lobby / Scouting Hub renderers.
  const noise = ri(-8, 8);
  const scoutedOvr = clampN(trueOvr + noise, 45, 85);
  const college = COLLEGES[ri(0, COLLEGES.length - 1)]!;
  const trueRatings = rollTrueRatings(pos, trueOvr, eraId);
  const traits = generateTraits(pos);
  const size = generateProspectSize(pos);
  const hype = rollHypeSignals(trueOvr, overallIdx);
  const games = 24 + ri(0, 14);
  _prospectCounter++;
  return {
    id: `p${_prospectCounter}_${Date.now() % 100000}`,
    name,
    pos,
    age: ri(20, 23),
    height: size.height,
    weight: size.weight,
    college,
    hometown: HOMETOWNS[ri(0, HOMETOWNS.length - 1)]!,
    arch,
    trueOvr,
    scoutedOvr,
    scoutGrade: 0,
    trueRatings,
    region: regionForCollege(college),
    strengths: traits.strengths,
    weaknesses: traits.weaknesses,
    collegeStats: { ...generateCollegeStats(pos, trueOvr), games },
    combine: generateCombine(pos, trueOvr, trueRatings),
    collegeRecord: generateCollegeRecord(trueOvr, games),
    persona: rollProspectPersona(prospectSeed(`${year}|${overallIdx}|${name}|${pos}`)),
    consensusHype: hype.consensusHype,
    boomBustTag: hype.boomBustTag,
    devTrait: hype.devTrait,
  };
}

/** Build the 224-pick draft order: non-playoff teams worst→best (1-18),
 *  then losers of each playoff round (WC=19-30, DIV=31-38, CC=39-40, SB=41-42),
 *  then the SB winner picks last (32). For rounds 2-7, repeat the same
 *  round-1 order. */
export function computeDraftOrder(fr: FranchiseState): number[] {
  const playoffStartWeek = franchiseSeasonRules(fr.season, fr.eraId).playoffStartWeek;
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
    if (m.week === playoffStartWeek) lostInWC.push(loser);
    else if (m.week === playoffStartWeek + 1) lostInDIV.push(loser);
    else if (m.week === playoffStartWeek + 2) lostInCC.push(loser);
    else if (m.week === playoffStartWeek + 3) lostInSB = loser;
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
// Fictional, non-real-NFL-draftee prospects (see team-name-canon convention) —
// distinct hand-authored classes per draft year so the board doesn't repeat the
// same names every season. Only the 2027 class is hand-authored today; other
// modern-era years fall back to full procedural generation.
const CANON_PROSPECTS_BY_YEAR: Record<number, Array<{ name: string; pos: Position; arch: Archetype; trueOvr: number; college: string; age: number }>> = {
  2027: [
    { name: 'Arthur Person',  pos: 'QB', arch: 'Gunslinger',        trueOvr: 85, college: 'Texas',          age: 21 },
    { name: 'Jeremy Baker',   pos: 'WR', arch: 'Route Technician',  trueOvr: 84, college: 'Ohio State',      age: 21 },
    { name: 'Leo Vance',      pos: 'CB', arch: 'Shutdown Corner',   trueOvr: 83, college: 'Notre Dame',      age: 21 },
    { name: 'Colton Steel',   pos: 'RE', arch: 'Pass Rusher',       trueOvr: 84, college: 'Texas',           age: 21 },
    { name: 'Daniel Rivers',  pos: 'QB', arch: 'Dual Threat',       trueOvr: 82, college: 'Oregon',          age: 21 },
    { name: 'Dylan Knight',   pos: 'LE', arch: 'Pass Rusher',       trueOvr: 83, college: 'South Carolina',  age: 20 },
    { name: 'Cameron Taylor', pos: 'WR', arch: 'Deep Threat',       trueOvr: 82, college: 'Auburn',          age: 21 },
    { name: 'Jordon Ridge',   pos: 'LT', arch: 'Pass Protector',    trueOvr: 81, college: 'LSU',             age: 21 },
  ],
};

/** Generate a fresh 224-prospect class for the given draft year.
 *  `eraId` (defaults to 'modern') shifts position mix and rating ceilings to
 *  match that era's offensive/defensive flavor (see posWeightsForEra /
 *  rollTrueRatings). The hand-authored CANON_PROSPECTS_BY_YEAR names are
 *  fictional modern-day flavor prospects (never real draftees) seeded only
 *  into their specific modern-era draft year; other years — and every era
 *  class — are fully procedural. */
export function generateDraftClass(year: number, eraId?: EraId): DraftClass {
  const profile = getEraYearProfile(eraId ?? 'modern', year);
  eraId = profile.eraId;
  year = profile.year;
  const isModernEra = eraId === 'modern';
  const prospects: Prospect[] = [];
  const usedNames = new Set<string>();
  const canonicalNames = new Set<string>();
  const canonForYear = isModernEra ? CANON_PROSPECTS_BY_YEAR[year] : undefined;
  // Seed canon names first (locked into the top of the board) — modern only.
  if (canonForYear) {
    for (const c of canonForYear) {
      _prospectCounter++;
      const noise = ri(-4, 4);
      const cappedOvr = Math.min(85, c.trueOvr);
      const trueRatings = rollTrueRatings(c.pos, cappedOvr);
      const traits = generateTraits(c.pos);
      const hype = rollHypeSignals(cappedOvr, prospects.length);
        const games = 24 + ri(0, 14);
      prospects.push({
        id: `p${_prospectCounter}_${Date.now() % 100000}`,
        name: c.name,
        pos: c.pos,
        age: c.age,
        ...generateProspectSize(c.pos),
        college: c.college,
        hometown: HOMETOWNS[ri(0, HOMETOWNS.length - 1)]!,
        arch: c.arch,
        trueOvr: cappedOvr,
        scoutedOvr: clampN(cappedOvr + noise, 45, 85),
        scoutGrade: 0,
        trueRatings,
        region: regionForCollege(c.college),
        strengths: traits.strengths,
        weaknesses: traits.weaknesses,
          collegeStats: { ...generateCollegeStats(c.pos, cappedOvr), games },
        combine: generateCombine(c.pos, cappedOvr, trueRatings),
          collegeRecord: generateCollegeRecord(cappedOvr, games),
          persona: rollProspectPersona(prospectSeed(`${year}|${prospects.length}|${c.name}|${c.pos}`)),
        consensusHype: hype.consensusHype,
        boomBustTag: hype.boomBustTag,
        devTrait: hype.devTrait,
      });
      usedNames.add(c.name);
      canonicalNames.add(c.name);
    }
  }
  for (let i = prospects.length; i < 224; i++) prospects.push(makeProspect(i, eraId, year, usedNames));
  // Sort by true OVR descending so the natural order roughly matches "consensus board"
  prospects.sort((a, b) => b.trueOvr - a.trueOvr);
  // Hidden ratings are intentionally randomized, so assigning names before
  // this sort would make a freshly generated class display a different name
  // sequence on every load. Generated names follow the stable final board
  // slots; canon/custom names remain exactly as authored.
  const stableNames = new Set(canonicalNames);
  let generatedNameIndex = 0;
  for (const prospect of prospects) {
    if (!canonicalNames.has(prospect.name)) {
      prospect.name = stableProspectName(year, generatedNameIndex++, stableNames);
    }
  }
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
  // Opening a report assigns the field office. Requiring a prior region
  // click made the board look dead when a need prospect lived elsewhere.
  dc.regionalFocus = p.region;
  const newGrade = Math.min(100, p.scoutGrade + points * 5);
  p.scoutGrade = newGrade;
  // scoutedOvr converges: at grade 0 we keep the noisy value; at grade 100 we know exact.
  const t = newGrade / 100;
  p.scoutedOvr = Math.round(p.scoutedOvr * (1 - t) + p.trueOvr * t);
  dc.scoutPoints -= points;
  dc.totalPointsSpent = (dc.totalPointsSpent ?? 0) + points;
  return true;
}

/** Award scouting points to the user (called weekly in regular season).
 *  Bonus: a high `scoutingAccuracy` attribute on the user's staff profile
 *  yields up to +50% extra points. Floor at the base rate so a low-rated
 *  staff never dips below the standard award. */
export function awardWeeklyScoutPoints(fr: FranchiseState, points = 5): void {
  if (!fr.draftClass) return;
  const dc = fr.draftClass;
  if (dc.scoutingLastAwardedWeek === fr.week) return;
  dc.scoutingLastAwardedWeek = fr.week;
  let total = Math.min(5, Math.max(0, points));
  const sa = fr.staffProfile?.attributes.scoutingAccuracy;
  if (sa !== undefined) {
    // 70 = neutral baseline, 99 = +40%, 40 = baseline (no penalty)
    const bonus = Math.max(0, (sa - 70) / 60);
    total = Math.min(7, Math.round(total * (1 + bonus)));
  }
  dc.scoutPoints = Math.min(SCOUT_POINT_BANK_CAP, dc.scoutPoints + total);

  // Regional focus trickle: a standing scouting assignment slowly reveals every
  // prospect from that region even without spending points directly.
  if (dc.regionalFocus) {
    for (const p of dc.prospects) {
      if (p.pickedBy !== undefined) continue;
      if (p.region !== dc.regionalFocus) continue;
      const newGrade = Math.min(100, p.scoutGrade + 2);
      p.scoutGrade = newGrade;
      const t = newGrade / 100;
      p.scoutedOvr = Math.round(p.scoutedOvr * (1 - t) + p.trueOvr * t);
    }
  }

  surfaceScoutingCheckIns(fr);
}

type ScoutingCheckInStage = 'profile' | 'fit' | 'motivation';

/**
 * Turn newly revealed scouting/persona details into a small weekly wire note.
 *
 * This deliberately consumes the same progressive reveal helper used by the
 * scouting card. The note never includes scout grade, projections, true OVR,
 * or raw ratings. Each prospect can produce one note per stage per draft class,
 * with a two-note weekly cap so a deeply scouted class cannot flood the feed.
 */
export function surfaceScoutingCheckIns(fr: FranchiseState): void {
  const dc = fr.draftClass;
  if (!dc || dc.completed || !Array.isArray(dc.prospects)) return;
  const weekKey = `${fr.season}|${fr.week}`;
  if (fr.scoutingCheckInLastWeek === weekKey) return;

  if (!fr.scoutingCheckIns) fr.scoutingCheckIns = {};
  const surfaced = fr.scoutingCheckIns;
  const candidates: Array<{ prospect: Prospect; stage: ScoutingCheckInStage }> = [];
  const stages: Array<{ stage: ScoutingCheckInStage; threshold: number }> = [
    { stage: 'profile', threshold: 35 },
    { stage: 'fit', threshold: 55 },
    { stage: 'motivation', threshold: 70 },
  ];

  for (const prospect of dc.prospects) {
    if (prospect.pickedBy !== undefined) continue;
    const persona = prospectPersonaReveal(prospect);
    const nextStage = stages.find(({ stage, threshold }) =>
      prospect.scoutGrade >= threshold &&
      !surfaced[`${dc.year}|${prospect.id}|${stage}`] &&
      (stage === 'profile'
        ? persona.workEthic !== null && persona.coachability !== null
        : stage === 'fit'
          ? persona.lockerRoom !== null && persona.offField !== null
          : persona.motivation !== null),
    );
    if (nextStage) candidates.push({ prospect, stage: nextStage.stage });
  }

  // Prospect ids are generated from the class seed and remain stable across
  // reloads. Sorting them makes the weekly selection deterministic instead of
  // depending on object iteration or a random feed order.
  candidates.sort((a, b) =>
    a.prospect.id.localeCompare(b.prospect.id) || a.stage.localeCompare(b.stage),
  );

  const userAbbr = TEAMS[fr.userTeamIdx]?.abbr ?? '';
  for (const { prospect, stage } of candidates.slice(0, 2)) {
    const persona = prospectPersonaReveal(prospect);
    const fit = prospectTeamFit(fr, prospect.pos);
    const key = `${dc.year}|${prospect.id}|${stage}`;
    let headline = '';
    let body = '';

    if (stage === 'profile') {
      headline = `📝 SCOUTING CHECK-IN — ${prospect.name}'s habits are coming into focus`;
      body =
        `The regional office keeps coming back to ${prospect.name}'s day-to-day profile: ` +
        `${persona.workEthic?.toLowerCase()} and ${persona.coachability?.toLowerCase()}. ` +
        `That is the kind of detail that tells us how the player may respond to a real meeting room.`;
    } else if (stage === 'fit') {
      headline = `🤝 SCOUTING CHECK-IN — ${prospect.name}'s fit is taking shape`;
      body =
        `The latest conversation around ${prospect.name} describes a ${persona.lockerRoom?.toLowerCase()} ` +
        `presence with a ${persona.offField?.toLowerCase()} off-field profile. ` +
        `For our ${fit.scheme.toLowerCase()}, the department sees a ${fit.label.toLowerCase()} worth tracking.`;
    } else {
      headline = `🎯 SCOUTING CHECK-IN — ${prospect.name} knows what drives them`;
      body =
        `The area scout says ${prospect.name} is motivated by ${persona.motivation?.toLowerCase()}. ` +
        `That context will matter when we talk through expectations, role, and the path from college to our room.`;
    }

    pushRichFeed(fr, {
      type: 'draft',
      headline,
      body,
      icon: stage === 'profile' ? '📝' : stage === 'fit' ? '🤝' : '🎯',
      teamTag: userAbbr || undefined,
      week: fr.week,
      season: fr.season,
      prospectId: prospect.id,
      draftClassYear: dc.year,
    });
    surfaced[key] = fr.week;
  }
  fr.scoutingCheckInLastWeek = weekKey;
}

/** Deep-dive scouting action: a bigger single scoutGrade jump than incremental
 *  point spending, meant to also be the primary way strengths/weaknesses get
 *  revealed in the UI (see revealedTraits() in GameEngine). */
export function watchFilm(dc: DraftClass, prospectId: string): boolean {
  const COST = 8;
  if (dc.scoutPoints < COST) return false;
  const p = dc.prospects.find(x => x.id === prospectId);
  if (!p || p.pickedBy !== undefined) return false;
  dc.regionalFocus = p.region;
  dc.scoutPoints -= COST;
  dc.totalPointsSpent = (dc.totalPointsSpent ?? 0) + COST;
  const newGrade = Math.min(100, p.scoutGrade + 20);
  p.scoutGrade = newGrade;
  const t = newGrade / 100;
  p.scoutedOvr = Math.round(p.scoutedOvr * (1 - t) + p.trueOvr * t);
  return true;
}

/** Attend a college's pro day: scouts every remaining prospect from that
 *  school at once — an efficient way to clear an entire program's board.
 *  Idempotent per college (see proDaysAttended); safe to call in-season or
 *  during the offseason so long as points and regional focus allow it. */
export function attendProDay(fr: FranchiseState, college: string): boolean {
  const dc = fr.draftClass;
  if (!dc) return false;
  const COST = 18;
  if (dc.scoutPoints < COST) return false;
  if ((dc.proDaysAttended ?? []).includes(college)) return false;
  const list = dc.prospects.filter(p => p.college === college && p.pickedBy === undefined);
  if (list.length === 0) return false;
  dc.regionalFocus = list[0]!.region;
  dc.scoutPoints -= COST;
  dc.totalPointsSpent = (dc.totalPointsSpent ?? 0) + COST;
  for (const p of list) {
    const newGrade = Math.min(100, p.scoutGrade + 15);
    p.scoutGrade = newGrade;
    const t = newGrade / 100;
    p.scoutedOvr = Math.round(p.scoutedOvr * (1 - t) + p.trueOvr * t);
  }
  if (!dc.proDaysAttended) dc.proDaysAttended = [];
  if (!dc.proDaysAttended.includes(college)) dc.proDaysAttended.push(college);
  pushFeed(fr, `🎓 Pro Day — scouted ${list.length} prospect(s) from ${college}.`);
  return true;
}

/** Set (or clear, with undefined) a standing regional scouting focus — see the
 *  weekly trickle applied in awardWeeklyScoutPoints. */
export function setRegionalFocus(fr: FranchiseState, region: ScoutRegion | undefined): void {
  const dc = fr.draftClass;
  if (!dc) return;
  dc.regionalFocus = region;
}

/** Returns the prospect's strengths/weaknesses revealed so far — gated behind
 *  scoutGrade so traits unlock progressively as the user invests scouting time. */
export function revealedTraits(p: Prospect): { strengths: string[]; weaknesses: string[] } {
  const strengths = p.strengths ?? [];
  const weaknesses = p.weaknesses ?? [];
  const sN = p.scoutGrade >= 80 ? strengths.length : p.scoutGrade >= 40 ? Math.min(2, strengths.length) : p.scoutGrade >= 15 ? Math.min(1, strengths.length) : 0;
  const wN = p.scoutGrade >= 80 ? weaknesses.length : p.scoutGrade >= 50 ? Math.min(1, weaknesses.length) : 0;
  return { strengths: strengths.slice(0, sN), weaknesses: weaknesses.slice(0, wN) };
}

/** Deeper scouting-department conclusions, gated the same way revealedTraits()
 *  gates tape notes: the raw consensusHype "buzz" number is always public
 *  (it's outside chatter, not a hidden rating), but the boom/bust and
 *  development-curve tags read as a scouting *conclusion* and only surface
 *  once real work has gone into the report — never trueOvr or trueRatings. */
export function prospectInsightReveal(p: Prospect): {
  hypeLabel: 'UNDER THE RADAR' | 'MODERATE BUZZ' | 'HIGH BUZZ';
  boomBustTag: NonNullable<Prospect['boomBustTag']> | null;
  devTrait: NonNullable<Prospect['devTrait']> | null;
} {
  const hype = p.consensusHype ?? 50;
  const hypeLabel = hype >= 78 ? 'HIGH BUZZ' : hype >= 52 ? 'MODERATE BUZZ' : 'UNDER THE RADAR';
  const boomBustTag = p.scoutGrade >= 45 && p.boomBustTag ? p.boomBustTag : null;
  const devTrait = p.scoutGrade >= 70 && p.devTrait ? p.devTrait : null;
  return { hypeLabel, boomBustTag, devTrait };
}

/** Progressive, disclosure-safe personality report. Scouting can describe a
 * player's habits and fit without exposing a hidden overall/rating value. */
export function prospectPersonaReveal(p: Prospect): {
  workEthic: ProspectPersona['workEthic'] | null;
  coachability: ProspectPersona['coachability'] | null;
  competitiveness: ProspectPersona['competitiveness'] | null;
  lockerRoom: ProspectPersona['lockerRoom'] | null;
  offField: ProspectPersona['offField'] | null;
  motivation: ProspectPersona['motivation'] | null;
} {
  const persona = p.persona;
  if (!persona) return { workEthic: null, coachability: null, competitiveness: null, lockerRoom: null, offField: null, motivation: null };
  const grade = p.scoutGrade;
  return {
    workEthic: grade >= 25 ? persona.workEthic : null,
    coachability: grade >= 35 ? persona.coachability : null,
    competitiveness: grade >= 45 ? persona.competitiveness : null,
    lockerRoom: grade >= 55 ? persona.lockerRoom : null,
    offField: grade >= 55 ? persona.offField : null,
    motivation: grade >= 70 ? persona.motivation : null,
  };
}

/** Disclosure-safe projection band around a prospect's public OVR estimate.
 *  Never returns trueOvr unless the report is fully confirmed (grade 100),
 *  matching the same disclosure rule already used for individual ratings. */
export function prospectProjectionRange(p: Prospect, effectiveGrade: number): {
  low: number; high: number; confidence: 'UNSCOUTED' | 'LOW' | 'MODERATE' | 'HIGH' | 'CONFIRMED';
} {
  if (effectiveGrade <= 0) {
    // Unscouted: anchor a wide band on public hype so it's informative
    // without ever touching the hidden true/scouted numbers.
    const hype = p.consensusHype ?? 50;
    const anchor = Math.round(45 + (hype / 100) * 40);
    return { low: clampN(anchor - 14, 40, 85), high: clampN(anchor + 14, 45, 99), confidence: 'UNSCOUTED' };
  }
  if (effectiveGrade >= 100) return { low: p.trueOvr, high: p.trueOvr, confidence: 'CONFIRMED' };
  const width = Math.max(2, Math.round(9 - effectiveGrade / 11));
  const confidence = effectiveGrade >= 80 ? 'HIGH' : effectiveGrade >= 45 ? 'MODERATE' : 'LOW';
  return { low: clampN(p.scoutedOvr - width, 35, 99), high: clampN(p.scoutedOvr + width, 35, 99), confidence };
}

/** How much scouting work a team has put into the whole class so far. Purely
 *  a report-quality/insight-pacing signal — the underlying trueOvr rolls are
 *  independent of spend, so a Minimal-tier team still has a real shot at a
 *  gem; this only controls how confidently the board can say so. */
export function scoutingInvestmentTier(dc: DraftClass): 'Minimal' | 'Standard' | 'Heavy' {
  const spent = dc.totalPointsSpent ?? 0;
  if (spent >= 120) return 'Heavy';
  if (spent >= 40) return 'Standard';
  return 'Minimal';
}

/** Sorted list of colleges still on the board — powers the board's college filter. */
export function availableColleges(dc: DraftClass): string[] {
  const set = new Set<string>();
  for (const p of dc.prospects) if (p.pickedBy === undefined) set.add(p.college);
  return Array.from(set).sort();
}

export interface ProDayInvite {
  college: string;
  region: ScoutRegion;
  cost: number;
  prospectCount: number;
  eligible: boolean;
  completed: boolean;
  affordable: boolean;
}

/** Pro-day invitation board: one row per college still on the board, with the
 *  cost, regional gating, how many prospects it affects, and whether it's
 *  already been run — so the UI can show availability instead of only acting
 *  through a single prospect's modal. */
export function proDayInvites(dc: DraftClass): ProDayInvite[] {
  const byCollege = new Map<string, Prospect[]>();
  for (const p of dc.prospects) {
    if (p.pickedBy !== undefined) continue;
    if (!byCollege.has(p.college)) byCollege.set(p.college, []);
    byCollege.get(p.college)!.push(p);
  }
  const COST = 18;
  const out: ProDayInvite[] = [];
  for (const [college, prospects] of byCollege) {
    out.push({
      college,
      region: prospects[0]!.region,
      cost: COST,
      prospectCount: prospects.length,
      eligible: dc.regionalFocus === prospects[0]!.region,
      completed: (dc.proDaysAttended ?? []).includes(college),
      affordable: dc.scoutPoints >= COST,
    });
  }
  return out.sort((a, b) => {
    const readyRank = (invite: ProDayInvite) =>
      invite.eligible && invite.affordable && !invite.completed ? 2 : invite.completed ? 0 : 1;
    return readyRank(b) - readyRank(a)
      || b.prospectCount - a.prospectCount
      || a.college.localeCompare(b.college);
  });
}

/** Fires once, right when the draft class completes, to surface hidden-gem
 *  and bust narratives now that every pick's true talent and slot are fixed.
 *  Purely a feed/narrative pass — never touches ratings, cap, or roster state. */
export function evaluateDraftClassOutcomes(fr: FranchiseState, dc: DraftClass): void {
  for (const p of dc.prospects) {
    if (p.pickedBy === undefined || p.pickNum === undefined || p.consensusHype === undefined) continue;
    const abbr = TEAMS[p.pickedBy]?.abbr;
    if (!abbr) continue;
    const gap = p.trueOvr - p.consensusHype;
    if (gap >= 16 && p.pickNum >= 90) {
      pushFeed(fr, `💎 HIDDEN GEM: ${abbr} landed ${p.name} (${p.pos}) at pick #${p.pickNum} — the tape was far better than the buzz suggested.`);
    } else if (gap <= -16 && p.pickNum <= 32) {
      pushFeed(fr, `📉 BUST WATCH: ${abbr}'s hyped pick ${p.name} (${p.pos}, #${p.pickNum}) didn't test out to the hype — expect a rocky rookie camp.`);
    }
  }
}

/** Heuristic: a team's positional need score (higher = bigger hole). */
function teamNeedScore(teamIdx: number, pos: Position, fr: FranchiseState): number {
  const abbr = TEAMS[teamIdx]!.abbr;
  const roster = rosterDbFor(fr)[abbr];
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

/** User-facing fit summary for the scouting card. The underlying roster need
 * remains a private draft heuristic; only this readable recommendation leaves
 * the franchise module. */
export function prospectTeamFit(fr: FranchiseState, pos: Position): {
  need: number;
  label: 'URGENT NEED' | 'DEPTH NEED' | 'SOLID DEPTH' | 'LOW PRIORITY';
  scheme: string;
} {
  const need = teamNeedScore(fr.userTeamIdx, pos, fr);
  const label = need >= 28 ? 'URGENT NEED'
    : need >= 18 ? 'DEPTH NEED'
    : need >= 8 ? 'SOLID DEPTH'
    : 'LOW PRIORITY';
  const abbr = TEAMS[fr.userTeamIdx]?.abbr ?? '';
  const coaching = rosterDbFor(fr)[abbr]?.coaching;
  const scheme = pos === 'QB'
    ? `${coaching?.off ?? 'Balanced'} offense`
    : ['CB', 'FS', 'SS'].includes(pos)
      ? `${coaching?.def ?? 'Hybrid'} defense`
      : pos === 'RB' || ['LT', 'LG', 'C', 'RG', 'RT'].includes(pos)
        ? 'Run-game personnel'
        : pos === 'WR' || pos === 'TE'
          ? 'Pass-game personnel'
          : 'Front-seven personnel';
  return { need, label, scheme };
}

export interface TeamFitEvaluation {
  score: number;
  footballValue: number;
  stage: TeamArchetype;
  need: number;
  reasons: string[];
  roleLabel: string;
  schemeFit: number;
  capFit: number;
  risk: number;
}

/** One explainable evaluation used by roster moves. OVR is the anchor, not the
 * decision: team stage, need, role, scheme, cap, production, health, age,
 * personality, morale, chemistry, and potential all contribute bounded deltas. */
export function evaluatePlayerTeamFit(
  fr: FranchiseState,
  teamIdx: number,
  player: RatedPlayer,
  options: { isFreeAgent?: boolean; projectedRole?: string } = {},
): TeamFitEvaluation {
  const team = TEAMS[teamIdx];
  const abbr = team?.abbr ?? '';
  const stage = determineTeamArchetype(teamIdx, fr);
  const need = teamNeedScore(teamIdx, player.pos, fr);
  const identity = player.sharedIdentity;
  const culture = resolvePlayerChemistryEffects(fr, player, abbr, {
    isFreeAgent: options.isFreeAgent,
    targetTeamIdx: teamIdx,
    event: options.isFreeAgent ? 'signing' : 'role_change',
  });
  const coaching = rosterDbFor(fr)[abbr]?.coaching;
  const arch = String(player.arch);
  const offFit = coaching?.off && (
    (coaching.off === 'Run Heavy' && /Power|Workhorse|Run Blocker|Possession/i.test(arch))
    || (coaching.off === 'Air Raid' && /Gunslinger|Deep|Route|Vertical|Receiving/i.test(arch))
    || (coaching.off === 'West Coast' && /Field|Technician|Possession|Receiving/i.test(arch))
    || (coaching.off === 'RPO-focused' && /Mobile|Scrambler|Dual|Elusive/i.test(arch))
  ) ? 8 : 0;
  const defFit = coaching?.def && (
    (coaching.def === 'Blitz Heavy' && /Rusher|Blitz|Aggressive|Pass/i.test(arch))
    || (coaching.def === 'Zone Coverage' && /Coverage|Zone|Ball Hawk|Safety/i.test(arch))
    || (coaching.def === 'Man Coverage' && /Man|Press|Shutdown/i.test(arch))
  ) ? 8 : 0;
  const schemeFit = Math.min(10, offFit + defFit + ((identity?.schemePreferences ?? []).some(s => String(s).toLowerCase().includes(String(coaching?.off ?? '').toLowerCase())) ? 3 : 0));
  const samePos = rosterDbFor(fr)[abbr]?.players.filter(p => p.pos === player.pos) ?? [];
  const projectedRole = options.projectedRole ?? (options.isFreeAgent ? 'Potential addition' : culture.roleLabel);
  const roleFit = identity?.rolePreference && /starter|core|lead/i.test(identity.rolePreference) && samePos.length > 0
    ? (Math.max(...samePos.map(p => p.ovr), 0) <= player.ovr ? 5 : -3) : 0;
  const age = player.age ?? 26;
  const ageDelta = stage === 'Rebuilding'
    ? (age <= 25 ? 7 : age >= 31 ? -6 : 0)
    : stage === 'AllIn' || stage === 'Contender'
      ? (age <= 29 ? 4 : age >= 32 ? -5 : 0) : 0;
  const potential = Math.max(0, (player.potential ?? player.ovr) - player.ovr);
  const developmentDelta = (stage === 'Rebuilding' ? potential * 0.35 : potential * 0.12);
  const capHit = player.contract?.annualBreakdown?.[0]?.cash ?? ((player.ovr - 65) * 0.7 + 2);
  const capSpace = capSpaceRemaining(fr, teamIdx);
  const capFit = capSpace < 12 ? (capHit <= Math.max(1, capSpace) ? 2 : -8) : capHit <= Math.max(5, capSpace * 0.25) ? 4 : 0;
  const health = identity?.health ?? 100;
  const risk = Math.round(Math.max(0, Math.min(100, (100 - health) + (age >= 31 ? 10 : 0) + Math.max(0, 70 - (player.inj ?? 70)) * 0.35)));
  const riskDelta = risk >= 55 ? -6 : risk <= 20 ? 3 : 0;
  const moraleDelta = ((identity?.morale ?? 70) - 70) * 0.08 + ((identity?.chemistry ?? 70) - 70) * 0.05;
  const draftCapitalDelta = stage === 'Rebuilding' && need < 12 ? -2 : need >= 28 ? 3 : 0;
  const score = Math.round(Math.max(0, Math.min(100,
    50 + need * 0.55 + schemeFit + roleFit + ageDelta + developmentDelta + capFit +
    culture.freeAgentFit * 0.16 + moraleDelta + riskDelta + draftCapitalDelta,
  )));
  const reasons: string[] = [];
  if (need >= 28) reasons.push(`urgent ${player.pos} need`);
  else if (need >= 18) reasons.push(`depth need at ${player.pos}`);
  if (schemeFit >= 7) reasons.push('scheme role matches');
  else if (schemeFit === 0) reasons.push('scheme fit is uncertain');
  if (roleFit > 0) reasons.push(`${projectedRole} opportunity`);
  if (identity?.mentorScore && identity.mentorScore >= 70) reasons.push('mentor value lifts the room');
  if (stage === 'Rebuilding' && potential >= 8) reasons.push('development upside suits the rebuild');
  if (stage === 'Contender' && player.ovr >= 85) reasons.push('ready-made contender impact');
  if (capFit < 0) reasons.push('cap pressure limits the move');
  if (riskDelta < 0) reasons.push('health/age risk is elevated');
  if (culture.freeAgentFit >= 72) reasons.push('personality fits the locker room');
  if (culture.freeAgentFit <= 38) reasons.push('locker-room fit is a concern');
  return {
    score,
    footballValue: Math.round(player.ovr + need * 0.2 + schemeFit * 0.4 + potential * (stage === 'Rebuilding' ? 0.35 : 0.12) - risk * 0.08),
    stage,
    need,
    reasons: reasons.slice(0, 4),
    roleLabel: projectedRole,
    schemeFit,
    capFit,
    risk,
  };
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
  const teamAbbr = TEAMS[teamIdx]?.abbr ?? '';
  const gm = getTeamGM(fr, teamAbbr);
  // CPU "knows" 70% of the gap between scoutedOvr and trueOvr
  const scoutingAccuracy = gm.gmRatings.scouting;
  const cpuView = (p: Prospect) => Math.round(
    p.scoutedOvr * (1 - scoutingAccuracy / 100) + p.trueOvr * (scoutingAccuracy / 100),
  );
  // Best 12 by CPU view
  const top = available.slice().sort((a, b) => cpuView(b) - cpuView(a)).slice(0, 12);
  // The user's legacy staff profile remains a fallback; team GMs get their
  // own disciplined/volatile draft tendencies.
  const ds = teamIdx === fr.userTeamIdx && fr.staffProfile
    ? fr.staffProfile.attributes.draftStrategy : gm.gmRatings.drafting;
  const randomBand = Math.max(1, Math.min(7, 4 - (ds - 70) / 15));
  let best: Prospect | null = null;
  let bestScore = -1;
  for (const p of top) {
    const upside = Math.max(0, p.trueOvr - p.scoutedOvr);
    const upsideWeight = gm.philosophy.identity === 'development' || gm.philosophy.identity === 'rebuild'
      ? 0.12 : 0.04;
    const prospectPlayer = ratedPlayerFromProspect(p, teamAbbr, fr);
    const fit = evaluatePlayerTeamFit(fr, teamIdx, prospectPlayer);
    const score = cpuView(p) +
      fit.score * (0.42 + gm.gmRatings.drafting / 300) +
      upside * upsideWeight + Math.random() * randomBand;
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
  const approvalPressure = ((70 - (fr.ownerApproval ?? 70)) + (70 - (fr.jobSecurity ?? 70))) / 200;
  const threshold = Math.max(0.15, Math.min(0.55, 0.350 - (lrc - 70) / 290 + approvalPressure));
  const fired = !!hotSeatModeOn && winPct < threshold;
  if (fired) {
    fr.fired = true;
    pushFeed(fr, `🔥 HOT SEAT: Ownership has fired you after a ${(winPct * 100).toFixed(1)}% season.`);
  }
  return { fired, threshold, winPct };
}

const careerPositionForFranchise = (position: string): Position => {
  const map: Record<string, Position> = {
    OT: 'LT', G: 'LG', C: 'C', DE: 'EDGE', LB: 'MLB', S: 'FS',
  };
  return map[position] ?? (position as Position);
};

/** Convert a Career save to a normal RatedPlayer without losing its identity. */
export function ratedPlayerFromCareer(
  career: CareerSaveSlot,
  abbr: string,
  fr: FranchiseState,
): RatedPlayer {
  const position = careerPositionForFranchise(career.position);
  const players = rosterDbFor(fr)[abbr]?.players ?? [];
  const used = new Set(players.map(p => p.num));
  let num = career.appearance?.identity?.jerseyNumber ?? 0;
  if (!num || used.has(num)) {
    num = 1;
    while (used.has(num) && num < 99) num++;
  }
  const attrs = career.attributes;
  const identity = sharedIdentityFromCareer(career);
  const age = career.stage === 'pro' || career.level === 'Big League Football'
    ? Math.max(21, 22 + Math.max(0, career.season - (career.teamHistory?.[0]?.season ?? career.season)))
    : 21;
  const contractYears = Math.max(1, career.finances?.contractYears ?? 1);
  const salary = Math.max(0.5, career.finances?.salary ?? (career.ovr - 62) * 0.35);
  return {
    num,
    name: career.playerName,
    pos: position,
    ovr: Math.max(50, Math.min(99, career.ovr)),
    arch: career.archetype as Archetype,
    role: identity.roleLabel,
    age,
    college: career.biography?.favoriteTeam ?? 'Career Academy',
    height: career.height,
    weight: career.weight,
    experience_years: Math.max(0, age - 21),
    spd: attrs.spd, acc: attrs.acc, agi: attrs.agi, str: attrs.str, awr: attrs.awr, sta: attrs.sta, inj: attrs.inj,
    thp: attrs.thp, tha: attrs.tha, cat: attrs.cat, rte: attrs.rte, blk: attrs.blk,
    tak: attrs.tak, psr: attrs.psr, cov: attrs.cov, bsv: attrs.bsv, breakTackle: attrs.breakTackle,
    potential: Math.min(99, career.ovr + (career.stage === 'pro' ? 3 : 8)),
    developmentType: career.ovr >= 85 ? 'STEADY' : 'HIGH_POTENTIAL',
    contract: {
      totalValue: salary * contractYears,
      incentiveCap: salary * contractYears * 1.15,
      yearsRemaining: contractYears,
      expiryYear: (fr.season ?? career.season) + contractYears,
      noTradeClause: false,
      annualBreakdown: Array.from({ length: contractYears }, (_, i) => ({ year: (fr.season ?? career.season) + i, cash: salary })),
    },
    careerStats: identity.history,
    sharedIdentity: identity,
    faceIdx: identity.appearance?.faceIdx,
    hairIdx: identity.appearance?.hairIdx,
    skinTone: identity.appearance?.skinTone,
    hairColor: typeof identity.appearance?.hairColor === 'string' ? 'black' : undefined,
  };
}

/** Convert a Career save to a draft prospect while keeping hidden ratings
 * hidden behind the ordinary scouting fields. */
export function prospectFromCareer(career: CareerSaveSlot, _fr: FranchiseState): Prospect {
  const position = careerPositionForFranchise(career.position);
  const identity = sharedIdentityFromCareer(career);
  const ratings = career.attributes;
  return {
    id: identity.stableId,
    name: career.playerName,
    pos: position,
    age: 20,
    height: career.height,
    weight: career.weight,
    college: career.biography?.favoriteTeam ?? 'Career Academy',
    hometown: career.biography?.birthplace ?? career.teamCity,
    arch: career.archetype as Archetype,
    trueOvr: career.ovr,
    scoutedOvr: Math.max(50, Math.min(99, career.ovr - 3)),
    scoutGrade: 0,
    trueRatings: { spd: ratings.spd, str: ratings.str, agi: ratings.agi, awr: ratings.awr, tha: ratings.tha, thp: ratings.thp, cat: ratings.cat, rte: ratings.rte, tak: ratings.tak, psr: ratings.psr, cov: ratings.cov },
    region: regionForCollege(career.biography?.favoriteTeam ?? 'Career Academy'),
    strengths: [identity.roleLabel ?? 'Position contributor'],
    weaknesses: [identity.developmentOutlook ?? 'Needs a role plan'],
    collegeStats: {},
    combine: { forty: 0, vertical: 0, bench: 0, threeCone: 0 },
    devTrait: career.ovr >= 85 ? 'Standard Curve' : 'Quick Learner',
    persona: {
      workEthic: (identity.leadership ?? 50) >= 75 ? 'Elite Motor' : 'Steady Professional',
      coachability: 'Highly Coachable',
      competitiveness: 'Composed Competitor',
      lockerRoom: (identity.mentorScore ?? 0) >= 70 ? 'Natural Leader' : 'Quiet Teammate',
      offField: 'Grounded',
      motivation: 'Opportunity',
    },
    sharedIdentity: identity,
  };
}

/** Enter a Career player through the same roster/free-agent/draft paths used
 * by native Franchise players. Returns the chosen destination for UI/news. */
export function importCareerPlayer(
  fr: FranchiseState,
  career: CareerSaveSlot,
  options: { teamAbbr?: string; asDraftProspect?: boolean } = {},
): 'draft' | 'roster' | 'free_agent' | 'retired' {
  const normalized = career;
  const identity = sharedIdentityFromCareer(normalized);
  if (normalized.stage === 'retired' || normalized.rosterStatus === 'retired') return 'retired';
  if (options.asDraftProspect || normalized.stage === 'college' || normalized.stage === 'draft' || normalized.draftStatus === 'declared') {
    if (!fr.draftClass) fr.draftClass = generateDraftClass(fr.season + 1, fr.eraId);
    const draftClass = fr.draftClass;
    if (!draftClass.prospects.some(p => p.id === identity.stableId)) {
      draftClass.prospects.push(prospectFromCareer(normalized, fr));
    }
    return 'draft';
  }
  const target = options.teamAbbr ?? normalized.activeFranchiseTeamAbbr ?? normalized.teamAbbr;
  const abbr = rosterDbFor(fr)[target] ? target : TEAMS[fr.userTeamIdx]?.abbr ?? TEAMS[0]!.abbr;
  const player = ratedPlayerFromCareer(normalized, abbr, fr);
  if (normalized.rosterStatus === 'free_agent' || normalized.life?.tradeRequest?.status === 'market_interest') {
    if (!fr.freeAgents.some(fa => fa.player.sharedIdentity?.stableId === identity.stableId)) {
      fr.freeAgents.push(createFreeAgentFromPlayer(player));
    }
    return 'free_agent';
  }
  const db = rosterDbFor(fr)[abbr];
  if (db && !db.players.some(p => p.sharedIdentity?.stableId === identity.stableId)) {
    db.players.push(player);
    fr.signings[abbr] ??= [];
    if (!fr.signings[abbr].some(p => p.sharedIdentity?.stableId === identity.stableId)) fr.signings[abbr].push(player);
  }
  return 'roster';
}

/** Build a RatedPlayer entry from a prospect without mutating any state.
 *  Used by makePick and the crash-recovery reconciliation guard. */
export function ratedPlayerFromProspect(prospect: Prospect, abbr: string, fr: FranchiseState): RatedPlayer {
  if (!fr.signings[abbr]) fr.signings[abbr] = [];
  const used = new Set<number>([
    ...(rosterDbFor(fr)[abbr]?.players.map(p => p.num) ?? []),
    ...fr.signings[abbr].map(p => p.num),
  ]);
  let num = ri(20, 95);
  for (let tries = 0; tries < 50 && used.has(num); tries++) num = ri(1, 99);
  // Deterministic fallback: walk 1..99 to guarantee uniqueness if random missed.
  if (used.has(num)) {
    for (let n = 1; n <= 99; n++) { if (!used.has(n)) { num = n; break; } }
  }
  return {
    num,
    name: prospect.name,
    pos: prospect.pos,
    ovr: prospect.trueOvr,
    arch: prospect.arch,
    potential: Math.min(99, prospect.trueOvr + (prospect.devTrait === 'Quick Learner' ? 8 : prospect.devTrait === 'Project' ? 5 : 6)),
    developmentType: prospect.devTrait === 'Quick Learner' ? 'HIGH_POTENTIAL' : prospect.devTrait === 'Project' ? 'BOOM_OR_BUST' : 'NORMAL',
    rankedBadges: prospect.rankedBadges?.map(entry => ({ ...entry })) ?? [],
    sharedIdentity: prospect.sharedIdentity,
    ...prospect.trueRatings,
  };
}

/** Assign a pick to a team. Mutates the prospect + adds them to the team's
 *  roster signings so they show up in future ratings.
 *
 *  Write order: signings → live DB → pickIdx → completed → pickedBy/pickNum.
 *  Setting pickedBy LAST means the reconciliation guard can detect a partial
 *  save: if pickedBy is set but the signing is absent, the guard re-inserts
 *  the signing before advancing. The caller must call saveFranchise immediately
 *  after makePick so the fully-consistent state is persisted atomically.
 */
export function makePick(fr: FranchiseState, dc: DraftClass, prospect: Prospect, teamIdx: number): void {
  const overall = dc.pickIdx + 1;
  // ── 1. Write the signing entry first ─────────────────────────────────────
  const abbr = TEAMS[teamIdx]!.abbr;
  const rated = ratedPlayerFromProspect(prospect, abbr, fr);
  if (!fr.signings[abbr]) fr.signings[abbr] = [];
  fr.signings[abbr].push(rated);
  // Validate schema then add to live roster DB so the player appears in gameplay.
  const draftedTeamDb = rosterDbFor(fr)[abbr];
  if (draftedTeamDb) {
    const _draftErrs = validateRatedPlayer(rated as Partial<RatedPlayer>, draftedTeamDb.players.map(p => p.num));
    if (_draftErrs.length) console.warn('[draftPlayer] validateRatedPlayer warnings:', _draftErrs);
    // Secondary slot-level guard: fills appearance defaults and blocks
    // malformed entries before they reach the sprite renderer.
    if (validatePlayerSlot(rated as Partial<RatedPlayer>, 'makePick')) {
      draftedTeamDb.players.push(rated);
    } else {
      console.warn('[makePick] Skipping malformed drafted player entry:', rated);
    }
  }
  // ── 2. Advance the pick counter ──────────────────────────────────────────
  dc.pickIdx += 1;
  if (dc.pickIdx >= dc.draftOrder.length) dc.completed = true;
  // ── 3. Mark the prospect as picked LAST ──────────────────────────────────
  // This ordering is intentional: a crash-recovery guard can check
  //   dc.pickIdx === prospects.filter(p => p.pickedBy !== undefined).length
  // If that invariant is violated (pickedBy set but signing absent, or pickIdx
  // advanced without pickedBy being written), the guard repairs before proceeding.
  prospect.pickedBy = teamIdx;
  prospect.pickNum = overall;
  // ── 4. Once the whole class is in, surface gem/bust narratives ──────────
  if (dc.completed) evaluateDraftClassOutcomes(fr, dc);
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
export function ageRostersForNewSeason(
  seasonYear?: number,
  fr?: FranchiseState | null,
  skipCareer?: { name?: string; num?: number } | null,
): void {
  const db_ = rosterDbFor(fr ?? undefined);
  const userAbbr = fr ? TEAMS[fr.userTeamIdx]?.abbr : undefined;
  const devMult = fr && userAbbr ? (0.70 + (fr.trainingIntensity ?? 2) * 0.15) : 1;
  const trainLv = fr?.facilitiesTraining ?? 1;
  const env = Math.min(99, 55 + trainLv * 6 + ((fr?.fanEngagement ?? 50) - 50) * 0.2);
  const retired: NonNullable<FranchiseState["pendingRetirements"]> = [];
  for (const abbr of Object.keys(db_)) {
    const db = db_[abbr];
    if (!db) continue;
    const teamDevMult = abbr === userAbbr ? devMult : 1;
    const toRetire: number[] = [];
    db.players.forEach((p, idx) => {
      if (!p.age) return;
      if (skipCareer && skipCareer.name && p.name === skipCareer.name && (skipCareer.num == null || p.num === skipCareer.num)) {
        return;
      }
      if (p.birthday && seasonYear) {
        const birthYear = parseInt(p.birthday.slice(0, 4), 10);
        p.age = seasonYear - birthYear;
      } else {
        p.age += 1;
      }
      const a = p.age ?? 22;
      // Optional development fields live on RatedPlayer; read via a narrow
      // local shape so TS stays clean if an older type cache is still open.
      const dev = p as RatedPlayer & {
        workEthic?: number;
        coachability?: number;
        veteranResilience?: number;
        developmentType?: 'NORMAL' | 'HIGH_POTENTIAL' | 'LATE_BLOOMER' | 'STEADY' | 'DECLINING_SLOWLY' | 'DECLINING_FAST' | 'BOOM_OR_BUST';
      };
      const pot = dev.potential ?? Math.min(99, p.ovr + 8);
      const work = dev.workEthic ?? 70;
      const coach = dev.coachability ?? 70;
      const resilient = dev.veteranResilience ?? 50;
      const score =
        pot * 0.25 + work * 0.18 + coach * 0.12 + env * 0.10 +
        (100 - Math.abs(27 - a) * 4) * 0.08 + teamDevMult * 20;
      const variance = ((idx * 17 + (seasonYear ?? 0) * 3) % 7) - 3;
      const kind = dev.developmentType ?? (pot - p.ovr >= 12 ? "HIGH_POTENTIAL" : a >= 32 ? "DECLINING_SLOWLY" : "NORMAL");

      if (a <= 26) {
        const room = Math.max(0, pot - p.ovr);
        const gain = score > 78 && room > 0 ? (kind === "HIGH_POTENTIAL" ? 2 : 1) : score > 68 && room > 2 ? 1 : 0;
        p.ovr = Math.min(pot, p.ovr + gain);
        if (p.awr != null) p.awr = Math.min(99, p.awr + (score > 72 ? 1 : 0));
      } else if (a <= 30) {
        if (score > 82 && p.ovr < pot) p.ovr = Math.min(pot, p.ovr + 1);
        if (p.awr != null) p.awr = Math.min(99, p.awr + 1);
      } else {
        const physDrop = a >= 35 ? 2 : 1;
        const mentalUp = resilient >= 80 || kind === "STEADY" ? 1 : 0;
        if (p.spd != null) p.spd = Math.max(40, p.spd - physDrop);
        if (p.acc != null) p.acc = Math.max(40, p.acc - physDrop);
        if (p.awr != null) p.awr = Math.min(99, p.awr + mentalUp);
        const net = (mentalUp - physDrop) + (resilient >= 88 ? 1 : 0) + (variance > 2 ? 0 : -1);
        p.ovr = Math.max(50, Math.min(99, p.ovr + net));
        if (a >= 36 && p.ovr < 74 && score < 70) toRetire.push(idx);
        if (a >= 39 && p.ovr < 80) toRetire.push(idx);
      }
    });
    for (const idx of [...new Set(toRetire)].sort((a, b) => b - a)) {
      const gone = db.players[idx];
      if (!gone) continue;
      retired.push({ name: gone.name, abbr, pos: gone.pos, age: gone.age ?? 0, ovr: gone.ovr, sharedIdentity: gone.sharedIdentity });
      db.players.splice(idx, 1);
    }
  }
  if (fr) fr.pendingRetirements = retired;
}

export function previewRetirements(fr: FranchiseState): NonNullable<FranchiseState["pendingRetirements"]> {
  const db_ = rosterDbFor(fr);
  const out: NonNullable<FranchiseState["pendingRetirements"]> = [];
  for (const abbr of Object.keys(db_)) {
    const db = db_[abbr];
    if (!db) continue;
    for (const p of db.players) {
      const a = (p.age ?? 0) + 1;
      if ((a >= 36 && p.ovr < 74) || (a >= 39 && p.ovr < 80)) {
        out.push({ name: p.name, abbr, pos: p.pos, age: a, ovr: p.ovr, sharedIdentity: p.sharedIdentity });
      }
    }
  }
  return out.slice(0, 24);
}

/** 
* Roll the franchise into a fresh new season: age rosters, reset schedule, 
* increment season counter, clear per-season data. 
*/ 
export function advanceToNewSeason(fr: FranchiseState, skipCareer?: { name?: string; num?: number } | null): void {
  normalizeOwnerEconomy(fr);
  archiveOwnerHomeGames(fr);
  const nextSeasonPricing = cloneOwnerPricingPlan(fr.ownerNextPricing ?? fr.ownerPricing!);
  const renovationCompleted = fr.renovationPending === true;
  const renovationCapacityBefore = fr.stadiumCapacity ?? 60000;
  const renovationRatingBefore = fr.stadiumRating ?? 50;
  if (fr.renovationPending) {
    fr.stadiumCapacity = renovationCapacityBefore + 10000;
    fr.stadiumRating = Math.min(100, renovationRatingBefore + 8);
    fr.renovationPending = false;
  }
  completeQueuedStadiumUpgrades(fr);
  // CPU coaching evaluation at season end (before resetting records)
  evaluateCPUCoachingChanges(fr);
  // Reset trade requests for new season
  fr.tradeRequests = {};
  fr.offseasonFADone = false;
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

  // Preserve the completed season's owner accounting before clearing the
  // current-season fields below. The archive is intentionally a full value
  // snapshot so later spending cannot mutate any historical statement.
  const completedOwnerStatement: OwnerIncomeStatementArchive = {
    season: fr.season,
    ...ownerIncomeStatement(fr),
  };
  const statementHistory = (fr.ownerIncomeStatementHistory ?? [])
    .filter(statement => statement.season !== completedOwnerStatement.season);
  fr.ownerIncomeStatementHistory = [completedOwnerStatement, ...statementHistory];
  // Keep the old single-value field synchronized for older consumers/saves.
  fr.priorOwnerIncomeStatement = { ...completedOwnerStatement };

  fr.season += 1; 
  fr.week = 1; 
  fr.champion = null; 
  fr.runnerUp = null; 
  // The staff decision is a checkpoint for the new season, not a permanent
  // franchise setting. Reset it here so every rollover exposes the same
  // coaching handoff instead of silently carrying last year's completion flag.
  fr.coachingCarouselDone = false;
  // Promote the plan prepared during the prior season. Seed the following
  // plan from the new active prices so every season has an editable draft,
  // while preserving the just-finished season's already-credited revenue.
  fr.ownerPricing = nextSeasonPricing;
  fr.ownerNextPricing = cloneOwnerPricingPlan(nextSeasonPricing);
  fr.ticketPrice = clampOwnerPrice(nextSeasonPricing.middleBowl, 'ticketPrice');
  fr.parkingPrice = clampOwnerPrice(nextSeasonPricing.parking, 'parkingPrice');
  fr.sodaPrice = clampOwnerPrice(nextSeasonPricing.concessions, 'sodaPrice');
  fr.seasonStats = {}; 
  fr.signings = {}; 
  fr.ownerRevenueSeason = 0;
  fr.ownerTvRevenueSeason = 0;
  fr.ownerExpensesSeason = 0;
  fr.ownerOperatingExpenseEntries = [];
  fr.ownerCapitalSpendingSeason = 0;
  fr.ownerStaffSpendingSeason = 0;
  fr.ownerPromotions = {};

  // Reset seasonal dead cap allocations cleanly for the upcoming year
  if ((fr as any).deadCap) {
    (fr as any).deadCap = {};
  }

  // ── Prune stale draft pick obligations ────────────────────────────────────
  // Drop any obligation that was already consumed (used=true) OR belongs to a
  // past season (season < fr.season, which is now the new season number).
  // Future-year picks (season > fr.season) are intentionally preserved so that
  // a trade like "my 2028 first-rounder" survives multiple season rollovers.
  if (fr.draftPicksOwed) {
    fr.draftPicksOwed = fr.draftPicksOwed.filter(
      o => !o.used && o.season >= fr.season
    );
    if (fr.draftPicksOwed.length === 0) delete (fr as any).draftPicksOwed;
  }

  // 1. AGE EXISTING ROSTERS & REDUCE CONTRACTS FIRST
  // This ticks contract.yearsRemaining down across the league's roster databases
  ageRostersForNewSeason(fr.season, fr, skipCareer); 

    // 2. APPLY REAL-WORLD MARKET FATIGUE TO CARRYOVER FREE AGENTS
    // Prior free agents who stayed unsigned lose market value or retire due to age
    if (fr.freeAgents && fr.freeAgents.length > 0) {
    fr.freeAgents = fr.freeAgents
    .map((fa) => {
    // Real-life factor: Salary expectations drop by 15% for each year left unsigned
    fa.salaryM = Number(Math.max(1.0, fa.salaryM * 0.85).toFixed(1));
    fa.marketInterest = Math.max(10, fa.marketInterest - 15);
    // Decrease remaining demanded contract years as demand cools down
    if (fa.demandedYears > 1) fa.demandedYears -= 1;
    return fa;
    })
    .filter((fa) => {
    // Real-life factor: Unsigned free agents over 34 retire automatically
    const playerAge = (fa.player as any).age || 25;
    return playerAge < 35;
    });
    } else {
    fr.freeAgents = [];
    }

    // 3. HARVEST REAL NEW EXPIRED CONTRACT PLAYERS FROM THE LEAGUE
    // Scan databases for active players whose contracts have now hit 0 years remaining
    if (typeof TEAMS !== 'undefined') {
    const seasonDb = rosterDbFor(fr);
    for (const teamInfo of TEAMS) {
    if (!teamInfo || !teamInfo.abbr) continue;

    const dbTeam = seasonDb[teamInfo.abbr];
    const rosterList: RatedPlayer[] = dbTeam?.players || (dbTeam as any)?.roster;
    if (!rosterList) continue;

    for (let i = rosterList.length - 1; i >= 0; i--) {
    const p = rosterList[i]!;

    // Real player contract expiration check
    if (!p.contract || p.contract.yearsRemaining === 0) {
      rosterList.splice(i, 1); // Splice cleanly from roster
      if ('contract' in p) delete (p as any).contract; // Strip old contract structures

      // Map real player using your existing creation systems
      fr.freeAgents.push(createFreeAgentFromPlayer(p));
    }
    }
    }
    }

    const rules = franchiseSeasonRules(fr.season, fr.eraId);
    const nextScheduleSeed = nextSeasonScheduleSeedFor(fr);
    const { schedule: newSchedule, byeWeeks: newByeWeeks } =
      generateSchedule18(fr.userTeamIdx, fr.season, fr.eraId, nextScheduleSeed);
    fr.schedule = newSchedule;
    fr.scheduleSeed = nextScheduleSeed;
    fr.byeWeeks = newByeWeeks;
    fr.playoffs = [];
    const recap = generateOffseasonRecap(fr.eraId ?? 'modern', fr.season);
    fr.feed = [
      `Season ${fr.season} is underway — good luck, Coach!`,
      `📋 Preseason starts now. You have ${rules.preseasonGames} game weeks + 1 cut week before Week 1.`,
      ...(renovationCompleted
        ? [(() => {
            const completedRenovations = stadiumPresentationFor(fr).completedRenovations;
            const capacityAfter = fr.stadiumCapacity ?? renovationCapacityBefore;
            const ratingAfter = fr.stadiumRating ?? renovationRatingBefore;
            const capacityDelta = capacityAfter - renovationCapacityBefore;
            return `🏗️ Stadium renovation complete — project #${completedRenovations}: capacity expanded to ${(capacityAfter / 1000).toFixed(0)}K (+${(capacityDelta / 1000).toFixed(0)}K from ${(renovationCapacityBefore / 1000).toFixed(0)}K); rating ${renovationRatingBefore} → ${ratingAfter}. New roofline, structural ribs, and LED trim are live.`;
          })()]
        : []),
      ...recap,
    ];
    fr.draftClass = undefined;
    fr.preseasonWeek = 1;
    fr.preseasonSchedule = generatePreseasonSchedule(rules.preseasonGames);
    recordOwnerHomeForecasts(fr);
    fr.tradeDeadlinePassed = false;
    fr.preseasonCutsApplied = false;
    fr.preseasonPerf = {};

    // Fan engagement regresses slightly to 50 each off-season
    fr.fanEngagement = Math.round(((fr.fanEngagement ?? 50) * 0.80) + 50 * 0.20);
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
  // Delegate to assembleActiveRoster so coaching-staff contamination is
  // filtered out for all callers, not just new code paths.
  return assembleActiveRoster(abbr, fr);
}

// ── Roster / coach data-partition utilities ──────────────────────────────────

/**
 * Returns true when a roster entry is a genuine player object, not an
 * accidentally-inserted coaching-staff record.  Coaching entries always have
 * a string `.hc` field (head-coach name); valid players never do.
 */
function _isPlayerEntry(p: unknown): p is RatedPlayer {
  if (!p || typeof p !== 'object') return false;
  const rec = p as Record<string, unknown>;
  if (typeof rec['hc'] === 'string') return false;       // coaching staff object
  if (typeof rec['off'] === 'string' && typeof rec['def'] === 'string') return false; // scheme object
  if (typeof rec['num'] !== 'number') return false;       // players always have num
  if (typeof rec['pos'] !== 'string') return false;       // players always have pos
  return true;
}

/**
 * Assemble the active player roster for a team, guaranteed to contain only
 * `RatedPlayer` entries — never coaching-staff objects.  Signings shadow the
 * base DB entry for the same jersey number (signing wins).
 *
 * This is the safe replacement for any ad-hoc `[...base, ...extras]` merge
 * that could accidentally include coaching contamination.
 */
export function assembleActiveRoster(abbr: string, fr?: FranchiseState | null): RatedPlayer[] {
  const db      = rosterDbFor(fr ?? undefined)[abbr];
  const base    = (db?.players ?? []).filter(_isPlayerEntry);
  const signed  = (fr ? (fr.signings[abbr] ?? []) : []).filter(_isPlayerEntry);

  // Signed players shadow base-roster entries with the same jersey number
  const byNum = new Map<number, RatedPlayer>();
  for (const p of base)   byNum.set(p.num, p);
  for (const p of signed) byNum.set(p.num, p); // overwrite / add

  return Array.from(byNum.values());
}

/**
 * Validate all required `RatedPlayer` fields before a created character is
 * committed to the field.  Fills safe defaults for missing appearance fields
 * so `undefined` never propagates into the rendering pipeline.
 *
 * Returns `true` (and narrows the type) when the slot is valid.
 * Returns `false` and logs a warning when critical required fields are absent.
 */
export function validatePlayerSlot(
  p: Partial<RatedPlayer>,
  context = 'unknown',
): p is RatedPlayer {
  const errs: string[] = [];
  if (typeof p.num  !== 'number') errs.push('num');
  if (typeof p.name !== 'string') errs.push('name');
  if (typeof p.pos  !== 'string') errs.push('pos');
  if (typeof p.ovr  !== 'number') errs.push('ovr');
  if (typeof p.arch !== 'string') errs.push('arch');

  if (errs.length) {
    console.warn(`[validatePlayerSlot:${context}] Missing required fields: ${errs.join(', ')}`, p);
    return false;
  }

  // Fill safe defaults for optional appearance fields so renderers never
  // receive undefined and silently draw wrong / missing visuals.
  if (p.skinTone  === undefined) p.skinTone  = 2;
  if (p.faceIdx   === undefined) p.faceIdx   = 0;
  if (p.hairIdx   === undefined) p.hairIdx   = 0;
  if (p.hairColor === undefined) p.hairColor = 'black';
  if (p.facialHair === undefined) p.facialHair = 'none';
  if (p.height    === undefined) p.height    = 72;
  if (p.weight    === undefined) p.weight    = 215;

  return true;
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
  /** Shared Career/Franchise identity summary, when available. */
  sharedIdentity?: RatedPlayer['sharedIdentity'];
  /** Current team's explainable fit, used by roster and transaction views. */
  teamFit?: TeamFitEvaluation;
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
  const teamIdx = TEAMS.findIndex(t => t.abbr === abbr);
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
    sharedIdentity: p.sharedIdentity,
    teamFit: teamIdx >= 0 ? evaluatePlayerTeamFit(fr, teamIdx, p) : undefined,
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
    severity: 'minor' | 'major' | 'critical'; // FIXED: Added 'critical' to match FranchiseState
    description?: string;                     // Added optional description for immersive labels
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

// ── Coaching system helpers ────────────────────────────────────────────────────

export function coachKey(role: CoachRole, abbr: string): string {
  return `${role}:${abbr}`;
}

function _coachNameForRole(role: CoachRole, coaching: any): string {
  if (!coaching) return 'Vacant';
  if (role === 'HC')  return coaching.hc  ?? 'Vacant';
  if (role === 'OC')  return coaching.ocName  ?? 'Vacant';
  if (role === 'DC')  return coaching.dcName  ?? 'Vacant';
  if (role === 'STC') return coaching.stcName ?? 'Vacant';
  return 'Vacant';
}

export function getOrInitCoachProfile(
  fr: FranchiseState,
  role: CoachRole,
  abbr: string,
): CoachProfileEntry {
  if (!fr.coachProfiles) fr.coachProfiles = {};
  const key = coachKey(role, abbr);
  if (fr.coachProfiles[key]) return fr.coachProfiles[key]!;

  const coaching: any = rosterDbFor(fr)[abbr]?.coaching ?? {};
  const jit = (base: number) => Math.max(45, Math.min(99, base + Math.floor(Math.random() * 12) - 4));

  let base = 72;
  if (role === 'HC')  base = Math.round(((coaching.clockMgmt ?? 75) + (coaching.riskTolerance ?? 70) + (coaching.playerDevelopment ?? 75) + (coaching.gameAdjustment ?? 75)) / 4);
  else if (role === 'OC') base = coaching.ocAggressiveness  ?? 75;
  else if (role === 'DC') base = coaching.dcAggressiveness  ?? 75;
  else                     base = coaching.stcAggressiveness ?? 72;
  base = Math.max(55, Math.min(97, base));

  const name = _coachNameForRole(role, coaching);
  const contractEntry = role === 'HC' ? fr.coachContracts?.hc
    : role === 'OC' ? fr.coachContracts?.oc
    : role === 'DC' ? fr.coachContracts?.dc
    : fr.coachContracts?.stc;

  const profile: CoachProfileEntry = {
    name, role, abbr,
    wins: 0, losses: 0, seasons: 0,
    approval: 58 + Math.floor(Math.random() * 16),
    approvalTrend: 0,
    contractYears: contractEntry?.yearsLeft ?? (2 + Math.floor(Math.random() * 3)),
    contractSalary: contractEntry?.salary ?? (
      role === 'HC' ? 6 + Math.floor(Math.random() * 8)
      : role === 'OC' || role === 'DC' ? 2 + Math.floor(Math.random() * 4)
      : 1 + Math.floor(Math.random() * 2)
    ),
    yearHired: fr.season,
    overallRating: base,
    aggressiveness: jit(base),
    gameAdjustment: jit(base),
    history: [],
  };

  if (role === 'HC') {
    profile.clockMgmt      = coaching.clockMgmt      ?? jit(base);
    profile.riskTolerance  = coaching.riskTolerance  ?? jit(base);
    profile.playerDevRating= coaching.playerDevelopment ?? jit(base);
    profile.gameAdjustment = coaching.gameAdjustment ?? jit(base);
    profile.aggressiveness = coaching.hcAggressiveness ?? jit(base);
  } else if (role === 'OC') {
    const a = coaching.ocAggressiveness ?? jit(base);
    profile.aggressiveness = a;
    profile.offIQ    = Math.min(99, a + 5);
    profile.passGame = jit(a);
    profile.runGame  = Math.max(50, jit(a) - 5);
    profile.gameAdjustment = jit(a);
  } else if (role === 'DC') {
    const a = coaching.dcAggressiveness ?? jit(base);
    profile.aggressiveness = a;
    profile.pressureRate = Math.min(99, a + 3);
    profile.coverageIQ   = jit(a);
    profile.blitzPackages= Math.min(99, a + 2);
    profile.gameAdjustment = jit(a);
  } else {
    const a = coaching.stcAggressiveness ?? jit(base);
    profile.aggressiveness = a;
    profile.kickoffMgmt = jit(a);
    profile.returnGame  = jit(a);
    profile.gameAdjustment = jit(a);
  }

  fr.coachProfiles[key] = profile;
  return profile;
}

const _INTERIM_NAMES = [
  'K. Wilkins (INT)', 'M. Rhoads (INT)', 'J. Perkins (INT)',
  'L. Stanfield (INT)', 'B. Gentry (INT)', 'T. Easton (INT)',
];

export function fireCoach(
  fr: FranchiseState,
  role: CoachRole,
  abbr: string,
  reason = 'Fired by management',
): void {
  if (!fr.firedCoaches) fr.firedCoaches = [];
  if (!fr.vacantSlots)  fr.vacantSlots  = {};
  if (!fr.coachProfiles) fr.coachProfiles = {};

  const key = coachKey(role, abbr);
  const profile = fr.coachProfiles[key];
  const rec = profile ? `${profile.wins}-${profile.losses}` : '0-0';

  if (profile) {
    fr.firedCoaches.unshift({ role, name: profile.name, abbr, season: fr.season, week: fr.week, recordStr: rec, reason });
    delete fr.coachProfiles[key];
  }

  fr.vacantSlots[key] = {
    role, abbr, since: fr.week,
    interimName: _INTERIM_NAMES[Math.floor(Math.random() * _INTERIM_NAMES.length)],
  };

  if (!fr.teamMorale) fr.teamMorale = {};
  const teamIdx = TEAMS.findIndex(t => t.abbr === abbr);
  if (teamIdx >= 0) {
    const m = fr.teamMorale[teamIdx] ?? 70;
    fr.teamMorale[teamIdx] = Math.max(20, m - (role === 'HC' ? 15 : 8));
  }

  if (!fr.feed) fr.feed = [];
  const label = role === 'HC' ? 'Head Coach' : role === 'OC' ? 'OC' : role === 'DC' ? 'DC' : 'STC';
  fr.feed.unshift(`🔥  ${profile?.name ?? 'Coach'} fired as ${label} — ${rec} record.`);
}

export function hireCoach(
  fr: FranchiseState,
  role: CoachRole,
  abbr: string,
  name: string,
  ovr: number,
  salaryM: number,
  contractYears: number,
  candidate?: CoachCandidate,
): void {
  if (!fr.coachProfiles) fr.coachProfiles = {};
  if (!fr.vacantSlots)   fr.vacantSlots   = {};

  const key = coachKey(role, abbr);
  delete fr.vacantSlots[key];

  const base = Math.max(55, Math.min(97, ovr));
  const jit = () => Math.max(48, Math.min(99, base + Math.floor(Math.random() * 10) - 3));

  const profile: CoachProfileEntry = {
    name, role, abbr,
    wins: 0, losses: 0, seasons: 0,
    approval: 62 + Math.floor(Math.random() * 12),
    approvalTrend: 1,
    contractYears, contractSalary: salaryM,
    yearHired: fr.season,
    overallRating: base,
    aggressiveness: jit(), gameAdjustment: jit(), history: [],
  };
  if (candidate?.source === 'career' && candidate.formerPlayerIdentity) {
    const identity = candidate.formerPlayerIdentity;
    const position = candidate.position ?? identity.rolePreference ?? 'ATH';
    const note = candidate.recommendation
      ? `Playing legacy translated to ${role}: ${candidate.recommendation}`
      : `Retired ${position} with ${candidate.leadershipContext ?? 'proven locker-room leadership'}.`;
    profile.formerPlayerIdentity = identity;
    profile.playingLegacy = candidate.playingLegacy;
    profile.leadershipContext = candidate.leadershipContext;
    profile.careerTransition = {
      stableId: identity.stableId,
      playerName: name,
      position,
      season: fr.season,
      teamAbbr: abbr,
      note,
    };
    if (!fr.coachingTransitions) fr.coachingTransitions = [];
    if (!fr.coachingTransitions.some(t => t.stableId === identity.stableId)) {
      fr.coachingTransitions.unshift({
        stableId: identity.stableId,
        playerName: name,
        position,
        role,
        teamAbbr: abbr,
        season: fr.season,
        note,
        playingLegacy: candidate.playingLegacy,
      });
    }
  }
  if (role === 'HC') {
    profile.clockMgmt = jit(); profile.riskTolerance = jit();
    profile.playerDevRating = jit(); profile.gameAdjustment = jit();
  } else if (role === 'OC') {
    profile.offIQ = Math.min(99, base + 5); profile.passGame = jit();
    profile.runGame = jit(); profile.gameAdjustment = jit();
  } else if (role === 'DC') {
    profile.pressureRate = Math.min(99, base + 3); profile.coverageIQ = jit();
    profile.blitzPackages = jit(); profile.gameAdjustment = jit();
  } else {
    profile.kickoffMgmt = jit(); profile.returnGame = jit(); profile.gameAdjustment = jit();
  }
  fr.coachProfiles[key] = profile;

  // Sync coachContracts
  if (!fr.coachContracts) fr.coachContracts = {};
  if (role === 'HC')  fr.coachContracts.hc  = { name, salary: salaryM, yearsLeft: contractYears, role: 'HC' };
  if (role === 'OC')  fr.coachContracts.oc  = { name, salary: salaryM, yearsLeft: contractYears, role: 'OC' };
  if (role === 'DC')  fr.coachContracts.dc  = { name, salary: salaryM, yearsLeft: contractYears, role: 'DC' };
  if (role === 'STC') fr.coachContracts.stc = { name, salary: salaryM, yearsLeft: contractYears, role: 'STC' };
  // Also sync coordinatorOverrides
  if (!fr.coordinatorOverrides) fr.coordinatorOverrides = {};
  if (!fr.coordinatorOverrides[abbr]) fr.coordinatorOverrides[abbr] = {};
  if (role === 'OC') fr.coordinatorOverrides[abbr].ocName = name;
  if (role === 'DC') fr.coordinatorOverrides[abbr].dcName = name;
  if (role === 'STC') fr.coordinatorOverrides[abbr].stcName = name;

  if (!fr.feed) fr.feed = [];
  const label = role === 'HC' ? 'Head Coach' : role === 'OC' ? 'OC' : role === 'DC' ? 'DC' : 'STC';
  const transition = candidate?.source === 'career' ? ' Former Career star joins the staff.' : '';
  fr.feed.unshift(`✅  ${name} hired as ${label}. ${contractYears}-yr / $${salaryM}M per year.${transition}`);
}

function _coachCandidateFit(
  role: CoachRole,
  position: string,
  identity: RatedPlayer['sharedIdentity'],
  teamCoaching: any,
): { score: number; specialty: string; recommendation: string } {
  const pos = position.toUpperCase();
  const rolePositions: Record<CoachRole, string[]> = {
    HC: ['QB', 'RB', 'FB', 'WR', 'TE', 'LT', 'LG', 'C', 'RG', 'RT', 'MLB', 'LB', 'OLB'],
    OC: ['QB', 'RB', 'FB', 'WR', 'TE', 'LT', 'LG', 'C', 'RG', 'RT'],
    DC: ['LE', 'DT', 'RE', 'EDGE', 'MLB', 'LB', 'OLB', 'CB', 'FS', 'SS'],
    STC: ['K', 'P', 'RB', 'WR', 'CB', 'FS', 'SS'],
  };
  const roleLabel = role === 'HC' ? 'head coach' : role === 'OC' ? 'offensive coordinator'
    : role === 'DC' ? 'defensive coordinator' : 'special teams coordinator';
  const positionFit = rolePositions[role].includes(pos) ? 14 : role === 'HC' ? 7 : 0;
  const prefs = (identity?.schemePreferences ?? []).join(' ').toLowerCase();
  const teamScheme = role === 'OC'
    ? String(teamCoaching?.off ?? '').toLowerCase()
    : role === 'DC'
      ? String(teamCoaching?.def ?? '').toLowerCase()
      : '';
  const schemeFit = teamScheme && prefs && (
    prefs.includes(teamScheme) ||
    (teamScheme.includes('balanced') && prefs.includes('player-friendly')) ||
    (teamScheme.includes('hybrid') && prefs.includes('power'))
  ) ? 9 : prefs ? 2 : 0;
  const trait = identity?.personality?.trait ?? 'Steady';
  const traitLower = trait.toLowerCase();
  const personalityFit = role === 'HC'
    ? (traitLower.includes('leader') || traitLower.includes('mentor') ? 10 : 4)
    : role === 'OC'
      ? (traitLower.includes('creative') || traitLower.includes('grinder') ? 7 : 3)
      : role === 'DC'
        ? (traitLower.includes('compet') || traitLower.includes('leader') ? 7 : 3)
        : (traitLower.includes('reliable') || traitLower.includes('leader') ? 7 : 3);
  const leadership = Math.round((identity?.leadership ?? 50) * 0.16);
  const mentor = Math.round((identity?.mentorScore ?? 0) * 0.12);
  const teamContext = role === 'HC'
    ? (String(identity?.personality?.preferredEnv ?? '').toLowerCase().includes('winning') ? 5 : 2)
    : teamScheme ? 4 : 1;
  const score = Math.max(50, Math.min(99, 54 + positionFit + schemeFit + personalityFit + leadership + mentor + teamContext));
  const specialty = role === 'OC'
    ? (prefs.match(/air raid|west coast|run heavy|vertical attack|rpo-focused|balanced/i)?.[0] ?? 'Player development')
    : role === 'DC'
      ? (prefs.match(/blitz|zone|man|hybrid/i)?.[0] ?? 'Defensive identity')
      : role === 'STC' ? 'Return-game leadership' : 'Culture and player development';
  const reasons = [
    `${pos} background`,
    `${trait} personality`,
    `${identity?.mentorScore ?? 0} mentor value`,
  ];
  if (schemeFit >= 9) reasons.push('scheme preferences match the team');
  else if (teamScheme) reasons.push('team scheme gives the transition a clear lane');
  return {
    score,
    specialty,
    recommendation: `${roleLabel} fit: ${reasons.join(', ')}`,
  };
}

function _retiredCareerCandidates(
  fr: FranchiseState,
  role: CoachRole,
  teamAbbr: string,
): CoachCandidate[] {
  const records = [
    ...(fr.pendingRetirements ?? []).map(retirement => ({
      name: retirement.name,
      pos: retirement.pos,
      ovr: retirement.ovr,
      identity: retirement.sharedIdentity,
      legacy: retirement.sharedIdentity?.careerLegacy,
    })),
    ...(fr.hallOfFame ?? []).map(entry => ({
      name: entry.playerName,
      pos: entry.pos,
      ovr: 86,
      identity: entry.sharedIdentity,
      legacy: entry.sharedIdentity?.careerLegacy ?? entry.reason,
    })),
  ];
  const alreadyTransitioned = new Set((fr.coachingTransitions ?? []).map(t => t.stableId));
  const seen = new Set<string>();
  const teamCoaching = rosterDbFor(fr)[teamAbbr]?.coaching;
  return records
    .filter(record => {
      const identity = record.identity;
      if (!identity || identity.origin !== 'career' || identity.futureCoachEligible !== true) return false;
      if (alreadyTransitioned.has(identity.stableId) || seen.has(identity.stableId)) return false;
      seen.add(identity.stableId);
      return true;
    })
    .map(record => {
      const identity = record.identity!;
      const fit = _coachCandidateFit(role, record.pos, identity, teamCoaching);
      const mentorScore = identity.mentorScore ?? identity.leadership ?? 0;
      const legacy = String(record.legacy ?? 'Career playing legacy').slice(0, 58);
      const context = `${identity.personality?.trait ?? 'Steady'} · mentor ${mentorScore}`;
      return {
        name: record.name,
        ovr: Math.max(62, Math.min(94, Math.round(record.ovr * 0.55 + fit.score * 0.45))),
        salary: +(Math.max(1.5, (fit.score - 45) * 0.11 + (role === 'HC' ? 1.5 : 0.5))).toFixed(1),
        years: fit.score >= 84 ? 4 : fit.score >= 70 ? 3 : 2,
        specialty: fit.specialty,
        source: 'career' as const,
        position: record.pos,
        formerPlayerIdentity: identity,
        playingLegacy: legacy,
        leadershipContext: context,
        recommendation: fit.recommendation,
        fitScore: fit.score,
      };
    })
    .sort((a, b) => (b.fitScore ?? 0) - (a.fitScore ?? 0) || a.name.localeCompare(b.name));
}

export function generateCoachCandidates(
  role: CoachRole,
  season: number,
  fr?: FranchiseState,
  teamAbbr?: string,
): CoachCandidate[] {
  const POOLS: Record<CoachRole, CoachCandidate[]> = {
    HC: [
      { name: 'Rex Drummond',   ovr: 77, salary: 5.5, years: 3, specialty: 'Defensive-minded' },
      { name: 'Calvin Briggs',  ovr: 82, salary: 8.0, years: 4, specialty: 'Offensive-minded' },
      { name: 'Marcus Holt',    ovr: 71, salary: 4.2, years: 2, specialty: 'Balanced' },
      { name: 'Derek Shaw',     ovr: 68, salary: 3.5, years: 2, specialty: 'Special Teams bg' },
      { name: 'Terrance Vick',  ovr: 85, salary:10.5, years: 5, specialty: 'Offensive-minded' },
      { name: 'Jerome Willis',  ovr: 74, salary: 5.0, years: 3, specialty: 'Defensive-minded' },
      { name: 'Paul Everett',   ovr: 63, salary: 2.8, years: 1, specialty: 'Balanced' },
      { name: 'Grant Calloway', ovr: 79, salary: 6.5, years: 3, specialty: 'Offensive-minded' },
    ],
    OC: [
      { name: 'Eddie Morse',   ovr: 78, salary: 3.5, years: 3, specialty: 'Air Raid' },
      { name: 'Tyrell Barnes', ovr: 74, salary: 2.8, years: 2, specialty: 'West Coast' },
      { name: 'Nathan Cross',  ovr: 82, salary: 4.5, years: 3, specialty: 'Vertical Attack' },
      { name: 'Logan Pierce',  ovr: 68, salary: 2.2, years: 2, specialty: 'Run Heavy' },
      { name: 'Casey Finn',    ovr: 71, salary: 2.5, years: 2, specialty: 'RPO-focused' },
      { name: 'Derek Solis',   ovr: 85, salary: 5.8, years: 4, specialty: 'Balanced' },
      { name: 'Marcus Webb',   ovr: 65, salary: 1.8, years: 1, specialty: 'West Coast' },
      { name: 'Kevin Hatch',   ovr: 76, salary: 3.2, years: 3, specialty: 'Air Raid' },
    ],
    DC: [
      { name: 'Darnell Hayes',  ovr: 81, salary: 3.8, years: 3, specialty: 'Blitz Heavy' },
      { name: 'Carlos Vega',    ovr: 76, salary: 3.0, years: 2, specialty: 'Zone Coverage' },
      { name: 'Brent Holloway', ovr: 72, salary: 2.5, years: 2, specialty: 'Man Coverage' },
      { name: 'Tony Shields',   ovr: 84, salary: 5.2, years: 4, specialty: 'Hybrid' },
      { name: 'Reggie Forde',   ovr: 67, salary: 2.0, years: 2, specialty: 'Zone Coverage' },
      { name: 'Alan Mack',      ovr: 78, salary: 3.5, years: 3, specialty: 'Blitz Heavy' },
      { name: 'Stanley Greer',  ovr: 63, salary: 1.7, years: 1, specialty: 'Hybrid' },
      { name: 'Willie Dunbar',  ovr: 73, salary: 2.8, years: 2, specialty: 'Man Coverage' },
    ],
    STC: [
      { name: 'Tommy Aiken',  ovr: 73, salary: 2.2, years: 2, specialty: 'Aggressive' },
      { name: 'Josh Pennell', ovr: 69, salary: 1.8, years: 2, specialty: 'Coverage' },
      { name: 'Ricky Grant',  ovr: 77, salary: 2.8, years: 3, specialty: 'Return Game' },
      { name: 'Dale Ortiz',   ovr: 65, salary: 1.5, years: 1, specialty: 'Balanced' },
      { name: 'Clay Norris',  ovr: 80, salary: 3.2, years: 3, specialty: 'Kicking Game' },
      { name: 'Mitch Carr',   ovr: 71, salary: 2.0, years: 2, specialty: 'Balanced' },
    ],
  };
  const freeAgents = POOLS[role].map(candidate => ({ ...candidate, source: 'free_agent' as const }));
  if (!fr) {
    return freeAgents.sort((a, b) => ((a.ovr * 7 + season) % 11) - ((b.ovr * 5 + season) % 13));
  }
  const abbr = teamAbbr ?? TEAMS[fr.userTeamIdx]?.abbr ?? '';
  const careerCandidates = _retiredCareerCandidates(fr, role, abbr);
  // Keep the established open-market pool intact while putting explainable
  // former stars first. This also keeps legacy saves fully backward-compatible.
  return [...careerCandidates, ...freeAgents]
    .sort((a, b) => {
      if (a.source !== b.source) return a.source === 'career' ? -1 : 1;
      return a.source === 'career'
        ? (b.fitScore ?? 0) - (a.fitScore ?? 0)
        : ((a.ovr * 7 + season) % 11) - ((b.ovr * 5 + season) % 13);
    });
}

/**
 * End-of-season coach progression/regression.
 * Madden 08 / 2K5 approach: win percentage, playoff milestones, age/tenure decay,
 * and role-specific attribute lanes all drive changes.
 */
export function advanceCoachProgression(fr: FranchiseState): void {
  if (!fr.coachProfiles) return;
  const standings = computeStandings(fr);

  for (const [, profile] of Object.entries(fr.coachProfiles)) {
    const teamIdx = TEAMS.findIndex(t => t.abbr === profile.abbr);
    const st = standings.find(s => s.teamIdx === teamIdx);
    if (!st) continue;

    const { wins, losses } = st;
    const played   = wins + losses;
    const winPct   = played > 0 ? wins / played : 0.5;
    const wonChamp = fr.champion === teamIdx;
    const inPlayoffs = fr.playoffs.some(
      m => (m.homeIdx === teamIdx || m.awayIdx === teamIdx) && m.played);
    const wonConf = fr.playoffs.some(
      m => m.round === 'CONF' && (m.homeIdx === teamIdx || m.awayIdx === teamIdx) &&
           m.played && (m.homeIdx === teamIdx
             ? (m.homeScore ?? 0) >= (m.awayScore ?? 0)
             : (m.awayScore ?? 0) > (m.homeScore ?? 0)));

    // ── Season history ───────────────────────────────────────────────────
    profile.wins    += wins;
    profile.losses  += losses;
    profile.seasons += 1;
    const noteArr: string[] = [];
    if (wonChamp)        noteArr.push('🏆 Champion');
    else if (wonConf)    noteArr.push('🏟 Conf. Champ');
    else if (inPlayoffs) noteArr.push('Playoffs');
    if (wins >= 14)      noteArr.push('Elite season');
    else if (wins >= 11) noteArr.push('Strong season');
    profile.history.unshift({ season: fr.season, wins, losses, note: noteArr.join(' · ') });
    if (profile.history.length > 8) profile.history = profile.history.slice(0, 8);

    // ── Approval — fan/owner sentiment model ──────────────────────────
    const winPctSwing = (winPct - 0.5) * 40;         // −20..+20 raw pts
    let approvalDelta = winPctSwing;
    if (wonChamp)        approvalDelta += 22;
    else if (wonConf)    approvalDelta += 12;
    else if (inPlayoffs) approvalDelta += 6;
    if (wins <= 4)       approvalDelta -= 10;         // ownership pressure
    // Momentum: approval moves faster when already extreme
    const approvalMomentum = (profile.approval < 40 || profile.approval > 85) ? 1.3 : 1.0;
    const prev = profile.approval;
    profile.approval = Math.max(10, Math.min(99,
      profile.approval + Math.round(approvalDelta * approvalMomentum)));
    profile.approvalTrend = profile.approval > prev ? 1 : profile.approval < prev ? -1 : 0;

    // ── Contract countdown + championship salary bump ────────────────
    profile.contractYears = Math.max(0, profile.contractYears - 1);
    if (wonChamp) profile.contractSalary = Math.min(20, (profile.contractSalary ?? 4) + 2);

    // ── Overall rating: win-% driven + noise + playoff bonus ─────────
    const winDelta    = (winPct - 0.5) * 6;           // −3..+3
    const noiseDelta  = Math.random() * 3 - 1.5;
    const playoffBonus = wonChamp ? 2 : wonConf ? 1 : inPlayoffs ? 0.5 : wins < 6 ? -1.5 : 0;
    profile.overallRating = Math.max(42, Math.min(99,
      profile.overallRating + Math.round(winDelta + noiseDelta + playoffBonus)));

    // ── Role-specific attribute lanes (Madden 08 style) ──────────────
    // laneScale: losing teams regress secondary attrs, winning teams grow primary
    const laneScale = winPct >= 0.55 ? 1.0 : winPct >= 0.44 ? 0.4 : -0.5;
    const upd = (v: number | undefined, primary: number, amp = 1.2): number | undefined => {
      if (v === undefined) return undefined;
      return Math.max(42, Math.min(99,
        v + Math.round(laneScale * primary + Math.random() * amp - amp * 0.5)));
    };

    switch (profile.role) {
      case 'HC':
        profile.clockMgmt       = upd(profile.clockMgmt, 1.4);
        profile.gameAdjustment  = upd(profile.gameAdjustment, 1.2);
        profile.riskTolerance   = upd(profile.riskTolerance, 0.8);
        profile.playerDevRating = upd(profile.playerDevRating,
          inPlayoffs ? 1.0 : winPct > 0.5 ? 0.6 : 0.2);
        break;
      case 'OC':
        profile.offIQ        = upd(profile.offIQ, 1.4);
        profile.passGame     = upd(profile.passGame, 1.1);
        profile.runGame      = upd(profile.runGame, 0.9);
        profile.riskTolerance = upd(profile.riskTolerance, 0.6);
        break;
      case 'DC':
        profile.coverageIQ   = upd(profile.coverageIQ, 1.4);
        profile.blitzPackages = upd(profile.blitzPackages, 1.1);
        profile.pressureRate  = upd(profile.pressureRate, 0.9);
        break;
      case 'STC':
        profile.kickoffMgmt = upd(profile.kickoffMgmt, 1.4);
        profile.returnGame  = upd(profile.returnGame, 1.2);
        break;
    }

    // ── Tenure decay: veterans (15+ seasons) slowly lose adaptability ─
    if (profile.seasons >= 15 && Math.random() < 0.30) {
      profile.riskTolerance  = upd(profile.riskTolerance,  -1);
      profile.gameAdjustment = upd(profile.gameAdjustment, -1);
    }
  }

  // ── HC player-dev influence on user team ─────────────────────────────
  const userAbbr  = TEAMS[fr.userTeamIdx]?.abbr ?? '';
  const hcProfile = fr.coachProfiles[coachKey('HC', userAbbr)];
  if (hcProfile) {
    const pd = hcProfile.playerDevRating ?? hcProfile.overallRating;
    // Elite HC gives young players an extra +1 on top of applyPerformanceProgression
    if (pd >= 85) {
      const roster = rosterDbFor(fr)[userAbbr];
      roster?.players.forEach(p => {
        const exp = (p as { experience_years?: number }).experience_years ?? 3;
        if (exp <= 2 && p.ovr < 88) p.ovr = Math.min(88, p.ovr + 1);
      });
    }
    if (pd < 55 && fr.injuries && fr.injuries.length > 0) {
      fr.injuries.forEach(i => { i.weeksOut = Math.min(i.weeksOut + 1, 16); });
      if (!fr.feed) fr.feed = [];
      fr.feed.unshift('⚠️ Poor HC staff — injury recoveries delayed 1 week.');
    }
  }
}

// ── CPU Coaching Changes (off-season) ─────────────────────────────────────────
/**
 * Evaluate all CPU teams after the season and fire underperforming coaches:
 *  • HC fired if win% < 0.40
 *  • OC fired if offense ranked bottom-8 in points-for
 *  • DC fired if defense ranked bottom-8 in points-against
 *
 * Call once at the start of the off-season (after playoffs, before draft).
 */
export function evaluateCPUCoachingChanges(fr: FranchiseState): void {
  const all = computeStandings(fr);
  // Sort for offense/defense ranks (needed for coordinator firing)
  const byPF = [...all].sort((a, b) => b.pf - a.pf);
  const byPA = [...all].sort((a, b) => a.pa - b.pa);

  for (let tIdx = 0; tIdx < TEAMS.length; tIdx++) {
    if (tIdx === fr.userTeamIdx) continue; // Let the user manage their own staff
    const abbr = TEAMS[tIdx]?.abbr ?? '';
    if (!abbr) continue;
    const s = all.find(x => x.teamIdx === tIdx);
    if (!s) continue;
    const gp = s.wins + s.losses + s.ties;
    if (gp === 0) continue;
    const wp = winPct(s);

    const markVacant = (role: CoachRole) => {
      if (!fr.vacantSlots) fr.vacantSlots = {};
      const vKey = coachKey(role, abbr);
      if (!fr.vacantSlots[vKey]) {
        fr.vacantSlots[vKey] = { role, abbr, since: fr.week };
      }
    };

    /**
     * Auto-hire a replacement for a CPU team immediately after a firing.
     * Writes directly to coachProfiles + coordinatorOverrides so that each
     * team gets its own entry. Does NOT touch fr.coachContracts, which is
     * user-team–only storage and would be overwritten by each iteration.
     */
    const cpuAutoHire = (role: CoachRole) => {
      const candidates = generateCoachCandidates(role, fr.season, fr, abbr);
      // Pick a mid-tier candidate (index 1) — not always the best
      const pick = candidates[1] ?? candidates[0];
      if (!pick) return;
      if (!fr.coachProfiles) fr.coachProfiles = {};
      if (!fr.vacantSlots)   fr.vacantSlots   = {};
      const key = coachKey(role, abbr);
      // Remove vacancy that was just created
      delete fr.vacantSlots[key];
      const base = Math.max(55, Math.min(97, pick.ovr));
      const jit = () => Math.max(48, Math.min(99, base + Math.floor(Math.random() * 10) - 3));
      const profile: CoachProfileEntry = {
        name: pick.name, role, abbr,
        wins: 0, losses: 0, seasons: 0,
        approval: 55 + Math.floor(Math.random() * 15),
        approvalTrend: 0,
        contractYears: pick.years, contractSalary: pick.salary,
        yearHired: fr.season,
        overallRating: base,
        aggressiveness: jit(), gameAdjustment: jit(), history: [],
      };
      if (role === 'HC') {
        profile.clockMgmt = jit(); profile.riskTolerance = jit();
        profile.playerDevRating = jit(); profile.gameAdjustment = jit();
      } else if (role === 'OC') {
        profile.offIQ = Math.min(99, base + 5); profile.passGame = jit();
        profile.runGame = jit(); profile.gameAdjustment = jit();
      } else if (role === 'DC') {
        profile.pressureRate = Math.min(99, base + 3); profile.coverageIQ = jit();
        profile.blitzPackages = jit(); profile.gameAdjustment = jit();
      } else {
        profile.kickoffMgmt = jit(); profile.returnGame = jit(); profile.gameAdjustment = jit();
      }
      fr.coachProfiles[key] = profile;
      // Sync coordinatorOverrides (name display in hub) — team-keyed, no global collision
      if (!fr.coordinatorOverrides) fr.coordinatorOverrides = {};
      if (!fr.coordinatorOverrides[abbr]) fr.coordinatorOverrides[abbr] = {};
      if (role === 'OC')  fr.coordinatorOverrides[abbr].ocName  = pick.name;
      if (role === 'DC')  fr.coordinatorOverrides[abbr].dcName  = pick.name;
      if (role === 'STC') fr.coordinatorOverrides[abbr].stcName = pick.name;
    };

    if (wp < 0.40) {
      // Fire HC — poor record, then auto-hire replacement
      const hcKey = coachKey('HC', abbr);
      if (fr.coachProfiles?.[hcKey]) {
        pushFeed(fr, `🔁 ${abbr} fires HC after ${s.wins}-${s.losses} season`);
        delete fr.coachProfiles[hcKey];
        markVacant('HC');
        cpuAutoHire('HC');
      }
    } else {
      // Check offensive coordinator (bottom-8 = rank > 24)
      const offRank = byPF.findIndex(x => x.teamIdx === tIdx) + 1;
      if (offRank > 24) {
        const ocKey = coachKey('OC', abbr);
        if (fr.coachProfiles?.[ocKey]) {
          pushFeed(fr, `🔁 ${abbr} fires OC — offense ranked #${offRank} in league`);
          delete fr.coachProfiles[ocKey];
          markVacant('OC');
          cpuAutoHire('OC');
        }
      }
      // Check defensive coordinator (bottom-8 = rank > 24 in PA)
      const defRank = byPA.findIndex(x => x.teamIdx === tIdx) + 1;
      if (defRank > 24) {
        const dcKey = coachKey('DC', abbr);
        if (fr.coachProfiles?.[dcKey]) {
          pushFeed(fr, `🔁 ${abbr} fires DC — defense ranked #${defRank} in league`);
          delete fr.coachProfiles[dcKey];
          markVacant('DC');
          cpuAutoHire('DC');
        }
      }
    }
  }
}

/**
 * Return a chronological, read-only summary of completed owner statements.
 *
 * The current season is intentionally excluded: this view is meant to compare
 * settled archived seasons and must not turn a live accounting total into a
 * historical data point.
 */
export function ownerIncomeStatementTrend(
  fr: FranchiseState,
  limit = 5,
): OwnerIncomeStatementTrendPoint[] {
  const safeLimit = Math.max(1, Math.floor(Number.isFinite(limit) ? limit : 5));
  const history = ownerIncomeStatementHistory(fr)
    .slice()
    .sort((a, b) => a.season - b.season)
    .slice(-safeLimit);
  return history.map((statement, index) => {
    const previous = history[index - 1];
    return {
      season: statement.season,
      gateRevenue: statement.gateRevenue,
      operatingExpenses: statement.operatingExpenses,
      netIncome: statement.netIncome,
      gateDelta: previous ? roundOwnerCurrency(statement.gateRevenue - previous.gateRevenue) : null,
      operatingExpensesDelta: previous
        ? roundOwnerCurrency(statement.operatingExpenses - previous.operatingExpenses)
        : null,
      netIncomeDelta: previous ? roundOwnerCurrency(statement.netIncome - previous.netIncome) : null,
    };
  });
}
