---
name: Career team identity
description: HS/College teams in careerTeams.ts now carry full identity (abbr, colors, stadium, fansName, capacity). Engine must use these, not hsl() seeding.
---

## Rule
`careerTeams.ts` is the single source of truth for all HS (53 teams) and College (52 teams) identity.

Every team has: `abbr`, `mascot`, `stadium`, `fansName`, `primary`, `secondary`, `capacity`.

**Why:** Prior to this, _careerSyntheticTeam and _pickCareerOpponent computed colors from charCode hashing (hsl), giving generic ugly palettes. Real brand colors are now stored on each team object.

## How to apply
- `getCareerTeamColors(abbr)` — returns `{primary, secondary}` for HS or College abbr, undefined for NFL.
- `lookupCareerTeamOvr(abbr)` — returns base OVR for HS/College team (used as lookupRatings fallback).
- Never call `HS_TEAMS.find(t => t.name === ...)` — always find by `t.abbr` since all teams now have abbrs.
- HS season = 10 weeks regular + 5 weeks state playoffs. `hsSeasonLabel(weekNum)` encodes this.
- College season = 12 regular + bowl weeks. `colSeasonLabel(weekNum)` encodes this.
- Franchise date: `franchiseWeekToDate(season, week)` — NFL kickoff = first Thursday after Labor Day.
- Career date: `careerGameDate(level, season, gameNum)` — level-appropriate calendar.
- `career.weekNumber` = games completed in current season (incremented in `_finalizeCareerGame`).
