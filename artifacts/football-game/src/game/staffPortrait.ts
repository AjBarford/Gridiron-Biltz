/**
 * Old-school 2D pixel-art portrait renderer for Staff Identity profiles.
 * Tecmo Bowl / NES Madden style: hard pixel edges, limited palette, no AA.
 *
 * faceIdx 0-7  = Procedural face shapes (Default, Sharp, Strong Jaw, etc.)
 * faceIdx 8+   = Image-based presets with NBA 2K-style adjustable layers.
 * 
 * No duplicate images — each preset is loaded only once.
 */

import {
  type StaffAppearance,
  staffAppearanceWithDefaults,
} from "./staffProfile";

// ─── Image-based presets (faceIdx ≥ 8) ────────────────────────────────
const _faceImgs: Record<number, HTMLImageElement> = {};

function _loadFaceImg(idx: number, src: string): void {
  if (_faceImgs[idx]) return; // Prevent duplicate loading
  const img = new Image();
  img.src = src;
  _faceImgs[idx] = img;
}

// Register your image-based presets here (example)
_loadFaceImg(8, '/portraits/bald-goatee.jpeg');
// Add more as needed, e.g.:
// _loadFaceImg(9, '/portraits/another-preset.png');

/** Pixel-perfect localized tint (beard, skin patches, etc.) */
function _applyPixelTint(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  tintColor: string,
  alpha = 0.55,
  mode: GlobalCompositeOperation = 'multiply'
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = mode;
  ctx.fillStyle = tintColor;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  ctx.restore();
}

/** Broad color adjustments (skin tone, etc.) */
function _applyCanvasFilters(ctx: CanvasRenderingContext2D, appearance: StaffAppearance): void {
  const filters: string[] = [];
  const app = appearance as any;

  if (typeof app.skinTone === 'number') {
    const hueShift = (app.skinTone - 50) * 2.2;
    filters.push(`hue-rotate(${hueShift}deg)`);
    filters.push(`saturate(${0.75 + app.skinTone / 120})`);
    filters.push(`brightness(${0.95 + app.skinTone / 300})`);
  }

  if (filters.length > 0) {
    ctx.filter = filters.join(' ');
  }
}

