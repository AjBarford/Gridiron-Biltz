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

Persistent ⚙ at top-right (x=CW-42..CW-12, y=8..36) opens Settings from any menu phase and returns via BACK to the exact previous screen.

- **Eligibility** — `_settingsAccessiblePhase(ph)` whitelists all menu phases (main_menu, all `career_*` / `franchise_*`, practice, etc.); hidden during gameplay and on landing/settings_menu/pause.
- **Render** — `render()` wraps `_renderPhase()` then `_drawGlobalSettingsButton()`. Match-prep uses its own SETTINGS pill (gear suppressed there).
- **Click intercept** — `_checkGlobalSettingsClick(mx, my)` runs at top of `onMouseDown`, stores `prevModalPhase`, clears `activeTextField`, switches to `settings_menu`.
- **Return** — `checkSettingsMenuClick` BACK restores `prevModalPhase`. State preservation is automatic since all UI state lives on `s.*` fields.

## Universal Text Input System

Canvas-text-input bridge for PC/mobile/tablet (`GameEngine.ts` ~L994).

- **Engine API**: `getActiveTextField()` / `setActiveTextField(id)` / `clearActiveTextField()` / `setActiveTextFieldText(raw)` / `setHasHardwareKeyboard(b)` / `shouldShowOnScreenKeyboard()`. `TextFieldId` union in `types.ts`.
- **Hidden HTML `<input>`** in `Game.tsx`: opacity 0, fontSize 16px (no iOS zoom). `syncTextField()` runs every frame AND inside every mousedown/touchstart so iOS native keyboard pops in the user gesture. `onInput` → `setActiveTextFieldText` is the **sole** char source. **No `onBlur` handler** (mobile blur on canvas tap would break field switching). Engine re-focuses every frame whenever `activeTextField` is set.
- **Single-input pipeline contract** — chars + Backspace flow ONLY through `onInput`; engine's keydown loop handles only Tab/Enter/Escape. Double-processing causes "A"→"AA".
- **Single source of truth for OSK** — `shouldShowOnScreenKeyboard()` is the ONLY visibility gate; `_drawOSK()` and `_hitOSK()` both call it. Setting AUTO/ON/OFF ONLY affects the on-screen overlay, NEVER the physical/native-mobile keyboards.
- **OSK** — QWERTY canvas overlay y=318..540 (rows qwertyuiop / asdfghjkl / ⇧zxcvbnm⌫ / `' . SPACE - DONE`). Sanitization strips all except letters/space/`'`/`-`/`.`. Field max: first/last/nick=25, pron=32.
- **Persistence** — `CareerSaveSlot` has optional `firstName/lastName/nickname/pronunciation` + derived `commentaryName` (= pron || `F. Last` || playerName).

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

## Stadium / Lighting / Atmosphere (`src/game/world/`)

Logic-only modules; thin `_renderWearOverlay` / `_renderLightingOverlay` / `_renderCrowdBandsScreen` helpers in GameEngine. Files: `stadium.ts` (types), `stadiumData.ts` (**213 venues**: 32 PRO + 136 COLLEGE + 40 HS + 5 practice; compact RAW parsed at load), `lighting.ts`, `fieldWear.ts` (60×30 Float32 grid; turf wears 45% of grass), `atmosphere.ts` (`effectiveHFA`/`shakeAmpFor`/`flashIntensityFor`), `crowd.ts` (`computeAttendance` + procedural bands).

`_initWorldForGame()` at end of `startGame()` (practice → 5% attendance). `_registerWorldWear()` at top of `endPlay()`. Render order: rField → wear → rFirstDown → rWeather → rParticles → rPlayers → rRefs → rBall → crowdBands → lighting → rHUD. Closed roof forces `s.windX=0`. **Planned**: HFA → false-start/accuracy, shake → chaotic venues.

## Broadcast Intro + Tunnel Entrance

5-scene `broadcast_intro` (~17.5s) → `tunnel_entrance` (~6.5s) → `intro`. Scene 0 respects `timeOfDay` + weather. Scene 4 = retro CRT scoreboard pop (overshoot ease, scanlines, AWAY/HOME color blocks, "GAME ON" pulse). Tunnel name card slides in at t=1.5s ("STARTING QUARTERBACK" + name + jersey). Click-skip from scene ≥4.

**Tunnel** (`src/game/tunnel/` — `init/update/renderTunnelScene`): sub-phases black→light→walk→run→field. Helmet-only render for x<140 (hard handoff under fog at threshold). Queue = 11 home players (QB leads, then skill, then OL), per-player delay `0.6 + 0.18×i`. Camera zoom 1.0→1.18→1.06 + shake at x=200. Crowd roar plays once at `_endTunnelEntrance()`. State cleared in `initState()` + on end.

## Player Sprites (`src/game/sprites/playerSprite.ts`)

