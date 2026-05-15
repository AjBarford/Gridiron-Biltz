/**
 * EngineV2 — top-level orchestrator. Owns systems, runs the game loop,
 * exposes a thin public surface for `Game.tsx`.
 *
 * STATUS: Phase 1 — playable demo. Spawns a user-controlled HB and a
 * few pursuing LBs to prove the input → AI → physics → collision →
 * render loop end-to-end. Real plays / formations / playbook will
 * replace `seedDemoWorld()` in subsequent turns.
 */

import { EventBus, type GameEvent } from './events';
import { InputSystem, type InputSnapshot } from './input';
import { type Body, integrate, resolveCollisions, stepBallZ } from './physics';
import { seedDemoWorld, FIELD } from './world';
import type { AICtx, Entity } from './entities';

export interface EngineV2Config {
  canvas: HTMLCanvasElement;
  /** Optional injected RNG for replays / netplay determinism. */
  rng?: () => number;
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

  constructor(cfg: EngineV2Config) {
    this.canvas = cfg.canvas;
    const ctx = cfg.canvas.getContext('2d');
    if (!ctx) throw new Error('EngineV2: failed to acquire 2D context');
    this.ctx = ctx;
    this.rng = cfg.rng ?? Math.random;
    this.entities = seedDemoWorld();
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.detachInput = this.input.attach(window, this.canvas);
    this.lastTs = performance.now();
    const loop = (ts: number) => {
      if (!this.running) return;
      const dt = Math.min(0.05, (ts - this.lastTs) / 1000); // cap at 50ms (prevents spiral-of-death on tab refocus)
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
    const snap = this.input.poll();
    this.driveUser(snap);
    this.runAI(dt);
    const bodies: Body[] = [];
    for (const e of this.entities) bodies.push(e.body);
    for (const b of bodies) integrate(b, dt);
    if (this.ball.inFlight) {
      this.ball.x += this.ball.vx * dt;
      this.ball.y += this.ball.vy * dt;
      const r = stepBallZ(this.ball.z, this.ball.vz, dt);
      this.ball.z = r.z; this.ball.vz = r.vz;
      if (r.landed) this.ball.inFlight = false;
    }
    resolveCollisions(bodies);
    this.clampToField(bodies);
    this.render(snap);
  }

  /**
   * Translate this frame's input snapshot into desired velocity for the
   * user-controlled entity. WASD/arrows for movement; Shift for sprint.
   * If no user entity exists, this is a no-op.
   */
  private driveUser(snap: InputSnapshot): void {
    const user = this.entities.find((e) => e.userControlled);
    if (!user) return;
    let mx = snap.moveX;
    let my = snap.moveY;
    const mag = Math.hypot(mx, my);
    if (mag > 1) { mx /= mag; my /= mag; } // normalize diagonals
    const sprinting = snap.held.has('sprint');
    const speed = user.maxSpeed * (sprinting ? 1.25 : 1.0);
    user.body.desiredVx = mx * speed;
    user.body.desiredVy = my * speed;
  }

  /** Tick every entity's behavior tree. AI sets `desiredVx/desiredVy` only. */
  private runAI(dt: number): void {
    const carrier = this.entities.find((e) => e.carrier) ?? null;
    const ctx: AICtx = {
      self: this.entities[0], // overwritten per-entity below
      all: this.entities,
      carrier,
      field: FIELD,
    };
    for (const e of this.entities) {
      if (!e.ai) continue;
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

  /** Phase 1 render — field background + colored entity blocks + HUD strip. */
  private render(snap: InputSnapshot): void {
    const ctx = this.ctx;
    const W = this.canvas.width, H = this.canvas.height;

    // ── Field ───────────────────────────────────────────────────────────
    ctx.fillStyle = '#082c12';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#0f4a22';
    ctx.fillRect(FIELD.left, FIELD.top, FIELD.right - FIELD.left, FIELD.bottom - FIELD.top);
    // End zones
    ctx.fillStyle = '#7a1a1a';
    ctx.fillRect(FIELD.left, FIELD.top, 60, FIELD.bottom - FIELD.top);
    ctx.fillStyle = '#1a3a7a';
    ctx.fillRect(FIELD.right - 60, FIELD.top, 60, FIELD.bottom - FIELD.top);
    // Yard lines every ~73px (10 between-end-zone divisions)
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    const innerL = FIELD.left + 60, innerR = FIELD.right - 60;
    for (let i = 0; i <= 10; i++) {
      const x = innerL + ((innerR - innerL) * i) / 10;
      ctx.beginPath();
      ctx.moveTo(x, FIELD.top);
      ctx.lineTo(x, FIELD.bottom);
      ctx.stroke();
    }
    // Field border
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(FIELD.left, FIELD.top, FIELD.right - FIELD.left, FIELD.bottom - FIELD.top);

    // ── Entities ────────────────────────────────────────────────────────
    for (const e of this.entities) {
      const b = e.body;
      // Drop shadow
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y + b.hh - 1, b.hw + 2, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      // Body
      ctx.fillStyle = e.color;
      ctx.fillRect(b.x - b.hw, b.y - b.hh, b.hw * 2, b.hh * 2);
      // Outline (thicker for user)
      ctx.strokeStyle = e.userControlled ? '#fff200' : '#000';
      ctx.lineWidth = e.userControlled ? 2 : 1;
      ctx.strokeRect(b.x - b.hw, b.y - b.hh, b.hw * 2, b.hh * 2);
      // Number
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 9px "Courier New",monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(e.number), b.x, b.y);
      // Carrier dot (small ball indicator)
      if (e.carrier) {
        ctx.fillStyle = '#5a3010';
        ctx.beginPath();
        ctx.ellipse(b.x + b.hw + 4, b.y, 3, 2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // ── HUD ─────────────────────────────────────────────────────────────
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, W, 32);
    ctx.fillStyle = '#fff200';
    ctx.font = 'bold 14px "Courier New",monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('GRIDIRON BLITZ — v2 ENGINE (demo: WASD move, Shift sprint)', 12, 16);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fff';
    ctx.font = '11px "Courier New",monospace';
    const srcLabel = snap.lastSource.toUpperCase();
    ctx.fillText(`input: ${srcLabel}   move:(${snap.moveX.toFixed(2)},${snap.moveY.toFixed(2)})`, W - 12, 16);
  }

  /** Public emit for the legacy bridge (so v1 events can flow into v2 listeners). */
  emit(e: GameEvent): void { this.events.emit(e); }

  /** Expose RNG so all subsystems share one seedable source. */
  random(): number { return this.rng(); }
}
