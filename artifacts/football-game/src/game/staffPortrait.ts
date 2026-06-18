/**
 * Old-school 2D pixel-art portrait renderer for Staff Identity profiles.
 * Tecmo Bowl / NES Madden style: hard pixel edges, limited palette, no AA.
 * Pure render function — takes an appearance object + canvas position/size,
 * draws a 32×40 pixel-grid portrait scaled to fit.
 *
 * faceIdx 8+ = image-based presets (pixel-art photo portraits) with adjustable layers.
 * The images are preloaded at module init. Adjustments (skin tone, beard/hair tint,
 * eye color, etc.) are applied on top via pixel-level or filter compositing,
 * similar to NBA 2K face templates / morphing system.
 *
 * This fixes the "static image only" problem while preserving the original
 * pixel-perfect aesthetic and fallback behavior.
 */

import {
  type StaffAppearance,
  staffAppearanceWithDefaults,
} from "./staffProfile";

// ─── Image-based face presets (faceIdx ≥ 8) ────────────────────────────────
const _faceImgs: Record<number, HTMLImageElement> = {};

function _loadFaceImg(idx: number, src: string): void {
  if (_faceImgs[idx]) return;
  const img = new Image();
  img.src = src;
  _faceImgs[idx] = img;
}

// Face 8 — "Bald Goatee Coach" pixel-art portrait
_loadFaceImg(8, '/portraits/bald-goatee.jpeg');

/** Helper: simple pixel tint / color overlay for specific areas (skin, beard, etc.) */
function _applyPixelTint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  tintColor: string,
  alpha: number = 0.4,
  mode: GlobalCompositeOperation = 'multiply'
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = mode;
  ctx.fillStyle = tintColor;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  ctx.restore();
}

/** Helper: apply Canvas filter (hue, saturation, brightness) for broad adjustments */
function _applyCanvasFilters(ctx: CanvasRenderingContext2D, appearance: StaffAppearance): void {
  const filters: string[] = [];

  // Skin tone adjustment (hue + saturation)
  if (appearance.skinTone !== undefined) {
    const hueShift = (appearance.skinTone - 50) * 1.8; // example mapping
    filters.push(`hue-rotate(${hueShift}deg)`);
    filters.push(`saturate(${0.7 + (appearance.skinTone / 100)})`);
  }

  // Beard / hair tint
  if (appearance.beardColor) {
    // Beard color can be handled via separate layer draw if needed
  }

  if (filters.length > 0) {
    ctx.filter = filters.join(' ');
  }
}

/** Draw an image-based portrait with NBA 2K-style adjustments */
function _drawImgPortrait(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  faceIdx: number,
  appearance: StaffAppearance,           // full appearance for adjustments
  opts: { showFrame?: boolean } = {}
): boolean {
  const img = _faceImgs[faceIdx];
  if (!img?.complete || img.naturalWidth === 0) {
    // Fallback while loading
    ctx.fillStyle = '#555';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#ccc';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('LOADING', x + w / 2, y + h / 2);
    return false;
  }

  const prevSmoothing = ctx.imageSmoothingEnabled;
  const prevFilter = ctx.filter;
  ctx.imageSmoothingEnabled = false;

  // 1. Draw base image (pixel perfect)
  ctx.drawImage(img, x, y, w, h);

  // 2. Apply broad filters (skin tone, overall hue, etc.)
  ctx.filter = 'none'; // reset before custom filters
  _applyCanvasFilters(ctx, appearance);
  ctx.drawImage(img, x, y, w, h); // re-draw with filters applied (or use save/restore)

  ctx.filter = prevFilter;

  // 3. Layer-specific adjustments (like NBA 2K templates)
  // Example: Beard tint overlay (assumes beard area is darker in base image)
  if (appearance.beardColor) {
    _applyPixelTint(
      ctx,
      x + w * 0.3,   // approximate beard region - tune per preset
      y + h * 0.45,
      w * 0.4,
      h * 0.25,
      appearance.beardColor,
      0.55,
      'multiply'
    );
  }

  // Eye color overlay (simple small rect + blend)
  if (appearance.eyeColor) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = appearance.eyeColor;
    ctx.globalAlpha = 0.6;
    // Left eye
    ctx.fillRect(x + w * 0.32, y + h * 0.38, w * 0.08, h * 0.06);
    // Right eye
    ctx.fillRect(x + w * 0.60, y + h * 0.38, w * 0.08, h * 0.06);
    ctx.restore();
  }

  // Additional layers can be added here (hair style overlay, scars, glasses, etc.)
  // For true NBA 2K-like system, you would have separate sprite sheets for each morph target.

  // Optional subtle frame
  if (opts.showFrame !== false) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(w) - 1, Math.round(h) - 1);
  }

  ctx.imageSmoothingEnabled = prevSmoothing;
  return true;
}

/** Expose so GameEngine can check if a faceIdx has an image-based preset. */
export function isFaceImgPreset(faceIdx: number): boolean {
  return faceIdx >= 8;
}

