/**
 * EngineV2 — top-level orchestrator. Owns systems, runs the game loop,
 * exposes a thin public surface for `Game.tsx`.
 *
 * STATUS: Phase 1 — playable demo with real pixel-art sprites, tackle
 * detection, and basic pass. Spawns a user-controlled HB and pursuing
 * defenders. Real plays / formations / playbook will replace `seedDemoWorld()`.
 */
import { EventBus, type GameEvent } from './events';
import { InputSystem, type InputSnapshot } from './input';
import { type Body, integrate, resolveCollisions, stepBallZ, overlap } from './physics';
import { seedDemoWorld, FIELD } from './world';
import type { AICtx, Entity } from './entities';
import {
  drawPlayerSprite,
  paletteForTeam,
  bodyKindForRole,
  type SpriteAnim,
  type SpriteFacing,
} from '../sprites/playerSprite';
import type { PlayerRole } from '../types';

export interface EngineV2Config {
  canvas: HTMLCanvasElement;
  /** Optional injected RNG for replays / netplay determinism. */
  rng?: () => number;
}

const ROLE_TO_PLAYER_ROLE: Record<string, PlayerRole> = {
  qb: 'QB', rb: 'RB', wr: 'WR', te: 'TE', ol: 'C',
  dl: 'DL', lb: 'LB', db: 'CB', k: 'QB', p: 'QB', ref: 'S',
};

/** Clean play result — shaped after fbsim-core RunResult. */
export interface PlayResult {
  yards_gained: number;
  touchdown: boolean;
  fumble: boolean;
  out_of_bounds: boolean;
  safety: boolean;
  play_duration: number;
  return_yards: number;
  two_point_conversion: boolean;
}

