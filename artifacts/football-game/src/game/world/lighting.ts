import type { LightingState, RoofState, TimeOfDay, WeatherCond, Stadium } from './stadium';

/**
 * Computes lighting conditions based on the time of day setting.
 * Upgraded to deliver high-contrast 90s pixel-arcade color profiles.
 */
export function computeLighting(
  time: TimeOfDay | string,
  roof: RoofState,
  weather: WeatherCond,
  stadium: Stadium | null,
  snapProgress?: number // Optional snap counter or value from 0-100 for dynamic transitions
): LightingState {
  let ambient: number = 1.0;
  let shadowLength: number = 1.0;
  let tint: string = 'rgba(255, 255, 255, 0)';
  let artificialLights = false;
  let artificialIntensity = 0;

  // Normalize string/setting inputs to enable dynamic sub-step extraction
  const inputSetting = String(time).toLowerCase();

  // Extract custom progression factors if passed within the string (e.g., "evening_4")
  let playFactor = 0.5;
  if (snapProgress !== undefined) {
    playFactor = Math.max(0, Math.min(1, snapProgress / 100));
  } else {
    const match = inputSetting.match(/\d+/);
    if (match) playFactor = Math.max(0, Math.min(1, parseInt(match[0], 10) / 10));
  }

  // ── 1. RETRO PALETTE MATRIX WITH ARCADIAN PALETTE COLOR-SWAPS ──
  if (inputSetting.includes('morn')) {
    ambient = 0.82 + (playFactor * 0.08);
    shadowLength = 2.6 - (playFactor * 0.5);
    tint = lerpColors('rgba(255, 140, 70, 0.18)', 'rgba(255, 210, 130, 0.12)', playFactor);
  } else if (inputSetting.includes('afternoon')) {
    ambient = 1.05;
    shadowLength = 0.55 + (playFactor * 0.15);
    tint = 'rgba(255, 255, 245, 0.02)';
  } else if (inputSetting.includes('evening')) {
    ambient = 0.78 - (playFactor * 0.12);
    shadowLength = 1.8 + (playFactor * 0.6);
    const earlySunset = 'rgba(240, 100, 40, 0.28)';
    const lateDusk = 'rgba(110, 50, 120, 0.38)';
    tint = lerpColors(earlySunset, lateDusk, playFactor);
    artificialLights = true;
    artificialIntensity = 0.40 + (playFactor * 0.45);
  } else {
    // 🕹️ PREMIUM CRT NIGHT LIGHTING PROFILE:
    ambient = 0.76;
    shadowLength = 1.45;
    tint = 'rgba(24, 20, 76, 0.28)';
    artificialLights = true;
    artificialIntensity = 1.90; 
  }

  // ── 2. ROOF OVERRIDE SYSTEM ──
  if (roof === 'closed') {
    shadowLength = Math.min(shadowLength, 0.22);
    artificialLights = true;
    artificialIntensity = Math.max(artificialIntensity, 0.95);
    if (inputSetting.includes('night')) {
      ambient = 0.72;
      tint = 'rgba(48, 58, 98, 0.20)';
    } else if (inputSetting.includes('evening')) {
      ambient = 0.75;
      tint = 'rgba(175, 155, 135, 0.16)';
    } else {
      ambient = 0.96;
      tint = 'rgba(225, 230, 250, 0.08)';
    }
  }

  // ── 3. ATMOSPHERIC WEATHER COEFFICIENTS (OPEN STADIUMS ONLY) ──
  if (roof === 'open') {
    if (weather === 'Rain') {
      ambient *= 0.75;
      tint = mergeTint(tint, 'rgba(45, 62, 88, 0.25)');
      shadowLength *= 0.35;
    } else if (weather === 'Snow') {
      ambient = Math.min(1.12, ambient * 1.18);
      tint = mergeTint(tint, 'rgba(190, 210, 245, 0.20)');
      shadowLength *= 0.45;
    } else if (weather === 'Cloudy') {
      ambient *= 0.82;
      tint = mergeTint(tint, 'rgba(110, 115, 128, 0.12)');
      shadowLength *= 0.40;
    } else if (weather === 'Thin Air') {
      ambient = Math.min(1.18, ambient * 1.06);
      tint = mergeTint(tint, 'rgba(140, 195, 255, 0.12)');
      shadowLength *= 1.15;
    }
  }

  // ── 4. VISUAL THEME NUDGES ──
  if (stadium) {
    if (stadium.visualTheme === 'dome') {
      shadowLength = Math.min(shadowLength, 0.15);
      artificialLights = true;
      artificialIntensity = Math.max(artificialIntensity, 0.98);
    } else if (stadium.visualTheme === 'fieldhouse' || stadium.visualTheme === 'practice') {
      shadowLength *= 0.85;
    }
  }

  // ── 5. RIGID RUNTIME BOUNDS PROTECTION ──
  if (inputSetting.includes('night')) {
    ambient = Math.min(ambient, 0.85);
  }
  if (inputSetting.includes('evening')) {
    ambient = Math.min(ambient, 0.85);
  }

  return { ambient, shadowLength, tint, artificialLights, artificialIntensity };
}

