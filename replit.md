# Gridiron Blitz

A 2D side-scrolling American Football game playable in the browser — 32 NFL-inspired teams, physics-based gameplay, gap-blocking AI, special teams, penalties, broadcast presentation, Franchise Mode.

## Run & Operate

- Workflow: `artifacts/football-game: web` — Vite dev server on `$PORT`
- `pnpm --filter @workspace/football-game run dev` — run locally
- `pnpm --filter @workspace/football-game run typecheck` — verify
- No backend required for gameplay; `artifacts/api-server` (Express, body 4 MB) handles auth + franchise saves

## Stack

pnpm workspaces · Node 24 · TS 5.9 · React + Vite · HTML5 Canvas (no game library)

## Key Source Files

| File | Purpose |
|------|---------|
| `GameEngine.ts` | ~17 k lines: logic, physics, AI, rendering, phase state machine |
| `types.ts` | `GamePhase` union, `Player`, `GameState`, `GameSliders`, `TextFieldId` |
| `teams.ts` | 32 NFL-inspired teams + roster name pools + jersey #s |
| `roster2026.ts` | `ROSTER_DB_2026` rated player DB + coaching canon |
| `plays.ts` | 22 offensive + 7 defensive play definitions |
| `commentary.ts` | 9 event types × 5–8 phrases |
| `franchise.ts` | Schedule, sim engine, standings, playoffs, draft |
| `staffProfile.ts` / `staffPresets.ts` / `staffPortrait.ts` | Franchise staff identity |
| `dna.ts` | Gridiron DNA Builder (career mode) |
| `Game.tsx` | React canvas wrapper (viewport scaling, touch swipe, hidden text input) |

## Canvas Constants

`CW = 960, CH = 540` — all render/click methods MUST use these. Never the old `W=1200 / H=480`.

## Phase State Machine

`GamePhase` (in `types.ts`) drives every frame:
- `update(dt)` → routes to `do*` handler
- `render()` → routes to `r*` renderer
- `onMouseDown` → routes to `check*Click`

**Adding a new phase requires touching 5 places**: `types.ts` union, ESC blacklist (×2 sites), camera-reset list, settings-eligible list, render router, click router. See `READ_ME_LOGIC.md`.

Abridged flow: `landing → guest_warning / favorite_team → tutorial → main_menu → play_now_sub → team_select → match_prep → settings_menu → commentary → broadcast_intro → tunnel_entrance → intro → coin_toss → kickoff → play_call → pre_snap → live → … → game_over` + all `franchise_*`, `career_*`, `practice_*` phases.

## 2026 Roster Database (`roster2026.ts`)

- `ROSTER_DB_2026[abbr]` keyed by 3-letter abbr; has `{ coaching, players[] }`
- `RatedPlayer` — `num, name, pos, ovr (0-99), arch, spd/awr/thp/tha/psr/...` (missing ratings default 70)
- `CoachingStaff` — `off` (Air Raid|West Coast|Balanced|Run Heavy|Vertical Attack|RPO-focused), `def` (Blitz Heavy|Zone Coverage|Man Coverage|Hybrid), `fourthDownAggression`, `tempo`, optional HC/OC/DC detail
- Accessors: `ALL_ROSTERS_2026[]`, `getTeamRoster(abbr)`, `getDepthChart(abbr, pos)`, `getStarter(abbr, pos, injuredKeys?)`
- `lookupRatings(abbr, role, num)` in GameEngine — exact jersey# match → falls back to highest-OVR starter; result attached to live `Player.ratings`

**2026 Canon overrides** (custom universe, see file for full list):
- NYG QB Dart, RB Skattebo · TEN QB Ward, HC Saleh, OC Daboll · LVR QB Mendoza, QB2 Cousins
- ATL QB Tagovailoa · MIA QB Willis (Tua removed) · NOS QB Shough, RB Etienne · IND QB Jones
- LAR WR Adams · DEN WR Waddle · CIN DL Lawrence · BAL RB Hickerson · HOU RB2 Montgomery
- Tyreek Hill: free agent (removed from all rosters)
- NYG HC John Harbaugh (def-minded, 4thAggr 90); TEN HC Saleh (4thAggr 66) + OC Daboll Air Raid

## Rating-Driven QB AI

CPU QB reads `ratings` + coaching context in `doOffenseAI` / `doOffensePassAI`:
- Pressure radius, time-to-throw, scramble tendency scaled by `psr/spd/awr/arch/tend[]`
- Target selection biased by `coachOff` style (Vertical Attack → deep, Air Raid → short)
- Throw power/accuracy jitter scaled by `thp/tha`; pressure multiplies inaccuracy

