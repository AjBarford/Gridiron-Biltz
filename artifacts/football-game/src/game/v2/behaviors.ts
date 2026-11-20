/**
 * Behavior trees for v2 entities.
 *
 * Smarter AI: lead pursuit with prediction, simple zone coverage,
 * basic route running for WRs, and blocking intent.
 */

import { Action, Sequence, Selector, Condition, type BTNode } from './behavior-tree';
import type { AICtx, Entity } from './entities';

// ── Helpers ──────────────────────────────────────────────────────────────

function steerToward(self: Entity, tx: number, ty: number, speed: number): void {
  const dx = tx - self.body.x;
  const dy = ty - self.body.y;
  const d = Math.hypot(dx, dy);
  if (d < 1) {
    self.body.desiredVx = 0;
    self.body.desiredVy = 0;
    return;
  }
  // Soft max to avoid overshooting on close range
  const spd = Math.min(speed, d * 8);
  self.body.desiredVx = (dx / d) * spd;
  self.body.desiredVy = (dy / d) * spd;
}

function idle(self: Entity): void {
  self.body.desiredVx = 0;
  self.body.desiredVy = 0;
}

/** Smarter pursue with better lead prediction based on relative speed. */
export function pursueCarrier(): BTNode<AICtx> {
  return new Selector<AICtx>([
    new Sequence<AICtx>([
      new Condition<AICtx>((c) => c.carrier !== null),
      new Action<AICtx>((c) => {
        const carrier = c.carrier;
        if (!carrier) return 'failure';
        const dx = carrier.body.x - c.self.body.x;
        const dy = carrier.body.y - c.self.body.y;
        const dist = Math.hypot(dx, dy);
        // Better lead: scale with both distance and relative velocity
        const leadTime = Math.min(0.65, dist / 480);
        const tx = carrier.body.x + carrier.body.vx * leadTime;
        const ty = carrier.body.y + carrier.body.vy * leadTime;
        // Edge contain: if carrier is outside, cut off the sideline
        const outside = Math.abs(carrier.body.y - 270) > 80;
        const containY = outside
          ? carrier.body.y + Math.sign(carrier.body.y - 270) * 24
          : ty;
        const containX = outside ? Math.max(tx, carrier.body.x + 20) : tx;
        const speed = dist < 28 ? c.self.maxSpeed * 0.8 : c.self.maxSpeed;
        steerToward(c.self, containX, containY, speed);
        return 'running';
      }),
    ]),
    new Action<AICtx>((c) => { idle(c.self); return 'success'; }),
  ]);
}

/** Simple deep route for a WR — run upfield then cut. */
export function runDeepRoute(startX: number, startY: number): BTNode<AICtx> {
  return new Action<AICtx>((c) => {
    const t = (performance.now() % 4000) / 1000; // simple time-based route
    let tx = startX + 180;
    let ty = startY;
    if (t > 1.2) {
      // Post/corner cut
      ty = startY + (startY < 270 ? -40 : 40);
    }
    steerToward(c.self, tx, ty, c.self.maxSpeed * 0.95);
    return 'running';
  });
}

/** Zone coverage — stay in a region and react to ball or nearest receiver. */
export function zoneCoverage(zoneX: number, zoneY: number): BTNode<AICtx> {
  return new Action<AICtx>((c) => {
    // Prefer ball if in flight, else stay in zone and shade toward carrier
    const ball = (c as any).ball;
    let tx = zoneX;
    let ty = zoneY;
    if (ball && ball.inFlight) {
      tx = ball.x * 0.7 + zoneX * 0.3;
      ty = ball.y * 0.7 + zoneY * 0.3;
    } else if (c.carrier) {
      tx = zoneX * 0.6 + c.carrier.body.x * 0.4;
      ty = zoneY * 0.6 + c.carrier.body.y * 0.4;
    }
    steerToward(c.self, tx, ty, c.self.maxSpeed * 0.85);
    return 'running';
  });
}
