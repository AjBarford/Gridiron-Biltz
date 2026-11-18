/**
 * teamLogos.ts — Procedural canvas logo system for all teams.
 * Pure Canvas 2D, zero external assets, 100% copyright-free vector emblems.
 *
 * API:
 *   drawTeamLogo(ctx, cx, cy, size, primary, secondary, textColor, abbr, alpha?, logoShapeOverride?, label?)
 *   drawHelmetLogo(ctx, cx, cy, size, primary, abbr?, logoShapeOverride?)
 */

// 1. Expanded LogoShape Type Definition
export type LogoShape =
  | 'shield'    | 'wave'      | 'arch'        | 'wings'
  | 'starburst' | 'bolt'      | 'pentagon'    | 'crown'
  | 'cross'     | 'arrowhead' | 'anchor'      | 'mountain'
  | 'hexagon'   | 'diamond'   | 'pennant'     | 'oval'
  | 'emeralds'  | 'vipers'    | 'wildcats'    | 'empire'
  | 'strikers'  | 'avators'   | 'firebirds'   | 'monarchs'
  | 'guardians' | 'raptors'   | 'longhorns'   | 'roughnecks'
  // Custom logo shapes
  | 'trident'   | 'comet'     | 'skull'       | 'spartan'
  | 'hammer'    | 'sharks'    | 'cyclone'     | 'phoenix'
  | 'bridge'    | 'goldminer'; // Gold Rush / Pickaxe emblem

// 2. Updated SHAPE_LIST Array
export const SHAPE_LIST: LogoShape[] = [
  'shield',    'wave',      'arch',        'wings',
  'starburst', 'bolt',      'pentagon',    'crown',
  'cross',     'arrowhead', 'anchor',      'mountain',
  'hexagon',   'diamond',   'pennant',     'oval',
  'emeralds',  'vipers',    'wildcats',    'empire',
  'strikers',  'avators',   'firebirds',   'monarchs',
  'guardians', 'raptors',   'longhorns',   'roughnecks',
  'trident',   'comet',     'skull',       'spartan',
  'hammer',    'sharks',    'cyclone',     'phoenix',
  'bridge',    'goldminer',
];

// ── Pro team shape assignments (all 32 teams) ──────────────────────────────
export const PRO_LOGO_MAP: Record<string, LogoShape> = {
  // AFC East
  BUF: 'guardians',  // Guardians — fortress crest + swords
  MIA: 'wave',       // Wave — ocean wave
  NEP: 'arch',       // Colonists — colonial arch
  NYA: 'avators',    // Avators — supersonic jet wingspan

  // AFC North
  BAL: 'starburst',  // Razorwings — radial starburst
  CIN: 'bolt',       // Stripes — electric bolt
  CLE: 'pentagon',   // Bulldogs — heavy pentagon
  PIT: 'crown',      // Ironhawks — iron crown

  // AFC South
  HOU: 'roughnecks', // Roughnecks — oil derrick badge
  IND: 'arrowhead',  // Cavalry — arrowhead
  JAX: 'anchor',     // Stingrays — coastal anchor
  TEN: 'mountain',   // Tornadoes — mountain peak

  // AFC West
  DEN: 'hexagon',    // Thunderclaws — altitude hex
  KCM: 'monarchs',   // Monarchs — royal crown & diamond
  LVR: 'pennant',    // Outlaws — frontier pennant
  LAS: 'strikers',   // Strikers — stadium bolt circle

  // NFC East
  DAL: 'longhorns',  // Longhorns — steer horns shield
  NYE: 'empire',     // Empire — skyscraper crest
  PHI: 'raptors',    // Raptors — talon blade emblem
  WAS: 'wings',      // Renegades — eagle wings

  // NFC North
  CHI: 'starburst',  // Wolves — starburst badge
  DET: 'bolt',       // Engines — motor bolt
  GBP: 'pentagon',   // Trappers — pentagon shield
  MIN: 'crown',      // Vanguards — northern crown

  // NFC South
  ATL: 'firebirds',  // Firebirds — phoenix flame crest
  CAP: 'wildcats',   // Wildcats — aggressive panther head
  NOS: 'anchor',     // Creoles — gulf anchor
  TAM: 'mountain',   // Corsairs — pirate cove peak

  // NFC West
  ARC: 'vipers',     // Vipers — desert pit viper head
  LAR: 'diamond',    // Rampage — Hollywood diamond
  SF4: 'goldminer',
  SEA: 'emeralds',   // Emeralds — faceted emerald gem
};

export const PRO_SECONDARY_LOGO_MAP: Record<string, LogoShape> = {
  BUF: 'shield', MIA: 'diamond', NEP: 'pennant', NYA: 'bolt',
  BAL: 'shield', CIN: 'shield', CLE: 'starburst', PIT: 'hexagon',
  HOU: 'shield', IND: 'starburst', JAX: 'wave', TEN: 'bolt',
  DEN: 'mountain', KCM: 'diamond', LVR: 'shield', LAS: 'starburst',
  DAL: 'starburst', NYE: 'arch', PHI: 'wings', WAS: 'arrowhead',
  CHI: 'shield', DET: 'hexagon', GBP: 'mountain', MIN: 'diamond',
  ATL: 'wings', CAP: 'shield', NOS: 'cross', TAM: 'starburst',
  ARC: 'skull', LAR: 'starburst', SF4: 'hammer', SEA: 'wave',
};

// ── Deterministic shape picker for college/HS teams ───────────────────────────
function hashShape(abbr: string): LogoShape {
  let h = 5381;
  for (let i = 0; i < abbr.length; i++) {
    h = (h * 33) ^ abbr.charCodeAt(i);
  }
  return SHAPE_LIST[Math.abs(h) % SHAPE_LIST.length]!;
}

export function resolveShape(abbr: string, logoShapeOverride?: string): LogoShape {
  if (logoShapeOverride && (SHAPE_LIST as readonly string[]).includes(logoShapeOverride)) {
    return logoShapeOverride as LogoShape;
  }
  const cleanAbbr = abbr.toUpperCase().trim();
  return PRO_LOGO_MAP[cleanAbbr] ?? hashShape(cleanAbbr);
}

export function resolveSecondaryShape(abbr: string, logoShapeOverride?: string): LogoShape {
  const cleanAbbr = abbr.toUpperCase().trim();
  const primary = resolveShape(cleanAbbr, logoShapeOverride);
  const preferred = PRO_SECONDARY_LOGO_MAP[cleanAbbr];
  if (preferred && preferred !== primary) return preferred;

  const hashed = hashShape(`${cleanAbbr}:secondary`);
  if (hashed !== primary) return hashed;
  return SHAPE_LIST[(SHAPE_LIST.indexOf(primary) + 1) % SHAPE_LIST.length]!;
}

// ── Color Utilities ───────────────────────────────────────────────────────────

export function hexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  let r = 0, g = 0, b = 0;

  if (clean.length === 3 || clean.length === 4) {
    r = parseInt(clean[0]! + clean[0]!, 16);
    g = parseInt(clean[1]! + clean[1]!, 16);
    b = parseInt(clean[2]! + clean[2]!, 16);
  } else if (clean.length >= 6) {
    r = parseInt(clean.slice(0, 2), 16);
    g = parseInt(clean.slice(2, 4), 16);
    b = parseInt(clean.slice(4, 6), 16);
  }

  return [isNaN(r) ? 30 : r, isNaN(g) ? 30 : g, isNaN(b) ? 30 : b];
}

