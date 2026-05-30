/**
 * Old-school 2D pixel-art portrait renderer for Staff Identity profiles.
 * Tecmo Bowl / NES Madden style: hard pixel edges, limited palette, no AA.
 * Pure render function — takes an appearance object + canvas position/size,
 * draws a 32×40 pixel-grid portrait scaled to fit.
 *
 * faceIdx 8+ = image-based presets (pixel-art photo portraits).
 * The images are preloaded at module init; the render falls back to a
 * styled placeholder while the asset is still loading.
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

/** Draw an image-based portrait, pixel-perfect, no smoothing. */
function _drawImgPortrait(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  faceIdx: number,
  opts: { showFrame?: boolean },
): boolean {
  const img = _faceImgs[faceIdx];
  if (!img?.complete || img.naturalWidth === 0) return false;   // still loading
  const prev = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, x, y, w, h);
  ctx.imageSmoothingEnabled = prev;
  if (opts.showFrame !== false) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(w) - 1, Math.round(h) - 1);
  }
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
    if (_drawImgPortrait(ctx, x, y, w, h, a.faceIdx, opts)) return;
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

  // Background
  fill(0, 0, GW, GH, '#1a2538');
  // Vignette top strip (sky)
  fill(0, 0, GW, 6, '#243450');
  fill(0, 6, GW, 1, '#1a2538');

  // ─── Shoulders / clothing ─────────────────────────────────────────────
  const cloth = CLOTH[a.clothing] ?? '#222';
  fill(0, 33, GW, 7, cloth);
  fill(2, 31, 28, 2, cloth);
  // Collar accent (lighter band)
  fill(11, 31, 10, 1, darken(cloth, 1.3));

  // ─── Neck ─────────────────────────────────────────────────────────────
  const skin = SKIN[a.skinTone] ?? SKIN[2]!;
  fill(13, 28, 6, 5, skin);
  fill(13, 32, 6, 1, darken(skin)); // shadow under chin

  // Tattoos (visible neck/collar marks)
  if (a.tattoos === 'sleeve' || a.tattoos === 'heavy') {
    fill(13, 30, 1, 2, '#1a1a1a'); fill(18, 30, 1, 1, '#1a1a1a');
  }
  if (a.tattoos === 'heavy') {
    fill(15, 31, 2, 1, '#1a1a1a'); fill(14, 33, 5, 1, '#1a1a1a');
  }

  // ─── Head (oval-ish blocky) ───────────────────────────────────────────
  // Top arc
  fill(10, 7, 12, 1, skin);
  fill(9, 8, 14, 1, skin);
  fill(8, 9, 16, 19, skin);
  // Slight shadows on temples
  fill(8, 22, 1, 4, darken(skin));
  fill(23, 22, 1, 4, darken(skin));
  // Chin
  fill(11, 28, 10, 1, skin);

  // ─── Hair ─────────────────────────────────────────────────────────────
  const hairColor = HAIR[a.hairColor] ?? '#1a1612';
  if (hairColor !== 'transparent') {
    drawHair(a.hairIdx, fill, hairColor);
  }

  // ─── Eyebrows (above eye row at y=14-15) ──────────────────────────────
  const browColor = hairColor === 'transparent' ? darken(skin, 0.6) : hairColor;
  drawBrows(a.eyebrowStyle, fill, browColor);

  // ─── Eyes (whites at y=15-16, iris dot) ───────────────────────────────
  const eye = EYES[a.eyeColor] ?? '#4a2a10';
  fill(11, 16, 3, 2, '#f4f0e8');
  fill(18, 16, 3, 2, '#f4f0e8');
  fill(12, 16, 1, 2, eye);
  fill(19, 16, 1, 2, eye);

  // ─── Nose ─────────────────────────────────────────────────────────────
  fill(15, 19, 2, 3, darken(skin));
  fill(15, 22, 2, 1, darken(skin, 0.85));

  // ─── Mouth ────────────────────────────────────────────────────────────
  fill(13, 25, 6, 1, '#5a2418');
  fill(14, 26, 4, 1, darken(skin, 0.85));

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
  const i = ((idx % 19) + 19) % 19;
  switch (i) {
    case 0: // Short crew
      fill(9, 6, 14, 3, color); fill(8, 8, 1, 3, color); fill(23, 8, 1, 3, color);
      break;
    case 1: // Messy spikes
      fill(9, 6, 14, 2, color);
      fill(10, 4, 2, 2, color); fill(14, 5, 2, 1, color); fill(18, 4, 2, 2, color); fill(21, 5, 1, 1, color);
      fill(8, 8, 1, 4, color); fill(23, 8, 1, 4, color);
      break;
    case 2: // Side part
      fill(9, 6, 14, 3, color); fill(9, 9, 8, 1, color); fill(8, 8, 1, 4, color);
      break;
    case 3: // Slick back
      fill(9, 7, 14, 3, color); fill(8, 8, 1, 3, color); fill(23, 8, 1, 3, color);
      fill(11, 6, 10, 1, color);
      break;
    case 4: // Long flowing
      fill(9, 6, 14, 4, color);
      fill(7, 9, 2, 12, color); fill(23, 9, 2, 12, color);
      break;
    case 5: // Buzz cut
      fill(10, 7, 12, 2, color); fill(9, 8, 14, 1, color);
      break;
    case 6: // Receding (sides only)
      fill(8, 9, 3, 4, color); fill(21, 9, 3, 4, color);
      break;
    case 7: // Afro / curly tall
      fill(8, 4, 16, 4, color); fill(7, 6, 18, 4, color);
      fill(7, 9, 2, 4, color); fill(23, 9, 2, 4, color);
      break;
    case 8: // Mohawk
      fill(14, 4, 4, 5, color); fill(15, 3, 2, 1, color);
      fill(8, 8, 2, 3, color); fill(22, 8, 2, 3, color);
      break;
    case 9: // Cornrows / tight
      for (let r = 0; r < 6; r += 2) fill(9 + r, 7, 1, 3, color);
      for (let r = 0; r < 6; r += 2) fill(17 + r, 7, 1, 3, color);
      fill(9, 6, 14, 1, color);
      break;
    case 10: // Bold / Shaved Head — bare scalp, no hair colour drawn
      break;

    // ── New styles 11-18 (dreadlocks / braids / fades) ──────────────────
    case 11: // Long Dreads — shoulder-length hanging dreadlocks
      fill(9, 6, 14, 3, color);                           // crown band
      fill(8, 8, 2, 18, color);                           // far-left outer dread
      fill(11, 9, 2, 16, color);                          // left-inner dread
      fill(14, 9, 2, 15, color);                          // center-left dread
      fill(17, 9, 2, 15, color);                          // center-right dread
      fill(20, 9, 2, 16, color);                          // right-inner dread
      fill(23, 8, 2, 18, color);                          // far-right outer dread
      // Dread tip shading (1-px darker tip)
      fill(8, 25, 2, 1, darken(color, 0.65));
      fill(23, 25, 2, 1, darken(color, 0.65));
      break;
    case 12: // Dread Bun — dreads gathered into a top-knot bun
      fill(12, 3, 8, 5, color);                           // bun mass
      fill(14, 2, 4, 1, color);                           // bun crown tip
      fill(10, 6, 12, 2, color);                          // bun base
      fill(9, 7, 14, 2, color);                           // connect to head
      fill(8, 8, 2, 5, color);                            // left side wrap
      fill(22, 8, 2, 5, color);                           // right side wrap
      break;
    case 13: // Mid Dreads — chin-length dreadlocks
      fill(9, 6, 14, 3, color);                           // crown
      fill(8, 8, 2, 10, color);                           // left outer dread
      fill(11, 9, 2, 9, color);                           // left-center dread
      fill(14, 9, 2, 9, color);                           // center dread
      fill(17, 9, 2, 9, color);                           // right-center dread
      fill(21, 8, 2, 10, color);                          // right outer dread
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
    case 17: // Short Fade — very short crop with tapered sides
      fill(10, 7, 12, 2, color);                          // top cap
      fill(9, 8, 14, 1, color);                           // wide mid band
      fill(9, 9, 6, 1, color);                            // left taper
      fill(17, 9, 6, 1, color);                           // right taper
      break;
    case 18: // Side Dread — dreads swept to one side / undercut
      fill(9, 6, 14, 3, color);                           // crown
      fill(8, 8, 2, 13, color);                           // far-left dread sweep
      fill(10, 8, 2, 12, color);                          // left-center sweep
      fill(12, 9, 2, 11, color);                          // center sweep
      fill(14, 9, 2, 9, color);                           // trailing sweep
      fill(23, 8, 2, 5, color);                           // short right side
      break;
  }
}

