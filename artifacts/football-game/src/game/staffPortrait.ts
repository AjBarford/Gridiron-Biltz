/**
 * Ultimate 2D pixel-art portrait renderer for Staff & Player Identity profiles.
 * Optimized for a unified 48x48 viewport matrix with natural neck integration,
 * lowered clothing lines, and aggressive silhouette separation.
 */

import {
  type StaffAppearance,
  staffAppearanceWithDefaults,
} from "./staffProfile";
import { FACE_PRESETS } from "./appearanceCatalog";

const _faceImgs: Record<number, HTMLImageElement> = {};
function _loadFaceImg(idx: number, src: string): void {
  if (_faceImgs[idx]) return;
  const img = new Image();
  img.src = src;
  _faceImgs[idx] = img;
}
_loadFaceImg(8, '/portraits/bald-goatee.jpeg');

export function isFaceImgPreset(faceIdx: number): boolean {
  // Only preset 8 has a real image. Later catalog entries are procedural
  // pixel faces and must never take the image-only path.
  return faceIdx === 8;
}

const SKIN: readonly string[] = [
  '#fcdcbd', '#eac29a', '#d49b6f', '#b07a4f',
  '#8a5a35', '#6b4022', '#4a2a14', '#2e1808',
];

const HAIR: Record<string, string> = {
  black: '#14110f', brown: '#5d3a21', blonde: '#d1a256', red: '#9c2d17',
  auburn: '#703014', gray: '#8a8a8a', white: '#e6e6e6', bald: 'transparent',
};

const EYES: Record<string, string> = {
  brown: '#381e0f', blue: '#1c4a8a', green: '#1e5c2b',
  hazel: '#63481b', gray: '#525d61', amber: '#9c6613',
};

const CLOTH: Record<string, string> = {
  sideline_suit: '#161b26', hoodie: '#242424', polo: '#133b73',
  formal: '#05050d', tracksuit: '#2e2e2e',
};

type Fill = (cx: number, cy: number, cw: number, ch: number, color: string) => void;

function renderGridPixel(
  ctx: CanvasRenderingContext2D,
  baseX: number, baseY: number,
  px: number, py: number,
  cx: number, cy: number, cw: number, ch: number,
  color: string
): void {
  if (color === 'transparent') return;
  ctx.fillStyle = color;
  ctx.fillRect(
    (baseX + cx * px) | 0,
    (baseY + cy * py) | 0,
    (cw * px + 0.5) | 0,
    (ch * py + 0.5) | 0
  );
}

function darken(hex: string, by = 0.76): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const v = parseInt(m[1]!, 16);
  const r = Math.max(0, Math.floor(((v >> 16) & 0xff) * by));
  const g = Math.max(0, Math.floor(((v >> 8) & 0xff) * by));
  const b = Math.max(0, Math.floor((v & 0xff) * by));
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}

function lighten(hex: string, by = 1.14): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const v = parseInt(m[1]!, 16);
  const r = Math.min(255, Math.floor(((v >> 16) & 0xff) * by));
  const g = Math.min(255, Math.floor(((v >> 8) & 0xff) * by));
  const b = Math.min(255, Math.floor((v & 0xff) * by));
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}

export function isBaldHairStyle(hairStyle: string | undefined, hairColor: string | undefined): boolean {
  if (!hairStyle) return hairColor === 'bald';
  const normalized = hairStyle.trim().toLowerCase();
  return (
    normalized === 'bold' || normalized === 'bald' ||
    normalized === 'none' || normalized === 'shaved' ||
    normalized === 'shaved_head' || hairColor === 'bald'
  );
}

