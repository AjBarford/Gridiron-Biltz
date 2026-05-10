/**
 * Pregame tunnel entrance — cinematic walkout for the home team.
 *
 * Self-contained sub-system. Engine just calls:
 *   const ts = initTunnelScene(homeTeam);
 *   updateTunnelScene(ts, dt, CW);   // returns true when done
 *   renderTunnelScene(ctx, CW, CH, ts);
 *
 * No engine fields are mutated. Pure screen-space rendering — does NOT
 * depend on the field/world camera transform.
 */

import type { NFLTeam } from '../types';
import {
  drawPlayerSprite,
  paletteForTeam,
  bodyKindForRole,
  SKIN_TONES,
  type PlayerPalette,
  type BodyKind,
} from '../sprites/playerSprite';
import type { PlayerRole } from '../types';

function hashStr(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}
function skinFor(role: string, num: number): string {
  return SKIN_TONES[hashStr(`${role}|${num}`) % SKIN_TONES.length]!;
}

export type TunnelSubPhase = 'black' | 'light' | 'walk' | 'run' | 'field' | 'done';

interface TunnelPlayer {
  role: PlayerRole;
  number: number;
  palette: PlayerPalette;
  body: BodyKind;
  x: number;
  y: number;
  speed: number;
  delay: number;
  bobPhase: number;
  isLead: boolean;
  animFrame: number;
}

interface FogParticle {
  x: number; y: number; vx: number; vy: number; life: number; size: number;
}

interface DustParticle {
  x: number; y: number; vx: number; vy: number; life: number; size: number;
}

export interface TunnelSceneState {
  t: number;
  sub: TunnelSubPhase;
  players: TunnelPlayer[];
  fog: FogParticle[];
  dust: DustParticle[];
  homeAbbr: string;
  homeName: string;
  homeCity: string;
  homeColors: { primary: string; secondary: string; text: string };
  starPlayer: { name: string; num: number; posLabel: string } | null;
  cameraX: number;
  cameraZoom: number;
  shakeT: number;
  shakeAmp: number;
  flickerT: number;
  skipPromptAlpha: number;
}

// ── Layout constants (screen space, designed against 960×540) ──────────────
const TUNNEL_TOTAL = 6.5;
const TUNNEL_BACK_X = 0;
const TUNNEL_MOUTH_X = 200;        // center of bright tunnel exit
const HELMET_THRESHOLD_X = 140;    // before this, render helmet only
const FULL_BODY_X = 200;           // after this, fully visible
const FLOOR_Y = 380;               // baseline y for player feet

// Position queue — QB leads, then skill players, then OL chunks at the back.
const HOME_ROLES: PlayerRole[] = ['QB','RB','WR','WR','TE','LT','LG','C','RG','RT','S'];
const HOME_NUMBERS = [9, 22, 88, 81, 87, 76, 65, 55, 67, 78, 33];

// ── Init ───────────────────────────────────────────────────────────────────
export function initTunnelScene(
  home: NFLTeam,
  starPlayer: { name: string; num: number; posLabel: string } | null = null,
): TunnelSceneState {
  const players: TunnelPlayer[] = HOME_ROLES.map((role, i) => {
    const number = HOME_NUMBERS[i] ?? (10 + i);
    const palette = paletteForTeam(home, skinFor(role, number));
    return {
      role,
      number,
      palette,
      body: bodyKindForRole(role),
      x: -50 - i * 26,                         // staggered queue inside tunnel
      y: FLOOR_Y - 14 + ((i % 3) - 1) * 14,    // 3 lateral rows
      speed: 0,
      delay: 0.6 + i * 0.18,
      bobPhase: Math.random() * Math.PI * 2,
      isLead: i === 0,
      animFrame: 0,
    };
  });
  return {
    t: 0,
    sub: 'black',
    players,
    fog: [],
    dust: [],
    homeAbbr: home.abbr,
    homeName: home.name,
    homeCity: home.city,
    homeColors: { primary: home.primary, secondary: home.secondary, text: home.textColor },
    starPlayer,
    cameraX: 480,
    cameraZoom: 1.0,
    shakeT: 0,
    shakeAmp: 0,
    flickerT: 0,
    skipPromptAlpha: 0,
  };
}

