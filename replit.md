# Gridiron Blitz — Ultra Dev Guide

2D side-scrolling football. 32 NFL-inspired teams, physics gameplay, gap-blocking AI, special teams, penalties, broadcast presentation, Franchise + Career + Practice modes.

---

## Stack & Run

| | |
|---|---|
| **Frontend** | React + Vite, HTML5 Canvas (no game lib), TypeScript 5.9 |
| **Backend** | Express (`artifacts/api-server`) — auth + franchise saves |
| **Workspace** | pnpm monorepo, Node 24 |
| **Dev workflow** | `artifacts/football-game: web` (Vite on `$PORT`) |
| **Typecheck** | `pnpm --filter @workspace/football-game run typecheck` |

**Canvas constants — ALWAYS use these, never old W=1200/H=480:**
```
CW = 960   CH = 540   (pixels)
PF_X0 = field left edge   FH = field height   YARD = pixels per yard
```

---

## Key Files

| File | Lines | Purpose |
|---|---|---|
| `GameEngine.ts` | ~26k | Logic, physics, AI, render, phase FSM — everything |
| `types.ts` | — | `GamePhase`, `Player`, `GameState`, `GameSliders`, `WrState`, `PassCause`, `PlayState` |
| `career.ts` | — | Career types, `CareerAttributes`, `baseAttrForPos`, `computeCareerOvr`, save/load |
| `teams.ts` / `roster2026.ts` | — | 32 teams + `ROSTER_DB_2026` rated DB |
| `plays.ts` / `commentary.ts` | — | 22 off + 7 def plays · phrase pools |
| `franchise.ts` | — | Schedule, sim, standings, playoffs, draft, trades |
| `teamOverrides.ts` / `coachOverrides.ts` / `playerOverrides.ts` | — | localStorage customization layers |
| `dna.ts` / `staffProfile.ts` / `staffPresets.ts` / `staffPortrait.ts` | — | Career DNA + franchise staff |
| `Game.tsx` | — | React canvas wrapper (viewport, touch, hidden text input) |
| `src/game/world/` | — | Stadium, lighting, fieldWear, atmosphere, crowd (213 venues) |
| `src/game/sprites/playerSprite.ts` | — | Procedural 16-bit sprites (cached, 18 anim states) |

---

## Phase State Machine

`GamePhase` drives every frame: `update(dt)` → `do*` · `render()` → `r*` · `onMouseDown` → `check*Click`

**Adding a new phase requires touching 6 places:**
1. `types.ts` — add to `GamePhase` union
2. ESC blacklist in `handleEsc()` (×2 — one for each ESC block)
3. Camera-reset list in `resetCamera()`
4. Settings-eligible list
5. Render router in `render()`
6. Click router in `onMouseDown()`

### Full Phase Flow
```
landing → guest_warning | favorite_team → tutorial → main_menu → play_now_sub
  → team_select → match_prep → settings_menu → commentary → broadcast_intro
  → tunnel_entrance → intro → coin_toss → kickoff → play_call → pre_snap
  → live → [endplay → play_call loop] → game_over

franchise_hub | _standings | _schedule | _results | _playoffs | _champion
  | _trade | _draft_lobby | _draft | _draft_class_edit | _slot_select
  | _new_era | _new_role | _new_team | _owner | _gm | _coach | _gameplan
  | _staff_choice | _staff_preset | _staff_create | _staff_summary
  | _roster | _boxscores | _depthchart | _coaching_carousel

career_hub | _home | _pregame | _results | _practice_hub | _xp_report
  | _depth_chart | _schedule | _standings | _upgrade | _create | _slot_select
  | career_shop

practice_setup → game | minigames_menu
```

---

## Gameplay Mechanics

### Speed Knobs (4 sites — always tune together)
| Site | Effect |
|---|---|
| `BASE_SPD` table | Base max speed per position |
| `getSpeedMult()` (0.70–1.10) | Global pace slider multiplier |
| `sprintBoost` (1.28 / 1.16) | Sprint button burst |
| `boostMult` (1.22) | Rating-based secondary boost |

Formula for attribute → speed: `spdBoost = (rating - 70) / 160` (was `/250` — the `/160` divisor makes rating differences more meaningful).

