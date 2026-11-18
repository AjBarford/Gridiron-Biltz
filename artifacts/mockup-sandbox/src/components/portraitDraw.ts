/**
 * Self-contained portrait drawing helper for mockup sandbox.
 * Mirrors the logic from staffPortrait.ts — inlined so the mockup
 * sandbox doesn't need to import from the game engine.
 *
 * GW=32 × GH=40 pixel grid, scaled to any canvas rect.
 * Optimized: Structural hair asset grids, face shape matrices,
 * customized archetype layout maps, and dead-eye alignment fixes.
 */

export interface PortraitConfig {
  skinTone: number;      // 0-7 index into SKIN palette
  faceIdx: number;       // 0-7 face shape archetype index
  hairIdx: number;       // 0-25 hair style selection index
  hairColor: string;     // hex color string
  eyeColor: string;      // hex color string
  eyebrowStyle: string;  // 'natural'|'thick'|'thin'|'arched'|'bushy'
  facialHair: string;    // 'none'|'mustache'|'pencil_stache'|'goatee'|'anchor_beard'|'fu_manchu'|'stubble'|'full_beard'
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
  const hl = (c: string, f = 1.18) => lighten(c, f);

  // Structural coordinate Y offset to align with face placement baseline shifts
  const ho = 2; 

