/**
 * Pregame tunnel entrance — cinematic walkout for the home team.
 *
 * Self-contained sub-system. Engine just calls:
 *   const ts = initTunnelScene(homeTeam);
 *   updateTunnelScene(ts, dt, CW);   // returns true when done
 *   renderTunnelScene(ctx, CW, CH, ts);
 *
 * Fully re-architected with premium 2D retro-pixel stadium aesthetics,
 * grounded foot positioning, floor shadows, and crisp broadcast HUD elements.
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

interface SmokeParticle {
  x: number; y: number; vx: number; vy: number; life: number; maxLife: number; size: number; alpha: number;
}

interface SparkParticle {
  x: number; y: number; vx: number; vy: number; life: number; color: string;
}

interface TurfParticle {
  x: number; y: number; vx: number; vy: number; life: number; size: number;
}

export interface TunnelSceneState {
  t: number;
  sub: TunnelSubPhase;
  players: TunnelPlayer[];
  smoke: SmokeParticle[];
  sparks: SparkParticle[];
  turfDust: TurfParticle[];
  homeAbbr: string;
  homeName: string;
  homeCity: string;
  homeColors: { primary: string; secondary: string; text: string };
  starPlayer: { name: string; num: number; posLabel: string } | null;
  shakeT: number;
  shakeAmp: number;
  flickerT: number;
  skipPromptAlpha: number;
}

// ── Layout constants (screen space, designed against 960×540) ──────────────
const TUNNEL_TOTAL = 6.8;
const TUNNEL_MOUTH_X = 280;        // architectural exit boundary
const HELMET_THRESHOLD_X = 170;    // transition point into bright exit beam
const FLOOR_Y = 405;               // solid baseline y for player feet

// Ordered queue: Star QB leading, then skill players, then heavy linemen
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
      x: -70 - i * 32,
      y: FLOOR_Y + ((i % 3) - 1) * 10,
      speed: 0,
      delay: 0.4 + i * 0.14,
      bobPhase: Math.random() * Math.PI * 2,
      isLead: i === 0,
      animFrame: 0,
    };
  });
  return {
    t: 0,
    sub: 'black',
    players,
    smoke: [],
    sparks: [],
    turfDust: [],
    homeAbbr: home.abbr,
    homeName: home.name,
    homeCity: home.city,
    homeColors: { primary: home.primary, secondary: home.secondary, text: home.textColor },
    starPlayer,
    shakeT: 0,
    shakeAmp: 0,
    flickerT: 0,
    skipPromptAlpha: 0,
  };
}

// ── Update ─────────────────────────────────────────────────────────────────
export function updateTunnelScene(s: TunnelSceneState, dt: number, _CW: number): boolean {
  s.t += dt;
  s.flickerT += dt;

  // Cinematic Sub-phase transitions
  if      (s.t < 0.4)            s.sub = 'black';
  else if (s.t < 1.1)            s.sub = 'light';
  else if (s.t < 3.2)            s.sub = 'walk';
  else if (s.t < 5.4)            s.sub = 'run';
  else if (s.t < TUNNEL_TOTAL)   s.sub = 'field';
  else                           { s.sub = 'done'; return true; }

  // Player movement physics & animations
  for (const p of s.players) {
    if (s.t < p.delay) continue;
    let target = 0;
    if      (s.sub === 'light') target = 24;
    else if (s.sub === 'walk')  target = 48;
    else if (s.sub === 'run')   target = 190;
    else if (s.sub === 'field') target = 120;

    p.speed += (target - p.speed) * Math.min(1, dt * 4.0);
    p.x += p.speed * dt;
    p.bobPhase += dt * (5.0 + p.speed * 0.035);
    p.animFrame = (p.animFrame + dt * (p.speed > 60 ? 14 : p.speed > 20 ? 8 : 0)) % 4;
  }

  // Atmospheric stadium smoke billowing from tunnel mouth
  if (s.t > 1.0 && s.t < 5.8 && Math.random() < 0.45) {
    const lifeSpan = 1.4 + Math.random() * 0.8;
    s.smoke.push({
      x: TUNNEL_MOUTH_X - 20 + Math.random() * 40,
      y: FLOOR_Y - 20 + Math.random() * 40,
      vx: 20 + Math.random() * 22,
      vy: -3 - Math.random() * 5,
      life: lifeSpan,
      maxLife: lifeSpan,
      size: 24 + Math.random() * 28,
      alpha: 0.10 + Math.random() * 0.10,
    });
  }
  s.smoke = s.smoke.filter((sm) => {
    sm.x += sm.vx * dt;
    sm.y += sm.vy * dt;
    sm.life -= dt;
    sm.size += 16 * dt;
    return sm.life > 0;
  });

  // Pyro burst sparks when lead player bursts through exit
  const lead = s.players.find((p) => p.isLead)!;
  if (s.sub === 'run' && lead.x > TUNNEL_MOUTH_X - 20 && s.sparks.length === 0) {
    for (let i = 0; i < 28; i++) {
      const angle = -Math.PI * 0.75 - Math.random() * Math.PI * 0.5;
      const spd = 80 + Math.random() * 180;
      s.sparks.push({
        x: TUNNEL_MOUTH_X,
        y: FLOOR_Y - 24,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0.5 + Math.random() * 0.4,
        color: Math.random() > 0.3 ? '#ffe066' : '#ffffff',
      });
    }
  }
  s.sparks = s.sparks.filter((sp) => {
    sp.x += sp.vx * dt;
    sp.y += sp.vy * dt;
    sp.vy += 250 * dt;
    sp.life -= dt * 1.3;
    return sp.life > 0;
  });

  // Turf debris kicked up by cleats during run
  if (s.sub === 'run' || s.sub === 'field') {
    for (const p of s.players) {
      if (p.speed < 80) continue;
      if (Math.random() < 0.3) {
        s.turfDust.push({
          x: p.x - 6, y: FLOOR_Y + 4,
          vx: -18 - Math.random() * 25,
          vy: -10 - Math.random() * 12,
          life: 0.7,
          size: 3 + Math.random() * 3,
        });
      }
    }
  }
  s.turfDust = s.turfDust.filter((d) => {
    d.x += d.vx * dt; d.y += d.vy * dt;
    d.vy += 120 * dt;
    d.life -= dt * 1.6;
    return d.life > 0;
  });

  // Camera shake on team burst
  if (s.sub === 'run' && s.shakeT === 0 && lead.x > TUNNEL_MOUTH_X) {
    s.shakeT = 0.5;
    s.shakeAmp = 6;
  }
  if (s.shakeT > 0) s.shakeT = Math.max(0, s.shakeT - dt);

  s.skipPromptAlpha = clamp01((s.t - 1.0) / 0.6);
  return false;
}

// ── Render ─────────────────────────────────────────────────────────────────
export function renderTunnelScene(
  ctx: CanvasRenderingContext2D,
  CW: number, CH: number,
  s: TunnelSceneState,
): void {
  ctx.imageSmoothingEnabled = false;

  // 1. Deep stadium background
  ctx.fillStyle = '#020307';
  ctx.fillRect(0, 0, CW, CH);

  const stadiumAlpha = clamp01((s.t - 3.6) / 1.0);
  if (stadiumAlpha > 0) drawStadiumBowl(ctx, CW, CH, stadiumAlpha, s);

  // Camera shake transformation
  const shakeFrac = s.shakeT > 0 ? s.shakeT / 0.5 : 0;
  const shx = (Math.random() - 0.5) * s.shakeAmp * shakeFrac;
  const shy = (Math.random() - 0.5) * s.shakeAmp * shakeFrac;
  ctx.save();
  ctx.translate(shx, shy);

  const lightAlpha = clamp01((s.t - 0.3) / 0.8);

  // 2. Industrial Brick & Concrete Tunnel Architecture
  drawTunnelStructure(ctx, CW, CH, lightAlpha);

  // 3. High-Intensity Stadium Exit Floodlight Bloom
  drawTunnelExitGlow(ctx, CW, CH, lightAlpha);

  // 4. Ground Surface (Concrete hallway transitioning to turf)
  drawTunnelFloor(ctx, CW, CH, lightAlpha, stadiumAlpha);

  // 5. Overhead Stadium Floodlight Beams
  if (stadiumAlpha > 0) drawStadiumFloodlights(ctx, CW, CH, stadiumAlpha);

  // 6. Players with Ground Shadows (Properly Grounded to FLOOR_Y)
  drawPlayersGrounded(ctx, s);

  // 7. Volumetric Smoke & Fog
  drawSmoke(ctx, s);

  // 8. Pyro Sparks & Turf Dust
  drawSparks(ctx, s);
  drawTurfDust(ctx, s);

  ctx.restore();

  // 9. Polished Broadcast Overlays
  drawBroadcastScorebug(ctx, CW, s);
  drawCinematicVignette(ctx, CW, CH, s);
  drawStarPlayerCard(ctx, CW, CH, s);
  drawTeamBanner(ctx, CW, CH, s);
  drawSkipPrompt(ctx, CW, CH, s);
}

// ── Subsystem Drawing Functions ─────────────────────────────────────────────

function drawStadiumBowl(
  ctx: CanvasRenderingContext2D, CW: number, CH: number, alpha: number, s: TunnelSceneState,
) {
  ctx.save();
  ctx.globalAlpha = alpha * 0.95;
  const grad = ctx.createLinearGradient(0, 0, 0, CH);
  grad.addColorStop(0, '#050914');
  grad.addColorStop(0.5, '#0c1526');
  grad.addColorStop(1, '#010204');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CW, CH);

  ctx.fillStyle = s.homeColors.secondary;
  for (let i = 0; i < 35; i++) {
    const x = (i * 31 + 19) % CW;
    const y = 30 + ((i * 19) % 85);
    ctx.fillRect(x, y, 3, 2);
  }
  ctx.restore();
}

function drawTunnelStructure(ctx: CanvasRenderingContext2D, _CW: number, CH: number, lightAlpha: number) {
  ctx.fillStyle = '#080b12';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(TUNNEL_MOUTH_X - 50, 75);
  ctx.lineTo(TUNNEL_MOUTH_X + 25, 85);
  ctx.lineTo(TUNNEL_MOUTH_X + 25, FLOOR_Y);
  ctx.lineTo(TUNNEL_MOUTH_X - 50, FLOOR_Y + 45);
  ctx.lineTo(0, CH);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#181f2d';
  ctx.lineWidth = 6;
  for (let rx = 35; rx < TUNNEL_MOUTH_X; rx += 48) {
    ctx.beginPath();
    ctx.moveTo(rx, 55 + rx * 0.38);
    ctx.lineTo(rx, FLOOR_Y + 15 + rx * 0.2);
    ctx.stroke();
  }

  ctx.fillStyle = `rgba(255, 210, 110, ${0.75 * (1 - lightAlpha * 0.4)})`;
  for (let lx = 75; lx < TUNNEL_MOUTH_X; lx += 85) {
    ctx.fillRect(lx, 70 + lx * 0.26, 16, 4);
    const glow = ctx.createRadialGradient(lx + 8, 80 + lx * 0.26, 2, lx + 8, 80 + lx * 0.26, 40);
    glow.addColorStop(0, 'rgba(255, 200, 90, 0.4)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 25, 65 + lx * 0.26, 66, 50);
  }
}

function drawTunnelExitGlow(ctx: CanvasRenderingContext2D, _CW: number, _CH: number, lightAlpha: number) {
  const grad = ctx.createRadialGradient(
    TUNNEL_MOUTH_X, 240, 25,
    TUNNEL_MOUTH_X, 240, 300,
  );
  grad.addColorStop(0, `rgba(255, 255, 240, ${0.99 * lightAlpha})`);
  grad.addColorStop(0.35, `rgba(170, 205, 255, ${0.55 * lightAlpha})`);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(40, 10, 500, FLOOR_Y);
}

function drawTunnelFloor(
  ctx: CanvasRenderingContext2D, CW: number, CH: number,
  lightAlpha: number, stadiumAlpha: number,
) {
  ctx.fillStyle = '#11151e';
  ctx.fillRect(0, FLOOR_Y, TUNNEL_MOUTH_X + 25, CH - FLOOR_Y);

  ctx.fillStyle = `rgba(240, 200, 40, ${0.55 + 0.3 * lightAlpha})`;
  ctx.fillRect(20, FLOOR_Y + 2, TUNNEL_MOUTH_X - 15, 4);

  const turfAlpha = Math.max(0.3, stadiumAlpha);
  ctx.fillStyle = `rgba(22, 92, 36, ${turfAlpha})`;
  ctx.fillRect(TUNNEL_MOUTH_X + 25, FLOOR_Y, CW - TUNNEL_MOUTH_X - 25, CH - FLOOR_Y);

  ctx.strokeStyle = `rgba(255, 255, 255, ${0.3 * stadiumAlpha})`;
  ctx.lineWidth = 2;
  for (let x = TUNNEL_MOUTH_X + 65; x < CW; x += 50) {
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y);
    ctx.lineTo(x, CH);
    ctx.stroke();
  }
}

function drawStadiumFloodlights(ctx: CanvasRenderingContext2D, CW: number, CH: number, alpha: number) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const cx of [CW * 0.42, CW * 0.78]) {
    const grad = ctx.createLinearGradient(cx, 0, cx, CH);
    grad.addColorStop(0, `rgba(255, 252, 240, ${0.25 * alpha})`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx - 28, 0);
    ctx.lineTo(cx + 28, 0);
    ctx.lineTo(cx + 130, CH);
    ctx.lineTo(cx - 130, CH);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawSmoke(ctx: CanvasRenderingContext2D, s: TunnelSceneState) {
  for (const sm of s.smoke) {
    const lifeRatio = sm.life / sm.maxLife;
    const currentAlpha = sm.alpha * Math.sin(lifeRatio * Math.PI);
    ctx.fillStyle = `rgba(225, 235, 250, ${currentAlpha})`;
    ctx.beginPath();
    ctx.arc(sm.x, sm.y, sm.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSparks(ctx: CanvasRenderingContext2D, s: TunnelSceneState) {
  for (const sp of s.sparks) {
    ctx.fillStyle = sp.color;
    ctx.fillRect(sp.x, sp.y, 3, 3);
  }
}

function drawTurfDust(ctx: CanvasRenderingContext2D, s: TunnelSceneState) {
  for (const d of s.turfDust) {
    ctx.fillStyle = `rgba(185, 170, 135, ${0.7 * d.life})`;
    ctx.fillRect(d.x, d.y, d.size, d.size);
  }
}

function drawPlayersGrounded(ctx: CanvasRenderingContext2D, s: TunnelSceneState) {
  const order = [...s.players].sort((a, b) => a.x - b.x);
  for (const p of order) {
    if (s.t < p.delay) continue;
    const bob = Math.sin(p.bobPhase) * (p.speed > 60 ? 1.2 : 0.4);
    
    // Pin player feet firmly to FLOOR_Y with proper vertical bounce offset
    const spriteBaseY = FLOOR_Y + ((p.y - FLOOR_Y) * 0.2); 
    const renderY = spriteBaseY - 24 + bob;

    // 1. Draw floor shadow directly beneath cleats
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.beginPath();
    const shadowWidth = p.x < HELMET_THRESHOLD_X ? 9 : 13;
    ctx.ellipse(p.x, spriteBaseY, shadowWidth, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Draw Helmet or Full Body Sprite
    if (p.x < HELMET_THRESHOLD_X) {
      drawHelmetOnly(ctx, p, p.x, renderY + 8, s.homeColors);
    } else {
      drawFullBody(ctx, p, p.x, renderY);
    }

    // 3. Lead player spotlight
    if (p.isLead && p.x > HELMET_THRESHOLD_X && s.sub !== 'done') {
      drawLeadSpotlight(ctx, p.x, renderY);
    }
  }
}

function drawHelmetOnly(
  ctx: CanvasRenderingContext2D,
  _p: TunnelPlayer,
  x: number, y: number,
  colors: { primary: string; secondary: string },
) {
  ctx.fillStyle = colors.primary;
  ctx.fillRect(x - 7, y - 4, 14, 8);
  ctx.fillRect(x - 5, y - 6, 10, 2);
  ctx.fillStyle = colors.secondary;
  ctx.fillRect(x - 1, y - 6, 2, 10);
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(x + 5, y - 1, 3, 1);
  ctx.fillRect(x + 5, y + 1, 3, 1);
  ctx.fillRect(x + 7, y - 2, 1, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.38)';
  ctx.fillRect(x - 4, y - 3, 2, 1);
}

function drawFullBody(ctx: CanvasRenderingContext2D, p: TunnelPlayer, x: number, y: number) {
  const anim = p.speed > 60 ? 'run' : p.speed > 12 ? 'run' : 'idle';
  const frame = anim === 'run' ? Math.floor(p.animFrame) % 4 : 0;
  drawPlayerSprite(ctx, x, y, {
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
  const grad = ctx.createRadialGradient(x, y - 10, 4, x, y - 10, 70);
  grad.addColorStop(0, 'rgba(255, 245, 190, 0.45)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(x - 70, y - 80, 140, 140);
}

// ── Polished Broadcast HUD Overlays ──────────────────────────────────────

function drawBroadcastScorebug(ctx: CanvasRenderingContext2D, CW: number, s: TunnelSceneState) {
  const slideIn = clamp01((s.t - 0.5) / 0.4);
  if (slideIn <= 0) return;

  const bx = CW / 2 - 165;
  const by = 16;

  ctx.save();
  ctx.globalAlpha = slideIn;

  ctx.fillStyle = '#060911';
  ctx.fillRect(bx, by, 330, 36);
  ctx.strokeStyle = '#223048';
  ctx.lineWidth = 2;
  ctx.strokeRect(bx, by, 330, 36);

  ctx.fillStyle = s.homeColors.primary;
  ctx.fillRect(bx, by, 8, 36);

  ctx.fillStyle = '#0f1624';
  ctx.fillRect(bx + 14, by + 6, 50, 24);
  ctx.fillStyle = '#f39c12';
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PIXEL', bx + 39, by + 22);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`${s.homeAbbr} TUNNEL WALKOUT`, bx + 76, by + 23);

  const isLive = Math.floor(s.t * 3) % 2 === 0;
  if (isLive) {
    ctx.fillStyle = '#ff3333';
    ctx.beginPath();
    ctx.arc(bx + 305, by + 18, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawCinematicVignette(ctx: CanvasRenderingContext2D, CW: number, CH: number, s: TunnelSceneState) {
  const fade = s.sub === 'black' ? 1 : s.sub === 'light' ? 0.6
            : s.sub === 'walk' ? 0.35 : s.sub === 'run' ? 0.16 : 0.06;
  const grad = ctx.createRadialGradient(CW / 2, CH / 2, CW * 0.22, CW / 2, CH / 2, CW * 0.75);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, `rgba(0,0,0,${fade})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CW, CH);
}

function drawTeamBanner(ctx: CanvasRenderingContext2D, CW: number, CH: number, s: TunnelSceneState) {
  const slideIn = clamp01((s.t - 0.9) / 0.5);
  const slideOut = clamp01((s.t - 4.8) / 0.6);
  const offset = (1 - slideIn) * 400 + slideOut * 400;
  if (slideIn === 0) return;

  const bx = CW - 285 + offset;
  const by = CH - 110;

  ctx.fillStyle = 'rgba(0,0,0,0.78)';
  ctx.fillRect(bx - 4, by - 4, 274, 60);
  ctx.fillStyle = s.homeColors.primary;
  ctx.fillRect(bx, by, 266, 52);
  ctx.fillStyle = s.homeColors.secondary;
  ctx.fillRect(bx, by, 6, 52);

  ctx.fillStyle = s.homeColors.text || '#fff';
  ctx.font = 'bold 28px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(s.homeAbbr, bx + 16, by + 32);

  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.fillText(s.homeCity.toUpperCase(), bx + 82, by + 18);
  ctx.font = '10px "Courier New", monospace';
  ctx.fillText('ENTERS THE GRIDIRON', bx + 82, by + 36);
}

function drawStarPlayerCard(ctx: CanvasRenderingContext2D, _CW: number, CH: number, s: TunnelSceneState) {
  if (!s.starPlayer) return;
  const slideIn = clamp01((s.t - 1.4) / 0.5);
  const slideOut = clamp01((s.t - 4.6) / 0.5);
  if (slideIn === 0) return;

  const offset = (1 - slideIn) * -360 + slideOut * -360;
  const cx = 24 + offset;
  const cy = CH - 180;
  const cw = 320, ch = 96;

  ctx.fillStyle = 'rgba(0,0,0,0.85)';
  ctx.fillRect(cx - 4, cy - 4, cw + 8, ch + 8);
  ctx.fillStyle = '#0b0f1a';
  ctx.fillRect(cx, cy, cw, ch);

  ctx.fillStyle = s.homeColors.primary;
  ctx.fillRect(cx, cy, 8, ch);
  ctx.fillRect(cx + 8, cy, cw - 8, 22);

  ctx.fillStyle = s.homeColors.text || '#fff';
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`FEATURED ${s.starPlayer.posLabel.toUpperCase()}`, cx + 16, cy + 16);

  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.beginPath(); 
  ctx.arc(cx + cw - 38, cy + 60, 26, 0, Math.PI * 2); 
  ctx.fill();
  ctx.strokeStyle = s.homeColors.primary;
  ctx.lineWidth = 2;
  ctx.beginPath(); 
  ctx.arc(cx + cw - 38, cy + 60, 26, 0, Math.PI * 2); 
  ctx.stroke();

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`#${s.starPlayer.num}`, cx + cw - 38, cy + 67);

  ctx.fillStyle = '#FFE500';
  ctx.font = 'bold 22px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(s.starPlayer.name.toUpperCase(), cx + 16, cy + 52);

  ctx.fillStyle = '#cfd6e6';
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.fillText(`${s.homeCity.toUpperCase()} ${s.homeName.toUpperCase()}`, cx + 16, cy + 78);
}

function drawSkipPrompt(ctx: CanvasRenderingContext2D, CW: number, CH: number, s: TunnelSceneState) {
  if (s.skipPromptAlpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = s.skipPromptAlpha * 0.8;
  ctx.fillStyle = '#ffffff';
  ctx.font = '10px "Courier New", monospace';
  ctx.textAlign = 'right';
  ctx.fillText('[SPACE / ENTER / CLICK] SKIP INTRO', CW - 12, CH - 10);
  ctx.restore();
}

// ── Utils ──────────────────────────────────────────────────────────────────
function clamp01(v: number): number { return v < 0 ? 0 : v > 1 ? 1 : v; }