// ── Update ─────────────────────────────────────────────────────────────────
/** Returns true when the scene is finished and the engine should advance phase. */
export function updateTunnelScene(s: TunnelSceneState, dt: number, CW: number): boolean {
  s.t += dt;
  s.flickerT += dt;

  // Sub-phase ramp
  if      (s.t < 0.4)            s.sub = 'black';
  else if (s.t < 1.2)            s.sub = 'light';
  else if (s.t < 3.2)            s.sub = 'walk';
  else if (s.t < 5.2)            s.sub = 'run';
  else if (s.t < TUNNEL_TOTAL)   s.sub = 'field';
  else                           { s.sub = 'done'; return true; }

  // Player walk/run physics
  for (const p of s.players) {
    if (s.t < p.delay) continue;
    let target = 0;
    if      (s.sub === 'light') target = 22;
    else if (s.sub === 'walk')  target = 44;
    else if (s.sub === 'run')   target = 160;
    else if (s.sub === 'field') target = 100;
    p.speed += (target - p.speed) * Math.min(1, dt * 3);
    p.x += p.speed * dt;
    p.bobPhase += dt * (4 + p.speed * 0.04);
    // Cycle 4-frame run animation when actually moving
    p.animFrame = (p.animFrame + dt * (p.speed > 60 ? 10 : p.speed > 20 ? 6 : 0)) % 4;
  }

  // Fog particles drift out of tunnel mouth
  if (s.t < 5.2 && Math.random() < 0.75) {
    s.fog.push({
      x: HELMET_THRESHOLD_X + (Math.random() - 0.5) * 80,
      y: 280 + Math.random() * 120,
      vx: 8 + Math.random() * 26,
      vy: -3 - Math.random() * 8,
      life: 1.0,
      size: 14 + Math.random() * 22,
    });
  }
  s.fog = s.fog.filter((f) => {
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.life -= dt * 0.55;
    f.size += 16 * dt;
    return f.life > 0;
  });

  // Dust kicked up under running feet
  if (s.sub === 'run' || s.sub === 'field') {
    for (const p of s.players) {
      if (p.speed < 80) continue;
      if (Math.random() < 0.4) {
        s.dust.push({
          x: p.x - 6, y: FLOOR_Y + 4,
          vx: -10 - Math.random() * 30,
          vy: -8 - Math.random() * 14,
          life: 0.9,
          size: 4 + Math.random() * 4,
        });
      }
    }
  }
  s.dust = s.dust.filter((d) => {
    d.x += d.vx * dt; d.y += d.vy * dt;
    d.vy += 80 * dt;
    d.life -= dt * 1.4;
    return d.life > 0;
  });

  // Camera follow (lerp) + zoom
  const lead = s.players.find((p) => p.isLead)!;
  const camTargetX = Math.max(CW / 2, Math.min(CW * 0.7, lead.x + 100));
  s.cameraX += (camTargetX - s.cameraX) * Math.min(1, dt * 1.6);
  let targetZoom = 1.0;
  if      (s.sub === 'light') targetZoom = 1.2;
  else if (s.sub === 'walk')  targetZoom = 1.18;
  else if (s.sub === 'run')   targetZoom = 1.06;
  else if (s.sub === 'field') targetZoom = 1.0;
  s.cameraZoom += (targetZoom - s.cameraZoom) * Math.min(1, dt * 1.5);

  // Trigger shake when lead crosses the tunnel exit during the run
  if (s.sub === 'run' && s.shakeT === 0 && lead.x > FULL_BODY_X + 20) {
    s.shakeT = 0.55;
    s.shakeAmp = 6;
  }
  if (s.shakeT > 0) s.shakeT = Math.max(0, s.shakeT - dt);

  // Skip prompt fades in after 1.0s
  s.skipPromptAlpha = clamp01((s.t - 1.0) / 0.6);

  return false;
}

// ── Render ─────────────────────────────────────────────────────────────────
export function renderTunnelScene(
  ctx: CanvasRenderingContext2D,
  CW: number, CH: number,
  s: TunnelSceneState,
): void {
  // Layer 1: black canvas
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, CW, CH);

  // Layer 2: stadium silhouette appears as we approach the field
  const stadiumAlpha = clamp01((s.t - 4.4) / 1.2);
  if (stadiumAlpha > 0) drawStadiumSilhouette(ctx, CW, CH, stadiumAlpha, s);

  // Camera shake (whole field block)
  const shakeFrac = s.shakeT > 0 ? s.shakeT / 0.55 : 0;
  const shx = (Math.random() - 0.5) * s.shakeAmp * shakeFrac;
  const shy = (Math.random() - 0.5) * s.shakeAmp * shakeFrac;
  ctx.save();
  ctx.translate(shx, shy);

  // Layer 3: tunnel mouth gradient (radial bloom at exit)
  const lightAlpha = clamp01((s.t - 0.3) / 0.8);
  drawTunnelMouth(ctx, CW, CH, lightAlpha);

  // Layer 4: tunnel floor (concrete inside, grass outside)
  drawTunnelFloor(ctx, CW, CH, lightAlpha, stadiumAlpha);

  // Layer 5: spotlight glow at exit (animated flicker)
  drawSpotlight(ctx, CW, CH, s, lightAlpha);

  // Layer 6: fog particles (under players)
  drawFog(ctx, s, lightAlpha);

  // Layer 7+8: players — helmet-only when deep in tunnel, full body once past threshold
  drawPlayers(ctx, s);

  // Layer 9: stadium light cones fade in
  if (stadiumAlpha > 0) drawLightCones(ctx, CW, CH, stadiumAlpha);

  // Layer 10: dust kicked up by running feet
  drawDust(ctx, s);

  ctx.restore();

  // Layer 11 (screen space, no shake): dark vignette + team banner + skip prompt
  drawVignette(ctx, CW, CH, s);
  drawStarPlayerCard(ctx, CW, CH, s);
  drawTeamBanner(ctx, CW, CH, s);
  drawSkipPrompt(ctx, CW, CH, s);
}