  switch (i) {
    case 0: // Short Crew Cut
      fill(9, 4 + ho, 14, 1, color);
      fill(8, 5 + ho, 16, 4, color);
      fill(7, 7 + ho, 2, 4, color);
      fill(23, 7 + ho, 2, 4, color);
      fill(7, 9 + ho, 3, 1, color);
      fill(22, 9 + ho, 3, 1, color);
      fill(10, 5 + ho, 2, 1, dk(color));
      fill(14, 4 + ho, 2, 1, dk(color));
      fill(18, 5 + ho, 2, 1, dk(color));
      fill(22, 5 + ho, 2, 1, dk(color));
      fill(7, 7 + ho, 1, 4, dk(color, 0.65));
      fill(24, 7 + ho, 1, 4, dk(color, 0.65));
      break;

    case 1: // Classic Undercut
      fill(9, 3 + ho, 14, 2, color);
      fill(8, 5 + ho, 16, 3, color);
      fill(8, 8 + ho, 3, 2, color);
      fill(21, 8 + ho, 3, 2, color);
      fill(10, 4 + ho, 12, 1, hl(color));
      fill(7, 8 + ho, 1, 3, dk(color, 0.5));
      fill(24, 8 + ho, 1, 3, dk(color, 0.5));
      break;

    case 2: // Slicked Back Premium
      fill(9, 4 + ho, 14, 2, color);
      fill(8, 6 + ho, 16, 4, color);
      fill(8, 10 + ho, 2, 2, color);
      fill(22, 10 + ho, 2, 2, color);
      for (let x = 10; x <= 20; x += 2) {
        fill(x, 4 + ho, 1, 4, hl(color, 1.12));
      }
      break;

    case 3: // Side Part Clean
      fill(8, 4 + ho, 7, 2, color);
      fill(16, 4 + ho, 8, 2, dk(color, 0.8));
      fill(8, 6 + ho, 16, 4, color);
      fill(7, 8 + ho, 2, 3, color);
      fill(23, 8 + ho, 2, 3, color);
      break;

    case 4: // Long Flowing Tresses
      fill(9, 4 + ho, 14, 4, color);
      fill(7, 8 + ho, 18, 11, color);
      fill(6, 12 + ho, 2, 13, dk(color));
      fill(24, 12 + ho, 2, 13, dk(color));
      fill(5, 16 + ho, 1, 9, dk(color, 0.6));
      fill(26, 16 + ho, 1, 9, dk(color, 0.6));
      break;

    case 5: // Buzz Cut Fine
      fill(9, 5 + ho, 14, 3, color);
      fill(8, 7 + ho, 16, 1, color);
      fill(7, 7 + ho, 2, 3, color);
      fill(23, 7 + ho, 2, 3, color);
      for (let xx = 9; xx <= 22; xx += 2) {
        fill(xx, 6 + ho, 1, 1, dk(color, 0.65));
      }
      break;

    case 6: // Pompadour High Volume
      fill(10, 1 + ho, 12, 3, color);
      fill(8, 4 + ho, 16, 4, color);
      fill(7, 8 + ho, 3, 3, color);
      fill(22, 8 + ho, 3, 3, color);
      fill(11, 2 + ho, 10, 2, hl(color));
      break;

    case 7: // Textured Afro Silhouette
      fill(8, 3 + ho, 16, 5, color);
      fill(7, 5 + ho, 18, 5, color);
      fill(6, 7 + ho, 20, 4, color);
      fill(6, 8 + ho, 1, 3, dk(color, 0.7));
      fill(25, 8 + ho, 1, 3, dk(color, 0.7));
      break;

    case 8: // Top Knot Samurai Bun
      fill(13, 1 + ho, 6, 4, color);
      fill(14, 2 + ho, 4, 2, hl(color));
      fill(9, 5 + ho, 14, 4, dk(color, 0.85));
      fill(8, 8 + ho, 16, 2, dk(color, 0.75));
      break;

    case 9: // The Textured Edgar Cut
      fill(10, 5 + ho, 12, 2, color);
      fill(9, 7 + ho, 14, 4, color);
      fill(9, 11 + ho, 14, 1, color);
      fill(10, 12 + ho, 12, 1, dk(color, 0.60));
      fill(8, 8 + ho, 1, 3, dk(color, 0.65));
      fill(23, 8 + ho, 1, 3, dk(color, 0.65));
      break;

    case 10: // Mid Fade Velvet Wave
      fill(10, 6 + ho, 12, 4, color);
      fill(9, 8 + ho, 14, 2, color);
      fill(8, 9 + ho, 1, 2, dk(color, 0.55));
      fill(23, 9 + ho, 1, 2, dk(color, 0.55));
      fill(11, 7 + ho, 10, 1, 'rgba(0, 0, 0, 0.15)');
      fill(10, 8 + ho, 12, 1, 'rgba(255, 255, 255, 0.08)');
      break;

    case 11: // Fluffy Broccoli Perm
      fill(9, 2 + ho, 14, 5, color);
      fill(8, 4 + ho, 16, 5, color);
      fill(7, 6 + ho, 18, 3, color);
      fill(10, 3 + ho, 2, 2, hl(color));
      fill(15, 2 + ho, 3, 1, hl(color));
      fill(19, 3 + ho, 2, 2, hl(color));
      fill(12, 4 + ho, 2, 1, dk(color, 0.65));
      fill(17, 5 + ho, 2, 1, dk(color, 0.65));
      break;

    case 12: // Bleached Buzz / Dread Bun Hybrid Graphic
      const bleached = '#e3dca8';
      fill(9, 5 + ho, 14, 4, bleached);
      fill(8, 7 + ho, 16, 2, bleached);
      fill(8, 8 + ho, 1, 2, dk(bleached, 0.70));
      fill(23, 8 + ho, 1, 2, dk(bleached, 0.70));
      fill(23, 7 + ho, 2, 1, '#ff6496'); // Neon Pink Accents
      fill(22, 8 + ho, 4, 1, '#ff6496');
      break;

    case 13: // Modern Mullet / Shag Wolf
      fill(10, 4 + ho, 12, 4, color);
      fill(9, 6 + ho, 14, 4, color);
      fill(11, 10 + ho, 2, 1, color);
      fill(19, 10 + ho, 2, 1, color);
      fill(7, 12 + ho, 2, 8, dk(color));
      fill(23, 12 + ho, 2, 8, dk(color));
      fill(6, 14 + ho, 2, 9, dk(color, 0.62));
      fill(24, 14 + ho, 2, 9, dk(color, 0.62));
      break;

    case 14: // Flat Top Fade Traditional
      fill(9, 3 + ho, 14, 4, color);
      fill(9, 7 + ho, 14, 2, color);
      fill(8, 8 + ho, 16, 1, dk(color, 0.8));
      break;

    case 15: // Mohawk Alternative Punk
      fill(14, 2 + ho, 4, 5, color);
      fill(13, 5 + ho, 6, 10, color);
      fill(14, 15 + ho, 4, 4, dk(color));
      fill(15, 3 + ho, 2, 4, hl(color));
      break;

    case 16: // Shaved Sides Dreads
      fill(11, 2 + ho, 10, 4, color);
      fill(10, 5 + ho, 12, 3, color);
      fill(6, 8 + ho, 2, 8, dk(color, 0.7));
      fill(24, 8 + ho, 2, 8, dk(color, 0.7));
      break;

    case 17: // Short Shadow Fade
      fill(10, 5 + ho, 12, 3, color);
      fill(9, 7 + ho, 14, 2, color);
      fill(8, 8 + ho, 1, 2, dk(color, 0.6));
      fill(23, 8 + ho, 1, 2, dk(color, 0.6));
      break;

    case 18: // Bowl Cut Mod Retro
      fill(8, 5 + ho, 16, 5, color);
      fill(7, 7 + ho, 18, 4, color);
      fill(7, 11 + ho, 18, 1, dk(color, 0.7));
      break;

    case 19: // Emo / Scene Long Fringe Swoop
      fill(7, 4 + ho, 17, 4, color);
      fill(6, 6 + ho, 19, 4, color);
      fill(6, 10 + ho, 8, 3, color);
      fill(5, 9 + ho, 2, 6, dk(color));
      break;

    case 20: // Modern Messy Crop
      fill(9, 4 + ho, 14, 4, color);
      fill(10, 3 + ho, 12, 1, color);
      fill(8, 8 + ho, 16, 2, dk(color, 0.65));
      break;

    case 21: // Balding / Receding Ring Line
      fill(7, 8 + ho, 2, 8, color);
      fill(23, 8 + ho, 2, 8, color);
      fill(8, 14 + ho, 16, 2, color);
      break;

    case 22: // Curtain Middle Part
      fill(8, 4 + ho, 7, 3, color);
      fill(17, 4 + ho, 7, 3, color);
      fill(7, 7 + ho, 6, 4, color);
      fill(19, 7 + ho, 6, 4, color);
      break;

    case 23: // High & Tight Military Cut
      fill(11, 4 + ho, 10, 2, color);
      fill(10, 6 + ho, 12, 1, color);
      fill(8, 7 + ho, 16, 1, dk(color, 0.5));
      break;

    case 24: // Dreadlocks Full Crown
      fill(7, 3 + ho, 18, 6, color);
      for (let d = 6; d <= 25; d += 2) {
        fill(d, 5 + ho, 1, 14, dk(color, 0.85));
      }
      break;

    case 25: // Caesar Cut Traditional
      fill(10, 6 + ho, 12, 2, color);
      fill(9, 8 + ho, 14, 2, color);
      fill(9, 10 + ho, 14, 1, dk(color, 0.68));
      break;

    default: // Global Fallback
      fill(8, 4 + ho, 16, 5, color);
      fill(7, 6 + ho, 18, 3, color);
      break;
  }
}

