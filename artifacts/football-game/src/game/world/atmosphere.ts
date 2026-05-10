// ─────────────────────────────────────────────────────────────────────────────
//  ATMOSPHERE / GAME-DAY ENERGY — pure helpers.
//  Identifies the *feel* of a venue and resolves a per-game energy profile that
//  multiplies HFA, screen shake, UI flash and crowd noise.
// ─────────────────────────────────────────────────────────────────────────────

import type { AtmosphereProfile, AtmosphereSignature, WeatherCond, Stadium } from './stadium';

/**
 * Resolve a per-GAME atmosphere from the home stadium's baseline + situational
 * modifiers (rivalry, weather, kickoff time, big-game flag, performance).
 */
export function resolveGameDayAtmosphere(opts: {
  base: AtmosphereProfile,
  rivalry?: number,        // 0..1 — divisional/rival matchup
  bigGame?: boolean,       // playoffs / nationally featured
  weather?: WeatherCond,
  homeRecord01?: number,   // 0..1 — home team's win rate this season
  primetime?: boolean,     // night kickoff
}): AtmosphereProfile {
  const b = opts.base;
  let noise     = b.noiseLevel;
  let intensity = b.intensity;
  let boost     = b.homeBoost;

  if (opts.rivalry && opts.rivalry > 0) { noise += 12 * opts.rivalry; intensity += 14 * opts.rivalry; boost += 0.04 * opts.rivalry; }
  if (opts.bigGame)                     { noise += 10; intensity += 12; boost += 0.03; }
  if (opts.primetime)                   { noise += 5;  intensity += 8;  boost += 0.02; }
  if (opts.homeRecord01 !== undefined)  { const k = opts.homeRecord01 - 0.5; noise += 16 * k; intensity += 12 * k; boost += 0.05 * k; }
  if (opts.weather === 'Rain')          { noise -= 4; intensity -= 2; }
  if (opts.weather === 'Snow')          { noise -= 2; intensity += 4; }     // snow games feel epic
  if (opts.weather === 'Thin Air')      { noise -= 6; intensity -= 4; }     // sparse altitude crowds

  return {
    noiseLevel: clamp(noise, 0, 100),
    intensity:  clamp(intensity, 0, 100),
    homeBoost:  clamp(boost, 0, 0.40),
    signature:  b.signature,
  };
}

/** Deterministic baseline picker for famous home-crowd identities. */
export function signatureForCity(city: string): AtmosphereSignature {
  const c = city.toLowerCase();
  if (/buffalo|cleveland|pittsburgh|philadelphia|kansas city|seattle/.test(c)) return 'chaotic';
  if (/seattle|new orleans|denver|baltimore/.test(c))                          return 'loud';
  if (/dallas|los angeles|las vegas/.test(c))                                  return 'spotlight';
  if (/new york|chicago|boston|detroit/.test(c))                               return 'aggressive';
  if (/green bay|tennessee|nashville|jacksonville|carolina/.test(c))           return 'tradition';
  if (/atlanta|cincinnati|tampa|miami|phoenix/.test(c))                        return 'electric';
  return 'balanced';
}

/** Deterministic baseline atmosphere for a stadium given capacity + signature. */
export function baseAtmosphereFor(capacity: number, sig: AtmosphereSignature): AtmosphereProfile {
  const capScore = Math.min(1, capacity / 90000);  // 0..1
  let noise     = 30 + capScore * 50;              // 30..80 baseline
  let intensity = 30 + capScore * 50;
  let boost     = 0.04 + capScore * 0.10;          // 4..14% baseline HFA

  switch (sig) {
    case 'chaotic':    noise += 12; intensity += 18; boost += 0.06; break;
    case 'loud':       noise += 14; intensity += 8;  boost += 0.05; break;
    case 'aggressive': noise += 8;  intensity += 14; boost += 0.04; break;
    case 'spotlight':  noise += 4;  intensity += 16; boost += 0.03; break;
    case 'tradition':  noise += 6;  intensity += 6;  boost += 0.04; break;
    case 'electric':   noise += 9;  intensity += 11; boost += 0.04; break;
    case 'modest':     noise -= 8;  intensity -= 6;  boost -= 0.02; break;
    case 'balanced':   default: break;
  }
  return {
    noiseLevel: clamp(noise, 0, 100),
    intensity:  clamp(intensity, 0, 100),
    homeBoost:  clamp(boost, 0, 0.30),
    signature:  sig,
  };
}

/** Convenience: derive a screen-shake amplitude from the atmosphere on a big-play event. */
export function shakeAmpFor(atmo: AtmosphereProfile, baseAmp: number): number {
  return baseAmp * (1 + atmo.intensity / 100); // up to 2× on max intensity
}

/** UI flash intensity (0..1) for HUD pulses on TDs / sacks / turnovers. */
export function flashIntensityFor(atmo: AtmosphereProfile): number {
  return 0.4 + atmo.intensity / 200; // 0.4..0.9
}

/** Effective HFA multiplier: applied to home-team passing accuracy / opp false-start chance. */
export function effectiveHFA(atmo: AtmosphereProfile, attendance01: number): number {
  // crowd density gates the boost — empty stadium gives no advantage
  return 1 + atmo.homeBoost * Math.min(1, attendance01 + 0.15);
}

function clamp(v: number, lo: number, hi: number): number { return Math.max(lo, Math.min(hi, v)); }
