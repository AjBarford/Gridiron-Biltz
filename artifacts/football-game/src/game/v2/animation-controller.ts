/**
 * Per-entity animation controller.
 *
 * Resolves a logical action intent + physics velocity into a concrete
 * `SpriteAnim` value (the same union the procedural sprite renderer in
 * `src/game/sprites/playerSprite.ts` already understands — 18 states).
 *
 * Rules:
 *  - The animation NEVER drives gameplay — it's a derived view of physics
 *    + intent. AI sets intent; physics integrates; animation reads both.
 *  - One-shot anims (throw, catch, tackle, dive, kneel, pitch, handoff,
 *    celebrate*) are triggered explicitly by `trigger(name, durMs)` and
 *    auto-decay back to a movement loop after the duration elapses.
 *  - Movement loop is picked from velocity magnitude:
 *       |v| < 8       → 'idle'
 *       |v| < 160     → 'run'
 *       |v| ≥ 160     → 'sprint'
 *    Threshold raised from 110 → 160 alongside the 2026-05 BASE_SPD
 *    retune: linemen now base out at 131-134 px/s, which used to live
 *    above the old 110 cutoff and would lock OL into 'sprint' anim
 *    even when they were just walking off the snap.
 *  - Backpedal triggers when defender's facing dot velocity is negative.
 */

import type { SpriteAnim } from '../sprites/playerSprite';

export type AnimIntent =
  | 'auto'        // pick from velocity (idle/run/sprint/backpedal)
  | 'shotgun_set' // QB pre-snap stance
  | 'blocking';   // OL anchored stance

export class AnimationController {
  private current: SpriteAnim = 'idle';
  private oneShot: { name: SpriteAnim; remainMs: number } | null = null;
  private intent: AnimIntent = 'auto';

  get state(): SpriteAnim { return this.current; }

  setIntent(i: AnimIntent): void { this.intent = i; }

  /** Fire a one-shot anim that will auto-clear after `durMs`. */
  trigger(name: SpriteAnim, durMs: number): void {
    this.oneShot = { name, remainMs: durMs };
    this.current = name;
  }

  /** Force a state and clear any pending one-shot (used for tackled/injured). */
  force(name: SpriteAnim): void {
    this.oneShot = null;
    this.current = name;
  }

  /**
   * Update once per frame. `vx, vy` are the entity's velocity (px/s).
   * `facing` is +1 for right-facing, -1 for left-facing — used to detect
   * backpedal (defender facing the carrier but moving away).
   */
  update(dt: number, vx: number, vy: number, facing: 1 | -1 = 1): void {
    if (this.oneShot) {
      this.oneShot.remainMs -= dt * 1000;
      if (this.oneShot.remainMs > 0) return;
      this.oneShot = null;
    }
    if (this.intent === 'shotgun_set') { this.current = 'shotgun_set'; return; }
    if (this.intent === 'blocking')    { this.current = 'idle'; return; } // OL stance reuses idle frame for now

    const speed = Math.hypot(vx, vy);
    // Backpedal detection — facing right but moving left (or vice versa)
    if (speed > 30 && Math.sign(vx) === -facing) { this.current = 'backpedal'; return; }
    if (speed < 8)        this.current = 'idle';
    else if (speed < 160) this.current = 'run';
    else                  this.current = 'sprint';
  }
}