export function resolveFaceShapeId(faceShape: string | undefined, faceIdx: number | undefined): number {
  const shapeIds: Record<string, number> = {
    default: 0, classic: 0, gentle: 0, southeast_asian: 0, nordic: 0,
    sharp: 1, narrow: 1, slim: 1, defined: 1, tapered: 1, long_face: 1,
    diamond: 1, latin: 1, lean_tall: 1,
    strong: 2, wide: 2, square: 2, strong_jaw: 2, broad: 2, bulky: 2,
    mixed: 2, heroic: 2, square_cheek: 2, broad_forehead: 2,
    round: 3, soft: 3, east_asian: 3, short_chin: 3, soft_chin: 3,
    round_jaw: 3,
    veteran: 4, old: 4, grizzled: 4,
    athletic: 5, profile: 5, young: 5, compact: 5, high_cheek: 5,
    fierce: 6, intense: 6, angular: 6, latin_2: 6, flat_brow: 6, deep_set: 6,
  };
  if (faceShape) {
    const key = faceShape.trim().toLowerCase().replace(/[ -]+/g, "_");
    const direct = shapeIds[key];
    if (direct !== undefined) return direct;
  }

  const catalogLength = FACE_PRESETS.length;
  const rawIndex = Number.isFinite(faceIdx) ? Math.trunc(faceIdx ?? 0) : 0;
  const safeIndex = ((rawIndex % catalogLength) + catalogLength) % catalogLength;
  const presetId = FACE_PRESETS[safeIndex]?.id ?? "default";
  return shapeIds[presetId] ?? 0;
}

