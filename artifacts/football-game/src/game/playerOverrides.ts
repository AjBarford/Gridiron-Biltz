import type { RatedPlayer, Position, Tendency, Archetype } from './roster2026';
import {
  normalizeCatalogIndex,
  normalizeFaceIndex,
  normalizeFacialHairId,
  normalizeHairIndex,
} from './appearanceCatalog';

export type RatingOverride = Partial<Omit<RatedPlayer, 'num' | 'pos'>>;

type TeamOverrides = Record<string, RatingOverride>;
type OverrideMap = Record<string, TeamOverrides>;

const KEY = 'gridiron_player_ratings_v1';

let cache: OverrideMap | null = null;
let draftBaseline: OverrideMap | null = null;

const PLAYER_HAIR_COLORS = [
  'black', 'light_brown', 'dark_brown', 'brown', 'blonde',
  'red', 'auburn', 'gray', 'white', 'bald',
] as const;
const MOUTHGUARDS = ['clear', 'white', 'team', 'black'] as const;
const VISORS = ['clear', 'gold', 'blue', 'smoke', 'holo'] as const;
const ARM_SLEEVES = ['white', 'black', 'team', 'carbon'] as const;

function cloneMap(value: OverrideMap): OverrideMap {
  return JSON.parse(JSON.stringify(value)) as OverrideMap;
}

function pick<T>(value: unknown, values: readonly T[], fallback: T): T {
  return values.includes(value as T) ? value as T : fallback;
}

/** Sanitize the appearance/equipment portion of an override while preserving
 * every rating and future field. This is used at both load and write
 * boundaries so old local saves cannot produce an unstable portrait. */
export function normalizePlayerAppearanceOverride(input: RatingOverride): RatingOverride {
  const out: RatingOverride = { ...input };
  if ('skinTone' in out) {
    out.skinTone = normalizeCatalogIndex(out.skinTone, 8, 2);
  }
  if ('faceIdx' in out) out.faceIdx = normalizeFaceIndex(out.faceIdx);
  if ('hairIdx' in out) out.hairIdx = normalizeHairIndex(out.hairIdx);
  if ('hairColor' in out) out.hairColor = pick(out.hairColor, PLAYER_HAIR_COLORS, 'black');
  if ('facialHair' in out) out.facialHair = normalizeFacialHairId(out.facialHair);
  if ('gear' in out) {
    const gear = out.gear;
    if (gear && typeof gear === 'object') {
      out.gear = {
        mouthguard: gear.mouthguard === null ? null : pick(gear.mouthguard, MOUTHGUARDS, 'clear'),
        visor: gear.visor === null ? null : pick(gear.visor, VISORS, 'clear'),
        armSleeves: gear.armSleeves === null ? null : pick(gear.armSleeves, ARM_SLEEVES, 'white'),
      };
    }
  }
  return out;
}

function normalizeMap(value: OverrideMap): OverrideMap {
  const out: OverrideMap = {};
  for (const [abbr, team] of Object.entries(value)) {
    if (!team || typeof team !== 'object') continue;
    out[abbr] = {};
    for (const [playerKey, override] of Object.entries(team)) {
      if (override && typeof override === 'object') {
        out[abbr]![playerKey] = normalizePlayerAppearanceOverride(override);
      }
    }
    if (Object.keys(out[abbr]!).length === 0) delete out[abbr];
  }
  return out;
}

function load(): OverrideMap {
  if (cache) return cache;
  cache = {};
  try {
    if (typeof localStorage === 'undefined') return cache;
    const raw = localStorage.getItem(KEY);
    if (!raw) return cache;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') cache = normalizeMap(parsed as OverrideMap);
  } catch { /* ignore */ }
  return cache!;
}

function persist() {
  if (draftBaseline !== null) return;
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(KEY, JSON.stringify(cache ?? {}));
  } catch { /* ignore */ }
}

/** Begin an in-memory edit session. Writes remain visible to the game but are
 * not persisted until commitOverrideDraft is called. */
export function beginOverrideDraft(): void {
  draftBaseline = cloneMap(load());
}