/** Draw image-based portrait with NBA 2K-style layering */
function _drawImgPortrait(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  faceIdx: number,
  appearance: StaffAppearance,
  opts: { showFrame?: boolean } = {}
): boolean {
  const img = _faceImgs[faceIdx];
  if (!img?.complete || img.naturalWidth === 0) {
    // Clean loading fallback
    ctx.fillStyle = '#1a2538';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#ccc';
    ctx.font = `bold ${Math.round(w * 0.18)}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LOADING', x + w / 2, y + h / 2);
    return false;
  }

  const prevSmoothing = ctx.imageSmoothingEnabled;
  const prevFilter = ctx.filter;

  ctx.imageSmoothingEnabled = false;

  // Base image
  ctx.drawImage(img, x, y, w, h);

  // Broad filters (skin tone, etc.)
  ctx.filter = 'none';
  _applyCanvasFilters(ctx, appearance);
  ctx.drawImage(img, x, y, w, h);
  ctx.filter = prevFilter;

  const app = appearance as any;

  // Localized adjustments
  if (app.beardColor) {
    _applyPixelTint(ctx, x + w * 0.29, y + h * 0.43, w * 0.42, h * 0.29, app.beardColor, 0.58, 'multiply');
  }

  if (app.eyeColor) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = app.eyeColor;
    ctx.globalAlpha = 0.68;
    ctx.fillRect(x + w * 0.325, y + h * 0.375, w * 0.085, h * 0.072); // left
    ctx.fillRect(x + w * 0.59,  y + h * 0.375, w * 0.085, h * 0.072); // right
    ctx.restore();
  }

// Optional subtle skin highlight
if (app.skinTone !== undefined) {
  ctx.save();
  ctx.globalAlpha = 0.11;
  ctx.globalCompositeOperation = 'overlay'; // Fixed blend mode for realistic highlights
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + w * 0.31, y + h * 0.17, w * 0.38, h * 0.24);
  ctx.restore();
}

  // Frame
  if (opts.showFrame !== false) {
    ctx.strokeStyle = 'rgba(255,255,255,0.38)';
    ctx.lineWidth = 2;
    ctx.strokeRect(Math.round(x) + 1, Math.round(y) + 1, Math.round(w) - 2, Math.round(h) - 2);
  }

  ctx.imageSmoothingEnabled = prevSmoothing;
  return true;
}

/** Check if a faceIdx uses an image preset */
export function isFaceImgPreset(faceIdx: number): boolean {
  return faceIdx >= 8;
}

// ─── Palettes (hex) ─────────────────────────────────────────────────────
const SKIN: readonly string[] = [
  '#f3d4b1', '#e3b890', '#d49b6f', '#b07a4f',
  '#8a5a35', '#6b4022', '#4a2a14', '#2e1808',
];

const HAIR: Record<string, string> = {
  black: '#1a1612', brown: '#5a3a1f', blonde: '#d8b06c', red: '#a43620',
  auburn: '#7a3a1c', gray: '#9a9a9a', white: '#e8e8e8', bald: 'transparent',
};

const EYES: Record<string, string> = {
  brown: '#4a2a10', blue: '#3a78c8', green: '#3a8a4a',
  hazel: '#8a6a30', gray: '#7a8a90', amber: '#c89030',
};

const CLOTH: Record<string, string> = {
  sideline_suit: '#1a2030', hoodie: '#2a2a2a', polo: '#1a4a8a',
  formal: '#0a0a14', tracksuit: '#3a3a3a',
};

function darken(hex: string, by = 0.7): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const v = parseInt(m[1]!, 16);
  const r = Math.max(0, Math.floor(((v >> 16) & 0xff) * by));
  const g = Math.max(0, Math.floor(((v >> 8) & 0xff) * by));
  const b = Math.max(0, Math.floor((v & 0xff) * by));
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}

function lighten(hex: string, by = 1.18): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const v = parseInt(m[1]!, 16);
  const r = Math.min(255, Math.floor(((v >> 16) & 0xff) * by));
  const g = Math.min(255, Math.floor(((v >> 8) & 0xff) * by));
  const b = Math.min(255, Math.floor((v & 0xff) * by));
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}

/** Render a portrait into the given rect. Snaps to pixel grid for crispness. */
export function drawStaffPortrait(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  appearance: StaffAppearance,
  opts: { showFrame?: boolean } = {},
): void {
  const a = staffAppearanceWithDefaults(appearance);

  // faceIdx 8+ → image-based preset
  if (a.faceIdx >= 8) {
    if (_drawImgPortrait(ctx, x, y, w, h, a.faceIdx, a, opts)) return;
    // Loading placeholder
    ctx.fillStyle = '#1a2538';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.font = `bold ${Math.round(w * 0.22)}px "Courier New",monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('···', x + w / 2, y + h / 2);
    ctx.textBaseline = 'alphabetic';
    if (opts.showFrame !== false) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(w) - 1, Math.round(h) - 1);
    }
    return;
  }

  // ─── 48×48 Grid ─────────────────────────────────────────────────────
  const GW = 48, GH = 48;
  const px = w / GW, py = h / GH;
  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;

  const fill = (cx: number, cy: number, cw: number, ch: number, color: string): void => {
    if (color === 'transparent') return;
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(x + cx * px),
      Math.round(y + cy * py),
      Math.ceil(cw * px),
      Math.ceil(ch * py)
    );
  };

  const skin = SKIN[a.skinTone] ?? SKIN[2]!;
  const hairColor = HAIR[a.hairColor] ?? '#1a1612';
  const cloth = CLOTH[a.clothing] ?? '#222';

  // Background
  fill(0, 0, GW, GH, '#161e2e');
  fill(3, 2, GW - 6, 10, '#1e2c42');

  // Clothing / Shoulders
  fill(0, 35, GW, 13, cloth);
  fill(4, 33, GW - 8, 6, lighten(cloth, 1.25));

  // Neck
  fill(15, 29, 18, 11, skin);
  fill(16, 37, 16, 4, darken(skin, 0.88));
  fill(13, 31, 4, 8, darken(skin, 0.82));
  fill(31, 31, 4, 8, darken(skin, 0.82));

  // Ears
  const earC = darken(skin, 0.89);
  const earI = lighten(skin, 1.06);
  fill(6, 16, 5, 12, earC); fill(7, 17, 3, 9, earI);   // Left
  fill(37, 16, 5, 12, earC); fill(38, 17, 3, 9, earI); // Right

  // ─── Face Shapes (Improved to match your pixel headshots) ───────────
  switch (a.faceIdx) {
    case 0: // Default (your highlighted one)
      fill(13, 8, 22, 23, skin);
      fill(11, 13, 26, 17, skin);
      fill(13, 27, 22, 8, skin);
      break;

    case 1: // Sharp
      fill(14, 9, 20, 21, skin);
      fill(12, 13, 24, 15, skin);
      fill(14, 26, 20, 7, skin);
      break;

    case 2: // Strong Jaw
      fill(12, 7, 24, 25, skin);
      fill(10, 15, 28, 16, skin);
      fill(11, 27, 26, 9, skin);
      break;

    case 3: // Round
      fill(13, 8, 22, 25, skin);
      fill(11, 14, 26, 18, skin);
      fill(14, 28, 20, 7, skin);
      break;

    case 4: // Veteran
      fill(13, 7, 22, 24, skin);
      fill(11, 13, 26, 18, skin);
      fill(13, 27, 22, 8, skin);
      fill(11, 17, 4, 2, darken(skin, 0.85));
      fill(33, 17, 4, 2, darken(skin, 0.85));
      break;

    case 5: // Athletic
      fill(14, 8, 20, 22, skin);
      fill(12, 12, 24, 17, skin);
      fill(13, 26, 22, 7, skin);
      fill(10, 17, 5, 6, darken(skin, 0.81));
      fill(33, 17, 5, 6, darken(skin, 0.81));
      break;

    case 6: // Fierce
      fill(13, 6, 22, 24, skin);
      fill(11, 11, 26, 19, skin);
      fill(12, 26, 24, 8, skin);
      fill(12, 9, 24, 4, darken(skin, 0.77));
      break;

    default: // 7 - Classic
      fill(13, 7, 22, 24, skin);
      fill(11, 13, 26, 18, skin);
      fill(13, 27, 22, 8, skin);
  }

  // ─── Skin Shading ─────────────────────────────────────────────────────
  const hl = lighten(skin, 1.13);
  const mid = lighten(skin, 1.06);
  const sh = darken(skin, 0.84);
  const deep = darken(skin, 0.77);

  fill(17, 11, 9, 6, hl);        // forehead
  fill(19, 15, 7, 7, mid);       // nose / cheeks
  fill(11, 12, 6, 13, sh);       // left temple
  fill(31, 12, 6, 13, sh);       // right temple
  fill(12, 19, 5, 5, deep);      // under eyes
  fill(31, 19, 5, 5, deep);
  fill(13, 24, 8, 9, deep);      // jaw / chin

  // Continue with Hair, Eyebrows, Eyes, Nose, Mouth, Facial Hair, Accessory...
  if (hairColor !== 'transparent') drawHair(a.hairIdx, fill, hairColor);

  const browColor = hairColor === 'transparent' ? darken(skin, 0.6) : hairColor;
  drawBrows(a.eyebrowStyle, fill, browColor);

  // ─── Eyes, Nose, Mouth ───────────────────────────────────────────────
  const eyeC = EYES[a.eyeColor ?? 'brown'] ?? EYES['brown']!;
  drawEyes(eyeC, fill, skin);
  drawNose(fill, skin);
  drawMouth(fill, skin);

  // ─── Facial Hair ─────────────────────────────────────────────────────
  if (a.facialHair && a.facialHair !== 'none') {
    const beardC = a.beardColor ?? darken(hairColor !== 'transparent' ? hairColor : skin, 0.72);
    drawFacial(a.facialHair, fill, beardC);
  }

  // ─── Accessory (drawn last — on top of everything) ───────────────────
  drawAccessory(a.accessory ?? 'none', fill);

  // Frame
  if (opts.showFrame !== false) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(Math.round(x) + 1, Math.round(y) + 1, Math.round(w) - 2, Math.round(h) - 2);
  }

  ctx.imageSmoothingEnabled = prevSmooth;
}

