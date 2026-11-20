// GRIDIRON BLITZ — ERA SYSTEM
// Each Era reshapes team names, rules, sim rating modifiers, and (as of the
// era-roster overhaul) league size, rosters, coaching staffs, and stadiums.
// ─────────────────────────────────────────────────────────────────────────────

import type { NFLTeam } from './types';
import { TEAMS } from './teams';
import type { OffensiveStyle, DefensiveStyle, Tempo } from './roster2026';

// ── Types ────────────────────────────────────────────────────────────────────

export type EraId = '70s' | '80s' | '90s' | '00s' | '10s' | 'modern';

export interface EraRuleFlags {
  /** No 2-point conversion (pre-1994 NFL rule). */
  noTwoPointConversion: boolean;
  /** Sudden-death OT (first score wins; modern is 10-min with possession guarantee). */
  suddenDeathOT: boolean;
  /** Reduced receiver protection rules (allows bump-and-run the whole route). */
  physichalDefense: boolean;
  /** Instant replay review not available (pre-1999 official booth review). */
  noChallenge: boolean;
  /** Forward pass can only be thrown from behind line of scrimmage (always true — but
   *  in 70s there was only ONE legal forward pass per play, which is already how it works). */
  singleForwardPass: boolean;
}

export interface EraRatingMods {
  /** Added to all pass completion / accuracy calcs (can be negative). */
  passBonus: number;
  /** Multiplier applied to run gain distance before random spread. */
  rushMult: number;
  /** Defense-side pressure bonus — affects how often pass rush succeeds. */
  defenseBonus: number;
  /** Home field advantage modifier (louder, more physical crowds in older eras). */
  homeBonus: number;
}

/** Partial team display override — only the fields you want to change per era. */
export interface EraPlayer {
  name: string;
  position: 'QB' | 'RB' | 'WR' | 'TE' | 'OL' | 'DL' | 'LB' | 'CB' | 'S' | 'K';
  rating: number; // Overall simulation rating (e.g., 0-99)
  jerseyNumber?: number;
}

/** Partial team display override — now including roster overrides. */
export type TeamDisplayOverride = Partial<
  Pick<NFLTeam, 'city' | 'name' | 'abbr'>
> & {
  /** Optional array of historic players to inject for this team in this era */
  roster?: EraPlayer[];
};

/** Weighted preference table used when procedurally generating coaching staffs
 *  for an era — higher weight = more common. Any subset of keys is fine. */
export interface EraStyleBias {
  off: Partial<Record<OffensiveStyle, number>>;
  def: Partial<Record<DefensiveStyle, number>>;
  tempo: Partial<Record<Tempo, number>>;
}

export interface EraDefensiveBias {
  label: string;
  shellWeights: Partial<Record<'single_high' | 'two_high' | 'quarters' | 'zero', number>>;
  pressureBias: number;
  runCommitment: number;
  disguise: number;
  adjustmentSpeed: number;
  leverage?: string;
  runFit?: string;
  callWeights?: Partial<Record<string, number>>;
}

/** Weighted preference knobs for procedurally generated stadiums in an era. */
export interface EraStadiumBias {
  /** 0-1 chance a stadium rolls as domed (closed/retractable roof). */
  domeChance: number;
  /** 0-1 chance a non-domed stadium's surface is turf instead of grass. */
  turfChance: number;
  /** Baseline seating capacity that per-team variance is applied around. */
  avgCapacityBase: number;
}

export interface EraConfig {
  id: EraId;
  label: string;       // "1970s"
  shortLabel: string;  // "70s"
  years: string;       // "1970–1979"
  description: string;
  color: string;       // primary accent color for the era card
  /** First calendar year a franchise may start in within this era. */
  startYear: number;
  /** Last calendar year a franchise may reach before rolling into the next era. */
  endYear: number;
  ruleFlags: EraRuleFlags;
  ratingMods: EraRatingMods;
  styleBias: EraStyleBias;
  defenseBias: EraDefensiveBias;
  stadiumBias: EraStadiumBias;
  /** Keyed by current-day abbr → override fields for that era. */
  teamOverrides: Record<string, TeamDisplayOverride>;
  /** Keyed by current-day abbr → hand-authored historic players to seed in (optional;
   *  procedural generation in eraRosters.ts covers the rest of the roster). */
  rosterOverrides: Record<string, EraPlayer[]>;
}

