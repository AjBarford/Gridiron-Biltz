// ─────────────────────────────────────────────────────────────────────────────
//  LIGHTING ENGINE — pure functions. No canvas calls; just numbers + colors.
//  GameEngine.ts calls computeLighting() once per frame and renders the overlay.
// ─────────────────────────────────────────────────────────────────────────────

import type {
  LightingState, RoofState, TimeOfDay, WeatherCond, Stadium,
} from './stadium';

/**
 * Solve for the lighting snapshot given the current stadium environment.
 *
 * Hard rule (per spec): if `time = 'night'` or `'evening'`, the result must
 * NEVER look like daytime — even with closed roof + clear weather.
 */
export function computeLighting(
  time: TimeOfDay,
  roof: RoofState,
  weather: WeatherCond,
  stadium: Stadium | null,
): LightingState {
  // ── 1. Base by time of day ──
  // Closed roof normalizes ambient to "indoor afternoon" but keeps the
  // night/evening *vibe* via tint and artificial lights so we don't lose the
  // requested kickoff feel.
  let ambient: number;
  let shadowLength: number;
  let tint: string;
  let artificialLights = false;
  let artificialIntensity = 0;

  switch (time) {
    case 'morning': {
      ambient = 0.92;
      shadowLength = 1.6; // long shadows
      tint = 'rgba(255,225,180,0.10)'; // soft warm
      break;
    }
    case 'afternoon': {
      ambient = 1.0;
      shadowLength = 0.45; // shortest
      tint = 'rgba(255,250,235,0.04)'; // near-neutral
      break;
    }
    case 'evening': {
      ambient = 0.80;
      shadowLength = 1.85;
      tint = 'rgba(255,150,80,0.22)'; // warm orange
      artificialLights = true;
      artificialIntensity = 0.45;
      break;
    }
    case 'night': {
      ambient = 0.42;
      shadowLength = 0;
      tint = 'rgba(20,38,80,0.55)'; // cool deep-blue overlay
      artificialLights = true;
      artificialIntensity = 1.0;
      break;
    }
  }

  // ── 2. Roof modifications ──
  if (roof === 'closed') {
    // Indoor-arena flat lighting: kill cast-shadow direction, soften tint,
    // and bring up artificial lights so the field is *evenly* lit.
    shadowLength = Math.min(shadowLength, 0.3);
    artificialLights = true;
    artificialIntensity = Math.max(artificialIntensity, 0.85);
    if (time === 'night') {
      // closed at night still feels indoor-arena — pull the deep blue back
      // a bit so players are visible while staying clearly "night".
      ambient = Math.max(ambient, 0.65);
      tint = 'rgba(40,60,110,0.30)';
    } else if (time === 'evening') {
      ambient = Math.max(ambient, 0.78);
      tint = 'rgba(220,200,160,0.10)';
    } else {
      // Afternoon/morning indoor: clean white-ish stadium light, ambient stays high.
      ambient = Math.max(ambient, 0.92);
      tint = 'rgba(245,245,255,0.06)';
    }
  }

  // ── 3. Weather modifications ──
  // Only apply atmospheric weather for OPEN roofs. Closed-roof weather is moot.
  if (roof === 'open') {
    if (weather === 'Rain') {
      ambient *= 0.78;
      tint = mergeTint(tint, 'rgba(60,80,110,0.25)');
      shadowLength *= 0.5;
    } else if (weather === 'Snow') {
      ambient *= 0.88;
      tint = mergeTint(tint, 'rgba(220,225,235,0.18)');
      shadowLength *= 0.6;
    } else if (weather === 'Cloudy') {
      ambient *= 0.92;
      shadowLength *= 0.7;
    } else if (weather === 'Thin Air') {
      // High altitude → very crisp light, minor tint.
      ambient = Math.min(1.0, ambient * 1.05);
      tint = mergeTint(tint, 'rgba(180,210,255,0.08)');
    }
  }

  // ── 4. Stadium-theme nudges ──
  if (stadium) {
    if (stadium.visualTheme === 'dome') {
      // True domes always force evenly-lit interior look.
      shadowLength = Math.min(shadowLength, 0.2);
      artificialLights = true;
      artificialIntensity = Math.max(artificialIntensity, 0.8);
    } else if (stadium.visualTheme === 'fieldhouse' || stadium.visualTheme === 'practice') {
      // Practice fields = utilitarian
      shadowLength *= 0.85;
    }
  }

  // ── 5. Hard guard: enforce night/evening must never look like daytime ──
  if (time === 'night') {
    ambient = Math.min(ambient, 0.68);
    artificialLights = true;
    artificialIntensity = Math.max(artificialIntensity, 0.85);
  }
  if (time === 'evening') {
    ambient = Math.min(ambient, 0.86);
  }

  return { ambient, shadowLength, tint, artificialLights, artificialIntensity };
}

/** Combine two rgba tints by averaging their alpha-weighted color. Cheap and good enough. */
function mergeTint(a: string, b: string): string {
  const pa = parseRGBA(a), pb = parseRGBA(b);
  if (!pa) return b;
  if (!pb) return a;
  const wa = pa[3], wb = pb[3];
  const wsum = wa + wb || 1;
  const r = Math.round((pa[0]*wa + pb[0]*wb) / wsum);
  const g = Math.round((pa[1]*wa + pb[1]*wb) / wsum);
  const bb = Math.round((pa[2]*wa + pb[2]*wb) / wsum);
  const al = Math.min(0.85, wa + wb * 0.6);
  return `rgba(${r},${g},${bb},${al.toFixed(3)})`;
}
function parseRGBA(s: string): [number, number, number, number] | null {
  const m = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+))?\s*\)/.exec(s);
  if (!m) return null;
  return [+m[1]!, +m[2]!, +m[3]!, m[4] !== undefined ? +m[4]! : 1];
}

/** Simple time → label for HUD readouts. */
export const TIME_OF_DAY_LABEL: Record<TimeOfDay, string> = {
  morning:   'MORNING',
  afternoon: 'AFTERNOON',
  evening:   'EVENING',
  night:     'NIGHT',
};

/** Map the user-visible kickoff selector ("Day"/"Night"/etc) to a TimeOfDay. */
export function timeOfDayFromSetting(s: string): TimeOfDay {
  const v = s.toLowerCase();
  if (v.includes('night'))   return 'night';
  if (v.includes('evening')) return 'evening';
  if (v.includes('morn'))    return 'morning';
  return 'afternoon';
}
