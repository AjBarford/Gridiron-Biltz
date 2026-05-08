# Gridiron Blitz

A 2D side-scrolling American Football game playable in the browser, featuring 32 NFL-inspired teams, physics-based gameplay, gap-blocking AI, special teams, penalties, sideline reactions, smart CPU coordinator, and a TV-style scoreboard.

## Run & Operate

- Workflow: `artifacts/football-game: web` — Vite dev server on port 23691
- `pnpm --filter @workspace/football-game run dev` — run locally (port from env)
- No backend, no DB required — pure frontend game

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- React + Vite (artifact: `artifacts/football-game`)
- HTML5 Canvas — all game rendering (no external game libraries)

## Where things live

- `artifacts/football-game/src/game/GameEngine.ts` — main game engine (~2550 lines): all logic, physics, AI, rendering
- `artifacts/football-game/src/game/types.ts` — TypeScript interfaces (Player, GameState, GameSliders, etc.)
- `artifacts/football-game/src/game/teams.ts` — 32 NFL-inspired teams + per-team `roster` data (jersey #, name, optional PlayerStyle) for 2026 simulation rosters. Lightweight name-pool source kept in sync with the deeper `roster2026.ts` database.
- `artifacts/football-game/src/game/roster2026.ts` — full 2026 roster database (`ROSTER_DB_2026`): ~25 rated players per team across all 32 teams (QB/RB/WR/TE/OL/DL/LB/CB/S/K/P), 0–99 ratings, archetypes, AI tendencies + per-team `CoachingStaff` (offensive/defensive style, 4th-down aggression, tempo). Now actively consumed by `GameEngine` for QB AI (see "Rating-Driven QB AI" section); also intended for future Franchise/Season/sim/draft/depth-chart/auto-sub layers. `teams.ts` `roster` is still the primary source for jersey #s + display names.
- `artifacts/football-game/src/game/plays.ts` — 13 offensive + 7 defensive play definitions
- `artifacts/football-game/src/game/commentary.ts` — 8 event types × 7+ unique phrases
- `artifacts/football-game/src/pages/Game.tsx` — React canvas wrapper (stable, rarely changes)

## Primetime Broadcast (new)

- **Phase chain**: `commentary → broadcast_intro → intro → coin_toss → kickoff`. The new `broadcast_intro` phase is a 4-scene state machine driven by `s.broadcastScene` (0 = stadium exterior with city silhouette + lit pylons + stadium name from `getStadiumName(team)`, 1 = pulsing "TONIGHT'S PRIMETIME MATCHUP" title card, 2 = diagonal-split AWAY vs HOME card, 3 = 2×3 grid of player spotlight cards pulled from `team.roster.QB/RB/WR[0]` with deterministic season stat lines seeded by jersey #). Click advances scenes; SPACE/ENTER skips straight to the tunnel intro.
- **Night mode lighting** (`rField` when `timeOfDay === 'Night'`): dark `rgba(0,0,28,0.60)` overlay + 4 corner stadium light banks rendered as radial gradients with `globalCompositeOperation='lighter'` (slight flicker via `sidelineAnimT`), plus 3 sweeping field-wash ellipses.
- **Play clock** (`s.playClock`, init 25): ticks down in `doPreSnap`; visible HUD in `rPlayClock` (under the scoreboard, turns red ≤5s). Auto-snap at 0.6s always beats it, but a stalled state will fire **delay of game** (-5 yds, flag thrown by nearest ref). Reset to 25 in `setupPlay` and `endPlay`.
- **Per-player stat tracking** (`s.gameStats: Record<string, PlayerStatLine>`, keyed `${team}|${num}|${role}`): accrued in `endPlay` via the `addStat(player, key, val)` helper. Sacks credit ONLY the defender (not a QB rushAtt) — the `isSack = isPass && carrier.role==='QB'` branch is checked first. INT credits (defender + QB passInt/passAtt) happen in `doBallInAir` BEFORE `switchPossession()` so team attribution is correct.
- **Scorebook overlay** (B key): `rStatsOverlay` renders a full-screen broadcast scorebook with both teams' Passing/Rushing/Receiving/Defense tables. Toggle gated to gameplay phases only.
- **Injury notification**: ~2% chance per tackle on a non-QB carrier triggers `s.playerOutText` banner (4.5s) and adds the player to `injuredOut: Set<string>` (keyed `${team}|${role}|${num}`).
- **Pause blacklist** updated to include `broadcast_intro`.

## 2026 Roster Database (`roster2026.ts`)

- **`ROSTER_DB_2026: Record<abbr, TeamRoster2026>`** — keyed by 3-letter team abbr; each entry has `{ abbr, team, coaching, players[] }`.
- **`RatedPlayer`** — `num`, `name`, `pos` (granular: `QB/RB/WR/TE/LT/LG/C/RG/RT/LE/DT/RE/MLB/OLB/CB/FS/SS/K/P`), `ovr` (0-99), `arch`, plus optional 0-99 ratings: `spd, acc, agi, str, awr, thp, tha, cat, rte, tak, psr, cov, sta, inj`. Undefined ratings should be treated as 70 (league avg) by consumers. Optional `tend[]` array of short AI tags.
- **Archetypes**: QB → `Scrambler | Field General | Gunslinger | Mobile Passer`; RB → `Power | Elusive | Receiving`; WR → `Deep Threat | Route Technician | Possession`; TE → `Vertical | Blocking | Receiving`; OL → `Pass Protector | Run Blocker | Athletic`; DEF → `Pass Rusher | Run Stopper | Ball Hawk | Hybrid`; ST → `Power Leg | Accuracy | Directional`.
- **Tendencies** (free-form short tags): `scramble_often, pocket_passer, aggressive_deep, check_down, play_action, rpo_run, off_platform, quick_release, escape_pressure, safe_decisions, break_tackles, cutback, pass_catcher, patient_runner, home_run_hitter, pass_block, contested_catch, yac_threat, deep_threat, crisp_routes, red_zone_target, block_tight, pull_blocker, reach_block, anchor, edge_speed, bull_rush, spy_qb, gap_shoot, two_gap, blitz_threat, press_man, zone_drop, jump_routes, big_hitter`.
- **`CoachingStaff`**: required core `hc, off (Air Raid|West Coast|Balanced|Run Heavy|Vertical Attack|RPO-focused), def (Blitz Heavy|Zone Coverage|Man Coverage|Hybrid), fourthDownAggression (0-100), tempo (Fast|Average|Slow), notes?` plus optional expanded fields `hcType (Offensive-minded|Defensive-minded|Balanced|Aggressive|Conservative), hcAggressiveness, clockMgmt, riskTolerance, playerDevelopment, gameAdjustment, ocName, ocAggressiveness, dcName, dcAggressiveness` (all 0-99). Optional fields default to derivations of the legacy ones so the existing 32 entries don't need rewriting. Most aggressive on 4th down (post-canon): **DET 96, NYG 90, PHI 92, BAL 88**; most conservative: **NEP/CAP 64, TEN 66**.
- **`COACHING_CANON_2026`** (custom-universe overrides applied at module load via `_applyCoachingCanon()`): **NYG HC = John Harbaugh** (Defensive-minded, 4thAggr 90), **TEN HC = Robert Saleh** (Defensive-minded, 4thAggr 66) + **TEN OC = Brian Daboll** (Air Raid, ocAggr 88), **TEN DC = Saleh** (Hybrid). All other 30 teams keep their original coaching block. `ALL_ROSTERS_2026` reflects canon since it shares object refs with `ROSTER_DB_2026`.
- **Custom 2026 canon honored** (overrides real-world rosters): NYG QB1 J. Dart + RB1 C. Skattebo (Etienne moved to NOS); TEN QB1 C. Ward + WRs W. Robinson #7 + C. Tate #8; LVR QB1 F. Mendoza + QB2 K. Cousins; LAR WR D. Adams; CIN DL D. Lawrence; BAL RB T. Hickerson #33; IND QB D. Jones; NOS QB1 T. Shough + RB T. Etienne; DEN WR J. Waddle; ATL QB T. Tagovailoa; MIA QB1 M. Willis (Tagovailoa QB2); Tyreek Hill removed (free agent).
- **Accessors**: `ALL_ROSTERS_2026[]` (stable order array), `getTeamRoster(abbr)`, `getDepthChart(abbr, pos)` (returns players at that position sorted by `ovr` desc), `getStarter(abbr, pos, injuredKeys?)` (skips players whose `${abbr}|${pos}|${num}` key is in the set — used for injury auto-sub).
- **Wiring note**: `GameEngine` now reads from `ROSTER_DB_2026` at `setupPlay` via `lookupRatings(abbr, role, jerseyNum)` (prefers exact jersey# at a matching `Position`, falls back to highest-OVR starter at the role using `roleMatchesPos`). Each `Player` carries an optional `ratings?: RatedPlayer` snapshot; QBs additionally carry `coachOff / coachTempo / coachAggr`. A small `spdBoost` (`1 + (spd-70)/250`) nudges `maxSpeed` per-player so faster guys are actually faster. The `teams.ts` `roster` data is still the source for player names/numbers/styles in `mk()`; the rating lookup layers ratings on top.
- **Gotcha**: jersey numbers can repeat across positions on the same team (e.g. PHI #62 LG L. Johnson + #62 C C. Jurgens; SEA #7 RB K. Walker III + #7 QB D. Lock). This is fine because the engine keys by `${abbr}|${role}|${num}`. Don't dedupe by `num` alone.

## Rating-Driven QB AI

The CPU QB now reads its `ratings` snapshot + attached coaching context to make live decisions. Implemented in `doOffenseAI` (pressure response) and `doOffensePassAI` (target selection + accuracy). All knobs scale smoothly so league-average filler (no DB hit) still plays sanely.

- **Pressure radius** = `14 + psr/100 * 16` px → high-pocket-presence QBs sense pressure earlier.
- **Time-to-throw** baseline 2.2s, modified by `coachOff` (Air Raid/West Coast 1.85s, Vertical Attack 3.05s, Run Heavy 2.55s, Balanced 2.20s), `coachTempo` (Fast -0.20s / Slow +0.25s), and awareness (`+(75-awr)/120`).
- **Scramble vs checkdown under pressure**: base `scrambleTend` from arch (Scrambler .65, Mobile .55, Field General .22, Gunslinger .18) + tendencies (`scramble_often +0.15`, `escape_pressure +0.10`, `pocket_passer -0.20`) + `(spd-70)/200` + style. Checkdown chance = `(1-scrambleTend) * 0.75` modified by situation (`*0.35` desperate-trailing, `*1.30` closing-out, `*0.50` 4th down, `*0.85` long yardage; `+0.18` for FG / `safe_decisions` / `check_down`).
- **Target selection** (`doOffensePassAI`): preferred depth = short/mid/deep determined by `down`/`distance`/score+clock, then biased by coaching (`Vertical Attack` & Gunslinger & `aggressive_deep` push deeper; `West Coast`/`Air Raid` & FG & `quick_release`/`check_down` pull shorter). Each eligible WR/TE/RB scored by `-|dist - depthIdeal| + sep * sepWeight` where `sepWeight = 0.6` for Gunslingers (force throws), else `1.2 + (awr-70)/100` (smart QBs prioritize open guys).
- **Throw power**: `PASS_SPD * (0.85 + (thp-70)/180 + cannonBoost)` → thp 70 = 1.0×, thp 99 ≈ 1.16×, plus +0.10 if `style==='Cannon Arm'`. Same formula in user-controlled `throwBall`.
- **Accuracy**: depth-scaled jitter `(100 - tha) * depthMult + sliderInacc` where `depthMult` = 0.20 short / 0.40 mid / 0.65 deep. Pressure penalty: `*= 1.15 + (80-awr)/100` if any defender within 30px. FG / `safe_decisions` tightens *= 0.85. Floor 2.
- **Situation flags** computed inline: `desperate = q4 && diff <= -7`, `closingOut = q4 && diff >= 8`.

## Coach-Aware CPU Playcalling

Three CPU decision points now read `ROSTER_DB_2026[abbr]?.coaching` directly:

- **CPU defensive picker** (`setupPlay`, ~line 1064, when user is on offense, no override yet, and `consecutiveRunGains < 3`): pool gated by `dCoach.def` — Blitz Heavy → `zone_blitz / nickel_blitz / engage_8`; Zone Coverage → `cover_3 / quarter / zone_blitz`; Man Coverage → `man_coverage / nickel_blitz`; Hybrid/unknown → all formations except `goal_line`. Long-yardage (`distance >= 8`) still forces a coverage-heavy pool regardless of style. The 3-consecutive-runs override and `goal_line` short-yardage still take priority.
- **CPU 4th-down decision** (`doPlayCall`, ~line 2087): replaces the old fixed `Math.random() < 0.55` PUNT/FG branch. `goChance = aggr/100` then modified — `*0.45` if `distance ≥ 5`, `*1.30` if `distance ≤ 2`, raised to ≥0.85 if late+desperate (Q4 & down ≥7), `*0.40` if late+closing-out (Q4 & up ≥7), clamped `[0.05, 0.97]`. Roll happens twice (once for FG, once for punt) so a high-aggression coach genuinely goes for it.
- **CPU offensive picker** (`selectCPUPlay`, ~line 6358): early-down balanced pool now branches on `oCoach.off` — Air Raid favors short+deep passes, Vertical Attack favors deep, West Coast favors short+runs, Run Heavy favors inside+outside runs, RPO-focused favors the `rpo` play + short passes, Balanced is the legacy 2:1 run/pass mix. The 3rd-and-long pass branch also biases short vs deep by style. Goal-line / Hail Mary / clock-killing branches unchanged.

## Rookie Draft (Franchise)

Full 7-round (224-pick) rookie draft. Module: `franchise.ts` (~370 lines appended after `phaseLabel`). New phases in `GameEngine.ts`: `franchise_draft_lobby | franchise_draft | franchise_draft_class_edit` (added to all 6 blacklist sites + render router + click router + update switch).

- **`Prospect`** — id, name, pos, age, college, hometown, arch, `trueOvr` (hidden), `scoutedOvr` (public estimate), `scoutGrade` (0-100), `trueRatings`, `pickedBy?`, `pickNum?`.
- **`DraftClass`** — `year`, 224 `prospects[]`, `draftOrder[]` (length 224), `pickIdx`, `scoutPoints`, `completed`. Optional on `FranchiseState` (`fr.draftClass?`); save format stays `v: 2`. Lazy-init in `enterFranchiseMode` for old saves; eagerly init in hub `reset` so SCOUT button shows immediately.
- **`generateDraftClass(year)`** — 224 prospects via weighted positional distribution (POS_WEIGHTS). `rollTrueOvr(idx)` tiers: pick<6 → 89-95, <24 → 83-90, <60 → 78-85, <110 → 72-80, <170 → 66-74, else 58-68. `rollTrueRatings(pos, ovr)` jitters per-position relevant attrs. Sorted by trueOvr desc.
- **`computeDraftOrder(fr)`** — non-playoff teams worst→best from sorted standings, then WC losers, DIV losers, CC losers, SB loser, SB winner last. Repeated 7x = 224 entries. Built when entering draft post-SB (in `checkFranchiseModalClick` champion path + hub `draft` action).
- **Scouting** — User earns 5 scout points per week (in `finishFranchiseGame` and `simEntireWeek` after week advance, capped at 120). `scoutProspect(dc, id, 5)` → +25 grade, `scoutedOvr` linearly interpolates toward `trueOvr` (`t = grade/100`). UI shows `78±8` style wobble that narrows as grade rises.
- **`cpuPickProspect(teamIdx, dc, fr)`** — CPU sees `0.3*scouted + 0.7*true` (better info than user). Picks from top-12 by CPU view, scored = `cpuView + needScore*0.55 + rand*4`. `teamNeedScore` = `95 - max OVR at pos` (counting roster + signings).
- **`makePick(fr, dc, prospect, teamIdx)`** — sets pickedBy/pickNum, generates unique jersey (random retry → deterministic 1..99 fallback), pushes a `RatedPlayer` (with `prospect.trueRatings`) into `fr.signings[abbr]` so they immediately count for `teamRating()` and future seasons. Bumps `pickIdx`; sets `completed` at 224.
- **Draft trigger** — Champion screen click in `checkFranchiseModalClick` routes to `franchise_draft_lobby` if `draftClass && !completed` (instead of main_menu). Hub button `draft` shows "🎓 ENTER ROOKIE DRAFT" post-SB / "🎓 SCOUT PROSPECTS" pre-SB / "🎓 RESUME DRAFT" mid-draft.
- **`tickDraft(dt)`** in update loop — counts down `draftStageTimer` (1.4s after each pick = on-stage celebration). Once stage clears, if CPU is on the clock, throttles auto-picks to one per 0.9s.
- **UI**:
  - **Lobby** (`rFranchiseDraftLobby`): top-50 board sorted by scoutedOvr, per-row SCOUT (-5) button + scout grade bar. EDIT CUSTOM CLASS button (top-right) → editor. START DRAFT button (bottom-center, only post-SB).
  - **Live draft** (`rFranchiseDraft`): header with current pick / round / on-the-clock team chip (gold "⏰ YOU'RE UP" if user). Left = best-available board with DRAFT button per row (only when user on clock + stage timer 0). Right = recent picks panel (last 14). On-stage overlay = team-color stage gradient + walking-in stick figure with jersey #, "WITH THE #N PICK..." headline, prospect name/pos/college/OVR, tiered reaction text (>=88 elite, >=80 solid, else upside).
  - **Editor** (`rFranchiseDraftEdit`): list of undrafted prospects sorted by trueOvr. Per-row: ◀POS▶ cycle, OVR −/+, ↻ARCH randomize, 🎲NAME randomize. All edits saved on click.
- **Transient state** (private fields, NOT persisted): `draftScroll`, `draftSelectedProspectId`, `draftStageTimer`, `draftLastPick`, `draftCpuTimer`, `draftEditCursor`.
- **Gotcha**: `Position` and `Archetype` types must be imported from `roster2026` (existing import block at top of GameEngine.ts has both — don't duplicate).

## Franchise Mode

Single-season league simulation playable from the **Franchise Mode** main-menu button. Saved to `localStorage` (`gridiron_franchise_v1`).

- **Pure module**: `artifacts/football-game/src/game/franchise.ts` (~510 lines, no canvas/React deps).
  - 8 divisions × 4 teams derived from `TEAMS` array order: `divIdxOf(i)=floor(i/4)`, `confIdxOf(i)=floor(i/16)` (AFC=0..15, NFC=16..31).
  - `generateSchedule()` — 17 weeks: 15 in-conference round-robin (circle method) + 2 weeks of random cross-conf pairings (each team plays 2 cross-conf games).
  - `simGame(home,away)` — `teamRating()` = top-22 OVR avg of `ROSTER_DB_2026[abbr].players` + small coach bump (`gameAdjustment`, `hcAggressiveness`); home-field +2.5; ±13 spread for upsets; 85% chance ties get bumped by FG to higher-rated team.
  - `simWeek(fr, week, skipUserTeamIdx)` — sims unplayed games; pass user idx to leave their game for them.
  - `recordUserResult(fr, week, userIdx, userIsHome, userScore, oppScore)` — folds user's final score into the schedule.
  - **Standings & tiebreakers** (`computeStandings` → `sortByStandings`): Win% → divW% → confW% → point differential.
  - **7-seed playoffs per conference** (`computeSeeds`): 4 div winners + 3 wild cards. WC matchups = 2v7, 3v6, 4v5 (seed 1 byes). Higher seed always at home. Builders: `buildWildCardRound` (week 18) → `buildDivisionalRound` (19) → `buildConferenceRound` (20) → `buildSuperBowl` (21). Playoff sims **cannot tie** — `simPlayoffWeek` bumps the higher-rated team by 3.
  - Lifecycle: `createFranchise(userIdx, season=2026)` / `saveFranchise` / `loadFranchise` / `clearFranchise`. Save format: `v: 1` (bump to drop old saves).
  - Helpers: `userMatchupForWeek`, `userRecord` ("9-7" / "9-7-1"), `userMadePlayoffs`, `phaseLabel(week)`, `pushFeed` (cap 8, newest first).

- **GameEngine wiring** (all in `GameEngine.ts`, ~600 lines appended at end of class under `// FRANCHISE MODE`):
  - **State** (`GameState`): `franchise: FranchiseState | null`, `franchiseActiveGame: boolean`, `franchiseSimResults: Matchup[]` — all init `null/false/[]` in `initState()`.
  - **Phases** (`GamePhase` union): `franchise_hub | franchise_standings | franchise_schedule | franchise_results | franchise_playoffs | franchise_champion`. Added to ESC pause blacklist (both keydown handler + pause-button click), camera-reset list, phase update switch (no-op cases), and phase render router.
  - **Main menu wire** (`checkMainMenuClick`): `id === 'franchise'` calls `enterFranchiseMode()` (loads existing save or creates new one for favorite team / team 13 for guests) instead of falling through to COMING SOON.
  - **Hub UI** (`rFranchiseHub` + `checkFranchiseHubClick`): user team panel + this-week opponent + action button column (Play / Sim Week / Standings / Schedule / Last Results / Playoff Bracket (week≥18) / New Franchise) + 5-item feed strip + QUIT (top-right).
  - **Game integration**:
    - `startFranchiseGame()` — auto-sims rest of week, sets `homeTeam`/`awayTeam` from matchup, sets `controlledTeam` to home/away, sets `franchiseActiveGame=true`, routes to `match_prep` (existing flow handles weather/sliders → kickoff → game).
    - **`game_over` click intercept** (in `onMouseDown`): if `franchiseActiveGame && franchise`, calls `finishFranchiseGame()` instead of `initState()` — records score, advances week (week 17 → builds WC bracket, sets week=18), in playoffs calls `advancePlayoffsIfReady()` after each round, returns to hub. Super Bowl completion sets `champion`/`runnerUp` and routes to `franchise_champion` screen.
  - **Sim Week** action — `simEntireWeek()` then advances week the same way; jumps to `franchise_results` modal.
  - **Modal screens**: `rFranchiseStandings` (8 divisions in 2×4 grid, user team highlighted gold), `rFranchiseSchedule` (user's 17-game slate in 2 columns with W/L color), `rFranchiseResults` (last simmed week's scores), `rFranchisePlayoffs` (4-column bracket), `rFranchiseChampion` (full-screen team-colored champion card). All dismissable with any click via `checkFranchiseModalClick`.

- **Gotchas**:
  - When adding a new menu/non-gameplay phase, remember to update **all 4** phase blacklists (ESC keydown, pause button click, camera reset, render router) — franchise phases already in.
  - Franchise sim engine reads `ROSTER_DB_2026[abbr]` so coaching canon overrides (NYG=Harbaugh, TEN=Saleh/Daboll) flow through to sim results automatically.
  - `team.primary` / `team.secondary` (NOT `color1`/`color2`) for team color rendering — `NFLTeam` interface uses `primary: string; secondary: string; textColor: string`.

## Architecture decisions

- All game logic in a single `GameEngine` class with phase-based state machine
- Phases: `landing → guest_warning (guest) | favorite_team → tutorial → main_menu → play_now_sub → team_select → match_prep → sliders/player_customize → commentary → intro → coin_toss → kickoff → play_call → pre_snap → live → pass_mode → ball_in_air → tackle_anim → (replay if TD/sack) → result → touchdown/turnover → kickoff → …` + `kick_meter`
- Canvas coordinate system: field 1200×480px, offense always attacks RIGHT
- Camera smoothly follows ball carrier with lerp; zooms out (0.80×) on long passes; screen shake on tackles
- Pass aiming via mouse: hold LMB → pass_mode with parabolic trajectory arc shown as dots
- AI uses intercept-angle pursuit scaled by difficulty + aiPassRush slider. MLB #54 is user-controlled on defense (Tab switches)
- Weather affects friction: Clear=0.80, Rain=0.87, Snow=0.90, Thin Air=0.78 (lower=less drag, ball/runners glide more at altitude)
- Denver auto-sets weather to **Thin Air** when selected as home or away. Thin Air gives +10% kick distance (matches Mile High); Snow/Rain/Thin Air also adds wind-shake to the FG meter visual
- Sprint: Shift key — Scramblers +45% speed, others +25%; drains stamina bar shown above player
- Tank tackle break: 30% base + up to 25% momentum bonus (speed/maxSpeed ratio) = max 55% at full speed
- Gap-based blocking: A/B/C gaps on OL; climbs to LBs (second level) after 2s. **Gap Locking**: pass plays = 2.5s window, run plays = 4.0s window (+1.5s)
- **Smart Pass Protection**: on pass plays, LT covers top-side rushers, RT covers bottom-side rushers (re-assigned every frame). Interior OL each pick the closest unblocked DL/LB. TE provides edge protection. RB without a route chips the first unblocked blitzer. All blockers hold a pocket wall when no immediate threat is close.
- Engagement physics: engaged defenders slowed 0.48× (was 0.55×); RB engages at 28px / approaches at 90px; OL approaches at 58px
- 2026 Roster system: `nextRosterEntry(team,role)` pulls from `team.roster[role]` (number, name, optional style); falls back to default name pool. Rosters auto-apply player styles (e.g. J. Allen Cannon Arm, M. Parsons Tank, S. Darnold Cannon Arm)
- AI defenders approach run plays from angled pursuit paths (not straight beeline) to give carrier running lanes
- Defenders wait 1.5s before pursuing on run plays; CPU auto-snaps after 2s when user on defense
- Player names drawn above each player using initials pool per role (e.g. "J. Allen", "C. McCaffrey")
- Sliders: speedThreshold maps to [0.75,1.25]× speed mult; aiPassRush scales DL/LB pursuit 0.6–1.4×
- **Momentum + Heat Check**: each team has a 0–100 momentum meter (rendered under the scoreboard). Big plays (TD +50, 20+ yds +30, 12+ yds +18, 6+ yds +8) and signature carriers (J. Dart / C. Skattebo / C. Ward) fill it. At 100 → meter resets, team enters **Heat Check** (+5% top speed via `mk()` heatBoost; 30s safety cap; cleared on possession change). Pulsing orange banner across top of HUD when active.
- **Refs on field**: 3 zebra-striped officials lazy-spawned on first gameplay frame (`spawnRefs`/`updateRefs`/`rRefs`). They drift to wandering targets, dodge the ball carrier (60px push radius), and toss a yellow flag (`throwFlagFromNearestRef`) when `checkPenalty` returns a violation.
- **Signature celebrations** (`drawCelebration` rendered on top of TD/turnover overlays):
  - **Rakai Dance** — J. Dart TD: side-to-side sway + arms-up figure
  - **Backflip Surf** — C. Skattebo TD: full-rotation backflip → surf pose
  - **Generic** — any other carrier: jumping figure
  - **Zombieland** — 4th-down stop: 5-figure shuffling line, arms outstretched, fires for the *defense* on turnover-on-downs
- **Per-team / per-player customization** (`playerEdits` map) keyed by `team.abbr → role → jersey#` → PlayerStyle (use `abbr` not `city` because NYG/NYJ share city; layered by role because jersey numbers can repeat across positions). Persisted to `localStorage` (`gridiron_player_edits_v2`). The Customize screen renders 7 position tabs + up to 5 actual roster rows for the user-controlled team (`getCustomizeTeam()`), with [Default | Cannon | Scrambler | Tank] buttons per player. Edits override role-level `customPlayerStyles` inside `mk()`. Back button uses `prevModalPhase` so roster data is never reset.
- **Heat Check possession ordering**: `switchPossession()` only clears `heatCheckTeam` if it belonged to the team *losing* possession — preserves a heat-check earned by the defense on the same play (e.g. Zombieland 4th-down stop).
- **Broadcast presentation**:
  - **Field arrows** — yard-number chevrons in `rField` point toward each team's own end zone (left-half ←, right-half →), no chevron at the 50.
  - **Crowd** — `drawCrowd()` renders 60 colored fans + waving towel lines along the upper/lower stand strips (world-space, scales with camera zoom).
  - **Intro phase** (`'intro'`) — between commentary and coin_toss. `doIntro`/`rIntro` spawn smoke particles from both EZ tunnels (`introSmoke[]`), draw 11 sprinting players per side, and a "WELCOME TO THE GRIDIRON" title card. Skip on **any key or click** (`keysJP.size > 0` + edge-triggered `_introMouseConsumed`); auto-advances at 4.5s. Triggers `playCrowdRoar(1.0)` on entry.
  - **TD camera lock** — `onTouchdown` records `tdScorerX/Y` from the carrier's position; `doTouchdown` locks the camera there for the first 3s before easing to centerfield. Also fires `sidelineReaction='celebrate'` (3s) + `playCrowdRoar(1.2)` on the same call.
  - **Instant Replay** (`'replay'` phase) — Ring buffer (`replayBuffer`, max 90 frames @ 60ms ≈ 5.4s) captured every frame in `update()` during `live/pass_mode/ball_in_air/tackle_anim`. `enterReplay(postPhase, label)` saves current `players[].x/y` to `replaySavedPx/Py`, switches phase to `'replay'`. `doReplay` advances at `dt × 0.7` (slow-mo), maps to buffer index, applies snapshot positions + `isCarrier` to the live `players[]` array and ball. Skip on Space / Enter / click (edge-triggered via `_replayMouseConsumed`); auto-exits at end of buffer or 5.5s. `exitReplay` restores saved positions and transitions to `replayPostPhase`. `rReplayOverlay` draws letterbox bars + pulsing red ● REPLAY watermark + label (TOUCHDOWN/SACK) + "0.7× SLOW-MO" indicator. Triggered from `onTouchdown` (post=`touchdown`) and from `endPlay` on a sack (pass play, `gainYds ≤ -1`) or big TFL (run play, `gainYds ≤ -3`) — but NOT when a penalty fires. Skips entirely if `replayBuffer.length < 6`.
  - **Crowd audio** — `playCrowdRoar(intensity)` builds a noise buffer through a bandpass filter on the shared `audioCtx`; volume scales with `sliders.commentaryVolume`. Fired at intro start and on touchdown.

## Product

- Landing: "Log in with Replit" + "Create Account" → Favorite Team picker → Tutorial → Main Menu (greets "WELCOME BACK, COACH" + favorite team chip)
- "Play as Guest" → Guest Warning overlay (progress won't save) → Main Menu (greets "WELCOME, GUEST")
- Main Menu (glassmorphism, 8 buttons in 2x4 grid + audio click feedback): Play Now / Franchise Mode / Career Mode / Customization / Gridiron Legends / Playoff Mode / Practice / Settings. Only "Play Now" wired up; others show a "COMING SOON" overlay.
- Play Now sub-menu: Exhibition / Play Now Live / Play Now Eras / Custom Game Moments — all currently route to Team Select; for logged-in users, selectedTeam1 preloads to favoriteTeamIdx.
- Team Select: pick HOME and AWAY teams; per-team Jersey selector (◀ Classic ▶) cycles through 5 jersey types
- Tutorial: 4 control scheme panels (WASD, Arrows, Mouse, Gamepad) + role reference table + SKIP button → main_menu
- Match Prep: Weather (Clear/Rain/Snow/Thin Air) / Time of Day / Difficulty / Controlled Team + read-only jersey summary (configure in Team Select)
  - "⚙ SLIDERS" → Gameplay Sliders screen (QB Accuracy, AI Pass Rush, Speed Threshold, Commentary Vol.)
  - "👤 PLAYERS" → Player Customize screen — per-team / per-player editor for the user-controlled team. 7 position tabs + actual 2026 roster rows (e.g. #6 J. Dart, #44 C. Skattebo on Giants), each with Default/Cannon/Scrambler/Tank buttons. Saves to localStorage so edits survive reloads.
- Jersey Types (6): Home (team primary) · Away (white + team accent) · Alt (swapped) · Throwback (sepia-muted) · Rivalry (black + team accent) · Rush (monochrome team primary)
- TeamSelect & MatchPrep both have a ◀ BACK button (top-left, also ESC key) — TeamSelect → play_now_sub; MatchPrep → team_select
- MatchPrep correctly displays the chosen teams: `homeTeam`/`awayTeam` are committed at the team_select → match_prep transition (was previously only set in startGame)
- Player Styles: Cannon Arm (+10% throw-speed addend on top of `thp`-based formula in `doOffensePassAI` & `throwBall`), Scrambler (+45% sprint), Tank (30-55% tackle break)
- QB style is deterministic per team index (% 3) but overridable in Player Customize screen
- **14 offensive plays** organized into 4 playbook tabs in `rPlayCall` (driven by `s.playCallTab` + `Play.category`):
  - **RUN INSIDE**: HB Dive, Inside Zone, Power, Draw
  - **RUN OUTSIDE**: Outside Zone, Toss Sweep, Jet Sweep
  - **SHORT PASS**: Slant, Hitch, Checkdown Screen, RPO
  - **DEEP PASS**: Post, Corner, 4 Verts
  - Legacy ids (`option`, `counter`, `stretch`, `short_out`, `go_route`, `crossing`, `screen`, `hail_mary`) remain in the type union and `setupPlay` route table for back-compat with saved state and CPU AI fallbacks.
- **8 defensive formations**: Man Coverage, Zone Blitz, Engage 8, Cover 3, Quarter, Nickel Blitz, Goal Line, **Run Contain** (new — DEs widen out to bottle up the perimeter, interior DLs collapse on the carrier; handled in the defensive AI block in `doAI`)
- **Carrier moves** (`doCarrierMoves`, called from `doLive` only when user controls the carrier):
  - **J / L** — left/right juke: 15px lateral burst with 400ms cooldown (`jukeCooldown`)
  - **Space** — hurdle: 500ms tackle immunity (`hurdleTimer`); flashes gold; `checkTackle` skips the tackle check while >0
  - **E** — stiff arm: 220-velocity knockback pulse on every defender within 20px + 450ms `stiffArmTimer` stun on each (defenders cannot tackle while stunned)
  - All three timers tick down per-frame in `doPhysics`. Space binding only fires in `live` phase since `doCarrierMoves` is only invoked there.
- **Smart CPU coaching**:
  - `setupPlay` auto-picks a defensive call when user is on offense (situational by `down`/`distance`); after **3 consecutive successful runs** (`consecutiveRunGains >= 3`) it forces a run-stop call (`engage_8` / `run_contain` / `goal_line`) and sets `cpuAdjustWarning = true` for 4s. Banner pulses across the top of the HUD in `rHUD`.
  - `selectedDefPlay` is cleared in `endPlay` so a fresh CPU pick fires every snap.
  - **QB pocket awareness** in `doOffenseAI`: after `phaseTimer >= 0.6s`, if any defender comes within 20px of the QB the QB either fires an immediate checkdown to the RB (~55% chance) or scrambles directly away from the closest threat.
- **OL engagement windows** (in `doBlockers`): run plays = 2.5s lane window for the RB to read+cut; pass plays = 1.5s so the pocket collapses naturally.
- **4th down special teams**: on 4th down — PUNT and FG (if in range) buttons appear; tap-tap Kick Meter (Accuracy → Power); Denver +10% FG range; wind sway in Snow/Rain
- **Sideline Reactions**: celebrate on big gains (3s), groan on losses (2s) with animated sideline crowd strip
- **Penalties**: Holding (6% chance on big-gain plays with OL engaged, -10 yds), Pass Interference (5% on incomplete pass, auto-1st-down)
- **Tab key**: switches user-controlled defender mid-play
- **Smart CPU coordinator**: situational play-calling (goal line, passing down, Hail Mary, CPU punt/FG on 4th down)
- Dynamic commentary via ESPN-style bottom ticker bar (red accent, gold text)
- TV scoreboard: full-width dark bar, exact team color blocks, possession arrow, colored down indicator
- Mini-map below scoreboard shows field position + first-down marker + possession dot

## Gotchas

- Field x range: 0–1200; playing field: 100–1100; end zones: 0–100 and 1100–1200
- `ColoredPlayer` extends `Player` with `tc` (team color), `ac` (accent), `txc` (text) set in setupPlay; also `gapAssignment:'A'|'B'|'C'|null`
- Do NOT split GameEngine into multiple files — too many circular dependencies
- `activeSlider` tracked as private string|null; set on mouseDown, updated on mouseMove (if mouse.down), cleared on mouseUp
- `customPlayerStyles: Partial<Record<PlayerRole, PlayerStyle>>` in GameState — applied per role in setupPlay
- Jersey colors applied via `applyJersey(team, jerseyType)` → {tc,ac,txc}; home team uses `s.homeJersey`, away uses `s.awayJersey` (independent of possession)
- `GameSliders` cast via `as unknown as Record<string, number>` when indexing by string key (TS limitation)
- ESC/P pause is gated by a phase blacklist in BOTH `setupListeners` keydown handler AND `onMouseDown` pause-button check — when adding new menu/non-gameplay phases, update BOTH lists
- Carrier-move keys (J/L/Space/E) are read from `keysJP` (edge-triggered) inside `doCarrierMoves`, which is only called from the `live` phase — Space therefore safely doubles as snap (pre_snap) / skip (replay/intro)
- New plays added to `PLAYS` MUST set a `category` ('run_inside' | 'run_outside' | 'short_pass' | 'deep_pass') or they will be invisible in the play-call screen and unselectable
- New playbook plays alias their physics setup to existing IDs in `setupPlay` (e.g. `inside_zone`/`power`/`draw` → HB Dive RB route, `outside_zone`/`toss_sweep` → stretch-style edge runs); only routes/positions are aliased, not the play `id` itself
- `kick_meter` phase is in both pause blacklists; Tab key only works in `live/pass_mode/ball_in_air/pre_snap` phases
- Ball INT check tightened to `dist<14 && z<14 && vz<0` (low + descending) so passes don't get picked off mid-flight
- `resetNames()` called at start of each setupPlay to reset the name-pool index for fresh formation names
- `hadEngagedBlock` (private bool) is set in doBlockers, reset in endPlay — used by checkPenalty for holding detection
- `kickMeterNeedle/Fill/Dir` are private instance fields (not state) to avoid unnecessary re-renders

## Pointers

- See `pnpm-workspace` skill for monorepo structure details