// ── League expansion timeline ────────────────────────────────────────────────
// Real-NFL-shaped expansion timing, mapped onto this game's existing fictional
// team identities (see team-name-canon). Any abbr NOT listed here is treated
// as a "charter" team active in every era. Six expansion slots, same shape as
// the real 1970 merger (26 teams) → 1976 (28) → 1995 (30) → 1996 (31) → 2002 (32).
export const EXPANSION_YEAR: Partial<Record<string, number>> = {
  SEA: 1976, // 1976 expansion
  TAM: 1976, // 1976 expansion
  CAP: 1995, // 1995 expansion (Carolina slot)
  JAX: 1995, // 1995 expansion (Jacksonville slot)
  BAL: 1996, // 1996 relocation/expansion (Baltimore slot)
  HOU: 2002, // 2002 expansion (Houston slot)
};

export const EXPANSION_MILESTONES: Array<{ year: number; abbrs: string[]; note: string }> = [
  { year: 1970, abbrs: [], note: 'Two leagues merge into one 26-team league.' },
  { year: 1976, abbrs: ['SEA', 'TAM'], note: 'League expands to 28 teams.' },
  { year: 1995, abbrs: ['CAP', 'JAX'], note: 'League expands to 30 teams.' },
  { year: 1996, abbrs: ['BAL'], note: 'League expands to 31 teams.' },
  { year: 2002, abbrs: ['HOU'], note: 'League reaches its modern 32-team alignment.' },
];

/** Whether a team identity has "come into existence" in the fiction by a given year. */
export function isTeamActiveInYear(abbr: string, year: number): boolean {
  const joinYear = EXPANSION_YEAR[abbr];
  if (joinYear === undefined) return true;
  return year >= joinYear;
}

/** Team indices (into TEAMS) that are active in a given calendar year. */
export function activeTeamIndicesForYear(year: number): number[] {
  const out: number[] = [];
  TEAMS.forEach((t, i) => { if (isTeamActiveInYear(t.abbr, year)) out.push(i); });
  return out;
}

/** Team abbrs active in a given calendar year. */
export function activeTeamAbbrsForYear(year: number): string[] {
  return activeTeamIndicesForYear(year).map(i => TEAMS[i]!.abbr);
}

/** Count of teams active in a given calendar year (26 → 32 over history). */
export function teamCountForYear(year: number): number {
  return activeTeamIndicesForYear(year).length;
}

/**
 * The shared read-only context for any era-aware surface.
 *
 * Historical availability is descriptive data only. The franchise scheduler
 * intentionally remains a fixed 32-team index space, and the cap model stays
 * owned by franchise.ts so historical contract snapshots cannot leak into
 * modern cap calculations.
 */
export const FIXED_SCHEDULE_TEAM_COUNT = 32 as const;
export type CapModelId = 'modern';

export interface EraYearProfile {
  readonly eraId: EraId;
  readonly year: number;
  readonly era: EraConfig;
  readonly historicalTeamAbbrs: readonly string[];
  readonly historicalTeamCount: number;
  readonly scheduleTeamCount: typeof FIXED_SCHEDULE_TEAM_COUNT;
  readonly capModel: CapModelId;
}

export type OvertimeScoreType = 'field_goal' | 'touchdown' | 'safety';

/** Overtime clock length under the active era rules. */
export function overtimePeriodMinutes(profile: Pick<EraYearProfile, 'era'>): 10 | 15 {
  return profile.era.ruleFlags.suddenDeathOT ? 15 : 10;
}

