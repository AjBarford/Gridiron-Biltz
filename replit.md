# Gridiron Blitz

A 2D side-scrolling American Football game playable in the browser, featuring 32 NFL-inspired teams (city + initial only), physics-based gameplay, AI defenders, particle effects, screen shake, and a TV-style scoreboard.

## Run & Operate

- Workflow: `artifacts/football-game: web` — Vite dev server on port 23691
- `pnpm --filter @workspace/football-game run dev` — run locally (port from env)
- No backend, no DB required — pure frontend game

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- React + Vite (artifact: `artifacts/football-game`)
- HTML5 Canvas — all game rendering (no external game libraries)
- No API server needed for this project

## Where things live

- `artifacts/football-game/src/game/GameEngine.ts` — main game engine (~1400 lines): physics, AI, rendering, camera, particles
- `artifacts/football-game/src/game/types.ts` — TypeScript interfaces
- `artifacts/football-game/src/game/teams.ts` — 32 NFL-inspired teams
- `artifacts/football-game/src/game/plays.ts` — 6 play definitions (3 run, 3 pass)
- `artifacts/football-game/src/pages/Game.tsx` — React canvas wrapper

## Architecture decisions

- All game logic in a single `GameEngine` class with clear phase-based state machine (`team_select → play_call → pre_snap → live → pass_mode → ball_in_air → tackle_anim → result → …`)
- Canvas coordinate system: field 1200×480px (120 yards × ~48 yards), offense always attacks RIGHT (increasing x)
- Camera smoothly follows the ball carrier with lerp; zooms out (0.80×) on long passes; screen shake on tackles
- Pass aiming via mouse drag: hold LMB in pre_snap or live → `pass_mode` with parabolic trajectory preview; release to throw
- AI uses intercept-angle pursuit scaled by difficulty multipliers stored in `DIFF` map

## Product

- 32 NFL-inspired teams with real city names and first initial of team name
- 5 difficulty levels (Rookie → Hall of Fame)
- 11v11 formation with OL blocking system, WR route running, CB man coverage, S deep coverage
- Scoring: TD = 7 points (auto PAT), Safety = 2 pts
- 4 quarters × 2 minute clocks; possession flips on turnover on downs
- Controls: WASD/Arrows to run, hold LMB to aim pass (trajectory arc), Gamepad supported

## Gotchas

- Field x range: 0–1200; playing field x: 100–1100; end zones: 0–100 and 1100–1200
- `ColoredPlayer` extends `Player` with `tc`, `ac`, `txc` color fields set at formation time
- Do NOT split GameEngine into multiple files — too many circular dependencies
- Gamepad polls via `navigator.getGamepads()` each frame (no event listener needed)

## Pointers

- See `pnpm-workspace` skill for monorepo structure details
