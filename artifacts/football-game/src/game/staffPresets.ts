/**
 * Twelve archetype presets for the Staff Identity wizard. Each preset fills in
 * background, personality, appearance, philosophy, and an attribute boost
 * profile. The user can still tweak everything afterward in the wizard.
 *
 * `roles` lists which parent roles the preset is appropriate for — only
 * presets matching the wizard's allowed roles are shown.
 */

import {
  type StaffProfile, type StaffRole, type StaffBackground, type StaffPersonality,
  type StaffAppearance, type StaffPhilosophy, type StaffAttributes,
  buildAttributesFor, defaultStaffAppearance,
} from "./staffProfile";

export interface StaffPreset {
  id: string;
  label: string;
  blurb: string;                        // short tagline (~6-10 words)
  roles: StaffRole[];                   // applicable parent roles
  background: StaffBackground;
  personality: StaffPersonality;
  age: number;
  philosophy: StaffPhilosophy;
  appearanceOverrides: Partial<StaffAppearance>;
  attributeBoosts?: Partial<StaffAttributes>;
}

/** Build a complete StaffAppearance from defaults + overrides. */
function appearance(over: Partial<StaffAppearance>): StaffAppearance {
  return { ...defaultStaffAppearance(), ...over };
}

export const STAFF_PRESETS: StaffPreset[] = [
  {
    id: 'old_school_coach',
    label: 'Old-School Coach',
    blurb: 'Hoodie, gray beard, smashmouth football.',
    roles: ['hc'],
    background: 'former_player', personality: 'tactical', age: 62,
    philosophy: { off: 'run_heavy', def: 'man_press', identity: 'win_now' },
    appearanceOverrides: {
      bodyType: 'large', clothing: 'hoodie', facialHair: 'beard',
      hairColor: 'gray', hairIdx: 5, eyebrowStyle: 'bushy',
    },
    attributeBoosts: { lockerRoomControl: 6, leadership: 4, riskManagement: 4 },
  },
  {
    id: 'players_coach',
    label: "Players' Coach",
    blurb: 'Friendly, polo-shirted developer of talent.',
    roles: ['hc'],
    background: 'former_player', personality: 'developmental', age: 48,
    philosophy: { off: 'west_coast', def: 'zone', identity: 'development' },
    appearanceOverrides: {
      bodyType: 'average', clothing: 'polo', facialHair: 'stubble',
      hairColor: 'brown', hairIdx: 0, accessory: 'cap',
    },
    attributeBoosts: { playerDevelopment: 8, lockerRoomControl: 6 },
  },
  {
    id: 'defensive_mastermind',
    label: 'Defensive Mastermind',
    blurb: 'Intense, blitz-happy chess player.',
    roles: ['hc', 'dc'],
    background: 'assistant_coach', personality: 'aggressive', age: 54,
    philosophy: { off: 'pro_style', def: 'blitz_heavy', identity: 'win_now' },
    appearanceOverrides: {
      bodyType: 'stocky', clothing: 'sideline_suit', facialHair: 'beard',
      hairColor: 'black', hairIdx: 6, eyebrowStyle: 'thick', accessory: 'headset',
    },
    attributeBoosts: { playCallingIQ: 8, adaptability: 4, leadership: 4 },
  },
  {
    id: 'qb_whisperer',
    label: 'Quarterback Whisperer',
    blurb: 'Calm, west-coast architect of pocket passers.',
    roles: ['hc', 'oc'],
    background: 'assistant_coach', personality: 'developmental', age: 44,
    philosophy: { off: 'west_coast', def: 'hybrid', identity: 'development' },
    appearanceOverrides: {
      bodyType: 'lean', clothing: 'sideline_suit', facialHair: 'none',
      hairColor: 'brown', hairIdx: 2, accessory: 'headset',
    },
    attributeBoosts: { playCallingIQ: 6, playerDevelopment: 6 },
  },
  {
    id: 'innovator',
    label: 'The Innovator',
    blurb: 'Young, headset on, throws it everywhere.',
    roles: ['hc', 'oc'],
    background: 'assistant_coach', personality: 'risk_taker', age: 36,
    philosophy: { off: 'air_raid', def: 'hybrid', identity: 'win_now' },
    appearanceOverrides: {
      bodyType: 'lean', clothing: 'tracksuit', facialHair: 'none',
      hairColor: 'brown', hairIdx: 3, accessory: 'headset',
    },
    attributeBoosts: { playCallingIQ: 8, adaptability: 8, riskManagement: -4 },
  },
  {
    id: 'disciplinarian',
    label: 'The Disciplinarian',
    blurb: 'Bald, bald-faced honesty, run the ball.',
    roles: ['hc'],
    background: 'former_player', personality: 'tactical', age: 58,
    philosophy: { off: 'run_heavy', def: 'man_press', identity: 'cap_discipline' },
    appearanceOverrides: {
      bodyType: 'large', clothing: 'formal', facialHair: 'mustache',
      hairColor: 'bald', hairIdx: 6, eyebrowStyle: 'thick',
    },
    attributeBoosts: { lockerRoomControl: 8, leadership: 6 },
  },
  {
    id: 'air_raid_oc',
    label: 'Air Raid Architect',
    blurb: 'Glasses, clipboard, four verts on every down.',
    roles: ['oc'],
    background: 'analytics', personality: 'tactical', age: 41,
    philosophy: { off: 'air_raid', def: 'hybrid', identity: 'win_now' },
    appearanceOverrides: {
      bodyType: 'lean', clothing: 'polo', facialHair: 'stubble',
      hairColor: 'brown', hairIdx: 2, accessory: 'glasses',
    },
    attributeBoosts: { playCallingIQ: 10, adaptability: 6 },
  },
  {
    id: 'smashmouth_oc',
    label: 'Smashmouth OC',
    blurb: 'Beard, beard, beard, run it 40 times.',
    roles: ['oc'],
    background: 'former_player', personality: 'aggressive', age: 50,
    philosophy: { off: 'run_heavy', def: 'man_press', identity: 'win_now' },
    appearanceOverrides: {
      bodyType: 'large', clothing: 'tracksuit', facialHair: 'beard',
      hairColor: 'auburn', hairIdx: 1, eyebrowStyle: 'bushy',
    },
    attributeBoosts: { playCallingIQ: 4, lockerRoomControl: 6 },
  },
  {
    id: 'blitz_dc',
    label: 'Blitz-Crazy DC',
    blurb: 'Sunglasses indoors. Brings the house every snap.',
    roles: ['dc'],
    background: 'assistant_coach', personality: 'risk_taker', age: 47,
    philosophy: { off: 'pro_style', def: 'blitz_heavy', identity: 'win_now' },
    appearanceOverrides: {
      bodyType: 'stocky', clothing: 'tracksuit', facialHair: 'goatee',
      hairColor: 'black', hairIdx: 1, accessory: 'sunglasses',
    },
    attributeBoosts: { playCallingIQ: 8, riskManagement: -8, adaptability: 6 },
  },
  {
    id: 'zone_dc',
    label: 'Zone Master DC',
    blurb: 'Tactical, glasses, never bites on play action.',
    roles: ['dc'],
    background: 'analytics', personality: 'tactical', age: 53,
    philosophy: { off: 'pro_style', def: 'zone', identity: 'development' },
    appearanceOverrides: {
      bodyType: 'average', clothing: 'sideline_suit', facialHair: 'stubble',
      hairColor: 'gray', hairIdx: 2, accessory: 'glasses',
    },
    attributeBoosts: { playCallingIQ: 8, adaptability: 6, riskManagement: 6 },
  },
  {
    id: 'analytics_gm',
    label: 'Analytics GM',
    blurb: 'Spreadsheets over scouts. Drafts the value.',
    roles: ['gm'],
    background: 'analytics', personality: 'tactical', age: 38,
    philosophy: { off: 'air_raid', def: 'zone', identity: 'draft_scout' },
    appearanceOverrides: {
      bodyType: 'lean', clothing: 'polo', facialHair: 'none',
      hairColor: 'brown', hairIdx: 0, accessory: 'glasses',
    },
    attributeBoosts: { scoutingAccuracy: 6, draftStrategy: 8, capManagement: 8 },
  },
  {
    id: 'old_money_owner',
    label: 'Old-Money Owner',
    blurb: 'Tailored suit, watches from the box, signs the checks.',
    roles: ['owner'],
    background: 'business_owner', personality: 'balanced', age: 64,
    philosophy: { off: 'pro_style', def: 'hybrid', identity: 'cap_discipline' },
    appearanceOverrides: {
      bodyType: 'average', clothing: 'formal', facialHair: 'none',
      hairColor: 'gray', hairIdx: 2, accessory: 'none',
    },
    attributeBoosts: { capManagement: 10, mediaHandling: 8, leadership: 4 },
  },
];

/** Returns presets that include the given role in their `roles` list. */
export function presetsForRole(role: StaffRole): StaffPreset[] {
  return STAFF_PRESETS.filter(p => p.roles.includes(role));
}

/** Mutates the draft to apply a preset (preserves user-typed name fields). */
export function applyPresetToDraft(
  draft: StaffProfile,
  preset: StaffPreset,
): void {
  draft.role         = preset.roles.includes(draft.role) ? draft.role : preset.roles[0]!;
  draft.age          = preset.age;
  draft.background   = preset.background;
  draft.personality  = preset.personality;
  draft.appearance   = appearance(preset.appearanceOverrides);
  draft.philosophy   = { ...preset.philosophy };
  // Build base attributes from background+personality, then layer preset boosts.
  const base = buildAttributesFor(preset.background, preset.personality);
  const boosts = preset.attributeBoosts ?? {};
  for (const k of Object.keys(boosts) as (keyof StaffAttributes)[]) {
    base[k] = Math.max(40, Math.min(99, base[k] + (boosts[k] ?? 0)));
  }
  draft.attributes   = base;
  // Mark non-name preset origin (we keep user's first/last/display so they keep
  // their identity even after picking a preset).
  draft.isCustom     = true;
}