/** Whether this score immediately ends overtime under the active era rules. */
export function overtimeScoreEndsGame(
  profile: Pick<EraYearProfile, 'era'>,
  scoreType: OvertimeScoreType,
): boolean {
  return profile.era.ruleFlags.suddenDeathOT || scoreType !== 'field_goal';
}

/** Whether officials may use the in-game instant-replay review presentation. */
export function instantReplayAvailable(profile: Pick<EraYearProfile, 'era'>): boolean {
  return !profile.era.ruleFlags.noChallenge;
}

/** Historical press-defense bonus; modern contact ratings remain unchanged. */
export function physicalDefensePressBonus(profile: Pick<EraYearProfile, 'era'>): number {
  return profile.era.ruleFlags.physichalDefense ? 12 : 0;
}

/** Extended legal press-contact range for profiles with physical defense rules. */
export function physicalDefensePressReach(profile: Pick<EraYearProfile, 'era'>): number {
  return 34 + physicalDefensePressBonus(profile) * 2;
}

export function getEraYearProfile(eraId: EraId = 'modern', year = 2026): EraYearProfile {
  const era = getEra(eraId);
  const historicalTeamAbbrs = activeTeamAbbrsForYear(year);
  return {
    eraId,
    year,
    era,
    historicalTeamAbbrs,
    historicalTeamCount: historicalTeamAbbrs.length,
    scheduleTeamCount: FIXED_SCHEDULE_TEAM_COUNT,
    capModel: 'modern',
  };
}

// ── Era definitions ──────────────────────────────────────────────────────────