### Defender Pursuit System (Run Plays)

**Swarm acceleration** (all defenders within 320px push toward carrier):
| Role | Speed mult | Behavior |
|---|---|---|
| DL | 1.08 | First responders, burst through gaps |
| LB | 0.90 | Primary run-stoppers |
| S | 0.72 | Last line, downhill approach |
| CB | 0.62 | Outside contain → angle pursuit |

**Man-coverage pursuit** (direction is via `intercept()` with reduced prediction factor):
| Role | Speed | Prediction factor | Effect |
|---|---|---|---|
| CB | 65% | 0.28 | Natural outside angle; fast RB outruns, slow one gets corralled |
| S | 76% | 0.38 | Downhill approach from depth; no magic cutoff routes |
| LB | 100% | 0.65 | Full run-stopper effort; slight angle variance |

**Design principle:** Defenders always pursue (no engagement delay). Low prediction → they chase where the carrier IS, not a perfect future intercept. Rating-based `maxSpeed` handles skill differentiation automatically.

### CB & Safety Pass Coverage IQ

Pass coverage priorities in order:
1. `ballInAir` → sprint to landing zone at full speed
2. `isRunPlay && carrier` → run pursuit (see above)
3. Has `coverTarget` → track `cov.x + 14, cov.y` at 95% speed (tight cushion)
4. No assignment → drift toward carrier at 75% speed

Safety additional logic:
- `deepThreat` scan: finds the furthest-downfield active WR/TE and overhangs 28–42px behind them (per-player variance for natural look)
- On ball-in-air: full sprint to landing zone

### WR State Machine
`WrState`: `pre_snap → route_running → ball_tracking → contest_mode → catch_attempt → after_catch → blocking → fail_state`
- **Single authority:** `_updateWRStates()` — never set `wrState` outside this function (except `fail_state` flag on drop site)
- Back-shoulder evaluation MUST come before `isContested` in both probability and VFX paths

### Pass Play Resolver
All pass outcomes route through a single resolver — **never inline** `showCommentary + addStat + switchPossession`:
- `_resolveIncompletePass` — drop, overthrown, batted, broken up
- `_resolveInterception` — INT with possession swap
- `_resolveFumble` — fumble with possession swap

`ActivePassState`: `{ intendedReceiverId, qbId, targetX, targetY, releaseTime, cause }`
`PassCause`: `pending | caught | dropped | overthrown | broken_up | batted | intercepted | incomplete`

### Trench System
6 `rushState` values, 4 pass-rush moves (bull/swim/rip/spin), stunt pairs on zone_blitz/nickel_blitz. OL↔DL hard collision every frame. LB stunt triggers: zone_blitz activates after 0.4s if DL has occupied blocker.

### Instant Replay
90-frame ring buffer. Triggered automatically on big plays. 0.7× slow-mo playback.

### Celebrations
`celebrationName`: `Rakai Dance | Backflip Surf | Zombieland | Generic`
- Dart → Rakai Dance, Skattebo → Backflip Surf
- Career players: uses `equippedCosmetics.celebration` from the Gridiron Shop
- Everyone else: Generic

### Play Clock
Pill at `x=822, y=52` — NOT centered (would overlap down/distance text). 25 seconds.

---

## Broadcast & Presentation Chain
`commentary → broadcast_intro (5 scenes) → tunnel_entrance → intro → coin_toss → kickoff`

---

## Team & Roster System

### Team Object Keys
Always `team.primary / .secondary / .textColor` — **NOT** `color1/color2`.

Jersey numbers repeat across positions — engine keys by `${abbr}|${role}|${num}`.

### 2026 Roster DB
```
ROSTER_DB_2026[abbr] = { coaching, players[] }
RatedPlayer: { num, name, pos, ovr (0-99), arch, spd/awr/thp/tha/psr/… }  (missing → 70)
CoachingStaff.off: Air Raid | West Coast | Balanced | Run Heavy | Vertical Attack | RPO-focused
CoachingStaff.def: Blitz Heavy | Zone Coverage | Man Coverage | Hybrid
CoachingStaff.tempo: Slow | Average | Fast
```
Accessors: `ALL_ROSTERS_2026[]`, `getTeamRoster`, `getDepthChart`, `getStarter(abbr,pos,injuredKeys?)`, `lookupRatings(abbr,role,num)`