export function drawStaffPortrait(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  appearance: StaffAppearance,
  opts: { showFrame?: boolean } = {},
): void {
  const a = staffAppearanceWithDefaults(appearance);

  if (isFaceImgPreset(a.faceIdx) && _drawImgPortrait(ctx, x, y, w, h, a.faceIdx, a, opts)) return;

  const GW = 48, GH = 48;
  const px = w / GW, py = h / GH;
  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;

  const fill: Fill = (cx, cy, cw, ch, color) => {
    renderGridPixel(ctx, x, y, px, py, cx, cy, cw, ch, color);
  };

  const skin = SKIN[a.skinTone] ?? SKIN[1]!;
  const hairColor = HAIR[a.hairColor] ?? '#5d3a21';
  const clothColor = CLOTH[a.clothing] ?? '#222';

  const hl1 = lighten(skin, 1.05); 
  const sh1 = darken(skin, 0.88);  
  const sh2 = darken(skin, 0.76);  

  const hasHairStyleField = 'hairStyle' in a;
  const hairStyleVal = hasHairStyleField ? (a as any).hairStyle : (a as any).hair;
  const isBald = isBaldHairStyle(String(hairStyleVal || ''), a.hairColor);
  const faceShapeId = resolveFaceShapeId((a as any).faceShape, a.faceIdx);

  // Anatomical Shift Constants to unlock clean neck line spaces
  const headOffsetY = 2; 
  let slimMod = 0; 
  let jawWidthMod = 0; 
  let earXOffset = 0;
  let earYOffset = 0;

  // --- SILHOUETTE GENERATOR SYSTEM ---
  switch (faceShapeId) {
    case 1: // SHARP
      slimMod = 4; jawWidthMod = 6; earXOffset = 2;
      fill(11, 10 + headOffsetY, 26, 19, skin);
      fill(10, 13 + headOffsetY, 28, 12, skin);
      fill(11, 25 + headOffsetY, 26, 4, sh1);
      break;
    case 2: // STRONG JAW
      jawWidthMod = -4; earXOffset = -1;
      fill(7, 10 + headOffsetY, 34, 19, skin); 
      fill(6, 13 + headOffsetY, 36, 14, skin); 
      fill(6, 25 + headOffsetY, 36, 4, sh1);   
      break;
    case 3: // ROUND
      slimMod = -2; jawWidthMod = -2; earXOffset = -1;
      fill(8, 11 + headOffsetY, 32, 17, skin);
      fill(7, 13 + headOffsetY, 34, 12, skin);
      fill(9, 24 + headOffsetY, 30, 4, sh1);   
      break;
    case 4: // VETERAN
      fill(9, 10 + headOffsetY, 30, 19, skin);
      fill(8, 13 + headOffsetY, 32, 13, skin);
      fill(9, 25 + headOffsetY, 30, 4, sh1);
      break;
    case 5: // ATHLETIC
      jawWidthMod = -2; earYOffset = 1;
      fill(8, 9 + headOffsetY, 32, 21, skin);
      fill(7, 13 + headOffsetY, 34, 13, skin);
      fill(8, 25 + headOffsetY, 32, 4, sh1);
      break;
    case 6: // FIERCE
      jawWidthMod = -3; slimMod = -1; earYOffset = -1; 
      fill(8, 9 + headOffsetY, 32, 20, skin);  
      fill(7, 12 + headOffsetY, 34, 14, skin);
      fill(7, 25 + headOffsetY, 34, 4, sh1);
      break;
    default:
      fill(9, 10 + headOffsetY, 30, 19, skin); 
      fill(8, 13 + headOffsetY, 32, 13, skin); 
      fill(9, 25 + headOffsetY, 30, 4, sh1);   
      break;
  }

  // --- EAR SHADING REFINEMENT ---
  const leftEarX = 5 + (slimMod / 2) + earXOffset;
  const earY = 15 + headOffsetY + earYOffset;
  fill(leftEarX, earY, 4, 10, sh1);  
  fill(leftEarX, earY + 1, 3, 8, skin);  
  fill(leftEarX + 1, earY + 3, 1, 3, sh2);

  const rightEarX = 39 - (slimMod / 2) - earXOffset;
  fill(rightEarX, earY, 4, 10, sh1);  
  fill(rightEarX + 1, earY + 1, 3, 8, skin);  
  fill(rightEarX + 2, earY + 3, 1, 3, sh2);

  // Highlight Maps
  fill(14, 11 + headOffsetY, 20, 3, hl1);   
  fill(8 + (slimMod / 2), 14 + headOffsetY, 1, 12, sh1);   
  fill(39 - (slimMod / 2), 14 + headOffsetY, 1, 12, sh1);   

  // --- JAWLINE & CHIN STRUCTURE REFINEMENT ---
  let finalJawBottomY = 27 + headOffsetY;
  if (faceShapeId === 1) {
    fill(13 + (jawWidthMod / 2), finalJawBottomY, 22 - jawWidthMod, 2, skin);
    fill(22, finalJawBottomY, 4, 1, sh1);
    fill(14, finalJawBottomY + 2, 20, 1, sh2);
  } else if (faceShapeId === 2) {
    fill(13 + (jawWidthMod / 2), finalJawBottomY, 22 - jawWidthMod, 3, skin);  
    fill(17, finalJawBottomY + 1, 14, 2, sh2);
    fill(10, finalJawBottomY + 2, 28, 1, sh2);   
  } else if (faceShapeId === 3) {
    fill(13 + (jawWidthMod / 2), finalJawBottomY - 1, 22 - jawWidthMod, 3, skin);
    fill(19, finalJawBottomY, 10, 1, sh1);
    fill(12, finalJawBottomY + 1, 24, 1, sh1);
    finalJawBottomY -= 1;
  } else if (faceShapeId === 5) {
    fill(13 + (jawWidthMod / 2), finalJawBottomY, 22 - jawWidthMod, 3, skin);
    fill(21, finalJawBottomY + 1, 6, 1, sh2);
    fill(12, finalJawBottomY + 2, 24, 1, sh2);
  } else {
    fill(13 + (jawWidthMod / 2), finalJawBottomY, 22 - jawWidthMod, 3, skin);  
    fill(23, finalJawBottomY + 2, 2, 1, sh1);    
    fill(12, finalJawBottomY + 2, 24, 1, sh2);   
  }

  // --- ANATOMICAL RECONSTRUCTION: ANATOMICAL OUTWARD CURVED NECK ---
  // Replaces small artificial stick cylinders with continuous anatomical traps
  const baseNeckW = (faceShapeId === 1) ? 12 : (faceShapeId === 2 || faceShapeId === 6) ? 16 : 14;
  const neckXPos = 24 - (baseNeckW >> 1);
  const neckStartRow = finalJawBottomY + 1;

  // Layer 1: Occlusion drop shadow directly underneath jawbone line frame
  fill(neckXPos + 1, neckStartRow, baseNeckW - 2, 1, sh2);
  // Layer 2: Main anatomical neck pillar extending downwards
  fill(neckXPos + 1, neckStartRow + 1, baseNeckW - 2, 6, skin);
  // Layer 3: Flared trapezoid muscle stabilizers widening outward into lower frame shoulders
  fill(neckXPos, neckStartRow + 3, 1, 4, skin);
  fill(neckXPos + baseNeckW - 1, neckStartRow + 3, 1, 4, skin);
  fill(neckXPos - 1, neckStartRow + 5, 1, 2, skin);
  fill(neckXPos + baseNeckW, neckStartRow + 5, 1, 2, skin);
  // Layer 4: Shadow mapping channels tracing sternocleidomastoid bands
  fill(neckXPos + 1, neckStartRow + 1, 1, 6, sh1);
  fill(neckXPos, neckStartRow + 3, 1, 4, sh1);
  fill(neckXPos - 1, neckStartRow + 5, 1, 2, sh1);
  fill(neckXPos + baseNeckW - 2, neckStartRow + 1, 1, 6, sh1);
  fill(neckXPos + baseNeckW - 1, neckStartRow + 3, 1, 4, sh1);
  fill(neckXPos + baseNeckW, neckStartRow + 5, 1, 2, sh1);

  // --- LOWERED APPAREL BOUNDS ---
  drawClothing(fill, clothColor, darken(clothColor, 0.7));

  // Attached Hair Asset Pass
  if (!isBald) {
    drawHair(a.hairIdx, fill, hairColor, headOffsetY, slimMod);
  }

  // Eyebrow Configuration Hooks
  const finalBrowColor = isBald ? darken(skin, 0.55) : darken(hairColor, 0.65);
  drawBrows(a.eyebrowStyle, fill, finalBrowColor, headOffsetY, faceShapeId);

  // Dynamic Feature Overlay Parsing Distinct Face IDs
  drawEyes(EYES[a.eyeColor ?? 'brown'] ?? EYES['brown']!, fill, skin, headOffsetY, faceShapeId);
  drawNose(fill, skin, headOffsetY, faceShapeId);
  drawMouth(fill, skin, headOffsetY, faceShapeId);

  // Age line rendering array
  if (faceShapeId === 4) {
    drawVeteranDetails(fill, skin, headOffsetY);
  }

  // Structural Facial Hair Pass following realigned jaw shapes
  if (a.facialHair && a.facialHair !== 'none') {
    drawFacial(a.facialHair, fill, a.beardColor ?? darken(hairColor, 0.72), headOffsetY, faceShapeId, jawWidthMod);
  }

  drawAccessory(a.accessory ?? 'none', fill, headOffsetY);

  if (opts.showFrame !== false) {
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 2;
    ctx.strokeRect((x + 1) | 0, (y + 1) | 0, (w - 2) | 0, (h - 2) | 0);
  }

  ctx.imageSmoothingEnabled = prevSmooth;
}

