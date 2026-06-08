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

  // ─── Head shape varies by faceIdx ────────────────────────────────────
  // 0=Default, 1=Sharp, 2=Strong Jaw, 3=Round, 4=Veteran, 5=Athletic, 6=Fierce, 7=Classic
  switch (a.faceIdx) {
    case 1: // Sharp — narrower, angular chin
      fill(11,7,10,1,skin); fill(10,8,12,1,skin);
      fill(9,9,14,16,skin); fill(10,25,12,2,skin); fill(12,27,8,1,skin);
      fill(9,22,1,4,darken(skin)); fill(22,22,1,4,darken(skin)); break;
    case 2: // Strong Jaw — wide prominent jaw
      fill(10,7,12,1,skin); fill(9,8,14,1,skin);
      fill(8,9,16,14,skin); fill(7,20,18,8,skin); fill(8,28,16,1,skin);
      fill(8,22,1,4,darken(skin)); fill(23,22,1,4,darken(skin)); break;
    case 3: // Round — wider, rounder face
      fill(9,7,14,1,skin); fill(8,8,16,1,skin);
      fill(7,9,18,19,skin); fill(8,28,16,1,skin);
      fill(7,22,1,4,darken(skin)); fill(24,22,1,4,darken(skin)); break;
    case 4: // Veteran — standard + age/character lines
      fill(10,7,12,1,skin); fill(9,8,14,1,skin);
      fill(8,9,16,19,skin); fill(11,28,10,1,skin);
      fill(8,22,1,4,darken(skin)); fill(23,22,1,4,darken(skin));
      fill(9,18,2,1,darken(skin,0.84)); fill(21,18,2,1,darken(skin,0.84));
      fill(9,21,1,2,darken(skin,0.86)); fill(22,21,1,2,darken(skin,0.86));
      fill(14,22,4,1,darken(skin,0.88)); break;
    case 5: // Athletic — lean, defined cheekbones
      fill(11,7,10,1,skin); fill(10,8,12,1,skin);
      fill(9,9,14,18,skin); fill(10,27,12,1,skin);
      fill(9,22,1,4,darken(skin)); fill(22,22,1,4,darken(skin));
      fill(9,16,1,4,darken(skin,0.82)); fill(22,16,1,4,darken(skin,0.82)); break;
    case 6: // Fierce — deep brow ridge, angular temples
      fill(10,7,12,1,skin); fill(9,8,14,1,skin);
      fill(8,9,16,19,skin); fill(11,28,10,1,skin);
      fill(8,22,1,4,darken(skin)); fill(23,22,1,4,darken(skin));
      fill(8,10,3,2,darken(skin,0.80)); fill(21,10,3,2,darken(skin,0.80)); break;
    default: // 0=Default, 7=Classic — balanced standard face
      fill(10,7,12,1,skin); fill(9,8,14,1,skin);
      fill(8,9,16,19,skin);
      fill(8,22,1,4,darken(skin)); fill(23,22,1,4,darken(skin));
      fill(11,28,10,1,skin); break;
  }

  // ─── Skin depth pass (applied to all face shapes) ─────────────────────
  // Temple shadows — add dimension to the sides of the face
  fill(9,  13, 2, 8, darken(skin, 0.78));
  fill(21, 13, 2, 8, darken(skin, 0.78));
  // Cheekbone shadow zone (under eye level, above jaw)
  fill(9,  20, 3, 4, darken(skin, 0.82));
  fill(20, 20, 3, 4, darken(skin, 0.82));
  // Under-chin shadow
  fill(12, 27, 8, 2, darken(skin, 0.76));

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
  // Upper eyelid crease / lash line
  fill(11, 15, 3, 1, darken(skin, 0.50));
  fill(18, 15, 3, 1, darken(skin, 0.50));
  // Eye whites (warm off-white, not pure white)
  fill(11, 16, 3, 2, '#f4f0e8');
  fill(18, 16, 3, 2, '#f4f0e8');
  // Lower lid crease
  fill(11, 18, 3, 1, darken(skin, 0.82));
  fill(18, 18, 3, 1, darken(skin, 0.82));
  // Iris (centered in white)
  fill(12, 16, 1, 2, eye);
  fill(19, 16, 1, 2, eye);
  // Pupil — dark center gives life to the portrait
  fill(12, 17, 1, 1, '#0c0808');
  fill(19, 17, 1, 1, '#0c0808');
  // Specular highlight — tiny bright dot (classic pixel-art eye technique)
  fill(12, 16, 1, 1, 'rgba(255,255,255,0.72)');
  fill(19, 16, 1, 1, 'rgba(255,255,255,0.72)');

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
    case 0: // Short Crew — full coverage cap, sideburn stubs
      fill(9, 6, 14, 3, color);
      fill(8, 7, 1, 4, color); fill(23, 7, 1, 4, color);   // sideburns
      fill(9, 9, 2, 1, color); fill(21, 9, 2, 1, color);   // temple fade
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
    case 4: // Long Flowing — wide shoulder-length sides
      fill(9, 6, 14, 4, color);
      fill(7, 9, 3, 13, color); fill(22, 9, 3, 13, color); // thick side falls
      fill(8, 18, 2, 4, color); fill(22, 18, 2, 4, color); // wave curl at ends
      fill(8, 9, 1, 8, dk(color)); fill(24, 9, 1, 8, dk(color)); // edge depth
      break;
    case 5: // Buzz Cut — tight uniform stubble
      fill(10, 7, 12, 2, color); fill(9, 8, 14, 1, color);
      fill(8, 8, 1, 2, color); fill(23, 8, 1, 2, color);   // temple stubs
      fill(10, 7, 3, 1, dk(color)); fill(19, 7, 3, 1, dk(color)); // texture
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
      fill(9, 6, 14, 3, color);
      fill(8, 8, 2, 13, color);
      fill(10, 8, 2, 12, color);
      fill(12, 9, 2, 11, color);
      fill(14, 9, 2, 9, color);
      fill(23, 8, 2, 5, color);
      break;

    // ── New styles 19-25 ────────────────────────────────────────────────
    case 19: // Mullet — short top, long flowing back/sides
      fill(9, 7, 14, 2, color);                           // short top
      fill(8, 8, 1, 14, color);                           // far-left long fall
      fill(23, 8, 1, 14, color);                          // far-right long fall
      fill(9, 9, 2, 9, color);                            // left inner flow
      fill(21, 9, 2, 9, color);                           // right inner flow
      break;
    case 20: // Modern Crop — structured textured top, clean sides
      fill(9, 6, 14, 3, color);                           // top block
      fill(10, 5, 12, 1, color);                          // peak
      fill(8, 8, 2, 2, color);                            // left temple stub
      fill(22, 8, 2, 2, color);                           // right temple stub
      fill(11, 6, 2, 1, darken(color, 0.72));             // texture stripe 1
      fill(15, 5, 2, 1, darken(color, 0.72));             // texture stripe 2
      fill(19, 6, 2, 1, darken(color, 0.72));             // texture stripe 3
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
      fill(10, 7, 12, 2, color);                          // crown cap
      fill(9, 8, 14, 1, color);                           // wide base
      fill(9, 9, 4, 1, color);                            // left taper
      fill(19, 9, 4, 1, color);                           // right taper
      fill(10, 7, 3, 1, darken(color, 0.68));             // texture row 1
      fill(15, 7, 3, 1, darken(color, 0.68));             // texture row 2
      fill(19, 7, 2, 1, darken(color, 0.68));             // texture row 3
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
      fill(13,24,6,1,color); break;
    case 'pencil_stache':
      fill(14,24,4,1,color); break;  // thin pencil line just above lip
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
