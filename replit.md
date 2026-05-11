# Gridiron Blitz

A 2D side-scrolling American Football game playable in the browser — 32 NFL-inspired teams, physics-based gameplay, gap-blocking AI, special teams, penalties, broadcast presentation, and Franchise Mode.

## Run & Operate

- Workflow: `artifacts/football-game: web` — Vite dev server on `$PORT`
- `pnpm --filter @workspace/football-game run dev` — run locally
- No backend required — pure frontend game (React + HTML5 Canvas)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- React + Vite (`artifacts/football-game`)
- HTML5 Canvas — all rendering (no external game library)
- `artifacts/api-server` — Express API (body limit 4 MB); used for auth + franchise saves

## Key Source Files

| File | Purpose |
|------|---------|
| `GameEngine.ts` | ~10 k lines: all logic, physics, AI, rendering, phase state machine |
| `types.ts` | `GamePhase` union, `Player`, `GameState`, `GameSliders`, etc. |
| `teams.ts` | 32 NFL-inspired teams + per-team roster name pools + jersey #s |
| `roster2026.ts` | `ROSTER_DB_2026` — full rated player DB (see below) |
| `plays.ts` | 13 offensive + 7 defensive play definitions |
| `commentary.ts` | 8 event types × 7+ phrases |
| `franchise.ts` | Franchise Mode — schedule gen, sim engine, standings, playoffs, draft |
| `Game.tsx` | React canvas wrapper (viewport scaling, touch swipe) |

## Canvas Constants

`CW = 960, CH = 540` — all render/click methods MUST use these, never the old `W=1200 / H=480` field dimensions.

## Phase State Machine

`GamePhase` (in `types.ts`) drives every frame:
- `update(dt)` → routes to `do*` handler
- `render()` → routes to `r*` renderer
- `onMouseDown` → routes to `check*Click`

Adding a new phase requires touching **5 places**: `types.ts` union, ESC blacklist, camera-reset list, render router, click router. See `READ_ME_LOGIC.md` for details.

Current phases (abridged): `landing → guest_warning / favorite_team → tutorial → main_menu → play_now_sub → team_select → match_prep → sliders / player_customize / settings_menu → commentary → broadcast_intro → intro → coin_toss → kickoff → play_call → pre_snap → live → … → game_over` + all `franchise_*` phases.

## 2026 Roster Database (`roster2026.ts`)

- **`ROSTER_DB_2026[abbr]`** — keyed by 3-letter abbr; has `{ coaching, players[] }`.
- **`RatedPlayer`** — `num, name, pos, ovr (0-99), arch, spd/awr/thp/tha/psr/...` (missing ratings default to 70).
- **`CoachingStaff`** — `off` (Air Raid|West Coast|Balanced|Run Heavy|Vertical Attack|RPO-focused), `def` (Blitz Heavy|Zone Coverage|Man Coverage|Hybrid), `fourthDownAggression`, `tempo`, plus optional HC/OC/DC detail fields.
- **Accessors**: `ALL_ROSTERS_2026[]`, `getTeamRoster(abbr)`, `getDepthChart(abbr, pos)`, `getStarter(abbr, pos, injuredKeys?)`.
- **`lookupRatings(abbr, role, num)`** in `GameEngine` — exact jersey# match → falls back to highest-OVR starter; result attached to live `Player.ratings`.

**2026 Canon overrides** (custom universe):
- NYG: QB J. Dart, RB C. Skattebo | TEN: QB C. Ward, HC Robert Saleh, OC Brian Daboll
- LVR: QB F. Mendoza, QB2 K. Cousins | ATL: QB T. Tagovailoa | MIA: QB M. Willis (Tua removed from MIA)
- HOU: RB2 D. Montgomery (added) | LVR WR J. Meyers (established veteran) | DEN WR J. Waddle (established)
- NOS: QB T. Shough, RB T. Etienne | IND: QB D. Jones | DEN: WR J. Waddle
- LAR: WR D. Adams | CIN: DL D. Lawrence | BAL: RB T. Hickerson #33
- Tyreek Hill: free agent (removed from all rosters)

**Coaching canon**: NYG HC = John Harbaugh (def-minded, 4thAggr 90), TEN HC = Saleh (4thAggr 66) + OC Daboll (Air Raid).

## Rating-Driven QB AI

CPU QB reads `ratings` + coaching context in `doOffenseAI` and `doOffensePassAI`:
- Pressure radius, time-to-throw, scramble tendency — all scaled by `psr/spd/awr/arch/tend[]`
- Target selection biased by `coachOff` style (Vertical Attack → deep, Air Raid → short)
- Throw power/accuracy jitter scaled by `thp/tha`; pressure multiplies inaccuracy

## Coach-Aware CPU Playcalling

Three CPU branches read `ROSTER_DB_2026[abbr].coaching`:
1. **Defensive play picker** — `dCoach.def` gates formation pool
2. **4th-down decision** — `fourthDownAggression` as base probability
3. **Offensive play picker** — `oCoach.off` biases run/pass/depth split

## Franchise Mode

Single-season sim. State in `FranchiseState` → `localStorage` (`gridiron_franchise_v1` v:2).

### Sim Realism (Madden-style caps + variance)

