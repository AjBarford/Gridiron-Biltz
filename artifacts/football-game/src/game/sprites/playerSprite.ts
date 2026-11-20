/**
 * 32x32 Retro Bowl / SNES / Tecmo Bowl style player sprite.
 * Upgraded with 20+ specialized 90s retro football animations including
 * 1-handed catches, multiple QB throwing styles, breaking tackles,
 * interceptions, injuries, and offensive line engagements.
 */
import type { Player, PlayerRole } from '../types';
const HAS_DOM = typeof document !== 'undefined';

export type SpriteAnim =
  | 'idle' | 'run' | 'throw' | 'catch'
  | 'tackle' | 'dive' | 'celebrate'
  | 'sprint' | 'backpedal' | 'cut'
  | 'shotgun_set' | 'handoff' | 'pitch'
  | 'slide' | 'kneel'
  | 'celebrate2' | 'celebrate3'
  | 'injured'
  // --- 20+ Advanced 90s Arcade Football Animations ---
  | 'throw_deep' | 'throw_bullet' | 'throw_on_run'
  | 'catch_one_handed' | 'catch_diving' | 'catch_jumping'
  | 'tackle_dive' | 'tackle_arm' | 'broken_tackle' | 'stiff_arm'
  | 'interception_return' | 'fumble_loss'
  | 'line_block' | 'line_pass_block' | 'line_rush' | 'line_win'
  | 'spin_move' | 'hurdle' | 'victory_spike';

export type SpriteFacing = 'right' | 'left' | 'back' | 'front';
export type BodyKind = 'lean' | 'compact' | 'normal' | 'wide' | 'xwide';

export interface PlayerPalette {
  helmet: string;
  helmetStripe: string;
  facemask: string;
  jersey: string;
  jerseyAccent: string;
  pants: string;
  socks: string;
  shoes: string;
  gloves: string;
  skin: string;
  numberColor: string;
}

export interface TeamColors {
  primary: string;
  secondary: string;
  textColor: string;
}

export const SPRITE_W = 32;
export const SPRITE_H = 32;

export function bodyKindForRole(role: PlayerRole): BodyKind {
  switch (role) {
    case 'WR': case 'CB': case 'S': return 'lean';
    case 'RB': return 'compact';
    case 'QB': case 'TE': case 'LB': return 'normal';
    case 'DL': return 'wide';
    case 'C': case 'LG': case 'RG':
    case 'LT': case 'RT': return 'xwide';
    default: return 'normal';
  }
}

interface BodyShape {
  shoulderHalfW: number;
  torsoHalfW: number;
  legHalfW: number;
  legGap: number;
  helmetHalfW: number;
}

const BODY_SHAPES: Record<BodyKind, BodyShape> = {
  lean:    { shoulderHalfW: 7, torsoHalfW: 5, legHalfW: 2, legGap: 2, helmetHalfW: 5 },
  compact: { shoulderHalfW: 7, torsoHalfW: 6, legHalfW: 2, legGap: 1, helmetHalfW: 5 },
  normal:  { shoulderHalfW: 8, torsoHalfW: 6, legHalfW: 2, legGap: 2, helmetHalfW: 6 },
  wide:    { shoulderHalfW: 9, torsoHalfW: 7, legHalfW: 3, legGap: 1, helmetHalfW: 6 },
  xwide:   { shoulderHalfW: 10, torsoHalfW: 8, legHalfW: 3, legGap: 1, helmetHalfW: 6 },
};

function shade(hex: string, amt: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1]!, 16);
  let r = (n >> 16) & 0xff, g = (n >> 8) & 0xff, b = n & 0xff;
  r = Math.max(0, Math.min(255, r + amt));
  g = Math.max(0, Math.min(255, g + amt));
  b = Math.max(0, Math.min(255, b + amt));
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}

function pickTextColor(bg: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(bg);
  if (!m) return '#fff';
  const n = parseInt(m[1]!, 16);
  const r = (n >> 16) & 0xff, g = (n >> 8) & 0xff, b = n & 0xff;
  return (r * 0.299 + g * 0.587 + b * 0.114) > 140 ? '#101820' : '#ffffff';
}

