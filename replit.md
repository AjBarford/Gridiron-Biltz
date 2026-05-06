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

- `artifacts/football-game/src/game/GameEngine.ts` — main game engine (~1600 lines): physics, AI, rendering, camera, particles
- `artifacts/football-game/src/game/types.ts` — TypeScript interfaces
- `artifacts/football-game/src/game/teams.ts` — 32 NFL-inspired teams
- `artifacts/football-game/src/game/plays.ts` — 6 play definitions (3 run, 3 pass)
- `artifacts/football-game/src/pages/Game.tsx` — React canvas wrapper

## Architecture decisions

- All game logic in a single `GameEngine` class with phase-based state machine
- Phases: `team_select → commentary → coin_toss → kickoff → play_call → pre_snap → live → pass_mode → ball_in_air → tackle_anim → result → touchdown/turnover → kickoff → …`
- Canvas coordinate system: field 1200×480px, offense always attacks RIGHT (increasing x)
- Camera smoothly follows ball carrier with lerp; zooms out (0.80×) on long passes; screen shake on tackles
- Pass aiming via mouse: hold LMB in pre_snap or live (offense only) → pass_mode with parabolic trajectory
- AI uses intercept-angle pursuit scaled by difficulty. When user is on defense, MLB (#54) is user-controlled; QB uses `doOffenseAI` (runs or auto-throws after 2.2s)
- `controlledTeam` ('home'|'away') in GameState determines offense/defense roles each play

## Product

- 32 NFL-inspired teams; 5 difficulty levels (Rookie → Hall of Fame)
- Game flow: Commentary intro → Coin toss → Kickoff → 4 quarters × 3 min
- Space/Enter hikes the ball; hold LMB to aim pass; release to throw
- Play defense: user controls MLB #54 (cyan highlight); WASD to chase/tackle
- Pause: P or Escape → Resume / Restart / Quit to Menu
- After each TD: kickoff sequence. Halftime kickoff (Q2→Q3). Quarter clocks are 3 min each
- Scoring: TD = 7 pts (auto PAT), Safety = 2 pts. Interceptions properly switch possession

## Gotchas

- Field x range: 0–1200; playing field x: 100–1100; end zones: 0–100 and 1100–1200
- `ColoredPlayer` extends `Player` with `tc`, `ac`, `txc` color fields set at formation time
- Do NOT split GameEngine into multiple files — too many circular dependencies
- Gamepad polls via `navigator.getGamepads()` each frame (no event listener)
- When `possession !== controlledTeam`: `doAI` skips offense (isOffense=true); `doOffenseAI` handles QB/RB

## Pointers

- See `pnpm-workspace` skill for monorepo structure details
