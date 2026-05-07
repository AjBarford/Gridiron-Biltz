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

- `artifacts/football-game/src/game/GameEngine.ts` — main game engine (~2300 lines): all logic, physics, AI, rendering
- `artifacts/football-game/src/game/types.ts` — TypeScript interfaces (Player, GameState, GameSliders, etc.)
- `artifacts/football-game/src/game/teams.ts` — 32 NFL-inspired teams (city names + initials, correct hex codes)
- `artifacts/football-game/src/game/plays.ts` — 8 offensive + 4 defensive play definitions
- `artifacts/football-game/src/game/commentary.ts` — 8 event types × 7+ unique phrases
- `artifacts/football-game/src/pages/Game.tsx` — React canvas wrapper (stable, rarely changes)

## Architecture decisions

- All game logic in a single `GameEngine` class with phase-based state machine
- Phases: `landing → guest_warning (guest) | favorite_team → tutorial → main_menu → play_now_sub → team_select → match_prep → sliders/player_customize → commentary → coin_toss → kickoff → play_call → pre_snap → live → pass_mode → ball_in_air → tackle_anim → result → touchdown/turnover → kickoff → …`
- Canvas coordinate system: field 1200×480px, offense always attacks RIGHT
- Camera smoothly follows ball carrier with lerp; zooms out (0.80×) on long passes; screen shake on tackles
- Pass aiming via mouse: hold LMB → pass_mode with parabolic trajectory arc shown as dots
- AI uses intercept-angle pursuit scaled by difficulty + aiPassRush slider. MLB #54 is user-controlled on defense
- Weather affects friction: Clear=0.80, Rain=0.87, Snow=0.90 (higher = more slide)
- Sprint: Shift key — Scramblers +45% speed, others +25%; drains stamina bar shown above player
- Tank tackle break: 30% base + up to 25% momentum bonus (speed/maxSpeed ratio) = max 55% at full speed
- O-line blocks are effective for 2.5s (extended from 1.5s); defenders slowed 55% when engaged
- AI defenders approach run plays from angled pursuit paths (not straight beeline) to give carrier running lanes
- Defenders wait 1.5s before pursuing on run plays; CPU auto-snaps after 2s when user on defense
- Player names drawn above each player using initials pool per role (e.g. "J. Allen", "C. McCaffrey")
- Sliders: speedThreshold maps to [0.75,1.25]× speed mult; aiPassRush scales DL/LB pursuit 0.6–1.4×

## Product

- Landing: "Log in with Replit" + "Create Account" → Favorite Team picker → Tutorial → Main Menu (greets "WELCOME BACK, COACH" + favorite team chip)
- "Play as Guest" → Guest Warning overlay (progress won't save) → Main Menu (greets "WELCOME, GUEST")
- Main Menu (glassmorphism, 8 buttons in 2x4 grid + audio click feedback): Play Now / Franchise Mode / Career Mode / Customization / Gridiron Legends / Playoff Mode / Practice / Settings. Only "Play Now" wired up; others show a "COMING SOON" overlay.
- Play Now sub-menu: Exhibition / Play Now Live / Play Now Eras / Custom Game Moments — all currently route to Team Select; for logged-in users, selectedTeam1 preloads to favoriteTeamIdx.
- Team Select: pick HOME and AWAY teams; per-team Jersey selector (◀ Classic ▶) cycles through 5 jersey types
- Tutorial: 4 control scheme panels (WASD, Arrows, Mouse, Gamepad) + role reference table + SKIP button → main_menu
- Match Prep: Weather / Time of Day / Difficulty / Controlled Team + read-only jersey summary (configure in Team Select)
  - "⚙ SLIDERS" → Gameplay Sliders screen (QB Accuracy, AI Pass Rush, Speed Threshold, Commentary Vol.)
  - "👤 PLAYERS" → Player Customize screen (toggle Cannon Arm / Scrambler / Tank per position)
- Jersey Types: Classic (team palette) · Alternate (swapped) · Rivalry (black + team accent) · Throwback (sepia-muted) · Color Rush (monochrome team primary)
- Player Styles: Cannon Arm (+25% throw speed), Scrambler (+45% sprint), Tank (30-55% tackle break)
- QB style is deterministic per team index (% 3) but overridable in Player Customize screen
- 8 offensive plays: HB Dive, QB Option, Counter, Stretch, Quick Out, Fly Route, Crossing, Slants
- 4 defensive formations: Man Coverage, Zone Blitz, Engage 8, Cover 3 — each changes AI behavior
- Dynamic commentary via ESPN-style bottom ticker bar (red accent, gold text)
- Commentary events: touchdown, sack, big_run, big_pass, interception, first_down, incomplete, kickoff
- TV scoreboard: full-width dark bar, exact team color blocks, possession arrow, colored down indicator
- Mini-map below scoreboard shows field position + first-down marker + possession dot

## Gotchas

- Field x range: 0–1200; playing field: 100–1100; end zones: 0–100 and 1100–1200
- `ColoredPlayer` extends `Player` with `tc` (team color), `ac` (accent), `txc` (text) set in setupPlay
- Do NOT split GameEngine into multiple files — too many circular dependencies
- `activeSlider` tracked as private string|null; set on mouseDown, updated on mouseMove (if mouse.down), cleared on mouseUp
- `customPlayerStyles: Partial<Record<PlayerRole, PlayerStyle>>` in GameState — applied per role in setupPlay
- Jersey colors applied via `applyJersey(team, jerseyType)` → {tc,ac,txc}; home team uses `s.homeJersey`, away uses `s.awayJersey` (independent of possession)
- `GameSliders` cast via `as unknown as Record<string, number>` when indexing by string key (TS limitation)
- ESC/P pause is gated by a phase blacklist in BOTH `setupListeners` keydown handler AND `onMouseDown` pause-button check — when adding new menu/non-gameplay phases, update BOTH lists
- Ball INT check tightened to `dist<14 && z<14 && vz<0` (low + descending) so passes don't get picked off mid-flight by defenders covering other receivers
- `resetNames()` called at start of each setupPlay to reset the name-pool index for fresh formation names

## Pointers

- See `pnpm-workspace` skill for monorepo structure details