Procedural 16-bit sprites generated at runtime — no sprite sheets, all frames cached in offscreen canvases. `paletteForTeam(team, skin?, overrides?)` → 11-channel palette (number color auto-contrast). `bodyKindForRole(role)` → lean/compact/normal/wide/xwide. `SpriteAnim`: idle/run/throw/catch/tackle/dive/celebrate × 4 facings (left = mirrored right). Cache key `palette|body|anim|frame|facing|number` (~200–500 frames real footprint). Default anim derived from speed/tackled state; engine sets `(p as any).spriteAnim = 'throw'` etc. for one-frame triggers. `rPlayers()` does shadow → sprite → label/SPY/ball/outline/tackled/name/stamina. `ctx.imageSmoothingEnabled = false`; canvas CSS `image-rendering: pixelated`. ~1320 cached `drawImage`/sec at 60 fps.

## Play Resolver (SMFE Phase A)

Single source of truth for pass-play outcomes — eliminates the "stat credited twice / commentary mismatched / phase desync" class of bugs by funneling all three side effects through one path.

- **Location**: 3 private methods on `GameEngine` (`_resolveIncompletePass` · `_resolveInterception` · `_resolveFumble`) just above `endPlay()`. Will move to `play/PlayResolver.ts` in Phase C once the API is stable.
- **Rule**: Any site that ends a pass play (incomplete / drop / INT / fumble) MUST call one of these — never call `showCommentary` + `addStat` + `switchPossession` + `s.phase=` in-line.
- **`_resolveInterception` flag `liveReturn`**: `true` = tip-INT runback (stays live, possession flip happens at tackle/score) · `false` = standard pick (switchPossession + phase=turnover).
- **`fumble` commentary key** added to `commentary.ts` (was previously mislabeled as `interception` at the hit-stick fumble site).
- Phases B-E (PlayState envelope, CatchSystem, BlockingSystem) are planned follow-ups — see SMFE spec in `attached_assets/`.

## Gotchas

- `team.primary / team.secondary / team.textColor` — NOT `color1/color2`
- Jersey numbers can repeat across positions on same team — engine keys by `${abbr}|${role}|${num}`
- All franchise phases must be in all 4 blacklists (ESC, camera-reset, render router, click router)
- `ROSTER_DB_2026` coaching canon overrides flow through to both live QB AI and franchise sim automatically

## Staff Identity System (Franchise Mode)

End-to-end staff identity wizard — runs after `franchise_new_role`, before `franchise_new_team`. New module `src/game/staffProfile.ts` defines all types + presets; new phases plug into the existing 5-place franchise-phase wiring.

