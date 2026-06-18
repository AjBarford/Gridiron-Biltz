/**
 * Staff Identity System — types, defaults, and presets for the Franchise Mode
 * staff member you create or inherit (Head Coach / OC / DC / GM / Owner).
 *
 * Pure data + helpers — no engine dependencies. Read by GameEngine for the
 * staff wizard (franchise_staff_choice / _create / _summary phases) and by
 * franchise sim/AI hooks that consume `philosophy` and `attributes`.
 */

export type StaffRole = 'hc' | 'oc' | 'dc' | 'gm' | 'owner';

export type StaffBackground =
  | 'former_player'
  | 'assistant_coach'
  | 'analytics'
  | 'scouting'
  | 'business_owner';

export type StaffPersonality =
  | 'aggressive'
  | 'balanced'
  | 'tactical'
  | 'developmental'
  | 'risk_taker';

export type OffPhilosophy =
  | 'air_raid'
  | 'west_coast'
  | 'pro_style'
  | 'run_heavy'
  | 'spread_option'
  | 'innovative';

export type DefPhilosophy =
  | 'blitz_heavy'
  | 'zone'
  | 'man_press'
  | 'hybrid'
  | 'turnover_focused';

export type TeamIdentity =
  | 'win_now'
  | 'development'
  | 'rebuild'
  | 'draft_scout'
  | 'cap_discipline';

export type ControlLevel =
  | 'full'
  | 'coach_only'
  | 'coordinator_only'
  | 'owner_only'
  | 'sim';

export type BodyType = 'lean' | 'average' | 'stocky' | 'large';
export type ClothingStyle = 'sideline_suit' | 'hoodie' | 'polo' | 'formal' | 'tracksuit';
export type FacialHair =
  | 'none' | 'stubble' | 'light_stubble'
  | 'mustache' | 'pencil_stache'
  | 'goatee' | 'anchor_beard' | 'fu_manchu'
  | 'beard' | 'boxed_beard' | 'veteran_beard'
  | 'chinstrap';

// ─── v3B Advanced Appearance ────────────────────────────────────────────
export type HairColor    = 'black' | 'brown' | 'blonde' | 'red' | 'auburn' | 'gray' | 'white' | 'bald';
export type EyeColor     = 'brown' | 'blue' | 'green' | 'hazel' | 'gray' | 'amber';
export type EyebrowStyle = 'natural' | 'thick' | 'thin' | 'arched' | 'bushy';
export type Accessory    = 'none' | 'headset' | 'visor' | 'cap' | 'glasses' | 'sunglasses';
export type TattoosLevel = 'none' | 'subtle' | 'sleeve' | 'heavy';

export interface StaffAppearance {
  bodyType: BodyType;
  heightIn: number;        // 60-84
  weightLb: number;        // 140-340
  faceIdx: number;         // 0-7
  hairIdx: number;         // 0-10  (10 = Bold/Shaved)
  facialHair: FacialHair;
  skinTone: number;        // 0-7
  clothing: ClothingStyle;
  // v3B — all optional for backward compat with v1 saves
  hairColor?: HairColor;
  eyeColor?: EyeColor;
  beardColor?: string;
  eyebrowStyle?: EyebrowStyle;
  accessory?: Accessory;
  tattoos?: TattoosLevel;
}

export interface StaffAttributes {
  playCallingIQ: number;     // 1-99
  adaptability: number;
  leadership: number;
  playerDevelopment: number;
  scoutingAccuracy: number;
  draftStrategy: number;
  capManagement: number;
  riskManagement: number;
  lockerRoomControl: number;
  mediaHandling: number;
}

export interface StaffPhilosophy {
  off: OffPhilosophy;
  def: DefPhilosophy;
  identity: TeamIdentity;
}

export interface StaffProfile {
  v: 1;
  isCustom: boolean;          // true = user-created, false = inherited existing
  role: StaffRole;
  /** Canonical display string (kept synced with displayName || `${firstName} ${lastName}`). */
  name: string;
  /** v3A custom-name-entry fields (all optional for backward compat). */
  firstName?: string;
  lastName?: string;
  /** Optional preferred display override (e.g. "Coach Pike"). Falls back to `${first} ${last}`. */
  displayName?: string;
  nickname?: string;
  hometown?: string;
  almaMater?: string;
  age: number;                // 28-72
  background: StaffBackground;
  personality: StaffPersonality;
  appearance: StaffAppearance;
  philosophy: StaffPhilosophy;
  attributes: StaffAttributes;
  controlLevel: ControlLevel;
}

