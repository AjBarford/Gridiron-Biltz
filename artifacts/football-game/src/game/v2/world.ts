/**
 * World seeding — builds the initial set of entities for a given play.
 *
 * Phase 1 ships ONE seed: `seedDemoWorld()` puts a user-controlled HB at
 * the offense's snap spot and 3 defenders downfield. This is the smoke
 * test for the v2 engine loop. Real play formations replace it once the
 * playbook is ported.
 */

import { makeBody } from './physics';
import { pursueCarrier } from './behaviors';
import { ROLE_BASE_SPEED, type Entity } from './entities';

export interface Field {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** v2 field bounds — matches CANVAS_W/H from Game.tsx (960×540). */
export const FIELD: Field = { left: 40, right: 920, top: 60, bottom: 480 };

/** Seed a tiny demo: 1 HB carrier (user) + 3 LB defenders chasing him. */
export function seedDemoWorld(): Entity[] {
  const ents: Entity[] = [];
  let nextId = 1;

  // ── User HB (orange) ──────────────────────────────────────────────────
  const hbBody = makeBody({
    id: nextId++,
    layer: 'OFFENSE_SKILL',
    x: 200, y: 270,
    hw: 9, hh: 11,
    mass: 1.0,
    accel: 1600,
    friction: 5,
  });
  ents.push({
    id: hbBody.id,
    side: 'offense',
    role: 'rb',
    number: 22,
    color: '#ff8a1a',
    label: 'HB22',
    body: hbBody,
    carrier: true,
    ai: null,           // user-controlled — no AI
    userControlled: true,
    maxSpeed: ROLE_BASE_SPEED.rb,
  });

  // ── 3 LB defenders (navy) ─────────────────────────────────────────────
  const positions: Array<{ x: number; y: number; num: number }> = [
    { x: 520, y: 200, num: 54 },
    { x: 560, y: 290, num: 52 },
    { x: 520, y: 380, num: 58 },
  ];
  for (const p of positions) {
    const body = makeBody({
      id: nextId++,
      layer: 'DEFENSE_LB',
      x: p.x, y: p.y,
      hw: 9, hh: 11,
      mass: 1.15,        // slightly heavier than skill players
      accel: 1400,
      friction: 5,
    });
    ents.push({
      id: body.id,
      side: 'defense',
      role: 'lb',
      number: p.num,
      color: '#152a55',
      label: `LB${p.num}`,
      body,
      carrier: false,
      ai: pursueCarrier(),
      userControlled: false,
      maxSpeed: ROLE_BASE_SPEED.lb,
    });
  }

  return ents;
}