### Phase chain
- Custom: `franchise_new_role → franchise_staff_choice → franchise_staff_preset → franchise_staff_create → franchise_staff_summary → franchise_new_team`
- Existing: `franchise_new_role → franchise_staff_choice → franchise_new_team` (inherits coach/GM from team's `ROSTER_DB_2026[abbr].coaching`)
- March-to-October: skips wizard entirely

### Preset Picker (`franchise_staff_preset`, v3D)
4×3 grid of archetype cards filtered by `_allowedStaffRoles()`. Each card shows a 56×72 2D pixel-art portrait + label + role pills + tagline. "🛠 BUILD FROM SCRATCH ▶" pill at bottom-center skips the preset and lands directly in the wizard with the role-default draft. Picking a preset calls `applyPresetToDraft(draft, preset)` which replaces background/personality/age/appearance/philosophy/attributes (preserves user-typed name fields, then enters wizard so user can refine).

12 presets in `staffPresets.ts`: Old-School Coach · Players' Coach · Defensive Mastermind · Quarterback Whisperer · The Innovator · The Disciplinarian · Air Raid Architect · Smashmouth OC · Blitz-Crazy DC · Zone Master DC · Analytics GM · Old-Money Owner. Each declares `roles: StaffRole[]` so picker dedupes when parent role expands to multiple (e.g. coach → hc/oc/dc).

### 2D Pixel-Art Portrait (`staffPortrait.ts`, v3C)
Pure render function `drawStaffPortrait(ctx, x, y, w, h, appearance, opts?)` — NES/Tecmo Bowl style. 32×40 pixel grid scaled to fit, hard pixel edges (`ctx.imageSmoothingEnabled=false`). Layered: background → clothing → neck (+tattoos) → head shape → hair (10 silhouette variants × 8 colors) → eyebrows (5 styles) → eyes (whites + colored iris dots, 6 colors) → nose → mouth → facial hair (5 styles) → accessory overlay (none/glasses/sunglasses/visor/cap/headset). Used live in Step 1 of wizard (CW/2-40, y=312, 80×100) AND on every preset card.

### staffProfile.ts
- **Types**: `StaffRole` (hc/oc/dc/gm/owner) · `StaffBackground` (5) · `StaffPersonality` (5) · `OffPhilosophy` (6) · `DefPhilosophy` (5) · `TeamIdentity` (5) · `ControlLevel` (5) · `BodyType` (4) · `ClothingStyle` (5) · `FacialHair` (5)
- **`StaffAttributes`** — 10 ratings (40-99): playCallingIQ · adaptability · leadership · playerDevelopment · scoutingAccuracy · draftStrategy · capManagement · riskManagement · lockerRoomControl · mediaHandling
- **`StaffProfile`** — full envelope (identity + appearance + philosophy + attributes + controlLevel)
- **`buildAttributesFor(background, personality)`** — combines `BACKGROUND_PRESETS` baseline with `PERSONALITY_DELTAS` modifier (clamped 40-99). User can fine-tune per-attribute ±1 in wizard.
- **`newStaffDraft(role)`** — fresh custom draft seeded from role
- **`inheritedStaffDraft(role, off, def)`** — pre-filled with team's existing philosophy
- **`cycle<T>(arr, current, dir)`** — wrap-around cycler used by every wizard row

### Wizard (5 steps in `franchise_staff_create`)
0. **Identity** — Role (HC/OC/DC if parent=coach; locked GM/Owner) · **6 free-text fields** (First, Last, Display Name, Nickname, Hometown, Alma Mater) wired through universal text-input bridge (`TextFieldId`: `staffFirst/Last/Display/Nick/Home/Alma`) · Age (28-72) · Background · Personality · 🎲 RANDOMIZE seeds first/last from 16×16 preset pool. `staffDisplayName(p)` resolves displayName → first+last → name → '(unnamed)'. Engine `_syncStaffName()` mirrors derived name into legacy `d.name` so all sim/AI hooks keep working unchanged. Click outside any field/cycler blurs the active text field (closes mobile OSK).
1. **Appearance** (2-col, 13 rows) — Body (4) · Height (60-84") · Weight (140-340 lb, ±5) · Face (8) · Hair Style (10) · Facial Hair (5) · Skin Tone (8) · Clothing (5) **+ v3B Advanced**: Hair Color (8) · Eye Color (6) · Eyebrows (5) · Accessory (6: none/headset/visor/cap/glasses/sunglasses) · Tattoos (4: none/subtle/sleeve/heavy). All v3B fields optional on `StaffAppearance`; `staffAppearanceWithDefaults(a)` fills v1 saves at read time. Visual preview deferred to v3C.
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

User `staffProfile` read by 8 hooks. CPU teams unchanged — they keep using `ROSTER_DB_2026[abbr].coaching`. All user-side bias gated on `abbr === TEAMS[fr.userTeamIdx]?.abbr`.

| Hook | File:Line | Reads | Effect |
|------|-----------|-------|--------|
| `creditOffense` | `franchise.ts` ~360 | `philosophy.off` + `playCallingIQ` | Pass/rush volume multiplier (air_raid +18% pass, run_heavy +20% rush) × IQ ±5% |
| `awardWeeklyScoutPoints` | `franchise.ts` ~1268 | `scoutingAccuracy` | Up to +50% extra scout points/week (99 SA = 1.5×) |
| `signFreeAgent` | `franchise.ts` ~604 | `capManagement` | Up to 20% discount on Owner-mode `fr.budget` deduction |
| `cpuPickProspect` | `franchise.ts` ~1312 | `draftStrategy` | Reduces random-noise band on user team auto-picks (99 DS → ±2, 70 → ±4, 40 → ±6) |
| `evaluateHotSeat` | `franchise.ts` ~1339 | `lockerRoomControl` | Shifts firing threshold: 70 LRC = .350 baseline; 99 = .250 (more rope); 40 = .453 (tight leash). Sets `fr.fired`. |
| `selectCPUPlay` (off) | `GameEngine.ts` ~8500 | `philosophy.off` | Maps to existing OffensiveStyle union; overrides roster default for user team |
| Defensive playbook picker | `GameEngine.ts` ~1530 | `philosophy.def` | Maps to DefensiveStyle: blitz_heavy/zone/man_press/hybrid/turnover_focused → Blitz Heavy/Zone/Man/Hybrid |
| `rFranchiseHub` header | `GameEngine.ts` ~10847 | `name`, `role` | Shows staff name + role label instead of "(ROLE) · YOUR TEAM" |

Multiplier formulas (all neutral at 70 baseline so old saves behave identically):
- IQ multiplier: `1 + (playCallingIQ - 70) / 600`
- Scout bonus: `max(0, (scoutingAccuracy - 70) / 60)`
- Cap discount: `max(0, (capManagement - 70) / 145)` capped ~20%
- Draft noise band: `clamp(4 - (draftStrategy - 70) / 15, 1, 6)`
- Hot Seat threshold: `clamp(0.350 - (lockerRoomControl - 70) / 290, 0.15, 0.55)`

`evaluateHotSeat(fr, hotSeatModeOn)` is called from `GameEngine.ts` at SB completion (`week 21` branch). Reads regular-season win-pct via `computeStandings`, sets `fr.fired = true` if below threshold AND Hot Seat toggle is on. Mode toggled in Settings (`s.sliders.hotSeatMode`).

### Planned follow-ups
- Free-text name input via universal text-input bridge (`TextFieldId='staff'`) — currently uses preset cycler
- Surface `fr.fired` in `franchise_champion` UI (banner + transition to "find a new job" flow)
- Wire `attributes.adaptability` into mid-game CPU adjustments (3rd-down audibles, defensive checks)
- Wire `attributes.playerDevelopment` into off-season XP gains for own roster