function drawClothing(fill: Fill, clothColor: string, shadowColor: string): void {
  fill(4, 38, 40, 10, clothColor);
  fill(2, 41, 44, 7, clothColor);
  fill(0, 44, 48, 4, clothColor);

  // Center collar V-cuts mapped cleanly under neck outputs
  fill(17, 38, 14, 4, 'transparent'); 
  fill(15, 38, 2, 5, shadowColor);
  fill(31, 38, 2, 5, shadowColor);
  fill(17, 42, 3, 3, shadowColor);
  fill(28, 42, 3, 3, shadowColor);
  fill(20, 45, 8, 3, shadowColor);
}

function drawHair(idx: number, fill: Fill, color: string, hOff: number, sMod: number): void {
  const i = ((idx % 26) + 26) % 26;
  const dk = (c: string, f = 0.72) => darken(c, f);
  const hl = (c: string, f = 1.18) => lighten(c, f);

  const xL = 9 + (sMod / 2);
  const xW = 30 - sMod;
  const yAnchor = 4 + hOff; 

  switch (i) {
    case 0: // Refined Caesar Cut
      fill(xL, yAnchor, xW, 7, color);
      fill(xL + 2, yAnchor - 1, xW - 4, 1, color);
      fill(xL - 1, yAnchor + 1, 2, 6, color);
      fill(xL + xW - 1, yAnchor + 1, 2, 6, color);
      fill(xL + 4, yAnchor + 1, 4, 1, dk(color));
      for (let bx = xL + 1; bx < xL + xW - 1; bx += 3) {
        fill(bx, yAnchor + 7, 2, 1, color);
      }
      break;

    case 1: // Classic Taper Fade
      fill(xL + 1, yAnchor + 1, xW - 2, 5, color);
      fill(xL + 3, yAnchor, xW - 6, 1, color);
      fill(xL, yAnchor + 2, 1, 4, dk(color, 0.5));
      fill(xL + xW - 1, yAnchor + 2, 1, 4, dk(color, 0.5));
      break;

    case 2: // High-Fidelity Spikes
      fill(xL, yAnchor, xW, 6, color);
      fill(xL - 1, yAnchor + 1, xW + 2, 5, color);
      fill(xL + 3, yAnchor - 2, 2, 2, hl(color));
      fill(xL + 8, yAnchor - 3, 2, 3, color);
      fill(xL + 14, yAnchor - 2, 3, 2, hl(color));
      fill(xL + 20, yAnchor - 3, 2, 3, color);
      fill(xL + 24, yAnchor - 1, 2, 2, color);
      break;

    case 3: // Flowing Pompadour / Slick Back
      fill(xL + 1, yAnchor - 1, xW - 2, 8, color);
      for (let sx = xL + 3; sx <= xL + xW - 4; sx += 3) {
        fill(sx, yAnchor - 1, 2, 5, hl(color, 1.12));
      }
      break;

    case 4: // Long Flowing Locks
      fill(xL, yAnchor, xW, 7, color);
      fill(xL - 2, yAnchor + 3, 4, 18, color);
      fill(xL + xW - 2, yAnchor + 3, 4, 18, color);
      fill(xL + 3, yAnchor, xW - 6, 1, hl(color));
      break;

    case 5: // Textured Buzz Cut
      fill(xL, yAnchor + 1, xW, 6, color);
      fill(xL - 1, yAnchor + 2, xW + 2, 4, color);
      for (let xx = xL; xx <= xL + xW - 1; xx += 2) {
        fill(xx, yAnchor + 1, 1, 1, dk(color, 0.6));
      }
      break;

    case 6: // Executive Receding Side Part
      fill(xL + 3, yAnchor, xW - 6, 6, color);
      fill(xL, yAnchor + 2, 4, 5, color);
      fill(xL + xW - 4, yAnchor + 2, 4, 5, color);
      break;

    case 7: // High-Volume Curly Afro
      fill(xL - 2, yAnchor - 1, xW + 4, 9, color);
      fill(xL - 1, yAnchor - 3, xW + 2, 3, color);
      fill(xL + 2, yAnchor - 4, xW - 4, 2, color); 
      fill(xL - 3, yAnchor + 1, 1, 5, color);
      fill(xL + xW + 2, yAnchor + 1, 1, 5, color);
      break;

    case 8: // Edgy Mohawk Strand Line
      fill(21, yAnchor - 3, 6, 15, color);
      fill(22, yAnchor - 3, 4, 6, hl(color));
      break;

    case 9: // Modern Precision Edgar Cut
      fill(xL, yAnchor, xW, 7, color);
      fill(xL - 1, yAnchor + 1, xW + 2, 7, color);
      fill(xL - 1, yAnchor + 7, xW + 2, 1, dk(color, 0.55));
      break;

    case 10: // 360 Deep Waves
      fill(xL, yAnchor, xW, 7, color);
      fill(xL - 1, yAnchor + 1, xW + 2, 4, color);
      for (let wx = xL + 2; wx < xL + xW - 2; wx += 4) {
        fill(wx, yAnchor + 2, 2, 1, 'rgba(0,0,0,0.25)');
        fill(wx + 1, yAnchor + 1, 1, 1, hl(color, 1.08));
      }
      break;

    case 11: // Fluffy Broccoli Perm
      fill(xL - 1, yAnchor - 2, xW + 2, 8, color);
      fill(xL, yAnchor - 3, xW, 3, color);
      fill(xL + 3, yAnchor - 2, 4, 2, hl(color));
      break;

    case 12: // Premium Bleached Crop
      const platColor = '#e3dca8';
      fill(xL, yAnchor + 1, xW, 6, platColor);
      fill(xL + xW - 4, yAnchor + 2, 3, 2, '#ff6496');
      break;

    case 13: // Layered Shag Wolf Cut
      fill(xL, yAnchor, xW, 7, color);
      fill(xL - 2, yAnchor + 2, 3, 12, dk(color, 0.8));
      fill(xL + xW - 1, yAnchor + 2, 3, 12, dk(color, 0.8));
      break;

    case 14: // Straight Flat Top Fade
      fill(xL, yAnchor - 2, xW, 9, color);
      fill(xL, yAnchor - 2, xW, 1, hl(color));
      break;

    case 15: // Clean Tracked Cornrows
      fill(xL, yAnchor, xW, 7, color);
      for (let cx = xL + 1; cx < xL + xW; cx += 3) {
        fill(cx, yAnchor, 1, 7, dk(color, 0.45)); 
        fill(cx + 1, yAnchor + 1, 1, 5, hl(color, 1.1)); 
      }
      break;

    case 16: // Twisted Braided Top Bun
      fill(xL, yAnchor, xW, 7, color);
      fill(20, yAnchor - 3, 8, 4, dk(color, 0.6));
      break;

    case 17: // Clean Short Crop Fade
      fill(xL, yAnchor, xW, 6, color);
      fill(xL - 1, yAnchor + 2, xW + 2, 2, dk(color, 0.7));
      break;

    case 18: // Structural Textured Dreadlocks
      fill(xL, yAnchor, xW, 6, color);
      for (let dx = xL - 2; dx <= xL; dx += 2) {
        fill(dx, yAnchor + 3, 2, 14, color);
        fill(dx + 1, yAnchor + 5, 1, 10, dk(color, 0.7));
      }
      for (let dx = xL + xW - 1; dx <= xL + xW + 1; dx += 2) {
        fill(dx, yAnchor + 3, 2, 14, color);
        fill(dx, yAnchor + 5, 1, 10, dk(color, 0.7));
      }
      break;

    case 19: // Retro Modern Mullet
      fill(xL, yAnchor, xW, 7, color);
      fill(xL - 1, yAnchor + 6, xW + 2, 12, dk(color, 0.6));
      break;

    case 20: // Street Style Messy Crop
      fill(xL, yAnchor, xW, 6, color);
      fill(xL - 1, yAnchor + 5, xW + 2, 1, dk(color, 0.6));
      break;

    case 21: // Classic Undercut Quiff
      fill(xL, yAnchor, xW, 5, color);
      fill(xL - 1, yAnchor + 4, 2, 4, dk(color, 0.5));
      break;

    case 22: // Symmetry Two-Block Curtain
      fill(xL, yAnchor, xW, 6, color);
      fill(xL - 1, yAnchor + 1, xW + 2, 4, color);
      break;

    case 23: // Premium Tied Man Bun
      fill(xL, yAnchor, xW, 6, color);
      fill(21, yAnchor - 3, 6, 4, dk(color, 0.6)); 
      fill(23, yAnchor - 4, 2, 1, hl(color));     
      break;

    default:
      fill(xL, yAnchor, xW, 7, color);
      break;
  }
}