export const ERAS: EraConfig[] = [
  {
    id: '70s',
    label: '1970s',
    shortLabel: '70s',
    years: '1970–1979',
    description: "Pittsburgh's Steel Curtain wins 4 Big Games ('75,'76,'79,'80). Miami goes 17-0 in 1972—still the only perfect season. Run-first smash-mouth football, no instant replay, bone-crushing physical defense all game.",
    color: '#a0522d',
    startYear: 1970,
    endYear: 1979,
    ruleFlags: { noTwoPointConversion: true, suddenDeathOT: true, physichalDefense: true, noChallenge: true, singleForwardPass: false },
    ratingMods: { passBonus: -14, rushMult: 1.18, defenseBonus: 8, homeBonus: 4 },
    styleBias: {
      off: { 'Run Heavy': 5, 'Balanced': 2, 'West Coast': 1 },
      def: { 'Man Coverage': 4, 'Blitz Heavy': 2, 'Hybrid': 2, 'Zone Coverage': 1 },
      tempo: { 'Slow': 4, 'Average': 3, 'Fast': 1 },
    },
    defenseBias: { label: 'Smash-Mouth Fronts', shellWeights: { single_high: 1.2, zero: 1.15, two_high: 0.7, quarters: 0.45 }, pressureBias: 0.18, runCommitment: 0.34, disguise: 0.25, adjustmentSpeed: 0.42, leverage: 'press', runFit: 'box', callWeights: { engage_8: 1.18, goal_line: 1.1, man_coverage: 1.08 } },
    stadiumBias: { domeChance: 0.05, turfChance: 0.45, avgCapacityBase: 58000 },
    teamOverrides: {
      TEN: { city: 'Houston', name: 'Oilers' },
      IND: { city: 'Baltimore', name: 'Colts' },
      LVR: { city: 'Oakland', name: 'Raiders' },
      LAC: { city: 'San Diego', name: 'Chargers' },
      ARI: { city: 'St. Louis', name: 'Cardinals' },
      LAR: { city: 'Los Angeles', name: 'Rams' },
      WAS: { city: 'Washington', name: 'Redskins' },
      NEP: { city: 'New England', name: 'Patriots' },
      // BAL Ravens didn't exist yet — we'll show them as an expansion placeholder
      BAL: { city: 'Cleveland', name: 'Browns Alt' },
      // Carolina & Jacksonville didn't exist yet
      CAP: { city: 'Charlotte', name: 'Football Club' },
      JAX: { city: 'Jacksonville', name: 'Football Club' },
    },
    rosterOverrides: {},
  },
  {
    id: '80s',
    label: '1980s',
    shortLabel: '80s',
    years: '1980–1989',
    description: "Montana & Walsh's 49ers win 4 Big Games. Ditka's '85 Bears go 15-1 with the fearsome 46 Defense. Lawrence Taylor redefines the linebacker position. West Coast offense transforms the game forever.",
    color: '#5a2d82',
    startYear: 1980,
    endYear: 1989,
    ruleFlags: { noTwoPointConversion: true, suddenDeathOT: true, physichalDefense: true, noChallenge: true, singleForwardPass: false },
    ratingMods: { passBonus: -4, rushMult: 1.08, defenseBonus: 4, homeBonus: 3 },
    styleBias: {
      off: { 'Run Heavy': 4, 'West Coast': 4, 'Balanced': 2, 'Air Raid': 1 },
      def: { 'Man Coverage': 3, 'Blitz Heavy': 3, 'Hybrid': 3, 'Zone Coverage': 2 },
      tempo: { 'Average': 4, 'Slow': 3, 'Fast': 2 },
    },
    defenseBias: { label: 'Pressure Fronts', shellWeights: { single_high: 1.2, zero: 1.0, two_high: 0.8, quarters: 0.55 }, pressureBias: 0.2, runCommitment: 0.2, disguise: 0.38, adjustmentSpeed: 0.52, leverage: 'press', runFit: 'spill', callWeights: { zone_blitz: 1.12, nickel_blitz: 1.1, man_coverage: 1.06 } },
    stadiumBias: { domeChance: 0.15, turfChance: 0.5, avgCapacityBase: 62000 },
    teamOverrides: {
      TEN: { city: 'Houston', name: 'Oilers' },
      IND: { city: 'Indianapolis', name: 'Colts' },
      LVR: { city: 'Los Angeles', name: 'Raiders' },
      LAC: { city: 'San Diego', name: 'Chargers' },
      ARI: { city: 'St. Louis', name: 'Cardinals' },
      LAR: { city: 'Los Angeles', name: 'Rams' },
      WAS: { city: 'Washington', name: 'Redskins' },
      BAL: { city: 'Cleveland', name: 'Browns' },
      CAP: { city: 'Charlotte', name: 'Football Club' },
      JAX: { city: 'Jacksonville', name: 'Football Club' },
    },
    rosterOverrides: {},
  },
  {
    id: '90s',
    label: '1990s',
    shortLabel: '90s',
    years: '1990–1999',
    description: "Dallas wins 3 Big Games with Aikman, Smith & Irvin. Elway finally gets his ring in Denver. Free agency launches in '93, reshaping rosters overnight. Jacksonville and Carolina join the league in '95.",
    color: '#1a6b3a',
    startYear: 1990,
    endYear: 1999,
    ruleFlags: { noTwoPointConversion: false, suddenDeathOT: true, physichalDefense: false, noChallenge: false, singleForwardPass: false },
    ratingMods: { passBonus: 0, rushMult: 1.04, defenseBonus: 2, homeBonus: 2 },
    styleBias: {
      off: { 'West Coast': 4, 'Balanced': 4, 'Run Heavy': 2, 'Vertical Attack': 2, 'Air Raid': 1 },
      def: { 'Zone Coverage': 3, 'Man Coverage': 3, 'Hybrid': 3, 'Blitz Heavy': 2 },
      tempo: { 'Average': 5, 'Fast': 2, 'Slow': 2 },
    },
    defenseBias: { label: 'Discipline and Pressure', shellWeights: { single_high: 0.95, two_high: 1.0, quarters: 1.0, zero: 0.72 }, pressureBias: 0.06, runCommitment: 0.08, disguise: 0.5, adjustmentSpeed: 0.64, leverage: 'inside', runFit: 'gap', callWeights: { cover_3: 1.08, cover_4: 1.08, zone_blitz: 1.05 } },
    stadiumBias: { domeChance: 0.20, turfChance: 0.40, avgCapacityBase: 65000 },
    teamOverrides: {
      TEN: { city: 'Tennessee', name: 'Oilers' },
      LVR: { city: 'Oakland', name: 'Raiders' },
      LAC: { city: 'San Diego', name: 'Chargers' },
      ARI: { city: 'Arizona', name: 'Cardinals' },
      LAR: { city: 'St. Louis', name: 'Rams' },
      WAS: { city: 'Washington', name: 'Redskins' },
    },
    rosterOverrides: {},
  },
  {
    id: '00s',
    label: '2000s',
    shortLabel: '00s',
    years: '2000–2009',
    description: "Baylor & Belichick's Patriots dynasty wins 3 Big Games. Manning's Colts win it all in '06. Giants end New England's 18-0 perfect season in the greatest upset. The spread offense begins its takeover.",
    color: '#1a3a6b',
    startYear: 2000,
    endYear: 2009,
    ruleFlags: { noTwoPointConversion: false, suddenDeathOT: true, physichalDefense: false, noChallenge: false, singleForwardPass: false },
    ratingMods: { passBonus: 6, rushMult: 0.98, defenseBonus: 0, homeBonus: 2 },
    styleBias: {
      off: { 'Balanced': 4, 'West Coast': 3, 'Vertical Attack': 2, 'Air Raid': 2, 'RPO-focused': 1 },
      def: { 'Zone Coverage': 4, 'Hybrid': 3, 'Man Coverage': 2, 'Blitz Heavy': 2 },
      tempo: { 'Average': 5, 'Fast': 3, 'Slow': 1 },
    },
    defenseBias: { label: 'Pattern-Match Shells', shellWeights: { single_high: 0.82, two_high: 1.08, quarters: 1.14, zero: 0.55 }, pressureBias: 0.02, runCommitment: -0.04, disguise: 0.64, adjustmentSpeed: 0.72, leverage: 'over_top', runFit: 'alley', callWeights: { cover_4: 1.12, tampa_2: 1.08, dime: 1.06 } },
    stadiumBias: { domeChance: 0.25, turfChance: 0.45, avgCapacityBase: 68000 },
    teamOverrides: {
      TEN: { city: 'Tennessee', name: 'Titans' },
      LVR: { city: 'Oakland', name: 'Raiders' },
      LAC: { city: 'San Diego', name: 'Chargers' },
      ARI: { city: 'Arizona', name: 'Cardinals' },
      LAR: { city: 'St. Louis', name: 'Rams' },
      WAS: { city: 'Washington', name: 'Redskins' },
    },
    rosterOverrides: {},
  },
  {
    id: '10s',
    label: '2010s',
    shortLabel: '10s',
    years: '2010–2019',
    description: "Seattle's Legion of Boom and Beast Mode. Baylor's Patriots win 3 more rings. Peyton's Broncos win SB 50 in his final game. Mahomes emerges in KC late decade. RPOs, dual-threat QBs, and sky-high passing records.",
    color: '#6b1a1a',
    startYear: 2010,
    endYear: 2019,
    ruleFlags: { noTwoPointConversion: false, suddenDeathOT: false, physichalDefense: false, noChallenge: false, singleForwardPass: false },
    ratingMods: { passBonus: 12, rushMult: 0.93, defenseBonus: -3, homeBonus: 1 },
    styleBias: {
      off: { 'Vertical Attack': 3, 'RPO-focused': 3, 'Balanced': 3, 'Air Raid': 2, 'West Coast': 2 },
      def: { 'Hybrid': 4, 'Zone Coverage': 3, 'Man Coverage': 2, 'Blitz Heavy': 2 },
      tempo: { 'Fast': 4, 'Average': 4, 'Slow': 1 },
    },
    defenseBias: { label: 'Hybrid Space Defense', shellWeights: { single_high: 0.9, two_high: 1.0, quarters: 1.08, zero: 0.62 }, pressureBias: 0.08, runCommitment: -0.04, disguise: 0.76, adjustmentSpeed: 0.8, leverage: 'over_top', runFit: 'alley', callWeights: { cover_4: 1.1, zone_blitz: 1.08, dime: 1.06 } },
    stadiumBias: { domeChance: 0.30, turfChance: 0.55, avgCapacityBase: 70000 },
    teamOverrides: {
      TEN: { city: 'Tennessee', name: 'Titans' },
      LVR: { city: 'Oakland', name: 'Raiders' },
      LAC: { city: 'San Diego', name: 'Chargers' },
      ARI: { city: 'Arizona', name: 'Cardinals' },
      LAR: { city: 'Los Angeles', name: 'Rams' },
      WAS: { city: 'Washington', name: 'Redskins' },
    },
    rosterOverrides: {},
  },
  {
    id: 'modern',
    label: 'Modern',
    shortLabel: 'Now',
    years: '2020–Present',
    description: "Mahomes leads KC to 3 Big Games. Baylor's Bucs win at 43. The Rams take the Big Game in their home stadium. The 2026 season opens with Seattle as defending champions after their February win. 2026 rosters and all modern rules.",
    color: '#1a3a5c',
    startYear: 2020,
    endYear: 2099,
    ruleFlags: { noTwoPointConversion: false, suddenDeathOT: false, physichalDefense: false, noChallenge: false, singleForwardPass: false },
    ratingMods: { passBonus: 0, rushMult: 1.0, defenseBonus: 0, homeBonus: 2.5 },
    styleBias: {
      off: { 'RPO-focused': 3, 'Air Raid': 3, 'Vertical Attack': 2, 'Balanced': 2, 'West Coast': 2 },
      def: { 'Hybrid': 4, 'Zone Coverage': 3, 'Man Coverage': 2, 'Blitz Heavy': 2 },
      tempo: { 'Fast': 5, 'Average': 4, 'Slow': 1 },
    },
    defenseBias: { label: 'Disguised Multiplicity', shellWeights: { single_high: 0.88, two_high: 1.06, quarters: 1.08, zero: 0.62 }, pressureBias: 0.1, runCommitment: 0, disguise: 0.86, adjustmentSpeed: 0.86, leverage: 'inside', runFit: 'gap', callWeights: { zone_blitz: 1.1, cover_4: 1.08, tampa_2: 1.06 } },
    stadiumBias: { domeChance: 0.35, turfChance: 0.6, avgCapacityBase: 71000 },
    teamOverrides: {},
    rosterOverrides: {},
  },
];

