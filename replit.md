# Gridiron Blitz

A 2D side-scrolling American Football game playable in the browser, featuring 32 NFL-inspired teams, physics-based gameplay, AI defenders, particle effects, screen shake, weather systems, player styles, dynamic commentary, and a TV-style scoreboard.

## Run & Operate

- Workflow: `artifacts/football-game: web` — Vite dev server on port 23691
- `pnpm --filter @workspace/football-game run dev` — run locally (port from env)
- No backend, no DB required — pure frontend game

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- React + Vite (artifact: `artifacts/football-game`)
- HTML5 Canvas — all game rendering (no external game libraries)

## Where things live

- `artifacts/football-game/src/game/GameEngine.ts` — main game engine (~1700 lines): physics, AI, rendering, camera, particles, all phases
- `artifacts/football-game/src/game/types.ts` — TypeScript interfaces (Player, GameState, DefPlay, etc.)
- `artifacts/football-game/src/game/teams.ts` — 32 NFL-inspired teams
- `artifacts/football-game/src/game/plays.ts` — 8 offensive + 4 defensive play definitions
- `artifacts/football-game/src/game/commentary.ts` — dynamic commentary phrases per context
- `artifacts/football-game/src/pages/Game.tsx` — React canvas wrapper

## Architecture decisions

- All game logic in a single `GameEngine` class with phase-based state machine
- Phases: `landing → team_select → match_prep → commentary → coin_toss → kickoff → play_call → pre_snap → live → pass_mode → ball_in_air → tackle_anim → result → touchdown/turnover → kickoff → …`
- Canvas coordinate system: field 1200×480px, offense always attacks RIGHT
- Camera smoothly follows ball carrier with lerp; zooms out (0.80×) on long passes; screen shake on tackles
- Pass aiming via mouse: hold LMB in pre_snap or live → pass_mode with parabolic trajectory shown
- AI uses intercept-angle pursuit scaled by difficulty. When user is on defense, MLB #54 is user-controlled
- Weather affects friction constant: Clear=0.80, Rain=0.87, Snow=0.90 (higher = more slide)
- Sprint: Shift key — Scramblers get +45% speed boost, others +25%; drains stamina bar
- Cannon Arm QB: pass speed ×1.25; Tank: 30% tackle break chance; Scrambler: +45% sprint
- 1.5s AI reaction delay for DL/LB on run plays (allows offense to get yards)
- CPU auto-snaps after 2 seconds when user is on defense
- Defensive play selection affects AI formation: man, zone_blitz, engage_8, cover_3

## Product

- 32 NFL-inspired teams; 5 difficulty levels (Rookie → Hall of Fame)
- Landing screen: "Log in with Replit" + "Play as Guest" buttons
- Match Prep: configure Weather (Clear/Rain/Snow), Time (Day/Afternoon/Night), Difficulty, Controlling Team
- Game flow: Commentary intro → Coin toss → Kickoff → 4 quarters × 3 min
- Space/Enter hikes the ball (offense only; CPU auto-hikes on defense after 2s)
- Hold LMB to aim pass; release to throw; Cannon Arm QB gets 25% speed bonus
- Play defense: user controls MLB #54 (cyan highlight); WASD to chase/tackle; Shift to sprint
- Stamina bar (green→orange→red) drawn above user-controlled player's head
- Pause: P or Escape → Resume / Restart / Quit to Menu (pause button below scoreboard)
- 8 offensive plays: Dive, Option, Counter, Stretch, Quick Out, Fly, Crossing, Slants
- 4 defensive formations: Man Coverage, Zone Blitz, Engage 8, Cover 3
- Dynamic commentary: TD, sack, big run, interception, first down, incomplete calls
- Weather visuals: rain streaks, snow particles, night overlay, afternoon tint

## Gotchas

- Field x range: 0–1200; playing field: 100–1100; end zones: 0–100 and 1100–1200
- `ColoredPlayer` extends `Player` with `tc`, `ac`, `txc` color fields set at formation time
- Do NOT split GameEngine into multiple files — too many circular dependencies
- Stamina drain/recovery is in applyInput (user input) AND doLive (all user-controlled players)
- Sprint multiplier applied inside applyInput only — keeps all `p` references inside their loops
- QB style is deterministic: `TEAMS[selectedTeam1] index % 3` maps to Cannon Arm / Scrambler / Tank

## Pointers

- See `pnpm-workspace` skill for monorepo structure details
