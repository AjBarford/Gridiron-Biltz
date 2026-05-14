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
| `types.ts` | `GamePhase` union, `Player`, `GameState`, `GameSliders`, `TextFieldId`, `WrState`, `PassCause`, `PlayState` |
| `teams.ts` | 32 NFL-inspired teams + roster name pools + jersey #s |
| `roster2026.ts` | `ROSTER_DB_2026` rated player DB + coaching canon |
| `plays.ts` | 22 offensive + 7 defensive play definitions |
| `commentary.ts` | Event-keyed phrase pools (split: overthrown / dropped_pass / broken_up / batted / incomplete / fumble) |
| `franchise.ts` | Schedule, sim engine, standings, playoffs, draft |
| `staffProfile.ts` / `staffPresets.ts` / `staffPortrait.ts` | Franchise staff identity |
| `dna.ts` | Gridiron DNA Builder (career mode) |
| `Game.tsx` | React canvas wrapper (viewport scaling, touch swipe, hidden text input) |
| `src/game/world/` | stadium, lighting, fieldWear, atmosphere, crowd (213 venues) |
| `src/game/sprites/playerSprite.ts` | Procedural 16-bit sprite renderer (cached frames) |

## Canvas Constants

`CW = 960, CH = 540` — all render/click methods MUST use these. Never the old `W=1200 / H=480`.

## Phase State Machine

`GamePhase` (in `types.ts`) drives every frame: `update(dt)` → `do*` handler · `render()` → `r*` renderer · `onMouseDown` → `check*Click`.

**Adding a new phase requires touching 5 places**: `types.ts` union, ESC blacklist (×2), camera-reset list, settings-eligible list, render router, click router. See `READ_ME_LOGIC.md`.

Abridged flow: `landing → guest_warning / favorite_team → tutorial → main_menu → play_now_sub → team_select → match_prep → settings_menu → commentary → broadcast_intro → tunnel_entrance → intro → coin_toss → kickoff → play_call → pre_snap → live → … → game_over` + all `franchise_*`, `career_*`, `practice_*` phases.

## 2026 Roster Database (`roster2026.ts`)

- `ROSTER_DB_2026[abbr]` keyed by 3-letter abbr: `{ coaching, players[] }`
- `RatedPlayer` — `num, name, pos, ovr (0-99), arch, spd/awr/thp/tha/psr/...` (missing ratings default 70)
- `CoachingStaff` — `off` (Air Raid|West Coast|Balanced|Run Heavy|Vertical Attack|RPO-focused), `def` (Blitz Heavy|Zone Coverage|Man Coverage|Hybrid), `fourthDownAggression`, `tempo`, optional HC/OC/DC detail
- Accessors: `ALL_ROSTERS_2026[]`, `getTeamRoster(abbr)`, `getDepthChart(abbr, pos)`, `getStarter(abbr, pos, injuredKeys?)`
- `lookupRatings(abbr, role, num)` in GameEngine — exact jersey# match → falls back to highest-OVR starter; result attached to live `Player.ratings`

**2026 canon overrides** (custom universe): NYG QB Dart + RB Skattebo + HC Harbaugh; TEN QB Ward + HC Saleh + OC Daboll; LVR QB Mendoza + QB2 Cousins; ATL QB Tagovailoa; MIA QB Willis; NOS QB Shough + RB Etienne; IND QB Jones; LAR WR Adams; DEN WR Waddle; CIN DL Lawrence; BAL RB Hickerson; HOU RB2 Montgomery. Tyreek Hill removed (FA).

## CPU AI (rating + coach driven)

**QB AI** (`doOffenseAI` / `doOffensePassAI`): pressure radius, time-to-throw, scramble tendency scaled by `psr/spd/awr/arch/tend[]`. Target selection biased by `coachOff` style (Vertical → deep, Air Raid → short). Throw power/accuracy jitter scaled by `thp/tha`; pressure multiplies inaccuracy. CPU QB leads receivers (`wr.x + wr.vx*t*leadFactor`), high-AWR QBs lead more accurately. If best receiver separation < 22px AND QB is mobile, sets `_qbForceScramble`.

**Playcalling**: 3 CPU branches read `ROSTER_DB_2026[abbr].coaching` — defensive picker (`def` gates formation pool), 4th-down decision (`fourthDownAggression`), offensive picker (`off` biases run/pass/depth split).

## Franchise Mode

Single-season sim. State in `FranchiseState` → `localStorage` (`gridiron_franchise_v1` v:2).

