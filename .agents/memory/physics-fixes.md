---
name: Physics fixes
description: Tackle physics, A* pathfinding scope, and fumble ball mechanics decisions
---

## Tackle physics (closing speed + impact angle)

**Rule:** Replace raw `defSpd` with projected closing speed (relative velocity along approach vector) + a glancing-blow penalty.

**Why:** `defSpd` rewarded defenders for just being fast, even when chasing from behind. Closing speed means a head-on converging hit carries full force; a trailing defender barely registers.

**How to apply:** `closingSpeed = (def.vx - carrier.vx)*nxC + (def.vy - carrier.vy)*nyC` where (nxC,nyC) is the unit vector from defender to carrier. Glancing penalty: `(20 - closingSpeed) * 0.006` when closingSpeed < 20. Tackle rating `tak` scales the force via `tacR / 73`.

## A* pathfinding scope

**Rule:** DLs now use A* on run plays (when carrier clears LOS) in addition to LBs. Both use `_defPaths` / `_defPathAge` maps with a 6-frame refresh cadence. Stale path falls back to direct intercept.

**Why:** DLs were intercepting on a straight line through pulling guards, making them look like they phased through blockers on wide runs.

## Fumble ball physics

**Rule:** `_resolveFumble` gives the ball `vx = carrier.vx * 0.55 + random` / `vy = carrier.vy * 0.35 + random` instead of zeroing velocity. `doTurnover()` applies per-frame ground friction (`0.88^(60dt)`) so the ball visually tumbles and stops in ~0.5s.

**Why:** Ball stopped cold at contact point. Now it skids forward realistically. Possession is still resolved immediately (recoverer set on `ball.carrier`) — the slide is purely visual.