export function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexRgb(hex);
  const safeAlpha = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${safeAlpha})`;
}

export function shadeColor(hex: string, percent: number): string {
  const [r, g, b] = hexRgb(hex);
  const factor = percent < 0 ? 1 + percent : 1 - percent;
  const offset = percent < 0 ? 0 : 255 * percent;

  const R = Math.round(r * factor + offset);
  const G = Math.round(g * factor + offset);
  const B = Math.round(b * factor + offset);

  return `rgb(${Math.min(255, Math.max(0, R))}, ${Math.min(255, Math.max(0, G))}, ${Math.min(255, Math.max(0, B))})`;
}

export function createLogoGradient(
  ctx: CanvasRenderingContext2D,
  y0: number,
  y1: number,
  primaryHex: string,
  secondaryHex: string
): CanvasGradient {
  const grad = ctx.createLinearGradient(0, y0, 0, y1);
  grad.addColorStop(0, shadeColor(primaryHex, 0.25)); // Top highlight
  grad.addColorStop(0.5, primaryHex);
  grad.addColorStop(1, shadeColor(primaryHex, -0.3)); // Bottom shadow
  return grad;
}

type Ctx = CanvasRenderingContext2D;

// ── Standard & High-Aura Mascot Drawing Functions ────────────────────────────

function sShield(ctx: Ctx, s: number, pri: string, sec: string) {
  const grad = createLogoGradient(ctx, -s, s, pri, sec);
  ctx.beginPath();
  ctx.moveTo(-s, -s * 0.8);
  ctx.lineTo(s, -s * 0.8);
  ctx.lineTo(s, s * 0.15);
  ctx.quadraticCurveTo(s, s * 0.75, 0, s);
  ctx.quadraticCurveTo(-s, s * 0.75, -s, s * 0.15);
  ctx.closePath();
  ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = sec; ctx.lineWidth = Math.max(1.5, s * 0.12); ctx.stroke();

  ctx.fillStyle = sec;
  ctx.beginPath();
  ctx.moveTo(-s * 0.78, -s * 0.22);
  ctx.lineTo(s * 0.78, -s * 0.22);
  ctx.lineTo(s * 0.78, -s * 0.06);
  ctx.lineTo(0, s * 0.16);
  ctx.lineTo(-s * 0.78, -s * 0.06);
  ctx.closePath();
  ctx.fill();
}

function sWave(ctx: Ctx, s: number, pri: string, sec: string) {
  const grad = createLogoGradient(ctx, -s, s, pri, sec);
  ctx.beginPath();
  ctx.arc(0, 0, s, 0, Math.PI * 2);
  ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = sec; ctx.lineWidth = Math.max(1.5, s * 0.1); ctx.stroke();

  ctx.save();
  ctx.clip();
  for (let i = 0; i < 3; i++) {
    const oy = -s * 0.4 + i * s * 0.4;
    ctx.beginPath();
    ctx.moveTo(-s, oy);
    ctx.bezierCurveTo(-s * 0.5, oy - s * 0.3, s * 0.5, oy + s * 0.3, s, oy);
    ctx.lineTo(s, oy + s * 0.18);
    ctx.bezierCurveTo(s * 0.5, oy + s * 0.3 + s * 0.18, -s * 0.5, oy - s * 0.3 + s * 0.18, -s, oy + s * 0.18);
    ctx.closePath();
    ctx.fillStyle = rgba(sec, 0.65 - i * 0.15);
    ctx.fill();
  }
  ctx.restore();
}

function sArch(ctx: Ctx, s: number, pri: string, sec: string) {
  const grad = createLogoGradient(ctx, -s, s, pri, sec);
  ctx.fillStyle = grad;
  ctx.fillRect(-s, -s * 0.8, s * 2, s * 1.8);
  ctx.strokeStyle = sec; ctx.lineWidth = Math.max(1.5, s * 0.1); ctx.strokeRect(-s, -s * 0.8, s * 2, s * 1.8);

  ctx.fillStyle = sec;
  ctx.fillRect(-s * 0.8, -s * 0.1, s * 0.3, s);
  ctx.fillRect(s * 0.5, -s * 0.1, s * 0.3, s);

  ctx.beginPath();
  ctx.arc(0, -s * 0.1, s * 0.65, Math.PI, 0);
  ctx.lineWidth = Math.max(1.5, s * 0.15);
  ctx.strokeStyle = sec; ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-s * 0.12, -s * 0.72);
  ctx.lineTo(s * 0.12, -s * 0.72);
  ctx.lineTo(s * 0.08, -s * 0.54);
  ctx.lineTo(-s * 0.08, -s * 0.54);
  ctx.closePath();
  ctx.fill();
}

function sWings(ctx: Ctx, s: number, pri: string, sec: string) {
  const grad = createLogoGradient(ctx, -s, s, pri, sec);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-s * 0.22, 0);
  ctx.quadraticCurveTo(-s * 0.8, -s * 0.9, -s, -s * 0.5);
  ctx.quadraticCurveTo(-s * 0.65, s * 0.35, -s * 0.22, s * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = sec; ctx.lineWidth = Math.max(1, s * 0.08); ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(s * 0.22, 0);
  ctx.quadraticCurveTo(s * 0.8, -s * 0.9, s, -s * 0.5);
  ctx.quadraticCurveTo(s * 0.65, s * 0.35, s * 0.22, s * 0.2);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.28, s * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = sec; ctx.lineWidth = Math.max(1.5, s * 0.1); ctx.stroke();
}

function sStarburst(ctx: Ctx, s: number, pri: string, sec: string) {
  const pts = 6;
  const inner = s * 0.45, outer = s;
  const grad = createLogoGradient(ctx, -s, s, pri, sec);

  ctx.beginPath();
  for (let i = 0; i < pts * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i * Math.PI) / pts - Math.PI / 2;
    i === 0 ? ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r)
            : ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = sec; ctx.lineWidth = Math.max(1.5, s * 0.1); ctx.stroke();

  ctx.beginPath(); ctx.arc(0, 0, s * 0.32, 0, Math.PI * 2);
  ctx.fillStyle = sec; ctx.fill();
}

function sBolt(ctx: Ctx, s: number, pri: string, sec: string) {
  ctx.beginPath(); ctx.arc(0, 0, s * 1.05, 0, Math.PI * 2);
  ctx.strokeStyle = pri; ctx.lineWidth = Math.max(1.5, s * 0.12); ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(s * 0.2, -s);
  ctx.lineTo(-s * 0.28, -s * 0.06);
  ctx.lineTo(s * 0.1, -s * 0.06);
  ctx.lineTo(-s * 0.2, s);
  ctx.lineTo(s * 0.28, s * 0.06);
  ctx.lineTo(-s * 0.1, s * 0.06);
  ctx.closePath();
  ctx.fillStyle = sec; ctx.fill();
  ctx.strokeStyle = shadeColor(sec, -0.3); ctx.lineWidth = Math.max(1, s * 0.08); ctx.stroke();
}

function sPentagon(ctx: Ctx, s: number, pri: string, sec: string) {
  const pts = 5;
  const grad = createLogoGradient(ctx, -s, s, pri, sec);

  ctx.beginPath();
  for (let i = 0; i < pts; i++) {
    const a = (i * 2 * Math.PI) / pts - Math.PI / 2;
    i === 0 ? ctx.moveTo(Math.cos(a) * s, Math.sin(a) * s)
            : ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s);
  }
  ctx.closePath();
  ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = sec; ctx.lineWidth = Math.max(1.5, s * 0.12); ctx.stroke();
}

/** Crown — Detailed 2D Pixel / Chunky Retro-Arcade Crown */
function sCrown(ctx: Ctx, s: number, pri: string, sec: string) {
  ctx.save();

  // Grid step size for sharp, pixelated geometry
  const px = Math.max(1, Math.floor(s / 8));
  const snap = (v: number) => Math.round(v / px) * px;

  // 1. Dark Pixelated Outer Shadow/Border
  ctx.fillStyle = sec;
  ctx.fillRect(snap(-s * 0.9), snap(s * 0.2), snap(s * 1.8), snap(s * 0.6));
  
  // Base Band
  const grad = createLogoGradient(ctx, -s, s, pri, sec);
  ctx.fillStyle = grad;
  ctx.fillRect(snap(-s * 0.8), snap(s * 0.25), snap(s * 1.6), snap(s * 0.5));

  // 2. Pixelated Crown Spikes (Center peak high, flanks staggered)
  const spikes = [
    { x: snap(-s * 0.7), h: snap(-s * 0.55), w: snap(s * 0.25) },
    { x: snap(-s * 0.35), h: snap(-s * 0.75), w: snap(s * 0.25) },
    { x: snap(-s * 0.12), h: snap(-s * 0.95), w: snap(s * 0.24) }, // Center Peak
    { x: snap(s * 0.1),  h: snap(-s * 0.75), w: snap(s * 0.25) },
    { x: snap(s * 0.45), h: snap(-s * 0.55), w: snap(s * 0.25) }
  ];

  spikes.forEach(sp => {
    // Spike Outer Border
    ctx.fillStyle = sec;
    ctx.fillRect(sp.x - px, sp.h - px, sp.w + px * 2, snap(s * 0.8) + px * 2);

    // Spike Inner Fill
    ctx.fillStyle = grad;
    ctx.fillRect(sp.x, sp.h, sp.w, snap(s * 0.8));

    // Spike Peak Gem/Highlight Block
    ctx.fillStyle = sec;
    ctx.fillRect(sp.x + snap(sp.w * 0.25), sp.h - px * 2, snap(sp.w * 0.5), px * 2);
  });

  // 3. Pixel Jewels on Crown Base Band
  const jewelColor = sec;
  const jewelHighlight = 'rgba(255, 255, 255, 0.85)';

  const jewelPositions = [snap(-s * 0.5), snap(0), snap(s * 0.5)];
  jewelPositions.forEach(jx => {
    ctx.fillStyle = jewelColor;
    ctx.fillRect(jx - px * 1.5, snap(s * 0.4), px * 3, px * 3);

    ctx.fillStyle = jewelHighlight;
    ctx.fillRect(jx - px * 0.5, snap(s * 0.4) + px, px, px);
  });

  // 4. Retro Pixel Edge Highlight (Top Rim)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.fillRect(snap(-s * 0.8), snap(s * 0.25), snap(s * 1.6), px);

  ctx.restore();
}

function sCross(ctx: Ctx, s: number, pri: string, sec: string) {
  const t2 = s * 0.3;
  const grad = createLogoGradient(ctx, -s, s, pri, sec);
  ctx.fillStyle = grad;
  ctx.fillRect(-t2, -s, t2 * 2, s * 2);
  ctx.fillRect(-s, -t2, s * 2, t2 * 2);
  ctx.strokeStyle = sec; ctx.lineWidth = Math.max(1.5, s * 0.1);
  ctx.strokeRect(-t2, -s, t2 * 2, s * 2);
  ctx.strokeRect(-s, -t2, s * 2, t2 * 2);
}

function sArrowhead(ctx: Ctx, s: number, pri: string, sec: string) {
  const grad = createLogoGradient(ctx, -s, s, pri, sec);
  ctx.beginPath();
  ctx.moveTo(s, 0);
  ctx.lineTo(-s * 0.3, -s);
  ctx.lineTo(-s * 0.1, 0);
  ctx.lineTo(-s * 0.3, s);
  ctx.closePath();
  ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = sec; ctx.lineWidth = Math.max(1.5, s * 0.1); ctx.stroke();
}

function sAnchor(ctx: Ctx, s: number, pri: string, sec: string) {
  ctx.strokeStyle = pri; ctx.lineWidth = Math.max(2, s * 0.2); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, -s * 0.7, s * 0.2, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -s * 0.5); ctx.lineTo(0, s * 0.6); ctx.stroke();
  ctx.lineWidth = Math.max(1.5, s * 0.14);
  ctx.beginPath(); ctx.moveTo(-s * 0.45, -s * 0.15); ctx.lineTo(s * 0.45, -s * 0.15); ctx.stroke();
  ctx.beginPath(); ctx.arc(-s * 0.4, s * 0.4, s * 0.28, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
  ctx.beginPath(); ctx.arc(s * 0.4, s * 0.4, s * 0.28, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
  ctx.lineCap = 'butt';
}

/** Mountain — Detailed 2D Pixel / Chunky Retro Alpine Peak */
function sMountain(ctx: Ctx, s: number, pri: string, sec: string) {
  ctx.save();

  // Grid step size for clean pixel snapping
  const px = Math.max(1, Math.floor(s / 8));
  const snap = (v: number) => Math.round(v / px) * px;

  // 1. Pixelated Outer Crest Disc / Circular Badge Background
  ctx.beginPath();
  const radius = snap(s * 0.95);
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = createLogoGradient(ctx, -s, s, pri, sec);
  ctx.fill();
  ctx.strokeStyle = sec;
  ctx.lineWidth = Math.max(2, px * 1.5);
  ctx.stroke();

  // 2. Pixelated Mountain Silhouette Base
  ctx.fillStyle = sec;

  // Main Center Peak
  const mainPeak = [
    { x: snap(-s * 0.1), y: snap(-s * 0.8), w: snap(s * 0.2), h: snap(s * 1.4) },
    { x: snap(-s * 0.25), y: snap(-s * 0.5), w: snap(s * 0.5), h: snap(s * 1.1) },
    { x: snap(-s * 0.45), y: snap(-s * 0.1), w: snap(s * 0.9), h: snap(s * 0.7) },
  ];

  mainPeak.forEach(block => {
    ctx.fillRect(block.x, block.y, block.w, block.h);
  });

  // Secondary Left Peak
  ctx.fillRect(snap(-s * 0.75), snap(-s * 0.35), snap(s * 0.35), snap(s * 0.95));
  ctx.fillRect(snap(-s * 0.65), snap(-s * 0.55), snap(s * 0.15), snap(s * 0.3));

  // Secondary Right Peak
  ctx.fillRect(snap(s * 0.35), snap(-s * 0.45), snap(s * 0.4), snap(s * 1.05));
  ctx.fillRect(snap(s * 0.45), snap(-s * 0.65), snap(s * 0.18), snap(s * 0.3));

  // 3. Pixelated Snowcap Highlights
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';

  // Main Peak Snow Cap
  ctx.fillRect(snap(-s * 0.08), snap(-s * 0.8), snap(s * 0.16), px * 2);
  ctx.fillRect(snap(-s * 0.15), snap(-s * 0.7), snap(s * 0.3), px * 2);
  ctx.fillRect(snap(-s * 0.22), snap(-s * 0.6), snap(s * 0.12), px * 2); // jagged drop left

  // Left Peak Snow Cap
  ctx.fillRect(snap(-s * 0.65), snap(-s * 0.55), snap(s * 0.15), px * 2);

  // Right Peak Snow Cap
  ctx.fillRect(snap(s * 0.45), snap(-s * 0.65), snap(s * 0.18), px * 2);

  // 4. Base Line Pixel Border Anchor
  ctx.fillStyle = sec;
  ctx.fillRect(snap(-s * 0.85), snap(s * 0.55), snap(s * 1.7), px * 2);

  ctx.restore();
}

function sHexagon(ctx: Ctx, s: number, pri: string, sec: string) {
  const pts = 6;
  const grad = createLogoGradient(ctx, -s, s, pri, sec);
  ctx.beginPath();
  for (let i = 0; i < pts; i++) {
    const a = (i * 2 * Math.PI) / pts;
    i === 0 ? ctx.moveTo(Math.cos(a) * s, Math.sin(a) * s)
            : ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s);
  }
  ctx.closePath();
  ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = sec; ctx.lineWidth = Math.max(1.5, s * 0.12); ctx.stroke();
}

function sDiamond(ctx: Ctx, s: number, pri: string, sec: string) {
  const grad = createLogoGradient(ctx, -s, s, pri, sec);
  ctx.save();
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = grad;
  ctx.fillRect(-s * 0.72, -s * 0.72, s * 1.44, s * 1.44);
  ctx.strokeStyle = sec; ctx.lineWidth = Math.max(1.5, s * 0.12);
  ctx.strokeRect(-s * 0.72, -s * 0.72, s * 1.44, s * 1.44);
  ctx.restore();
}

function sPennant(ctx: Ctx, s: number, pri: string, sec: string) {
  const grad = createLogoGradient(ctx, -s, s, pri, sec);
  ctx.beginPath();
  ctx.moveTo(-s * 0.8, -s * 0.75);
  ctx.lineTo(s, 0);
  ctx.lineTo(-s * 0.8, s * 0.75);
  ctx.closePath();
  ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = sec; ctx.lineWidth = Math.max(1.5, s * 0.1); ctx.stroke();
}

function sOval(ctx: Ctx, s: number, pri: string, sec: string) {
  const grad = createLogoGradient(ctx, -s, s, pri, sec);
  ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.72, 0, 0, Math.PI * 2);
  ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = sec; ctx.lineWidth = Math.max(1.5, s * 0.12); ctx.stroke();
}

// ── NEW CUSTOM MASCOT LOGO FUNCTIONS ──────────────────────────────────────────

/** Emeralds (Seattle) — Faceted brilliant gem cut with radiant inner shine */
function sEmeralds(ctx: Ctx, s: number, pri: string, sec: string) {
  ctx.save();
  ctx.shadowColor = pri;
  ctx.shadowBlur = s * 0.4;

  // Faceted Emerald Polygon
  ctx.beginPath();
  ctx.moveTo(-s * 0.5, -s * 0.9);
  ctx.lineTo(s * 0.5, -s * 0.9);
  ctx.lineTo(s * 0.95, -s * 0.4);
  ctx.lineTo(0, s * 0.95);
  ctx.lineTo(-s * 0.95, -s * 0.4);
  ctx.closePath();

  const grad = ctx.createLinearGradient(-s, -s, s, s);
  grad.addColorStop(0, shadeColor(pri, 0.4));
  grad.addColorStop(0.5, pri);
  grad.addColorStop(1, shadeColor(pri, -0.4));
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = sec;
  ctx.lineWidth = Math.max(2, s * 0.12);
  ctx.stroke();

  // Internal Facet Cuts
  ctx.strokeStyle = rgba(sec, 0.6);
  ctx.lineWidth = Math.max(1, s * 0.05);
  ctx.beginPath();
  ctx.moveTo(-s * 0.5, -s * 0.9); ctx.lineTo(-s * 0.3, -s * 0.3); ctx.lineTo(s * 0.3, -s * 0.3); ctx.lineTo(s * 0.5, -s * 0.9);
  ctx.moveTo(-s * 0.3, -s * 0.3); ctx.lineTo(-s * 0.95, -s * 0.4);
  ctx.moveTo(s * 0.3, -s * 0.3); ctx.lineTo(s * 0.95, -s * 0.4);
  ctx.moveTo(-s * 0.3, -s * 0.3); ctx.lineTo(0, s * 0.95);
  ctx.moveTo(s * 0.3, -s * 0.3); ctx.lineTo(0, s * 0.95);
  ctx.stroke();
  ctx.restore();
}

/** Vipers (ARC) — Strike-ready pit viper head & fangs */
function sVipers(ctx: Ctx, s: number, pri: string, sec: string) {
  ctx.save();
  // Triangular Viper Hood
  ctx.beginPath();
  ctx.moveTo(0, s * 0.95);
  ctx.quadraticCurveTo(-s * 1.1, -s * 0.1, -s * 0.6, -s * 0.85);
  ctx.lineTo(0, -s * 0.5);
  ctx.lineTo(s * 0.6, -s * 0.85);
  ctx.quadraticCurveTo(s * 1.1, -s * 0.1, 0, s * 0.95);
  ctx.closePath();

  const grad = createLogoGradient(ctx, -s, s, pri, sec);
  ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = sec; ctx.lineWidth = Math.max(1.5, s * 0.1); ctx.stroke();

  // Viper Eyes
  ctx.fillStyle = sec;
  ctx.beginPath();
  ctx.ellipse(-s * 0.28, -s * 0.25, s * 0.12, s * 0.05, -Math.PI / 6, 0, Math.PI * 2);
  ctx.ellipse(s * 0.28, -s * 0.25, s * 0.12, s * 0.05, Math.PI / 6, 0, Math.PI * 2);
  ctx.fill();

  // Fangs
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(-s * 0.15, -s * 0.05); ctx.lineTo(-s * 0.08, s * 0.35); ctx.lineTo(-s * 0.02, -s * 0.05);
  ctx.moveTo(s * 0.15, -s * 0.05); ctx.lineTo(s * 0.08, s * 0.35); ctx.lineTo(s * 0.02, -s * 0.05);
  ctx.fill();
  ctx.restore();
}

/** Wildcats (CAP) — Aggressive panther profile badge */
function sWildcats(ctx: Ctx, s: number, pri: string, sec: string) {
  ctx.save();
  // Shield Base
  ctx.beginPath();
  ctx.moveTo(-s * 0.85, -s * 0.85);
  ctx.lineTo(s * 0.85, -s * 0.85);
  ctx.lineTo(s * 0.85, s * 0.1);
  ctx.quadraticCurveTo(s * 0.85, s * 0.8, 0, s * 0.95);
  ctx.quadraticCurveTo(-s * 0.85, s * 0.8, -s * 0.85, s * 0.1);
  ctx.closePath();

  ctx.fillStyle = createLogoGradient(ctx, -s, s, pri, sec); ctx.fill();
  ctx.strokeStyle = sec; ctx.lineWidth = Math.max(1.5, s * 0.1); ctx.stroke();

  // Cat Ear Tufts & Crown Profile
  ctx.fillStyle = sec;
  ctx.beginPath();
  ctx.moveTo(-s * 0.65, -s * 0.85); ctx.lineTo(-s * 0.4, -s * 0.4); ctx.lineTo(-s * 0.15, -s * 0.65);
  ctx.lineTo(0, -s * 0.5);
  ctx.lineTo(s * 0.15, -s * 0.65); ctx.lineTo(s * 0.4, -s * 0.4); ctx.lineTo(s * 0.65, -s * 0.85);
  ctx.lineTo(s * 0.45, -s * 0.15); ctx.lineTo(0, s * 0.4); ctx.lineTo(-s * 0.45, -s * 0.15);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

/** Empire (NYE) — Skyscraper crest with radiating aura beams */
function sEmpire(ctx: Ctx, s: number, pri: string, sec: string) {
  ctx.save();
  // Outer Octagon Badge
  ctx.beginPath();
  const r = s * 0.95;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 8;
    i === 0 ? ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = createLogoGradient(ctx, -s, s, pri, sec); ctx.fill();
  ctx.strokeStyle = sec; ctx.lineWidth = Math.max(1.5, s * 0.11); ctx.stroke();

  // Spire / Tower Centerpiece
  ctx.fillStyle = sec;
  ctx.fillRect(-s * 0.18, -s * 0.3, s * 0.36, s * 0.95);
  ctx.fillRect(-s * 0.1, -s * 0.65, s * 0.2, s * 0.35);
  ctx.fillRect(-s * 0.03, -s * 0.9, s * 0.06, s * 0.25); // Top Spire
  ctx.restore();
}
/** Goldminer (SF4) — Crossed pickaxes over a gold pan crest */
function sGoldminer(ctx: Ctx, s: number, pri: string, sec: string) {
  ctx.save();

  // Shield / Gold Pan Crest Base
  ctx.beginPath();
  ctx.moveTo(-s * 0.8, -s * 0.85);
  ctx.lineTo(s * 0.8, -s * 0.85);
  ctx.lineTo(s * 0.85, s * 0.1);
  ctx.quadraticCurveTo(s * 0.85, s * 0.85, 0, s * 0.95);
  ctx.quadraticCurveTo(-s * 0.85, s * 0.85, -s * 0.85, s * 0.1);
  ctx.closePath();
  ctx.fillStyle = createLogoGradient(ctx, -s, s, pri, sec);
  ctx.fill();
  ctx.strokeStyle = sec;
  ctx.lineWidth = Math.max(1.5, s * 0.11);
  ctx.stroke();

  // Inner Golden Rim
  ctx.beginPath();
  ctx.arc(0, -s * 0.05, s * 0.55, 0, Math.PI * 2);
  ctx.strokeStyle = sec;
  ctx.lineWidth = Math.max(1, s * 0.06);
  ctx.stroke();

  // Crossed Pickaxes (Iconic Gold Rush Emblem)
  ctx.fillStyle = sec;
  ctx.strokeStyle = sec;
  ctx.lineWidth = Math.max(1.5, s * 0.08);

  // Pickaxe 1 (Top-Left to Bottom-Right)
  ctx.beginPath();
  ctx.moveTo(-s * 0.55, -s * 0.55);
  ctx.lineTo(s * 0.55, s * 0.55);
  ctx.stroke();

  // Pickaxe 2 (Top-Right to Bottom-Left)
  ctx.beginPath();
  ctx.moveTo(s * 0.55, -s * 0.55);
  ctx.lineTo(-s * 0.55, s * 0.55);
  ctx.stroke();

  // Pickaxe Head 1 (Curved Blade)
  ctx.beginPath();
  ctx.moveTo(-s * 0.75, -s * 0.45);
  ctx.quadraticCurveTo(-s * 0.55, -s * 0.75, -s * 0.35, -s * 0.55);
  ctx.lineTo(-s * 0.45, -s * 0.45);
  ctx.closePath();
  ctx.fill();

  // Pickaxe Head 2 (Curved Blade)
  ctx.beginPath();
  ctx.moveTo(s * 0.75, -s * 0.45);
  ctx.quadraticCurveTo(s * 0.55, -s * 0.75, s * 0.35, -s * 0.55);
  ctx.lineTo(s * 0.45, -s * 0.45);
  ctx.closePath();
  ctx.fill();

  // Central Gold Nugget Core
  ctx.beginPath();
  ctx.arc(0, -s * 0.05, s * 0.18, 0, Math.PI * 2);
  ctx.fillStyle = sec;
  ctx.fill();

  ctx.restore();
}

/** Trident — three-pronged spear over a compact shield. */
function sTrident(ctx: Ctx, s: number, pri: string, sec: string) {
  ctx.save();
  sShield(ctx, s * 0.86, pri, sec);
  ctx.fillStyle = sec;
  ctx.fillRect(-s * 0.09, -s * 0.18, s * 0.18, s * 0.84);
  ctx.beginPath();
  ctx.moveTo(-s * 0.66, -s * 0.47);
  ctx.lineTo(-s * 0.47, -s * 0.78);
  ctx.lineTo(-s * 0.28, -s * 0.24);
  ctx.lineTo(-s * 0.1, -s * 0.69);
  ctx.lineTo(0, -s * 0.91);
  ctx.lineTo(s * 0.1, -s * 0.69);
  ctx.lineTo(s * 0.28, -s * 0.24);
  ctx.lineTo(s * 0.47, -s * 0.78);
  ctx.lineTo(s * 0.66, -s * 0.47);
  ctx.lineTo(s * 0.39, -s * 0.07);
  ctx.lineTo(-s * 0.39, -s * 0.07);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Comet — faceted star with a tapered motion trail. */
function sComet(ctx: Ctx, s: number, pri: string, sec: string) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-s * 0.88, s * 0.7);
  ctx.lineTo(-s * 0.48, s * 0.04);
  ctx.lineTo(-s * 0.79, -s * 0.23);
  ctx.lineTo(-s * 0.12, -s * 0.14);
  ctx.lineTo(s * 0.16, -s * 0.72);
  ctx.lineTo(s * 0.38, -s * 0.29);
  ctx.lineTo(s * 0.83, -s * 0.17);
  ctx.lineTo(s * 0.52, s * 0.18);
  ctx.lineTo(s * 0.58, s * 0.67);
  ctx.lineTo(s * 0.12, s * 0.39);
  ctx.closePath();
  ctx.fillStyle = createLogoGradient(ctx, -s, s, pri, sec);
  ctx.fill();
  ctx.strokeStyle = sec;
  ctx.lineWidth = Math.max(1.5, s * 0.1);
  ctx.stroke();
  ctx.fillStyle = sec;
  ctx.beginPath();
  ctx.moveTo(s * 0.08, -s * 0.78);
  ctx.lineTo(s * 0.34, -s * 0.2);
  ctx.lineTo(s * 0.82, -s * 0.1);
  ctx.lineTo(s * 0.36, s * 0.02);
  ctx.lineTo(s * 0.08, s * 0.55);
  ctx.lineTo(-s * 0.02, s * 0.02);
  ctx.lineTo(-s * 0.48, -s * 0.1);
  ctx.lineTo(-s * 0.02, -s * 0.22);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Skull — bold helmet-ready cranium, jaw, eye sockets, and teeth. */
function sSkull(ctx: Ctx, s: number, pri: string, sec: string) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.16, s * 0.66, s * 0.68, 0, Math.PI, Math.PI * 2);
  ctx.lineTo(s * 0.59, s * 0.38);
  ctx.lineTo(s * 0.38, s * 0.72);
  ctx.lineTo(-s * 0.38, s * 0.72);
  ctx.lineTo(-s * 0.59, s * 0.38);
  ctx.closePath();
  ctx.fillStyle = createLogoGradient(ctx, -s, s, pri, sec);
  ctx.fill();
  ctx.strokeStyle = sec;
  ctx.lineWidth = Math.max(1.5, s * 0.1);
  ctx.stroke();

  ctx.fillStyle = shadeColor(pri, -0.58);
  ctx.beginPath();
  ctx.moveTo(-s * 0.48, -s * 0.12);
  ctx.lineTo(-s * 0.08, -s * 0.2);
  ctx.lineTo(-s * 0.17, s * 0.12);
  ctx.lineTo(-s * 0.51, s * 0.04);
  ctx.closePath();
  ctx.moveTo(s * 0.48, -s * 0.12);
  ctx.lineTo(s * 0.08, -s * 0.2);
  ctx.lineTo(s * 0.17, s * 0.12);
  ctx.lineTo(s * 0.51, s * 0.04);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, s * 0.02);
  ctx.lineTo(-s * 0.12, s * 0.27);
  ctx.lineTo(s * 0.12, s * 0.27);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = sec;
  ctx.fillRect(-s * 0.34, s * 0.48, s * 0.68, s * 0.1);
  ctx.fillStyle = pri;
  for (let tooth = -2; tooth <= 2; tooth++) ctx.fillRect(tooth * s * 0.12 - s * 0.035, s * 0.48, s * 0.07, s * 0.11);
  ctx.restore();
}

/** Spartan — crested helmet and cheek guard inside a sharp shield. */
function sSpartan(ctx: Ctx, s: number, pri: string, sec: string) {
  ctx.save();
  sShield(ctx, s * 0.87, pri, sec);
  ctx.fillStyle = sec;
  ctx.beginPath();
  ctx.moveTo(-s * 0.54, -s * 0.18);
  ctx.quadraticCurveTo(-s * 0.46, -s * 0.72, s * 0.16, -s * 0.58);
  ctx.lineTo(s * 0.57, -s * 0.28);
  ctx.lineTo(s * 0.28, -s * 0.16);
  ctx.lineTo(s * 0.48, s * 0.44);
  ctx.lineTo(-s * 0.18, s * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pri;
  ctx.beginPath();
  ctx.moveTo(-s * 0.5, -s * 0.36);
  ctx.lineTo(-s * 0.78, -s * 0.88);
  ctx.lineTo(-s * 0.12, -s * 0.56);
  ctx.lineTo(s * 0.43, -s * 0.68);
  ctx.lineTo(s * 0.68, -s * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = shadeColor(sec, -0.55);
  ctx.fillRect(-s * 0.18, -s * 0.12, s * 0.52, s * 0.08);
  ctx.restore();
}

/** Hammer — crossed handle and square striking head. */
function sHammer(ctx: Ctx, s: number, pri: string, sec: string) {
  ctx.save();
  sHexagon(ctx, s * 0.9, pri, sec);
  ctx.strokeStyle = sec;
  ctx.lineWidth = Math.max(2, s * 0.13);
  ctx.lineCap = 'square';
  ctx.beginPath();
  ctx.moveTo(-s * 0.45, s * 0.62);
  ctx.lineTo(s * 0.31, -s * 0.43);
  ctx.stroke();
  ctx.fillStyle = sec;
  ctx.beginPath();
  ctx.moveTo(-s * 0.12, -s * 0.58);
  ctx.lineTo(s * 0.36, -s * 0.87);
  ctx.lineTo(s * 0.78, -s * 0.35);
  ctx.lineTo(s * 0.41, -s * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Sharks — streamlined shark silhouette breaking through a wave. */
function sSharks(ctx: Ctx, s: number, pri: string, sec: string) {
  ctx.save();
  sOval(ctx, s * 0.88, pri, sec);
  ctx.fillStyle = sec;
  ctx.beginPath();
  ctx.moveTo(-s * 0.72, s * 0.08);
  ctx.quadraticCurveTo(-s * 0.16, -s * 0.45, s * 0.53, -s * 0.06);
  ctx.lineTo(s * 0.88, -s * 0.4);
  ctx.lineTo(s * 0.76, 0);
  ctx.lineTo(s * 0.9, s * 0.3);
  ctx.lineTo(s * 0.48, s * 0.16);
  ctx.quadraticCurveTo(-s * 0.15, s * 0.59, -s * 0.72, s * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-s * 0.12, -s * 0.25);
  ctx.lineTo(s * 0.06, -s * 0.75);
  ctx.lineTo(s * 0.37, -s * 0.19);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pri;
  ctx.beginPath();
  ctx.arc(s * 0.45, -s * 0.06, Math.max(1, s * 0.055), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Cyclone — fast orbital rings around a centered storm eye. */
function sCyclone(ctx: Ctx, s: number, pri: string, sec: string) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.9, 0, Math.PI * 2);
  ctx.fillStyle = createLogoGradient(ctx, -s, s, pri, sec);
  ctx.fill();
  ctx.strokeStyle = sec;
  ctx.lineWidth = Math.max(1.5, s * 0.1);
  ctx.stroke();
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(2, s * 0.14);
  ctx.strokeStyle = sec;
  ctx.beginPath();
  ctx.arc(-s * 0.03, s * 0.02, s * 0.58, -Math.PI * 0.2, Math.PI * 1.25);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(s * 0.1, -s * 0.06, s * 0.34, Math.PI * 0.68, Math.PI * 2.18);
  ctx.stroke();
  ctx.fillStyle = pri;
  ctx.beginPath();
  ctx.arc(s * 0.15, -s * 0.06, s * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Phoenix — rising flame framed by angular wings. */
function sPhoenix(ctx: Ctx, s: number, pri: string, sec: string) {
  ctx.save();
  ctx.fillStyle = createLogoGradient(ctx, -s, s, pri, sec);
  ctx.strokeStyle = sec;
  ctx.lineWidth = Math.max(1.5, s * 0.1);
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.93);
  ctx.lineTo(s * 0.18, -s * 0.35);
  ctx.lineTo(s * 0.84, -s * 0.72);
  ctx.lineTo(s * 0.53, -s * 0.06);
  ctx.lineTo(s * 0.94, s * 0.34);
  ctx.lineTo(s * 0.27, s * 0.23);
  ctx.lineTo(0, s * 0.9);
  ctx.lineTo(-s * 0.27, s * 0.23);
  ctx.lineTo(-s * 0.94, s * 0.34);
  ctx.lineTo(-s * 0.53, -s * 0.06);
  ctx.lineTo(-s * 0.84, -s * 0.72);
  ctx.lineTo(-s * 0.18, -s * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = sec;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.56);
  ctx.lineTo(s * 0.25, -s * 0.08);
  ctx.lineTo(s * 0.11, s * 0.13);
  ctx.lineTo(s * 0.23, s * 0.47);
  ctx.lineTo(0, s * 0.7);
  ctx.lineTo(-s * 0.23, s * 0.47);
  ctx.lineTo(-s * 0.11, s * 0.13);
  ctx.lineTo(-s * 0.25, -s * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Bridge — suspension span, cables, towers, and river-line base. */
function sBridge(ctx: Ctx, s: number, pri: string, sec: string) {
  ctx.save();
  sShield(ctx, s * 0.88, pri, sec);
  ctx.strokeStyle = sec;
  ctx.lineWidth = Math.max(1.5, s * 0.08);
  ctx.beginPath();
  ctx.moveTo(-s * 0.65, s * 0.37);
  ctx.lineTo(s * 0.65, s * 0.37);
  ctx.moveTo(-s * 0.43, -s * 0.42);
  ctx.lineTo(-s * 0.43, s * 0.5);
  ctx.moveTo(s * 0.43, -s * 0.42);
  ctx.lineTo(s * 0.43, s * 0.5);
  ctx.moveTo(-s * 0.58, -s * 0.2);
  ctx.quadraticCurveTo(0, s * 0.53, s * 0.58, -s * 0.2);
  ctx.stroke();
  ctx.lineWidth = Math.max(1, s * 0.045);
  ctx.beginPath();
  for (let i = -2; i <= 2; i++) {
    const x = i * s * 0.18;
    const cableY = -s * 0.18 + Math.abs(i) * s * 0.1;
    ctx.moveTo(x, cableY);
    ctx.lineTo(x, s * 0.35);
  }
  ctx.stroke();
  ctx.restore();
}

/** Strikers (LAS) — High-energy lightning strike disc */
function sStrikers(ctx: Ctx, s: number, pri: string, sec: string) {
  ctx.save();
  ctx.shadowColor = sec; ctx.shadowBlur = s * 0.35;

  ctx.beginPath(); ctx.arc(0, 0, s * 0.9, 0, Math.PI * 2);
  ctx.fillStyle = createLogoGradient(ctx, -s, s, pri, sec); ctx.fill();
  ctx.strokeStyle = sec; ctx.lineWidth = Math.max(1.5, s * 0.12); ctx.stroke();

  // Dual Slash Lightning Bolts
  ctx.fillStyle = sec;
  ctx.beginPath();
  ctx.moveTo(s * 0.35, -s * 0.85); ctx.lineTo(-s * 0.15, -s * 0.1); ctx.lineTo(s * 0.2, -s * 0.1);
  ctx.lineTo(-s * 0.35, s * 0.85); ctx.lineTo(s * 0.15, s * 0.1); ctx.lineTo(-s * 0.2, s * 0.1);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

/** Avators (NYA) — Supersonic aviation wingspan emblem */
function sAvators(ctx: Ctx, s: number, pri: string, sec: string) {
  ctx.save();
  // Swept Jet Wings
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.85);
  ctx.lineTo(s * 0.95, s * 0.25);
  ctx.lineTo(s * 0.45, s * 0.35);
  ctx.lineTo(0, s * 0.9);
  ctx.lineTo(-s * 0.45, s * 0.35);
  ctx.lineTo(-s * 0.95, s * 0.25);
  ctx.closePath();

  ctx.fillStyle = createLogoGradient(ctx, -s, s, pri, sec); ctx.fill();
  ctx.strokeStyle = sec; ctx.lineWidth = Math.max(1.5, s * 0.1); ctx.stroke();

  // Cockpit / Canopy Core
  ctx.fillStyle = sec;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.6); ctx.lineTo(s * 0.18, 0); ctx.lineTo(0, s * 0.4); ctx.lineTo(-s * 0.18, 0);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

/** Firebirds (ATL) — Phoenix wings rising from flame crest */
function sFirebirds(ctx: Ctx, s: number, pri: string, sec: string) {
  ctx.save();
  ctx.shadowColor = '#FF4500'; ctx.shadowBlur = s * 0.4;

  ctx.beginPath();
  ctx.moveTo(0, -s * 0.95);
  ctx.quadraticCurveTo(s * 0.6, -s * 0.6, s * 0.95, -s * 0.1);
  ctx.quadraticCurveTo(s * 0.4, s * 0.2, s * 0.5, s * 0.85);
  ctx.lineTo(0, s * 0.45);
  ctx.lineTo(-s * 0.5, s * 0.85);
  ctx.quadraticCurveTo(-s * 0.4, s * 0.2, -s * 0.95, -s * 0.1);
  ctx.quadraticCurveTo(-s * 0.6, -s * 0.6, 0, -s * 0.95);
  ctx.closePath();

  ctx.fillStyle = createLogoGradient(ctx, -s, s, pri, sec); ctx.fill();
  ctx.strokeStyle = sec; ctx.lineWidth = Math.max(1.5, s * 0.11); ctx.stroke();
  ctx.restore();
}

/** Monarchs (KCM) — Regal crown topped with a sovereign diamond */
function sMonarchs(ctx: Ctx, s: number, pri: string, sec: string) {
  ctx.save();
  ctx.shadowColor = '#FFD700'; ctx.shadowBlur = s * 0.3;

  // Diamond Base Emblem
  sDiamond(ctx, s * 0.9, pri, sec);

  // Crown Topper Overlay
  ctx.fillStyle = sec;
  ctx.beginPath();
  ctx.moveTo(-s * 0.5, 0);
  ctx.lineTo(-s * 0.5, -s * 0.4); ctx.lineTo(-s * 0.25, -s * 0.15);
  ctx.lineTo(0, -s * 0.55);
  ctx.lineTo(s * 0.25, -s * 0.15); ctx.lineTo(s * 0.5, -s * 0.4);
  ctx.lineTo(s * 0.5, 0);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

/** Guardians (BUF) — Heavy iron fortress shield with crossed broadswords */
function sGuardians(ctx: Ctx, s: number, pri: string, sec: string) {
  ctx.save();
  // Crossed Broadsword Blades Behind Shield
  ctx.strokeStyle = sec; ctx.lineWidth = Math.max(2, s * 0.12);
  ctx.beginPath(); ctx.moveTo(-s * 0.85, -s * 0.85); ctx.lineTo(s * 0.85, s * 0.85); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s * 0.85, -s * 0.85); ctx.lineTo(-s * 0.85, s * 0.85); ctx.stroke();

  // Heavy Fortress Crest
  ctx.beginPath();
  ctx.moveTo(-s * 0.75, -s * 0.75);
  ctx.lineTo(s * 0.75, -s * 0.75);
  ctx.lineTo(s * 0.75, s * 0.1);
  ctx.lineTo(0, s * 0.95);
  ctx.lineTo(-s * 0.75, s * 0.1);
  ctx.closePath();

  ctx.fillStyle = createLogoGradient(ctx, -s, s, pri, sec); ctx.fill();
  ctx.strokeStyle = sec; ctx.lineWidth = Math.max(2, s * 0.12); ctx.stroke();
  ctx.restore();
}

/** Raptors (PHI) — Aggressive talon blade silhouette */
function sRaptors(ctx: Ctx, s: number, pri: string, sec: string) {
  ctx.save();
  ctx.shadowColor = pri; ctx.shadowBlur = s * 0.35;

  ctx.beginPath();
  ctx.moveTo(-s * 0.8, -s * 0.85);
  ctx.quadraticCurveTo(s * 0.2, -s * 0.9, s * 0.85, -s * 0.3);
  ctx.quadraticCurveTo(0, s * 0.1, s * 0.4, s * 0.95);
  ctx.quadraticCurveTo(-s * 0.3, s * 0.3, -s * 0.8, -s * 0.85);
  ctx.closePath();

  ctx.fillStyle = createLogoGradient(ctx, -s, s, pri, sec); ctx.fill();
  ctx.strokeStyle = sec; ctx.lineWidth = Math.max(1.5, s * 0.11); ctx.stroke();
  ctx.restore();
}

/** Longhorns (DAL) — Wide-spanning Texas steer horn crest */
function sLonghorns(ctx: Ctx, s: number, pri: string, sec: string) {
  ctx.save();
  // Lone Star Base Shield
  sShield(ctx, s * 0.85, pri, sec);

  // Steer Horns Span Over Top
  ctx.fillStyle = sec;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.35);
  ctx.quadraticCurveTo(s * 0.5, -s * 0.45, s * 1.05, -s * 0.95);
  ctx.quadraticCurveTo(s * 0.55, -s * 0.25, 0, -s * 0.15);
  ctx.quadraticCurveTo(-s * 0.55, -s * 0.25, -s * 1.05, -s * 0.95);
  ctx.quadraticCurveTo(-s * 0.5, -s * 0.45, 0, -s * 0.35);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

/** Roughnecks (HOU) — Industrial oil derrick tower badge */
function sRoughnecks(ctx: Ctx, s: number, pri: string, sec: string) {
  ctx.save();
  // Hexagon Outline Badge
  sHexagon(ctx, s * 0.9, pri, sec);

  // Derrick Tower Frame
  ctx.strokeStyle = sec; ctx.lineWidth = Math.max(2, s * 0.12);
  ctx.beginPath();
  ctx.moveTo(-s * 0.45, s * 0.65); ctx.lineTo(-s * 0.15, -s * 0.75); ctx.lineTo(s * 0.15, -s * 0.75); ctx.lineTo(s * 0.45, s * 0.65);
  ctx.stroke();

  // Derrick Cross Beams
  ctx.lineWidth = Math.max(1, s * 0.06);
  ctx.beginPath();
  ctx.moveTo(-s * 0.35, s * 0.2); ctx.lineTo(s * 0.35, s * 0.2);
  ctx.moveTo(-s * 0.25, -s * 0.25); ctx.lineTo(s * 0.25, -s * 0.25);
  ctx.moveTo(-s * 0.35, s * 0.2); ctx.lineTo(s * 0.25, -s * 0.25);
  ctx.moveTo(s * 0.35, s * 0.2); ctx.lineTo(-s * 0.25, -s * 0.25);
  ctx.stroke();
  ctx.restore();
}

// ── Shape Dispatch Table ──────────────────────────────────────────────────────
const SHAPE_FNS: Record<LogoShape, (ctx: Ctx, s: number, pri: string, sec: string) => void> = {
  shield:     sShield,
  wave:       sWave,
  arch:       sArch,
  wings:      sWings,
  starburst:  sStarburst,
  bolt:       sBolt,
  pentagon:   sPentagon,
  crown:      sCrown,
  cross:      sCross,
  arrowhead:  sArrowhead,
  anchor:     sAnchor,
  mountain:   sMountain,
  hexagon:    sHexagon,
  diamond:    sDiamond,
  pennant:    sPennant,
  oval:       sOval,
  emeralds:   sEmeralds,
  vipers:     sVipers,
  wildcats:   sWildcats,
  empire:     sEmpire,
  strikers:   sStrikers,
  avators:    sAvators,
  firebirds:  sFirebirds,
  monarchs:   sMonarchs,
  guardians:  sGuardians,
  raptors:    sRaptors,
  longhorns:  sLonghorns,
  roughnecks: sRoughnecks,
  // Custom & Mascot Additions
  trident:    sTrident,
  comet:      sComet,
  skull:      sSkull,
  spartan:    sSpartan,
  hammer:     sHammer,
  sharks:     sSharks,
  cyclone:    sCyclone,
  phoenix:    sPhoenix,
  bridge:     sBridge,
  goldminer:  sGoldminer,
};

// ── Public API ────────────────────────────────────────────────────────────────

export function drawTeamLogo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  primary: string,
  secondary: string,
  textColor: string,
  abbr: string,
  alpha = 1.0,
  logoShapeOverride?: string,
  label?: string,
): void {
  const shape = resolveShape(abbr, logoShapeOverride);
  const fn = SHAPE_FNS[shape] ?? sShield;

  ctx.save();
  ctx.globalAlpha = (ctx.globalAlpha ?? 1) * Math.max(0, Math.min(1, alpha));
  ctx.translate(cx, cy);

  // Render base mascot crest shape
  fn(ctx, size, primary, secondary);

  // Render high-visibility text overlay with shadow contour
  const displayText = (label !== undefined ? label : abbr).slice(0, 3);
  if (displayText) {
    const fontSize = Math.max(6, Math.round(size * (displayText.length > 2 ? 0.48 : 0.58)));
    ctx.font = `900 ${fontSize}px "Arial Black", "Impact", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = Math.max(2, size * 0.18);
    ctx.shadowOffsetY = size * 0.04;

    ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.lineWidth = Math.max(1, fontSize * 0.14);
    ctx.strokeText(displayText, 0, size * 0.08);

    ctx.fillStyle = textColor;
    ctx.fillText(displayText, 0, size * 0.08);

    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
  }

  ctx.restore();
}

