import type { NFLTeam } from './types';

// ─── PHASE 3: TEAM BRANDING OVERRIDES ─────────────────────────────────────
// Mirror of playerOverrides.ts. Persists name/city/color tweaks per team in
// localStorage and re-applies them to the TEAMS array at boot so every
// reader (HUD, intro, broadcast scoreboard, team-select grids) picks them
// up with zero call-site changes.
// ABBR IS INTENTIONALLY NOT OVERRIDABLE — it's the primary key into
// ROSTER_DB_2026, schedules, save files, and stat tables. Renaming the
// franchise is allowed; rekeying it is not.

export type TeamOverride = Partial<Pick<NFLTeam,
  'name' | 'city' | 'primary' | 'secondary' | 'textColor'
>>;

type OverrideMap = Record<string, TeamOverride>;

const KEY = 'gridiron_team_branding_v1';

let cache: OverrideMap | null = null;

function load(): OverrideMap {
  if (cache) return cache;
  cache = {};
  try {
    if (typeof localStorage === 'undefined') return cache;
    const raw = localStorage.getItem(KEY);
    if (!raw) return cache;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') cache = parsed as OverrideMap;
  } catch { /* ignore */ }
  return cache!;
}

function persist() {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(KEY, JSON.stringify(cache ?? {}));
  } catch { /* ignore */ }
}

export function getTeamOverride(abbr: string): TeamOverride | undefined {
  return load()[abbr];
}

export function setTeamOverride(abbr: string, patch: TeamOverride): void {
  const m = load();
  const cur = m[abbr] ?? {};
  m[abbr] = { ...cur, ...patch };
  persist();
}

export function clearTeamOverride(abbr: string): void {
  const m = load();
  if (!m[abbr]) return;
  delete m[abbr];
  persist();
}

export function teamCustomized(abbr: string): boolean {
  return !!load()[abbr];
}

/** Apply an override (if any) to a single team. Returns a new object;
 *  never mutates the source. */
export function applyTeamOverride(team: NFLTeam): NFLTeam {
  const ov = load()[team.abbr];
  if (!ov) return team;
  return { ...team, ...ov };
}

/** Mutate the live TEAMS array in place so all renderers see the overrides
 *  immediately. Called once at engine boot and after every save in the
 *  team editor. Roster (the heavy field) is preserved untouched. */
export function applyAllTeamOverridesInPlace(teams: NFLTeam[]): void {
  const m = load();
  for (const team of teams) {
    const ov = m[team.abbr];
    if (!ov) continue;
    if (typeof ov.name === 'string')      team.name = ov.name;
    if (typeof ov.city === 'string')      team.city = ov.city;
    if (typeof ov.primary === 'string')   team.primary = ov.primary;
    if (typeof ov.secondary === 'string') team.secondary = ov.secondary;
    if (typeof ov.textColor === 'string') team.textColor = ov.textColor;
  }
}

// ─── Color helpers used by the editor ─────────────────────────────────────
export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  let h = hex.trim().replace(/^#/, '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  if (h.length !== 6) return { r: 128, g: 128, b: 128 };
  const n = parseInt(h, 16);
  if (Number.isNaN(n)) return { r: 128, g: 128, b: 128 };
  return { r: (n >> 16) & 0xff, g: (n >> 8) & 0xff, b: n & 0xff };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const h = ((clamp(r) << 16) | (clamp(g) << 8) | clamp(b)).toString(16);
  return '#' + h.padStart(6, '0');
}

export function bumpColorChannel(hex: string, channel: 'r' | 'g' | 'b', delta: number): string {
  const c = hexToRgb(hex);
  c[channel] = Math.max(0, Math.min(255, c[channel] + delta));
  return rgbToHex(c.r, c.g, c.b);
}

/** Force the in-memory cache to reload from localStorage on next access.
 *  Called by the roster-save system when it restores a slot. */
export function invalidateTeamCache(): void {
  cache = null;
}

/** Curated palette for the quick-pick color row in the editor. Mix of
 *  jersey-friendly hues — bold primaries plus a few neutrals. */
export const COLOR_PALETTE: string[] = [
  '#ffffff', '#000000', '#888888',
  '#d62828', '#fb4f14', '#ffb612',
  '#1d8a4e', '#006778', '#003594',
  '#241773', '#9e7c0c', '#b22234',
];
