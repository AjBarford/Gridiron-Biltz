// ─────────────────────────────────────────────────────────────────────────────
//  CROWD ATTENDANCE + RENDERING — attendance computation + speckle-band render.
//  Renderer draws onto whatever ctx the caller passes (no internal canvas).
// ─────────────────────────────────────────────────────────────────────────────

import type { Stadium, WeatherCond, AtmosphereProfile, RoofState } from './stadium';

/** Compute attendance fraction (0..1) from contextual factors. */
export function computeAttendance(opts: {
  stadium: Stadium,
  homeWinRate01?: number,    // 0..1 home team's win pct
  rivalry?: number,          // 0..1
  weather?: WeatherCond,
  bigGame?: boolean,
  popularity01?: number,     // franchise marketing/popularity (0..1)
  primetime?: boolean,
}): number {
  let a = 0.55;                                       // baseline 55% of capacity
  a += (opts.homeWinRate01 ?? 0.5) * 0.30;            // up to +30% if winning
  a += (opts.rivalry ?? 0) * 0.15;                    // rivalry pop
  a += opts.bigGame ? 0.08 : 0;
  a += (opts.popularity01 ?? 0.5) * 0.10;             // popularity boost
  a += opts.primetime ? 0.04 : 0;
  // Weather penalty for OPEN-roof stadiums
  if (opts.stadium.roofType !== 'closed') {
    if (opts.weather === 'Rain') a -= 0.10;
    if (opts.weather === 'Snow') a -= 0.18;
    if (opts.weather === 'Thin Air') a -= 0.05;
  }
  // Closed/dome venues hold attendance better in bad weather
  if (opts.stadium.roofType === 'closed' && (opts.weather === 'Rain' || opts.weather === 'Snow')) {
    a += 0.03;
  }
  return Math.max(0.10, Math.min(1.0, a));
}

/**
 * Render a procedural crowd band at the top + bottom of the screen — a stylized
 * speckle pattern whose density tracks `attendance01`. Wave animation tracks `t`.
 *
 * Deliberately stays in 2D pixel-art style: tiny 3×3 colored dots, no portraits.
 */
export function renderCrowdBands(
  ctx: CanvasRenderingContext2D,
  bounds: { x: number, y: number, w: number, h: number },
  attendance01: number,
  atmo: AtmosphereProfile,
  homeColor: string,
  awayColor: string,
  roof: RoofState,
  t: number,
  seed: number,
): void {
  const { x, y, w, h } = bounds;

  // Top + bottom band heights (3% of canvas each)
  const bandH = Math.max(14, Math.floor(h * 0.06));

  // Shadow seat back-fill (sets the dark "bowl" tone)
  ctx.fillStyle = roof === 'closed' ? '#1a1a22' : '#23252e';
  ctx.fillRect(x, y, w, bandH);
  ctx.fillRect(x, y + h - bandH, w, bandH);

  // Closed roof darkens slightly more
  if (roof === 'closed') {
    ctx.fillStyle = 'rgba(0,0,0,0.20)';
    ctx.fillRect(x, y, w, bandH);
    ctx.fillRect(x, y + h - bandH, w, bandH);
  }

  // Speckle population — density scales with attendance
  const cellSize = 4;                                   // px per spectator cell
  const cols = Math.floor(w / cellSize);
  const rowsBand = Math.floor(bandH / cellSize);
  // Wave amplitude grows with intensity
  const waveAmp = 1 + atmo.intensity / 50;              // 1..3 px

  for (let band = 0; band < 2; band++) {
    const by = band === 0 ? y : y + h - bandH;
    for (let r = 0; r < rowsBand; r++) {
      for (let c = 0; c < cols; c++) {
        // Deterministic pseudo-random seat occupancy (stable per game)
        const h1 = hash3(c * 73856093 ^ r * 19349663 ^ seed * 83492791);
        if (h1 > attendance01) continue;
        // Color: 70% home, 25% away, 5% neutral
        const h2 = hash3(c * 0x9e3779b1 ^ r * 0x7f4a7c15 ^ seed);
        const color = h2 < 0.70 ? homeColor : h2 < 0.95 ? awayColor : '#dddddd';
        // Subtle wave: sin(c + t) on Y for sections of seats
        const wave = Math.sin((c * 0.18) + t * 1.4 + band * 1.0) * waveAmp * (atmo.noiseLevel / 100);
        const px = x + c * cellSize;
        const py = by + r * cellSize + (band === 1 ? -wave : wave);
        ctx.fillStyle = color;
        ctx.fillRect(px, py, cellSize - 1, cellSize - 1);
      }
    }
  }
}

/** Cheap deterministic hash → 0..1 */
function hash3(n: number): number {
  n = (n ^ 61) ^ (n >>> 16);
  n = (n + (n << 3)) | 0;
  n = n ^ (n >>> 4);
  n = Math.imul(n, 0x27d4eb2d);
  n = n ^ (n >>> 15);
  return ((n >>> 0) % 100000) / 100000;
}
