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
| `GameEngine.ts` | ~18 k lines: logic, physics, AI, render, phase FSM |
| `types.ts` | `GamePhase`, `Player`, `GameState`, `GameSliders`, `TextFieldId`, `WrState`, `PassCause`, `PlayState`, `ActivePassState` |
| `teams.ts` / `roster2026.ts` | 32 teams + `ROSTER_DB_2026` rated DB + coaching canon |
| `plays.ts` / `commentary.ts` | 22 off + 7 def plays · phrase pools split by cause |
| `franchise.ts` | Schedule, sim, standings, playoffs, draft |
| `dna.ts` / `staffProfile.ts` / `staffPresets.ts` / `staffPortrait.ts` | Career DNA + Franchise staff identity |
| `Game.tsx` | React canvas wrapper (viewport, touch swipe, hidden text input) |
| `src/game/world/` | stadium, lighting, fieldWear, atmosphere, crowd (213 venues) |
| `src/game/sprites/playerSprite.ts` | Procedural 16-bit sprites (cached frames, 18 anim states) |
| `src/game/v2/` | **Phase 1 modular engine** (parallel build, behind `useV2Engine` flag — see `v2/README.md`) |

## Phase State Machine

`GamePhase` drives every frame: `update(dt)` → `do*` · `render()` → `r*` · `onMouseDown` → `check*Click`.

**Adding a new phase = touching 5 places**: `types.ts` union, ESC blacklist (×2), camera-reset list, settings-eligible list, render router, click router.

Flow: `landing → guest_warning|favorite_team → tutorial → main_menu → play_now_sub → team_select → match_prep → settings_menu → commentary → broadcast_intro → tunnel_entrance → intro → coin_toss → kickoff → play_call → pre_snap → live → … → game_over` + all `franchise_*`, `career_*`, `practice_*`.

## 2026 Roster DB

- `ROSTER_DB_2026[abbr] = { coaching, players[] }`. `RatedPlayer`: `num, name, pos, ovr (0-99), arch, spd/awr/thp/tha/psr/...` (missing → 70).
- `CoachingStaff.off`: Air Raid|West Coast|Balanced|Run Heavy|Vertical Attack|RPO-focused. `.def`: Blitz Heavy|Zone|Man|Hybrid. Plus `fourthDownAggression`, `tempo`, optional HC/OC/DC.
- Accessors: `ALL_ROSTERS_2026[]`, `getTeamRoster`, `getDepthChart`, `getStarter(abbr,pos,injuredKeys?)`, `lookupRatings(abbr,role,num)` — exact #, falls back to highest-OVR starter.
- **Canon overrides** (custom universe): NYG QB Dart + RB Skattebo + HC Harbaugh; TEN QB Ward + HC Saleh + OC Daboll; LVR QB Mendoza + QB2 Cousins; ATL QB Tagovailoa; MIA QB Willis; NOS QB Shough + RB Etienne; IND QB Jones; LAR WR Adams; DEN WR Waddle; CIN DL Lawrence; BAL RB Hickerson; HOU RB2 Montgomery. Tyreek Hill removed (FA).

## CPU AI

- **QB** (`doOffenseAI` / `doOffensePassAI`): pressure radius, time-to-throw, scramble scaled by `psr/spd/awr/arch/tend[]`. Targets biased by `coachOff` (Vertical→deep, Air Raid→short). Throw power/jitter scaled by `thp/tha`. Leads receivers `wr.x + wr.vx*t*leadFactor` (high-AWR → more accurate). Best separation < 22px + mobile QB → `_qbForceScramble`.
- **Playcalling**: 3 branches read `ROSTER_DB_2026[abbr].coaching` — defensive picker (`def` gates pool), 4th-down (`fourthDownAggression`), offensive picker (`off` biases run/pass/depth).

## Franchise Mode

State in `FranchiseState` → localStorage `gridiron_franchise_v1` (v:2). Single-season sim.