**Canon overrides** (top of `roster2026.ts`): NYG=Dart/Skattebo/Harbaugh, TEN=Ward/Saleh/Daboll, LVR=Mendoza+Cousins, ATL=Tagovailoa, MIA=Willis, NOS=Shough+Etienne, IND=Jones, LAR=Adams, DEN=Waddle, CIN=Lawrence, BAL=Hickerson, HOU=Montgomery

### Offense Direction
**Offense always attacks RIGHT** (increasing X). Camera lerp-follows ball carrier.

---

## Career Mode

### Level Arc
`High School → College → Big League Football (BLF)`

HS and College use **synthetic teams** (`_careerSyntheticTeam()`), not the TEAMS array. Opponents are picked from tier-appropriate pools, never NFL teams at HS/College level.

### Career Attributes (CareerAttributes)
16 total attributes:

| Key | Name | Primary users |
|---|---|---|
| `spd` | Speed | All |
| `str` | Strength | RB, DE, LB, TE, OL |
| `awr` | Awareness | QB, S, LB, CB |
| `acc` | Accuracy / Release Spd | QB |
| `agi` | Agility | RB, WR, CB, S |
| `sta` | Stamina | All |
| `inj` | Injury resistance | All |
| `thp` | Throw Power | QB |
| `tha` | Throw Accuracy | QB |
| `cat` | Catching | WR, TE, RB |
| `rte` | Route Running | WR, TE |
| `tak` | Tackling | LB, S, DE, CB |
| `psr` | Pass Rush | DE, LB |
| `cov` | Coverage | CB, S, LB |
| `blk` | Blocking | TE, RB, OL — governs lead-block and run-block quality |
| `bsv` | Ball Security | RB, WR — fumble resistance |

`computeCareerOvr()` averages all 16 values, clamps to 40–99.

### How to Add a New Career Attribute
1. Add `myAttr: number` to `CareerAttributes` interface in `career.ts`
2. Set a base default in the `base` object inside `baseAttrForPos()`
3. Override per-position in the `switch` block
4. Add it to the relevant `POS_SLOTS` array(s) in `_getCareerUpgradeSlots()` in `GameEngine.ts`
5. Optionally wire it to gameplay (e.g., `bsv` could reduce fumble probability in `_resolveFumble`)

### Upgrade System
`career_upgrade` phase. 5 upgrade slots per position, ordered by role priority:

| Position | Slots (in order) |
|---|---|
| QB | Throw Pwr · Accuracy · Awareness · Release Spd · Speed |
| RB | Speed · Agility · Break Tckl · Juke Move · Catching |
| WR | Speed · Catching · Route Run · Juke Move · Break Tckl |
| TE | Catching · Blocking · Break Tckl · Route Run · Speed |
| DE | Strength · Pass Rush · Blk Shed · Tackle · Speed |
| LB | Tackle · Speed · Awareness · Blk Shed · Coverage |
| CB | Speed · Coverage · Agility · Ball Sec (fumbleRecovery) · Tackle |
| S | Speed · Coverage · Tackle · Ball Sec (fumbleRecovery) · Awareness |

**New wirable attributes:** `breakTackle`, `spinMove`, `jukeMove`, `fumbleRecovery`, `blockShed` — all in `CareerAttributes`, `baseAttrForPos()`, and the relevant `POS_SLOTS` in `_getCareerUpgradeSlots()`.

**Cost formula:** `baseCost(100) × 1.15^(total_points_spent)` — scales up with each purchase, caps at attribute 99.

### Gridiron Shop (career_shop)
Cosmetics only — no gameplay effect. 4 categories: Visor · Gloves · Celebration · Helmet Decal.
- 5 items per tab, shown in a 5-column card grid
- Free defaults: `visor_clear`, `gloves_team`, `cel_generic`, `decal_none`
- Buy once with coins (earned from career games) → owned forever → equip any time
- `career.cosmeticsUnlocked[]` = list of owned item IDs
- `career.equippedCosmetics` = `{ visor?, gloves?, celebration?, decal? }`
- Equipped celebration overrides in-game TD celebration animation

