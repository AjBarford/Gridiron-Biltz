// ─────────────────────────────────────────────────────────────────────────────
//  FIELD WEAR ENGINE — sparse 2D grid of grass degradation values.
//  Logic-only. The renderer (GameEngine.ts) walks the grid and tints cells
//  brown/yellow over the field as wear approaches 1.
// ─────────────────────────────────────────────────────────────────────────────

import type { FieldWearGrid, FieldSurface, WeatherCond } from './stadium';

/** Default field grid: 60 cols × 30 rows over the full play field. */
export const WEAR_COLS = 60;
export const WEAR_ROWS = 30;

export function createWearGrid(surface: FieldSurface = 'grass'): FieldWearGrid {
  return {
    cols: WEAR_COLS,
    rows: WEAR_ROWS,
    cells: new Float32Array(WEAR_COLS * WEAR_ROWS),
    surface,
  };
}

/**
 * Register wear at a normalized field position (fx,fy in 0..1).
 * Plays drop different impact patterns:
 *  - run plays carve a hot circle along the carrier path
 *  - pass plays smear over the line of scrimmage and downfield landing zone
 *  - kicks barely affect midfield
 *
 * Weather amplifies wear (rain mud, snow churn).
 */
export function registerPlayWear(
  grid: FieldWearGrid,
  fx: number, fy: number,
  kind: 'run' | 'pass' | 'kick' | 'sack' | 'tackle',
  weather: WeatherCond = 'Clear',
): void {
  const cx = Math.round(fx * (grid.cols - 1));
  const cy = Math.round(fy * (grid.rows - 1));
  const surfaceMod = grid.surface === 'turf' ? 0.45 : 1.0; // turf wears slower
  const wxMod =
    weather === 'Rain' ? 1.5 :
    weather === 'Snow' ? 1.3 :
    1.0;

  let radius = 2;
  let amp = 0.05;
  switch (kind) {
    case 'run':    radius = 3; amp = 0.075; break;
    case 'pass':   radius = 2; amp = 0.04;  break;
    case 'kick':   radius = 1; amp = 0.015; break;
    case 'sack':   radius = 4; amp = 0.10;  break; // big pile
    case 'tackle': radius = 3; amp = 0.06;  break;
  }
  amp *= surfaceMod * wxMod;
  splatGaussian(grid, cx, cy, radius, amp);
}

/** Add a gaussian "splat" of wear centered at (cx,cy). */
function splatGaussian(grid: FieldWearGrid, cx: number, cy: number, radius: number, amp: number): void {
  const r2 = radius * radius;
  const x0 = Math.max(0, cx - radius), x1 = Math.min(grid.cols - 1, cx + radius);
  const y0 = Math.max(0, cy - radius), y1 = Math.min(grid.rows - 1, cy + radius);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx, dy = y - cy;
      const d2 = dx*dx + dy*dy;
      if (d2 > r2) continue;
      const w = Math.exp(-d2 / (r2 * 0.5));
      const i = y * grid.cols + x;
      grid.cells[i] = Math.min(1, (grid.cells[i] ?? 0) + amp * w);
    }
  }
}

/** Pre-bake natural high-traffic zones (hash marks, between-the-tackles, end-zone gates). */
export function applyNaturalWearPattern(grid: FieldWearGrid, intensity = 0.10): void {
  const { cols, rows } = grid;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const ny = y / (rows - 1);   // 0..1 top-to-bottom
      const nx = x / (cols - 1);   // 0..1 left-to-right
      // Hash marks: two strips around 0.40 and 0.60
      const hash = Math.exp(-Math.pow((ny - 0.40) / 0.04, 2)) + Math.exp(-Math.pow((ny - 0.60) / 0.04, 2));
      // Center-of-field smear (between tackles) along width
      const cof = Math.exp(-Math.pow((ny - 0.50) / 0.10, 2));
      // Goal-line gate clusters at left/right end zones
      const gz =
        Math.exp(-Math.pow((nx - 0.05) / 0.04, 2)) +
        Math.exp(-Math.pow((nx - 0.95) / 0.04, 2));
      const w = (hash * 0.6 + cof * 0.25 + gz * 0.4) * intensity;
      const i = y * cols + x;
      grid.cells[i] = Math.min(1, (grid.cells[i] ?? 0) + w);
    }
  }
}

export function clearWear(grid: FieldWearGrid): void {
  grid.cells.fill(0);
}

/** Sample wear at a normalized (fx,fy) — caller renders this as tint. */
export function getWearAt(grid: FieldWearGrid, fx: number, fy: number): number {
  const x = Math.max(0, Math.min(grid.cols - 1, Math.round(fx * (grid.cols - 1))));
  const y = Math.max(0, Math.min(grid.rows - 1, Math.round(fy * (grid.rows - 1))));
  return grid.cells[y * grid.cols + x] ?? 0;
}