## Coach-Aware CPU Playcalling

Three CPU branches read `ROSTER_DB_2026[abbr].coaching`:
1. Defensive play picker — `dCoach.def` gates formation pool
2. 4th-down decision — `fourthDownAggression` as base probability
3. Offensive play picker — `oCoach.off` biases run/pass/depth split

## Franchise Mode

Single-season sim. State in `FranchiseState` → `localStorage` (`gridiron_franchise_v1` v:2).

### Sim Realism (Madden-style caps + variance)

`creditOffense()` applies five layers so league leaders land in real NFL ranges:
1. **Per-game ceilings** — `PG_CAP = { passYds:480, passTD:6, rushYds:220, rushTD:4, recYds:230, recTD:4 }`
2. **Season caps** — `SEASON_CAP = { passYds:6800, passTD:60, rushYds:2200, rushTD:28, recYds:2300, recTD:22 }`. Targets historical maxes (Manning '13, Dickerson '84, Calvin '12)
3. **Rating multiplier** — `ratingMult(ovr)`: 0.70× at 60 → 1.20× at 99. Elite QBs trend 5500+, average 4200
4. **Game-script variance** — `gameScriptMult()`: 20% off-day (0.55–0.80×), 70% normal (0.85–1.15×), 10% breakout (1.20–1.45×)
5. **Soft taper** — `capAdd()` shrinks credits in last 20% of season cap so totals approach ceiling smoothly

### Other franchise notes

- **Slots** (6) → Era → Role (Coach/GM/Owner/Legend) → Team
- **Schedule**: 17 weeks (15 in-conf + 2 cross). `simGame()` = top-22 OVR avg ± home field ± random spread
- **Playoffs**: 7-seed per conference (weeks 18-21) → champion card → rookie draft
- **Rookie Draft**: 7 rounds, 224 picks. Scout 5 pts/wk, cap 120. CPU picks 0.7×trueOvr + 0.3×scoutedOvr
- **`CANON_PROSPECTS[]`** in `generateDraftClass` seeds real-world rookies (Love RB ND 88, Allar QB PSU 84, Downs FS OSU 90, R. Williams WR Bama 86). Add new entries here to expand
- **Phases**: `franchise_hub | _standings | _schedule | _results | _playoffs | _champion | _draft_lobby | _draft | _draft_class_edit | _slot_select | _new_era | _new_role | _new_team | _owner | _gm | _coach | _gameplan | _staff_choice | _staff_preset | _staff_create | _staff_summary`

## Practice Hub

Phases: `practice_setup` → game (or `minigames_menu`). Pick team + drill in 2×3 grid:
- **Full Scrimmage** / **Special Teams** → `startGame()` (full broadcast intro)
- **2-Minute Drill** (own 25, down 3, 2:00 Q4) / **Red Zone** (opp 15, Q3) / **Situational** (3rd-Long | RZ | Goal Line | 2-Min) / **Playbook Lab** (no defense AI) → `startPracticeDrillDirect()` skips to `play_call`
- `s.practiceMode = true` set on start; game_over returns to `practice_setup`
- `s.practiceLabMode = true` early-returns from `doAI()` (no defense)
- `s.practiceSituation` holds Situational sub-scenario
- **Minigames** button → `minigames_menu` (2-Min Challenge wired; QB Accuracy + WR Catch Lab COMING SOON)
- XP multipliers: 2min×1.6 · situational×1.5 · redzone×1.4 · lab×1.3 · special×1.2 · scrimmage×1.0
- Never affects Franchise season records

## Hot Seat Mode

`s.sliders.hotSeatMode: boolean` toggle in Settings. When ON, franchise coach risks firing if win% falls below threshold (formula in Sim/AI table below — modulated by `lockerRoomControl`). `evaluateHotSeat(fr, hotSeatModeOn)` called at SB completion in `week 21` branch.

## Broadcast / Presentation

- Phase chain: `commentary → broadcast_intro (5 scenes, ~17.5s) → tunnel_entrance (~6.5s) → intro → coin_toss → kickoff`
- Scene 0 respects `timeOfDay` + weather; scene 4 = retro CRT scoreboard pop. Click-skip from scene ≥4
- Night lighting: dark overlay + stadium light banks via `globalCompositeOperation='lighter'`
- Play clock: 25s, visible HUD; delay-of-game penalty at 0
- Per-player stats: `s.gameStats` keyed `${team}|${num}|${role}`; Box Score on B key
- Instant Replay: 90-frame ring buffer, 0.7× slow-mo — fires on TD, sack, big TFL
- Celebrations: Rakai Dance (Dart TD), Backflip Surf (Skattebo TD), Zombieland (4th-down stop)
- 3 on-field refs (wander/dodge carrier/throw flag); momentum/Heat Check meter; sideline reactions

### Tunnel Entrance (`src/game/tunnel/`)

Sub-phases black→light→walk→run→field. Helmet-only render for x<140 (hard handoff under fog). Queue = 11 home players (QB → skill → OL), per-player delay `0.6 + 0.18×i`. Camera zoom 1.0→1.18→1.06 + shake at x=200. Crowd roar plays once at `_endTunnelEntrance()`. State cleared in `initState()` + on end. Name card slides in at t=1.5s.

## Architecture Notes

- **Offense always attacks RIGHT**; camera lerp-follows ball carrier
- **Weather**: Clear/Rain/Snow/Thin Air (DEN auto-sets Thin Air; +10% kick distance)
- **Sprint** (Shift): Scramblers +45%, others +25%; stamina bar shown
- **Gap blocking**: A/B/C gaps, Smart Pass Protection (LT/RT edge, interior OL, TE, RB chip)
- **Player edits**: `playerEdits` map `abbr → role → jerseyNum → PlayerStyle`; localStorage v2
- **Viewport**: `min(95vw, calc(95vh × 960/540))` — locked 16:9

## Universal Settings Overlay (Global Gear Button)

Persistent ⚙ at top-right (`x=CW-42..CW-12, y=8..36`) — opens Settings from any menu phase, BACK returns to exact previous screen.

- **Eligibility**: `_settingsAccessiblePhase(ph)` whitelists menu phases (main_menu, all `career_*`/`franchise_*`, practice). Hidden during gameplay and on landing/settings_menu/pause
- **Render**: `render()` wraps `_renderPhase()` then `_drawGlobalSettingsButton()`. Match-prep uses its own SETTINGS pill (gear suppressed)
- **Click**: `_checkGlobalSettingsClick(mx,my)` runs at top of `onMouseDown`, stores `prevModalPhase`, clears `activeTextField`, switches to `settings_menu`
- **Return**: BACK restores `prevModalPhase`. Auto-preserves state since all UI lives on `s.*`

## Universal Text Input System

Canvas-text-input bridge for PC/mobile/tablet (`GameEngine.ts` ~L994).

- **Engine API**: `getActiveTextField()` / `setActiveTextField(id)` / `clearActiveTextField()` / `setActiveTextFieldText(raw)` / `setHasHardwareKeyboard(b)` / `shouldShowOnScreenKeyboard()`. `TextFieldId` union in `types.ts`
- **Hidden HTML `<input>`** in `Game.tsx`: opacity 0, fontSize 16px (no iOS zoom). `syncTextField()` runs every frame AND inside every mousedown/touchstart so iOS native keyboard pops in user gesture. `onInput` → `setActiveTextFieldText` is the **sole** char source. **No `onBlur` handler** (mobile blur on canvas tap would break field switching)
- **Single-input pipeline contract** — chars + Backspace flow ONLY through `onInput`; engine keydown handles only Tab/Enter/Escape. Double-processing causes "A"→"AA"
- **Single OSK gate** — `shouldShowOnScreenKeyboard()` is the ONLY visibility gate; `_drawOSK()` and `_hitOSK()` both call it. Setting AUTO/ON/OFF affects ONLY the on-screen overlay, NEVER physical/native keyboards
- **OSK** — QWERTY canvas overlay y=318..540. Sanitization strips all except letters/space/`'`/`-`/`.`. Field max: first/last/nick=25, pron=32

## Play Resolver (SMFE Phase A + B — shipped)

Single source of truth for pass-play outcomes. Eliminates "stat credited twice / commentary mismatched / phase desync" bugs.

- **3 private methods on `GameEngine`** just above `endPlay()`: `_resolveIncompletePass(text?)` · `_resolveInterception({defender, location, userOnOffense, liveReturn, particles?})` · `_resolveFumble({carrier, recoverer, location})`
- **Rule**: Any site that ends a pass play (incomplete / drop / INT / fumble) MUST call one of these. Never call `showCommentary` + `addStat` + `switchPossession` + `s.phase=` in-line
- `liveReturn=true` = tip-INT runback (stays live); `liveReturn=false` = standard pick (switchPossession + phase=turnover)
- `fumble` commentary key added to `commentary.ts` (was previously mislabeled as `interception` at hit-stick fumble site)

### Phase B — ActivePassState envelope (shipped)
Locks pass intent at fire time so commentary, stats, and replay all read from one source of truth.
- **`ActivePassState`** in `types.ts`: `{ intendedReceiverId, qbId, targetX, targetY, releaseTime, cause }`. Lives on `s.activePassState | null`.
- **Set at 3 fire sites**: `throwBall()` (user QB) · `doOffensePassAI()` (CPU pass) · checkdown branch in `doOffenseAI()`. Cleared in `endPlay()` + `setupPlay()`.
- **`PassCause`** union: `pending | caught | dropped | overthrown | broken_up | batted | intercepted | incomplete`. `_resolveIncompletePass(text?, cause?)` reads cause and routes to the right commentary pool.
- **Commentary split** (`commentary.ts`): `incomplete` no longer mixes pools. Now 5 keys — `overthrown`, `dropped_pass`, `broken_up`, `batted`, `incomplete` (generic only). Drop site classifies cause from catch-context (`isContested → broken_up`, `isDive → overthrown`, else `dropped`).
- **CPU QB receiver leading**: `doOffensePassAI` now aims at `wr.x + wr.vx * t * leadFactor` (high-AWR QBs lead more accurately, ~0.40–0.95×). Previously aimed at receiver's frozen position so every throw landed behind a moving WR.
- **CPU QB no-one-open scramble**: if best receiver's actual separation < 22px AND QB is mobile (`spd ≥ 78` or arch ∈ Scrambler/Mobile/Elite Adaptive) AND not desperate-late, set `_qbForceScramble = true` and abort throw. `doOffenseAI` honors flag at top: bias forward + toward sideline with fewer defenders, re-evaluate after 1.2s.
- **OL ↔ DL/LB hard body collision** at end of `doBlockers()`: bodies within 14px get pushed apart by mass ratio (DL boost counts as +40% mass). Velocity damped along collision normal. Runs every frame regardless of block state — defenders can no longer ghost through unblocked OL.

### Trench System (shipped — Collision & Blocking Integrity spec)
Full no-ghosting trench fight. Defenders must beat blocks via visible football moves; never clip through OL.
- **`_passRushAdvantage(def, ol)`** — spec formula `(Power + Finesse + Speed + Leverage) − (Strength + Technique + Awareness + Footwork)` mapped to existing rating fields (power=str, finesse=psr, leverage=awr, technique≈awr, footwork≈spd). Normalized /4. Boost adds +18 (acceleration only — never disables collisions).
- **6 engagement states** on `Player.rushState`: `mirror` (OL holding) · `drive` (bull) · `edge_win` (rip/swim around outside) · `inside_counter` (spin across face) · `disengage` (rusher wins free) · `stalemate`. Picked from advantage + `rushMove` in `doBlockers` engagement loop.
- **Visible motion nudges** per state — drive pushes OL back + DL forward; edge_win arcs DL outside via vy; inside_counter crosses inside; disengage bursts forward. All velocity nudges, no teleports.
- **4 pass-rush moves** assigned in `setupPlay` from ratings: bull (str≥80) · swim (spd≥78 + psr≥75) · rip (psr≥80) · spin (awr≥75 + psr≥70). Mirrored to `Player.rushMove`. Existing approach trajectories (sin-wave swim, arc rip, spin reversal) unchanged.
- **Stunts/twists** on `zone_blitz` + `nickel_blitz` only — `_stuntPairs` pairs adjacent DLs in `setupPlay`; at t≥0.4s they swap target lanes via `Player.stuntPartner` lookup in `doAI` DL block. Visible sin-arc loop.
- **Hard collision pass** (Phase B) still runs every frame at end of `doBlockers` — guarantees no two bodies overlap regardless of engagement state.
- Strong OLs (Lions-tier str/awr) now consistently mirror; weak OLs (Raiders-tier) lose edges sooner and give up bull-rush collapses. Result is rating-driven without scripting outcomes.

### Phase C — PlayState envelope (shipped, foundation only)
Single source of truth for per-play lifecycle. Lives on `s.activePlayState | null`.
- **`PlayState`** in `types.ts`: `{ playId, kind:'run'|'pass'|'screen'|'option'|'special', snapClock, ballStatus:'with_qb'|'in_air'|'with_carrier'|'loose'|'dead', primaryCarrierId, lastEvent, lastEventAt }`
- Set in `setupPlay` (kind derived from `selectedPlay.isRun`/`category`, snapClock=`s.timeRemaining`, lastEvent='snap'). Cleared in `endPlay`.
- No consumers wired yet — Phase D will route subsystems (commentary/replay/HUD) through the envelope instead of scattered booleans.

### Phase D — WR state machine + extended catch types (shipped)
Single source of truth for receiver behavior during pass plays. Drives ball-tracking movement override, catch-type classification, and sprite anim cues.
- **`WrState`** in `types.ts`: `pre_snap | route_running | ball_tracking | contest_mode | catch_attempt | after_catch | blocking | fail_state`. Lives on `Player.wrState` (optional — old saves migrate cleanly).
- **`_updateWRStates()`** in `GameEngine.ts` — called at top of `doRoutes()` every frame. Computes wrState for all WR/TE/non-carrier-RB based on ball.inFlight, role, isCarrier, routeActive/blockTarget, distance to predicted landing zone, and nearest defender. **Candidate WR (closest to landing) requires `routeActive`** — must match the ball-tracking eligibility used in doRoutes movement block, otherwise blocking RB/TE can steal the slot.
- **No state carry-forward** — non-airborne / non-blocking / non-carrier path explicitly resets to `route_running`. Stale `catch_attempt` / `contest_mode` / `fail_state` cannot persist across frames.
- **Movement override** in doRoutes ball-tracking block: `contest_mode` → +12% urgency, `catch_attempt` → lock onto exact ball position + spriteAnim cue ('catch' or 'dive' based on ball.z + distance).
- **Extended catch types** in pass-resolver (~L3970) — added 3 flavors with rating-driven probabilities and dedicated VFX:
  - `isSideline` (within 60px of field edge) → -8% catchProb across the board, "TOE-TAP CATCH!" feedback
  - `isOverShoulder` (WR motion + ball-to-WR vector aligned, !contested) → 0.62 base + AWR/Deep Threat bonus, "OVER THE SHOULDER!" feedback
  - `isBackShoulder` (contested + WR has |vx|>30 + ball trailing receiver in WR's direction + |ballToWrDx|>8) → 0.58 base + AWR/Route Tech bonus, "BACK-SHOULDER!" feedback
- **Precedence**: back-shoulder MUST evaluate before generic `isContested` in BOTH the probability branch AND the VFX branch — otherwise contested precedence swallows the special case and renders the back-shoulder branch dead code.
- **fail_state** is set by the drop site (`bestRec.wrState = 'fail_state'` before `_resolveIncompletePass`) and auto-decays via the explicit reset in `_updateWRStates` next frame. Renderer/anim can hook this for a brief frustration cue.

### Phase E (planned)
Enhanced rating fields (separate technique/footwork instead of awr/spd proxies); CatchSystem with full animation blend tree per spec — see SMFE spec in `attached_assets/`.

## Other Recent Gameplay Polish

### Smart Receiver Targeting (User QB throws)
`throwBall()` now snaps the throw target to the nearest WR/TE/RB within 90px of cursor and LEADS them with `receiver.vel × tFlight × leadFactor` (leadFactor 0.40–1.0 scaled by QB AWR). Smart-targeted throws get a 15% accuracy bonus (jitter ×0.85). Falls back to raw cursor when no receiver is in radius — preserves throwaways.

### Carrier Swarm Pursuit (Defensive AI)
At top of `doAI`, when carrier is past LOS by >22px, every defender within 320px (and not user-controlled) gets a velocity nudge directly toward the carrier scaled by linear urgency falloff (`d.maxSpeed × ds.speed × 0.85 × urgency`). Sits OUTSIDE the per-formation switch so a 30-yard breakaway is hunted by the entire defense, not just the deep S. Applies even when user controls offense — defenders never get lazy because a human is at the wheel.

### Run-Play Downfield Blocking
`blockerFilter` extended on `isRunPlay` to include WR/TE/non-carrier RB. Dynamic block-target reassignment (after `blockTime > 0.4s`) picks each skill player's nearest non-OL defender ahead of the carrier (within 70px behind, max 220px away) using a `taken` set so blockers don't double-up. Sets `routeActive = false` when a target is found — receivers abandon their route to convoy the runner. **Note**: `d2()` in this file returns Euclidean distance (misleading name); never wrap in `Math.sqrt()`.

## Career Creation Wizard (6-step v3)

`career_create` phase routes by `careerCreateStep`:
0. Name (First/Last/Nick/Pron 2x2 + live preview) + Position. NEXT requires first+last
1. Physique (h/w sliders) + Archetype + optional two-way
2. Gridiron DNA Builder (PRESETS / CUSTOM tabs)
3. Team Select + adjusted-rating preview
4. Appearance (7 tabs: Identity/Skin/Face/Hair/Body/Tattoos/Gear)
5. Biography (9 cyclers) → CREATE PLAYER

Edit-from-hub jumps to Step 4 with `careerEditingExisting=true`. Uses generic `_drawAppRow` / `_hitAppRow` widgets fed by `_buildAppearanceCtls()` / `_buildBiographyCtls()` — same control list drives renderer + click handler so layout = hit test.

Slot data (`career.ts` v2): `appearance: AppearanceData` + `biography: BiographyData`. v1 saves auto-migrate via `defaultAppearance(pos, name)` + `defaultBiography(teamAbbr)`.

## Gridiron DNA Builder (`dna.ts`)

Original archetype/attribute/progression system — no third-party IP.

- **5 pillars**: Physical / Technical / Mental / Tendencies (max 3) / Development (Slow/Normal/Star/Superstar/X-Factor → XP multipliers)
- **14 presets** filtered by position (`dual_threat_qb`, `pocket_surgeon`, `route_technician`, `pass_rush_monster`, etc.)
- **CUSTOM tab**: cyclers for frame, all pillar tiers, tendencies (toggle, cap 3), dev trait
- **Universal 65 OVR floor** — `createCareerSlot` calls `applyDNAToAttributes(bodyAttrs, dna)` then `normalizeAttrsToOvr(_, CAREER_START_OVR=65)`. DNA shapes WHERE points sit, not the ceiling. Growth earned only via dev-trait XP multipliers
- **State**: `careerDNATab`, `careerDNAPresetIdx`, `careerDNADraft: GridironDNA | null` on GameState. Persisted on slot as `dna?`
- **Stale-DNA guard** — any position change clears `careerDNADraft = null` so Step 2 reseeds. Prevents a QB DNA leaking onto a DE/CB

## Playbook System (offense)

`play_call` UI in `rPlayCall` + `checkPlayCallClick` with shared `playCallGeom()` helper.

- **8 tabs**: RUN | SHORT | MEDIUM | DEEP | SCREEN | OPTION | ★ FAV | ↻ RECENT
- **Scrollable list**: 4 visible × 46 px, ▲▼ arrows + position indicator (`1-4/9`)
- **Mini diagram preview**: 308×184 panel — `drawPlayDiagram(play, x, y, w, h)` stylized field + dots + colored route arrows (concept varies by `play.category`)
- **★ favorite toggle**: leftmost ~24 px of each row toggles `playbookFavorites[]`
- **Recent**: pushed to `playbookRecent[]` (cap 10, dedupe) when user calls a play (not CPU)

### Persistence
Key `gridiron_playbook_prefs_v1` localStorage. Shape `{ favorites: PlayId[], recent: PlayId[] }`. Validated on load against current `PLAYS` IDs. Methods: `loadPlaybookPrefs()` (constructor), `savePlaybookPrefs()`, `togglePlayFavorite(id)`, `pushPlayToRecent(id)`.

### Plays (22 total)
RUN (9): Dive · Inside Zone · Power · Draw · Counter · Outside Zone · Toss · Jet Sweep · Stretch
SHORT (4): Slant · Hitch · Quick Out · Checkdown
MEDIUM (2): Crossing · Post
DEEP (4): Corner · 4 Verts · Go · Hail Mary
SCREEN (1): HB Screen
OPTION (2): Read Option · RPO

`PlayCategory` extended with `medium_pass`, `screen`, `option`. `PlayTab` adds `'run' | 'favorites' | 'recent'`. CPU `selectCPUPlay` filters by underlying `category` — coach style biases unchanged. Defensive playbook still flat 8-row; tabbed redesign planned.

## Stadium / Lighting / Atmosphere (`src/game/world/`)

Logic-only modules; thin `_renderWearOverlay` / `_renderLightingOverlay` / `_renderCrowdBandsScreen` helpers in GameEngine. Files: `stadium.ts`, `stadiumData.ts` (**213 venues**: 32 PRO + 136 COLLEGE + 40 HS + 5 practice), `lighting.ts`, `fieldWear.ts` (60×30 Float32 grid; turf wears 45% of grass), `atmosphere.ts` (`effectiveHFA`/`shakeAmpFor`/`flashIntensityFor`), `crowd.ts` (`computeAttendance` + procedural bands).

`_initWorldForGame()` at end of `startGame()` (practice → 5% attendance). `_registerWorldWear()` at top of `endPlay()`. **Render order**: rField → wear → rFirstDown → rWeather → rParticles → rPlayers → rRefs → rBall → crowdBands → lighting → rHUD. Closed roof forces `s.windX=0`. Planned: HFA → false-start/accuracy, shake → chaotic venues.

## Player Sprites (`src/game/sprites/playerSprite.ts`)

Procedural 16-bit sprites at runtime — no sprite sheets, all frames cached in offscreen canvases. `paletteForTeam(team, skin?, overrides?)` → 11-channel palette (number color auto-contrast). `bodyKindForRole(role)` → lean/compact/normal/wide/xwide. `SpriteAnim`: idle/run/throw/catch/tackle/dive/celebrate × 4 facings (left = mirrored right). **Cache key**: `palette|body|anim|frame|facing|number` (~200–500 frames). Default anim derived from speed/tackled state; engine sets `(p as any).spriteAnim = 'throw'` etc. for one-frame triggers. `rPlayers()` does shadow → sprite → label/SPY/ball/outline/tackled/name/stamina. `ctx.imageSmoothingEnabled = false`; canvas CSS `image-rendering: pixelated`.

## Staff Identity System (Franchise Mode)

End-to-end wizard runs after `franchise_new_role`, before `franchise_new_team`. Module `staffProfile.ts` defines all types; `staffPresets.ts` provides 12 archetypes; `staffPortrait.ts` renders 2D pixel-art preview. New phases plug into existing 5-place franchise wiring.

### Phase chain
- Custom: `franchise_new_role → _staff_choice → _staff_preset → _staff_create → _staff_summary → _new_team`
- Existing: `_staff_choice → _new_team` (inherits coach/GM from team's `coaching`)
- March-to-October: skips wizard entirely

### Preset Picker (`franchise_staff_preset`)
4×3 grid filtered by `_allowedStaffRoles()`. Each card shows 56×72 pixel-art portrait + label + role pills + tagline. "🛠 BUILD FROM SCRATCH ▶" pill skips presets and enters wizard with role-default draft. Picking a card calls `applyPresetToDraft(draft, preset)` which replaces background/personality/age/appearance/philosophy/attributes (preserves user-typed name fields), then enters wizard.

12 presets: Old-School Coach · Players' Coach · Defensive Mastermind · QB Whisperer · Innovator · Disciplinarian · Air Raid Architect · Smashmouth OC · Blitz-Crazy DC · Zone Master DC · Analytics GM · Old-Money Owner. Each declares `roles: StaffRole[]` so picker dedupes.

### Pixel-Art Portrait (`staffPortrait.ts`)
`drawStaffPortrait(ctx, x, y, w, h, appearance, opts?)` — NES/Tecmo Bowl style. 32×40 pixel grid scaled to fit, hard pixel edges (`imageSmoothingEnabled=false`). Layered: background → clothing → neck (+tattoos) → head → hair (10 silhouettes × 8 colors) → eyebrows (5) → eyes (whites + iris dots, 6 colors) → nose → mouth → facial hair (5) → accessory (none/glasses/sunglasses/visor/cap/headset). Used live in Step 1 of wizard AND on every preset card.

### staffProfile.ts types
`StaffRole` (hc/oc/dc/gm/owner) · `StaffBackground` (5) · `StaffPersonality` (5) · `OffPhilosophy` (6) · `DefPhilosophy` (5) · `TeamIdentity` (5) · `ControlLevel` (5) · `BodyType` (4) · `ClothingStyle` (5) · `FacialHair` (5).
- **`StaffAttributes`** — 10 ratings (40-99): playCallingIQ · adaptability · leadership · playerDevelopment · scoutingAccuracy · draftStrategy · capManagement · riskManagement · lockerRoomControl · mediaHandling
- **`buildAttributesFor(background, personality)`** combines `BACKGROUND_PRESETS` baseline + `PERSONALITY_DELTAS` (clamped 40-99). User fine-tunes ±1 in wizard
- `newStaffDraft(role)` / `inheritedStaffDraft(role, off, def)` / `cycle<T>(arr, current, dir)`

### Wizard (5 steps in `franchise_staff_create`)
0. **Identity** — Role · 6 free-text fields (First/Last/Display/Nick/Hometown/Alma via `TextFieldId: staffFirst/Last/Display/Nick/Home/Alma`) · Age (28-72) · Background · Personality · 🎲 RANDOMIZE. `staffDisplayName(p)` resolves displayName → first+last → name → '(unnamed)'. `_syncStaffName()` mirrors derived name into legacy `d.name` so all sim/AI hooks keep working
1. **Appearance** (2-col, 13 rows) — Body / Height / Weight / Face / Hair Style / Facial Hair / Skin Tone / Clothing + advanced (Hair Color / Eye Color / Eyebrows / Accessory / Tattoos). All advanced fields optional; `staffAppearanceWithDefaults(a)` fills v1 saves at read time
2. **Philosophy** — Off (6) · Def (5) · Identity (5)
3. **Attributes** — All 10 with ◀▶ ±1 + visual bars (red <70, yellow 70-84, green 85+) + live OVR + ↻ RESET FROM PRESET
4. **Control Level** — Full / Coach Only / Coordinator Only / Owner Only / Sim

5-dot step indicator. Each step has BACK / NEXT (last NEXT = REVIEW →). Hit-test rects pushed to `_staffRowRects` per render so click handler matches what was drawn.

### Persistence + commit
`_staffDraft: StaffProfile | null` lives on engine (transient). Committed in `checkNewTeamClick` → `fr.staffProfile = this._staffDraft`. Inherited drafts get `name` from `coaching.hc / ocName / dcName` at team-pick time. Cleared after commit; `FranchiseState.staffProfile` optional so old saves migrate gracefully.

### Sim/AI integration (live)

User `staffProfile` read by 8 hooks. CPU teams unchanged — they keep `ROSTER_DB_2026[abbr].coaching`. All user-side bias gated on `abbr === TEAMS[fr.userTeamIdx]?.abbr`.

| Hook | File:Line | Reads | Effect |
|------|-----------|-------|--------|
| `creditOffense` | `franchise.ts` ~360 | `philosophy.off` + `playCallingIQ` | Pass/rush volume mult (air_raid +18% pass, run_heavy +20% rush) × IQ ±5% |
| `awardWeeklyScoutPoints` | `franchise.ts` ~1268 | `scoutingAccuracy` | Up to +50% scout points/week (99 SA = 1.5×) |
| `signFreeAgent` | `franchise.ts` ~604 | `capManagement` | Up to 20% discount on Owner-mode `fr.budget` deduction |
| `cpuPickProspect` | `franchise.ts` ~1312 | `draftStrategy` | Reduces noise band on user team auto-picks (99 DS → ±2, 70 → ±4, 40 → ±6) |
| `evaluateHotSeat` | `franchise.ts` ~1339 | `lockerRoomControl` | Shifts firing threshold: 70 LRC = .350, 99 = .250, 40 = .453. Sets `fr.fired` |
| `selectCPUPlay` (off) | `GameEngine.ts` ~8500 | `philosophy.off` | Maps to OffensiveStyle union; overrides roster default for user team |
| Defensive playbook picker | `GameEngine.ts` ~1530 | `philosophy.def` | Maps to DefensiveStyle: blitz_heavy/zone/man_press/hybrid/turnover_focused |
| `rFranchiseHub` header | `GameEngine.ts` ~10847 | `name`, `role` | Shows staff name + role label |

Multiplier formulas (all neutral at 70 baseline):
- IQ mult: `1 + (playCallingIQ - 70) / 600`
- Scout bonus: `max(0, (scoutingAccuracy - 70) / 60)`
- Cap discount: `max(0, (capManagement - 70) / 145)` capped ~20%
- Draft noise: `clamp(4 - (draftStrategy - 70) / 15, 1, 6)`
- Hot Seat threshold: `clamp(0.350 - (lockerRoomControl - 70) / 290, 0.15, 0.55)`

### Planned follow-ups
- Surface `fr.fired` in `franchise_champion` UI ("find a new job" flow)
- Wire `attributes.adaptability` into mid-game CPU adjustments
- Wire `attributes.playerDevelopment` into off-season XP gains

## Legacy & Awards (Franchise Stats)

`rFranchiseStats()` bottom awards strip (y≈466): **Coach of the Year** (best win% from `computeStandings()`) · **Rookie of the Year** (top rusher/receiver from `leadersByCategory()`) · **Legacy Score Lead** (passing yards leader) · **Franchise History** (last 3 seasons from `fr.history[]`).

## Product Flow

`Landing → Log In / Create Account / Guest → Favorite Team → Tutorial → Main Menu`

**Main Menu** (8 buttons): Play Now | Franchise Mode | Career Mode (coming soon) | Customization | Gridiron Legends (coming soon) | Playoff Mode (coming soon) | Practice | **Settings**

## Gotchas

- `team.primary / team.secondary / team.textColor` — NOT `color1/color2`
- Jersey numbers can repeat across positions on same team — engine keys by `${abbr}|${role}|${num}`
- All franchise/career/practice phases must be in all 5 wiring places (ESC×2, camera-reset, settings-eligible, render router, click router)
- `ROSTER_DB_2026` coaching canon overrides flow through to both live QB AI and franchise sim automatically
- All pass-play outcomes MUST go through Play Resolver (`_resolveIncompletePass` / `_resolveInterception` / `_resolveFumble`) — never inline `showCommentary` + `addStat` + `switchPossession` + `s.phase=`
- `practiceLabMode` early-returns from `doAI()` — don't add defensive logic before that check