/** Helper function to smoothly linear-interpolate (lerp) two hex or RGBA color structures safely */
function lerpColors(colorA: string, colorB: string, factor: number): string {
  const cA = parseRGBA(colorA);
  const cB = parseRGBA(colorB);
  const rA = cA ? cA[0] : 255;
  const gA = cA ? cA[1] : 255;
  const bA = cA ? cA[2] : 255;
  const aA = cA ? cA[3] : 0;
  const rB = cB ? cB[0] : 255;
  const gB = cB ? cB[1] : 255;
  const bB = cB ? cB[2] : 255;
  const aB = cB ? cB[3] : 0;
  const r = Math.round(rA + (rB - rA) * factor);
  const g = Math.round(gA + (gB - gA) * factor);
  const b = Math.round(bA + (bB - bA) * factor);
  const a = aA + (aB - aA) * factor;
  return `rgba(${r},${g},${b},${a.toFixed(3)})`;
}

/** Combine two rgba tints by averaging their alpha-weighted channels safely */
export function mergeTint(a: string, b: string): string {
  const pa = parseRGBA(a);
  const pb = parseRGBA(b);
  if (!pa) return b;
  if (!pb) return a;

  const wa = pa[3];
  const wb = pb[3];
  const wsum = wa + wb || 1;

  const r = Math.round((pa[0] * wa + pb[0] * wb) / wsum);
  const g = Math.round((pa[1] * wa + pb[1] * wb) / wsum);
  const bb = Math.round((pa[2] * wa + pb[2] * wb) / wsum);
  const al = Math.min(0.85, wa + wb * 0.6);
  return `rgba(${r},${g},${bb},${al.toFixed(3)})`;
}

/** High-speed regex pattern engine parser safely configured to avoid array lookup exceptions */
export function parseRGBA(s: string): [number, number, number, number] | null {
  const m = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+))?\s*\)/.exec(s);
  if (!m) return null;
  return [
    m[1] !== undefined ? +m[1] : 0,
    m[2] !== undefined ? +m[2] : 0,
    m[3] !== undefined ? +m[3] : 0,
    m[4] !== undefined ? +m[4] : 1
  ];
}

export const TIME_OF_DAY_LABEL: Record<TimeOfDay, string> = {
  morning: 'MORNING',
  afternoon: 'AFTERNOON',
  evening: 'EVENING',
  night: 'NIGHT',
};

export function timeOfDayFromSetting(s: string): TimeOfDay {
  const v = s.toLowerCase();
  if (v.includes('night')) return 'night';
  if (v.includes('evening')) return 'evening';
  if (v.includes('morn')) return 'morning';
  return 'afternoon';
}

/**
 * 💡 PIXELATED STADIUM LIGHT FLUE/HALOS
 * Renders authentic 2D pixel blocks forming concentric stepped color rings instead of smooth modern gradients.
 */