// ─── Palettes (hex) ─────────────────────────────────────────────────────
const SKIN: readonly string[] = [
  '#f3d4b1', '#e3b890', '#d49b6f', '#b07a4f', '#8a5a35', '#6b4022', '#4a2a14', '#2e1808',
];
const HAIR: Record<string, string> = {
  black:  '#1a1612', brown:  '#5a3a1f', blonde: '#d8b06c', red:    '#a43620',
  auburn: '#7a3a1c', gray:   '#9a9a9a', white:  '#e8e8e8', bald:   'transparent',
};
const EYES: Record<string, string> = {
  brown: '#4a2a10', blue:  '#3a78c8', green: '#3a8a4a',
  hazel: '#8a6a30', gray:  '#7a8a90', amber: '#c89030',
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

  // faceIdx 8+ → image-based preset; skip procedural rendering entirely.
  if (a.faceIdx >= 8) {
    if (_drawImgPortrait(ctx, x, y, w, h, a.faceIdx, a, opts)) return;
    // Image still loading — draw a styled placeholder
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
  const GW = 32, GH = 40;
  const px = w / GW, py = h / GH;
  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  const fill = (cx: number, cy: number, cw: number, ch: number, color: string): void => {
    if (color === 'transparent') return;
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x + cx * px), Math.round(y + cy * py),
                 Math.ceil(cw * px), Math.ceil(ch * py));
  };

  // Background — deep navy with subtle depth layers (matches reference quality)
  fill(0, 0, GW, GH, '#161e2e');
  // Upper zone gradient (lighter blue-navy behind the head)
  fill(2, 1, GW-4, 5, '#1e2c42');
  fill(4, 2, GW-8, 4, '#243450');
  // Edge vignette — sides darker
  fill(0, 0, 2, GH, '#0c1218');
  fill(GW-2, 0, 2, GH, '#0c1218');
  // Bottom darker
  fill(0, GH-3, GW, 3, '#0c1218');

  // ─── Shoulders / clothing ─────────────────────────────────────────────
  const cloth = CLOTH[a.clothing] ?? '#222';
  fill(0, 33, GW, 7, cloth);
  fill(2, 31, 28, 2, cloth);
  // Collar accent (lighter band)
  fill(11, 31, 10, 1, darken(cloth, 1.3));

  // ─── Neck (wider — reference-quality proportions) ──────────────────────
  const skin = SKIN[a.skinTone] ?? SKIN[2]!;
  fill(11, 28, 10, 5, skin);                       // wider neck (10px, was 6px)
  fill(12, 32,  8, 1, darken(skin));                // neck base shadow
  fill(11, 30,  1, 3, darken(skin, 0.80));          // left neck shadow
  fill(20, 30,  1, 3, darken(skin, 0.80));          // right neck shadow

  // Tattoos (visible neck/collar marks)
  if (a.tattoos === 'sleeve' || a.tattoos === 'heavy') {
    fill(13, 30, 1, 2, '#1a1a1a'); fill(18, 30, 1, 1, '#1a1a1a');
  }
  if (a.tattoos === 'heavy') {
    fill(15, 31, 2, 1, '#1a1a1a'); fill(14, 33, 5, 1, '#1a1a1a');
  }

  // ─── Head shape varies by faceIdx ─────────────────────────────────────
  // All shapes now fill ~75% of card width (20px) to match reference proportions.
  // 0=Default, 1=Sharp, 2=Strong Jaw (OL), 3=Round, 4=Veteran, 5=Athletic, 6=Fierce, 7=Classic
  switch (a.faceIdx) {
    case 1: // Sharp — narrower/angular, QB-type
      fill(13,5,6,1,skin);  fill(12,6,8,1,skin);  fill(11,7,10,1,skin);
      fill(10,8,12,1,skin);
      fill(9,9,14,16,skin);                         // main body
      fill(10,25,12,2,skin); fill(12,27,8,1,skin); // taper to chin
      fill(9,22,1,5,darken(skin));  fill(22,22,1,5,darken(skin));  break;
    case 2: // Strong Jaw — widest, OL / power back body type
      fill(11,5,10,1,skin);  fill(10,6,12,1,skin);  fill(9,7,14,1,skin);
      fill(8,8,16,1,skin);
      fill(7,9,18,13,skin);                          // wide upper face
      fill(6,19,20,9,skin);                          // extra-wide jaw slab
      fill(7,28,18,1,skin);  fill(9,29,14,1,skin);  // jaw taper
      fill(6,21,1,6,darken(skin,0.72));  fill(25,21,1,6,darken(skin,0.72));  break;
    case 3: // Round — wider, rounder (heavyset / fullback)
      fill(11,5,10,1,skin);  fill(9,6,14,1,skin);  fill(8,7,16,1,skin);
      fill(7,8,18,21,skin);                          // wide round body
      fill(8,29,16,1,skin);  fill(10,30,12,1,skin);
      fill(7,21,1,6,darken(skin));  fill(24,21,1,6,darken(skin));  break;
    case 4: // Veteran — character lines, slight sag at jaw
      fill(12,5,8,1,skin);  fill(11,6,10,1,skin);  fill(10,7,12,1,skin);
      fill(8,8,16,1,skin);
      fill(7,9,18,20,skin);                          // main body
      fill(8,29,16,1,skin);  fill(10,30,12,1,skin);
      fill(7,22,1,5,darken(skin));  fill(24,22,1,5,darken(skin));
      // Age lines — crow's feet, nasolabial crease
      fill(8,18,2,1,darken(skin,0.82));  fill(22,18,2,1,darken(skin,0.82));
      fill(8,21,1,3,darken(skin,0.84));  fill(23,21,1,3,darken(skin,0.84));
      fill(14,23,4,1,darken(skin,0.86));  break;
    case 5: // Athletic — lean, prominent cheekbones, WR/CB type
      fill(13,5,6,1,skin);  fill(12,6,8,1,skin);  fill(11,7,10,1,skin);
      fill(9,8,14,1,skin);
      fill(8,9,16,20,skin);                          // lean main body
      fill(9,29,14,1,skin);  fill(11,30,10,1,skin);
      fill(8,22,1,5,darken(skin));  fill(23,22,1,5,darken(skin));
      // Hollow cheek insets — gives the defined look
      fill(8,16,1,6,darken(skin,0.78));  fill(23,16,1,6,darken(skin,0.78));  break;
    case 6: // Fierce — deep brow ridge, angular temples, defensive lineman
      fill(12,5,8,1,skin);  fill(11,6,10,1,skin);  fill(10,7,12,1,skin);
      fill(8,8,16,1,skin);
      fill(7,9,18,21,skin);                          // main body
      fill(8,30,16,1,skin);  fill(10,31,12,1,skin);
      fill(7,22,1,6,darken(skin));  fill(24,22,1,6,darken(skin));
      // Brow ridge overhang — deep forehead shadow
      fill(7,10,4,2,darken(skin,0.76));  fill(21,10,4,2,darken(skin,0.76));  break;
    default: // 0=Default, 7=Classic — balanced standard face
      fill(12,5,8,1,skin);  fill(11,6,10,1,skin);  fill(10,7,12,1,skin);
      fill(8,8,16,1,skin);
      fill(7,9,18,20,skin);                          // main body — 18px wide (was 16px)
      fill(8,29,16,1,skin);  fill(10,30,12,1,skin); // jaw taper
      fill(7,22,1,5,darken(skin));  fill(24,22,1,5,darken(skin));  break;
  }

  // ─── Skin depth pass — 4-level shading ────────────────────────────────
  // Level 1 — Highlight: forehead center + nose bridge
  fill(13,  9, 6, 3, lighten(skin, 1.10));           // forehead center
  fill(15, 12, 2, 6, lighten(skin, 1.06));           // nose bridge gleam
  // Level 2 — Mid-light: cheek centers
  fill(10, 17, 3, 4, lighten(skin, 1.03));           // left cheek center
  fill(19, 17, 3, 4, lighten(skin, 1.03));           // right cheek center
  // Level 3 — Shadow: softer, narrower temple passes
  fill(8,  11, 2, 10, darken(skin, 0.83));           // left temple shadow
  fill(22, 11, 2, 10, darken(skin, 0.83));           // right temple shadow
  fill(10, 18, 3,  2, darken(skin, 0.87));           // left under-eye
  fill(19, 18, 3,  2, darken(skin, 0.87));           // right under-eye
  fill(8,  21, 3,  5, darken(skin, 0.82));           // left cheekbone zone
  fill(21, 21, 3,  5, darken(skin, 0.82));           // right cheekbone zone
  // Level 4 — Deep shadow: nasolabial + narrower chin (softer than before)
  fill(13, 23, 1,  3, darken(skin, 0.78));           // left nasolabial fold
  fill(18, 23, 1,  3, darken(skin, 0.78));           // right nasolabial fold
  fill(13, 27, 6,  2, darken(skin, 0.74));           // under-chin shadow

  // ─── Hair ─────────────────────────────────────────────────────────────
  const hairColor = HAIR[a.hairColor] ?? '#1a1612';
  if (hairColor !== 'transparent') {
    drawHair(a.hairIdx, fill, hairColor);
  }

  // ─── Eyebrows (above eye row at y=14-15) ──────────────────────────────
  const browColor = hairColor === 'transparent' ? darken(skin, 0.6) : hairColor;
  drawBrows(a.eyebrowStyle, fill, browColor);

  // ─── Eyes ─────────────────────────────────────────────────────────────
  const eye = EYES[a.eyeColor] ?? '#4a2a10';
  // Brow ridge shadow (deep shadow above each eye socket)
  fill(11, 14, 4, 1, darken(skin, 0.52));
  fill(18, 14, 4, 1, darken(skin, 0.52));
  // Upper eyelid / lash line (thick dark bar — like references)
  fill(11, 15, 4, 1, '#1a1010');
  fill(18, 15, 4, 1, '#1a1010');
  // Eye whites — warm off-white, 3px wide × 2px tall
  fill(11, 16, 4, 2, '#f0ece0');
  fill(18, 16, 4, 2, '#f0ece0');
  // Lower lid crease
  fill(11, 18, 4, 1, darken(skin, 0.80));
  fill(18, 18, 4, 1, darken(skin, 0.80));
  // Iris — wider and more visible (2px wide)
  fill(12, 16, 2, 2, eye);
  fill(19, 16, 2, 2, eye);
  // Pupil — dark center, 1px
  fill(13, 17, 1, 1, '#080404');
  fill(20, 17, 1, 1, '#080404');
  // Specular highlight — top-left corner of each iris (classic retro look)
  fill(12, 16, 1, 1, 'rgba(255,255,255,0.85)');
  fill(19, 16, 1, 1, 'rgba(255,255,255,0.85)');
  // Inner eye corner (medial canthus) shadow
  fill(11, 17, 1, 1, darken(skin, 0.68));
  fill(18, 17, 1, 1, darken(skin, 0.68));

  // ─── Nose ─────────────────────────────────────────────────────────────
  // Nose bridge (narrow, runs from brow to tip)
  fill(15, 19, 2, 2, darken(skin, 0.82));
  // Nose tip (wider base)
  fill(14, 21, 4, 1, darken(skin, 0.88));
  // Nostrils — two distinct dark dots
  fill(14, 22, 1, 1, darken(skin, 0.55));
  fill(17, 22, 1, 1, darken(skin, 0.55));
  // Nose bridge gleam (1px lighter on bridge)
  fill(16, 19, 1, 2, darken(skin, 0.94));

  // ─── Mouth ────────────────────────────────────────────────────────────
  // Philtrum shadow (above lip line)
  fill(14, 24, 4, 1, darken(skin, 0.72));
  // Lip line (mouth crease)
  fill(13, 25, 6, 1, '#5a2418');
  // Mouth corner shadows
  fill(12, 25, 1, 1, darken(skin, 0.62));
  fill(19, 25, 1, 1, darken(skin, 0.62));
  // Lower lip (subtle volume)
  fill(14, 26, 4, 1, darken(skin, 0.90));
  // Chin shadow
  fill(14, 27, 4, 1, darken(skin, 0.80));

  // ─── Facial hair ──────────────────────────────────────────────────────
  drawFacial(a.facialHair, fill, hairColor === 'transparent' ? '#3a2a1a' : hairColor);

  // ─── Accessory (drawn after face so it sits on top) ───────────────────
  drawAccessory(a.accessory, fill);

  // ─── Frame (optional) ─────────────────────────────────────────────────
  if (opts.showFrame !== false) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5,
                   Math.round(w) - 1, Math.round(h) - 1);
  }

  ctx.imageSmoothingEnabled = prevSmooth;
}