/** Lookup an era by ID. */
export function getEra(id: EraId): EraConfig {
  return ERAS.find(e => e.id === id) ?? ERAS[ERAS.length - 1]!;
}

/** Return the display name (city + name) for a team in the given era. */
export function eraTeamLabel(teamIdx: number, era: EraConfig): string {
  const t = TEAMS[teamIdx]!;
  const ov = era.teamOverrides[t.abbr];
  const city = ov?.city ?? t.city;
  const name = ov?.name ?? t.name;
  return `${city} ${name}`;
}

/** Return era-adjusted teamRating bonus for simGame purposes. */
export function eraRatingBonus(era: EraConfig): number {
  return era.ratingMods.defenseBonus;
}

/** Clamp an arbitrary year into the valid range for an era (used by pickers/editors). */
export function clampYearToEra(era: EraConfig, year: number): number {
  return Math.min(era.endYear, Math.max(era.startYear, year));
}

// ── Offseason narrative recap ───────────────────────────────────────────────
// Purely cosmetic flavor text surfaced in the franchise feed at each season
// rollover. Real-NFL-shaped categories (rules committee notes, relocations,
// expansion, stadium construction, equipment/tech, logo/rebrands) but every
// name/team/product mentioned is already-fictional per team-name-canon — this
// never touches sim state, it just makes the offseason feel lived-in and
// gives each era a distinct texture.

