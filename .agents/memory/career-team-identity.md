---
name: Career team identity
description: HS/College teams in careerTeams.ts carry full identity (abbr, colors, stadium). Root cause of "Buffalo Guardians" bug and correct fix documented.
---

## Rule
`careerTeams.ts` is the single source of truth for all HS (53 teams) and College (52 teams) identity.

Every team has: `abbr`, `mascot`, `stadium`, `fansName`, `primary`, `secondary`, `capacity`.

**Why:** Prior to the first fix, `_careerSyntheticTeam` and `_pickCareerOpponent` computed colors from charCode hashing (hsl), giving generic ugly palettes. Real brand colors are now stored on each team object.

**Root-cause bug (now fixed):** `_finalizeCareerCreate()` was storing `_blfTeam.abbr` (the user's selected NFL destination team, e.g. `'BUF'`) as `career.teamAbbr` for HS careers. Every downstream call — `TEAMS.find(abbr === 'BUF')`, banner colors, PLAY NEXT GAME team setup — then returned the Buffalo Guardians NFL team for ALL HS careers.

## How to apply

### `_finalizeCareerCreate()` — team abbr storage
- College: `COLLEGE_TEAMS[_levelTidx]?.abbr ?? _blfTeam.abbr`
- **HS: `HS_TEAMS[_levelTidx]?.abbr ?? _blfTeam.abbr`** ← must be HS abbr, not NFL
- Pro (BLF): `_blfTeam.abbr`

### `rCareerHome` banner colors
Always use `_careerSyntheticTeam(career)` for HS/College — never `TEAMS.find(t => t.abbr === career.teamAbbr)`.

### PLAY NEXT GAME / SIM GAME / PRACTICE buttons
Condition is `career.level === "High School" || career.level === "College"` — **no `&& teamIdx < 0`**. The `teamIdx < 0` guard was fragile (HS abbrs can collide with NFL abbrs) and wrong after the root-cause fix.

### `_pickCareerOpponent()`
Uses a deterministic per-week hash so Play and Sim always face the same opponent in the same week:
`seed = (season * 1000 + weekNumber) >>> 0` then a 32-bit multiply-xorshift.

### Other helpers
- `getCareerTeamColors(abbr)` — returns `{primary, secondary}` for HS or College abbr, undefined for NFL.
- `lookupCareerTeamOvr(abbr)` — returns base OVR for HS/College team.
- Never find by `t.name` — always find by `t.abbr`.
- HS season = 10 weeks regular + 5 weeks state playoffs. `hsSeasonLabel(weekNum)` encodes this.
- College season = 12 regular + bowl weeks. `colSeasonLabel(weekNum)` encodes this.
- `career.weekNumber` = games completed in current season (incremented in `_finalizeCareerGame`).
