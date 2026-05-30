---
name: Hair & Facial Hair System
description: staffPortrait hair/facial hair drawing — counts, modulus, sync requirements across GameEngine.ts
---

## Hair Styles (staffPortrait.ts `drawHair`)
- **26 total styles**, indices 0–25, modulus `% 26`
- 0–18: original styles (Crew → Side Dread)
- 19–25: Mullet, Modern Crop, Undercut, Two-Block, Man Bun, Curly Afro, Caesar Cut

**Why:** Expanded from 19 → 26 to add styles matching pixel-art reference images.

**How to apply:** When adding more hair styles, update ALL of these in lockstep:
1. `staffPortrait.ts` `drawHair()` — add new case
2. All 5 HSN/HSN_r/HSN_r2/HSN_sb2 arrays in `GameEngine.ts` — append name
3. All `% 26` / `+ 26) % 26` modulus sites in `GameEngine.ts` — increment the number
4. `Math.floor(Math.random() * 26)` for hairIdx randomization — increment

## Facial Hair (staffPortrait.ts `drawFacial`, staffProfile.ts `FacialHair`)
- **12 total types:** `none | stubble | light_stubble | mustache | pencil_stache | goatee | anchor_beard | fu_manchu | beard | boxed_beard | veteran_beard | chinstrap`
- `FACIAL_HAIRS[]`, `FACIAL_HAIR_LABEL` Record, and all 4 `FACIAL_LIST` arrays in GameEngine.ts must stay in sync with the union type.
- Grid layout in customization UI: **2 rows × 6** (TW=60, TH=74, TSTRIDE=68, ROW_H=94, FX0=CNX+9)

## Face Shapes (staffPortrait.ts `drawStaffPortrait`)
- faceIdx 0–8: 0=Default, 1=Sharp, 2=Strong Jaw, 3=Round, 4=Veteran, 5=Athletic, 6=Fierce, 7=Classic, 8=image-based
- Head shape now varies by faceIdx via switch in the head-drawing block
- Veteran (4) adds age lines; Athletic (5) adds cheekbone shadow; Fierce (6) adds brow ridge