const RULE_FLAVOR: Record<EraId, string[]> = {
  '70s': [
    'The Rules Committee tightens restrictions on defensive holding beyond 5 yards downfield.',
    'League owners debate widening the hashmarks to open up the passing game — tabled for another year.',
    'A new "grasp and control" standard for fumbles is adopted after a string of controversial calls.',
  ],
  '80s': [
    'The Rules Committee bans the "horse-collar" style tackle after a rash of injuries.',
    'Instant replay review is approved on a one-year trial basis by team owners.',
    'A stricter roughing-the-passer standard is enacted to protect quarterbacks in the pocket.',
  ],
  '90s': [
    'The two-point conversion is formally adopted after decades of college-only use.',
    'Full free agency reshapes roster-building philosophy across the league this offseason.',
    'The Rules Committee adds a progressive overtime format to reduce tie games.',
  ],
  '00s': [
    'The "tuck rule" controversy prompts another round of instant-replay clarifications.',
    'A crackdown on illegal contact downfield opens up the passing game league-wide.',
    'Franchises begin experimenting with in-stadium video review booths.',
  ],
  '10s': [
    'The catch rule is rewritten again after another offseason of fan outrage.',
    'A new targeting rule for defenseless receivers takes effect this season.',
    'Overtime is shortened to ten minutes with a guaranteed-possession clause.',
  ],
  'modern': [
    'The league approves a modernized kickoff format aimed at cutting high-speed collisions.',
    'A digital sideline-review system rolls out to every stadium this season.',
    'Player-tracking data begins informing weekly injury-risk reports league-wide.',
  ],
};