// ─── Hair, Brows, Facial Hair & Accessories (48×48 Grid) ─────────────────
type Fill = (cx: number, cy: number, cw: number, ch: number, color: string) => void;

function drawHair(idx: number, fill: Fill, color: string): void {
  const i = ((idx % 26) + 26) % 26;
  const dk = (c: string, f = 0.72) => darken(c, f);
  const lt = (c: string, f = 1.12) => lighten(c, f);

  switch (i) {
    case 0: // Short Crew
      fill(12, 5, 24, 7, color);
      fill(9, 9, 30, 9, color);
      fill(8, 12, 8, 6, color); fill(32, 12, 8, 6, color);
      // Texture
      fill(11, 6, 3, 1, dk(color)); fill(16, 6, 3, 1, dk(color)); fill(21, 6, 3, 1, dk(color));
      fill(13, 8, 2, 1, dk(color, 0.65)); fill(19, 8, 2, 1, dk(color, 0.65));
      break;

    case 1: // Messy Spikes
      fill(11, 5, 26, 8, color);
      fill(9, 3, 4, 4, color); fill(15, 2, 5, 4, color); fill(21, 3, 4, 4, color);
      fill(8, 9, 6, 5, color); fill(34, 9, 6, 5, color);
      break;

    case 2: // Side Part
      fill(11, 5, 26, 7, color);
      fill(8, 7, 10, 8, color); // swept side
      fill(18, 8, 12, 5, color);
      break;

    case 3: // Slick Back
      fill(10, 5, 28, 8, color);
      fill(9, 7, 30, 6, color);
      fill(12, 6, 8, 2, lt(color)); // shine
      break;

    case 4: // Long Flowing
      fill(10, 5, 28, 9, color);
      fill(7, 10, 9, 22, color); fill(32, 10, 9, 22, color);
      fill(6, 20, 7, 10, color); fill(35, 20, 7, 10, color);
      break;

    case 5: // Buzz Cut
      fill(11, 6, 26, 11, color);
      for (let x = 10; x <= 36; x += 3) {
        fill(x, 8, 2, 5, dk(color, 0.68));
      }
      break;

    case 6: // Receding
      fill(9, 8, 8, 6, color); fill(31, 8, 8, 6, color);
      fill(12, 7, 6, 3, color); fill(30, 7, 6, 3, color);
      break;

    case 7: // Afro
      fill(9, 4, 30, 14, color);
      fill(6, 8, 36, 10, color);
      break;

    case 8: // Mohawk
      fill(14, 3, 20, 10, color);
      fill(8, 9, 6, 8, color); fill(34, 9, 6, 8, color);
      break;

    case 9: // Cornrows
      fill(9, 5, 30, 12, color);
      for (let r = 0; r < 20; r += 4) fill(10 + r, 7, 2, 6, dk(color));
      break;

    case 10: // Bald
      break;

    case 11: // Long Dreads (detailed)
      fill(10, 4, 28, 8, color);
      // Left dreads
      fill(5, 10, 6, 22, color); fill(8, 9, 5, 20, color); fill(11, 11, 4, 18, color);
      // Right dreads
      fill(37, 10, 6, 22, color); fill(35, 9, 5, 20, color); fill(33, 11, 4, 18, color);
      // Highlights
      fill(9, 12, 2, 8, lt(color)); fill(34, 12, 2, 8, lt(color));
      break;

    case 12: // Dread Bun
      fill(13, 2, 22, 10, color); // bun
      fill(9, 7, 30, 6, color);   // base
      fill(12, 7, 8, 2, darken(color, 0.45)); // tie
      break;

    case 14: // Flat Top Fade
      fill(10, 5, 28, 7, color);
      fill(9, 9, 30, 4, color);
      break;

    case 15: // Braided Rows
      fill(8, 4, 32, 12, color);
      for (let r = 0; r < 18; r += 3) fill(9 + r, 6, 2, 7, dk(color));
      break;

    case 17: // Short Fade
      fill(11, 6, 26, 9, color);
      fill(9, 10, 8, 6, color); fill(31, 10, 8, 6, color);
      break;

    case 19: // Mullet
      fill(11, 5, 26, 7, color); // top
      fill(6, 9, 9, 22, color); fill(33, 9, 9, 22, color); // back
      break;

    case 20: // Modern Crop
      fill(11, 5, 26, 9, color);
      fill(9, 8, 30, 5, color);
      break;

    case 23: // Man Bun
      fill(13, 3, 22, 9, color);
      fill(12, 7, 8, 3, darken(color, 0.5));
      break;

    case 24: // Curly Afro
      fill(8, 5, 32, 13, color);
      fill(7, 8, 10, 8, color); fill(31, 8, 10, 8, color);
      break;

    case 25: // Caesar Cut
      fill(10, 5, 28, 8, color);
      for (let x = 11; x < 37; x += 4) fill(x, 7, 2, 3, dk(color));
      break;

    default:
      fill(12, 6, 24, 10, color);
  }
}