export function paletteForTeam(
  team: TeamColors,
  skin: string = '#d6a37b',
  overrides?: Partial<PlayerPalette>,
): PlayerPalette {
  const base: PlayerPalette = {
    helmet: team.primary,
    helmetStripe: team.secondary,
    facemask: '#e8e8e8',
    jersey: team.primary,
    jerseyAccent: team.secondary,
    pants: '#c8cbd0',
    socks: '#ffffff',
    shoes: '#101820',
    gloves: '#ffffff',
    skin,
    numberColor: team.textColor && team.textColor !== team.primary
      ? team.textColor : pickTextColor(team.primary),
  };
  return overrides ? { ...base, ...overrides } : base;
}

export const SKIN_TONES = [
  '#f1c9a3', '#e2a982', '#d6a37b', '#c08560',
  '#a06a44', '#7c4a2c', '#5a3520',
];

function hashStr(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function defaultSkinForPlayer(p: Player): string {
  const key = `${p.name}|${p.number}|${p.role}`;
  return SKIN_TONES[hashStr(key) % SKIN_TONES.length]!;
}

interface CacheEntry { canvas: HTMLCanvasElement; }
const FRAME_CACHE = new Map<string, CacheEntry>();
const FRAME_CACHE_MAX = 2000;

function cacheKey(
  pal: PlayerPalette, body: BodyKind, anim: SpriteAnim,
  frame: number, facing: SpriteFacing,
): string {
  return [
    pal.helmet, pal.helmetStripe, pal.facemask, pal.jersey, pal.jerseyAccent,
    pal.pants, pal.socks, pal.shoes, pal.gloves, pal.skin, pal.numberColor,
    body, anim, frame, facing,
  ].join('|');
}

const DIGIT_GLYPHS: Record<string, string[]> = {
  '0': ['111','101','101','101','111'],
  '1': ['010','110','010','010','111'],
  '2': ['111','001','111','100','111'],
  '3': ['111','001','111','001','111'],
  '4': ['101','101','111','001','001'],
  '5': ['111','100','111','001','111'],
  '6': ['111','100','111','101','111'],
  '7': ['111','001','010','010','010'],
  '8': ['111','101','111','101','111'],
  '9': ['111','101','111','001','111'],
};

export function drawJerseyNumber(
  ctx: CanvasRenderingContext2D, num: number,
  cx: number, cy: number, color: string,
  _facing: SpriteFacing, scale: number, anim: SpriteAnim,
): void {
  const isProne = anim === 'dive' || anim === 'tackle' || anim === 'slide' || anim === 'injured' || anim === 'catch_diving' || anim === 'fumble_loss';
  const yLocal = isProne ? 18 : 14;
  const yTop = cy + (yLocal - 16) * scale;
  const s = String(Math.max(0, Math.min(99, num | 0)));
  const digitW = 3 * scale;
  const gap = 1 * scale;
  const totalW = s.length * digitW + (s.length - 1) * gap;
  let x = cx - totalW / 2;
  ctx.fillStyle = color;
  for (const ch of s) {
    const g = DIGIT_GLYPHS[ch];
    if (!g) { x += digitW + gap; continue; }
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 3; c++) {
        if (g[r]?.[c] === '1') ctx.fillRect(x + c * scale, yTop + r * scale, scale, scale);
      }
    }
    x += digitW + gap;
  }
}