function drawBrows(style: string, fill: Fill, color: string): void {
  const bo = 2; // Alignment anchor mirroring head Y translations
  switch (style) {
    case 'thick':
      fill(9, 12 + bo, 5, 2, color); fill(18, 12 + bo, 5, 2, color);
      fill(9, 12 + bo, 1, 1, darken(color, 0.75)); fill(22, 12 + bo, 1, 1, darken(color, 0.75));
      break;
    case 'thin':
      fill(9, 13 + bo, 5, 1, color); fill(18, 13 + bo, 5, 1, color);
      break;
    case 'bushy':
      fill(8, 12 + bo, 6, 2, color); fill(18, 12 + bo, 6, 2, color);
      fill(8, 11 + bo, 2, 1, darken(color, 0.75)); fill(22, 11 + bo, 2, 1, darken(color, 0.75));
      break;
    case 'arched':
      fill(9, 13 + bo, 5, 1, color); fill(18, 13 + bo, 5, 1, color);
      fill(8, 12 + bo, 2, 1, darken(color, 0.70)); fill(22, 12 + bo, 2, 1, darken(color, 0.70));
      break;
    default: // Natural Baseline
      fill(9, 13 + bo, 5, 1, color); fill(18, 13 + bo, 5, 1, color);
      fill(9, 12 + bo, 1, 1, darken(color, 0.80)); fill(22, 12 + bo, 1, 1, darken(color, 0.80));
      break;
  }
}

function drawFacial(style: string, fill: Fill, color: string): void {
  const fo = 2; // Alignment anchor mirroring head Y translations
  const dk = (f: number) => darken(color, f);

  switch (style) {
    case 'mustache':
      fill(11, 23 + fo, 10, 1, color);
      fill(10, 24 + fo, 12, 1, dk(0.85));
      break;
    case 'pencil_stache':
      fill(12, 23 + fo, 8, 1, color);
      break;
    case 'goatee':
      fill(13, 25 + fo, 6, 3, color);
      fill(12, 25 + fo, 8, 1, dk(0.75));
      break;
    case 'anchor_beard':
      fill(11, 23 + fo, 10, 1, color);
      fill(13, 24 + fo, 6, 4, color);
      fill(9, 22 + fo, 2, 3, color);
      fill(21, 22 + fo, 2, 3, color);
      break;
    case 'fu_manchu':
      fill(11, 23 + fo, 10, 1, color);
      fill(10, 24 + fo, 2, 4, color);
      fill(20, 24 + fo, 2, 4, color);
      break;
    case 'stubble':
      fill(9, 22 + fo, 14, 5, 'rgba(0, 0, 0, 0.18)');
      break;
    case 'full_beard':
      fill(9, 22 + fo, 14, 6, color);
      fill(8, 20 + fo, 2, 4, dk(0.8));
      fill(22, 20 + fo, 2, 4, dk(0.8));
      fill(10, 28 + fo, 12, 2, dk(0.65));
      break;
    default:
      break;
  }
}

