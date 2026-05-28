---
name: Career coins system
description: Phase 1 Gridiron Coins — earn formula, upgrade cost formula, where all coin state lives.
---

## Rule
Coins are a separate currency from XP. They are earned per game and spent on attribute upgrades.

**Why:** XP drives level/OVR progression; Coins gate optional attribute boosts and future cosmetics.

## Earn formula (`_computeCoinsEarned`)
`coins = round(xpEarned × 0.4) + win(30) + objectives(10 each) + grade(A=20, B=10, C=5)`

## Upgrade cost formula (`_getCareerUpgradeSlots`)
`cost = round(100 × 1.15^totalUpgradeCount)` — costs increase 15% with each cumulative purchase.
Cap at OVR 99. Deduct coins, increment attribute by 1, recompute `career.ovr`.

## State locations
- `career.coins` on `CareerSaveSlot` (career.ts) — persisted to localStorage.
- `report.coinsEarned` on `CareerPostgameReport` (career.ts) — shown on results screen.

## Phase hooks (future work)
- Phase 2: cosmetic shop (helmets/jerseys/cleats), training boosts, equipment system.
- Phase 3: upgrades gated behind weekly training camp sessions.
- Phase 4: coin packs (real-money IAP) and online leaderboards.
