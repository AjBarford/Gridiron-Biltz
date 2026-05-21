export interface StadiumOverride {
  name?: string;
  capacity?: number;
  surface?: 'grass' | 'turf';
  roofType?: 'open' | 'closed' | 'retractable';
  founded?: number;
  championships?: number;
}

const KEY = 'gridiron_stadium_v1';
let cache: Record<string, StadiumOverride> | null = null;

function load(): Record<string, StadiumOverride> {
  if (cache) return cache;
  cache = {};
  try {
    if (typeof localStorage === 'undefined') return cache;
    const raw = localStorage.getItem(KEY);
    if (!raw) return cache;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') cache = parsed as Record<string, StadiumOverride>;
  } catch { /* ignore */ }
  return cache!;
}

function persist(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(KEY, JSON.stringify(cache ?? {}));
  } catch { /* ignore */ }
}

export function getStadiumOverride(abbr: string): StadiumOverride | undefined {
  return load()[abbr];
}

export function setStadiumOverride(abbr: string, patch: Partial<StadiumOverride>): void {
  const m = load();
  const cur = m[abbr] ?? {};
  m[abbr] = { ...cur, ...patch };
  persist();
}

export function clearStadiumOverride(abbr: string): void {
  const m = load();
  delete m[abbr];
  persist();
}

export function stadiumCustomized(abbr: string): boolean {
  return !!load()[abbr];
}

export function invalidateStadiumCache(): void {
  cache = null;
}

export interface TeamHistoryDefaults {
  founded: number;
  championships: number;
  capacity: number;
  surface: 'grass' | 'turf';
  roofType: 'open' | 'closed' | 'retractable';
}

export const TEAM_HISTORY_DEFAULTS: Partial<Record<string, TeamHistoryDefaults>> = {
  BUF: { founded: 1960, championships: 0,  capacity: 71608, surface: 'turf',  roofType: 'open' },
  MIA: { founded: 1966, championships: 2,  capacity: 65326, surface: 'grass', roofType: 'open' },
  NE:  { founded: 1960, championships: 6,  capacity: 65878, surface: 'turf',  roofType: 'open' },
  NYJ: { founded: 1960, championships: 1,  capacity: 82500, surface: 'turf',  roofType: 'open' },
  BAL: { founded: 1996, championships: 2,  capacity: 71008, surface: 'grass', roofType: 'open' },
  CIN: { founded: 1968, championships: 0,  capacity: 65515, surface: 'turf',  roofType: 'open' },
  CLE: { founded: 1946, championships: 4,  capacity: 67431, surface: 'grass', roofType: 'open' },
  PIT: { founded: 1933, championships: 6,  capacity: 68400, surface: 'turf',  roofType: 'open' },
  HOU: { founded: 2002, championships: 0,  capacity: 72220, surface: 'turf',  roofType: 'retractable' },
  IND: { founded: 1953, championships: 2,  capacity: 67000, surface: 'turf',  roofType: 'retractable' },
  JAX: { founded: 1995, championships: 0,  capacity: 69132, surface: 'grass', roofType: 'open' },
  TEN: { founded: 1960, championships: 0,  capacity: 69143, surface: 'grass', roofType: 'open' },
  DEN: { founded: 1960, championships: 3,  capacity: 76125, surface: 'grass', roofType: 'open' },
  KC:  { founded: 1960, championships: 4,  capacity: 76416, surface: 'turf',  roofType: 'open' },
  LV:  { founded: 1960, championships: 1,  capacity: 65000, surface: 'turf',  roofType: 'closed' },
  LAC: { founded: 1960, championships: 1,  capacity: 70240, surface: 'turf',  roofType: 'open' },
  DAL: { founded: 1960, championships: 5,  capacity: 80000, surface: 'turf',  roofType: 'retractable' },
  NYG: { founded: 1925, championships: 8,  capacity: 82500, surface: 'turf',  roofType: 'open' },
  PHI: { founded: 1933, championships: 1,  capacity: 69796, surface: 'turf',  roofType: 'open' },
  WAS: { founded: 1932, championships: 3,  capacity: 67617, surface: 'grass', roofType: 'open' },
  CHI: { founded: 1920, championships: 9,  capacity: 61500, surface: 'grass', roofType: 'open' },
  DET: { founded: 1930, championships: 4,  capacity: 65000, surface: 'turf',  roofType: 'closed' },
  GB:  { founded: 1919, championships: 13, capacity: 81441, surface: 'grass', roofType: 'open' },
  MIN: { founded: 1961, championships: 0,  capacity: 66655, surface: 'turf',  roofType: 'closed' },
  ATL: { founded: 1966, championships: 0,  capacity: 71000, surface: 'turf',  roofType: 'retractable' },
  CAR: { founded: 1995, championships: 0,  capacity: 74455, surface: 'grass', roofType: 'open' },
  NO:  { founded: 1967, championships: 1,  capacity: 73000, surface: 'turf',  roofType: 'closed' },
  TB:  { founded: 1976, championships: 2,  capacity: 65890, surface: 'grass', roofType: 'open' },
  ARI: { founded: 1898, championships: 2,  capacity: 63400, surface: 'turf',  roofType: 'retractable' },
  LAR: { founded: 1936, championships: 3,  capacity: 70240, surface: 'turf',  roofType: 'open' },
  SEA: { founded: 1976, championships: 1,  capacity: 69000, surface: 'turf',  roofType: 'open' },
  SF:  { founded: 1946, championships: 5,  capacity: 68500, surface: 'grass', roofType: 'open' },
};
