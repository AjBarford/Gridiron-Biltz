// Referee sprite loader + animation helper.
// PNG frames live in /public/assets/referees/ (20 files: 2 genders × 10 frames).
// Each frame is a uniform 56x80 PNG, transparent background, figure bottom-anchored.
// The renderer draws them to canvas at REF_RENDER_W x REF_RENDER_H so they read at
// player scale on the 960x540 field.
//
// SPRITE_VERSION cache-buster — bump whenever the PNGs are re-extracted so the
// browser doesn't serve a stale half-body version from disk cache.

export type RefereeGender = 'male' | 'female';
export type RefereeSignal =
  | 'idle'
  | 'walk'
  | 'run'
  | 'flag'         // flag thrown — penalty
  | 'touchdown'
  | 'first_down'
  | 'incomplete'
  | 'blow_whistle';

const FRAME_NAMES = [
  'idle', 'idle2', 'walk', 'run',
  'blow_whistle', 'flag_down', 'flag_up',
  'first_down', 'touchdown', 'incomplete',
] as const;
type FrameName = typeof FRAME_NAMES[number];

const cache: Record<string, HTMLImageElement> = {};
let loadStarted = false;
let loadedCount = 0;

const SPRITE_VERSION = 3;   // bump when PNGs are re-extracted

function assetUrl(gender: RefereeGender, frame: FrameName): string {
  const base = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';
  return `${base}assets/referees/${gender}_${frame}.png?v=${SPRITE_VERSION}`.replace('//', '/');
}

/** Kick off async preload of all 20 frames. Idempotent. */
export function preloadRefereeSprites(): void {
  if (loadStarted) return;
  loadStarted = true;
  for (const gender of ['male', 'female'] as const) {
    for (const frame of FRAME_NAMES) {
      const key = `${gender}_${frame}`;
      const img = new Image();
      img.onload = () => { loadedCount++; };
      img.onerror = () => { /* swallow — renderer falls back to procedural */ };
      img.src = assetUrl(gender, frame);
      cache[key] = img;
    }
  }
}

/** True once all 20 frames have decoded. Renderer can fall back to procedural before. */
export function refereeSpritesReady(): boolean {
  return loadedCount >= FRAME_NAMES.length * 2;
}

/**
 * Pick the current animation frame for a ref given signal + animation time.
 * Returns the cached HTMLImageElement (or null if asset failed to load).
 */
export function getRefereeFrame(
  gender: RefereeGender,
  signal: RefereeSignal,
  animT: number,
): HTMLImageElement | null {
  let frame: FrameName;
  switch (signal) {
    case 'flag':
      // alternate flag_down / flag_up over 0.4s for a throwing-arc feel
      frame = (animT % 0.4) < 0.2 ? 'flag_down' : 'flag_up';
      break;
    case 'touchdown':   frame = 'touchdown'; break;
    case 'first_down':  frame = 'first_down'; break;
    case 'incomplete':  frame = 'incomplete'; break;
    case 'blow_whistle': frame = 'blow_whistle'; break;
    case 'run':         frame = 'run'; break;
    case 'walk':
      // alternate walk / idle2 (mid-stride) at 6 fps
      frame = Math.floor(animT * 6) % 2 === 0 ? 'walk' : 'idle2';
      break;
    case 'idle':
    default:
      // subtle breathing cycle every 0.8s
      frame = (animT % 0.8) < 0.4 ? 'idle' : 'idle2';
  }
  const img = cache[`${gender}_${frame}`];
  if (img && img.complete && img.naturalWidth > 0) return img;
  return null;
}

/** On-canvas render size (target). Source frames are uniform 56x80 with the figure
 *  bottom-anchored, so the renderer should draw with the bottom edge sitting at the
 *  ref's ground-plane y (feet planted, not floating or sinking).
 *  Aspect 24:34 ≈ 0.706 closely matches source 56:80 = 0.700, so figures stay
 *  proportional. Bumped from 20x28 → 24x34 so refs read as full-body figures
 *  next to player sprites instead of looking like half-figures. */
export const REF_RENDER_W = 24;
export const REF_RENDER_H = 34;
