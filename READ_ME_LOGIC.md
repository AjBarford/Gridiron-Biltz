# Gridiron Blitz — Logic Reference

## State Machine Overview

All game logic lives in a single `GameEngine` class (`GameEngine.ts`). The entire game is driven by a `GamePhase` string stored in `GameState.phase`. Every animation frame calls `update(dt)` → routes to the active phase's `do*` handler, then `render()` routes to the active phase's `r*` renderer.

```
update(dt):
  switch(phase)  →  doLanding / doMatchPrep / doLive / doFranchiseHub / ...

render():
  if(phase === 'landing')    rLanding()
  if(phase === 'match_prep') rMatchPrep()
  if(phase === 'live')       rField() + rHUD() + rPlayers() ...
  ...
```

**Adding a new phase** requires touching exactly 4 places:
1. `types.ts` — add the literal to the `GamePhase` union
2. ESC/pause blacklist (keydown handler) — prevents accidental pause overlay
3. Camera-reset guard (click handler) — prevents camera jump on entry
4. Render router (`render()` method) — call the `r*` renderer
5. Click router (`onMouseDown`) — call the `check*Click` handler
6. Update switch (`update()`) — call the `do*` handler (or a `case` no-op if update isn't needed)

---

## Era & Franchise Transitions

Franchise Mode stores all state in `FranchiseState` (persisted to `localStorage` as `gridiron_franchise_v1`).

### Flow
```
main_menu
  → enterFranchiseMode()
      loads localStorage or creates new FranchiseState
      → franchise_slot_select   (pick save slot)
      → franchise_new_era       (pick era label: Classic / Modern / Expansion)
      → franchise_new_role      (pick role: Coach / GM / Owner / Legend)
      → franchise_new_team      (pick team from 8-division grid)
      → franchise_hub           (main hub for the active season)
```

### Era System
- Eras are cosmetic labels stored on each `FranchiseSlot` (`slot.era.label`).
- The era determines the season year displayed and unlocks narrative flavor.
- Era does NOT change roster data — `ROSTER_DB_2026` is always the source of ratings.
- Season advances by 1 at the end of each completed Super Bowl cycle.

### Week Lifecycle
```
franchise_hub
  → "Play Game"  → simEntireWeek (sim other matchups) → startFranchiseGame()
                   → match_prep → kickoff → ... → game_over
                   → finishFranchiseGame() (records score, advances week)

  → "Sim Week"   → simEntireWeek() → advanceWeek() → franchise_results
```

Week 17 end triggers `buildWildCardRound` (week 18 bracket).
Weeks 18–21 are playoff rounds; week 21 = Super Bowl.
Super Bowl completion → `franchise_champion` screen → champion/runnerUp stored → `draftClass` generated for next season.

---

## Simulation Engine (`franchise.ts`)

`simGame(home, away)` powers all CPU-vs-CPU results:

1. **Rating** — `teamRating(abbr)` = average OVR of top-22 players from `ROSTER_DB_2026[abbr].players`, plus small bonuses for coaching `gameAdjustment` and `hcAggressiveness`.
2. **Home field** — home team gets +2.5 OVR.
3. **Spread** — random ±13 pts of noise ensures upsets.
4. **Tie-break** — 85% of ties get bumped by 3 pts toward the higher-rated team (no ties in playoffs).

`simWeek(fr, week, skipUserTeamIdx)` loops through that week's `fr.schedule[week]` matchups and calls `simGame` for any unplayed game where neither team index equals `skipUserTeamIdx` (user plays their own game live).

`recordUserResult(fr, week, userIdx, isHome, userScore, oppScore)` writes the live game score back into the same `Matchup` object, so standings see it identically to a sim result.

---

## Roster / Rating System

All per-player ratings live in `roster2026.ts` → `ROSTER_DB_2026[abbr].players[]`.
Key fields: `ovr` (0-99), `spd`, `awr`, `thp`, `tha`, `psr`, arch, tend[].

`lookupRatings(abbr, role, jerseyNum)` in `GameEngine.ts`:
- First tries to find a player with exact jersey# at a matching `Position`.
- Falls back to highest-OVR starter at that role via `roleMatchesPos()`.
- Returns a `RatedPlayer` snapshot attached to the live `Player` object.

Undefined numeric ratings default to 70 (league average) in all consumers.

---

## Coach-Aware AI

Three AI decision points read `ROSTER_DB_2026[abbr].coaching` live:
- **CPU defensive play picker** → `dCoach.def` style gates the formation pool
- **CPU 4th-down go/punt/FG** → `fourthDownAggression` as base probability
- **CPU offensive play picker** → `oCoach.off` style biases run vs pass vs depth

Coaching canon overrides (NYG = Harbaugh, TEN = Saleh/Daboll) are applied at module load via `_applyCoachingCanon()` so they flow through automatically to both live AI and franchise sim.