function drawBrows(style: string, fill: Fill, color: string, hOff: number, faceShapeId: number): void {
  let baseRow = 14 + hOff;

  if (faceShapeId === 6) { 
    fill(12, baseRow + 1, 9, 2, color);
    fill(27, baseRow + 1, 9, 2, color);
    fill(19, baseRow + 3, 2, 1, color); 
    fill(27, baseRow + 3, 2, 1, color);
    return;
  }

  if (style === 'thin') {
    fill(13, baseRow, 8, 1, color);
    fill(27, baseRow, 8, 1, color);
  } else if (style === 'bushy') {
    fill(12, baseRow - 1, 9, 2, color);
    fill(27, baseRow - 1, 9, 2, color);
  } else {
    fill(13, baseRow, 8, 1, color);
    fill(27, baseRow, 8, 1, color);
  }
}

function drawEyes(eyeCol: string, fill: Fill, skin: string, hOff: number, faceShapeId: number): void {
  const white = '#f6f5f0';
  const frame = '#14110f';
  const shadow = darken(skin, 0.85);
  const baseRow = 15 + hOff;

  let spacingOffset = 0; 
  let narrowHeight = 3;  

  if (faceShapeId === 1) spacingOffset = -1; 
  if (faceShapeId === 3) spacingOffset = 1;  
  if (faceShapeId === 5) narrowHeight = 2;   
  if (faceShapeId === 6) { narrowHeight = 2; spacingOffset = -1; } 

  // Left Eye Layout Channel
  const lx = 13 + spacingOffset;
  fill(lx - 1, baseRow, 10, 4, shadow);
  fill(lx, baseRow, 8, narrowHeight, white);
  fill(lx + 2, baseRow, 3, narrowHeight, eyeCol);
  fill(lx + 2, baseRow, 1, 1, white);
  fill(lx, baseRow, 8, 1, frame);

  // Right Eye Layout Channel
  const rx = 27 - spacingOffset;
  fill(rx - 1, baseRow, 10, 4, shadow);
  fill(rx, baseRow, 8, narrowHeight, white);
  fill(rx + 2, baseRow, 3, narrowHeight, eyeCol);
  fill(rx + 2, baseRow, 1, 1, white);
  fill(rx, baseRow, 8, 1, frame);

  if (faceShapeId === 2) {
    fill(lx + 5, baseRow + 1, 3, 1, darken(skin, 0.7));
    fill(rx, baseRow + 1, 3, 1, darken(skin, 0.7));
  }
}