// ── Drawing helpers ────────────────────────────────────────────────────────
function drawStadiumSilhouette(
  ctx: CanvasRenderingContext2D, CW: number, CH: number, alpha: number, s: TunnelSceneState,
) {
  ctx.save();
  ctx.globalAlpha = alpha * 0.55;
  // Distant stands as horizontal bands
  const grad = ctx.createLinearGradient(0, 0, 0, CH);
  grad.addColorStop(0, '#0a1428');
  grad.addColorStop(0.55, '#152a44');
  grad.addColorStop(1, '#000');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CW, CH);
  // Distant lit windows / scoreboard lights — random sparse dots seeded by city
  ctx.globalAlpha = alpha * 0.7;
  ctx.fillStyle = s.homeColors.secondary;
  for (let i = 0; i < 18; i++) {
    const x = ((i * 53 + 91) % CW);
    const y = 50 + ((i * 17) % 60);
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.restore();
}

function drawTunnelMouth(ctx: CanvasRenderingContext2D, _CW: number, CH: number, lightAlpha: number) {
  // Tunnel walls — dark trapezoid framing the bright mouth
  ctx.fillStyle = '#0a0a0c';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(TUNNEL_MOUTH_X - 80, 100);
  ctx.lineTo(TUNNEL_MOUTH_X + 20, 110);
  ctx.lineTo(TUNNEL_MOUTH_X + 20, FLOOR_Y);
  ctx.lineTo(TUNNEL_MOUTH_X - 80, FLOOR_Y + 30);
  ctx.lineTo(0, CH);
  ctx.closePath();
  ctx.fill();
  // Mouth bloom — bright radial behind the doorway
  const grad = ctx.createRadialGradient(
    TUNNEL_MOUTH_X - 40, 240, 10,
    TUNNEL_MOUTH_X - 40, 240, 220,
  );
  grad.addColorStop(0, `rgba(255, 240, 200, ${0.85 * lightAlpha})`);
  grad.addColorStop(0.45, `rgba(180, 200, 255, ${0.35 * lightAlpha})`);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 50, 460, FLOOR_Y - 10);
}

function drawTunnelFloor(
  ctx: CanvasRenderingContext2D, CW: number, CH: number,
  lightAlpha: number, stadiumAlpha: number,
) {
  // Concrete floor inside the tunnel
  ctx.fillStyle = '#1c1c20';
  ctx.fillRect(0, FLOOR_Y, TUNNEL_MOUTH_X + 20, CH - FLOOR_Y);
  // Painted stripe down the middle of the tunnel floor
  ctx.fillStyle = `rgba(220, 220, 90, ${0.3 + 0.4 * lightAlpha})`;
  ctx.fillRect(20, FLOOR_Y + 28, TUNNEL_MOUTH_X - 30, 3);
  // Field grass outside the tunnel — fades in with stadium
  const grassAlpha = Math.max(0.15, stadiumAlpha);
  ctx.fillStyle = `rgba(28, 92, 38, ${grassAlpha})`;
  ctx.fillRect(TUNNEL_MOUTH_X + 20, FLOOR_Y, CW - TUNNEL_MOUTH_X - 20, CH - FLOOR_Y);
  // Yard lines on the field (subtle, fade in with stadium)
  ctx.strokeStyle = `rgba(255, 255, 255, ${0.18 * stadiumAlpha})`;
  ctx.lineWidth = 1;
  for (let x = TUNNEL_MOUTH_X + 60; x < CW; x += 50) {
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y + 8);
    ctx.lineTo(x, CH);
    ctx.stroke();
  }
}

