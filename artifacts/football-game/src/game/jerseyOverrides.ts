import type { JerseyType } from './types';

export interface JerseyColors {
  jersey: string;
  accent: string;
  text: string;
}

export const RIVALRY_TEAMS = new Set(['BUF', 'NYJ', 'MIA', 'NE', 'LAR', 'ARI', 'SEA', 'SF']);

const RIVALRY_DEFAULTS: Partial<Record<string, JerseyColors>> = {
  BUF: { jersey: '#f0f0f0', accent: '#8a8a8a', text: '#8a8a8a' },
  NE:  { jersey: '#6cb4e4', accent: '#002244', text: '#ffffff' },
  NYJ: { jersey: '#0c111e', accent: '#203731', text: '#ffffff' },
  MIA: { jersey: '#1a1a1a', accent: '#008db9', text: '#00aacc' },
  LAR: { jersey: '#001e62', accent: '#b3995d', text: '#ffa300' },
  ARI: { jersey: '#0d0d0d', accent: '#97233f', text: '#ffffff' },
  SEA: { jersey: '#69be28', accent: '#002244', text: '#ffffff' },
  SF:  { jersey: '#111111', accent: '#c9a227', text: '#c9a227' },
};

type JerseyOverrideSet = Partial<Record<JerseyType, JerseyColors>>;
type OverrideMap = Record<string, JerseyOverrideSet>;

const KEY = 'gridiron_jersey_v1';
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

function persist(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(KEY, JSON.stringify(cache ?? {}));
  } catch { /* ignore */ }
}

export function getJerseyOverride(abbr: string, type: JerseyType): JerseyColors | null {
  const m = load();
  const stored = m[abbr]?.[type];
  if (stored) return stored;
  if (type === 'Rivalry' && RIVALRY_TEAMS.has(abbr)) return RIVALRY_DEFAULTS[abbr] ?? null;
  return null;
}

export function setJerseyOverride(abbr: string, type: JerseyType, colors: JerseyColors): void {
  const m = load();
  if (!m[abbr]) m[abbr] = {};
  m[abbr]![type] = { ...colors };
  persist();
}

export function clearJerseyTypeOverride(abbr: string, type: JerseyType): void {
  const m = load();
  if (!m[abbr]) return;
  delete m[abbr]![type];
  if (Object.keys(m[abbr]!).length === 0) delete m[abbr];
  persist();
}

export function jerseyCustomized(abbr: string): boolean {
  const m = load();
  return !!m[abbr] && Object.keys(m[abbr]!).length > 0;
}

export function invalidateJerseyCache(): void {
  cache = null;
}