// ─── Hair styles (19 variants — silhouette + crown shape) ───────────────
// Indices 0-10: classic procedural styles
// Indices 11-18: new dreadlock / braid / fade styles (from attached sprite sheet)
type Fill = (cx: number, cy: number, cw: number, ch: number, color: string) => void;

function drawHair(idx: number, fill: Fill, color: string): void {
  const i = ((idx % 26) + 26) % 26;
  const dk = (c: string, f = 0.72) => darken(c, f);
  switch (i) {
    case 0: // Short Crew — full coverage cap, reference-quality texture
      fill(9,  4, 14, 1, color);                           // crown peak
      fill(8,  5, 16, 4, color);                           // main cap (taller)
      fill(7,  7,  2, 4, color);  fill(23, 7, 2, 4, color); // sideburns
      fill(7,  9,  3, 1, color);  fill(22, 9, 3, 1, color); // temple fade row
      // Texture — alternating darker stripes for hair detail
      fill(10, 5,  2, 1, dk(color));  fill(14, 4, 2, 1, dk(color));
      fill(18, 5,  2, 1, dk(color));  fill(22, 5, 2, 1, dk(color));
      fill(9,  6,  2, 1, dk(color));  fill(13, 5, 2, 1, dk(color));
      fill(17, 6,  2, 1, dk(color));  fill(21, 6, 2, 1, dk(color));
      // Side shade — deeper tone on temple sides
      fill(7,  7,  1, 4, dk(color, 0.65));  fill(24, 7, 1, 4, dk(color, 0.65));
      break;
    case 1: // Messy Spikes — crown + 5 forward spikes
      fill(9, 6, 14, 2, color);
      fill(10, 3, 2, 3, color); fill(13, 4, 2, 2, color); fill(16, 3, 2, 3, color);
      fill(19, 4, 2, 2, color); fill(22, 5, 1, 2, color);
      fill(8, 8, 1, 4, color); fill(23, 8, 1, 4, color);
      fill(10, 6, 1, 1, dk(color)); fill(14, 5, 1, 1, dk(color)); fill(18, 5, 1, 1, dk(color));
      break;
    case 2: // Side Part — swept hard to one side
      fill(9, 6, 14, 3, color);
      fill(8, 7, 2, 4, color);                              // left side drape
      fill(9, 9, 10, 1, color);                             // part line under
      fill(9, 6, 1, 1, dk(color));                          // part highlight
      break;
    case 3: // Slick Back — combed back, shine line
      fill(9, 6, 14, 3, color); fill(8, 7, 2, 3, color); fill(22, 7, 2, 3, color);
      fill(11, 5, 10, 1, color);                            // swept-back peak
      fill(11, 6, 3, 1, dk(color, 1.25));                   // shine highlight
      break;
    case 4: // Long Flowing — full shoulder-length hair with extra crown volume
      fill(11, 5, 10, 1, color); fill(10, 6, 12, 1, color); // crown peak rows
      fill(9, 6, 14, 4, color);                              // main crown cap
      fill(9, 6, 2, 1, dk(color, 0.80)); fill(21, 6, 2, 1, dk(color, 0.80)); // crown shade
      fill(7, 9, 3, 14, color); fill(22, 9, 3, 14, color);  // thick side falls (longer)
      fill(8, 18, 2, 5, color); fill(22, 18, 2, 5, color);  // wave curl at ends (deeper)
      fill(8, 9, 1, 9, dk(color)); fill(24, 9, 1, 9, dk(color)); // outer edge depth
      break;
    case 5: // Buzz Cut — uniform military stubble, reference-quality
      // Main cap — wide to match new face proportions
      fill(9,  6, 14, 3, color);  fill(8, 8,  16, 1, color);
      fill(7,  8,  2, 3, color);  fill(23, 8,  2, 3, color); // temple sides
      fill(7,  9,  4, 1, color);  fill(21, 9,  4, 1, color); // temple taper
      // Dense stipple texture (buzz = very uniform tiny dots)
      fill(10, 6,  1, 1, dk(color, 0.65));  fill(12, 6, 1, 1, dk(color, 0.65));
      fill(14, 6,  1, 1, dk(color, 0.65));  fill(16, 6, 1, 1, dk(color, 0.65));
      fill(18, 6,  1, 1, dk(color, 0.65));  fill(20, 6, 1, 1, dk(color, 0.65));
      fill(9,  7,  1, 1, dk(color, 0.65));  fill(11, 7, 1, 1, dk(color, 0.65));
      fill(13, 7,  1, 1, dk(color, 0.65));  fill(15, 7, 1, 1, dk(color, 0.65));
      fill(17, 7,  1, 1, dk(color, 0.65));  fill(19, 7, 1, 1, dk(color, 0.65));
      fill(21, 7,  1, 1, dk(color, 0.65));
      // Side shade
      fill(7,  8,  1, 3, dk(color, 0.58));  fill(24, 8, 1, 3, dk(color, 0.58));
      break;
    case 6: // Receding — temples only + wispy front hairline
      fill(8, 8, 3, 5, color); fill(21, 8, 3, 5, color);   // temple patches
      fill(10, 8, 3, 1, color); fill(19, 8, 3, 1, color);  // thin front wisps
      fill(12, 7, 2, 1, dk(color, 0.5));                    // sparse center dot
      break;
    case 7: // Afro — rounded dome above head
      fill(9, 4, 14, 4, color); fill(8, 5, 16, 5, color);
      fill(7, 7, 2, 5, color); fill(23, 7, 2, 5, color);   // wide sides
      fill(9, 4, 1, 2, dk(color)); fill(22, 4, 1, 2, dk(color));  // edge depth
      fill(14, 3, 4, 1, color);                             // crown tip
      break;
    case 8: // Mohawk — center strip + fade sides
      fill(14, 3, 4, 6, color); fill(15, 2, 2, 1, color);  // mohawk blade
      fill(8, 8, 2, 3, color); fill(22, 8, 2, 3, color);   // minimal sides
      fill(15, 3, 1, 4, dk(color));                         // center depth line
      break;
    case 9: // Cornrows — full tight rows across the entire crown
      fill(9, 6, 14, 1, color);                             // front hairline
      // Six evenly-spaced rows: left + center + right
      for (let r = 0; r < 14; r += 2) fill(9 + r, 7, 1, 3, color);
      fill(8, 7, 1, 4, color); fill(23, 7, 1, 4, color);   // side frames
      fill(9, 9, 2, 1, dk(color)); fill(20, 9, 2, 1, dk(color));  // row shading
      break;
    case 10: // Bald / Shaved Head — bare scalp, no hair drawn
      break;

    // ── New styles 11-18 (dreadlocks / braids / fades) ──────────────────
    case 11: // Long Dreads — shoulder-length dreadlocks framing both sides of face
      // Crown — full coverage cap sits on top of skull
      fill(9, 4, 14, 1, color);                           // crown peak
      fill(8, 5, 16, 3, color);                           // crown cap (wide)
      fill(6, 7, 4, 2, color);  fill(22, 7, 4, 2, color); // temple root swell
      // Left dread bundle — hangs OUTSIDE face (x=4-11, never through center)
      fill(4, 9, 3, 19, color);                           // far-outer left dread
      fill(7, 9, 2, 18, color);                           // left-mid dread
      fill(10, 9, 2, 16, color);                          // left-inner dread
      // Right dread bundle — hangs OUTSIDE face (x=20-27)
      fill(20, 9, 2, 16, color);                          // right-inner dread
      fill(23, 9, 2, 18, color);                          // right-mid dread
      fill(25, 9, 3, 19, color);                          // far-outer right dread
      // Authentic lock coil texture — dark bands every 3 rows on each strand
      fill(4, 12, 3, 1, dk(color));  fill(4, 15, 3, 1, dk(color));  fill(4, 18, 3, 1, dk(color));  fill(4, 21, 3, 1, dk(color));  fill(4, 24, 3, 1, dk(color));
      fill(7, 11, 2, 1, dk(color));  fill(7, 14, 2, 1, dk(color));  fill(7, 17, 2, 1, dk(color));  fill(7, 20, 2, 1, dk(color));  fill(7, 23, 2, 1, dk(color));
      fill(23, 11, 2, 1, dk(color)); fill(23, 14, 2, 1, dk(color)); fill(23, 17, 2, 1, dk(color)); fill(23, 20, 2, 1, dk(color)); fill(23, 23, 2, 1, dk(color));
      fill(25, 12, 3, 1, dk(color)); fill(25, 15, 3, 1, dk(color)); fill(25, 18, 3, 1, dk(color)); fill(25, 21, 3, 1, dk(color)); fill(25, 24, 3, 1, dk(color));
      // Tapered tips — darkest at lock ends
      fill(4, 27, 3, 1, darken(color, 0.50));
      fill(7, 26, 2, 1, darken(color, 0.55));
      fill(23, 26, 2, 1, darken(color, 0.55));
      fill(25, 27, 3, 1, darken(color, 0.50));
      break;
    case 12: // Dread Bun — dreads coiled into a crown top-knot
      // Bun dome rises above skull (y=2-7 = always visible, above face)
      fill(13, 2, 6, 1, color);                           // bun apex tip
      fill(12, 3, 8, 2, color);                           // bun upper mass
      fill(11, 5, 10, 2, color);                          // bun lower mass (wider)
      fill(9, 7, 14, 2, color);                           // crown attachment band
      // Coiled dread texture on bun surface
      fill(13, 3, 2, 1, dk(color, 0.68));  fill(16, 3, 2, 1, dk(color, 0.68));
      fill(12, 4, 2, 1, dk(color, 0.72));  fill(17, 4, 2, 1, dk(color, 0.72));
      fill(11, 5, 2, 1, dk(color, 0.70));  fill(18, 5, 2, 1, dk(color, 0.70));
      // Hair tie / wrap band (darkest accent)
      fill(12, 7, 8, 1, darken(color, 0.42));
      // Side wraps — dreads feeding upward into bun
      fill(8, 8, 2, 6, color);  fill(22, 8, 2, 6, color);
      fill(8, 9, 1, 4, dk(color, 0.65));  fill(23, 9, 1, 4, dk(color, 0.65));
      // Lock texture on side wraps
      fill(8, 10, 2, 1, dk(color));  fill(8, 12, 2, 1, dk(color));
      fill(22, 10, 2, 1, dk(color)); fill(22, 12, 2, 1, dk(color));
      break;
    case 13: // Mid Dreads — chin-length dreadlocks framing the face
      // Crown
      fill(9, 5, 14, 3, color);                           // crown cap
      fill(6, 7, 3, 2, color);  fill(23, 7, 3, 2, color); // temple root swell
      // Left dreads — outside face (x=4-11)
      fill(4, 9, 3, 13, color);                           // far-left dread
      fill(7, 9, 2, 12, color);                           // left-mid dread
      fill(10, 9, 2, 10, color);                          // left-inner dread
      // Right dreads — outside face (x=20-27)
      fill(20, 9, 2, 10, color);                          // right-inner dread
      fill(23, 9, 2, 12, color);                          // right-mid dread
      fill(25, 9, 3, 13, color);                          // far-right dread
      // Lock coil texture
      fill(4, 12, 3, 1, dk(color));  fill(4, 15, 3, 1, dk(color));  fill(4, 18, 3, 1, dk(color));
      fill(7, 11, 2, 1, dk(color));  fill(7, 14, 2, 1, dk(color));  fill(7, 17, 2, 1, dk(color));
      fill(23, 11, 2, 1, dk(color)); fill(23, 14, 2, 1, dk(color)); fill(23, 17, 2, 1, dk(color));
      fill(25, 12, 3, 1, dk(color)); fill(25, 15, 3, 1, dk(color)); fill(25, 18, 3, 1, dk(color));
      // Tips
      fill(4, 21, 3, 1, darken(color, 0.50));
      fill(25, 21, 3, 1, darken(color, 0.50));
      break;
    case 14: // Flat Top Fade — classic flat-top with faded sides
      fill(10, 5, 12, 2, color);                          // flat top platform
      fill(9, 6, 14, 2, color);                           // flat top base (wide)
      fill(9, 8, 14, 1, color);                           // crown connection
      // Clean fade — no side hair
      break;
    case 15: // Braided Rows — horizontal cornrows across the skull
      fill(9, 6, 14, 1, color);                           // front hairline
      fill(9, 8, 14, 1, color);                           // row 2
      fill(9, 10, 14, 1, color);                          // row 3
      fill(9, 12, 14, 1, color);                          // row 4
      fill(8, 7, 2, 7, color);                            // left side
      fill(22, 7, 2, 7, color);                           // right side
      break;
    case 16: // Braided Bun — thick braids piled into an updo bun
      fill(11, 4, 10, 5, color);                          // bun mass
      fill(13, 3, 6, 1, color);                           // bun top
      fill(9, 7, 14, 2, color);                           // crown connection
      fill(8, 8, 2, 4, color);                            // left side braid
      fill(22, 8, 2, 4, color);                           // right side braid
      break;
    case 17: // Short Fade — tight crop on top, hard fade (reference style)
      fill(10, 6, 12, 3, color);                          // top cap (taller volume)
      fill(9,  8, 14, 1, color);                          // wide base row
      fill(9,  9,  5, 1, color);                          // left taper row 1
      fill(18, 9,  5, 1, color);                          // right taper row 1
      fill(10, 9,  3, 1, dk(color, 0.72));                // left texture stripe
      fill(19, 9,  3, 1, dk(color, 0.72));                // right texture stripe
      fill(13, 6,  2, 1, dk(color, 0.75));                // crown texture dot A
      fill(17, 6,  2, 1, dk(color, 0.75));                // crown texture dot B
      fill(11, 7,  2, 1, dk(color, 0.80));                // texture depth line
      break;
    case 18: // Side Dread — thick dreads swept heavily to one side (undercut fade opposite)
      // Crown with left-heavy volume
      fill(9, 5, 14, 3, color);                           // crown cap
      fill(6, 6, 5, 2, color);                            // left crown bulge/weight
      // Left-cascade dread bundle — all dreads fall to the left side
      fill(4, 9, 3, 19, color);                           // far-outer left dread
      fill(7, 9, 2, 18, color);                           // outer-left dread
      fill(9, 9, 2, 17, color);                           // mid-left dread
      fill(11, 9, 2, 15, color);                          // inner-left dread
      // Right side — shaved/faded (just a slight shadow, not dreads)
      fill(22, 8, 4, 5, dk(color, 0.68));                 // faded right side shadow
      // Authentic lock texture — bands on the left cascade only
      fill(4, 12, 3, 1, dk(color));  fill(4, 15, 3, 1, dk(color));  fill(4, 18, 3, 1, dk(color));  fill(4, 21, 3, 1, dk(color));  fill(4, 24, 3, 1, dk(color));
      fill(7, 11, 2, 1, dk(color));  fill(7, 14, 2, 1, dk(color));  fill(7, 17, 2, 1, dk(color));  fill(7, 20, 2, 1, dk(color));
      fill(9, 12, 2, 1, dk(color));  fill(9, 15, 2, 1, dk(color));  fill(9, 18, 2, 1, dk(color));
      fill(11, 13, 2, 1, dk(color)); fill(11, 16, 2, 1, dk(color));
      // Tips (darkest ends)
      fill(4, 27, 3, 1, darken(color, 0.50));
      fill(7, 26, 2, 1, darken(color, 0.55));
      break;

    // ── New styles 19-25 ────────────────────────────────────────────────
    case 19: // Mullet — short top ON the skull, long flowing back/sides
      // Crown sits at y=4–7 (same level as Crew Cut / Buzz)
      fill(10, 4, 12, 1, color);                          // crown peak
      fill(9,  5, 14, 3, color);                          // short top cap
      fill(7,  7,  2, 3, color);  fill(23, 7, 2, 3, color); // temple sideburns
      // Long mullet falls — hang behind ears, outside the face silhouette
      fill(6,  9,  3, 18, color);                         // far-left long fall
      fill(23, 9,  3, 18, color);                         // far-right long fall
      fill(9,  9,  2, 12, color);                         // left inner flow
      fill(21, 9,  2, 12, color);                         // right inner flow
      // Texture — horizontal wave lines on the falls
      fill(6,  13, 3, 1, dk(color));  fill(6,  17, 3, 1, dk(color));  fill(6,  21, 3, 1, dk(color));
      fill(23, 13, 3, 1, dk(color));  fill(23, 17, 3, 1, dk(color));  fill(23, 21, 3, 1, dk(color));
      // Short-top texture stripe
      fill(11, 5,  2, 1, dk(color));  fill(15, 5, 2, 1, dk(color));  fill(19, 5, 2, 1, dk(color));
      break;
    case 20: // Modern Crop — structured textured top, hard fade sides (reference style)
      // Crown volume — taller block for a proper footballer crop
      fill(9,  5, 14, 4, color);                          // top block
      fill(10, 4, 12, 1, color);                          // peak crown
      // Subtle forehead swoop (front fringe sweeps slightly forward)
      fill(9,  8, 5,  1, color);                          // left swoop
      fill(18, 8, 5,  1, color);                          // right swoop
      // Fade sides — barely-there stubble only
      fill(8,  9, 2,  2, dk(color, 0.60));                // left fade stubble
      fill(22, 9, 2,  2, dk(color, 0.60));                // right fade stubble
      // Texture stripes across crown (finger-combed look)
      fill(11, 5, 2,  1, dk(color, 0.70));                // stripe 1
      fill(14, 4, 2,  1, dk(color, 0.70));                // stripe 2 (higher)
      fill(17, 5, 2,  1, dk(color, 0.70));                // stripe 3
      fill(20, 5, 2,  1, dk(color, 0.72));                // stripe 4
      // Shadow line at base of hair (defines hairline edge)
      fill(9,  8, 14, 1, dk(color, 0.65));
      break;
    case 21: // Undercut — long swept top, shaved sides
      fill(9, 5, 14, 2, color);                           // long swept top
      fill(10, 4, 12, 1, color);                          // top peak
      fill(12, 7, 12, 2, color);                          // swept-back flow
      fill(9, 8, 14, 1, color);                           // crown connection
      fill(8, 9, 2, 2, color);                            // minimal left side
      fill(22, 9, 2, 2, color);                           // minimal right side
      break;
    case 22: // Two-Block — thick flat top block, shaved sides (K-pop style)
      fill(10, 5, 12, 4, color);                          // top block mass
      fill(9, 7, 14, 2, color);                           // block base extension
      fill(9, 8, 14, 1, color);                           // crown attachment
      break;
    case 23: // Man Bun — pulled-up bun with side wrap
      fill(13, 3, 6, 4, color);                           // bun circle
      fill(14, 2, 4, 1, color);                           // bun peak
      fill(11, 5, 10, 2, color);                          // bun base spread
      fill(9, 7, 14, 2, color);                           // crown connection
      fill(8, 8, 3, 5, color);                            // left wrap
      fill(21, 8, 3, 5, color);                           // right wrap
      fill(15, 6, 2, 2, darken(color, 0.68));             // hair tie
      break;
    case 24: // Curly Afro — tighter defined curls (different from loose Afro)
      fill(8, 5, 16, 2, color);                           // top curl row
      fill(7, 7, 18, 4, color);                           // curl mass
      fill(7, 8, 2, 5, color);                            // left poof
      fill(23, 8, 2, 5, color);                           // right poof
      fill(9, 6, 2, 1, darken(color, 0.68));              // curl texture dots
      fill(13, 5, 2, 1, darken(color, 0.68));
      fill(17, 5, 2, 1, darken(color, 0.68));
      fill(21, 6, 2, 1, darken(color, 0.68));
      fill(10, 8, 2, 2, darken(color, 0.72));
      fill(15, 7, 2, 2, darken(color, 0.72));
      fill(20, 8, 2, 2, darken(color, 0.72));
      break;
    case 25: // Caesar Cut — very tight crop, classic Caesar horizontal rows
      fill(10, 5, 12, 1, color);                          // crown peak
      fill(9,  6, 14, 2, color);                          // crown cap
      fill(8,  8, 16, 1, color);                          // wide base
      fill(8,  9,  4, 1, color);                          // left taper
      fill(20, 9,  4, 1, color);                          // right taper
      // Horizontal finger-wave rows (the Caesar's signature look)
      fill(10, 5,  3, 1, darken(color, 0.68));            // texture row 1 (top)
      fill(15, 5,  3, 1, darken(color, 0.68));            // texture row 2
      fill(19, 5,  2, 1, darken(color, 0.68));            // texture row 3
      fill(9,  7,  4, 1, darken(color, 0.72));            // shadow base row
      break;
  }
}