const STADIUM_FLAVOR: Record<EraId, string[]> = {
  '70s': [
    'Groundbreaking begins on a new multi-purpose concrete stadium designed for football and baseball alike.',
    'A team announces plans to resurface its field with the new synthetic turf sweeping the league.',
    'Stadium lighting towers are upgraded league-wide ahead of a slate of Monday night broadcasts.',
  ],
  '80s': [
    'A franchise unveils plans for a new stadium with the league\'s first luxury suite level.',
    'Aging grass fields around the league are ripped up in favor of hard artificial turf.',
    'A team debuts an enormous new video scoreboard, the biggest the league has seen.',
  ],
  '90s': [
    'A new naming-rights deal christens a freshly built downtown stadium.',
    'Retractable-roof technology is explored by ownership groups in colder markets.',
    'A franchise breaks ground on a training facility built entirely around sports-science labs.',
  ],
  '00s': [
    'A gleaming new domed stadium opens, complete with a retractable roof and HD scoreboard.',
    'A franchise announces a stadium renovation adding thousands of new premium seats.',
    'Field surfaces league-wide are upgraded to next-generation hybrid turf.',
  ],
  '10s': [
    'A billion-dollar stadium project breaks ground, promising the league\'s largest video board.',
    'A franchise unveils a new practice facility with full sports-science and recovery suites.',
    'Solar panels and sustainability upgrades are announced for several league stadiums.',
  ],
  'modern': [
    'A franchise unveils an AI-assisted turf-monitoring system to reduce in-game injuries.',
    'A new mixed-reality fan experience zone opens outside a league stadium.',
    'A club announces a stadium upgrade featuring fully digital, app-integrated seating.',
  ],
};

const EQUIPMENT_FLAVOR: Record<EraId, string[]> = {
  '70s': [
    'Single-bar facemasks give way to full cage designs across most position groups.',
    'Lighter fiberglass shoulder pads begin replacing older leather-and-steel models.',
    'Turf shoes with molded cleats grow popular on the new artificial surfaces.',
  ],
  '80s': [
    'Polycarbonate helmet shells become the league standard, replacing older plastics.',
    'Padded rib protectors and flak jackets grow common among skill-position players.',
    'Teams begin wearing radio headsets on the sideline for coach-to-coach communication.',
  ],
  '90s': [
    'Coach-to-quarterback helmet radios are approved league-wide for the first time.',
    'Moisture-wicking synthetic jerseys replace the heavier cotton-blend fabric of past decades.',
    'Lighter composite helmets with improved padding hit training camps across the league.',
  ],
  '00s': [
    'New impact-absorbing helmet liners are adopted following league-funded safety research.',
    'GPS-tracked practice jerseys begin appearing in a handful of training camps.',
    'Compression-fit undergear becomes standard equipment across most rosters.',
  ],
  '10s': [
    'Guardian-style protective helmet caps appear at training camp for contact drills.',
    'Smart mouthguards capable of measuring impact data are piloted by a handful of teams.',
    'Position-specific helmet models are approved for linemen and skill players alike.',
  ],
  'modern': [
    'Next-generation helmet shells with rotational-impact reduction reach every roster.',
    'Wearable biometric trackers are now standard practice-squad equipment.',
    'A new lightweight, moisture-regulating uniform fabric debuts league-wide.',
  ],
};

