// ─────────────────────────────────────────────────────────────────────────────
//  STADIUM SYSTEM — types only
//  Pure data. Rendering lives in fieldWear/lighting/crowd; consumed by
//  GameEngine.ts via the world/index.ts barrel.
// ─────────────────────────────────────────────────────────────────────────────

export type StadiumKind   = 'pro' | 'college' | 'highschool' | 'practice';
export type RoofType      = 'open' | 'closed' | 'retractable';
export type RoofState     = 'open' | 'closed';
export type TimeOfDay     = 'morning' | 'afternoon' | 'evening' | 'night';
export type WeatherCond   = 'Clear' | 'Cloudy' | 'Rain' | 'Snow' | 'Thin Air';
export type FieldSurface  = 'grass' | 'turf';
export type Region        = 'NE' | 'SE' | 'MW' | 'SW' | 'NW' | 'MTN' | 'TX' | 'TROPIC';
export type VisualTheme   = 'classic' | 'modern' | 'dome' | 'retro' | 'open-air' | 'fieldhouse' | 'practice';
/** Identity feel of the home crowd — drives screen shake / UI flash / crowd colors. */
export type AtmosphereSignature =
  | 'chaotic' | 'loud' | 'aggressive' | 'spotlight' | 'balanced'
  | 'tradition' | 'electric' | 'modest';

/** Per-stadium crowd-energy fingerprint. */
export interface AtmosphereProfile {
  /** Base ambient crowd dB equivalent (0-100). Boosted by team performance/rivalry. */
  noiseLevel: number;
  /** Visual energy intensity (0-100) — drives flash/shake amplitude on big plays. */
  intensity: number;
  /** Home-field-advantage multiplier add. 0.05 = +5%, 0.20 = +20%. */
  homeBoost: number;
  signature: AtmosphereSignature;
}

/** Snapshot of resolved lighting for the current frame. */
export interface LightingState {
  /** 0..1 base scene brightness (1 = full daylight). */
  ambient: number;
  /** 0..2 cast-shadow length scale (0 = none, 1 = afternoon, 2 = late golden hour). */
  shadowLength: number;
  /** rgba(...) overlay tint composited as a final layer (lighter for night blue, warm for evening). */
  tint: string;
  /** True when stadium light banks should render. */
  artificialLights: boolean;
  /** 0..1 — strength of the artificial lights (drives glow + ground spill). */
  artificialIntensity: number;
}

export interface Stadium {
  id: string;
  name: string;
  kind: StadiumKind;
  city: string;
  state: string;
  region: Region;
  capacity: number;
  roofType: RoofType;
  surface: FieldSurface;
  visualTheme: VisualTheme;
  atmosphere: AtmosphereProfile;
  /** Optional: NFL team abbreviation this pro stadium belongs to. */
  proTeamAbbr?: string;
  /** Optional: school/team affiliation label for college / HS. */
  affiliation?: string;
}

/** Minimal field-wear grid descriptor (the data is just a Float32Array). */
export interface FieldWearGrid {
  cols: number;
  rows: number;
  /** length = cols*rows. Each cell 0..1 (0 = pristine grass, 1 = bare dirt). */
  cells: Float32Array;
  /** Surface tint biased by stadium surface (turf wears differently). */
  surface: FieldSurface;
}