export function drawStadiumFourCornerHalos(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  state: LightingState
): void {
  if (!state.artificialLights || state.artificialIntensity < 0.5) return;

  const pixelSize = 6;
  const baseRadius = Math.round(96 * (state.artificialIntensity / 1.90));

  const corners = [
    { x: 0, y: 0 },
    { x: canvasWidth, y: 0 },
    { x: 0, y: Math.floor(canvasHeight * 0.12) },
    { x: canvasWidth, y: Math.floor(canvasHeight * 0.12) }
  ];

  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  corners.forEach(corner => {
    const gridX = Math.floor(corner.x / pixelSize) * pixelSize;
    const gridY = Math.floor(corner.y / pixelSize) * pixelSize;
    const radiusInPixels = Math.floor(baseRadius / pixelSize);

    for (let dy = -radiusInPixels; dy <= radiusInPixels; dy++) {
      for (let dx = -radiusInPixels; dx <= radiusInPixels; dx++) {
        const distSq = dx * dx + dy * dy;
        if (distSq > radiusInPixels * radiusInPixels) continue;

        const plotX = gridX + dx * pixelSize;
        const plotY = gridY + dy * pixelSize;

        if (plotX < 0 || plotX >= canvasWidth || plotY < 0 || plotY >= canvasHeight) continue;

        const distRatio = Math.sqrt(distSq) / radiusInPixels;
        let intensityStep = 0;
        if (distRatio < 0.25) intensityStep = 3;
        else if (distRatio < 0.55) intensityStep = 2;
        else if (distRatio < 0.90) intensityStep = 1;

        if (intensityStep === 0) continue;

        const alpha = 0.04 * intensityStep * (state.artificialIntensity / 1.90);
        ctx.fillStyle = `rgba(225, 240, 255, ${alpha.toFixed(3)})`;
        ctx.fillRect(plotX, plotY, pixelSize, pixelSize);
      }
    }
  });

  ctx.restore();
}

/**
 * 📺 CRT STEP-DITHERED VIGNETTE FRAME
 * Masks screen edges using grid patterns instead of smooth canvas math.
 */
export function applyRetroVignetteFlash(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  state: LightingState,
  flashModifier: number = 0
): void {
  const parsed = parseRGBA(state.tint);
  if (!parsed) return;

  ctx.save();

  const pixelSize = 8; 
  const cols = Math.ceil(canvasWidth / pixelSize);
  const rows = Math.ceil(canvasHeight / pixelSize);

  const centerX = canvasWidth / 2;
  const centerY = canvasHeight / 2;
  const maxDist = Math.max(centerX, centerY);

  const r = parsed[0];
  const g = parsed[1];
  const b = parsed[2];
  const baseAlpha = parsed[3];

  const targetEdgeAlpha = Math.min(0.65, baseAlpha * 1.20 + (flashModifier * 0.20));

  for (let row = 0; row < rows; row++) {
    const y = row * pixelSize;
    if (y > centerY - canvasHeight * 0.25 && y < centerY + canvasHeight * 0.25) {
      const distY = Math.abs(y - centerY);
      const edgeWeightY = Math.pow(distY / centerY, 2.5);
      if (edgeWeightY < 0.05) continue;
    }

    for (let col = 0; col < cols; col++) {
      const x = col * pixelSize;

      const dx = x - centerX;
      const dy = y - centerY;
      const dist = Math.sqrt(dx * dx + dy * dy);

      const normDist = Math.min(1, dist / maxDist);
      if (normDist < 0.45) continue; 

      const steppedProgress = Math.floor(normDist * 4) / 4;
      const alphaWeight = Math.pow((steppedProgress - 0.45) / 0.55, 2);

      if (alphaWeight <= 0) continue;

      const finalAlpha = targetEdgeAlpha * alphaWeight;

      const modR = Math.max(0, Math.min(255, r - 8 + Math.floor(flashModifier * 25)));
      const modB = Math.max(0, Math.min(255, b + 12));

      ctx.fillStyle = `rgba(${modR}, ${g}, ${modB}, ${finalAlpha.toFixed(3)})`;
      ctx.fillRect(x, y, pixelSize, pixelSize);
    }
  }

  ctx.restore();
}
