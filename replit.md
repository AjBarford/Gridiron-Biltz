# Gridiron Blitz

2D side-scrolling football. 32 NFL-inspired teams, physics gameplay, gap-blocking AI, special teams, penalties, broadcast presentation, Franchise + Career + Practice modes.

## Run & Stack

- Workflow `artifacts/football-game: web` (Vite on `$PORT`) · `pnpm --filter @workspace/football-game run dev|typecheck`
- `artifacts/api-server` (Express, body 4 MB) handles auth + franchise saves; gameplay needs no backend
- pnpm workspaces · Node 24 · TS 5.9 · React + Vite · HTML5 Canvas (no game lib)
- **Canvas: `CW=960, CH=540`** — never the old `W=1200/H=480`

## Key Files

| File | Purpose |
|---|---|
| `GameEngine.ts` | ~25k lines: logic, physics, AI, render, phase FSM |
| `types.ts` | `GamePhase`, `Player`, `GameState`, `GameSliders`, `TextFieldId`, `WrState`, `PassCause`, `PlayState`, `ActivePassState` |
| `teams.ts` / `roster2026.ts` | 32 teams + `ROSTER_DB_2026` rated DB + coaching canon |
| `plays.ts` / `commentary.ts` | 22 off + 7 def plays · phrase pools split by cause |
| `franchise.ts` | Schedule, sim, standings, playoffs, draft, `CompletedTrade` |
| `teamOverrides.ts` / `coachOverrides.ts` / `playerOverrides.ts` | localStorage-backed customization overrides (applied at boot) |
| `dna.ts` / `staffProfile.ts` / `staffPresets.ts` / `staffPortrait.ts` | Career DNA + Franchise staff identity |
| `Game.tsx` | React canvas wrapper (viewport, touch swipe, hidden text input) |
| `src/game/world/` | stadium, lighting, fieldWear, atmosphere, crowd (213 venues) |
| `src/game/sprites/playerSprite.ts` | Procedural 16-bit sprites (cached frames, 18 anim states) |

## Phase State Machine

`GamePhase` drives every frame: `update(dt)` → `do*` · `render()` → `r*` · `onMouseDown` → `check*Click`.

**Adding a new phase = touching 6 places**: `types.ts` union, ESC blacklist (×2), camera-reset list, settings-eligible list, render router, click router.

Flow: `landing → guest_warning|favorite_team → tutorial → main_menu → play_now_sub → team_select → match_prep → settings_menu → commentary → broadcast_intro → tunnel_entrance → intro → coin_toss → kickoff → play_call → pre_snap → live → … → game_over` + all `franchise_*`, `career_*`, `practice_*`.

## 2026 Roster DB

- `ROSTER_DB_2026[abbr] = { coaching, players[] }`. `RatedPlayer`: `num, name, pos, ovr (0-99), arch, spd/awr/thp/tha/psr/...` (missing → 70).
- `CoachingStaff.off`: Air Raid|West Coast|Balanced|Run Heavy|Vertical Attack|RPO-focused. `.def`: Blitz Heavy|Zone Coverage|Man Coverage|Hybrid. `tempo`: Slow|Average|Fast. Plus `fourthDownAggression` (0-100), optional HC/OC/DC names.
- Accessors: `ALL_ROSTERS_2026[]`, `getTeamRoster`, `getDepthChart`, `getStarter(abbr,pos,injuredKeys?)`, `lookupRatings(abbr,role,num)`.
- **Canon overrides** (see top of `roster2026.ts`): NYG=Dart/Skattebo/Harbaugh, TEN=Ward/Saleh/Daboll, LVR=Mendoza+Cousins, ATL=Tagovailoa, MIA=Willis, NOS=Shough+Etienne, IND=Jones, LAR=Adams, DEN=Waddle, CIN=Lawrence, BAL=Hickerson, HOU=Montgomery.

## Customization System