/** Commit the current in-memory edits to the existing local roster store. */
export function commitOverrideDraft(): void {
  if (draftBaseline === null) return;
  draftBaseline = null;
  persist();
}

/** Restore the override map that was present when the edit session began. */
export function discardOverrideDraft(): void {
  if (draftBaseline === null) return;
  cache = cloneMap(draftBaseline);
  draftBaseline = null;
}

export function overrideDraftActive(): boolean {
  return draftBaseline !== null;
}

export function overrideDraftDirty(): boolean {
  if (draftBaseline === null) return false;
  return JSON.stringify(load()) !== JSON.stringify(draftBaseline);
}

function k(pos: Position, num: number): string {
  return `${pos}|${num}`;
}

export function getOverride(abbr: string, pos: Position, num: number): RatingOverride | undefined {
  const m = load()[abbr];
  return m ? m[k(pos, num)] : undefined;
}

export function setOverride(
  abbr: string, pos: Position, num: number, patch: RatingOverride,
): void {
  const m = load();
  if (!m[abbr]) m[abbr] = {};
  const key = k(pos, num);
  const cur = m[abbr][key] ?? {};
  m[abbr][key] = normalizePlayerAppearanceOverride({ ...cur, ...patch });
  persist();
}

export function clearPlayerOverride(abbr: string, pos: Position, num: number): void {
  const m = load();
  if (!m[abbr]) return;
  delete m[abbr][k(pos, num)];
  if (Object.keys(m[abbr]).length === 0) delete m[abbr];
  persist();
}

export function clearTeamOverrides(abbr: string): void {
  const m = load();
  if (!m[abbr]) return;
  delete m[abbr];
  persist();
}

/** Merge a base RatedPlayer with any saved override. Returns a new object;
 *  never mutates the source. Always returns a RatedPlayer (override never
 *  removes num/pos). Tendencies, if overridden, fully replace the base list. */
export function applyRatingOverride(base: RatedPlayer, abbr: string): RatedPlayer {
  const ov = getOverride(abbr, base.pos, base.num);
  if (!ov) return base;
  return { ...base, ...ov };
}

/** True if this team has at least one player override saved. Used to label
 *  team chips in the editor (e.g. show a small dot when modified). */
export function teamHasOverrides(abbr: string): boolean {
  const m = load()[abbr];
  return !!m && Object.keys(m).length > 0;
}

/** True if a specific player has an override. Used to badge edited rows. */
export function playerHasOverride(abbr: string, pos: Position, num: number): boolean {
  return getOverride(abbr, pos, num) !== undefined;
}

// ─── OVR auto-recalc ──────────────────────────────────────────────
// Madden-style: OVR is a weighted average of the ratings that matter for
// the position. Always returns 40-99 (clamped). When the user edits any
// rating in the new editor, the engine recomputes OVR and stores it via
// setOverride so it's visible everywhere (depth charts, AI evaluations).
const RELEVANT: Record<Position, (keyof RatingOverride)[]> = {
  QB:  ['thp', 'tha', 'awr', 'psr', 'spd', 'agi'],
  RB:  ['spd', 'acc', 'agi', 'str', 'awr', 'cat'],
  WR:  ['spd', 'acc', 'cat', 'rte', 'awr', 'agi'],
  TE:  ['cat', 'str', 'rte', 'awr', 'spd', 'agi'],
  LT:  ['str', 'awr', 'agi', 'acc', 'spd'],
  LG:  ['str', 'awr', 'agi', 'acc', 'spd'],
  C:   ['str', 'awr', 'agi', 'acc', 'spd'],
  RG:  ['str', 'awr', 'agi', 'acc', 'spd'],
  RT:  ['str', 'awr', 'agi', 'acc', 'spd'],
  LE:  ['str', 'psr', 'awr', 'tak', 'spd', 'acc'],
  DT:  ['str', 'psr', 'awr', 'tak', 'spd', 'acc'],
  RE:  ['str', 'psr', 'awr', 'tak', 'spd', 'acc'],
  EDGE:['str', 'psr', 'awr', 'tak', 'spd', 'acc'],
  FB:  ['str', 'awr', 'acc', 'agi', 'cat', 'spd'],
  LB:  ['tak', 'awr', 'psr', 'cov', 'spd', 'str'],
  MLB: ['tak', 'awr', 'psr', 'cov', 'spd', 'str'],
  OLB: ['tak', 'awr', 'psr', 'cov', 'spd', 'str'],
  CB:  ['cov', 'spd', 'agi', 'awr', 'acc', 'tak'],
  FS:  ['cov', 'tak', 'awr', 'spd', 'str', 'psr'],
  SS:  ['cov', 'tak', 'awr', 'spd', 'str', 'psr'],
  K:   ['awr', 'str'],
  P:   ['awr', 'str'],
};

