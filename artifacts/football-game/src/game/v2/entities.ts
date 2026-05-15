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

/**
 * Default speed table in px/s. Mirrors the legacy `BASE_SPD` retune
 * (2026-05) so the v2 demo doesn't feel like a different game — values
 * deliberately ~22% lower than first-pass numbers to give the eye time
 * to read plays. Real per-player tuning will eventually flow from
 * `ROSTER_DB_2026.spd`; these are just the role baselines for unrated
 * entities.
 */
export const ROLE_BASE_SPEED: Record<EntityRole, number> = {
  qb: 188, rb: 218, wr: 226, te: 195, ol: 156,
  dl: 179, lb: 201, db: 222,
  k: 156, p: 156, ref: 140,
};
