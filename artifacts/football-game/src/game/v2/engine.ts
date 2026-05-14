/**
 * EngineV2 — top-level orchestrator. Owns systems, runs the game loop,
 * exposes a thin public surface for `Game.tsx`.
 *
 * STATUS: Phase 1 SKELETON. The game loop is wired and systems are
 * instantiated, but no plays / players / AI behaviors are populated yet.
 * That work happens in subsequent Phase 1 turns. The skeleton compiles
 * and is safe to mount behind `sliders.useV2Engine` once Game.tsx is
 * wired (currently the flag has no consumer, so v2 ships dormant).
 */

import { EventBus, type GameEvent } from './events';
import { InputSystem, type InputSnapshot } from './input';
import { type Body, integrate, resolveCollisions, stepBallZ } from './physics';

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
  private readonly bodies: Body[] = [];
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
    this.runAI(dt, snap);
    for (const b of this.bodies) integrate(b, dt);
    if (this.ball.inFlight) {
      this.ball.x += this.ball.vx * dt;
      this.ball.y += this.ball.vy * dt;
      const r = stepBallZ(this.ball.z, this.ball.vz, dt);
      this.ball.z = r.z; this.ball.vz = r.vz;
      if (r.landed) this.ball.inFlight = false;
    }
    resolveCollisions(this.bodies);
    this.render();
  }

  /** AI orchestration goes here. Phase 1 leaves this empty. */
  private runAI(_dt: number, _snap: InputSnapshot): void {
    // TODO Phase 1: instantiate per-entity behavior trees and tick them.
  }

  /** Render goes here. Phase 1 just clears the canvas with a debug background. */
  private render(): void {
    const ctx = this.ctx;
    ctx.fillStyle = '#0a3d1a';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px "Courier New",monospace';
    ctx.textAlign = 'center';
    ctx.fillText('GRIDION BLITZ — v2 ENGINE (skeleton)', this.canvas.width / 2, 40);
    ctx.font = '12px "Courier New",monospace';
    ctx.fillText('see src/game/v2/README.md for the build plan', this.canvas.width / 2, 64);
  }

  /** Public emit for the legacy bridge (so v1 events can flow into v2 listeners). */
  emit(e: GameEvent): void { this.events.emit(e); }

  /** Expose RNG so all subsystems share one seedable source. */
  random(): number { return this.rng(); }
}
