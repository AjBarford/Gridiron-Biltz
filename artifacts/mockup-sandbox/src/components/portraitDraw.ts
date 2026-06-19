/**
 * Self-contained portrait drawing helper for mockup sandbox.
 * Mirrors the logic from staffPortrait.ts — inlined so the mockup
 * sandbox doesn't need to import from the game engine.
 *
 * GW=32 × GH=40 pixel grid, scaled to any canvas rect.
 * Improved: Better structure, consistent shading, added ears,
 * refined facial features for a more polished Tecmo/NES look.
 */

export interface PortraitConfig {
  skinTone: number;      // 0-7 index into SKIN palette
  faceIdx: number;       // 0-7 face shape
  hairIdx: number;       // 0-25 hair style
  hairColor: string;     // hex
  eyeColor: string;      // hex
  eyebrowStyle: string;  // 'natural'|'thick'|'thin'|'arched'|'bushy'
  facialHair: string;    // 'none'|'mustache'|'pencil_stache'|'goatee'|'anchor_beard'|...
  clothingColor: string; // hex for shirt/jacket
}

const SKIN = [
  '#f3d4b1', '#e3b890', '#d49b6f', '#b07a4f',
  '#8a5a35', '#6b4022', '#4a2a14', '#2e1808',
];

function darken(hex: string, by = 0.70): string {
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

type Fill = (cx: number, cy: number, cw: number, ch: number, color: string) => void;

function drawHair(idx: number, fill: Fill, color: string): void {
  const i = ((idx % 26) + 26) % 26;
  const dk = (c: string, f = 0.72) => darken(c, f);

  switch (i) {
    case 0: // Short Crew
      fill(9,4,14,1,color); fill(8,5,16,4,color);
      fill(7,7,2,4,color); fill(23,7,2,4,color);
      fill(7,9,3,1,color); fill(22,9,3,1,color);
      fill(10,5,2,1,dk(color)); fill(14,4,2,1,dk(color));
      fill(18,5,2,1,dk(color)); fill(22,5,2,1,dk(color));
      fill(9,6,2,1,dk(color)); fill(13,5,2,1,dk(color));
      fill(17,6,2,1,dk(color)); fill(21,6,2,1,dk(color));
      fill(7,7,1,4,dk(color,0.65)); fill(24,7,1,4,dk(color,0.65)); break;

    case 5: // Buzz Cut
      fill(9,6,14,3,color); fill(8,8,16,1,color);
      fill(7,8,2,3,color); fill(23,8,2,3,color);
      fill(7,9,4,1,color); fill(21,9,4,1,color);
      for (let xx = 10; xx <= 20; xx += 2) fill(xx,6,1,1,dk(color,0.65));
      for (let xx = 9; xx <= 21; xx += 2) fill(xx,7,1,1,dk(color,0.65));
      fill(7,8,1,3,dk(color,0.58)); fill(24,8,1,3,dk(color,0.58)); break;

    case 4: // Long Flowing
      fill(9,6,14,4,color);
      fill(7,9,3,14,color); fill(22,9,3,14,color);
      fill(8,18,2,5,color); fill(22,18,2,5,color);
      fill(8,9,1,9,dk(color)); fill(24,9,1,9,dk(color));
      fill(11,5,10,1,color); fill(10,6,12,1,color);
      fill(9,6,2,1,dk(color,0.80)); fill(21,6,2,1,dk(color,0.80)); break;

    case 7: // Afro
      fill(9,4,14,4,color); fill(8,5,16,5,color);
      fill(7,7,2,5,color); fill(23,7,2,5,color);
      fill(9,4,1,2,dk(color)); fill(22,4,1,2,dk(color));
      fill(14,3,4,1,color); break;

    case 14: // Flat Top Fade
      fill(10,5,12,2,color); fill(9,6,14,2,color); fill(9,8,14,1,color); break;

    case 17: // Short Fade
      fill(10,6,12,3,color); fill(9,8,14,1,color);
      fill(9,9,5,1,color); fill(18,9,5,1,color);
      fill(10,9,3,1,dk(color,0.72)); fill(19,9,3,1,dk(color,0.72));
      fill(13,6,2,1,dk(color,0.75)); fill(17,6,2,1,dk(color,0.75));
      fill(11,7,2,1,dk(color,0.80)); break;

    case 20: // Modern Crop
      fill(9,5,14,4,color); fill(10,4,12,1,color);
      fill(9,8,5,1,color); fill(18,8,5,1,color);
      fill(8,9,2,2,dk(color,0.60)); fill(22,9,2,2,dk(color,0.60));
      fill(11,5,2,1,dk(color,0.70)); fill(14,4,2,1,dk(color,0.70));
      fill(17,5,2,1,dk(color,0.70)); fill(20,5,2,1,dk(color,0.72));
      fill(9,8,14,1,dk(color,0.65)); break;

    case 25: // Caesar Cut
      fill(10,7,12,2,color); fill(9,8,14,1,color);
      fill(9,9,4,1,color); fill(19,9,4,1,color);
      fill(10,7,3,1,darken(color,0.68));
      fill(15,7,3,1,darken(color,0.68));
      fill(19,7,2,1,darken(color,0.68)); break;

    default: // fallback short crew
      fill(9,6,14,3,color); fill(8,8,16,1,color);
      fill(7,7,2,4,color); fill(23,7,2,4,color); break;
  }
}

function drawBrows(style: string, fill: Fill, color: string): void {
  switch (style) {
    case 'thick':
      fill(10,13,5,2,color); fill(17,13,5,2,color);
      fill(10,13,1,1,darken(color,0.75)); fill(21,13,1,1,darken(color,0.75)); break;
    case 'thin':
      fill(10,14,5,1,color); fill(17,14,5,1,color); break;
    case 'bushy':
      fill(9,13,6,2,color); fill(17,13,6,2,color);
      fill(9,12,2,1,darken(color,0.75)); fill(21,12,2,1,darken(color,0.75)); break;
    case 'arched':
      fill(10,13,5,1,color); fill(17,13,5,1,color);
      fill(9,12,1,1,darken(color,0.70)); fill(20,12,1,1,darken(color,0.70)); break;
    default: // natural
      fill(10,14,5,1,color); fill(17,14,5,1,color);
      fill(10,13,1,1,darken(color,0.80)); fill(21,13,1,1,darken(color,0.80));
  }
}

function drawFacial(style: string, fill: Fill, color: string): void {
  const dk = (f: number) => darken(color, f);
  switch (style) {
    case 'mustache':
      fill(11,22,1,1,color); fill(20,22,1,1,color);
      fill(11,23,10,2,color);
      fill(12,25,8,1,dk(0.62));
      fill(13,23,6,1,dk(0.88)); break;
    case 'pencil_stache':
      fill(13,24,7,1,color);
      fill(13,24,1,1,dk(0.75)); fill(19,24,1,1,dk(0.75)); break;
    case 'goatee':
      fill(14,26,4,2,color); break;
    case 'anchor_beard':
      fill(13,24,6,1,color);
      fill(15,26,2,2,color);
      fill(14,28,4,1,color);
      fill(12,27,2,1,color); fill(18,27,2,1,color); break;
    case 'fu_manchu':
      fill(13,24,6,1,color);
      fill(13,25,2,4,color); fill(18,25,2,4,color); break;
    default: break;
  }
}

/** Draw ears — positioned based on face shape */
function drawEars(fill: Fill, skin: string, faceIdx: number): void {
  const earColor = darken(skin, 0.88);
  const earShadow = darken(skin, 0.65);

  switch (faceIdx) {
    case 1: // Sharp / narrower head
      fill(6,15,2,5,earColor); fill(24,15,2,5,earColor);
      fill(6,16,1,3,earShadow); fill(25,16,1,3,earShadow);
      break;
    case 2: // Strong Jaw / wider
      fill(5,14,2,6,earColor); fill(25,14,2,6,earColor);
      fill(5,15,1,4,earShadow); fill(26,15,1,4,earShadow);
      break;
    case 5: // Athletic
      fill(6,13,2,6,earColor); fill(24,13,2,6,earColor);
      fill(6,14,1,4,earShadow); fill(25,14,1,4,earShadow);
      break;
    default: // Default rounder head
      fill(6,14,2,6,earColor); fill(24,14,2,6,earColor);
      fill(6,15,1,4,earShadow); fill(25,15,1,4,earShadow);
  }
}

/** Draw a Nathan Brooks-style portrait into the given canvas rect. */
export function drawPortrait(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  cfg: PortraitConfig,
): void {
  const GW = 32, GH = 40;
  const px = w / GW, py = h / GH;
  ctx.imageSmoothingEnabled = false;

  const fill: Fill = (cx, cy, cw, ch, color) => {
    if (color === 'transparent') return;
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(x + cx * px),
      Math.round(y + cy * py),
      Math.ceil(cw * px),
      Math.ceil(ch * py),
    );
  };

  const skin = SKIN[cfg.skinTone] ?? SKIN[3]!;

  // ── Background ─────────────────────────────────────────────────────────
  fill(0,0,GW,GH,'#161e2e');
  fill(2,1,GW-4,5,'#1e2c42');
  fill(4,2,GW-8,4,'#243450');
  fill(0,0,2,GH,'#0c1218');
  fill(GW-2,0,2,GH,'#0c1218');
  fill(0,GH-3,GW,3,'#0c1218');

  // ── Clothing / shoulders ───────────────────────────────────────────────
  fill(0,33,GW,7,cfg.clothingColor);
  fill(2,31,28,2,cfg.clothingColor);
  fill(11,31,10,1,lighten(cfg.clothingColor,1.25));

  // ── Neck ──────────────────────────────────────────────────────────────
  fill(11,28,10,5,skin);
  fill(12,32,8,1,darken(skin));
  fill(11,30,1,3,darken(skin,0.80)); 
  fill(20,30,1,3,darken(skin,0.80));

  // ── Face shape + Ears ─────────────────────────────────────────────────
  drawEars(fill, skin, cfg.faceIdx);

  switch (cfg.faceIdx) {
    case 1: // Sharp
      fill(13,5,6,1,skin); fill(12,6,8,1,skin); fill(11,7,10,1,skin);
      fill(10,8,12,1,skin); fill(9,9,14,16,skin);
      fill(10,25,12,2,skin); fill(12,27,8,1,skin);
      fill(9,22,1,5,darken(skin)); fill(22,22,1,5,darken(skin)); break;

    case 2: // Strong Jaw
      fill(11,5,10,1,skin); fill(10,6,12,1,skin); fill(9,7,14,1,skin);
      fill(8,8,16,1,skin); fill(7,9,18,13,skin); fill(6,19,20,9,skin);
      fill(7,28,18,1,skin); fill(9,29,14,1,skin);
      fill(6,21,1,6,darken(skin,0.72)); fill(25,21,1,6,darken(skin,0.72)); break;

    case 5: // Athletic
      fill(13,5,6,1,skin); fill(12,6,8,1,skin); fill(11,7,10,1,skin);
      fill(9,8,14,1,skin); fill(8,9,16,20,skin);
      fill(9,29,14,1,skin); fill(11,30,10,1,skin);
      fill(8,22,1,5,darken(skin)); fill(23,22,1,5,darken(skin));
      fill(8,16,1,6,darken(skin,0.78)); fill(23,16,1,6,darken(skin,0.78)); break;

    default: // 0=Default (rounder)
      fill(12,5,8,1,skin); fill(11,6,10,1,skin); fill(10,7,12,1,skin);
      fill(8,8,16,1,skin); fill(7,9,18,20,skin);
      fill(8,29,16,1,skin); fill(10,30,12,1,skin);
      fill(7,22,1,5,darken(skin)); fill(24,22,1,5,darken(skin)); break;
  }

  // ── Skin shading (refined layers) ─────────────────────────────────────
  // Highlight
  fill(13,9,6,3,lighten(skin,1.12));   // forehead
  fill(15,12,2,6,lighten(skin,1.07));   // nose bridge
  // Mid-light
  fill(10,17,3,4,lighten(skin,1.04));
  fill(19,17,3,4,lighten(skin,1.04));
  // Shadow
  fill(8,11,2,10,darken(skin,0.84));
  fill(22,11,2,10,darken(skin,0.84));
  fill(10,18,3,2,darken(skin,0.88));
  fill(19,18,3,2,darken(skin,0.88));
  fill(8,21,3,5,darken(skin,0.83));
  fill(21,21,3,5,darken(skin,0.83));
  // Deep shadow
  fill(13,23,1,3,darken(skin,0.79));
  fill(18,23,1,3,darken(skin,0.79));
  fill(13,27,6,2,darken(skin,0.75));

  // ── Hair ──────────────────────────────────────────────────────────────
  drawHair(cfg.hairIdx, fill, cfg.hairColor);

  // ── Brows ─────────────────────────────────────────────────────────────
  drawBrows(cfg.eyebrowStyle, fill, cfg.hairColor);

  // ── Eyes ──────────────────────────────────────────────────────────────
  fill(11,14,4,1,darken(skin,0.52)); fill(18,14,4,1,darken(skin,0.52)); // eye sockets
  fill(11,15,4,1,'#1a1010'); fill(18,15,4,1,'#1a1010');                 // iris base
  fill(11,16,4,2,'#f0ece0'); fill(18,16,4,2,'#f0ece0');                 // sclera
  fill(11,18,4,1,darken(skin,0.80)); fill(18,18,4,1,darken(skin,0.80)); // lower lid
  fill(12,16,2,2,cfg.eyeColor); fill(19,16,2,2,cfg.eyeColor);           // eye color
  fill(13,17,1,1,'#080404'); fill(20,17,1,1,'#080404');                 // pupil
  fill(12,16,1,1,'rgba(255,255,255,0.85)');                             // eye shine
  fill(19,16,1,1,'rgba(255,255,255,0.85)');
  fill(11,17,1,1,darken(skin,0.68)); fill(18,17,1,1,darken(skin,0.68)); // lash line

  // ── Nose ──────────────────────────────────────────────────────────────
  fill(15,19,2,2,darken(skin,0.82));
  fill(14,21,4,1,darken(skin,0.88));
  fill(14,22,1,1,darken(skin,0.55)); fill(17,22,1,1,darken(skin,0.55));
  fill(16,19,1,2,darken(skin,0.94));

  // ── Mouth ─────────────────────────────────────────────────────────────
  fill(14,24,4,1,darken(skin,0.72));
  fill(13,25,6,1,'#5a2418');
  fill(12,25,1,1,darken(skin,0.62)); fill(19,25,1,1,darken(skin,0.62));
  fill(14,26,4,1,darken(skin,0.90));
  fill(14,27,4,1,darken(skin,0.80));

  // ── Facial hair ───────────────────────────────────────────────────────
  drawFacial(cfg.facialHair, fill, cfg.hairColor);

  // ── Card frame ────────────────────────────────────────────────────────
  ctx.strokeStyle = 'rgba(255,255,255,0.30)';
  ctx.lineWidth = 1;
  ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(w) - 1, Math.round(h) - 1);
}