export function drawTeamSecondaryLogo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  primary: string,
  secondary: string,
  textColor: string,
  abbr: string,
  alpha = 1,
  primaryShapeOverride?: string,
): void {
  drawTeamLogo(
    ctx,
    cx,
    cy,
    size,
    primary,
    secondary,
    textColor,
    abbr,
    alpha,
    resolveSecondaryShape(abbr, primaryShapeOverride),
    abbr.slice(0, 1).toUpperCase(),
  );
}

export function drawHelmetLogo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  primary: string,
  abbr = 'DEF',
  logoShapeOverride?: string,
): void {
  const shape = resolveShape(abbr, logoShapeOverride);
  const fn = SHAPE_FNS[shape] ?? sShield;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, (ctx.globalAlpha ?? 1) * 0.85));
  ctx.translate(cx, cy);

  // Parse RGB with fallback for safety
  const [r, g, b] = hexRgb(primary) ?? [128, 128, 128];
  
  // Calculate light tint and subtle dark secondary border tint
  const lightTint = `rgb(${Math.min(255, r + 80)}, ${Math.min(255, g + 80)}, ${Math.min(255, b + 80)})`;
  const darkEdge = `rgba(${Math.max(0, r - 50)}, ${Math.max(0, g - 50)}, ${Math.max(0, b - 50)}, 0.6)`;

  // Add subtle depth shadow so logo stands out on helmet background
  ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
  ctx.shadowBlur = Math.max(1, size * 0.1);
  ctx.shadowOffsetY = size * 0.03;

  fn(ctx, size, lightTint, darkEdge);
  
  ctx.restore();
}