export function relevantRatings(pos: Position): (keyof RatingOverride)[] {
  return RELEVANT[pos] ?? ['spd', 'awr', 'str', 'agi', 'acc'];
}

const AUTHORED_DEFENSIVE_POSITIONS = new Set<Position>([
  'LE', 'DT', 'RE', 'EDGE', 'MLB', 'OLB', 'LB', 'CB', 'FS', 'SS',
]);

const AUTHORED_RATING_BIAS: Partial<Record<keyof RatingOverride, number>> = {
  acc: -1,
  agi: 1,
  psr: -1,
  tak: 1,
};

function clampAuthoredRating(value: number): number {
  return Math.max(30, Math.min(99, Math.round(value)));
}

/**
 * Compact authored rosters historically supplied only the ratings most useful
 * for gameplay. The editor's OVR calculation needs the complete position
 * contract, so fill only missing defensive inputs from that player's authored
 * OVR and the ratings already present. Existing fields and the stored OVR are
 * never changed.
 */
export function backfillAuthoredDefensiveRatings(players: Iterable<RatedPlayer>): void {
  for (const player of players) {
    if (!AUTHORED_DEFENSIVE_POSITIONS.has(player.pos)) continue;

    const keys = relevantRatings(player.pos);
    const missing = keys.filter(key => typeof player[key] !== 'number');
    if (missing.length === 0) continue;

    const presentSum = keys.reduce((sum, key) => {
      const value = player[key];
      return sum + (typeof value === 'number' ? value : 0);
    }, 0);
    let remaining = player.ovr * keys.length - presentSum;

    for (let index = 0; index < missing.length; index += 1) {
      const key = missing[index]!;
      const slotsRemaining = missing.length - index;
      const bias = AUTHORED_RATING_BIAS[key] ?? 0;
      const value = clampAuthoredRating(remaining / slotsRemaining + bias);
      (player as unknown as Record<string, unknown>)[key] = value;
      remaining -= value;
    }
  }
}

export function computeOvr(p: Pick<RatedPlayer, 'pos' | 'spd' | 'acc' | 'agi' | 'str' | 'awr' | 'thp' | 'tha' | 'cat' | 'rte' | 'tak' | 'psr' | 'cov' | 'sta' | 'inj'>): number {
  const keys = relevantRatings(p.pos);
  let sum = 0, n = 0;
  for (const key of keys) {
    const v = (p as Record<string, unknown>)[key as string];
    const num = typeof v === 'number' ? v : 70;
    sum += num; n += 1;
  }
  if (n === 0) return 70;
  return Math.max(0, Math.min(99, Math.round(sum / n)));
}

/** Full editable rating list (in display order) for the editor UI. Returns
 *  only ratings meaningful for the position; OL/K/P see a slimmer set. */