**Sim Realism** (`creditOffense()` 5 layers): per-game caps · season caps (passYds 6800 / passTD 60 / rushYds 2200 / recYds 2300) · `ratingMult(ovr)` 0.70× at 60 → 1.20× at 99 · `gameScriptMult()` (20% off-day / 70% normal / 10% breakout) · `capAdd()` soft taper near season cap. Targets historical maxes (Manning '13, Dickerson '84, Calvin '12).

**Other**: 6 slots → Era → Role (Coach/GM/Owner/Legend) → Team. Schedule 17 wks (15 in-conf + 2 cross). `simGame()` = top-22 OVR avg ± HFA ± random spread. Playoffs 7-seed/conf (wks 18-21) → champion → rookie draft. Draft 7 rounds / 224 picks; scout 5 pts/wk cap 120; CPU pick = 0.7×trueOvr + 0.3×scoutedOvr. `CANON_PROSPECTS[]` in `generateDraftClass` seeds real rookies.

**Phases**: `franchise_hub | _standings | _schedule | _results | _playoffs | _champion | _draft_lobby | _draft | _draft_class_edit | _slot_select | _new_era | _new_role | _new_team | _owner | _gm | _coach | _gameplan | _staff_choice | _staff_preset | _staff_create | _staff_summary`

## Practice Hub

Phases: `practice_setup` → game (or `minigames_menu`). 2×3 drill grid:
- **Full Scrimmage** / **Special Teams** → `startGame()` (full broadcast intro)
- **2-Min Drill** (own 25, down 3, 2:00 Q4) / **Red Zone** (opp 15, Q3) / **Situational** (3rd-Long | RZ | Goal Line | 2-Min) / **Playbook Lab** (no defense) → `startPracticeDrillDirect()` skips to `play_call`
- `s.practiceMode = true` on start; game_over returns to `practice_setup`. `s.practiceLabMode` early-returns from `doAI()`. `s.practiceSituation` holds sub-scenario
- XP mults: 2min×1.6 · situational×1.5 · redzone×1.4 · lab×1.3 · special×1.2 · scrimmage×1.0. Never affects franchise records
- **Minigames**: 2-Min Challenge wired; QB Accuracy + WR Catch Lab COMING SOON

## Hot Seat Mode

`s.sliders.hotSeatMode` toggle. When ON, franchise coach risks firing if win% falls below threshold (modulated by `lockerRoomControl`). `evaluateHotSeat(fr, on)` called at SB completion in week 21 branch.

## Broadcast / Presentation

- Phase chain: `commentary → broadcast_intro (5 scenes, ~17.5s) → tunnel_entrance (~6.5s) → intro → coin_toss → kickoff`. Click-skip from scene ≥4
- Scene 0 respects `timeOfDay` + weather; scene 4 = retro CRT scoreboard pop
- Night lighting: dark overlay + stadium light banks via `globalCompositeOperation='lighter'`
- Play clock: 25s, visible HUD; delay-of-game penalty at 0
- Per-player stats: `s.gameStats` keyed `${team}|${num}|${role}`; Box Score on B key
- Instant Replay: 90-frame ring buffer, 0.7× slow-mo — fires on TD, sack, big TFL
- Celebrations: Rakai Dance (Dart TD), Backflip Surf (Skattebo TD), Zombieland (4th-down stop)
- 3 on-field refs (wander/dodge carrier/throw flag); momentum/Heat Check meter; sideline reactions

**Tunnel Entrance** (`src/game/tunnel/`): black→light→walk→run→field. Helmet-only render for x<140 (handoff under fog). Queue = 11 home (QB → skill → OL), per-player delay `0.6 + 0.18×i`. Camera zoom 1.0→1.18→1.06 + shake at x=200. Crowd roar at `_endTunnelEntrance()`. State cleared in `initState()` + on end. Name card slides in at t=1.5s.

## Architecture Notes

- **Offense always attacks RIGHT**; camera lerp-follows ball carrier
- **Weather**: Clear/Rain/Snow/Thin Air (DEN auto-sets Thin Air; +10% kick distance)
- **Sprint** (Shift): Scramblers +45%, others +25%; stamina bar shown
- **Gap blocking**: A/B/C gaps, Smart Pass Protection (LT/RT edge, interior OL, TE, RB chip)
- **Player edits**: `playerEdits` map `abbr → role → jerseyNum → PlayerStyle`; localStorage v2
- **Viewport**: `min(95vw, calc(95vh × 960/540))` — locked 16:9

## Universal Settings Overlay

Persistent ⚙ at `x=CW-42..CW-12, y=8..36`. `_settingsAccessiblePhase(ph)` whitelists menu phases; hidden during gameplay/landing/settings_menu/pause. `render()` wraps `_renderPhase()` then `_drawGlobalSettingsButton()`. `_checkGlobalSettingsClick(mx,my)` runs at top of `onMouseDown`, stores `prevModalPhase`, switches to `settings_menu`. BACK restores `prevModalPhase`. Match-prep uses its own SETTINGS pill (gear suppressed).

## Universal Text Input System

Canvas-text-input bridge for PC/mobile/tablet (`GameEngine.ts` ~L994).

- **Engine API**: `getActiveTextField()` / `setActiveTextField(id)` / `clearActiveTextField()` / `setActiveTextFieldText(raw)` / `setHasHardwareKeyboard(b)` / `shouldShowOnScreenKeyboard()`. `TextFieldId` union in `types.ts`
- **Hidden HTML `<input>`** in `Game.tsx`: opacity 0, fontSize 16px (no iOS zoom). `syncTextField()` runs every frame AND inside every mousedown/touchstart so iOS native keyboard pops in user gesture. **No `onBlur` handler** (would break field switching on canvas tap)
- **Single-input contract** — chars + Backspace flow ONLY through `onInput`; engine keydown handles only Tab/Enter/Escape. Double-processing causes "A"→"AA"
- **Single OSK gate** — `shouldShowOnScreenKeyboard()` is the ONLY visibility gate; `_drawOSK()` and `_hitOSK()` both call it. AUTO/ON/OFF affects ONLY the canvas overlay, NEVER physical/native keyboards
- **OSK** — QWERTY canvas overlay y=318..540. Sanitization strips all except letters/space/`'`/`-`/`.`. Field max: first/last/nick=25, pron=32

## Snap-to-Endplay Mechanics (SMFE) — shipped phases

### Phase A — Play Resolver
Single source of truth for pass-play outcomes. 3 private methods on `GameEngine` above `endPlay()`: `_resolveIncompletePass(text?, cause?)` · `_resolveInterception({defender, location, userOnOffense, liveReturn, particles?})` · `_resolveFumble({carrier, recoverer, location})`. **Rule**: Any site that ends a pass play (incomplete / drop / INT / fumble) MUST call one of these — never inline `showCommentary` + `addStat` + `switchPossession` + `s.phase=`. `liveReturn=true` = tip-INT runback (stays live); `liveReturn=false` = standard pick.

### Phase B — ActivePassState envelope
`ActivePassState` in `types.ts`: `{ intendedReceiverId, qbId, targetX, targetY, releaseTime, cause }` on `s.activePassState`. Set at 3 fire sites: `throwBall()` · `doOffensePassAI()` · checkdown branch in `doOffenseAI()`. Cleared in `endPlay()` + `setupPlay()`. `PassCause`: `pending|caught|dropped|overthrown|broken_up|batted|intercepted|incomplete`. Drop site classifies cause from catch context (`isContested → broken_up`, `isDive → overthrown`, else `dropped`). Also (B): OL ↔ DL/LB hard body collision pass at end of `doBlockers()` — bodies within 14px pushed apart by mass ratio (DL boost = +40% mass), velocity damped along normal. Defenders cannot ghost through unblocked OL.

### Trench System
No-ghosting trench fight. `_passRushAdvantage(def, ol)` = `(power+finesse+speed+leverage) − (str+technique+awr+footwork)` /4 normalized; rating-mapped from existing fields (boost adds +18, accel only). 6 engagement states on `Player.rushState`: `mirror|drive|edge_win|inside_counter|disengage|stalemate`. Visible motion nudges per state — drive pushes OL back; edge_win arcs DL outside via vy; inside_counter crosses inside; disengage bursts forward. 4 pass-rush moves assigned in `setupPlay` from ratings: bull (str≥80) · swim (spd≥78 + psr≥75) · rip (psr≥80) · spin (awr≥75 + psr≥70). Stunts on `zone_blitz` + `nickel_blitz` only — `_stuntPairs` swap target lanes at t≥0.4s via `Player.stuntPartner`. Hard-collision pass still runs every frame.

### Phase C — PlayState envelope (foundation only, no consumers wired)
`PlayState` in `types.ts`: `{ playId, kind:'run'|'pass'|'screen'|'option'|'special', snapClock, ballStatus:'with_qb'|'in_air'|'with_carrier'|'loose'|'dead', primaryCarrierId, lastEvent, lastEventAt }` on `s.activePlayState`. Set in `setupPlay`, cleared in `endPlay`.

### Phase D — WR state machine + extended catch types
`WrState` union (`pre_snap|route_running|ball_tracking|contest_mode|catch_attempt|after_catch|blocking|fail_state`) on `Player.wrState`. **Single source of truth: `_updateWRStates()`** at top of `doRoutes()` every frame — never set `wrState` ad-hoc. Candidate WR (closest to landing) **requires `routeActive`** to match ball-tracking eligibility; otherwise blocking RB/TE steals the slot. **No state carry-forward** — non-airborne path explicitly resets to `route_running`. Ball-tracking movement override: `contest_mode` → +12% urgency, `catch_attempt` → lock onto exact ball position + spriteAnim cue.

**Extended catch types** in pass-resolver — added `isSideline` (-8% catchProb, "TOE-TAP CATCH!"), `isOverShoulder` (0.62 base + AWR/Deep Threat bonus, "OVER THE SHOULDER!"), `isBackShoulder` (0.58 base + AWR/Route Tech bonus, "BACK-SHOULDER!"). **Precedence**: back-shoulder MUST evaluate before generic `isContested` in BOTH probability AND VFX paths or the branch is dead code. `bestRec.wrState='fail_state'` set on drop, auto-decays next frame.

### Phase E (planned)
Separate technique/footwork rating fields (instead of awr/spd proxies); full animation blend tree per spec — see `attached_assets/`.

## Other Gameplay Polish

**Smart Receiver Targeting (User QB)** — `throwBall()` snaps target to nearest WR/TE/RB within 90px of cursor and LEADS with `receiver.vel × tFlight × leadFactor` (0.40–1.0 scaled by QB AWR). Smart-targeted throws get 15% accuracy bonus (jitter ×0.85). Falls back to raw cursor when no receiver in radius (preserves throwaways).

**Carrier Swarm Pursuit (Defense)** — At top of `doAI`, when carrier past LOS by >22px, every defender within 320px (not user-controlled) gets velocity nudge toward carrier scaled by linear urgency falloff (`d.maxSpeed × ds.speed × 0.85 × urgency`). Sits OUTSIDE per-formation switch so 30-yard breakaways are hunted by entire defense. Applies even when user controls offense.

**Run-Play Downfield Blocking** — `blockerFilter` extended on `isRunPlay` to include WR/TE/non-carrier RB. Dynamic block-target reassignment after `blockTime > 0.4s` picks each skill player's nearest non-OL defender ahead of carrier (within 70px behind, max 220px away) using `taken` set so blockers don't double-up. Sets `routeActive=false` when target found — receivers convoy the runner.

## Career Creation Wizard (6-step v3)

`career_create` phase routes by `careerCreateStep`:
0. Name (First/Last/Nick/Pron 2x2 + live preview) + Position. NEXT requires first+last
1. Physique (h/w sliders) + Archetype + optional two-way
2. Gridiron DNA Builder (PRESETS / CUSTOM tabs)
3. Team Select + adjusted-rating preview
4. Appearance (7 tabs: Identity/Skin/Face/Hair/Body/Tattoos/Gear)
5. Biography (9 cyclers) → CREATE PLAYER

Edit-from-hub jumps to Step 4 with `careerEditingExisting=true`. Generic `_drawAppRow` / `_hitAppRow` widgets fed by `_buildAppearanceCtls()` / `_buildBiographyCtls()` — same control list drives renderer + click handler so layout = hit test.

Slot data (`career.ts` v2): `appearance: AppearanceData` + `biography: BiographyData`. v1 saves auto-migrate.

## Gridiron DNA Builder (`dna.ts`)

Original archetype/attribute/progression system — no third-party IP.

- **5 pillars**: Physical / Technical / Mental / Tendencies (max 3) / Development (Slow/Normal/Star/Superstar/X-Factor → XP multipliers)
- **14 presets** filtered by position (`dual_threat_qb`, `pocket_surgeon`, `route_technician`, `pass_rush_monster`, etc.)
- **CUSTOM tab**: cyclers for frame, all pillar tiers, tendencies (toggle, cap 3), dev trait
- **Universal 65 OVR floor** — `createCareerSlot` calls `applyDNAToAttributes(bodyAttrs, dna)` then `normalizeAttrsToOvr(_, CAREER_START_OVR=65)`. DNA shapes WHERE points sit, not the ceiling. Growth earned only via dev-trait XP multipliers
- **Stale-DNA guard** — any position change clears `careerDNADraft = null` so Step 2 reseeds. Prevents QB DNA leaking onto a DE/CB

## Playbook System (offense)

`play_call` UI in `rPlayCall` + `checkPlayCallClick` with shared `playCallGeom()` helper. **8 tabs**: RUN | SHORT | MEDIUM | DEEP | SCREEN | OPTION | ★ FAV | ↻ RECENT. Scrollable list (4 visible × 46px), ▲▼ arrows. Mini diagram preview (308×184) via `drawPlayDiagram(play, x, y, w, h)`. ★ toggle in leftmost ~24px of each row → `playbookFavorites[]`. Recent pushed on user call only (cap 10, dedupe).

**Persistence**: `gridiron_playbook_prefs_v1` localStorage `{ favorites, recent }`. Validated against `PLAYS` IDs on load.

**Plays (22)**: RUN(9) Dive·IZ·Power·Draw·Counter·OZ·Toss·Jet·Stretch · SHORT(4) Slant·Hitch·Quick Out·Checkdown · MEDIUM(2) Crossing·Post · DEEP(4) Corner·4 Verts·Go·Hail Mary · SCREEN(1) HB Screen · OPTION(2) Read Option·RPO. CPU `selectCPUPlay` filters by `category`. Defensive playbook still flat 8-row; tabbed redesign planned.

## Stadium / Lighting / Atmosphere (`src/game/world/`)

Logic-only modules; thin `_renderWearOverlay` / `_renderLightingOverlay` / `_renderCrowdBandsScreen` helpers in GameEngine. **213 venues**: 32 PRO + 136 COLLEGE + 40 HS + 5 practice. `fieldWear` is 60×30 Float32 grid (turf wears 45% of grass). `_initWorldForGame()` at end of `startGame()` (practice → 5% attendance). `_registerWorldWear()` at top of `endPlay()`. **Render order**: rField → wear → rFirstDown → rWeather → rParticles → rPlayers → rRefs → rBall → crowdBands → lighting → rHUD. Closed roof forces `s.windX=0`. Planned: HFA → false-start/accuracy, shake → chaotic venues.

## Player Sprites (`src/game/sprites/playerSprite.ts`)

Procedural 16-bit sprites at runtime — no sheets, frames cached in offscreen canvases. `paletteForTeam(team, skin?, overrides?)` → 11-channel palette (number color auto-contrast). `bodyKindForRole(role)` → lean/compact/normal/wide/xwide. `SpriteAnim`: idle/run/throw/catch/tackle/dive/celebrate × 4 facings (left mirrored). **Cache key**: `palette|body|anim|frame|facing|number` (~200–500 frames). Engine sets `(p as any).spriteAnim = 'throw'` etc. for one-frame triggers. `rPlayers()` does shadow → sprite → label/SPY/ball/outline/tackled/name/stamina. `ctx.imageSmoothingEnabled = false`; canvas CSS `image-rendering: pixelated`.

## Staff Identity System (Franchise Mode)

End-to-end wizard runs after `franchise_new_role`, before `franchise_new_team`.
- Custom: `franchise_new_role → _staff_choice → _staff_preset → _staff_create → _staff_summary → _new_team`
- Existing: `_staff_choice → _new_team` (inherits coach/GM from team's `coaching`)
- March-to-October: skips wizard

**Preset Picker** (`franchise_staff_preset`): 4×3 grid filtered by `_allowedStaffRoles()`. Each card = 56×72 pixel-art portrait + label + role pills + tagline. "🛠 BUILD FROM SCRATCH" enters wizard with role-default draft. Picking a card calls `applyPresetToDraft(draft, preset)` (preserves user-typed names). 12 presets: Old-School Coach · Players' Coach · Defensive Mastermind · QB Whisperer · Innovator · Disciplinarian · Air Raid Architect · Smashmouth OC · Blitz-Crazy DC · Zone Master DC · Analytics GM · Old-Money Owner.

**Pixel-Art Portrait** (`staffPortrait.ts`): NES/Tecmo Bowl style, 32×40 grid. Layered: bg → clothing → neck (+tattoos) → head → hair (10 silhouettes × 8 colors) → eyebrows (5) → eyes (6 iris colors) → nose → mouth → facial hair (5) → accessory (none/glasses/sunglasses/visor/cap/headset).

**Wizard (5 steps)**:
0. Identity — Role · 6 free-text fields · Age (28-72) · Background · Personality · 🎲 RANDOMIZE. `staffDisplayName(p)` resolves displayName → first+last → name → '(unnamed)'. `_syncStaffName()` mirrors into legacy `d.name` so sim/AI hooks keep working
1. Appearance (2-col, 13 rows) — basics + advanced (all advanced optional; `staffAppearanceWithDefaults(a)` fills v1 saves)
2. Philosophy — Off (6) · Def (5) · Identity (5)
3. Attributes — 10 ratings ±1 + visual bars (red <70, yellow 70-84, green 85+) + live OVR + RESET FROM PRESET
4. Control Level — Full / Coach Only / Coordinator Only / Owner Only / Sim

`StaffAttributes` (10, 40-99): playCallingIQ · adaptability · leadership · playerDevelopment · scoutingAccuracy · draftStrategy · capManagement · riskManagement · lockerRoomControl · mediaHandling. `buildAttributesFor(bg, personality)` = `BACKGROUND_PRESETS` baseline + `PERSONALITY_DELTAS`.

**Persistence**: `_staffDraft` transient on engine. Committed in `checkNewTeamClick` → `fr.staffProfile`. Inherited drafts get `name` from `coaching.hc/ocName/dcName`. `FranchiseState.staffProfile` optional (old saves migrate).

**Sim/AI integration** — user `staffProfile` read by 8 hooks (CPU teams unchanged, keep `ROSTER_DB_2026[abbr].coaching`). All user-side bias gated on `abbr === TEAMS[fr.userTeamIdx]?.abbr`:

| Hook | Reads | Effect |
|------|-------|--------|
| `creditOffense` | `philosophy.off` + `playCallingIQ` | Pass/rush volume mult (air_raid +18%, run_heavy +20%) × IQ ±5% |
| `awardWeeklyScoutPoints` | `scoutingAccuracy` | Up to +50% scout points/wk |
| `signFreeAgent` | `capManagement` | Up to 20% discount on Owner-mode budget |
| `cpuPickProspect` | `draftStrategy` | Reduces noise on user team auto-picks (99→±2, 40→±6) |
| `evaluateHotSeat` | `lockerRoomControl` | Firing threshold .250–.453 |
| `selectCPUPlay` (off) | `philosophy.off` | Maps to OffensiveStyle for user team |
| Defensive playbook picker | `philosophy.def` | Maps to blitz_heavy/zone/man_press/hybrid/turnover_focused |
| `rFranchiseHub` header | `name`, `role` | Shows staff name + role label |

**Planned follow-ups**: surface `fr.fired` in `franchise_champion` ("find a new job"); wire `adaptability` into mid-game CPU adjustments; wire `playerDevelopment` into off-season XP.

## Legacy & Awards

`rFranchiseStats()` bottom strip (y≈466): **Coach of the Year** (best win% from `computeStandings()`) · **Rookie of the Year** (top rusher/receiver from `leadersByCategory()`) · **Legacy Score Lead** (passing yards leader) · **Franchise History** (last 3 seasons from `fr.history[]`).

## Product Flow

`Landing → Log In / Create Account / Guest → Favorite Team → Tutorial → Main Menu`

**Main Menu** (8 buttons): Play Now | Franchise Mode | Career Mode (coming soon) | Customization | Gridiron Legends (coming soon) | Playoff Mode (coming soon) | Practice | **Settings**

## Gotchas

- `team.primary / team.secondary / team.textColor` — NOT `color1/color2`
- Jersey numbers can repeat across positions on same team — engine keys by `${abbr}|${role}|${num}`
- All franchise/career/practice phases must be in all 5 wiring places (ESC×2, camera-reset, settings-eligible, render router, click router)
- `ROSTER_DB_2026` coaching canon flows through to live QB AI AND franchise sim automatically
- All pass-play outcomes MUST go through Play Resolver (`_resolveIncompletePass` / `_resolveInterception` / `_resolveFumble`) — never inline `showCommentary` + `addStat` + `switchPossession` + `s.phase=`
- Back-shoulder catch must be checked BEFORE generic `isContested` in BOTH probability + VFX branches
- `wrState` only ever set inside `_updateWRStates()` (single source of truth); drop site exception is `fail_state` flag, auto-decays next frame
- `practiceLabMode` early-returns from `doAI()` — don't add defensive logic before that check
- `d2()` in GameEngine returns Euclidean distance (misleading name) — never wrap in `Math.sqrt()`