Three override layers, all applied at engine boot (constructor) and written to localStorage:
- **Teams** (`teamOverrides.ts`) — `applyAllTeamOverridesInPlace(TEAMS)` — names, colors
- **Coaches** (`coachOverrides.ts`) — `applyAllCoachOverridesInPlace()` — off/def style, tempo, 4th-down aggression
- **Players** (`playerOverrides.ts`) — merged in `lookupRatings()` — ratings, name, arch

Phases: `customization_hub` → `customization_team_editor` | `customization_coach_editor` | `customization_player_editor`.

## Franchise Mode

State in `FranchiseState` → localStorage `gridiron_franchise_v1` (v:2). Single-season sim.

- 6 slots → Era → Role (Coach/GM/Owner/Legend) → Team. Schedule 17 wks. `simGame()` = top-22 OVR avg ± HFA ± spread. Playoffs 7-seed/conf wks 18-21.
- **Trades** (`franchise_trade`): Step 0 = 32-team picker; Step 1 = side-by-side OFFERING/WANTING roster panels → PROPOSE → value-delta accept/reject → swap in ROSTER_DB_2026 + append to `fr.completedTrades`. `applyCompletedTrades(fr)` called at hub entry (idempotent). **Auto Trade** setting: CPU offers generated each sim week, auto-accepted/rejected when `sliders.autoTrade=true`.
- **Sim realism** (`creditOffense()` 5 layers): per-game caps · season caps · `ratingMult(ovr)` · `gameScriptMult` · `capAdd()` soft taper.
- **Hot Seat** (`s.sliders.hotSeatMode`): fires at week 21 SB; threshold modulated by `lockerRoomControl`.
- Draft: 7 rounds / 224 picks; scout 5 pts/wk cap 120.
- **Roster/Depth Chart**: both screens have team-selector arrows (◄/►, `_frTeamViewIdx`) + BACK button. Click player row → `player_profile` (return phase set via `_profileReturnPhase`).
- **Results page** (`franchise_results`): BACK button only — no click-anywhere.
- **Phases**: `franchise_hub|_standings|_schedule|_results|_playoffs|_champion|_trade|_draft_lobby|_draft|_draft_class_edit|_slot_select|_new_era|_new_role|_new_team|_owner|_gm|_coach|_gameplan|_staff_choice|_staff_preset|_staff_create|_staff_summary|_roster|_boxscores|_depthchart|_coaching_carousel`

## Career Mode

State in `CareerSaveSlot` → localStorage `gridiron_career_v2`. HS → College → NFL career arc.

**Player Lock Control** — `_lockCareerPlayer()` called at every `setupPlay()`, enforces that the user only ever controls their career player. Six enforcement sites:
1. `setupPlay()` — calls `_lockCareerPlayer()` after QB/RB default assignment
2. Run snap — RB control gated: only given when `career.position === 'RB'`
3. Pass completion — receiver control gated: only WR/TE/RB career positions get it
4. Interception — re-locks to `careerLockedPlayerId` after possession transfer
5. `switchDefender()` (Tab) — returns early if career defensive player is locked
6. Tap-to-switch — rejects tap to any player other than the locked career player

When the career player is off the field (wrong side of ball), `careerSimulating = true` and ghost control goes to QB (offense) or LB/S (defense). The sim overlay renders until the next snap when the player is back on field.

**Coach AI Depth Chart** — `_lockCareerPlayer()` also enforces snap limits and fatigue subs:
- Snap limits by `depthChartRole`: practice_squad=4, third_string=10, backup=20, starter=32, captain=40
- Fatigue per snap by position: DL/LB/EDGE=+12, QB/RB/TE/OL=+10, WR/CB/S=+8
- Sub trigger: fatigue ≥ 78 forces 2–3 rest plays; over snap limit + fatigue ≥ 50 forces 1
- Recovery: −7/play while resting, −10 on possession change, −35 at halftime
- State fields: `careerFatigue`, `careerSnapCount`, `careerSubPlays`, `careerCoachMessage`, `careerCoachMsgTimer`
- HUD: fatigue bar (green→yellow→red) + snap count + RESTING badge when subbed out
- Coach message fades in gold on the sim overlay when a sub is triggered