**To add a cosmetic item:** Add an entry to `COSMETICS_CATALOG` in `career.ts` with `{ id, name, description, category, cost, color?, emoji? }`. That's all — the shop renders it automatically.

### Player Lock (Career Games)
The career player is always controlled by the user. 6 enforcement sites:
1. `setupPlay()` — calls `_lockCareerPlayer()` after QB/RB default assignment
2. Run snap — RB control only if `career.position === 'RB'`
3. Pass completion — receiver control only for WR/TE/RB career positions
4. Interception — re-locks to `careerLockedPlayerId` after possession transfer
5. `switchDefender()` (Tab) — returns early if career defensive player is locked
6. Tap-to-switch — rejects any player other than the locked career player

When career player is off the field, `careerSimulating = true` and ghost control goes to QB (offense) or LB/S (defense). Sim overlay shows until next snap.

### Depth Chart & Snap Limits
Role: `practice_squad=4` · `third_string=10` · `backup=20` · `starter=32` · `captain=40` snaps per game.
Fatigue per snap: DL/LB/EDGE +12, QB/RB/TE/OL +10, WR/CB/S +8.
Sub trigger: fatigue ≥ 78 → 2–3 rest plays. Recovery: −7/play, −10 on possession change, −35 at halftime.

### Career Coins
Earn from `_finalizeCareerGame()`. Spend in upgrade screen or Gridiron Shop.
Formula: base 50 + win bonus 30 + objective bonus 10 each + grade bonus.

---

## Franchise Mode

State → `FranchiseState` → localStorage `gridiron_franchise_v1` (schema v:2).

### Flow
6 save slots → Era → Role (Coach/GM/Owner/Legend) → Team → 17-week schedule → Playoffs (7-seed/conf, wks 18–21).

### Simulation
`simGame()` = top-22 OVR avg ± HFA ± spread. `creditOffense()` 5 layers: per-game caps · season caps · `ratingMult(ovr)` · `gameScriptMult` · `capAdd()` soft taper.

### Trades
`franchise_trade` phase. Step 0 = 32-team picker. Step 1 = side-by-side OFFERING/WANTING panels → PROPOSE → value-delta accept/reject → swaps in `ROSTER_DB_2026` + appends to `fr.completedTrades`. `applyCompletedTrades(fr)` called idempotently at hub entry. **Auto Trade** (`sliders.autoTrade=true`): CPU offers generated each sim week, auto-accepted/rejected.

### Salary Cap
`SALARY_CAP_M = 255` ($255M/season). `computeCapHit(fr)` sums OVR-based FA salaries. `capSpaceRemaining(fr)` = 255 − hit. `signFreeAgent()` returns `'cap'` (not `false`) if user team would exceed cap — callers must handle this case. `capManagement` staff attribute discounts the effective cost by up to 20%.

### Injury Reserve (IR)
Up to 8 IR slots per team. `placeOnIR()` removes from active injuries and docks from active roster. `activateFromIR()` requires `designatedReturn=true` or `weeksRemaining=0`. `advanceIRWeek(fr)` called each new week sim.

### Hall of Fame & Season Records
`evaluateHallOfFame(fr)` checks all `fr.seasonStats` against per-position thresholds; inducted players appended to `fr.hallOfFame`. `updateSeasonRecords(fr)` tracks 9 stat categories in `fr.seasonRecords`. Career HOF uses `computeLifetimeStats(seasonStats[])` + `careerHofEligible(pos, stats)` in `career.ts`.

### Hot Seat
`sliders.hotSeatMode` — fires at week 21 SB. Threshold modulated by `lockerRoomControl` staff attribute.

### Draft
7 rounds / 224 picks. Scout 5 pts/week, cap 120.

### Staff Identity Wizard
`_staff_choice → _staff_preset → _staff_create → _staff_summary`
5 steps: Identity · Appearance · Philosophy · Attributes (10 ratings) · Control Level.
`StaffAttributes`: playCallingIQ · adaptability · leadership · playerDevelopment · scoutingAccuracy · draftStrategy · capManagement · riskManagement · lockerRoomControl · mediaHandling.

---

## Customization System

Three override layers — all applied at engine boot (`constructor`) and written to localStorage:

| Layer | Function | What it covers |
|---|---|---|
| Teams | `applyAllTeamOverridesInPlace(TEAMS)` | Names, colors, abbreviations |
| Coaches | `applyAllCoachOverridesInPlace()` | Off/def style, tempo, 4th-down aggression |
| Players | merged in `lookupRatings()` | Ratings, name, archetype |

Phases: `customization_hub → customization_team_editor | customization_coach_editor | customization_player_editor`

---

## Practice Mode

`practice_setup → game` or `minigames_menu`. 2×3 drill grid.

XP multipliers: 2min×1.6 · situational×1.5 · redzone×1.4 · lab×1.3 · special×1.2 · scrimmage×1.0.

`practiceLabMode` early-returns from `doAI()` — **don't add defensive logic before that check**.

---

## Settings Sliders (GameSliders)

| Key | Range / Values | Effect |
|---|---|---|
| `speedThreshold` | 0.70–1.10 | Global game speed (touches all 4 speed knobs) |
| `difficulty` | 1–5 | AI difficulty |
| `weatherEnabled` | bool | Rain/snow effects |
| `hotSeatMode` | bool | Franchise hot seat firings |
| `commentaryEnabled` | bool | Commentary overlay |
| `onScreenKeyboard` | bool | Mobile on-screen controls |
| `refereeGender` | M/F | Commentary referee voice |
| `useV2Engine` | bool | Physics engine version |
| `autoTrade` | bool | CPU auto-accept/reject franchise trades |

---

## Architecture Rules & Gotchas

| Rule | Why |
|---|---|
| `d2()` returns Euclidean distance directly — never wrap in `Math.sqrt()` | Misleading name; was squared-distance in an old version |
| `team.primary/.secondary/.textColor` — NOT `color1/color2` | Old color keys are gone; using them silently renders wrong colors |
| `wrState` set ONLY inside `_updateWRStates()` | Single source of truth prevents split-brain WR states |
| All pass outcomes through Play Resolver | Prevents commentary/stat/possession desync |
| `shouldShowOnScreenKeyboard()` is the ONLY OSK gate | Inline visibility checks get out of sync |
| `practiceLabMode` check at top of `doAI()` | Defensive AI runs before that check would break lab drills |
| Play clock pill at `x=822,y=52` | Centered position overlaps down/distance text |
| Jersey # + role + abbr key: `${abbr}|${role}|${num}` | Numbers repeat across positions |
| `career.level` must be checked before picking opponent | HS/College must never play NFL teams |
| HS/College teams are synthetic (not in TEAMS array) | `_careerSyntheticTeam()` builds them; never look them up in TEAMS |

---

## How to Add a New Upgrade Attribute (Step by Step)

```
1. career.ts → CareerAttributes interface
   Add:  newAttr: number;

2. career.ts → baseAttrForPos()
   Add to base object:  newAttr: 70,
   Override per position in switch where relevant.

3. career.ts → computeCareerOvr()
   No change needed — it averages Object.values(attr) automatically.

4. GameEngine.ts → _getCareerUpgradeSlots()
   Add to the relevant POS_SLOTS entry:
   { key:'newAttr', name:'DISPLAY NAME', icon:'🔥' }

5. (Optional) Wire it to gameplay logic in GameEngine.ts
   Example: bsv reduces fumble chance in _resolveFumble().
```

## How to Add a New Phase (Step by Step)

```
1. types.ts — add 'my_phase' to GamePhase union
2. GameEngine.ts → handleEsc()  — add to ESC blacklist if needed (×2)
3. GameEngine.ts → resetCamera() — add to camera-reset list if applicable
4. GameEngine.ts → render()     — add case: this.rMyPhase()
5. GameEngine.ts → onMouseDown() — add case: this.checkMyPhaseClick(mx, my)
6. Write rMyPhase() and checkMyPhaseClick() near related phase functions
```

## How to Add a New Cosmetic Item

```
1. career.ts → COSMETICS_CATALOG array
   Add: { id: 'my_item', name: 'Cool Visor', description: '...',
          category: 'visor', cost: 150, color: '#ff0000' }
   Use color for solid swatches, emoji for celebration/decal items.

2. That's it. The shop renders it automatically in the correct tab.
   To wire a new category, also add it to the TAB_CATS array in
   rCareerShop() and checkCareerShopClick().
```
