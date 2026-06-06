---
name: Franchise systems
description: IR slot management, salary cap enforcement, HOF tracker, season stat records — all in franchise.ts
---

## Salary Cap
- `SALARY_CAP_M = 255` (millions per season)
- `computeCapHit(fr)` — sums OVR-based salary estimates for all signed FAs on user's team
- `capSpaceRemaining(fr)` — 255 minus cap hit
- `canAffordFA(fr, faIdx)` — accounts for capManagement staff discount
- `signFreeAgent()` now returns `boolean | 'cap'`; callers must handle `'cap'` case
- Cap enforcement only applies to `userTeamIdx`; CPU teams sign freely

## IR Slot System
- Max 8 IR slots per team (`IR_MAX_SLOTS`)
- `placeOnIR(fr, playerKey, name, pos, ovr, weeksRemaining, designatedReturn?)` — adds to `fr.irSlots`, removes from active injuries
- `activateFromIR(fr, playerKey)` — only works if `designatedReturn || weeksRemaining === 0`
- `advanceIRWeek(fr)` — decrement all IR slot timers; call at start of each new week
- IR players don't count against the 53-man active roster

## HOF & Season Records
- `HallOfFameEntry` and `StatRecord` types in franchise.ts
- `evaluateHallOfFame(fr)` — checks all `fr.seasonStats` entries against per-position thresholds; inducts qualifying players into `fr.hallOfFame`
- `updateSeasonRecords(fr)` — scans season stats and updates `fr.seasonRecords` for 9 stat categories
- HOF thresholds: QB 4200+ PassYds or 35+ TD; RB 1500+ RushYds; WR 1400+ RecYds; etc.
- Both are called after season sim; not yet wired to a UI render phase (data is stored, display TBD)

## Career HOF
- `CareerLifetimeStats` interface and `computeLifetimeStats(seasons[])` in career.ts
- `careerHofEligible(pos, stats)` — returns reason string if player hits career-total thresholds, null otherwise
- Thresholds: QB 25k passYds; RB 8k rushYds; WR 9k recYds; CB 40 ints; S 30 ints or 700 tackles; etc.

**Why:** The HOF/records data is stored on FranchiseState and CareerSaveSlot respectively so it persists across saves. UI display phases not yet built — use the data structures to render when adding the UI.