function drawBrows(style: string, fill: Fill, color: string): void {
  // Brows repositioned for wider face — shifted 1px outward each side
  switch (style) {
    case 'thick':
      fill(10, 13, 5, 2, color); fill(17, 13, 5, 2, color);
      fill(10, 13, 1, 1, darken(color, 0.75));  // left inner taper
      fill(21, 13, 1, 1, darken(color, 0.75));  // right inner taper
      break;
    case 'thin':
      fill(10, 14, 5, 1, color); fill(17, 14, 5, 1, color); break;
    case 'arched':
      fill(10, 14, 1, 1, color);  fill(11, 13, 3, 1, color);  fill(14, 14, 1, 1, color);
      fill(17, 14, 1, 1, color);  fill(18, 13, 3, 1, color);  fill(21, 14, 1, 1, color); break;
    case 'bushy':
      fill(9, 13, 6, 2, color);  fill(17, 13, 6, 2, color);
      fill(9, 12, 2, 1, darken(color, 0.75));   // outer tufts
      fill(21, 12, 2, 1, darken(color, 0.75));  break;
    case 'natural':
    default:
      fill(10, 14, 5, 1, color);  fill(17, 14, 5, 1, color);
      fill(10, 13, 1, 1, darken(color, 0.80));   // inner end slightly lighter
      fill(21, 13, 1, 1, darken(color, 0.80));
  }
}