function drawBrows(style: string, fill: Fill, color: string): void {
  switch (style) {
    case 'thick':
      fill(11, 14, 3, 2, color); fill(18, 14, 3, 2, color); break;
    case 'thin':
      fill(11, 15, 3, 1, color); fill(18, 15, 3, 1, color); break;
    case 'arched':
      fill(11, 15, 1, 1, color); fill(12, 14, 2, 1, color);
      fill(18, 14, 2, 1, color); fill(20, 15, 1, 1, color); break;
    case 'bushy':
      fill(10, 14, 4, 2, color); fill(18, 14, 4, 2, color); break;
    case 'natural':
    default:
      fill(11, 15, 3, 1, color); fill(18, 15, 3, 1, color);
  }
}

function drawFacial(style: string, fill: Fill, color: string): void {
  switch (style) {
    case 'mustache':
      fill(13, 24, 6, 1, color); break;
    case 'goatee':
      fill(14, 26, 4, 2, color); break;
    case 'stubble':
      // sparse dots
      fill(11, 26, 1, 1, color); fill(13, 27, 1, 1, color);
      fill(15, 26, 1, 1, color); fill(17, 27, 1, 1, color); fill(19, 26, 1, 1, color);
      break;
    case 'beard':
      fill(10, 24, 12, 1, color);
      fill(10, 25, 12, 4, color);
      fill(11, 29, 10, 1, color);
      // re-paint mouth on top
      fill(13, 25, 6, 1, '#5a2418');
      break;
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