const REBRAND_FLAVOR: string[] = [
  'unveils a sleeker primary logo and refreshed color trim for the new season.',
  'retires its throwback wordmark in favor of a bolder, modernized crest.',
  'announces a subtle uniform refresh, tweaking its helmet stripe and sleeve pattern.',
  'brings back a beloved alternate uniform from its early years as a "legacy" set.',
  'debuts a new stadium-turf endzone design to match its updated branding.',
];

const RELOCATION_STUDY_FLAVOR: string[] = [
  'commissions a relocation feasibility study amid stadium-lease uncertainty — no move is imminent.',
  'ownership publicly denies relocation rumors after a report on a rival city\'s stadium pitch.',
  'quietly extends its current lease for another decade, ending relocation chatter for now.',
];

function pickOne<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)] as T;
}

/**
 * Generates a short, purely cosmetic offseason recap for the franchise feed —
 * a few lines summarizing "what happened around the league" this offseason,
 * flavored to match the era (rule notes, stadium/equipment/tech progress,
 * the occasional logo refresh or relocation rumor) plus a real expansion
 * milestone note when the league is about to grow. Never mutates sim state.
 */
export function generateOffseasonRecap(eraId: EraId, year: number, rng: () => number = Math.random): string[] {
  const lines: string[] = [];
  const era = getEra(eraId);

  // Real expansion milestone for this exact year, if any.
  const milestone = EXPANSION_MILESTONES.find(m => m.year === year);
  if (milestone && milestone.abbrs.length > 0) {
    const names = milestone.abbrs.map(a => {
      const idx = TEAMS.findIndex(t => t.abbr === a);
      return idx >= 0 ? eraTeamLabel(idx, era) : a;
    });
    lines.push(`🏈 League Expansion: the ${names.join(' and ')} join the league — ${milestone.note}`);
  }

  // One rules-committee note most offseasons.
  if (rng() < 0.65) lines.push(`📜 Rules Committee: ${pickOne(RULE_FLAVOR[eraId] ?? RULE_FLAVOR.modern, rng)}`);

  // Stadium/facility development.
  if (rng() < 0.5) lines.push(`🏟️ Around the League: ${pickOne(STADIUM_FLAVOR[eraId] ?? STADIUM_FLAVOR.modern, rng)}`);

  // Equipment/tech progress.
  if (rng() < 0.45) lines.push(`🦺 Gear Report: ${pickOne(EQUIPMENT_FLAVOR[eraId] ?? EQUIPMENT_FLAVOR.modern, rng)}`);

  // Occasional logo/rebrand for a random active team.
  if (rng() < 0.20) {
    const active = activeTeamIndicesForYear(year);
    if (active.length > 0) {
      const idx = active[Math.floor(rng() * active.length)]!;
      lines.push(`🎨 Rebrand Watch: the ${eraTeamLabel(idx, era)} ${pickOne(REBRAND_FLAVOR, rng)}`);
    }
  }

  // Rare relocation-rumor flavor for a random active team.
  if (rng() < 0.12) {
    const active = activeTeamIndicesForYear(year);
    if (active.length > 0) {
      const idx = active[Math.floor(rng() * active.length)]!;
      lines.push(`🚚 Relocation Watch: the ${eraTeamLabel(idx, era)} ${pickOne(RELOCATION_STUDY_FLAVOR, rng)}`);
    }
  }

  return lines;
}