function drawFacial(style: string, fill: Fill, color: string): void {
  const dk = (f: number) => darken(color, f);
  switch (style) {
    case 'mustache': {
      // Thick horseshoe sports mustache — matches reference image quality
      // Top arc: outer anchors sit one row higher for the horseshoe curve
      fill(11, 22, 1, 1, color);  fill(20, 22, 1, 1, color);  // corner anchors (top of curve)
      // Main body — 2 rows tall, 10px wide, centered on face
      fill(11, 23, 10, 2, color);
      // Philtrum valley stays as skin — the two corner anchors above create the arch
      // Shadow underscore — depth below mustache
      fill(12, 25, 8, 1, dk(0.62));
      // Inner highlight stripe (2nd row lighter) — gives volume/3D look
      fill(13, 23, 6, 1, dk(0.88));
      break;
    }
    case 'pencil_stache':
      // Thin well-defined pencil mustache — 1px tall, precise edges
      fill(13, 24, 7, 1, color);
      fill(13, 24, 1, 1, dk(0.75));  fill(19, 24, 1, 1, dk(0.75));  // tapered ends
      break;
    case 'goatee':
      fill(14,26,4,2,color); break;
    case 'anchor_beard':  // mustache + soul-patch + chin horizontal
      fill(13,24,6,1,color);         // mustache
      fill(15,26,2,2,color);         // soul patch / vertical chin strip
      fill(14,28,4,1,color);         // chin horizontal bar
      fill(12,27,2,1,color);         // left cheek connection
      fill(18,27,2,1,color); break;  // right cheek connection
    case 'fu_manchu':
      fill(13,24,6,1,color);         // mustache
      fill(13,25,2,4,color);         // left drooping strand
      fill(18,25,2,4,color); break;  // right drooping strand
    case 'light_stubble': {
      const ls = darken(color, 0.65);
      fill(11,25,1,1,ls); fill(14,26,1,1,ls); fill(17,25,1,1,ls);
      fill(20,25,1,1,ls); fill(12,27,1,1,ls); fill(16,27,1,1,ls);
      fill(19,27,1,1,ls); break;
    }
    case 'stubble':
      fill(11,26,1,1,color); fill(13,27,1,1,color);
      fill(15,26,1,1,color); fill(17,27,1,1,color); fill(19,26,1,1,color);
      break;
    case 'beard':
      fill(10,24,12,1,color); fill(10,25,12,4,color); fill(11,29,10,1,color);
      fill(13,25,6,1,'#5a2418'); break;  // repaint mouth on top
    case 'boxed_beard':  // clean hard edges, full coverage
      fill(9,23,14,6,color); fill(8,25,1,3,color); fill(23,25,1,3,color);
      fill(9,29,14,1,color);
      fill(13,25,6,1,'#5a2418'); break;
    case 'veteran_beard':  // long full unkempt beard
      fill(8,23,16,8,color); fill(9,31,14,2,color); fill(11,33,10,1,color);
      fill(13,25,6,1,'#5a2418');
      fill(9,28,2,3,darken(color,0.68)); fill(21,28,2,3,darken(color,0.68));
      fill(14,31,4,1,darken(color,0.72)); break;
    case 'chinstrap':  // thin band along jawline only
      fill(8,22,1,6,color); fill(23,22,1,6,color); fill(9,28,14,1,color); break;
    case 'none':
    default: break;
  }
}

