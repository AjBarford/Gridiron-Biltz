---
name: Passing accuracy tuning
description: Current passing system parameters and CPU QB fix details
---

## Snap-Target System
- `SNAP_RADIUS = 76` px — receiver within this range of the aim cursor gets lead-pass treatment
- `leadFactor = clamp(0.22 + (awr - 60) / 140, 0.18, 0.60)` — how far ahead the QB leads the receiver
- `baseJitter = (100 - tha) * 0.07 * timingAccMult * targetingBonus` — throw wobble; 0.07 is much tighter than the old 0.12/0.22
- Snap-targeted throws get 15% tighter (`targetingBonus = 0.85 vs 1.0`)

## Catch Radius
- `catchRadius = clamp(44 + (cat - 40) * 0.62, 40, 76)` — elite hands (cat 99) reach 76px from ball
- Clean catch probability: `clamp(0.90 + (cat - 70) / 100, 0.68, 0.99)`
- Contested/sideline takes separate (lower) path

## CPU QB Fix
- Backward receiver penalty: −280 if receiver is behind QB (forwardDelta < 0)
- DL-in-lane penalty: −200 if a DL/DE/DT is within 22px of the throw line
- Role comparison uses `d.role as string` to avoid TS2367 (role union doesn't include DE/DT)

**Why:** Old parameters made CPU QBs throw backward and into coverage; old snap radius was too tight causing user passes to miss stationary receivers.