function drawEars(fill: Fill, skin: string, faceIdx: number): void {
  const eo = 2; // Alignment anchor mirroring head Y translations
  const earColor = darken(skin, 0.85);
  const earShadow = darken(skin, 0.70);
  const offset = (faceIdx === 2 || faceIdx === 6) ? 1 : 0; 

  fill(6 - offset, 13 + eo, 2, 6, earColor);
  fill(24 + offset, 13 + eo, 2, 6, earColor);
  fill(6 - offset, 14 + eo, 1, 4, earShadow);
  fill(25 + offset, 14 + eo, 1, 4, earShadow);
}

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

  const skin = SKIN[cfg.skinTone] ?? SKIN[0]!;
  const hl1 = lighten(skin, 1.06);
  const sh1 = darken(skin, 0.86);
  const sh2 = darken(skin, 0.73);

  // ── Background Frame Pass ───────────────────────────────────────────────
  fill(0, 0, GW, GH, '#161e2e');

  // Offset variables configuring dynamic modular geometry changes across presets
  const headOffsetY = 2;
  let slimMod = 0;
  let jawWidthMod = 0;
  let eyeGapMod = 0;
  let eyeHeightMod = 3; 

  // ── Structural Character Archetype Switch ───────────────────────────────
  switch (cfg.faceIdx) {
    case 1: // SHARP
      slimMod = 2;
      jawWidthMod = 4;
      eyeGapMod = -1;
      fill(9, 6 + headOffsetY, 14, 18, skin);
      fill(10, 24 + headOffsetY, 12, 2, skin);
      fill(12, 26 + headOffsetY, 8, 2, sh1);
      break;

    case 2: // STRONG JAW
      slimMod = -2;
      jawWidthMod = -4;
      fill(7, 6 + headOffsetY, 18, 17, skin);
      fill(6, 14 + headOffsetY, 20, 10, skin);
      fill(7, 24 + headOffsetY, 18, 3, sh1);
      break;

    case 3: // ROUND
      slimMod = -1;
      jawWidthMod = -2;
      eyeGapMod = 1;
      fill(7, 7 + headOffsetY, 18, 16, skin);
      fill(8, 13 + headOffsetY, 16, 11, skin);
      fill(10, 24 + headOffsetY, 12, 2, sh1);
      break;

    case 4: // VETERAN
      fill(8, 6 + headOffsetY, 16, 18, skin);
      fill(9, 24 + headOffsetY, 14, 3, sh1);
      break;

    case 5: // ATHLETIC
      jawWidthMod = -1;
      eyeHeightMod = 2; 
      fill(8, 5 + headOffsetY, 16, 20, skin);
      fill(9, 25 + headOffsetY, 14, 2, sh1);
      break;

    case 6: // FIERCE
      jawWidthMod = -2;
      eyeHeightMod = 2;
      eyeGapMod = -1;
      fill(7, 5 + headOffsetY, 18, 19, skin);
      fill(8, 24 + headOffsetY, 16, 3, sh1);
      break;

    default: // 0 = DEFAULT ROUNDED
      fill(8, 6 + headOffsetY, 16, 18, skin);
      fill(9, 24 + headOffsetY, 14, 3, sh1);
      break;
  }

  // Linear ambient shadow occlusion profiles mapping skin surfaces
  fill(8 + (slimMod / 2), 6 + headOffsetY, 1, 16, sh1);
  fill(23 - (slimMod / 2), 6 + headOffsetY, 1, 16, sh1);

  // ── Component Renderer Executions ───────────────────────────────────────
  drawEars(fill, skin, cfg.faceIdx);

  // Balanced neck thickness tracking 
  const neckW = (cfg.faceIdx === 1) ? 6 : (cfg.faceIdx === 2 || cfg.faceIdx === 6) ? 8 : 7;
  const neckX = 16 - (neckW >> 1);
  const neckTopY = 26 + headOffsetY;

  fill(neckX, neckTopY, neckW, 6, skin);
  fill(neckX, neckTopY, 1, 6, sh1);
  fill(neckX + neckW - 1, neckTopY, 1, 6, sh1);
  fill(neckX, neckTopY, neckW, 1, sh2);

  // Lower Apparel Layers
  const clothColor = cfg.clothingColor;
  const clothDark = darken(clothColor, 0.65);
  fill(0, 34, GW, 6, clothColor);
  fill(2, 32, 28, 2, clothColor);
  fill(11, 32, 10, 1, lighten(clothColor, 1.25));
  fill(13, 32, 6, 2, clothDark);

  // Features
  drawHair(cfg.hairIdx, fill, cfg.hairColor);

  let browRow = 12 + headOffsetY;
  if (cfg.faceIdx === 6) { 
    fill(9, browRow + 1, 6, 2, darken(cfg.hairColor, 0.7));
    fill(17, browRow + 1, 6, 2, darken(cfg.hairColor, 0.7));
  } else {
    drawBrows(cfg.eyebrowStyle, fill, cfg.hairColor);
  }

  // ── Restructured Eye Grid Alignments ────────────────────────────────────
  const baseEyeRow = 14 + headOffsetY;
  const frameColor = '#120d0d';

  // Left Eye Block
  const lx = 9 + eyeGapMod;
  fill(lx, baseEyeRow, 5, 3, sh1);
  fill(lx, baseEyeRow, 5, eyeHeightMod, '#ffffff');
  fill(lx + 1, baseEyeRow, 2, eyeHeightMod, cfg.eyeColor);
  fill(lx + 2, baseEyeRow, 1, 1, '#000000'); 
  fill(lx, baseEyeRow, 5, 1, frameColor);   

  // Right Eye Block
  const rx = 18 - eyeGapMod;
  fill(rx, baseEyeRow, 5, 3, sh1);
  fill(rx, baseEyeRow, 5, eyeHeightMod, '#ffffff');
  fill(rx + 2, baseEyeRow, 2, eyeHeightMod, cfg.eyeColor);
  fill(rx + 2, baseEyeRow, 1, 1, '#000000'); 
  fill(rx, baseEyeRow, 5, 1, frameColor);   

  // ── Central Nose Anchor ─────────────────────────────────────────────────
  const noseRow = 14 + headOffsetY;
  fill(15, noseRow, 2, 7, sh1);
  fill(15, noseRow + 5, 2, 1, hl1);
  fill(14, noseRow + 6, 4, 1, sh2); 

  // ── Mouth Matrix Formulas ───────────────────────────────────────────────
  const mouthRow = 22 + headOffsetY;
  const lipTone = '#6e3532';
  const lineTone = '#400c10';

  if (cfg.faceIdx === 6) {
    fill(13, mouthRow + 1, 6, 1, lineTone);
  } else if (cfg.faceIdx === 5) {
    fill(12, mouthRow, 8, 2, lipTone);
    fill(13, mouthRow, 6, 1, lineTone);
    fill(20, mouthRow - 1, 1, 1, lineTone);
  } else if (cfg.faceIdx === 2) {
    fill(11, mouthRow, 10, 2, lipTone);
    fill(12, mouthRow, 8, 1, lineTone);
  } else {
    fill(12, mouthRow, 8, 2, lipTone);
    fill(13, mouthRow, 6, 1, lineTone);
  }

  // ── Age Line Crease Multipliers ─────────────────────────────────────────
  if (cfg.faceIdx === 4) {
    const wrinkle = darken(skin, 0.8);
    fill(12, 10 + headOffsetY, 8, 1, wrinkle); 
    fill(9, 17 + headOffsetY, 4, 1, wrinkle);  
    fill(19, 17 + headOffsetY, 4, 1, wrinkle); 
    fill(11, 22 + headOffsetY, 1, 3, wrinkle); 
    fill(20, 22 + headOffsetY, 1, 3, wrinkle);
  }

  // Facial Hair Overlay Execution
  if (cfg.facialHair && cfg.facialHair !== 'none') {
    drawFacial(cfg.facialHair, fill, cfg.hairColor);
  }

  // ── Card Framing Strokes ────────────────────────────────────────────────
  ctx.strokeStyle = 'rgba(255,255,255,0.30)';
  ctx.lineWidth = 1;
  ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(w) - 1, Math.round(h) - 1);
}