function drawAccessory(style: string, fill: Fill): void {
  switch (style) {
    case 'glasses':
      // Black frames
      fill(10, 16, 5, 1, '#1a1a1a'); fill(10, 16, 1, 3, '#1a1a1a'); fill(14, 16, 1, 3, '#1a1a1a'); fill(10, 18, 5, 1, '#1a1a1a');
      fill(17, 16, 5, 1, '#1a1a1a'); fill(17, 16, 1, 3, '#1a1a1a'); fill(21, 16, 1, 3, '#1a1a1a'); fill(17, 18, 5, 1, '#1a1a1a');
      fill(15, 17, 2, 1, '#1a1a1a'); // bridge
      break;
    case 'sunglasses':
      fill(10, 15, 5, 4, '#0a0a0a');
      fill(17, 15, 5, 4, '#0a0a0a');
      fill(15, 16, 2, 1, '#0a0a0a');
      // glare highlight
      fill(11, 16, 1, 1, '#3a8acc'); fill(18, 16, 1, 1, '#3a8acc');
      break;
    case 'visor':
      fill(8, 13, 16, 1, '#1a1a1a');
      fill(7, 14, 18, 1, '#0a0a0a');
      break;
    case 'cap':
      // Crown
      fill(8, 8, 16, 5, '#a02030');
      fill(7, 12, 18, 1, '#a02030');
      // Brim
      fill(7, 13, 18, 1, '#1a1a1a');
      fill(6, 14, 14, 1, '#1a1a1a');
      // Logo dot
      fill(15, 10, 2, 2, '#fff');
      break;
    case 'headset':
      // Band over head
      fill(9, 6, 14, 1, '#1a1a1a');
      fill(8, 7, 1, 4, '#1a1a1a'); fill(23, 7, 1, 4, '#1a1a1a');
      // Earpieces
      fill(7, 11, 3, 5, '#2a2a2a'); fill(22, 11, 3, 5, '#2a2a2a');
      // Boom mic
      fill(7, 16, 1, 3, '#1a1a1a'); fill(7, 19, 4, 1, '#1a1a1a');
      fill(11, 19, 1, 1, '#a03030'); // mic tip
      break;
    case 'none':
    default: break;
  }
}

