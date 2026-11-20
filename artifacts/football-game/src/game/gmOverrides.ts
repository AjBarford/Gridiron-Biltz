import type {
  GMRoleRatings,
  StaffAppearance,
  StaffBackground,
  StaffPersonality,
  StaffPhilosophy,
  TeamGMProfile,
} from './staffProfile';
import { gmRatingsFor } from './staffProfile';

const GM_OVERRIDE_KEY = 'gridiron_gm_overrides_v1';

export interface GMOverride {
  name?: string;
  age?: number;
  background?: StaffBackground;
  personality?: StaffPersonality;
  appearance?: StaffAppearance;
  philosophy?: Partial<StaffPhilosophy>;
  gmRatings?: Partial<GMRoleRatings>;
}

type GMOverrideMap = Record<string, GMOverride>;
let _cache: GMOverrideMap | null = null;

function load(): GMOverrideMap {
  if (_cache) return _cache;
  try {
    const raw = localStorage.getItem(GM_OVERRIDE_KEY);
    _cache = raw ? JSON.parse(raw) as GMOverrideMap : {};
  } catch {
    _cache = {};
  }
  return _cache;
}

function save(map: GMOverrideMap): void {
  _cache = map;
  try { localStorage.setItem(GM_OVERRIDE_KEY, JSON.stringify(map)); } catch { /* storage unavailable */ }
}

function mergePatch(previous: GMOverride | undefined, patch: GMOverride): GMOverride {
  return {
    ...previous,
    ...patch,
    appearance: patch.appearance ? { ...previous?.appearance, ...patch.appearance } : previous?.appearance,
    philosophy: patch.philosophy ? { ...previous?.philosophy, ...patch.philosophy } : previous?.philosophy,
    gmRatings: patch.gmRatings ? { ...previous?.gmRatings, ...patch.gmRatings } : previous?.gmRatings,
  };
}

export function getGMOverride(abbr: string): GMOverride {
  return load()[abbr] ?? {};
}

export function setGMOverride(abbr: string, patch: GMOverride): void {
  const map = load();
  map[abbr] = mergePatch(map[abbr], patch);
  save(map);
}

export function clearGMOverride(abbr: string): void {
  const map = load();
  delete map[abbr];
  save(map);
}

export function gmCustomized(abbr: string): boolean {
  return Object.keys(load()[abbr] ?? {}).length > 0;
}

export function invalidateGMCache(): void {
  _cache = null;
}

/** Apply a local roster customization without destroying generated or saved
 * values that are not part of the patch. */
export function applyGMOverride(profile: TeamGMProfile, patch: GMOverride = {}): TeamGMProfile {
  const out: TeamGMProfile = {
    ...profile,
    appearance: { ...profile.appearance, ...(patch.appearance ?? {}) },
    philosophy: { ...profile.philosophy, ...(patch.philosophy ?? {}) },
    gmRatings: { ...gmRatingsFor(profile), ...(patch.gmRatings ?? {}) },
  };
  if (patch.name !== undefined && patch.name.trim()) {
    out.name = patch.name.trim();
    out.displayName = out.name;
    const parts = out.name.split(/\s+/);
    out.firstName = parts[0] ?? out.firstName;
    out.lastName = parts.slice(1).join(' ') || out.lastName;
    out.isCustom = true;
  }
  if (patch.age !== undefined && Number.isFinite(patch.age)) out.age = Math.max(20, Math.min(80, Math.round(patch.age)));
  if (patch.background) out.background = patch.background;
  if (patch.personality) out.personality = patch.personality;
  out.gmRatings = {
    drafting: Math.max(40, Math.min(99, Number(out.gmRatings.drafting) || 70)),
    scouting: Math.max(40, Math.min(99, Number(out.gmRatings.scouting) || 70)),
    trades: Math.max(40, Math.min(99, Number(out.gmRatings.trades) || 70)),
    contracts: Math.max(40, Math.min(99, Number(out.gmRatings.contracts) || 70)),
    riskManagement: Math.max(40, Math.min(99, Number(out.gmRatings.riskManagement) || 70)),
  };
  return out;
}