/** Resolves the best display name for a staff profile.
 *  Priority: displayName override → `${first} ${last}` → legacy `name` field → '(unnamed)'. */
export function staffDisplayName(p: Pick<StaffProfile, 'name' | 'firstName' | 'lastName' | 'displayName'>): string {
  const display = (p.displayName ?? '').trim();
  if (display) return display;
  const full = `${p.firstName ?? ''} ${p.lastName ?? ''}`.trim();
  if (full) return full;
  return (p.name ?? '').trim() || '(unnamed)';
}

// ─── Display labels ─────────────────────────────────────────────────────

export const STAFF_ROLE_LABEL: Record<StaffRole, string> = {
  hc: 'Head Coach',
  oc: 'Offensive Coordinator',
  dc: 'Defensive Coordinator',
  gm: 'General Manager',
  owner: 'Team Owner',
};

export const STAFF_ROLE_ICON: Record<StaffRole, string> = {
  hc: '📣', oc: '📋', dc: '🛡', gm: '📊', owner: '🏟',
};

export const BACKGROUND_LABEL: Record<StaffBackground, string> = {
  former_player: 'Former Player',
  assistant_coach: 'Assistant Coach',
  analytics: 'Analytics Expert',
  scouting: 'Scouting Expert',
  business_owner: 'Business Owner',
};

export const PERSONALITY_LABEL: Record<StaffPersonality, string> = {
  aggressive: 'Aggressive',
  balanced: 'Balanced',
  tactical: 'Tactical',
  developmental: 'Development-Focused',
  risk_taker: 'Risk-Taking',
};

export const OFF_PHILO_LABEL: Record<OffPhilosophy, string> = {
  air_raid: 'Air Raid',
  west_coast: 'West Coast',
  pro_style: 'Balanced Pro Style',
  run_heavy: 'Run Heavy',
  spread_option: 'Spread Option',
  innovative: 'Innovative',
};

export const DEF_PHILO_LABEL: Record<DefPhilosophy, string> = {
  blitz_heavy: 'Blitz Heavy',
  zone: 'Zone Coverage',
  man_press: 'Man Coverage Press',
  hybrid: 'Hybrid Defense',
  turnover_focused: 'Turnover Focused',
};

export const IDENTITY_LABEL: Record<TeamIdentity, string> = {
  win_now: 'Win Now',
  development: 'Player Development',
  rebuild: 'Rebuild Mode',
  draft_scout: 'Draft & Scout Heavy',
  cap_discipline: 'Salary Cap Discipline',
};

export const CONTROL_LABEL: Record<ControlLevel, string> = {
  full: 'Full Control (All Decisions)',
  coach_only: 'Coach Control Only',
  coordinator_only: 'Coordinator Control Only',
  owner_only: 'Owner Control Only',
  sim: 'Simulation Mode (AI Decides)',
};

export const BODY_LABEL: Record<BodyType, string> = {
  lean: 'Lean', average: 'Average', stocky: 'Stocky', large: 'Large',
};

export const CLOTHING_LABEL: Record<ClothingStyle, string> = {
  sideline_suit: 'Sideline Suit',
  hoodie: 'Hoodie Coach',
  polo: 'Team Polo',
  formal: 'Formal Owner Suit',
  tracksuit: 'Tracksuit',
};

export const FACIAL_HAIR_LABEL: Record<FacialHair, string> = {
  none: 'Clean Shaven', stubble: 'Stubble', light_stubble: 'Light Stubble',
  mustache: 'Mustache', pencil_stache: 'Pencil Mustache',
  goatee: 'Goatee', anchor_beard: 'Anchor Beard', fu_manchu: 'Fu Manchu',
  beard: 'Full Beard', boxed_beard: 'Boxed Beard', veteran_beard: 'Veteran Beard',
  chinstrap: 'Chin Strap',
};