/**
 * Render a player portrait — same as drawStaffPortrait, but optionally
 * overlays a pixel-art football helmet (shell covers hair/top of head,
 * cage facemask leaves face, eyes, and mouth visible underneath).
 */
export function drawPlayerPortrait(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  appearance: StaffAppearance,
  showHelmet = false,
): void {
  drawStaffPortrait(ctx, x, y, w, h, appearance);
  if (!showHelmet) return;

  const GW = 32, GH = 40;
  const px = w / GW, py = h / GH;
  const f = (cx: number, cy: number, cw: number, ch: number, color: string): void => {
    if (color === 'transparent') return;
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(x + cx * px), Math.round(y + cy * py),
      Math.ceil(cw * px), Math.ceil(ch * py),
    );
  };

  // ── Helmet shell (gunmetal — covers hair / top of head) ───────────────
  const HC = '#38404e';
  const HL = '#566070';
  const HE = '#202830';

  f(6, 4, 20, 1, HL);       // top highlight rim
  f(5, 5, 22, 10, HC);      // dome body
  f(4, 7, 1, 7, HE);        // left edge shadow
  f(27, 7, 1, 7, HE);       // right edge shadow
  f(6, 4, 2, 2, HL);        // left gloss
  f(24, 4, 2, 1, HL);       // right gloss

  // Ear holes
  f(3, 10, 3, 5, '#151d24');
  f(26, 10, 3, 5, '#151d24');

  // Chin strap
  f(6, 23, 3, 4, HC);  f(23, 23, 3, 4, HC);
  f(9, 26, 14, 2, HC);

  // ── Facemask cage (leaves face / eyes visible) ────────────────────────
  const FM = '#c4ccd4';
  const FD = '#8898a8';

  // Three horizontal bars
  f(8, 16, 16, 1, FM);  f(8, 17, 16, 1, FD);
  f(8, 19, 16, 1, FM);  f(8, 20, 16, 1, FD);
  f(8, 22, 16, 1, FM);  f(8, 23, 16, 1, FD);

  // Center vertical bar
  f(15, 15, 2, 9, FM);  f(16, 15, 1, 9, FD);

  // Side posts
  f(8, 15, 1, 9, FM);
  f(23, 15, 1, 9, FM);

  // Visor tint (subtle blue gloss over eye strip)
  ctx.fillStyle = 'rgba(80,160,255,0.09)';
  ctx.fillRect(
    Math.round(x + 9 * px), Math.round(y + 12 * py),
    Math.ceil(14 * px), Math.ceil(4 * py),
  );
}
