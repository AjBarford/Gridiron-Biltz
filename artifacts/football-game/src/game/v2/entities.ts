/**
 * Entity — the v2 unit of game logic. Wraps a physics Body with the
 * minimum metadata systems need to know: which side, which role, what
 * to render, and which behavior tree (if any) drives it.
 *
 * Phase 1 keeps this intentionally lean. As real plays come online, role-
 * specific fields (route, blockAssignment, coverage, ratings) will be
 * added under typed sub-objects, NOT bolted on as ad-hoc booleans.
 */

import type { Body } from './physics';
import type { BTNode } from './behavior-tree';

export type Side = 'offense' | 'defense';

export type EntityRole =
  | 'qb' | 'rb' | 'wr' | 'te' | 'ol'
  | 'dl' | 'lb' | 'db'
  | 'k'  | 'p'  | 'ref';

export interface Entity {
  id: number;
  side: Side;
  role: EntityRole;
  /** Jersey number for rendering. */
  number: number;
  /** Team primary color (used as sprite fill until real sprites are wired). */
  color: string;
  /** Textual label for debug overlays / name plates. */
  label: string;
  /** Physics body (position, velocity, mass, layer). */
  body: Body;
  /** True if this entity currently carries the ball. */
  carrier: boolean;
  /** Per-entity behavior tree (defenders pursue, blockers block, etc.). */
  ai: BTNode<AICtx> | null;
  /** True for the entity the human player controls this play. */
  userControlled: boolean;
  /** Top speed in px/s when fully sprinting. */
  maxSpeed: number;
}

/**
 * Context passed to every behavior-tree tick. Kept narrow so BT nodes
 * are easy to test in isolation.
 */
export interface AICtx {
  self: Entity;
  /** Read-only snapshot of all entities this frame. */
  all: readonly Entity[];
  /** Currently designated ball carrier (null if ball is loose / in-flight). */
  carrier: Entity | null;
  /** Field bounds in canvas px. */
  field: { left: number; right: number; top: number; bottom: number };
}

/** Default speed table — tuned later from real ratings. */
export const ROLE_BASE_SPEED: Record<EntityRole, number> = {
  qb: 240, rb: 280, wr: 290, te: 250, ol: 200,
  dl: 230, lb: 250, db: 285,
  k: 200, p: 200, ref: 180,
};