function drawBrows(style: string, fill: Fill, color: string): void {
  switch (style) {
    case 'thick':
      fill(12, 14, 9, 3, color); fill(27, 14, 9, 3, color);
      break;
    case 'bushy':
      fill(11, 13, 11, 4, color); fill(26, 13, 11, 4, color);
      break;
    case 'arched':
      fill(12, 14, 5, 2, color); fill(27, 14, 5, 2, color);
      break;
    default: // natural / thin
      fill(13, 15, 8, 2, color); fill(27, 15, 8, 2, color);
  }
}

function drawFacial(style: string, fill: Fill, color: string): void {
  const dk = (f: number) => darken(color, f);
  switch (style) {
    case 'mustache':
      fill(13, 25, 22, 3, color);
      fill(14, 27, 10, 2, dk(0.75));
      break;
    case 'pencil_stache':
      fill(13, 25, 22, 1, color);
      break;
    case 'goatee':
      fill(16, 31, 16, 8, color);
      break;
    case 'anchor_beard':
      fill(13, 25, 22, 3, color);
      fill(15, 29, 18, 9, color);
      break;
    case 'beard':
      fill(10, 24, 28, 16, color);
      break;
    case 'boxed_beard':
      fill(10, 23, 28, 14, color);
      break;
    case 'veteran_beard':
      fill(9, 24, 30, 17, color);
      break;
    case 'chinstrap':
      fill(8, 23, 6, 12, color); fill(34, 23, 6, 12, color);
      break;
    case 'stubble':
    case 'light_stubble':
      fill(13, 26, 3, 1, dk(0.7)); fill(19, 26, 3, 1, dk(0.7));
      fill(15, 28, 3, 1, dk(0.7)); fill(23, 28, 3, 1, dk(0.7));
      break;
    default: break;
  }
}

