---
name: Forging System
description: Dual-currency forge upgrade screen for career mode — GIC/GreIC, OVR tiers, anvil UI with animations.
---

## Currency
- `career.coins` = Grand Iron Coins (GIC). Display as "✦ X GIC" everywhere (NOT "Coins").
- `career.greic` = Green Iron Coins (GreIC). Display as "◈ X GreIC". Earned ~5-15 per game.
- Both fields live in `CareerSlot` in `career.ts`. `greic` and `temper` are optional with `?:`.

## OVR Tiers
`_getCareerTier(ovr)` → `{name, color, aura, rank}`:
- 60-74: Rookie   (color #99aabb, aura #556677)
- 75-84: Starter  (color #44aaff, aura #2266cc)
- 85-94: Veteran  (color #ffd700, aura #ffaa00)
- 95+:   Legend   (color #ff8800, aura #ff5500)

## Forge Screen Layout (960×540)
- Header y:0-70 — "⚒ THE FORGE", tier badge center, OVR badge right, GIC+GreIC badges
- Left panel x:8-242 — 5 stacked attribute tab buttons (tabH=79, tabGap=3, tabY0=76)
- Center anvil x:248-642 — forge glow, ember particles, tier aura pulse, big OVR ghost number, "FORGED!" flash
- Right panel x:650-952 — selected attr, GIC upgrade button (y=RPY+162), GreIC boost button (y=gicBtnY+60), temper meter

## Forge Animation
- `_forgeEmbers[]` — ambient orange particles rising from bottom of anvil (spawn ~26% per frame)
- `_forgeSparks[]` — burst sparks on upgrade; triggered by `_triggerForgeStrike(cx, cy)`
- `_forgeAnimTimer` — 22-frame countdown drives "FORGED!" flash overlay
- `_tickForge()` — must be called from update() in `career_upgrade` case

## Temper Stress
`_updateForgeTemper(career)` — measures std dev of attribute spending above base values.
- stdDev × 5 = temper% (0-100). High stdDev → one stat massively over-invested.
- Red warning at temper ≥ 70%. No gameplay penalty yet — visual only.

## GreIC Earning
`_computeGreICEarned(xpEarned)` in `_finalizeCareerGame()`:
- Base 1/game + 5 for win + 3 for all 3 objectives + 1 for 1+ objective + grade bonus (A:+3,B:+1) + 2 for big game (xp≥200).

## Boost Button
- Costs 50 GreIC → instantly adds +5 to selected attribute (capped at 99).
- Triggers same forge animation as GIC upgrade.
