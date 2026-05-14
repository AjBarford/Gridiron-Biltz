/**
 * AABB physics primitives. Bodies have mass, position, velocity, half-extents.
 *
 * Step order each frame:
 *   1. AI sets `desiredVx, desiredVy` on each body
 *   2. integrate(dt) → applies acceleration toward desired with friction
 *   3. resolveCollisions() → pairwise AABB overlap, push apart by mass
 *
 * No gravity in v2 horizontal-plane physics (top-down field). The ball Z
 * is handled separately as a 1D parabolic projectile.
 */

import { Layer, COLLISION_MATRIX } from './collision-layers';

export interface Body {
  id: number;
  layer: keyof typeof Layer;
  x: number; y: number;
  vx: number; vy: number;
  desiredVx: number; desiredVy: number;
  mass: number;          // higher mass wins collisions (DL boost adds +40%)
  hw: number; hh: number; // half-width / half-height (AABB)
  accel: number;          // px/s² toward desired velocity
  friction: number;       // 0..1 per-second velocity decay when no input
  /** Set true to skip integration this frame (tackled / kneeling). */
  frozen: boolean;
}

export function makeBody(init: Partial<Body> & Pick<Body, 'id' | 'layer'>): Body {
  return {
    x: 0, y: 0, vx: 0, vy: 0,
    desiredVx: 0, desiredVy: 0,
    mass: 1, hw: 8, hh: 10,
    accel: 1200, friction: 6,
    frozen: false,
    ...init,
  };
}

/**
 * Integrate one body for `dt` seconds.
 * Uses true acceleration-limited steering: velocity changes by AT MOST
 * `accel * dt` per frame in any direction. This preserves momentum so
 * cuts, jukes, and breakaways feel weighty instead of snapping instantly
 * to AI intent. (An earlier draft used `min(1, accel*dt)` which clamped
 * to 1 at typical dt and effectively snapped — fixed per code review.)
 */
export function integrate(b: Body, dt: number): void {
  if (b.frozen) { b.vx = 0; b.vy = 0; return; }
  const maxDelta = b.accel * dt;
  const dvx = b.desiredVx - b.vx;
  const dvy = b.desiredVy - b.vy;
  const dvMag = Math.hypot(dvx, dvy);
  if (dvMag > 0) {
    const step = Math.min(maxDelta, dvMag);
    b.vx += (dvx / dvMag) * step;
    b.vy += (dvy / dvMag) * step;
  }
  // Passive friction (so a body without input slows down)
  if (b.desiredVx === 0 && b.desiredVy === 0) {
    const damp = Math.max(0, 1 - b.friction * dt);
    b.vx *= damp; b.vy *= damp;
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
}

/** AABB overlap test. */
export function overlap(a: Body, b: Body): boolean {
  return Math.abs(a.x - b.x) < (a.hw + b.hw)
      && Math.abs(a.y - b.y) < (a.hh + b.hh);
}

/**
 * Pairwise resolution for all bodies. O(n²) — fine for ≤22 players.
 * Pushes overlapping bodies apart along the shorter overlap axis,
 * weighted by mass ratio. Does NOT zero velocity (lets sliding work).
 */
export function resolveCollisions(bodies: Body[]): void {
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i], b = bodies[j];
      if (a.frozen && b.frozen) continue;
      // Layer filter — does this pair hard-collide?
      if ((COLLISION_MATRIX[a.layer] & Layer[b.layer]) === 0) continue;
      if (!overlap(a, b)) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const overlapX = (a.hw + b.hw) - Math.abs(dx);
      const overlapY = (a.hh + b.hh) - Math.abs(dy);
      const totalMass = a.mass + b.mass;
      const aShare = b.mass / totalMass;  // lighter body moves more
      const bShare = a.mass / totalMass;
      if (overlapX < overlapY) {
        const sign = dx >= 0 ? 1 : -1;
        if (!a.frozen) a.x -= sign * overlapX * aShare;
        if (!b.frozen) b.x += sign * overlapX * bShare;
      } else {
        const sign = dy >= 0 ? 1 : -1;
        if (!a.frozen) a.y -= sign * overlapY * aShare;
        if (!b.frozen) b.y += sign * overlapY * bShare;
      }
    }
  }
}

/** 1D parabolic projectile for the ball Z. */
export function stepBallZ(z: number, vz: number, dt: number, gravity = 380): { z: number; vz: number; landed: boolean } {
  const newVz = vz - gravity * dt;
  let newZ = z + newVz * dt;
  let landed = false;
  if (newZ <= 0) { newZ = 0; landed = true; }
  return { z: newZ, vz: landed ? 0 : newVz, landed };
}