// ─── v3B Advanced Appearance labels ─────────────────────────────────────
export const HAIR_COLOR_LABEL: Record<HairColor, string> = {
  black: 'Black', brown: 'Brown', blonde: 'Blonde', red: 'Red',
  auburn: 'Auburn', gray: 'Gray', white: 'White', bald: 'Bald',
};
export const EYE_COLOR_LABEL: Record<EyeColor, string> = {
  brown: 'Brown', blue: 'Blue', green: 'Green', hazel: 'Hazel',
  gray: 'Gray', amber: 'Amber',
};
export const EYEBROW_LABEL: Record<EyebrowStyle, string> = {
  natural: 'Natural', thick: 'Thick', thin: 'Thin', arched: 'Arched', bushy: 'Bushy',
};
export const ACCESSORY_LABEL: Record<Accessory, string> = {
  none: 'None', headset: 'Headset', visor: 'Visor', cap: 'Team Cap',
  glasses: 'Glasses', sunglasses: 'Sunglasses',
};
export const TATTOOS_LABEL: Record<TattoosLevel, string> = {
  none: 'None', subtle: 'Subtle', sleeve: 'Sleeve', heavy: 'Heavy',
};

export const HAIR_COLORS: HairColor[]    = ['black','brown','blonde','red','auburn','gray','white','bald'];
export const EYE_COLORS: EyeColor[]      = ['brown','blue','green','hazel','gray','amber'];
export const EYEBROW_STYLES: EyebrowStyle[] = ['natural','thick','thin','arched','bushy'];
export const ACCESSORIES: Accessory[]    = ['none','headset','visor','cap','glasses','sunglasses'];
export const TATTOOS_LEVELS: TattoosLevel[] = ['none','subtle','sleeve','heavy'];

// ─── Background → attribute presets ─────────────────────────────────────
// Each background biases the 10 attributes to fit that career path. User
// can still tweak them in the wizard, but the starting point feels right.

const BACKGROUND_PRESETS: Record<StaffBackground, StaffAttributes> = {
  former_player: {
    playCallingIQ: 68, adaptability: 72, leadership: 84, playerDevelopment: 78,
    scoutingAccuracy: 65, draftStrategy: 60, capManagement: 55, riskManagement: 62,
    lockerRoomControl: 88, mediaHandling: 76,
  },
  assistant_coach: {
    playCallingIQ: 82, adaptability: 78, leadership: 74, playerDevelopment: 80,
    scoutingAccuracy: 70, draftStrategy: 68, capManagement: 60, riskManagement: 70,
    lockerRoomControl: 76, mediaHandling: 68,
  },
  analytics: {
    playCallingIQ: 86, adaptability: 84, leadership: 64, playerDevelopment: 70,
    scoutingAccuracy: 88, draftStrategy: 86, capManagement: 80, riskManagement: 84,
    lockerRoomControl: 60, mediaHandling: 66,
  },
  scouting: {
    playCallingIQ: 70, adaptability: 74, leadership: 68, playerDevelopment: 82,
    scoutingAccuracy: 92, draftStrategy: 90, capManagement: 72, riskManagement: 76,
    lockerRoomControl: 66, mediaHandling: 70,
  },
  business_owner: {
    playCallingIQ: 60, adaptability: 70, leadership: 80, playerDevelopment: 64,
    scoutingAccuracy: 66, draftStrategy: 70, capManagement: 92, riskManagement: 78,
    lockerRoomControl: 72, mediaHandling: 86,
  },
};

// ─── Personality multiplier (applied on top of background preset) ───────

const PERSONALITY_DELTAS: Record<StaffPersonality, Partial<StaffAttributes>> = {
  aggressive:    { playCallingIQ: 4, riskManagement: -6, leadership: 3 },
  balanced:      {},
  tactical:      { playCallingIQ: 6, adaptability: 4, riskManagement: 4 },
  developmental: { playerDevelopment: 8, lockerRoomControl: 4, draftStrategy: 4 },
  risk_taker:    { riskManagement: -10, playCallingIQ: 5, mediaHandling: 4 },
};

export function buildAttributesFor(
  background: StaffBackground,
  personality: StaffPersonality,
): StaffAttributes {
  const base: StaffAttributes = { ...BACKGROUND_PRESETS[background] };
  const deltas = PERSONALITY_DELTAS[personality];
  const out = { ...base };
  for (const k of Object.keys(deltas) as (keyof StaffAttributes)[]) {
    out[k] = Math.max(40, Math.min(99, base[k] + (deltas[k] ?? 0)));
  }
  return out;
}

// ─── Defaults ───────────────────────────────────────────────────────────

export function defaultStaffAppearance(): StaffAppearance {
  return {
    bodyType: 'average',
    heightIn: 71,
    weightLb: 195,
    faceIdx: 0,
    hairIdx: 0,
    facialHair: 'none',
    skinTone: 2,
    clothing: 'sideline_suit',
    // v3B
    hairColor: 'brown',
    eyeColor: 'brown',
    eyebrowStyle: 'natural',
    accessory: 'none',
    tattoos: 'none',
  };
}