**Career game flow**: `career_hub → career_pregame → [broadcast chain] → live gameplay → career_results`
- `_finalizeCareerGame()` computes XP, trust delta, role promotion, and sets `careerPostgameReport`
- `_updateCareerObjectives()` called after every `endPlay()` for live HUD accuracy
- Synthetic teams built by `_careerSyntheticTeam()` for HS/College careers (not in TEAMS array)

**Phases**: `career_hub|_home|_pregame|_results|_practice_hub|_xp_report|_depth_chart|_schedule|_standings|_upgrade|_create|_slot_select`

## Practice Hub

`practice_setup` → game (or `minigames_menu`). 2×3 drill grid. XP mults: 2min×1.6 · situational×1.5 · redzone×1.4 · lab×1.3 · special×1.2 · scrimmage×1.0. `practiceLabMode` early-returns from `doAI()`.

## Broadcast / Presentation

Chain: `commentary → broadcast_intro (5 scenes) → tunnel_entrance → intro → coin_toss → kickoff`. Play clock 25s. Instant Replay: 90-frame ring buffer, 0.7× slow-mo. Celebrations: Rakai Dance / Backflip Surf / Zombieland.

## SMFE — Snap-to-Endplay Mechanics

**Play Resolver** — single source of truth: `_resolveIncompletePass` · `_resolveInterception` · `_resolveFumble`. Never inline `showCommentary + addStat + switchPossession + s.phase=`.

**ActivePassState** `{ intendedReceiverId, qbId, targetX, targetY, releaseTime, cause }`. `PassCause`: `pending|caught|dropped|overthrown|broken_up|batted|intercepted|incomplete`.

**WR state machine** — `WrState`: `pre_snap|route_running|ball_tracking|contest_mode|catch_attempt|after_catch|blocking|fail_state`. Single source: `_updateWRStates()`. Back-shoulder MUST evaluate before `isContested` in BOTH probability + VFX paths.

**Trench System**: 6 `rushState` values, 4 pass-rush moves, stunt pairs on zone_blitz/nickel_blitz. OL↔DL hard collision every frame.

## Architecture & Gotchas

- `team.primary / .secondary / .textColor` — NOT `color1/color2`
- Jersey #s repeat across positions — engine keys by `${abbr}|${role}|${num}`
- All pass-play outcomes MUST go through Play Resolver
- `d2()` returns Euclidean distance directly — never wrap in `Math.sqrt()`
- **Offense always attacks RIGHT**; camera lerp-follows ball carrier
- **Speed knobs (4 sites)**: `BASE_SPD` table · `getSpeedMult()` (0.70-1.10) · `sprintBoost` (1.28/1.16) · `boostMult` (1.22). Touch all four together when retuning pace.
- Play clock pill at `x=822,y=52` — NOT centered (would overlap down/distance text)
- `practiceLabMode` early-returns from `doAI()` — don't add defensive logic before that check
- `wrState` only set inside `_updateWRStates()`; drop site exception is `fail_state` flag
- `shouldShowOnScreenKeyboard()` is the ONLY OSK visibility gate

## Staff Identity (Franchise)

Wizard: `_staff_choice → _staff_preset → _staff_create → _staff_summary`. 5 steps: Identity · Appearance · Philosophy · Attributes (10 ratings) · Control Level. `StaffAttributes`: playCallingIQ · adaptability · leadership · playerDevelopment · scoutingAccuracy · draftStrategy · capManagement · riskManagement · lockerRoomControl · mediaHandling.

## Settings Sliders

`GameSliders`: speedThreshold (0.70-1.10) · difficulty · weatherEnabled · hotSeatMode · commentaryEnabled · onScreenKeyboard · refereeGender · useV2Engine · **autoTrade**.

## Product Flow

`Landing → Log In / Create Account / Guest → Favorite Team → Tutorial → Main Menu`

Main Menu (8): Play Now | Franchise | Career | Customization | Gridiron Legends | Playoff Mode | Practice | Settings.
