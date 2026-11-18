/**
 * Canonical player appearance catalog.
 *
 * The renderer works with compact numeric/string values because those values
 * are already part of old saves.  This file is the stable catalog boundary:
 * editors use these arrays, while normalizers keep legacy indices valid.
 */

export interface AppearanceCatalogItem {
  id: string;
  name: string;
  legacyIndex?: number;
  portraitIndex?: number;
}

export const FACE_PRESETS: readonly AppearanceCatalogItem[] = [
  { id: 'default', name: 'Balanced', legacyIndex: 0, portraitIndex: 0 },
  { id: 'sharp', name: 'Sharp', legacyIndex: 1, portraitIndex: 1 },
  { id: 'strong_jaw', name: 'Strong Jaw', legacyIndex: 2, portraitIndex: 2 },
  { id: 'round', name: 'Round', legacyIndex: 3, portraitIndex: 3 },
  { id: 'veteran', name: 'Veteran', legacyIndex: 4, portraitIndex: 4 },
  { id: 'athletic', name: 'Athletic', legacyIndex: 5, portraitIndex: 5 },
  { id: 'fierce', name: 'Fierce', legacyIndex: 6, portraitIndex: 6 },
  { id: 'classic', name: 'Classic', legacyIndex: 7, portraitIndex: 7 },
  { id: 'south_asian', name: 'High Cheekbones', legacyIndex: 8, portraitIndex: 8 },
  { id: 'east_asian', name: 'Soft Square', legacyIndex: 9, portraitIndex: 9 },
  { id: 'southeast_asian', name: 'Soft Oval', legacyIndex: 10, portraitIndex: 10 },
  { id: 'latin', name: 'Defined', legacyIndex: 11, portraitIndex: 11 },
  { id: 'latin_2', name: 'Angular', legacyIndex: 12, portraitIndex: 12 },
  { id: 'mixed', name: 'Balanced Wide', legacyIndex: 13, portraitIndex: 13 },
  { id: 'broad', name: 'Broad', legacyIndex: 14, portraitIndex: 14 },
  { id: 'lean_tall', name: 'Lean Tall', legacyIndex: 15, portraitIndex: 15 },
  { id: 'bulky', name: 'Power Build', legacyIndex: 16, portraitIndex: 16 },
  { id: 'young', name: 'Young', legacyIndex: 17, portraitIndex: 17 },
  { id: 'grizzled', name: 'Weathered', legacyIndex: 18, portraitIndex: 18 },
  { id: 'nordic', name: 'Clean Strong', legacyIndex: 19, portraitIndex: 19 },
  { id: 'high_cheek', name: 'High Cheek', portraitIndex: 20 },
  { id: 'short_chin', name: 'Short Chin', portraitIndex: 21 },
  { id: 'long_face', name: 'Long Face', portraitIndex: 22 },
  { id: 'flat_brow', name: 'Flat Brow', portraitIndex: 23 },
  { id: 'deep_set', name: 'Deep Set', portraitIndex: 24 },
  { id: 'soft_chin', name: 'Soft Chin', portraitIndex: 25 },
  { id: 'square_cheek', name: 'Square Cheek', portraitIndex: 26 },
  { id: 'tapered', name: 'Tapered', portraitIndex: 27 },
  { id: 'round_jaw', name: 'Round Jaw', portraitIndex: 28 },
  { id: 'heroic', name: 'Heroic', portraitIndex: 29 },
  { id: 'compact', name: 'Compact', portraitIndex: 30 },
  { id: 'diamond', name: 'Diamond', portraitIndex: 31 },
  { id: 'broad_forehead', name: 'Broad Forehead', portraitIndex: 32 },
  { id: 'gentle', name: 'Gentle', portraitIndex: 33 },
];

/** Career's first 28 indices are save-compatible; new entries append. */
export const HAIR_STYLES: readonly AppearanceCatalogItem[] = [
  'Buzz Cut', 'Crew Cut', 'Low Fade', 'Mid Fade', 'High Fade',
  'Afro', 'High Top', 'Cornrows', 'Box Braids', 'Dreads Short',
  'Dreads Long', 'Twists', 'Mohawk', 'Pompadour', 'Slick Back',
  'Curly Top', 'Wavy Med', 'Long Straight', 'Top Knot', 'Skin Bald',
  'Long Dreads', 'Dread Bun', 'Mid Dreads', 'Flat Top Fade',
  'Braided Rows', 'Braided Bun', 'Short Fade', 'Side Dread',
  'Heart Buzz', 'Wolf Cut', 'Modern Mullet', 'High Top Fade',
  'Low Skin Fade', 'Skin Fade Design', 'Box Braids Long', 'Short Locs',
  'Pencil Twists', 'Slick Back Fade', 'Thick Natural Curls', 'Bald Fade',
  'Temple Fade', 'Burst Fade', 'Drop Fade', 'Shaggy Curls', 'Flat Waves',
  'Braided Ponytail', 'Loc Ponytail', 'Double Bun', 'Fishtail Braids',
  'Textured Crop', 'Surfer Flow', 'Layered Fringe', 'Micro Braids',
  'Textured Quiff', 'Shoulder Locs', 'Braided Crown', 'Curly Fringe',
  'Tapered Afro', 'High Pony',
].map((name, legacyIndex) => ({
  id: name.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
  name,
  legacyIndex,
  portraitIndex: legacyIndex,
}));