function drawEyes(eyeCol: string, fill: Fill, skin: string): void {
  const white = '#f2f0ea';
  const pupil = darken(eyeCol, 0.50);
  const lash  = '#181410';
  const sock  = darken(skin, 0.78);
  const lid   = darken(skin, 0.86);

  // Eye sockets (slight shadow under brow)
  fill(12, 17, 10, 6, sock);
  fill(26, 17, 10, 6, sock);

  // Whites
  fill(13, 18, 8,  4, white);
  fill(27, 18, 8,  4, white);

  // Iris
  fill(15, 18, 4,  4, eyeCol);
  fill(29, 18, 4,  4, eyeCol);

  // Pupil
  fill(16, 19, 2,  2, pupil);
  fill(30, 19, 2,  2, pupil);

  // Shine dot
  fill(15, 18, 1,  1, '#ffffff');
  fill(29, 18, 1,  1, '#ffffff');

  // Top eyelash line
  fill(13, 17, 8,  1, lash);
  fill(27, 17, 8,  1, lash);

  // Lower lid crease
  fill(13, 22, 8,  1, lid);
  fill(27, 22, 8,  1, lid);
}

function drawNose(fill: Fill, skin: string): void {
  const bridge = darken(skin, 0.83);
  const shadow = darken(skin, 0.70);
  const tip    = darken(skin, 0.77);

  // Bridge line (runs down center)
  fill(22, 20, 4,  4, bridge);
  // Nostril wings
  fill(18, 24, 4,  3, shadow);
  fill(27, 24, 4,  3, shadow);
  // Tip
  fill(20, 24, 8,  3, tip);
  // Slight highlight on nose tip
  fill(22, 24, 4,  2, darken(skin, 0.88));
}

function drawMouth(fill: Fill, skin: string): void {
  const upper  = darken(skin, 0.70);
  const lower  = darken(skin, 0.74);
  const line   = darken(skin, 0.55);
  const inside = '#6a1520';
  const chinSh = darken(skin, 0.84);

  // Upper lip
  fill(16, 28, 16, 2, upper);
  // Philtrum dip
  fill(22, 27, 4,  1, darken(skin, 0.80));
  // Mouth seam
  fill(16, 30, 16, 1, line);
  // Lower lip (slightly lighter)
  fill(17, 31, 14, 3, lower);
  // Inner mouth glimpse
  fill(18, 30, 12, 1, inside);
  // Chin crease
  fill(20, 34, 8,  1, chinSh);
}

