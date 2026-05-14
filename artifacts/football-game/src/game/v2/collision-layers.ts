/**
 * Collision layer constants + matrix.
 *
 * Layers are bitmask flags. The matrix decides which layer pairs interact.
 * Use case: an offensive lineman should hard-collide with a defensive
 * lineman (no ghosting), but not with a wide receiver running a route.
 * A defensive back should hard-collide with a receiver only during a
 * contested catch, not while both are mid-route.
 */

export const Layer = {
  NONE:         0,
  OFFENSE_OL:   1 << 0,   // O-line (must block, hard collision with DL/LB)
  OFFENSE_SKILL:1 << 1,   // QB / RB / WR / TE (carrier or route runner)
  DEFENSE_DL:   1 << 2,   // D-line / edge rushers
  DEFENSE_LB:   1 << 3,   // Linebackers
  DEFENSE_DB:   1 << 4,   // Cornerbacks / safeties
  BALL:         1 << 5,
  REFEREE:      1 << 6,
  STATIC:       1 << 7,   // sidelines, end-zone walls, goalpost
} as const;
export type LayerMask = number;

/**
 * Collision matrix. Each entry is the layers that the key layer hard-collides
 * with. Symmetric — if A hits B, B hits A.
 */
export const COLLISION_MATRIX: Record<keyof typeof Layer, LayerMask> = {
  NONE:          Layer.NONE,
  OFFENSE_OL:    Layer.DEFENSE_DL | Layer.DEFENSE_LB | Layer.STATIC,
  OFFENSE_SKILL: Layer.DEFENSE_DL | Layer.DEFENSE_LB | Layer.DEFENSE_DB | Layer.STATIC,
  DEFENSE_DL:    Layer.OFFENSE_OL | Layer.OFFENSE_SKILL | Layer.STATIC,
  DEFENSE_LB:    Layer.OFFENSE_OL | Layer.OFFENSE_SKILL | Layer.STATIC,
  DEFENSE_DB:    Layer.OFFENSE_SKILL | Layer.STATIC,
  BALL:          Layer.STATIC,                    // ball reads catch/intercept via events, not hard collision
  REFEREE:       Layer.OFFENSE_SKILL | Layer.DEFENSE_DB, // refs dodge carriers; soft collide otherwise
  STATIC:        0xff,                            // walls collide with everything
};

export function shouldCollide(a: keyof typeof Layer, b: keyof typeof Layer): boolean {
  return (COLLISION_MATRIX[a] & Layer[b]) !== 0;
}