function drawNose(fill: Fill, skin: string, hOff: number, faceShapeId: number): void {
  const lit = lighten(skin, 1.05);
  const sh = darken(skin, 0.86);
  const deep = darken(skin, 0.73);
  const baseRow = 15 + hOff;

  if (faceShapeId === 1) { 
    fill(23, baseRow, 2, 7, sh);
    fill(23, baseRow, 1, 6, lit);
    fill(22, 22 + hOff, 4, 2, skin);
    fill(22, 23 + hOff, 4, 1, sh);
    return;
  }

  fill(22, baseRow, 4, 7, sh);    
  fill(23, baseRow, 2, 6, lit);   
  fill(22, 21 + hOff, 4, 3, skin);  
  fill(21, 23 + hOff, 6, 1, sh);    
  fill(23, 24 + hOff, 2, 1, deep);  
}

function drawMouth(fill: Fill, skin: string, hOff: number, faceShapeId: number): void {
  const mouthTone = '#7c433e';
  const darkLine = '#52141c';
  const baseRow = 25 + hOff;

  switch (faceShapeId) {
    case 1: 
      fill(18, baseRow, 12, 2, mouthTone);
      fill(19, baseRow + 1, 10, 1, darkLine);
      break;
    case 2: 
      fill(14, baseRow, 20, 2, mouthTone);
      fill(16, baseRow + 1, 16, 1, darkLine);
      break;
    case 3: 
      fill(17, baseRow, 14, 1, mouthTone);
      fill(19, baseRow, 10, 1, darkLine);
      break;
    case 5: 
      fill(16, baseRow, 16, 2, mouthTone);
      fill(18, baseRow + 1, 12, 1, darkLine);
      fill(28, baseRow, 2, 1, darkLine); 
      break;
    case 6: 
      fill(16, baseRow + 1, 16, 2, darkLine);
      break;
    default:
      fill(16, baseRow, 16, 2, mouthTone);
      fill(18, baseRow + 1, 12, 1, darkLine);
      break;
  }
}