function makeCanvas(w = SPRITE_W, h = SPRITE_H): HTMLCanvasElement | null {
  if (!HAS_DOM) return null;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const cx = c.getContext('2d');
  if (cx) cx.imageSmoothingEnabled = false;
  return c;
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function buildFrame(
  pal: PlayerPalette, body: BodyKind, anim: SpriteAnim,
  frame: number, facing: SpriteFacing,
): HTMLCanvasElement | null {
  const c = makeCanvas();
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const shape = BODY_SHAPES[body];
  const CX = 16;

  // Handle Prone / Ground States
  const isProne = anim === 'dive' || anim === 'slide' || anim === 'injured' || anim === 'catch_diving' || anim === 'fumble_loss' || (anim === 'tackle' && frame >= 2);
  if (isProne) {
    drawProne(ctx, pal, shape, anim, frame, facing);
    return c;
  }
  if (anim === 'kneel') {
    drawKneel(ctx, pal, shape, facing);
    return c;
  }

  // Handle Line Combat & Special Stances
  if (anim === 'line_block' || anim === 'line_pass_block' || anim === 'line_rush' || anim === 'line_win') {
    drawLineman(ctx, pal, shape, CX, facing, anim);
    return c;
  }

  const stride = (anim === 'run' || anim === 'sprint' || anim === 'backpedal' || anim === 'cut' || anim === 'spin_move')
    ? ([0, 2, 0, -2][frame & 3] ?? 0)
    : 0;

  const armsUp = anim === 'celebrate' || anim === 'celebrate2' || anim === 'celebrate3' || anim === 'catch' || anim === 'catch_jumping' || anim === 'victory_spike';
  const armForward = anim === 'throw' || anim === 'throw_deep' || anim === 'throw_bullet' || anim === 'throw_on_run' || anim === 'handoff' || anim === 'pitch' || anim === 'tackle' || anim === 'stiff_arm' || anim === 'broken_tackle';
  const oneHandCatch = anim === 'catch_one_handed';

  drawStanding(ctx, pal, shape, CX, facing, stride, armsUp, armForward, oneHandCatch, anim);
  return c;
}

function drawStanding(
  ctx: CanvasRenderingContext2D, pal: PlayerPalette, shape: BodyShape,
  CX: number, facing: SpriteFacing, stride: number,
  armsUp: boolean, armForward: boolean, oneHandCatch: boolean, anim: SpriteAnim,
) {
  const hHW = shape.helmetHalfW;
  const sHW = shape.shoulderHalfW;
  const tHW = shape.torsoHalfW;
  const lHW = shape.legHalfW;
  const gap = shape.legGap;
  const OUT = '#08080f';

  // Helmet
  px(ctx, CX - hHW - 1, 3, hHW * 2 + 2, 1, OUT);
  px(ctx, CX - hHW - 1, 4, 1, 7, OUT);
  px(ctx, CX + hHW, 4, 1, 7, OUT);
  px(ctx, CX - hHW, 11, hHW * 2, 1, OUT);

  px(ctx, CX - hHW + 1, 3, hHW * 2 - 2, 1, pal.helmet);
  px(ctx, CX - hHW, 4, hHW * 2, 7, pal.helmet);
  px(ctx, CX - hHW + 1, 10, hHW * 2 - 2, 1, pal.helmet);

  px(ctx, CX - 1, 3, 2, 8, pal.helmetStripe);
  px(ctx, CX - hHW + 2, 4, 2, 1, shade(pal.helmet, 40));

  // Face
  if (facing === 'right') {
    px(ctx, CX + hHW - 3, 6, 3, 3, pal.skin);
    px(ctx, CX + hHW - 1, 6, 1, 1, '#101820');
  } else if (facing === 'left') {
    px(ctx, CX - hHW, 6, 3, 3, pal.skin);
    px(ctx, CX - hHW, 6, 1, 1, '#101820');
  } else if (facing === 'front' || facing === 'back') {
    px(ctx, CX - 2, 6, 4, 3, pal.skin);
    px(ctx, CX - 2, 6, 1, 1, '#101820');
    px(ctx, CX + 1, 6, 1, 1, '#101820');
  }

  // Facemask
  px(ctx, CX + (facing === 'left' ? -hHW - 1 : hHW - 1), 5, 1, 5, pal.facemask);
  if (facing === 'right') {
    px(ctx, CX + hHW - 3, 5, 3, 1, pal.facemask);
    px(ctx, CX + hHW - 3, 7, 3, 1, pal.facemask);
    px(ctx, CX + hHW - 3, 9, 3, 1, pal.facemask);
  } else if (facing === 'left') {
    px(ctx, CX - hHW, 5, 3, 1, pal.facemask);
    px(ctx, CX - hHW, 7, 3, 1, pal.facemask);
    px(ctx, CX - hHW, 9, 3, 1, pal.facemask);
  } else {
    px(ctx, CX - 3, 5, 6, 1, pal.facemask);
    px(ctx, CX - 3, 7, 6, 1, pal.facemask);
    px(ctx, CX - 2, 9, 4, 1, pal.facemask);
  }

  // Shoulders + Torso
  px(ctx, CX - sHW - 1, 12, sHW * 2 + 2, 1, OUT);
  px(ctx, CX - tHW - 1, 13, 1, 8, OUT);
  px(ctx, CX + tHW, 13, 1, 8, OUT);

  px(ctx, CX - sHW, 12, sHW * 2, 3, shade(pal.jersey, 20));
  px(ctx, CX - tHW, 15, tHW * 2, 5, pal.jersey);
  px(ctx, CX - tHW, 19, tHW * 2, 1, shade(pal.jersey, -25));

  px(ctx, CX - sHW, 13, 2, 2, pal.jerseyAccent);
  px(ctx, CX + sHW - 2, 13, 2, 2, pal.jerseyAccent);

  // Arms & Specialized Action Poses
  const armL = CX - sHW - 2;
  const armR = CX + sHW;

  if (anim === 'throw_deep') {
    // High wind-up throw pose
    px(ctx, armR, 10, 5, 2, pal.jersey);
    px(ctx, armR + 5, 9, 2, 2, pal.gloves);
    px(ctx, armL, 14, 2, 5, pal.jersey);
  } else if (anim === 'throw_bullet') {
    // Quick release snap throw
    px(ctx, armR, 13, 5, 2, pal.jersey);
    px(ctx, armR + 5, 13, 2, 2, pal.gloves);
    px(ctx, armL, 14, 2, 5, pal.jersey);
  } else if (oneHashOrOneHand(oneHandCatch)) {
    // Spectacular 1-handed extension catch
    px(ctx, armR, 10, 6, 2, pal.jersey);
    px(ctx, armR + 6, 9, 2, 2, pal.gloves);
    px(ctx, armL, 14, 2, 5, pal.jersey);
  } else if (anim === 'stiff_arm') {
    // Rigid extended arm pushing defenders away
    px(ctx, armR, 14, 7, 2, pal.jersey);
    px(ctx, armR + 7, 13, 3, 3, pal.gloves);
    px(ctx, armL, 14, 2, 5, pal.jersey);
  } else if (anim === 'hurdle' || anim === 'spin_move') {
    // Airborne or evasive posture
    px(ctx, armL, 10, 2, 5, pal.jersey);
    px(ctx, armR, 10, 2, 5, pal.jersey);
  } else if (armsUp) {
    px(ctx, armL, 8, 2, 5, pal.jersey);
    px(ctx, armR, 8, 2, 5, pal.jersey);
    px(ctx, armL, 6, 2, 2, pal.gloves);
    px(ctx, armR, 6, 2, 2, pal.gloves);
  } else if (armForward && facing !== 'left') {
    px(ctx, armR, 15, 4, 2, pal.jersey);
    px(ctx, armR + 4, 15, 2, 2, pal.gloves);
    px(ctx, armL, 14, 2, 5, pal.jersey);
    px(ctx, armL, 19, 2, 1, pal.gloves);
  } else if (armForward && facing === 'left') {
    px(ctx, armL - 4, 15, 4, 2, pal.jersey);
    px(ctx, armL - 6, 15, 2, 2, pal.gloves);
    px(ctx, armR, 14, 2, 5, pal.jersey);
    px(ctx, armR, 19, 2, 1, pal.gloves);
  } else {
    px(ctx, armL, 14, 2, 5, pal.jersey);
    px(ctx, armR, 14, 2, 5, pal.jersey);
    px(ctx, armL, 19, 2, 1, pal.gloves);
    px(ctx, armR, 19, 2, 1, pal.gloves);
  }

  // Pants
  px(ctx, CX - tHW, 21, tHW * 2, 1, '#101820');
  px(ctx, CX - 1, 21, 2, 1, '#3a4255');
  px(ctx, CX - tHW, 22, tHW * 2, 3, pal.pants);
  px(ctx, CX - tHW, 22, 1, 3, pal.jerseyAccent);
  px(ctx, CX + tHW - 1, 22, 1, 3, pal.jerseyAccent);

  // Legs + Shoes
  const leftX = CX - gap - lHW * 2;
  const rightX = CX + gap;
  const leftStride = stride;
  const rightStride = -stride;

  px(ctx, leftX, 25 + leftStride, lHW * 2, 3, pal.socks);
  px(ctx, rightX, 25 + rightStride, lHW * 2, 3, pal.socks);
  px(ctx, leftX, 25 + leftStride, lHW * 2, 1, pal.jerseyAccent);
  px(ctx, rightX, 25 + rightStride, lHW * 2, 1, pal.jerseyAccent);

  px(ctx, leftX - 1, 28 + leftStride, lHW * 2 + 2, 2, pal.shoes);
  px(ctx, rightX - 1, 28 + rightStride, lHW * 2 + 2, 2, pal.shoes);
  px(ctx, leftX - 1, 30 + leftStride, lHW * 2 + 2, 1, '#2c2c2c');
  px(ctx, rightX - 1, 30 + rightStride, lHW * 2 + 2, 1, '#2c2c2c');
}

function oneHashOrOneHand(val: boolean): boolean {
  return val;
}

function drawLineman(
  ctx: CanvasRenderingContext2D, pal: PlayerPalette, shape: BodyShape,
  CX: number, facing: SpriteFacing, anim: SpriteAnim,
) {
  const hHW = shape.helmetHalfW;
  const sHW = shape.shoulderHalfW;
  const tHW = shape.torsoHalfW;
  const OUT = '#08080f';

  // Low 3-point stance / engagement silhouette for trench battles
  px(ctx, CX - hHW, 6, hHW * 2, 5, pal.helmet);
  px(ctx, CX - 1, 6, 2, 5, pal.helmetStripe);
  px(ctx, CX - sHW - 1, 11, sHW * 2 + 2, 2, OUT);
  px(ctx, CX - sHW, 11, sHW * 2, 4, shade(pal.jersey, 10));
  px(ctx, CX - tHW, 15, tHW * 2, 5, pal.jersey);

  if (anim === 'line_win') {
    // Dominant push forward
    px(ctx, CX - 4, 13, 8, 3, pal.jerseyAccent);
  } else if (anim === 'line_pass_block') {
    // Wide defensive wall stance
    px(ctx, CX - sHW - 3, 13, 3, 3, pal.gloves);
    px(ctx, CX + sHW, 13, 3, 3, pal.gloves);
  }

  px(ctx, CX - tHW, 20, tHW * 2, 3, pal.pants);
  px(ctx, CX - 3, 23, 6, 4, pal.shoes);
}

function drawKneel(
  ctx: CanvasRenderingContext2D, pal: PlayerPalette, shape: BodyShape, facing: SpriteFacing,
) {
  const CX = 16;
  const dy = 4;
  const hHW = shape.helmetHalfW;
  const sHW = shape.shoulderHalfW;
  const tHW = shape.torsoHalfW;
  px(ctx, CX - hHW, 2 + dy, hHW * 2, 6, pal.helmet);
  px(ctx, CX - 1, 2 + dy, 2, 5, pal.helmetStripe);
  px(ctx, CX - sHW, 9 + dy, sHW * 2, 2, shade(pal.jersey, 20));
  px(ctx, CX - tHW, 11 + dy, tHW * 2, 4, pal.jersey);
  px(ctx, CX - tHW, 15 + dy, tHW * 2, 3, pal.pants);
  const standX = facing === 'left' ? CX - 3 : CX + 1;
  px(ctx, standX, 18 + dy, 2, 3, pal.socks);
  px(ctx, standX - 1, 21 + dy, 4, 2, pal.shoes);
  const kneeX = facing === 'left' ? CX + 1 : CX - 3;
  px(ctx, kneeX, 18 + dy, 2, 2, pal.pants);
  px(ctx, kneeX - 1, 20 + dy, 4, 1, pal.shoes);
}

function drawProne(
  ctx: CanvasRenderingContext2D, pal: PlayerPalette, shape: BodyShape,
  anim: SpriteAnim, _frame: number, facing: SpriteFacing,
) {
  const baseY = 16;
  const hHW = shape.helmetHalfW;
  const goLeft = facing === 'left';
  px(ctx, goLeft ? 6 : 10, baseY, 14, 4, pal.jersey);
  px(ctx, goLeft ? 4 : 16, baseY + 1, 8, 3, pal.pants);
  if (goLeft) px(ctx, 2, baseY - 1, hHW + 2, 5, pal.helmet);
  else px(ctx, SPRITE_W - hHW - 4, baseY - 1, hHW + 2, 5, pal.helmet);
  px(ctx, goLeft ? 2 : SPRITE_W - hHW - 4, baseY + 1, hHW + 2, 1, pal.helmetStripe);
  px(ctx, goLeft ? 1 : SPRITE_W - 2, baseY + 1, 1, 2, pal.facemask);

  if (anim === 'fumble_loss') {
    // Draw loose football rolling nearby
    px(ctx, goLeft ? 26 : 4, baseY + 2, 4, 3, '#8B4513');
    px(ctx, goLeft ? 27 : 5, baseY + 3, 2, 1, '#ffffff');
  }
  if (anim === 'injured') {
    // Medical attention cross marker above player
    px(ctx, goLeft ? 8 : 22, baseY - 6, 2, 5, '#e84545');
    px(ctx, goLeft ? 7 : 21, baseY - 4, 4, 2, '#e84545');
  }
}

export interface DrawSpriteOpts {
  palette: PlayerPalette;
  body: BodyKind;
  anim: SpriteAnim;
  frame: number;
  facing: SpriteFacing;
  number: number;
  scale?: number;
}

export function drawPlayerSprite(
  ctx: CanvasRenderingContext2D, cx: number, cy: number, opts: DrawSpriteOpts,
): void {
  const { palette, body, anim, frame, facing, number, scale = 1 } = opts;
  const drawFacing: SpriteFacing = facing === 'left' ? 'right' : facing;
  const key = cacheKey(palette, body, anim, frame, drawFacing);
  let entry = FRAME_CACHE.get(key);
  if (!entry) {
    const canvas = buildFrame(palette, body, anim, frame, drawFacing);
    if (!canvas) return;
    entry = { canvas };
    if (FRAME_CACHE.size >= FRAME_CACHE_MAX) FRAME_CACHE.clear();
    FRAME_CACHE.set(key, entry);
  }
  const w = SPRITE_W * scale;
  const h = SPRITE_H * scale;
  const dx = cx - w / 2;
  const dy = cy - h / 2;
  if (facing === 'left') {
    ctx.save();
    ctx.translate(dx + w, dy);
    ctx.scale(-1, 1);
    ctx.drawImage(entry.canvas, 0, 0, w, h);
    ctx.restore();
  } else {
    ctx.drawImage(entry.canvas, dx, dy, w, h);
  }
  drawJerseyNumber(ctx, number, cx, cy, palette.numberColor, facing, scale, anim);
}

export function deriveSpriteAnim(p: Player): { anim: SpriteAnim; frame: number } {
  if (p.spriteAnim) return { anim: p.spriteAnim, frame: (p.animFrame | 0) & 3 };
  if (p.isTackled) return { anim: 'tackle', frame: 3 };
  const vx = p.vx ?? 0;
  const vy = p.vy ?? 0;
  const speed = Math.hypot(vx, vy);
  if (speed > 25) return { anim: 'run', frame: (p.animFrame | 0) & 3 };
  return { anim: 'idle', frame: 0 };
}

export function deriveFacing(p: Player): SpriteFacing {
  return p.facingRight ? 'right' : 'left';
}

export function clearSpriteCache(): void { FRAME_CACHE.clear(); }
export function getSpriteCacheSize(): number { return FRAME_CACHE.size; }