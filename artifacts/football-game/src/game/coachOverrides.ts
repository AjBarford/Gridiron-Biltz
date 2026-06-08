import { ROSTER_DB_2026 } from './roster2026';
import type { OffensiveStyle, DefensiveStyle, Tempo } from './roster2026';
import type { StaffAppearance } from './staffProfile';

const COACH_OVERRIDE_KEY = 'gridiron_coach_overrides_v1';

export interface CoachOverride {
  off?: OffensiveStyle;
  def?: DefensiveStyle;
  tempo?: Tempo;
  fourthDownAggression?: number;
  /** Head coach display name override (shown in coach editor + player cards). */
  hcName?: string;
  /** Head coach age (displayed in coach identity panel). */
  hcAge?: number;
  /** Portrait index 0-7 (legacy skin-tone picker — superseded by appearance). */
  portrait?: number;
  /** Full pixel-art portrait appearance set via the coach editor. */
  appearance?: StaffAppearance;
  // ── Coordinator name overrides ─────────────────────────────────────────────
  /** Offensive Coordinator display name. */
  ocName?: string;
  /** Defensive Coordinator display name. */
  dcName?: string;
  /** Special Teams Coordinator display name. */
  stcName?: string;
}

type CoachOverrideMap = Record<string, CoachOverride>;

let _cache: CoachOverrideMap | null = null;

function load(): CoachOverrideMap {
  if (_cache) return _cache;
  try {
    const raw = localStorage.getItem(COACH_OVERRIDE_KEY);
    _cache = raw ? (JSON.parse(raw) as CoachOverrideMap) : {};
  } catch {
    _cache = {};
  }
  return _cache;
}

function save(map: CoachOverrideMap) {
  _cache = map;
  try { localStorage.setItem(COACH_OVERRIDE_KEY, JSON.stringify(map)); } catch { /* noop */ }
}

export function getCoachOverride(abbr: string): CoachOverride {
  return load()[abbr] ?? {};
}

export function setCoachOverride(abbr: string, patch: CoachOverride) {
  const map = load();
  map[abbr] = { ...map[abbr], ...patch };
  save(map);
}

export function clearCoachOverride(abbr: string) {
  const map = load();
  delete map[abbr];
  save(map);
}

export function coachCustomized(abbr: string): boolean {
  return Object.keys(load()[abbr] ?? {}).length > 0;
}

export function applyAllCoachOverridesInPlace(): void {
  const map = load();
  for (const [abbr, patch] of Object.entries(map)) {
    const db = ROSTER_DB_2026[abbr];
    if (!db) continue;
    if (patch.off !== undefined)                  db.coaching.off = patch.off;
    if (patch.def !== undefined)                  db.coaching.def = patch.def;
    if (patch.tempo !== undefined)                db.coaching.tempo = patch.tempo;
    if (patch.fourthDownAggression !== undefined) db.coaching.fourthDownAggression = patch.fourthDownAggression;
    if (patch.hcName !== undefined && patch.hcName.length > 0) db.coaching.hc = patch.hcName;
    if (patch.ocName !== undefined && patch.ocName.length > 0) db.coaching.ocName = patch.ocName;
    if (patch.dcName !== undefined && patch.dcName.length > 0) db.coaching.dcName = patch.dcName;
    if (patch.stcName !== undefined && patch.stcName.length > 0) db.coaching.stcName = patch.stcName;
  }
}

/** Force the in-memory cache to reload from localStorage on next access.
 *  Called by the roster-save system when it restores a slot. */
export function invalidateCoachCache(): void {
  _cache = null;
}