`creditOffense()` applies four layers so league leaders land in real NFL ranges:
1. **Per-game ceilings** — `PG_CAP = { passYds:480, passTD:6, rushYds:220, rushTD:4, recYds:230, recTD:4 }`
2. **Season caps** — `SEASON_CAP = { passYds:6800, passTD:60, rushYds:2200, rushTD:28, recYds:2300, recTD:22 }`. Targets historical outlier maxes (Manning '13, Dickerson '84, Calvin '12).
3. **Rating multiplier** — `ratingMult(ovr)`: 0.70× at 60 OVR, 1.20× at 99 OVR. Elite QBs trend toward 5500+, average toward 4200.
4. **Game-script variance** — `gameScriptMult()`: 20% off-day (0.55-0.80×), 70% normal (0.85-1.15×), 10% breakout (1.20-1.45×). Even 99 OVR players have bad games.
5. **Soft taper** — `capAdd()` shrinks credits in the last 20% of the season cap, so totals approach the ceiling smoothly instead of slamming into it mid-game.

### Canon rookie prospects

`CANON_PROSPECTS[]` (top of `generateDraftClass`) seeds real-world names into every draft class. Currently: Jeremiah Love (RB, Notre Dame, 88), Drew Allar (QB, Penn State, 84), Caleb Downs (FS, Ohio State, 90), Ryan Williams (WR, Alabama, 86). Add new entries here to expand the rookie canon.

- **Slots** (6 save slots) → Era label (Classic/Modern/Expansion) → Role (Coach/GM/Owner/Legend) → Team
- **Schedule**: 17 weeks (15 in-conference round-robin + 2 cross-conf). `simGame()` = top-22 OVR avg ± home field ± random spread.
- **Playoffs**: 7-seed per conference (weeks 18-21). Super Bowl completion → champion card → rookie draft.
- **Rookie Draft**: 7 rounds, 224 picks. Scout prospects (5 pts/week, cap 120). CPU picks using 0.7×trueOvr + 0.3×scoutedOvr.
- **Phases**: `franchise_hub | franchise_standings | franchise_schedule | franchise_results | franchise_playoffs | franchise_champion | franchise_draft_lobby | franchise_draft | franchise_draft_class_edit | franchise_slot_select | franchise_new_era | franchise_new_role | franchise_new_team | franchise_owner | franchise_gm | franchise_coach | franchise_gameplan`

## Practice Hub

Accessible from Main Menu → Practice. Phases: `practice_setup` → game (or `minigames_menu`).
- Pick your team (left/right arrows) and one of **6 drill types** in a 2-col × 3-row grid:
  - **Full Scrimmage** — normal game from kickoff (full broadcast intro)
  - **2-Minute Drill** — own 25, down 3, 2:00 left, Q4 (direct to `play_call`)
  - **Red Zone** — 1st & 10 from opp. 15-yard line, Q3 (direct to `play_call`)
  - **Situational** — choose scenario: 3rd & Long | Red Zone | Goal Line | 2-Min Warning (direct to `play_call`)
  - **Playbook Lab** — no defense AI (`practiceLabMode=true`), free route-running (direct to `play_call`)
  - **Special Teams** — full kickoff sequence
- Scrimmage / Special Teams → `startGame()` (full broadcast intro); all others → `startPracticeDrillDirect()` (skip to `play_call`)
- `s.practiceMode = true` flag set on game start; game_over returns to `practice_setup`
- `s.practiceLabMode = true` disables all defensive AI via early-return in `doAI()`
- `s.practiceSituation` holds the selected sub-scenario for Situational drill
- **Minigames** button on left panel → `minigames_menu` phase (3 cards: QB Accuracy, WR Catch Lab, 2-Min Challenge)
  - 2-Min Challenge: wired (calls `startPracticeDrillDirect()` with `practiceDrill = '2min'`)
  - QB Accuracy + WR Catch Lab: COMING SOON
- XP multipliers: 2min×1.6 | situational×1.5 | redzone×1.4 | lab×1.3 | special_teams×1.2 | scrimmage×1.0
- Never affects Franchise season records

## Hot Seat Mode (Settings)

`s.sliders.hotSeatMode: boolean` — toggle in Settings menu (red pill toggle, left column, y=280).
When ON: franchise coach is at risk of being fired if team record falls below .350.

## Legacy & Awards (Franchise Stats)

Expanded `rFranchiseStats()` with a bottom awards strip (y≈466):
- **Coach of the Year** — team with best win% from `computeStandings()`
- **Rookie of the Year** — top rusher or receiver from `leadersByCategory()`
- **Legacy Score Lead** — passing yards leader with legacy score formula
- **Franchise History** — last 3 seasons from `fr.history[]` with champion and user record

## Eras Timeline (Fixed)

All 6 era descriptions updated with historically accurate Super Bowl champions and key events:
- 70s: Steelers' Steel Curtain 4 SBs, Miami's 17-0 perfect season
- 80s: 49ers 4 SBs (Montana/Walsh), Bears' 46 Defense, LT
- 90s: Cowboys 3 SBs, Elway's rings, free agency begins, expansion teams
- 00s: Patriots dynasty, Manning Colts, Giants' 18-0 upset
- 10s: Seahawks Beast Mode, Broncos SB 50, Mahomes emerges
- Modern: Mahomes 3 SBs, Brady Bucs, SEA defending champs (Feb 2026)

## Broadcast / Presentation

- **Phase chain**: `commentary → broadcast_intro (4 scenes) → intro → coin_toss → kickoff`
- **Night lighting**: dark overlay + stadium light banks via `globalCompositeOperation='lighter'`
- **Play clock**: 25s, visible HUD; delay-of-game penalty at 0
- **Per-player stats**: `s.gameStats` keyed `${team}|${num}|${role}`; Box Score overlay on B key
- **Instant Replay**: 90-frame ring buffer, 0.7× slow-mo — triggers on TD, sack, big TFL
- **Celebrations**: Rakai Dance (J. Dart TD), Backflip Surf (C. Skattebo TD), Zombieland (4th-down stop)
- **Sideline reactions**, **3 on-field refs** with flag throwing, **momentum/Heat Check** meter

## Architecture Notes

- **Offense always attacks RIGHT**; camera lerp-follows ball carrier
- **Weather**: Clear/Rain/Snow/Thin Air (DEN auto-sets Thin Air; +10% kick distance)
- **Sprint**: Shift key — Scramblers +45%, others +25%; stamina bar shown
- **Gap blocking**: A/B/C gaps, Smart Pass Protection (LT/RT edge, interior OL, TE, RB chip)
- **Refs**: 3 zebra officials wander field, dodge carrier, throw yellow flag on penalty
- **Player edits**: `playerEdits` map `abbr → role → jerseyNum → PlayerStyle`; persisted `localStorage` v2

## UI Screens (recent)

- **Team Select**: horizontal gallery (480px center card, ghost cards, jersey cycle, swipe)
- **Match Prep / Matchup Screen**: full-screen console layout — AWAY left (color panel, big abbr, OVR, featured plays) / HOME right (same + stadium name) / center settings column (weather, time, difficulty, you control, jerseys). Up/Down arrows on each side cycle all 32 teams with 0.25s fade. SETTINGS button opens settings_menu.
- **Settings Menu** (`settings_menu` phase): Commentary volume slider, enabled toggle, default difficulty, game speed, AI pass rush, QB accuracy, controls reference.
- **Viewport**: `min(95vw, calc(95vh × 960/540))` — fills screen, locked 16:9

## Universal Settings Overlay (Global Gear Button)

A persistent ⚙ gear icon at top-right (x=CW-42..CW-12, y=8..36, 30×28 px) that opens the Settings menu from any menu/UI phase and returns to the exact previous screen on close.

- **Eligibility** — `_settingsAccessiblePhase(ph)` lists all menu phases (main_menu, play_now_sub, team_select, favorite_team, tutorial, guest_warning, sliders, player_customize, all `career_*` phases, all `franchise_*` phases including stats/freeagency/roster/boxscores/depthchart/coaching_carousel, practice_setup, practice_eval, minigames_menu, player_profile, coming_soon). Hidden during gameplay (live, kickoff, intro, play_call, etc.) and on landing/settings_menu/pause to avoid double-buttons. All entry points (gear button + main_menu Settings card + match_prep SETTINGS pill) set `prevModalPhase` before switching, so BACK always returns to the correct origin.
- **Render** — `render()` is now a wrapper that calls `_renderPhase()` (the original phase dispatcher) then `_drawGlobalSettingsButton()`, so the gear sits on top of all menu UI. Match-prep keeps its own dedicated SETTINGS pill (the gear is suppressed there since match_prep isn't in the eligibility list).
- **Click intercept** — `_checkGlobalSettingsClick(mx, my)` runs at the top of `onMouseDown`. On hit it stores `prevModalPhase = currentPhase`, clears `activeTextField` (so a focused name input doesn't bleed into Settings), and switches to `settings_menu`.
- **Return-to-previous** — `checkSettingsMenuClick` BACK button now restores `prevModalPhase` (any phase) instead of falling back to main_menu / match_prep only.
- **State preservation** — Automatic. All UI state (typed names, position selection, sliders, scroll offsets, draft scouting, etc.) lives on `s.*` fields in `GameState`, so changing only `s.phase` preserves everything across the open/close cycle.

## Universal Text Input System

A reusable canvas-text-input bridge that works on PC, mobile, and tablet.

- **Engine API** (`GameEngine.ts` ~line 994):
  - `getActiveTextField()` — returns `{ id, value, max } | null` for the currently focused field
  - `setActiveTextField(id)` / `clearActiveTextField()` — focus management
  - `setActiveTextFieldText(raw)` — push HTML `<input>.value` into engine (sanitizes letters/space/`'`/`-`/`.`)
  - `setHasHardwareKeyboard(b)` — auto-detected on first trusted keydown
  - `shouldShowOnScreenKeyboard()` — drives canvas OSK overlay (Auto/On/Off)
- **`TextFieldId`** union (`types.ts`): `'' | 'first' | 'last' | 'nick' | 'pron'`
- **State fields** on `GameState`: `careerCreateFirstName/LastName/Nickname/Pronunciation`, `activeTextField`, `hasHardwareKeyboard`. `careerCreateName` is now a derived field = `${first} ${last}`.trim() (kept synced via `_syncCareerName()` for backward compat).
- **Hidden HTML `<input>`** (`Game.tsx`): mounted absolute-positioned, `opacity:0`, `pointerEvents:none`, `fontSize:16px` (prevents iOS auto-zoom). `syncTextField()` runs every frame AND inside every `mousedown`/`touchstart` so iOS pops the native virtual keyboard within the user gesture. `onInput` → `setActiveTextFieldText` (sole source of truth for character input). **No `onBlur` handler** — mobile browsers blur inputs whenever the user taps the canvas, and clearing the engine's active field on blur made it impossible to switch between First/Last/Nick/Pron fields. Engine drives focus state; `syncTextField()` re-focuses on the next frame whenever `activeTextField` is set.
- **Single-input pipeline** — characters and Backspace flow ONLY through the HTML `<input>.onInput` callback. The engine's per-frame `keysJP` loop in `doCareerCreate` only handles navigation (Tab/Enter/Escape); processing chars there too caused double-character input ("A" → "AA").
- **Defensive re-focus** — `syncTextField()` re-focuses the hidden input every frame whenever `activeTextField` is set AND `document.activeElement` is not the input. This keeps PC physical-keyboard input flowing even if focus is stolen by a canvas tap, browser chrome, or another widget — critical when AUTO mode hides the OSK.
- **Single source of truth for OSK visibility** — `shouldShowOnScreenKeyboard()` is the ONLY function that decides whether the on-screen keyboard renders or accepts clicks. Both `_drawOSK()` and `_hitOSK()` call it as a hard guard at the top, so even if a caller forgets to gate, OFF and AUTO+hardware-keyboard always hide it.
- **Settings ↔ input pipeline isolation (contract)** — the `onScreenKeyboard` setting (`AUTO`/`ON`/`OFF`) ONLY governs the on-screen keyboard UI overlay. It must NEVER affect physical-keyboard or native-mobile-keyboard input, which always flow through the hidden HTML `<input>` bridge. The engine's window keydown listener does not gate on this setting.
- **Settings overlay focus preservation** — opening Settings via the global gear saves `prevActiveTextField` and clears focus; BACK restores it so the user returns to the same field they were typing in.
- **On-screen retro keyboard** — full QWERTY drawn on canvas as bottom overlay (y=318..540), rows: `qwertyuiop` / `asdfghjkl` / `⇧zxcvbnm⌫` / `' . SPACE - DONE`. Shift caps next letter; DONE clears focus.
- **Settings toggle** — Settings menu, left column y=320..352, cycles AUTO / ON / OFF (`s.sliders.onScreenKeyboard`).
- **Field max lengths**: first/last/nick = 25, pron = 32.
- **Sanitization** strips everything except letters, space, `'`, `-`, `.`
- **Persistence** — `CareerSaveSlot` extended with optional `firstName`, `lastName`, `nickname`, `pronunciation`, and auto-derived `commentaryName` (= `pron` || `${F}. ${Last}` || `playerName`).

## Career Creation Wizard (6-step v3)

`career_create` phase routes by `careerCreateStep`. Render + click routers map step → method:

1. **Step 0** — Name (First/Last/Nick/Pron 2x2 + live preview) + Position. NEXT requires first+last.
2. **Step 1** — Physique (h/w sliders) + Archetype + optional two-way
3. **Step 2** — **Gridiron DNA Builder™** (PRESETS / CUSTOM tabs) — see section below
4. **Step 3** — Team Select + adjusted-rating preview
5. **Step 4** — Appearance (7 tabs: Identity/Skin/Face/Hair/Body/Tattoos/Gear)
6. **Step 5** — Biography (9 cyclers) → CREATE PLAYER

Edit-from-hub jumps directly to Step 4 (Appearance) with `careerEditingExisting=true`.

## Gridiron DNA Builder™ (Phase 3, original system)

Original archetype/attribute/progression system in `dna.ts` — no third-party IP, "inspired by" language only.

- **5 pillars**: Physical (frame/speed/strength/agility/stamina) · Technical (per-position skills) · Mental (awareness/composure/leadership/IQ/clutch) · Tendencies (max 3 from position pool) · Development (Slow/Normal/Star/Superstar/X-Factor with XP multipliers)
- **14 presets** filtered by position: dual_threat_qb, pocket_surgeon, field_general, improviser, power_runner, home_run_threat, route_technician, deep_threat, shutdown_corner, ball_hawk, pass_rush_monster, run_stuffing_nose, lockdown_safety, accurate_kicker
- **CUSTOM tab**: cyclers for frame, all pillar tiers, tendencies (toggle, cap 3), dev trait
- **Universal 65 OVR floor** — `createCareerSlot` calls `applyDNAToAttributes(bodyAttrs, dna)` then `normalizeAttrsToOvr(_, CAREER_START_OVR=65)`. DNA shapes WHERE the rating points sit, not the ceiling. **No microtransactions** — growth is earned in gameplay only via dev trait XP multipliers.
- **State**: `careerDNATab`, `careerDNAPresetIdx`, `careerDNADraft: GridironDNA | null` on `GameState`. Persisted on slot as `dna?: GridironDNA`.
- **Stale-DNA guard**: any position change (group tab, position button, or new-create entry) clears `careerDNADraft = null` so Step 2 reseeds for the new position. Prevents a custom-built QB DNA from leaking onto a DE/CB/etc.
- **Rendering helpers**: `_drawAppRow`/`_hitAppRow` reused for CUSTOM cyclers; `_wrapText` added for blurb text.

Editor uses generic `_drawAppRow` / `_hitAppRow` widgets fed by `_buildAppearanceCtls()` / `_buildBiographyCtls()` — same control list drives both renderer and click handler so layout = hit test (no orphan handlers).

**Edit-from-hub**: `career_home → ✎ EDIT LOOK` clones slot into draft, re-enters Step 3 with `careerEditingExisting=true`. Footer shows CANCEL / SAVE CHANGES; switch to bio via "EDIT BIOGRAPHY ▶".

Slot data (`career.ts` v2): `appearance: AppearanceData` (12 sub-interfaces) + `biography: BiographyData`. v1 saves auto-migrate on load via `defaultAppearance(pos, name)` + `defaultBiography(teamAbbr)`.

## Product Flow

`Landing → Log In / Create Account / Guest → Favorite Team → Tutorial → Main Menu`

**Main Menu** (8 buttons): Play Now (→ team_select → match_prep → game) | Franchise Mode | Career Mode (coming soon) | Customization | Gridiron Legends (coming soon) | Playoff Mode (coming soon) | Practice (coming soon) | **Settings** (→ settings_menu, fully wired)

## Playbook System (offense)

Redesigned `play_call` UI in `rPlayCall` + `checkPlayCallClick` with a shared `playCallGeom()` helper.

- **8 tabs**: RUN | SHORT | MEDIUM | DEEP | SCREEN | OPTION | ★ FAV | ↻ RECENT (65×22 px each, top of panel)
- **Scrollable list**: 4 visible rows × 46 px, ▲▼ arrow buttons + position indicator (`1-4/9`) on right edge of list. Activate only when `tabPlays.length > VISIBLE`.
- **Mini diagram preview**: 308 × 184 panel right of list — `drawPlayDiagram(play, x, y, w, h)` draws stylized field + dots (QB/RB/WR/TE) + colored route arrows. Concept varies by `play.category` (run_inside, run_outside, short, medium, deep, screen, option). Title banner top-center.
- **★ favorite toggle**: leftmost ~24 px of each row toggles `playbookFavorites[]` and persists.
- **Recent**: pushed to `playbookRecent[]` (cap 10, dedupe) when user actually calls a play in `checkPlayCallClick` (not on CPU plays).

### Persistence
- Key: `gridiron_playbook_prefs_v1` (localStorage)
- Shape: `{ favorites: PlayId[], recent: PlayId[] }`
- Validated on load against current `PLAYS` IDs (stale entries dropped)
- Methods: `loadPlaybookPrefs()` (called in constructor after `initState`), `savePlaybookPrefs()`, `togglePlayFavorite(id)`, `pushPlayToRecent(id)`

### Plays expanded (13 → 22)
**RUN (9)**: HB Dive · Inside Zone · Power · Draw · Counter · Outside Zone · Toss Sweep · Jet Sweep · Stretch
**SHORT (4)**: Slant · Hitch · Quick Out · Checkdown
**MEDIUM (2)**: Crossing · Post
**DEEP (4)**: Corner · 4 Verts · Go Route · Hail Mary
**SCREEN (1)**: HB Screen
**OPTION (2)**: Read Option · RPO

`PlayCategory` (`types.ts`) extended with `medium_pass`, `screen`, `option`. New `PlayTab` union adds `'run' | 'favorites' | 'recent'`. CPU `selectCPUPlay` continues to filter by underlying `category` (run_inside/run_outside/short_pass/deep_pass) — coach style biases unchanged.

### Defensive playbook
Still uses the original flat 8-row list inside the new wider panel (580×318). Tabbed redesign for defense is a planned follow-up (categorize as MAN | ZONE | BLITZ | RUN STOP | PREVENT).

## Stadium / Lighting / Atmosphere World (`src/game/world/`)

A modular subsystem under `src/game/world/` that adds dynamic stadium environments to every game. All logic-only — rendering is orchestrated by GameEngine.ts via thin `_renderWearOverlay` / `_renderLightingOverlay` / `_renderCrowdBandsScreen` helpers.

### Files

| File | Purpose |
|------|---------|
| `world/stadium.ts` | Types: `Stadium`, `RoofType/State`, `TimeOfDay`, `WeatherCond`, `LightingState`, `AtmosphereProfile`, `FieldWearGrid` |
| `world/stadiumData.ts` | 32 PRO + 136 COLLEGE + 40 HIGH SCHOOL + 5 PRACTICE = **213 stadiums**. Compact `school|stadium|state|cap|roof|surface` RAW strings parsed at module load. Real school names, no logos. |
| `world/lighting.ts` | `computeLighting(time, roof, weather, stadium) → LightingState`. Hard rule: night/evening NEVER look like daytime even with closed roof. Closed roofs force flat indoor lighting (low shadow + high artificial intensity). |
| `world/fieldWear.ts` | 60×30 `Float32Array` wear grid. `registerPlayWear(grid, fx, fy, kind, weather)` drops gaussian splats per play; `applyNaturalWearPattern` pre-bakes hash-mark + center-of-field traffic. Turf wears at 45% rate of grass; rain/snow boost wear 1.5×/1.3×. |
| `world/atmosphere.ts` | `signatureForCity` (chaotic / loud / aggressive / spotlight / balanced / tradition / electric / modest) → `baseAtmosphereFor(cap, sig)` → `resolveGameDayAtmosphere({rivalry, bigGame, weather, homeRecord01, primetime})`. Helpers: `effectiveHFA(atmo, attendance)`, `shakeAmpFor`, `flashIntensityFor`. |
| `world/crowd.ts` | `computeAttendance({stadium, homeWinRate01, rivalry, weather, bigGame, popularity, primetime})` → 0..1. `renderCrowdBands(ctx, bounds, attendance, atmo, homeColor, awayColor, roof, t, seed)` draws procedural pixel-speckle bands top + bottom of canvas with deterministic seat colors and intensity-driven wave animation. |
| `world/index.ts` | Barrel export. |

### Engine integration (GameEngine.ts)

- **State** (added to `GameState`): `stadium`, `roofState`, `attendance`, `lighting`, `atmosphere`, `fieldWear`, `crowdSeed`.
- **`_initWorldForGame()`** called at end of `startGame()` — picks stadium by home abbr, defaults retractable roof to closed if Rain/Snow, computes atmosphere (with rivalry from `_isRival` divisional table + franchise win-rate from `_homeWinRate01`), computes attendance, creates wear grid, seeds crowd. Practice mode forces 5% attendance + zero atmosphere.
- **`_registerWorldWear()`** called at top of `endPlay()` — drops a wear splat at carrier's final position; splat type = `sack` (QB pass), `pass`, or `run`.
- **Render order** (in `render()`): rField → `_renderWearOverlay` → rFirstDown → rWeather → rParticles → rPlayers → rRefs → rBall → ctx.restore → `_renderCrowdBandsScreen` (screen-space) → `_renderLightingOverlay` (final filter, recomputes lighting per frame so weather/roof toggles update live) → rHUD.
- **Closed roof = no wind** — overrides `s.windX = 0` so kicks/passes are unaffected indoors.

### Atmosphere → gameplay (current wiring + planned)

Wired now: closed-roof wind kill, attendance + atmosphere drive crowd band density and wave intensity. **Planned follow-ups** (helpers exist, just need to be called from existing AI hooks): `effectiveHFA(atmo, attendance)` → multiply visiting-team false-start chance and reduce visiting QB accuracy; `shakeAmpFor(atmo, baseAmp)` → boost camera shake on TDs/sacks at chaotic venues.

### Stadium counts (`STADIUM_COUNTS` export)

`pro: 32, college: 136, highschool: 40, practice: 5, total: 213`. Pro stadium names mirror the existing `getStadiumName` map. The retro pixel-art style is preserved — stadium "visuals" are crowd bands + lighting tint + wear overlay, not 3D models.

## Broadcast Intro Enhancements (May 2026)

Added on top of the existing 4-scene `broadcast_intro` and `tunnel_entrance`:

- **Scene 0 now respects user settings** — `s.settings.timeOfDay` switches the sky gradient (Day=blue+clouds, Afternoon=orange+sun disc, Night=dark+twinkling stars). Pylon glow scales accordingly (0.85/0.45/0.18). `s.settings.weather` overlays Rain streaks or Snow flakes. Previously hardcoded to night.
- **New scene 4: SCOREBOARD_POP** (~3.0s) — retro CRT scoreboard slide-in with cubic-ease overshoot, scanline flicker (heavy first 0.6s, settles after), top header bar ("● PRIMETIME BROADCAST" / "PRE-GAME"), AWAY/HOME color blocks (240×168 each) with big abbr + city, center score panel ("0 - 0", "Q1 15:00"), yellow weather/time-of-day pill, "GAME ON" pulsing badge after t>2.0s. `sceneDur` is now `[3.5, 3.0, 3.5, 4.5, 3.0]` (~17.5s total). Scene-dot indicator extended to 5 dots.
- **Star player name card in tunnel** — overlay slides in from left at t=1.5s, slides out at t=4.6s. Shows "STARTING QUARTERBACK" header band (team primary), big yellow name, jersey number circle, team line. `TunnelSceneState.starPlayer` populated from `s.homeTeam.roster?.["QB"]?.[0]` in `_startTunnelEntrance()`. Renders before team banner so banner stays in front-right.
- **Click-skip parity** — `onMouseDown` for `broadcast_intro` updated from `>= 3` to `>= 4` so click-skip still chains correctly through the new scene before kicking off the tunnel walkout.

## Pregame Tunnel Entrance (`src/game/tunnel/`)

Cinematic walkout phase that plays after `broadcast_intro` and before the existing `intro`. Self-contained module — engine just calls `initTunnelScene`, `updateTunnelScene`, `renderTunnelScene`.

- **New phase**: `tunnel_entrance` (added to `GamePhase` union, ESC pause-skip list, update router, render router, click router).
- **Phase chain (updated)**: `commentary → broadcast_intro → tunnel_entrance → intro → coin_toss → kickoff`
- **Sub-phases** (~6.5s total): `black (0-0.4)` → `light (0.4-1.2)` → `walk (1.2-3.2)` → `run (3.2-5.2)` → `field (5.2-6.5)` → `done`
- **Rendering** (screen-space, no field camera): black canvas → stadium silhouette fade-in → tunnel mouth bloom → concrete tunnel floor + grass field → spotlight glow at exit (flickering) → fog particles → players (helmet-only when `x < 140`, full sprite when `x ≥ 140`) → stadium light cones → dust under running feet → vignette → team banner (slides in from right with `[CITY] / TAKES THE FIELD`) → skip prompt.
- **Helmet-only render** — `drawHelmetOnly` draws a 14×8 retro pixel helmet (dome + center stripe + 3-bar facemask hint) when player is deep in the dark tunnel. Hard handoff to `drawFullBody` at `HELMET_THRESHOLD_X=140` (no alpha crossfade — fog/spotlight already softens the transition; preserves solid retro aesthetic).
- **Player queue**: 11 home-team players (QB leads, then RB/WRs/TE, then OL chunks at the back). Each has `delay` (0.6s + 0.18s × index) so they emerge in formation. Animation derives from `speed` — idle below 12 px/s, run cycle above 60 px/s.
- **Camera** — lerp follows lead player x with slight zoom-in (`1.0 → 1.18 → 1.06`), brief shake when lead crosses tunnel exit at `x=200`.
- **Skippable** — SPACE / ENTER / ESC / click all advance to the next phase (existing `intro`).
- **State** — engine field `private tunnelScene: TunnelSceneState | null`, cleared in `initState()` and `_endTunnelEntrance()` to prevent leaks across game restarts.
- **Crowd roar** — single play at `_endTunnelEntrance()` (intentionally NOT at start, to keep the moment punchy and avoid overlap).

## 16-Bit Pixel-Art Player Sprites (`src/game/sprites/`)

A procedural pixel-art sprite system that replaces the old shape-based player rendering with 24×24 16-bit Genesis/SNES-style sprites. **No external sprite-sheet files** — every frame is generated at runtime by drawing rectangles into an offscreen canvas, then cached.

### File

`sprites/playerSprite.ts` — exports `drawPlayerSprite()`, `paletteForTeam()`, `bodyKindForRole()`, `defaultSkinForPlayer()`, `deriveSpriteAnim()`, `deriveFacing()`, `clearSpriteCache()`.

### Palette system (per-team color swap)

`paletteForTeam(team, skin?, overrides?)` builds a `PlayerPalette` from `team.primary / secondary / textColor` plus a skin tone. 11 swappable channels: helmet, helmetStripe, facemask, jersey, jerseyAccent, pants, socks, shoes, gloves, skin, numberColor. Pants default to a light neutral (NFL standard); jersey number color auto-picks white/black for contrast against the jersey. Caller can pass `overrides` to customize any channel for player customization.

### Body kinds (position-driven proportions)

`bodyKindForRole(role)`: `'lean'` (WR/CB/S) · `'compact'` (RB) · `'normal'` (QB/TE/LB) · `'wide'` (DL) · `'xwide'` (OL — C/LG/RG/LT/RT). Each kind defines `shoulderHalfW`, `torsoHalfW`, `legHalfW`, `legGap`, `helmetHalfW`. Linemen are visibly wider than receivers.

### Animation states (7 + 4 facings)

`SpriteAnim`: `idle | run | throw | catch | tackle | dive | celebrate`. `SpriteFacing`: `right | left | back | front`. **Frames are 4-step where applicable** (run cycle, throw wind-up→release, tackle approach, etc.). Left facing is rendered by mirroring the cached right-facing frame at draw time (no duplicate cache entries).

### Cache

Frame key: `palette-colors|body|anim|frame|facing|number`. First draw of any unique combo builds the 24×24 offscreen canvas; subsequent draws are a single `drawImage`. Worst-case cache grows on demand — typical real-game footprint ~200-500 frames. Use `clearSpriteCache()` for HMR or palette resets.

### Animation derivation (`deriveSpriteAnim`)

Default driver: `isTackled` → `tackle` (frame 3 prone), `speed > 25` → `run` cycle from `p.animFrame`, else `idle`. **Engine override hook**: setting `(p as any).spriteAnim = 'throw'` (or `'catch'/'celebrate'/'dive'`) on a Player at runtime takes priority — wire in QB release / WR catch / TD celebration moments incrementally without changing the sprite system.

### Engine integration (GameEngine.ts)

- Imports at top of file alongside world imports.
- `rPlayers()` was simplified: shadow → `drawPlayerSprite()` → role label, hurdle flash, SPY label, ball+star (carrier), user-control outline, tackled-red overlay, name, stamina bar. The old per-frame shape-drawing for body/helmet/facemask/jersey-number/leg-blob is **gone** — replaced by one cached `drawImage` per player per frame.
- `ctx.imageSmoothingEnabled = false` (engine-wide) + canvas CSS `image-rendering: pixelated` (already in `index.css` and `Game.tsx`) preserve crisp pixel edges at any scale.

### Gameplay coverage

The sprite system is used **everywhere** the engine calls `rPlayers()` — gameplay, replay, broadcast intros, practice mode, franchise mode (live games), career mode (when wired). Menu/franchise screens that draw players differently (e.g. roster cards) can call `drawPlayerSprite()` directly.

### Performance

22 players × 1 cached `drawImage` per frame = ~1320 `drawImage` calls/sec at 60 fps. Palette object alloc per player per frame is ~22 small objects/frame (negligible). No per-pixel work after first cache hit.

## Gotchas

- `team.primary / team.secondary / team.textColor` — NOT `color1/color2`
- Jersey numbers can repeat across positions on same team — engine keys by `${abbr}|${role}|${num}`
- All franchise phases must be in all 4 blacklists (ESC, camera-reset, render router, click router)
- `ROSTER_DB_2026` coaching canon overrides flow through to both live QB AI and franchise sim automatically

## Staff Identity System (Franchise Mode)

End-to-end staff identity wizard — runs after `franchise_new_role`, before `franchise_new_team`. New module `src/game/staffProfile.ts` defines all types + presets; new phases plug into the existing 5-place franchise-phase wiring.

### Phase chain
- Custom: `franchise_new_role → franchise_staff_choice → franchise_staff_create → franchise_staff_summary → franchise_new_team`
- Existing: `franchise_new_role → franchise_staff_choice → franchise_new_team` (inherits coach/GM from team's `ROSTER_DB_2026[abbr].coaching`)
- March-to-October: skips wizard entirely

### staffProfile.ts
- **Types**: `StaffRole` (hc/oc/dc/gm/owner) · `StaffBackground` (5) · `StaffPersonality` (5) · `OffPhilosophy` (6) · `DefPhilosophy` (5) · `TeamIdentity` (5) · `ControlLevel` (5) · `BodyType` (4) · `ClothingStyle` (5) · `FacialHair` (5)
- **`StaffAttributes`** — 10 ratings (40-99): playCallingIQ · adaptability · leadership · playerDevelopment · scoutingAccuracy · draftStrategy · capManagement · riskManagement · lockerRoomControl · mediaHandling
- **`StaffProfile`** — full envelope (identity + appearance + philosophy + attributes + controlLevel)
- **`buildAttributesFor(background, personality)`** — combines `BACKGROUND_PRESETS` baseline with `PERSONALITY_DELTAS` modifier (clamped 40-99). User can fine-tune per-attribute ±1 in wizard.
- **`newStaffDraft(role)`** — fresh custom draft seeded from role
- **`inheritedStaffDraft(role, off, def)`** — pre-filled with team's existing philosophy
- **`cycle<T>(arr, current, dir)`** — wrap-around cycler used by every wizard row

### Wizard (5 steps in `franchise_staff_create`)
0. **Identity** — Role (HC/OC/DC if parent=coach; locked GM/Owner) · Name (cycler from 16×16 preset name pool + 🎲 RANDOMIZE) · Age (28-72) · Background · Personality
1. **Appearance** — Body (4) · Height (60-84") · Weight (140-340 lb, ±5) · Face (8) · Hair (10) · Facial Hair (5) · Skin Tone (8) · Clothing (5)
2. **Philosophy** — Offensive style (6) · Defensive style (5) · Team identity (5)
3. **Attributes** — All 10 ratings with ◀▶ ±1 adjusters + visual bars (red <70, yellow 70-84, green 85+) + live OVR + ↻ RESET FROM PRESET
4. **Control Level** — Full / Coach Only / Coordinator Only / Owner Only / Sim — with description blurb

Step indicator: 5 dots top-center. Each step has BACK / NEXT pills (last NEXT = REVIEW →). Hit-test rects pushed to `_staffRowRects` per render so click handler hits exactly what was drawn.

### Persistence + commit
- `_staffDraft: StaffProfile | null` lives on engine; not in `GameState` (transient between phases)
- Committed in `checkNewTeamClick` → `fr.staffProfile = this._staffDraft`
- For inherited drafts, `name` is filled from `coaching.hc / ocName / dcName` at team-pick time
- Cleared after commit; `FranchiseState.staffProfile` is optional so old saves migrate gracefully

### 5-place wiring (per existing convention)
ESC blacklist (×2 sites) · camera-reset list · settings-eligible list · click router (`onMouseDown`) · render router (`render()`) — all 3 new phases (`franchise_staff_choice/create/summary`) added to all 5.

### Sim/AI integration (live)

The user's `staffProfile` is now read by 5 hooks. CPU teams are unchanged — they keep using `ROSTER_DB_2026[abbr].coaching`. All bias is gated on `abbr === TEAMS[fr.userTeamIdx]?.abbr`.

| Hook | File:Line | What it reads | Effect |
|------|-----------|---------------|--------|
| `creditOffense` | `franchise.ts` ~360 | `philosophy.off` + `attributes.playCallingIQ` | Pass/rush volume multiplier (air_raid +18% pass, run_heavy +20% rush, etc.) × IQ ±5% |
| `awardWeeklyScoutPoints` | `franchise.ts` ~1268 | `attributes.scoutingAccuracy` | Up to +50% extra scout points/week (99 SA = 1.5×) |
| `signFreeAgent` | `franchise.ts` ~604 | `attributes.capManagement` | Up to 20% discount on Owner-mode `fr.budget` deduction |
| `selectCPUPlay` | `GameEngine.ts` ~8500 | `philosophy.off` | Maps to existing OffensiveStyle union; user team's CPU-driven plays follow the philosophy |
| `rFranchiseHub` | `GameEngine.ts` ~10847 | `name`, `role` | Replaces "(ROLE) · YOUR TEAM" line on team identity card with staff name + role label |

Multiplier formulas (all neutral at the 70 baseline so old saves without a profile behave exactly as before):
- IQ multiplier: `1 + (playCallingIQ - 70) / 600`
- Scout bonus: `max(0, (scoutingAccuracy - 70) / 60)`
- Cap discount: `max(0, (capManagement - 70) / 145)` (capped at ~20%)

### Planned follow-ups
- Free-text name input via existing universal text-input bridge (`TextFieldId='staff'`) — currently uses preset name cycler
- Wire `philosophy.def` into the defensive playbook picker once the defensive playbook redesign lands
- Wire `attributes.draftStrategy` into `cpuPickProspect`'s need-vs-BPA weighting
- Wire `attributes.lockerRoomControl` into the Hot Seat firing threshold (high LRC = more rope)