function drawSpotlight(
  ctx: CanvasRenderingContext2D, _CW: number, _CH: number,
  s: TunnelSceneState, lightAlpha: number,
) {
  const flicker = 0.92 + 0.08 * Math.sin(s.flickerT * 18);
  const grad = ctx.createRadialGradient(
    TUNNEL_MOUTH_X, 220, 8,
    TUNNEL_MOUTH_X, 220, 160,
  );
  grad.addColorStop(0, `rgba(255, 255, 230, ${0.45 * lightAlpha * flicker})`);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(40, 60, 360, 360);
}

function drawFog(ctx: CanvasRenderingContext2D, s: TunnelSceneState, lightAlpha: number) {
  for (const f of s.fog) {
    ctx.fillStyle = `rgba(220, 220, 235, ${0.18 * f.life * lightAlpha})`;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDust(ctx: CanvasRenderingContext2D, s: TunnelSceneState) {
  for (const d of s.dust) {
    ctx.fillStyle = `rgba(180, 165, 130, ${0.55 * d.life})`;
    ctx.fillRect(d.x, d.y, d.size, d.size);
  }
}

function drawPlayers(ctx: CanvasRenderingContext2D, s: TunnelSceneState) {
  // Sort by x so back-of-queue players draw first (overlap correctness)
  const order = [...s.players].sort((a, b) => a.x - b.x);
  for (const p of order) {
    if (s.t < p.delay) continue;
    const bob = Math.sin(p.bobPhase) * (p.speed > 60 ? 1.2 : 0.5);
    if (p.x < HELMET_THRESHOLD_X) {
      // Helmet-top only — minimal pixel art, with team stripe
      drawHelmetOnly(ctx, p, p.x, p.y + bob, s.homeColors);
    } else {
      // Once past the helmet threshold, render the full body at FULL opacity.
      // No alpha crossfade — the retro aesthetic calls for solid sprites,
      // and the tunnel-mouth fog/spotlight already softens the visual handoff.
      drawFullBody(ctx, p, p.x, p.y + bob);
    }
    // Lead player gets a subtle spotlight cone
    if (p.isLead && p.x > HELMET_THRESHOLD_X && s.sub !== 'done') {
      drawLeadSpotlight(ctx, p.x, p.y);
    }
  }
}

function drawHelmetOnly(
  ctx: CanvasRenderingContext2D,
  _p: TunnelPlayer,
  x: number, y: number,
  colors: { primary: string; secondary: string },
) {
  // 14×8 retro helmet shape — dome + facemask hint + center stripe
  // Helmet body
  ctx.fillStyle = colors.primary;
  ctx.fillRect(x - 7, y - 4, 14, 8);
  // Top cap (slight dome)
  ctx.fillRect(x - 5, y - 6, 10, 2);
  // Center stripe
  ctx.fillStyle = colors.secondary;
  ctx.fillRect(x - 1, y - 6, 2, 10);
  // Facemask — 3 short bars on the front (right side, since players face right)
  ctx.fillStyle = '#2a2a2a';
  ctx.fillRect(x + 5, y - 1, 3, 1);
  ctx.fillRect(x + 5, y + 1, 3, 1);
  ctx.fillRect(x + 7, y - 2, 1, 5);
  // Subtle highlight blip
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(x - 4, y - 3, 2, 1);
}

function drawFullBody(ctx: CanvasRenderingContext2D, p: TunnelPlayer, x: number, y: number) {
  // Sprite is centered on (cx, cy) with feet ~6px below center → adjust so feet meet floor
  const cy = y - 8;
  const anim = p.speed > 60 ? 'run' : p.speed > 12 ? 'run' : 'idle';
  const frame = anim === 'run' ? Math.floor(p.animFrame) % 4 : 0;
  drawPlayerSprite(ctx, x, cy, {
    palette: p.palette,
    body: p.body,
    anim,
    frame,
    facing: 'right',
    number: p.number,
    scale: 1.0,
  });
}

function drawLeadSpotlight(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const grad = ctx.createRadialGradient(x, y - 30, 4, x, y - 30, 60);
  grad.addColorStop(0, 'rgba(255, 240, 180, 0.35)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(x - 60, y - 90, 120, 120);
}

function drawLightCones(ctx: CanvasRenderingContext2D, CW: number, CH: number, alpha: number) {
  // Two overhead stadium light banks beaming down on the field
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const cx of [CW * 0.55, CW * 0.85]) {
    const grad = ctx.createLinearGradient(cx, 0, cx, CH);
    grad.addColorStop(0, `rgba(255, 250, 220, ${0.18 * alpha})`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx - 14, 0);
    ctx.lineTo(cx + 14, 0);
    ctx.lineTo(cx + 90, CH);
    ctx.lineTo(cx - 90, CH);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawVignette(ctx: CanvasRenderingContext2D, CW: number, CH: number, s: TunnelSceneState) {
  // Heavy black edges that recede as the scene brightens
  const fade = s.sub === 'black' ? 1 : s.sub === 'light' ? 0.7
            : s.sub === 'walk' ? 0.45 : s.sub === 'run' ? 0.25 : 0.1;
  const grad = ctx.createRadialGradient(CW / 2, CH / 2, CW * 0.25, CW / 2, CH / 2, CW * 0.7);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, `rgba(0,0,0,${fade})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CW, CH);
}

function drawTeamBanner(ctx: CanvasRenderingContext2D, CW: number, CH: number, s: TunnelSceneState) {
  // Slides in from the right between t=1.0..2.0, holds, slides off after t=4.5
  const slideIn = clamp01((s.t - 1.0) / 0.5);
  const slideOut = clamp01((s.t - 4.8) / 0.6);
  const offset = (1 - slideIn) * 400 + slideOut * 400;
  if (slideIn === 0) return;
  const bx = CW - 280 + offset;
  const by = CH - 110;
  // Banner background
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(bx - 4, by - 4, 268, 60);
  ctx.fillStyle = s.homeColors.primary;
  ctx.fillRect(bx, by, 260, 52);
  // Side stripe
  ctx.fillStyle = s.homeColors.secondary;
  ctx.fillRect(bx, by, 6, 52);
  // Big abbr
  ctx.fillStyle = s.homeColors.text || '#fff';
  ctx.font = 'bold 28px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(s.homeAbbr, bx + 16, by + 32);
  // City + name
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.fillText(s.homeCity.toUpperCase(), bx + 80, by + 18);
  ctx.font = '10px "Courier New", monospace';
  ctx.fillText('TAKES THE FIELD', bx + 80, by + 36);
}

function drawStarPlayerCard(ctx: CanvasRenderingContext2D, _CW: number, CH: number, s: TunnelSceneState) {
  if (!s.starPlayer) return;
  // Show during walk + run + early field (1.5s..5.0s)
  const slideIn = clamp01((s.t - 1.5) / 0.5);
  const slideOut = clamp01((s.t - 4.6) / 0.5);
  if (slideIn === 0) return;
  const offset = (1 - slideIn) * -360 + slideOut * -360;
  const cx = 24 + offset;
  const cy = CH - 180;
  const cw = 320, ch = 96;
  // Bezel + bg
  ctx.fillStyle = 'rgba(0,0,0,0.78)';
  ctx.fillRect(cx - 4, cy - 4, cw + 8, ch + 8);
  ctx.fillStyle = '#0e1220';
  ctx.fillRect(cx, cy, cw, ch);
  // Team color stripe (left)
  ctx.fillStyle = s.homeColors.primary;
  ctx.fillRect(cx, cy, 8, ch);
  // Header band
  ctx.fillStyle = s.homeColors.primary;
  ctx.fillRect(cx + 8, cy, cw - 8, 22);
  ctx.fillStyle = s.homeColors.text || '#fff';
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`STARTING ${s.starPlayer.posLabel.toUpperCase()}`, cx + 16, cy + 16);
  // Big jersey number on right
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath(); ctx.arc(cx + cw - 38, cy + 60, 26, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = s.homeColors.primary;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx + cw - 38, cy + 60, 26, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`#${s.starPlayer.num}`, cx + cw - 38, cy + 67);
  // Player name (large)
  ctx.fillStyle = '#FFE500';
  ctx.font = 'bold 22px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(s.starPlayer.name.toUpperCase(), cx + 16, cy + 52);
  // Team line
  ctx.fillStyle = '#cfd6e6';
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.fillText(`${s.homeCity.toUpperCase()} ${s.homeName.toUpperCase()}`, cx + 16, cy + 78);
}

function drawSkipPrompt(ctx: CanvasRenderingContext2D, CW: number, CH: number, s: TunnelSceneState) {
  if (s.skipPromptAlpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = s.skipPromptAlpha * 0.7;
  ctx.fillStyle = '#fff';
  ctx.font = '10px "Courier New", monospace';
  ctx.textAlign = 'right';
  ctx.fillText('[SPACE / ENTER / CLICK] SKIP', CW - 12, CH - 10);
  ctx.restore();
}

// ── utils ──────────────────────────────────────────────────────────────────
function clamp01(v: number): number { return v < 0 ? 0 : v > 1 ? 1 : v; }