- **Sim realism** (`creditOffense()` 5 layers): per-game caps · season caps (passYds 6800/passTD 60/rushYds 2200/recYds 2300) · `ratingMult(ovr)` 0.70× @60 → 1.20× @99 · `gameScriptMult` (20% off / 70% norm / 10% breakout) · `capAdd()` soft taper. Targets historical maxes (Manning '13, Dickerson '84, Calvin '12).
- 6 slots → Era → Role (Coach/GM/Owner/Legend) → Team. Schedule 17 wks (15 in-conf + 2 cross). `simGame()` = top-22 OVR avg ± HFA ± spread. Playoffs 7-seed/conf wks 18-21 → champion → rookie draft.
- Draft: 7 rounds / 224 picks; scout 5 pts/wk cap 120; CPU pick = `0.7×trueOvr + 0.3×scoutedOvr`. `CANON_PROSPECTS[]` seeds real rookies.
- **Phases**: `franchise_hub|_standings|_schedule|_results|_playoffs|_champion|_draft_lobby|_draft|_draft_class_edit|_slot_select|_new_era|_new_role|_new_team|_owner|_gm|_coach|_gameplan|_staff_choice|_staff_preset|_staff_create|_staff_summary`

## Practice Hub

`practice_setup` → game (or `minigames_menu`). 2×3 drill grid:
- Full Scrimmage / Special Teams → `startGame()` (full broadcast intro)
- 2-Min (own 25, down 3, 2:00 Q4) / Red Zone (opp 15, Q3) / Situational (3rd-Long|RZ|Goal Line|2-Min) / Playbook Lab (no defense) → `startPracticeDrillDirect()` skips to `play_call`
- `s.practiceMode=true`; `s.practiceLabMode` early-returns from `doAI()`. `s.practiceSituation` holds sub-scenario.
- XP mults: 2min×1.6 · situational×1.5 · redzone×1.4 · lab×1.3 · special×1.2 · scrimmage×1.0. Never affects franchise records.
- Minigames: 2-Min Challenge wired; QB Accuracy + WR Catch Lab COMING SOON.

## Hot Seat

`s.sliders.hotSeatMode` toggle. Coach risks firing if win% < threshold (modulated by `lockerRoomControl`). `evaluateHotSeat(fr,on)` at SB completion in week 21.

## Broadcast / Presentation

- Chain: `commentary → broadcast_intro (5 scenes, ~17.5s) → tunnel_entrance (~6.5s) → intro → coin_toss → kickoff`. Click-skip from scene ≥4.
- Scene 0 respects `timeOfDay` + weather; scene 4 = retro CRT scoreboard pop. Night = dark overlay + light banks via `globalCompositeOperation='lighter'`.
- Play clock 25s (visible HUD pill in down/distance bar, right side) — delay-of-game at 0.
- Stats `s.gameStats` keyed `${team}|${num}|${role}`; Box Score on B key.
- Instant Replay: 90-frame ring buffer, 0.7× slow-mo, fires on TD/sack/big TFL.
- Celebrations: Rakai Dance (Dart TD), Backflip Surf (Skattebo TD), Zombieland (4th-down stop). 3 on-field refs (wander/dodge/throw flag); momentum + Heat Check meter.
- **Tunnel** (`src/game/tunnel/`): black→light→walk→run→field. Helmet-only render for `x<140` (handoff under fog). Queue=11 home (QB→skill→OL), per-player delay `0.6+0.18×i`. Camera zoom 1.0→1.18→1.06 + shake at x=200. Crowd roar at `_endTunnelEntrance()`. State cleared in `initState()` + on end. Name card slides in at t=1.5s.

## Architecture Notes

- **Offense always attacks RIGHT**; camera lerp-follows ball carrier
- Weather: Clear/Rain/Snow/Thin Air (DEN auto-sets Thin Air; +10% kick distance)
- Sprint (Shift): Scramblers +28%, others +16%; stamina bar (retuned 2026-05 from +45/+25 to fix "speed of light" pacing)
- Gap blocking: A/B/C gaps, Smart Pass Protection (LT/RT edge, interior OL, TE, RB chip)
- Player edits: `playerEdits[abbr][role][jerseyNum] → PlayerStyle`; localStorage v2
- Viewport: `min(95vw, calc(95vh × 960/540))` — locked 16:9

## Universal Settings Overlay

Persistent ⚙ at `x=CW-42..CW-12, y=8..36`. `_settingsAccessiblePhase(ph)` whitelists menu phases; hidden during gameplay/landing/settings_menu/pause. `render()` wraps `_renderPhase()` then `_drawGlobalSettingsButton()`. `_checkGlobalSettingsClick(mx,my)` runs at top of `onMouseDown`, stores `prevModalPhase`, switches to `settings_menu`. BACK restores it. Match-prep uses its own SETTINGS pill (gear suppressed).

## Universal Text Input

Canvas-text-input bridge for PC/mobile/tablet (`GameEngine.ts` ~L994).

- Engine API: `getActiveTextField` / `setActiveTextField(id)` / `clearActiveTextField` / `setActiveTextFieldText(raw)` / `setHasHardwareKeyboard(b)` / `shouldShowOnScreenKeyboard()`. `TextFieldId` in `types.ts`.
- Hidden HTML `<input>` in `Game.tsx`: opacity 0, fontSize 16px (no iOS zoom). `syncTextField()` runs every frame AND inside every mousedown/touchstart so iOS native keyboard pops in user gesture. **No `onBlur`** (would break field switching).
- **Single-input contract** — chars + Backspace ONLY through `onInput`; engine keydown handles only Tab/Enter/Escape. Double-processing causes "A"→"AA".
- **Single OSK gate** — `shouldShowOnScreenKeyboard()` is the ONLY visibility gate (called by both `_drawOSK` and `_hitOSK`). AUTO/ON/OFF affects ONLY canvas overlay, NEVER physical/native keyboards.
- OSK QWERTY canvas overlay y=318..540. Sanitization strips all except letters/space/`'`/`-`/`.`. Field max: first/last/nick=25, pron=32.

## SMFE — Snap-to-Endplay Mechanics

**Phase A — Play Resolver.** Single source of truth for pass outcomes. 3 methods on `GameEngine`: `_resolveIncompletePass(text?,cause?)` · `_resolveInterception({defender,location,userOnOffense,liveReturn,particles?})` · `_resolveFumble({carrier,recoverer,location})`. **Any site that ends a pass play MUST call one** — never inline `showCommentary + addStat + switchPossession + s.phase=`. `liveReturn=true` = tip-INT runback.

**Phase B — `ActivePassState` envelope** `{ intendedReceiverId, qbId, targetX, targetY, releaseTime, cause }`. Set at 3 fire sites (`throwBall`, `doOffensePassAI`, checkdown branch in `doOffenseAI`); cleared in `endPlay` + `setupPlay`. `PassCause`: `pending|caught|dropped|overthrown|broken_up|batted|intercepted|incomplete`. Drop site classifies (`isContested → broken_up`, `isDive → overthrown`, else `dropped`).

**Trench System.** No-ghosting. `_passRushAdvantage(def,ol) = (power+finesse+speed+leverage − str+technique+awr+footwork)/4` normalized (boost +18, accel only). 6 `Player.rushState`: `mirror|drive|edge_win|inside_counter|disengage|stalemate` with motion nudges. 4 moves assigned in `setupPlay` from ratings: bull (str≥80) · swim (spd≥78+psr≥75) · rip (psr≥80) · spin (awr≥75+psr≥70). Stunts on `zone_blitz`/`nickel_blitz` only (`_stuntPairs` swap lanes at t≥0.4s via `Player.stuntPartner`). OL↔DL/LB hard collision pass at end of `doBlockers()` runs every frame: bodies <14px pushed apart by mass ratio (DL boost +40% mass), velocity damped along normal.

**Phase C — `PlayState` envelope** (foundation only) `{ playId, kind, snapClock, ballStatus, primaryCarrierId, lastEvent, lastEventAt }`. Set in `setupPlay`, cleared in `endPlay`.

**Phase D — WR state machine.** `WrState`: `pre_snap|route_running|ball_tracking|contest_mode|catch_attempt|after_catch|blocking|fail_state`. **Single source of truth: `_updateWRStates()`** at top of `doRoutes()`. Candidate WR (closest to landing) **requires `routeActive`** (else blocking RB/TE steals slot). **No state carry-forward** — non-airborne path resets to `route_running`. Movement override: `contest_mode` +12% urgency, `catch_attempt` locks onto ball position + spriteAnim cue.

**Extended catch types** in pass-resolver: `isSideline` (-8%, "TOE-TAP CATCH!"), `isOverShoulder` (0.62 base + AWR/Deep Threat, "OVER THE SHOULDER!"), `isBackShoulder` (0.58 base + AWR/Route Tech, "BACK-SHOULDER!"). **Back-shoulder MUST evaluate before generic `isContested`** in BOTH probability AND VFX paths or branch is dead. `bestRec.wrState='fail_state'` on drop, decays next frame.

## Other Gameplay Polish

- **Smart Receiver Targeting (User QB)** — `throwBall()` snaps to nearest WR/TE/RB within **56px** (was 90 — too greedy) of cursor and LEADS `receiver.vel × tFlight × leadFactor` (0.40-1.0 by AWR). Smart-targeted +15% accuracy (jitter ×0.85). Falls back to raw cursor when none in radius (preserves throwaways).
- **Carrier Swarm Pursuit** — top of `doAI`, when carrier past LOS by >22px, every defender within 320px (not user-controlled) gets velocity nudge toward carrier scaled by linear urgency falloff (`d.maxSpeed × ds.speed × 0.85 × urgency`). Sits OUTSIDE per-formation switch so 30-yard breakaways are hunted by entire defense.
- **Run-Play Downfield Blocking** — `blockerFilter` extended on `isRunPlay` to include WR/TE/non-carrier RB. Dynamic block-target reassignment after `blockTime > 0.4s` picks each skill player's nearest non-OL defender ahead of carrier (within 70px behind, max 220px away) using `taken` set so blockers don't double-up. Sets `routeActive=false` when target found — receivers convoy.

## Career Wizard (6-step)

`career_create` routes by `careerCreateStep`:
0. Name (First/Last/Nick/Pron 2x2 + preview) + Position. NEXT requires first+last
1. Physique (h/w) + Archetype + optional two-way
2. Gridiron DNA (PRESETS / CUSTOM)
3. Team Select + adjusted-rating preview
4. Appearance (7 tabs: Identity/Skin/Face/Hair/Body/Tattoos/Gear)
5. Biography (9 cyclers) → CREATE PLAYER

Edit-from-hub jumps to Step 4 with `careerEditingExisting=true`. Generic `_drawAppRow`/`_hitAppRow` widgets fed by `_buildAppearanceCtls`/`_buildBiographyCtls` — same control list drives renderer + click handler so layout = hit test. Slot data (`career.ts` v2): `appearance: AppearanceData` + `biography: BiographyData`. v1 saves auto-migrate.

## Gridiron DNA (`dna.ts`)

Original system, no third-party IP.
- 5 pillars: Physical / Technical / Mental / Tendencies (max 3) / Development (Slow/Normal/Star/Superstar/X-Factor → XP mults)
- 14 presets filtered by position (`dual_threat_qb`, `pocket_surgeon`, `route_technician`, `pass_rush_monster`, etc.)
- CUSTOM tab: cyclers for frame, all pillar tiers, tendencies (toggle, cap 3), dev trait
- **Universal 65 OVR floor** — `createCareerSlot` calls `applyDNAToAttributes` then `normalizeAttrsToOvr(_, 65)`. DNA shapes WHERE points sit, not the ceiling. Growth via dev-trait XP mults only.
- **Stale-DNA guard**: position change clears `careerDNADraft = null` so Step 2 reseeds (prevents QB DNA leaking onto a DE/CB).

## Playbook (offense)

`play_call` UI in `rPlayCall` + `checkPlayCallClick` with shared `playCallGeom()`. **8 tabs**: RUN | SHORT | MEDIUM | DEEP | SCREEN | OPTION | ★ FAV | ↻ RECENT. Scroll 4 visible × 46px, ▲▼. Mini diagram (308×184) via `drawPlayDiagram`. ★ in leftmost ~24px → `playbookFavorites[]`. Recent on user call only (cap 10, dedupe). Persistence: `gridiron_playbook_prefs_v1` `{favorites, recent}`, validated against `PLAYS` IDs.

**22 plays**: RUN(9) Dive·IZ·Power·Draw·Counter·OZ·Toss·Jet·Stretch · SHORT(4) Slant·Hitch·Quick Out·Checkdown · MEDIUM(2) Crossing·Post · DEEP(4) Corner·4 Verts·Go·Hail Mary · SCREEN(1) HB Screen · OPTION(2) Read Option·RPO. CPU `selectCPUPlay` filters by `category`. Defensive playbook still flat 8-row; tabbed redesign planned.

## World (`src/game/world/`)

Logic-only modules; thin `_renderWearOverlay` / `_renderLightingOverlay` / `_renderCrowdBandsScreen` helpers. **213 venues**: 32 PRO + 136 COLLEGE + 40 HS + 5 practice. `fieldWear` is 60×30 Float32 (turf wears 45% of grass). `_initWorldForGame()` at end of `startGame()` (practice → 5% attendance). `_registerWorldWear()` at top of `endPlay()`. **Render order**: rField → wear → rFirstDown → rWeather → rParticles → rPlayers → rRefs → rBall → crowdBands → lighting → rHUD. Closed roof forces `s.windX=0`.

## Player Sprites

Procedural 16-bit, no sheets, frames cached in offscreen canvases. `paletteForTeam(team,skin?,overrides?)` → 11-channel palette (number color auto-contrast). `bodyKindForRole` → lean/compact/normal/wide/xwide. **`SpriteAnim` (18 states)**: idle/run/sprint/backpedal/cut/throw/catch/tackle/dive/slide/kneel/handoff/pitch/shotgun_set/celebrate/celebrate2/celebrate3/injured × 4 facings. Cache key: `palette|body|anim|frame|facing|number`. Engine sets `p.spriteAnim='throw'` etc. for one-frame triggers (extended union in `types.ts`, no more `as any`). `rPlayers()`: shadow → sprite → label/SPY/ball/outline/tackled/name/stamina. `imageSmoothingEnabled=false`; canvas CSS `image-rendering: pixelated`.

## Staff Identity (Franchise)

Wizard runs after `franchise_new_role`, before `franchise_new_team`.
- Custom: `_new_role → _staff_choice → _staff_preset → _staff_create → _staff_summary → _new_team`
- Existing: `_staff_choice → _new_team` (inherits from team's `coaching`)
- March-to-October: skips wizard

**Preset Picker** (`franchise_staff_preset`): 4×3 grid filtered by `_allowedStaffRoles()`. Card = 56×72 portrait + label + role pills + tagline. "🛠 BUILD FROM SCRATCH" enters wizard with role-default draft. Picking → `applyPresetToDraft` (preserves user names). 12 presets: Old-School Coach · Players' Coach · Defensive Mastermind · QB Whisperer · Innovator · Disciplinarian · Air Raid Architect · Smashmouth OC · Blitz-Crazy DC · Zone Master DC · Analytics GM · Old-Money Owner.

**Portrait** (`staffPortrait.ts`): NES/Tecmo Bowl style 32×40. Layered: bg → clothing → neck (+tattoos) → head → hair (10×8 colors) → eyebrows (5) → eyes (6) → nose → mouth → facial hair (5) → accessory (none/glasses/sunglasses/visor/cap/headset).

**Wizard (5 steps)**: 0.Identity (Role · 6 free-text · Age 28-72 · Background · Personality · 🎲) — `staffDisplayName(p)` resolves displayName → first+last → name → '(unnamed)'; `_syncStaffName()` mirrors into legacy `d.name` for sim/AI · 1.Appearance (2-col, 13 rows; `staffAppearanceWithDefaults(a)` fills v1 saves) · 2.Philosophy (Off 6 · Def 5 · Identity 5) · 3.Attributes (10 ratings ±1, bars red<70/yellow 70-84/green 85+, live OVR + RESET FROM PRESET) · 4.Control Level (Full / Coach Only / Coordinator Only / Owner Only / Sim).

`StaffAttributes` (10, range 40-99): playCallingIQ · adaptability · leadership · playerDevelopment · scoutingAccuracy · draftStrategy · capManagement · riskManagement · lockerRoomControl · mediaHandling. `buildAttributesFor(bg,personality)` = `BACKGROUND_PRESETS` baseline + `PERSONALITY_DELTAS`.

Persistence: `_staffDraft` transient on engine; committed in `checkNewTeamClick` → `fr.staffProfile`. Inherited drafts get `name` from `coaching.hc/ocName/dcName`. `FranchiseState.staffProfile` optional (old saves migrate).

**Sim/AI integration** — user `staffProfile` read by 8 hooks (CPU teams unchanged, keep `ROSTER_DB_2026[abbr].coaching`). All user-side bias gated on `abbr === TEAMS[fr.userTeamIdx]?.abbr`:

| Hook | Reads | Effect |
|---|---|---|
| `creditOffense` | `philosophy.off` + `playCallingIQ` | air_raid +18%, run_heavy +20% × IQ ±5% |
| `awardWeeklyScoutPoints` | `scoutingAccuracy` | up to +50% pts/wk |
| `signFreeAgent` | `capManagement` | up to 20% discount (Owner mode) |
| `cpuPickProspect` | `draftStrategy` | noise on user auto-picks (99→±2, 40→±6) |
| `evaluateHotSeat` | `lockerRoomControl` | firing threshold .250–.453 |
| `selectCPUPlay` (off) | `philosophy.off` | maps to OffensiveStyle |
| Defensive playbook picker | `philosophy.def` | maps to blitz_heavy/zone/man_press/hybrid/turnover_focused |
| `rFranchiseHub` header | `name`, `role` | shows staff name + role label |

## Awards

`rFranchiseStats()` bottom strip (y≈466): Coach of the Year (best win% from `computeStandings`) · Rookie of the Year (top rusher/receiver from `leadersByCategory`) · Legacy Score Lead (passing yards leader) · Franchise History (last 3 seasons from `fr.history[]`).

## Product Flow

`Landing → Log In / Create Account / Guest → Favorite Team → Tutorial → Main Menu`

Main Menu (8): Play Now | Franchise | Career (coming soon) | Customization | Gridiron Legends (coming soon) | Playoff Mode (coming soon) | Practice | Settings.

## v2 Engine (Phase 1 Foundation)

Parallel modular engine in `src/game/v2/`. Gated behind `sliders.useV2Engine` (default false; not yet wired in `Game.tsx`). Modules: `state-machine` · `events` (typed bus) · `input` (keyboard + Xbox/PS5 gamepad, canvas-relative aim) · `physics` (AABB + accel-limited integrator + ball-Z parabolic) · `collision-layers` (bitmask matrix, defenders cannot ghost OL) · `behavior-tree` (Sequence/Selector/Parallel/Inverter/Action/Condition) · `animation-controller` (velocity → SpriteAnim resolver) · `engine` (input → AI → physics → collision → render). Full architecture + bug map + Phase 1 plan in `src/game/v2/README.md`.

## Gotchas

- `team.primary / .secondary / .textColor` — NOT `color1/color2`
- Jersey #s repeat across positions on same team — engine keys by `${abbr}|${role}|${num}`
- All franchise/career/practice phases need all 5 wiring places (ESC×2, camera-reset, settings-eligible, render router, click router)
- `ROSTER_DB_2026` coaching canon flows to live QB AI AND franchise sim automatically
- All pass-play outcomes MUST go through Play Resolver — never inline `showCommentary + addStat + switchPossession + s.phase=`
- Back-shoulder catch must check BEFORE generic `isContested` in BOTH probability + VFX
- `wrState` only set inside `_updateWRStates()` (single source); drop site exception is `fail_state` flag, decays next frame
- `practiceLabMode` early-returns from `doAI()` — don't add defensive logic before that check
- `d2()` returns Euclidean distance directly (misleading name) — never wrap in `Math.sqrt()`
- Play clock pill lives in down/distance bar at `x=822,y=52` (NOT centered — would overlap "& 10 · OWN 25" text)
- **Speed knobs (4 sites, all in `GameEngine.ts`)**: `BASE_SPD` table (~L173) sets px/s per role · `getSpeedMult()` (~L1348) reads `speedThreshold` slider, range 0.70-1.10 (default 0.90 — slider is a *threshold*, not a global accel) · `sprintBoost` (~L4727) `1.28` Scrambler / `1.16` other · `boostMult` (~L4739) `1.22` Power Boost. Touch all four together when retuning pace — they multiply.
