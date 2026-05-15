/**
 * Behavior trees for v2 entities.
 *
 * Phase 1 ships ONE real BT — `pursueCarrier` — to prove the pattern
 * end-to-end (defender reads carrier position, sets desired velocity,
 * physics + collision do the rest). QB target selection, safety pursuit,
 * RB lane choice, and blocking BTs all follow this same shape and will
 * be added as plays come online.
 *
 * RULES (see v2/README.md §Architectural rules):
 *   - BT nodes ONLY mutate `self.body.desiredVx/desiredVy` and small
 *     intent flags. They never touch other entities, never trigger
 *     animations directly, never resolve outcomes. Physics integrates
 *     intent; events broadcast outcomes.
 */

import { Action, Sequence, Selector, Condition, type BTNode } from './behavior-tree';
import type { AICtx, Entity } from './entities';

// ── Helpers ──────────────────────────────────────────────────────────────

function steerToward(self: Entity, tx: number, ty: number, speed: number): void {
  const dx = tx - self.body.x;
  const dy = ty - self.body.y;
  const d = Math.hypot(dx, dy);
  if (d < 0.5) {
    self.body.desiredVx = 0;
    self.body.desiredVy = 0;
    return;
  }
  self.body.desiredVx = (dx / d) * speed;
  self.body.desiredVy = (dy / d) * speed;
}

function idle(self: Entity): void {
  self.body.desiredVx = 0;
  self.body.desiredVy = 0;
}

// ── Pursue Carrier ───────────────────────────────────────────────────────
// Sequence:
//   1. Carrier exists?
//   2. Pursue at full role speed with a slight lead-pursuit angle so the
//      defender doesn't chase a stale spot when the carrier is moving fast.

/** Build a pursue-carrier BT for a defender. */
export function pursueCarrier(): BTNode<AICtx> {
  return new Selector<AICtx>([
    new Sequence<AICtx>([
      new Condition<AICtx>((c) => c.carrier !== null),
      new Action<AICtx>((c) => {
        const carrier = c.carrier;
        if (!carrier) return 'failure';
        // Lead pursuit: aim slightly ahead of where the carrier is going.
        // Lead time scales with distance so far defenders cut better angles.
        const dx = carrier.body.x - c.self.body.x;
        const dy = carrier.body.y - c.self.body.y;
        const dist = Math.hypot(dx, dy);
        const lead = Math.min(0.5, dist / 600); // capped at 0.5s lookahead
        const tx = carrier.body.x + carrier.body.vx * lead;
        const ty = carrier.body.y + carrier.body.vy * lead;
        steerToward(c.self, tx, ty, c.self.maxSpeed);
        return 'running';
      }),
    ]),
    // Fallback: stand still when no carrier exists.
    new Action<AICtx>((c) => { idle(c.self); return 'success'; }),
  ]);
}