function drawVeteranDetails(fill: Fill, skin: string, hOff: number): void {
  const creaseColor = darken(skin, 0.82);
  const highlightColor = lighten(skin, 1.04);

  fill(16, 11 + hOff, 16, 1, creaseColor);
  fill(16, 12 + hOff, 16, 1, highlightColor);

  fill(12, 19 + hOff, 6, 1, creaseColor);
  fill(30, 19 + hOff, 6, 1, creaseColor);

  fill(15, 24 + hOff, 1, 4, creaseColor);
  fill(32, 24 + hOff, 1, 4, creaseColor);
}

function drawFacial(style: string, fill: Fill, color: string, hOff: number, faceId: number, jMod: number): void {
  const shadowMix = 'rgba(15,10,5,0.25)';
  const baseTopY = 23 + hOff;

  const xLeftBound = 10 + (jMod / 2);
  const xWidthVal = 28 - jMod;

  switch (style) {
    case 'beard':
    case 'full_beard': 
      fill(xLeftBound, baseTopY, xWidthVal, 6, color);
      fill(xLeftBound + 2, baseTopY - 1, 4, 2, color);  
      fill(xLeftBound + xWidthVal - 6, baseTopY - 1, 4, 2, color); 
      fill(22, baseTopY + 2, 4, 2, 'transparent'); 
      fill(xLeftBound, baseTopY + 5, xWidthVal, 2, darken(color, 0.82));
      break;

    case 'boxed_beard': 
      fill(xLeftBound + 1, baseTopY + 1, xWidthVal - 2, 5, color);
      fill(22, baseTopY + 2, 4, 2, 'transparent');
      fill(xLeftBound + 4, baseTopY + 5, xWidthVal - 8, 1, darken(color, 0.85));
      break;

    case 'mustache': 
      fill(16, baseTopY + 1, 16, 2, color);
      fill(15, baseTopY + 2, 2, 2, color);
      fill(31, baseTopY + 2, 2, 2, color);
      fill(18, baseTopY + 1, 12, 1, lighten(color, 1.12)); 
      break;

    case 'goatee': 
      fill(20, baseTopY + 1, 8, 2, color); 
      fill(18, baseTopY + 3, 12, 4, color); 
      fill(21, baseTopY + 1, 6, 1, darken(color, 0.78));
      fill(19, baseTopY + 5, 10, 2, darken(color, 0.84));
      break;

    case 'stubble': 
      for (let sy = baseTopY; sy < baseTopY + 7; sy += 2) {
        for (let sx = xLeftBound; sx < xLeftBound + xWidthVal; sx += 2) {
          fill(sx, sy, 1, 1, shadowMix);
        }
      }
      break;

    case 'chinstrap': 
      fill(xLeftBound, baseTopY - 3, 2, 8, color); 
      fill(xLeftBound + xWidthVal - 2, baseTopY - 3, 2, 8, color); 
      fill(xLeftBound, baseTopY + 5, xWidthVal, 2, color); 
      break;

    default:
      break;
  }
}