function drawAccessory(style: string, fill: Fill): void {
  switch (style) {
    case 'glasses':
      fill(11, 17, 10, 4, 'rgba(40,40,40,0.9)');
      fill(27, 17, 10, 4, 'rgba(40,40,40,0.9)');
      fill(21, 18, 6,  2, '#333'); // bridge
      fill(12, 18, 8,  2, 'rgba(100,200,255,0.12)'); // left lens tint
      fill(28, 18, 8,  2, 'rgba(100,200,255,0.12)'); // right lens tint
      break;
    case 'sunglasses':
      fill(11, 16, 10, 5, '#0d0d0d');
      fill(27, 16, 10, 5, '#0d0d0d');
      fill(21, 17, 6,  3, '#151515'); // bridge
      fill(12, 17, 8,  3, 'rgba(0,0,0,0.7)'); // tint
      fill(28, 17, 8,  3, 'rgba(0,0,0,0.7)');
      break;
    case 'cap':
      fill(9, 5, 30,  9, '#a02030');
      fill(7, 13, 34, 4, '#111');
      fill(22, 6, 4,  3, '#cc0000'); // logo accent
      break;
    case 'headset':
      fill(9, 7, 30,  2, '#2a2a2a');
      fill(7, 10, 5,  7, '#383838');
      fill(36, 10, 5, 7, '#383838');
      fill(8, 12, 3,  3, '#555');    // ear cup left
      fill(37, 12, 3, 3, '#555');   // ear cup right
      break;
    default: break;
  }
}
/**
 * Render a player portrait — same as drawStaffPortrait, but optionally
 * overlays a pixel-art football helmet (shell covers hair/top of head,
 * cage facemask leaves face, eyes, nose, and mouth visible underneath).
 * Fully optimized for the 48×48 grid and current face style.
 */
export function drawPlayerPortrait(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  appearance: StaffAppearance,
  showHelmet = false,
): void {
  drawStaffPortrait(ctx, x, y, w, h, appearance);
  if (!showHelmet) return;

  const GW = 48, GH = 48;
  const px = w / GW, py = h / GH;

  const f = (cx: number, cy: number, cw: number, ch: number, color: string): void => {
    if (color === 'transparent') return;
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(x + cx * px),
      Math.round(y + cy * py),
      Math.ceil(cw * px),
      Math.ceil(ch * py)
    );
  };

  // ── Helmet Shell (Gunmetal) ───────────────────────────────────────────
  const HC = '#38404e';  // Main helmet color
  const HL = '#566070';  // Highlight
  const HE = '#202830';  // Edge shadow

  // Top dome (covers hair, stops above eyes)
  f(8, 4, 32, 13, HC);           // Main helmet body
  f(7, 3, 34, 3, HL);            // Top highlight rim
  f(9, 4, 30, 2, HL);            // Extra gloss

  // Side depth
  f(6, 8, 5, 11, HE);            // Left side shadow
  f(37, 8, 5, 11, HE);           // Right side shadow

  // Gloss highlights on dome
  f(11, 5, 7, 2, HL);
  f(30, 5, 7, 2, HL);

  // Ear holes / vents
  f(4, 13, 5, 8, '#151d24');     // Left
  f(39, 13, 5, 8, '#151d24');    // Right

  // Chin strap (below mouth)
  f(9, 27, 5, 5, HC);
  f(34, 27, 5, 5, HC);
  f(13, 30, 22, 3, HC);          // Main strap

  // ── Facemask Cage (leaves eyes, nose, mouth clearly visible) ─────────
  const FM = '#c4ccd4';  // Light metal
  const FD = '#8898a8';  // Darker metal

  // Horizontal bars (above nose, across mouth area)
  f(11, 16, 26, 1, FM); f(11, 17, 26, 1, FD);
  f(11, 19, 26, 1, FM); f(11, 20, 26, 1, FD);
  f(11, 22, 26, 1, FM); f(11, 23, 26, 1, FD);

  // Vertical center bar
  f(23, 15, 2, 11, FM);
  f(24, 15, 1, 11, FD);

  // Side vertical posts
  f(11, 15, 2, 11, FM);
  f(35, 15, 2, 11, FM);

  // Subtle visor / eye tint (only over eyes)
  ctx.fillStyle = 'rgba(80, 160, 255, 0.09)';
  ctx.fillRect(
    Math.round(x + 13 * px),
    Math.round(y + 14 * py),
    Math.ceil(22 * px),
    Math.ceil(5 * py)
  );

  // Optional center stripe / logo accent
  f(22, 6, 4, 2, '#ffcc00');
}