export class EngineV2 {
  readonly events = new EventBus();
  readonly input = new InputSystem();
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly rng: () => number;
  private entities: Entity[] = [];
  private readonly ball = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, inFlight: false };
  private rafId: number | null = null;
  private lastTs = 0;
  private detachInput: (() => void) | null = null;
  private running = false;
  private score = { off: 0, def: 0 };
  private down = 1;
  private toGo = 10;
  private yardLine = 25;
  // Skill-based adaptive difficulty
  private skillScore = 0.5; // 0.0 = struggling, 1.0 = dominating
  private recentTDs = 0;
  private recentTackles = 0;
  private playsThisSession = 0;
  private difficultyScale = 1.0;
  private playStartX = 0;
  private playStartTime = 0;
  private lastResult: PlayResult | null = null;
  private playMessage = '';
  private playEnded = false;

  constructor(cfg: EngineV2Config) {
    this.canvas = cfg.canvas;
    const ctx = cfg.canvas.getContext('2d');
    if (!ctx) throw new Error('EngineV2: failed to acquire 2D context');
    this.ctx = ctx;
    this.rng = cfg.rng ?? Math.random;
    this.entities = seedDemoWorld();
    // Start ball with the carrier
    const carrier = this.entities.find(e => e.carrier);
    if (carrier) {
      this.ball.x = carrier.body.x;
      this.ball.y = carrier.body.y;
      this.playStartX = carrier.body.x;
    }
    this.playStartTime = performance.now();
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.detachInput = this.input.attach(window, this.canvas);
    this.lastTs = performance.now();
    const loop = (ts: number) => {
      if (!this.running) return;
      const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
      this.lastTs = ts;
      this.tick(dt);
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop(): void {
    this.running = false;
    if (this.rafId != null) cancelAnimationFrame(this.rafId);
    this.rafId = null;
    this.detachInput?.();
    this.detachInput = null;
  }

  /** Main tick — fixed system order: input → ai → physics → collision → render. */
  private tick(dt: number): void {
    if (this.playEnded) {
      this.render(this.input.poll());
      return;
    }
    const snap = this.input.poll();
    this.driveUser(snap);
    this.handleActions(snap);
    this.runAI(dt);
    const bodies: Body[] = [];
    for (const e of this.entities) bodies.push(e.body);
    for (const b of bodies) integrate(b, dt);
    if (this.ball.inFlight) {
      this.ball.x += this.ball.vx * dt;
      this.ball.y += this.ball.vy * dt;
      const r = stepBallZ(this.ball.z, this.ball.vz, dt);
      this.ball.z = r.z; this.ball.vz = r.vz;
      if (r.landed) {
        this.ball.inFlight = false;
        // Simple catch: nearest receiver within range becomes carrier
        this.tryCatch();
      }
    } else {
      // Ball follows carrier
      const carrier = this.entities.find(e => e.carrier);
      if (carrier) {
        this.ball.x = carrier.body.x + (carrier.body.vx >= 0 ? 8 : -8);
        this.ball.y = carrier.body.y;
      }
    }
    resolveCollisions(bodies);
    this.clampToField(bodies);
    this.checkTackles();
    this.render(snap);
  }

  private handleActions(snap: InputSnapshot): void {
    if (snap.pressed.has('pass')) {
      const carrier = this.entities.find(e => e.carrier && e.userControlled);
      if (carrier && !this.ball.inFlight) {
        // Simple forward pass toward aim or default forward
        const aimX = snap.aimMode === 'mouse' ? snap.aimX : carrier.body.x + 200;
        const aimY = snap.aimMode === 'mouse' ? snap.aimY : carrier.body.y;
        const dx = aimX - carrier.body.x;
        const dy = aimY - carrier.body.y;
        const dist = Math.hypot(dx, dy) || 1;
        const speed = 480;
        // Arc scales with distance so deep throws hang longer
        const hang = Math.min(260, 120 + dist * 0.35);
        this.ball.vx = (dx / dist) * speed;
        this.ball.vy = (dy / dist) * speed;
        this.ball.vz = hang;
        this.ball.z = 8;
        this.ball.inFlight = true;
        carrier.carrier = false;
        this.playMessage = 'PASS!';
        setTimeout(() => { this.playMessage = ''; }, 800);
      }
    }
    // Juke — quick lateral burst
    if (snap.pressed.has('dive')) {
      const user = this.entities.find(e => e.userControlled && e.carrier);
      if (user && !user.body.frozen) {
        const side = snap.moveY !== 0 ? Math.sign(snap.moveY) : (Math.random() > 0.5 ? 1 : -1);
        user.body.vx += side * 90;
        user.body.vy += side * 140;
        this.playMessage = 'JUKE';
        setTimeout(() => { if (this.playMessage === 'JUKE') this.playMessage = ''; }, 400);
      }
    }
  }

  private tryCatch(): void {
    let best: Entity | null = null;
    let bestDist = 60;
    for (const e of this.entities) {
      if (e.side !== 'offense' || e.carrier) continue;
      const d = Math.hypot(e.body.x - this.ball.x, e.body.y - this.ball.y);
      if (d < bestDist) { bestDist = d; best = e; }
    }
    if (best) {
      best.carrier = true;
      this.ball.inFlight = false;
      this.playMessage = 'CAUGHT!';
      setTimeout(() => { this.playMessage = ''; }, 800);
    }
  }

  private finishPlay(msg: string, td: boolean): void {
    const carrier = this.entities.find(e => e.carrier);
    const endX = carrier ? carrier.body.x : this.ball.x;
    const yards = Math.round((endX - this.playStartX) / 8);
    this.lastResult = {
      yards_gained: yards,
      touchdown: td,
      fumble: false,
      out_of_bounds: false,
      safety: false,
      play_duration: (performance.now() - this.playStartTime) / 1000,
      return_yards: 0,
      two_point_conversion: false,
    };
    this.playMessage = td ? 'TOUCHDOWN!' : `${msg}  ${yards >= 0 ? '+' : ''}${yards} yds`;
    this.playEnded = true;
    if (td) this.score.off += 6;
  }

  private checkTackles(): void {
    const carrier = this.entities.find(e => e.carrier);
    if (!carrier) return;
    // TD check: reach the right end zone
    if (carrier.body.x > FIELD.right - 70) {
      this.recentTDs++;
      this.finishPlay('TOUCHDOWN', true);
      this.events.emit({ type: 'touchdown', scorerId: carrier.id, team: 'home', method: 'rush' });
      setTimeout(() => this.resetPlay(), 1800);
      return;
    }
    for (const e of this.entities) {
      if (e.side !== 'defense') continue;
      if (overlap(e.body, carrier.body) && Math.hypot(e.body.x - carrier.body.x, e.body.y - carrier.body.y) < 22) {
        carrier.body.frozen = true;
        carrier.carrier = false;
        this.recentTackles++;
        this.finishPlay('TACKLED', false);
        this.events.emit({ type: 'tackle', tacklerId: e.id, carrierId: carrier.id, tackleKind: 'wrap' });
        setTimeout(() => this.resetPlay(), 1400);
        break;
      }
    }
  }

  private resetPlay(): void {
    this.playsThisSession++;
    // Update skill score based on recent outcomes
    const tdRate = this.playsThisSession > 0 ? this.recentTDs / this.playsThisSession : 0;
    const tackleRate = this.playsThisSession > 0 ? this.recentTackles / this.playsThisSession : 0;
    // Higher TD rate and lower tackle rate → higher skill
    this.skillScore = Math.max(0, Math.min(1, 0.4 + (tdRate * 0.8) - (tackleRate * 0.4)));
    // Scale difficulty: 0.75x (easier) when skill low, up to 1.25x when dominating
    this.difficultyScale = 0.75 + this.skillScore * 0.5;

    this.playEnded = false;
    this.playMessage = '';
    this.ball.inFlight = false;
    this.ball.z = 0;
    this.entities = seedDemoWorld();
    // Apply skill-based scaling to defenders
    for (const e of this.entities) {
      if (e.side === 'defense') {
        e.maxSpeed *= this.difficultyScale;
      }
    }
    const carrier = this.entities.find(e => e.carrier);
    if (carrier) {
      this.ball.x = carrier.body.x;
      this.ball.y = carrier.body.y;
    }
  }

  /**
   * Translate this frame's input snapshot into desired velocity for the
   * user-controlled entity. WASD/arrows for movement; Shift for sprint.
   */
  private driveUser(snap: InputSnapshot): void {
    const user = this.entities.find((e) => e.userControlled);
    if (!user || user.body.frozen) return;
    let mx = snap.moveX;
    let my = snap.moveY;
    const mag = Math.hypot(mx, my);
    if (mag > 1) { mx /= mag; my /= mag; }
    const sprinting = snap.held.has('sprint');
    const speed = user.maxSpeed * (sprinting ? 1.18 : 1.0);
    user.body.desiredVx = mx * speed;
    user.body.desiredVy = my * speed;
  }

  /** Tick every entity's behavior tree. AI sets `desiredVx/desiredVy` only. */
  private runAI(dt: number): void {
    const carrier = this.entities.find((e) => e.carrier) ?? null;
    const ctx: AICtx = {
      self: this.entities[0],
      all: this.entities,
      carrier,
      field: FIELD,
    };
    for (const e of this.entities) {
      if (!e.ai || e.body.frozen) continue;
      ctx.self = e;
      e.ai.tick(ctx, dt);
    }
  }

  /** Keep bodies inside the playable field rect. */
  private clampToField(bodies: Body[]): void {
    for (const b of bodies) {
      if (b.x < FIELD.left + b.hw)   { b.x = FIELD.left + b.hw;   if (b.vx < 0) b.vx = 0; }
      if (b.x > FIELD.right - b.hw)  { b.x = FIELD.right - b.hw;  if (b.vx > 0) b.vx = 0; }
      if (b.y < FIELD.top + b.hh)    { b.y = FIELD.top + b.hh;    if (b.vy < 0) b.vy = 0; }
      if (b.y > FIELD.bottom - b.hh) { b.y = FIELD.bottom - b.hh; if (b.vy > 0) b.vy = 0; }
    }
  }

  /** Render field + pixel-art player sprites + ball + HUD. */
  private render(snap: InputSnapshot): void {
    const ctx = this.ctx;
    const W = this.canvas.width, H = this.canvas.height;

    // Field
    ctx.fillStyle = '#082c12';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#0f4a22';
    ctx.fillRect(FIELD.left, FIELD.top, FIELD.right - FIELD.left, FIELD.bottom - FIELD.top);
    // End zones
    ctx.fillStyle = '#7a1a1a';
    ctx.fillRect(FIELD.left, FIELD.top, 60, FIELD.bottom - FIELD.top);
    ctx.fillStyle = '#1a3a7a';
    ctx.fillRect(FIELD.right - 60, FIELD.top, 60, FIELD.bottom - FIELD.top);
    // Yard lines + hash marks
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 1;
    const innerL = FIELD.left + 60, innerR = FIELD.right - 60;
    for (let i = 0; i <= 10; i++) {
      const x = innerL + ((innerR - innerL) * i) / 10;
      ctx.beginPath();
      ctx.moveTo(x, FIELD.top);
      ctx.lineTo(x, FIELD.bottom);
      ctx.stroke();
      // Hash marks
      ctx.beginPath();
      ctx.moveTo(x, FIELD.top + 40);
      ctx.lineTo(x, FIELD.top + 48);
      ctx.moveTo(x, FIELD.bottom - 48);
      ctx.lineTo(x, FIELD.bottom - 40);
      ctx.stroke();
    }
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(FIELD.left, FIELD.top, FIELD.right - FIELD.left, FIELD.bottom - FIELD.top);

    // Entities with real 16-bit sprites
    const frameTick = Math.floor(performance.now() / 120) & 3;
    for (const e of this.entities) {
      const b = e.body;
      const speed = Math.hypot(b.vx, b.vy);
      const anim: SpriteAnim = e.body.frozen ? 'tackle' : (speed > 30 ? 'run' : 'idle');
      const facing: SpriteFacing = b.vx >= 0 ? 'right' : 'left';
      const pr = ROLE_TO_PLAYER_ROLE[e.role] ?? 'RB';
      const bodyKind = bodyKindForRole(pr);
      const palette = paletteForTeam(
        { primary: e.color, secondary: '#ffffff', textColor: '#ffffff' },
        '#d6a37b',
      );
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y + 12, 10, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      drawPlayerSprite(ctx, b.x, b.y, {
        palette,
        body: bodyKind,
        anim,
        frame: frameTick,
        facing,
        number: e.number,
        scale: 2.0, // larger, clearer pixel-art sprites
      });
      // Highlight user with thicker outline
      if (e.userControlled && !e.body.frozen) {
        ctx.strokeStyle = '#fff200';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(b.x - 16, b.y - 18, 32, 36);
      }
    }

    // Ball
    if (!this.entities.some(e => e.carrier) || this.ball.inFlight) {
      ctx.save();
      ctx.translate(this.ball.x, this.ball.y - this.ball.z * 0.35);
      ctx.fillStyle = '#8B4513';
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-2, 0); ctx.lineTo(2, 0);
      ctx.stroke();
      ctx.restore();
    }

    // HUD
    ctx.fillStyle = 'rgba(0,0,0,0.72)';
    ctx.fillRect(0, 0, W, 42);
    ctx.fillStyle = '#fff200';
    ctx.font = 'bold 14px "Courier New",monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`OFF ${this.score.off}  -  DEF ${this.score.def}   |   Skill: ${Math.round(this.skillScore * 100)}%   AI: ${this.difficultyScale.toFixed(2)}x   |   WASD  Shift Sprint  Enter Pass  Q Juke`, 14, 21);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fff';
    ctx.font = '12px "Courier New",monospace';
    ctx.fillText(this.playMessage || 'Reach the blue end zone!', W - 14, 21);

    if (this.playEnded) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(W/2 - 120, H/2 - 30, 240, 60);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 22px "Courier New",monospace';
      ctx.textAlign = 'center';
      ctx.fillText(this.playMessage || 'PLAY OVER', W/2, H/2 + 4);
    }
  }

  /** Public emit for the legacy bridge (so v1 events can flow into v2 listeners). */
  emit(e: GameEvent): void { this.events.emit(e); }

  /** Expose RNG so all subsystems share one seedable source. */
  random(): number { return this.rng(); }
}