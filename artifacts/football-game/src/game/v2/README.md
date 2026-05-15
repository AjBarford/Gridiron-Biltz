# Gridiron Blitz — v2 Engine (Phase 1 Foundation)

A parallel-build modular gameplay engine. Lives alongside the legacy
`GameEngine.ts` (~18k lines) and is gated behind `sliders.useV2Engine`.
Until that flag is wired in `Game.tsx`, v2 ships as architecture-only —
nothing runs yet, nothing breaks.

## Why v2 exists

The legacy engine grew organically and is monolithic: AI, rendering,
physics, input, animation, broadcast presentation, franchise sim, and
state machines all live inside one class. v2 extracts those into
focused modules with clear contracts so we can:

- Replace AI behavior without touching rendering
- Replace input without touching AI
- Add gamepad / online multiplayer without rewriting gameplay
- Test gameplay logic in isolation
- Migrate piece by piece, never big-bang

## Inspiration

Tecmo Bowl (responsiveness, snap-to-action) · Retro Bowl (forgiving
arcade physics) · APF 2K8 (realistic AI gap discipline + zone reads)
· Madden 2005 (Hit Stick + position-based animation states).

## Module map

```text
src/game/v2/
├── README.md              ← this file
├── index.ts               ← public barrel exports
├── engine.ts              ← top-level EngineV2 class (game loop, system orchestration)
├── state-machine.ts       ← generic FSM<TStates, TEvents> primitive
├── events.ts              ← typed pub/sub event bus
├── input.ts               ← unified keyboard + gamepad input snapshot
├── physics.ts             ← AABB body, integrator, sweep+resolve
├── collision-layers.ts    ← layer constants + collision matrix
├── behavior-tree.ts       ← BT primitives (Sequence, Selector, Parallel, leaves)
└── animation-controller.ts ← per-entity anim FSM → SpriteAnim resolver
```

## Architectural rules

1. **One source of truth per concept.** Phase = state machine. Position
   = physics body. Anim = animation controller. Input = input snapshot.
   No scattered booleans or ad-hoc flags.
2. **Systems read, modify only their own slice.** AI sets intent
   (`desiredVx, desiredVy, action`); physics applies it; animation
   reads the resulting velocity. AI never mutates anim, anim never
   mutates physics.
3. **Events for cross-system signals.** `TACKLE`, `CATCH`, `FUMBLE`,
   `INTERCEPT`, `TOUCHDOWN` flow through the event bus. Subscribers
   include stats, replay, audio, and the legacy bridge during migration.
4. **Deterministic update order.** Input → AI → Physics → Collision →
   Animation → Render. Never reorder.
5. **No randomness without a seeded RNG.** All `Math.random()` calls go
   through `engine.rng()` so replays and netplay are reproducible.

## Phase 1 work items (in order)

- [x] Module scaffolding compiles and ships behind feature flag
- [x] `useV2Engine` slider added (`types.ts`)
- [x] **Wire `Game.tsx`** to mount `EngineV2` when flag is on (toggle via
       `?v2=1` URL param or `localStorage.gridiron_use_v2_engine=1` —
       persisted slider TBD when settings UI ships)
- [x] **Input system**: keyboard + gamepad polling, canvas-relative aim,
       sprint/pass/etc. action mapping (`input.ts`)
- [x] **Physics**: AABB body + accel-limited integrate + mass-weighted
       resolve + layer matrix (defender vs OL hard-collides; no ghosting
       in collision matrix). Demo proves bodies push apart correctly.
- [x] **Demo world**: `seedDemoWorld()` spawns user HB + 3 LBs with
       `pursueCarrier()` BT — playable smoke test of full v2 loop
- [ ] **Behavior trees**: port QB target selection (fix repeat-target bug),
       safety pursuit (fix idle safety), RB lane choice (fix RB AI),
       blocking gap discipline (fix ghosting). `pursueCarrier` shipped
       as the first reference BT (`behaviors.ts`).
- [ ] **Drop animation**: receiver must be within arms-reach of ball
       at z<22 before drop animation plays (fix drop-too-far bug)
- [ ] **Animation controller**: drive 18-state SpriteAnim from physics
       velocity + action intent (no more `(p as any).spriteAnim = ...`)
- [ ] **Bridge layer**: legacy GameEngine forwards stat events to v2
       event bus during migration so Franchise still records games

## Bug map (v1 issues that v2 must NOT inherit)

| Bug | Root cause | v2 fix |
|---|---|---|
| Throw lands above cursor | `SNAP_RADIUS=90` yanked targets onto receivers above the cursor | Honor cursor as truth; assist within ≤56px only |
| Play clock overlaps Down/Distance | Both centered at `CW/2` | Layout system with explicit grid slots |
| QB throws to same WR | No diversity score in target selection | BT scores targets on (separation, route depth, recent_targeted, coverage) |
| Safety idle post-completion | Pursuit triggered by carrier-distance, not ball-status | Subscribe to CATCH event → all 11 defenders re-target carrier |
| Receiver drops far balls | Drop FSM state set without proximity gate | `catch_attempt` requires `dist<28 && z<22` |
| RB AI broken | Hand-tuned per-formation, brittle | BT: pick gap → accelerate → cutback if blocked → break tackle |
| Defenders ghost through OL | Trench fight not enforced every frame | Physics layer has hard collision between OL/DL bodies |

## Migration path

1. Build v2 in isolation; keep legacy as default.
2. Add `Game.tsx` switch on `sliders.useV2Engine`.
3. Test v2 with simple practice mode first (one drill, no franchise).
4. Once stable, migrate Franchise sim to consume v2 events.
5. Once stable, default flag to `true`, mark legacy deprecated.
6. Remove legacy after one full release cycle.