export function editableRatings(pos: Position): (keyof RatingOverride)[] {
  const common: (keyof RatingOverride)[] = ['spd', 'acc', 'agi', 'str', 'awr'];
  if (pos === 'QB') return [
    ...common, 'thp', 'tha', 'throwOnRun', 'throwUnderPressure', 'breakSack', 'playAction', 'psr', 'sta', 'inj',
  ];
  if (pos === 'RB') return [
    ...common, 'cat', 'catchingTraffic', 'juke', 'elusiveness', 'breakTackle', 'stiffArm',
    'changeOfDirection', 'ballCarrying', 'playRecognition', 'sta', 'inj',
  ];
  if (pos === 'WR') return [
    ...common, 'cat', 'catchingTraffic', 'spectacularCatch', 'rte', 'release', 'jump',
    'juke', 'elusiveness', 'playRecognition', 'sta', 'inj',
  ];
  if (pos === 'TE') return [
    ...common, 'cat', 'catchingTraffic', 'spectacularCatch', 'rte', 'release', 'jump',
    'breakTackle', 'leadBlocking', 'impactBlocking', 'sta', 'inj',
  ];
  if (pos === 'LT' || pos === 'LG' || pos === 'C' || pos === 'RG' || pos === 'RT') {
    return [
      'str', 'awr', 'agi', 'acc', 'spd',
      'pbp', 'rbp', 'pbf', 'rbf', 'leadBlocking', 'impactBlocking',
      'powerMoves', 'finesseMoves', 'sta', 'inj',
    ];
  }
  if (pos === 'FB') return [...common, 'cat', 'leadBlocking', 'impactBlocking', 'sta', 'inj'];
  if (pos === 'LE' || pos === 'DT' || pos === 'RE' || pos === 'EDGE') {
    return [...common, 'tak', 'psr', 'hitPower', 'powerMoves', 'finesseMoves', 'sta', 'inj'];
  }
  if (pos === 'MLB' || pos === 'OLB' || pos === 'LB') {
    return [
      ...common, 'tak', 'psr', 'cov', 'hitPower',
      'zoneCoverage', 'manCoverage', 'playRecognition', 'sta', 'inj',
    ];
  }
  if (pos === 'CB' || pos === 'FS' || pos === 'SS') {
    return [
      ...common, 'cov', 'tak', ...(pos === 'FS' || pos === 'SS' ? ['psr' as const] : []),
      'press', 'manCoverage', 'zoneCoverage',
      'hitPower', 'jump', 'playRecognition', 'sta', 'inj',
    ];
  }
  return ['awr', 'str', 'sta', 'inj'];
}

export const RATING_LABELS: Record<string, string> = {
  // Core
  spd: 'Speed', acc: 'Acceleration', agi: 'Agility', str: 'Strength', awr: 'Awareness',
  thp: 'Throw Power', tha: 'Throw Accuracy', psr: 'Pass Rush',
  cat: 'Catching', rte: 'Route Running',
  tak: 'Tackling', cov: 'Coverage',
  sta: 'Stamina', inj: 'Injury Resistance',
  // QB advanced
  throwOnRun: 'Throw on the Run', throwUnderPressure: 'Throw Under Pressure',
  breakSack: 'Break Sack', playAction: 'Play Action',
  // Receiving advanced
  catchingTraffic: 'Catch in Traffic', spectacularCatch: 'Spectacular Catch',
  release: 'Release', jump: 'Jump',
  // Ball-carrier skills
  juke: 'Juke Move', playRecognition: 'Play Recognition',
  breakTackle: 'Break Tackle', stiffArm: 'Stiff Arm',
  elusiveness: 'Elusiveness', changeOfDirection: 'Change of Direction',
  ballCarrying: 'Ball Carrying',
  // OL
  leadBlocking: 'Lead Blocking', impactBlocking: 'Impact Blocking',
  pbp: 'Pass Block Power', rbp: 'Run Block Power',
  pbf: 'Pass Block Finesse', rbf: 'Run Block Finesse',
  powerMoves: 'Power Moves', finesseMoves: 'Finesse Moves',
  // Defensive
  hitPower: 'Hit Power', zoneCoverage: 'Zone Coverage',
  manCoverage: 'Man Coverage', press: 'Press Coverage',
};

/** Force the in-memory cache to reload from localStorage on next access.
 *  Called by the roster-save system when it restores a slot. */
export function invalidatePlayerCache(): void {
  cache = null;
}

// Re-export types so callers don't need a separate import.
export type { Position, Tendency, Archetype, RatedPlayer };