export const FACIAL_HAIR_STYLES: readonly AppearanceCatalogItem[] = [
  'Clean Shaven', 'Stubble', 'Mustache', 'Goatee', 'Chin Strap',
  'Full Beard', 'Long Beard', 'Soul Patch',
  'Light Stubble', 'Pencil Mustache', 'Thick Mustache', 'Van Dyke',
  'Balbo', 'Viking Beard', 'Designer Stubble', 'Anchor Beard',
  'Fu Manchu', 'Boxed Beard', 'Veteran Beard', 'Short Box Beard',
  'Extended Goatee', 'Circle Beard', 'Hollywoodian', 'Mutton Chops',
  'Friendly Mutton Chops', 'Garibaldi', 'Bandholz', 'Ducktail',
  'Jawline Beard', 'Five OClock Shadow', 'Chevron Mustache', 'Horseshoe Mustache',
  'Handlebar Mustache', 'Walrus Mustache', 'Imperial Mustache', 'Patchy Beard',
  'Neck Beard', 'Chin Curtain', 'Scruffy Beard', 'Short Goatee',
  'Lip Beard', 'Chin Stubble', 'Full Sideburns', 'Salt & Pepper Beard',
].map((name, legacyIndex) => ({
  id: name.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
  name,
  legacyIndex,
}));

export const FACE_PRESET_NAMES = FACE_PRESETS.map(item => item.name);
export const HAIR_STYLE_NAMES = HAIR_STYLES.map(item => item.name);
export const FACIAL_HAIR_STYLE_NAMES = FACIAL_HAIR_STYLES.map(item => item.name);

/** Names for the portrait renderer's 0–39 visual slots. */
export const PORTRAIT_HAIR_STYLE_NAMES: readonly string[] = [
  'Crew', 'Spikes', 'Side Part', 'Slick', 'Long', 'Buzz', 'Receding',
  'Afro', 'Mohawk', 'Cornrows', 'Bold', 'Long Dreads', 'Dread Bun',
  'Mid Dreads', 'Flat Top', 'Braided Rows', 'Braided Bun', 'Short Fade',
  'Side Dread', 'Mullet', 'Modern Crop', 'Undercut', 'Two-Block', 'Man Bun',
  'Curly Afro', 'Caesar Cut', 'Edgar Cut', 'Velvet Wave', 'Heart Buzz',
  'Wolf Cut', 'Modern Mullet', 'High Top Fade', 'Low Fade',
  'Skin Fade Design', 'Box Braids', 'Short Locs', 'Pencil Twists',
  'Slick Back Fade', 'Thick Curls', 'Bald Fade',
  'Temple Fade', 'Burst Fade', 'Drop Fade', 'Shaggy Curls', 'Flat Waves',
  'Braided Ponytail', 'Loc Ponytail', 'Double Bun', 'Fishtail Braids',
  'Textured Crop', 'Surfer Flow', 'Layered Fringe', 'Micro Braids',
  'Textured Quiff', 'Shoulder Locs', 'Braided Crown', 'Curly Fringe',
  'Tapered Afro', 'High Pony',
];

export const FACIAL_HAIR_IDS = [
  'none', 'stubble', 'mustache', 'goatee', 'chinstrap', 'beard',
  'veteran_beard', 'soul_patch', 'light_stubble', 'pencil_stache',
  'thick_mustache', 'van_dyke', 'balbo', 'viking_beard', 'designer_stubble',
  'anchor_beard', 'fu_manchu', 'boxed_beard', 'short_full_beard', 'short_box_beard',
  'extended_goatee', 'circle_beard', 'hollywoodian', 'mutton_chops',
  'friendly_mutton_chops', 'garibaldi', 'bandholz', 'ducktail', 'jawline_beard',
  'five_oclock_shadow', 'chevron_mustache', 'horseshoe_mustache',
  'handlebar_mustache', 'walrus_mustache', 'imperial_mustache', 'patchy_beard',
  'neck_beard', 'chin_curtain',
  'scruffy_beard', 'short_goatee', 'lip_beard', 'chin_stubble',
  'full_sideburns', 'salt_pepper_beard',
] as const;

export type CanonicalFacialHairId = typeof FACIAL_HAIR_IDS[number];

export function normalizeCatalogIndex(value: unknown, count: number, fallback = 0): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : fallback;
  return n >= 0 && n < count ? n : ((n % count) + count) % count;
}

export function normalizeFaceIndex(value: unknown): number {
  return normalizeCatalogIndex(value, FACE_PRESETS.length);
}

export function normalizeHairIndex(value: unknown): number {
  return normalizeCatalogIndex(value, HAIR_STYLES.length);
}

export function normalizeFacialHairId(value: unknown): CanonicalFacialHairId {
  if (typeof value === 'string' && (FACIAL_HAIR_IDS as readonly string[]).includes(value)) {
    return value as CanonicalFacialHairId;
  }
  return FACIAL_HAIR_IDS[0];
}

/** Map legacy Career facial-hair indices to the renderer's named styles. */
export function facialHairIdForIndex(index: unknown): CanonicalFacialHairId {
  const i = normalizeCatalogIndex(index, FACIAL_HAIR_IDS.length);
  return FACIAL_HAIR_IDS[i] ?? FACIAL_HAIR_IDS[0];
}