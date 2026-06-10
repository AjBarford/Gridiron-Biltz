---
name: Box score & pause menu system
description: Architecture for the in-game box score (accessible from pause and game over), stat tracking hooks, and franchise QB sim realism improvements.
---

## Pause Menu Sub-View Routing
- `pauseSubView: 'menu' | 'box_score' | 'depth_chart'` instance var (not in GameState)
- `rPause()` checks `pauseSubView` first and delegates to `rPauseBoxScore()` or depth chart
- `checkPauseClick()` does the same dispatch for clicks
- `_checkPauseBoxScoreClick()` handles back button + tab clicks for the box score panel
- Reset `pauseSubView = 'menu'` in `startGame()`

## Game Over Tabs
- `gameOverTab: 'summary' | 'team' | 'passing' | 'rushing' | 'defense' | 'special'` instance var
- `rGameOver()` has tab bar + delegates to helpers
- Tab click detection in `onMouseDown` game_over branch: y >= 148 = tab zone; y > 168 = content (ignore)
- Play Again button only triggers when y < 148 (above tab bar)

## Shared Render Helpers
All three are private methods on GameEngine, usable from both pause box score and game over:
- `_renderTeamStatsView(ctx, startY, height)` — quarter score table + 8 team stat rows
- `_renderPlayerStatTab(ctx, tab, startY, height)` — passing/rushing/defense/special player stat tables
- `_renderStatCards(ctx, T, startY, availH)` — animated 2×2 star player cards (summary tab)

## Stat Tracking Hooks
| Stat | Where tracked |
|------|---------------|
| Time of possession | `doLive()` inside `s.clockRunning` block, adds dt to home/awayTimeOfPoss |
| Quarter scores | `_addQuarterScore(team, pts)` called at each scoring event (TD/FG/safety) |
| 3rd down attempts | `setupPlay()` when `s.down === 3` |
| 3rd down conversions | `endPlay()` when first down earned and `_snapDown === 3` |
| First downs | `endPlay()` on first down earned |
| Turnovers | INT in `_resolveInterception`; turnover-on-downs in endplay |
| FG kicker stats | `processFG()` — synthetic `home|99|K` entry in gameStats |

**Why:** `_snapDown` instance var records the down at snap time so first-down detection in endPlay can back-reference 3rd-down.

## Franchise QB Sim Realism
- `basePass = (148 + scored*4.2 + opp*0.9 + rnd(-20,34)) * factors`  (was 120+3.2)
- `rawPass = Math.max(120, ...)` (was max 55) — floor prevents unrealistically low yards
- `cmpPct = min(0.76, max(0.54, 0.61 + (tha-65)*0.0045))` (was 0.58, max 0.74)
- `ypa = max(6.5, 7.5 + (tha-65)*0.028)` (was max 5.5, base 6.5)
- `pgAtt = max(22, round(rawPass/ypa + rnd(-3,5)))` (was max 15, no variance)

**Why:** Old formula produced ~150-175 passing yards in games where 21+ points were scored; NFL reality is 220-300 yards in similar games.