function drawAccessory(style: string, fill: Fill, hOff: number): void {
  if (style === 'glasses') {
    fill(12, 15 + hOff, 9, 3, 'rgba(10,10,10,0.9)');
    fill(27, 15 + hOff, 9, 3, 'rgba(10,10,10,0.9)');
    fill(21, 16 + hOff, 6, 1, '#050505');
  }
}

function _drawImgPortrait(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  faceIdx: number,
  appearance: StaffAppearance,
  opts: { showFrame?: boolean }
): boolean {
  const img = _faceImgs[faceIdx];
  if (!img?.complete || img.naturalWidth === 0) return false;

  const prevSmoothing = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, x, y, w, h);

  if (opts.showFrame !== false) {
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 2;
    ctx.strokeRect((x + 1) | 0, (y + 1) | 0, (w - 2) | 0, (h - 2) | 0);
  }
  ctx.imageSmoothingEnabled = prevSmoothing;
  return true;
}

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
    renderGridPixel(ctx, x, y, px, py, cx, cy, cw, ch, color);
  };

  const HC = '#38404e'; 
  const HL = '#566070'; 
  const HE = '#202830'; 
  const helmYOff = 2;

  f(6, 4 + helmYOff, 36, 14, HC);           
  f(5, 3 + helmYOff, 38, 3, HL);            
  f(7, 4 + helmYOff, 34, 2, HL);            

  f(4, 8 + helmYOff, 6, 12, HE);            
  f(38, 8 + helmYOff, 6, 12, HE);           

  f(9, 5 + helmYOff, 8, 2, HL);
  f(31, 5 + helmYOff, 8, 2, HL);

  f(2, 13 + helmYOff, 5, 9, '#151d24');     
  f(41, 13 + helmYOff, 5, 9, '#151d24');    

  f(7, 27 + helmYOff, 6, 6, HC);
  f(35, 27 + helmYOff, 6, 6, HC);
  f(11, 30 + helmYOff, 26, 4, HC);          

  const FM = '#c4ccd4';  
  const FD = '#8898a8';  

  f(9, 16 + helmYOff, 30, 1, FM); f(9, 17 + helmYOff, 30, 1, FD);
  f(9, 19 + helmYOff, 30, 1, FM); f(9, 20 + helmYOff, 30, 1, FD);
  f(9, 22 + helmYOff, 30, 1, FM); f(9, 23 + helmYOff, 30, 1, FD);

  f(23, 15 + helmYOff, 2, 12, FM);
  f(24, 15 + helmYOff, 1, 12, FD);

  f(9, 15 + helmYOff, 2, 12, FM);
  f(37, 15 + helmYOff, 2, 12, FM);

  ctx.fillStyle = 'rgba(80, 160, 255, 0.09)';
  ctx.fillRect(
    (x + 11 * px) | 0,
    (y + (14 + helmYOff) * py) | 0,
    (26 * px + 0.5) | 0,
    (6 * py + 0.5) | 0
  );

  f(22, 6 + helmYOff, 4, 2, '#ffcc00');
}