/** Returns appearance with v3B defaults filled in for v1 saves missing the new fields. */
export function staffAppearanceWithDefaults(a: StaffAppearance): Required<StaffAppearance> {
  return {
    ...a,
    hairColor:    a.hairColor    ?? 'brown',
    eyeColor:     a.eyeColor     ?? 'brown',
    eyebrowStyle: a.eyebrowStyle ?? 'natural',
    accessory:    a.accessory    ?? 'none',
    tattoos:      a.tattoos      ?? 'none',
    beardColor:   a.beardColor   ?? '#3a2a1a',
  };
}

export function defaultStaffPhilosophy(): StaffPhilosophy {
  return { off: 'pro_style', def: 'hybrid', identity: 'win_now' };
}

export function newStaffDraft(role: StaffRole): StaffProfile {
  const background: StaffBackground =
    role === 'gm' ? 'scouting' :
    role === 'owner' ? 'business_owner' :
    role === 'oc' || role === 'dc' ? 'assistant_coach' :
    'former_player';
  const personality: StaffPersonality = 'balanced';
  return {
    v: 1,
    isCustom: true,
    role,
    name: '',
    age: role === 'owner' ? 56 : 44,
    background,
    personality,
    appearance: defaultStaffAppearance(),
    philosophy: defaultStaffPhilosophy(),
    attributes: buildAttributesFor(background, personality),
    controlLevel: 'full',
  };
}

/** Build a "current staff member" profile from a team's existing coaching
 *  — used when the user picks Existing instead of Create New. Pulls real
 *  off/def style from the roster DB. Caller must fill in `name` from the
 *  team's coaching staff (HC/OC/DC name) before persisting. */
export function inheritedStaffDraft(
  role: StaffRole,
  off: OffPhilosophy,
  def: DefPhilosophy,
): StaffProfile {
  const background: StaffBackground =
    role === 'gm' ? 'scouting' :
    role === 'owner' ? 'business_owner' :
    'assistant_coach';
  const personality: StaffPersonality = 'balanced';
  return {
    v: 1,
    isCustom: false,
    role,
    name: '',
    age: 50,
    background,
    personality,
    appearance: defaultStaffAppearance(),
    philosophy: { off, def, identity: 'win_now' },
    attributes: buildAttributesFor(background, personality),
    controlLevel: 'full',
  };
}

// ─── Cycler helpers (used by the wizard cycler rows) ────────────────────

export const STAFF_ROLES: StaffRole[] = ['hc', 'oc', 'dc', 'gm', 'owner'];
export const BACKGROUNDS: StaffBackground[] = [
  'former_player', 'assistant_coach', 'analytics', 'scouting', 'business_owner',
];
export const PERSONALITIES: StaffPersonality[] = [
  'aggressive', 'balanced', 'tactical', 'developmental', 'risk_taker',
];
export const OFF_PHILOSOPHIES: OffPhilosophy[] = [
  'air_raid', 'west_coast', 'pro_style', 'run_heavy', 'spread_option', 'innovative',
];
export const DEF_PHILOSOPHIES: DefPhilosophy[] = [
  'blitz_heavy', 'zone', 'man_press', 'hybrid', 'turnover_focused',
];
export const IDENTITIES: TeamIdentity[] = [
  'win_now', 'development', 'rebuild', 'draft_scout', 'cap_discipline',
];
export const CONTROL_LEVELS: ControlLevel[] = [
  'full', 'coach_only', 'coordinator_only', 'owner_only', 'sim',
];
export const BODY_TYPES: BodyType[] = ['lean', 'average', 'stocky', 'large'];
export const CLOTHING_STYLES: ClothingStyle[] = [
  'sideline_suit', 'hoodie', 'polo', 'formal', 'tracksuit',
];
export const FACIAL_HAIRS: FacialHair[] = [
  'none', 'stubble', 'light_stubble',
  'mustache', 'pencil_stache',
  'goatee', 'anchor_beard', 'fu_manchu',
  'beard', 'boxed_beard', 'veteran_beard',
  'chinstrap',
];

/** Wrap-around cycler — used by all wizard "◀ X ▶" rows. */
export function cycle<T>(arr: readonly T[], current: T, dir: 1 | -1): T {
  const i = arr.indexOf(current);
  const n = arr.length;
  return arr[(i + dir + n) % n] ?? arr[0]!;
}
