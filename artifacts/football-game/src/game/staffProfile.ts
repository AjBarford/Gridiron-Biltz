/**
 * Staff Identity System — types, defaults, and presets for the Franchise Mode
 * staff member you create or inherit (Head Coach / OC / DC / GM / Owner).
 *
 * Pure data + helpers — no engine dependencies. Read by GameEngine for the
 * staff wizard (franchise_staff_choice / _create / _summary phases) and by
 * franchise sim/AI hooks that consume `philosophy` and `attributes`.
 */
import type { CanonicalFacialHairId } from './appearanceCatalog';
import {
  FACIAL_HAIR_IDS,
  HAIR_STYLES as CANONICAL_HAIR_STYLES,
  normalizeFaceIndex,
  normalizeHairIndex,
  normalizeFacialHairId,
} from './appearanceCatalog';

/** Persisted staff slots. The original five roles remain valid; the added
 * slots are intentionally short ids so old JSON can be upgraded in place. */
export type StaffRole =
  | 'hc' | 'oc' | 'dc' | 'stc' | 'gm' | 'owner'
  | 'qb' | 'rb' | 'wr' | 'te' | 'ol' | 'dl' | 'lb' | 'db' | 'strength';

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
export type FacialHair = CanonicalFacialHairId;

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
  faceIdx: number;         // canonical face preset index
  hairIdx: number;         // canonical hairstyle index (19 = Skin Bald)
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

/** Front-office ratings used by every team's persistent GM. */
export interface GMRoleRatings {
  drafting: number;
  scouting: number;
  trades: number;
  contracts: number;
  riskManagement: number;
}

/** A team-keyed GM profile. Kept compatible with the existing StaffProfile
 * shape so old staff editors and franchise saves can continue to read it. */
export interface TeamGMProfile extends StaffProfile {
  role: 'gm';
  gmRatings: GMRoleRatings;
}

/** Role-specific ratings used by the effects resolver. Keeping these separate
 * from the legacy generic attributes preserves custom staff tuning while
 * making each department's responsibilities explicit. */
export interface StaffRoleRatings {
  playCalling?: number;
  adjustments?: number;
  development?: number;
  fitness?: number;
  recovery?: number;
  drills?: number;
  specialTeams?: number;
  injuryPrevention?: number;
  trust?: number;
  opportunity?: number;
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
  roleRatings?: StaffRoleRatings;
  /** Explicit GM responsibilities. Optional on legacy profiles; normalized on load. */
  gmRatings?: GMRoleRatings;
  controlLevel: ControlLevel;

  contractYearsLeft: number;
  salary: number;
  careerWins: number;
  careerLosses: number;
  championshipRings: number;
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
  stc: 'Special Teams Coordinator',
  gm: 'General Manager',
  owner: 'Team Owner',
  qb: 'Quarterbacks Coach',
  rb: 'Running Backs Coach',
  wr: 'Wide Receivers Coach',
  te: 'Tight Ends Coach',
  ol: 'Offensive Line Coach',
  dl: 'Defensive Line Coach',
  lb: 'Linebackers Coach',
  db: 'Defensive Backs Coach',
  strength: 'Strength & Conditioning',
};

export const STAFF_ROLE_ICON: Record<StaffRole, string> = {
  hc: '📣', oc: '📋', dc: '🛡', stc: '🦶', gm: '📊', owner: '🏟',
  qb: '🎯', rb: '💨', wr: '🏃', te: '🔗', ol: '🧱', dl: '💪',
  lb: '⚡', db: '🔒', strength: '🏋',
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
  none: 'Clean Shaven', stubble: 'Stubble', mustache: 'Mustache',
  goatee: 'Goatee', chinstrap: 'Chin Strap', beard: 'Full Beard',
  veteran_beard: 'Veteran Beard', soul_patch: 'Soul Patch',
  light_stubble: 'Light Stubble', pencil_stache: 'Pencil Mustache',
  thick_mustache: 'Thick Mustache', van_dyke: 'Van Dyke',
  balbo: 'Balbo', viking_beard: 'Viking Beard', designer_stubble: 'Designer Stubble',
  anchor_beard: 'Anchor Beard', fu_manchu: 'Fu Manchu', boxed_beard: 'Boxed Beard',
  short_full_beard: 'Short Full Beard', short_box_beard: 'Short Box Beard',
  extended_goatee: 'Extended Goatee',
  circle_beard: 'Circle Beard', hollywoodian: 'Hollywoodian',
  mutton_chops: 'Mutton Chops', friendly_mutton_chops: 'Friendly Mutton Chops',
  garibaldi: 'Garibaldi', bandholz: 'Bandholz', ducktail: 'Ducktail',
  jawline_beard: 'Jawline Beard', five_oclock_shadow: 'Five O’clock Shadow',
  chevron_mustache: 'Chevron Mustache', horseshoe_mustache: 'Horseshoe Mustache',
  handlebar_mustache: 'Handlebar Mustache', walrus_mustache: 'Walrus Mustache',
  imperial_mustache: 'Imperial Mustache', patchy_beard: 'Patchy Beard',
  neck_beard: 'Neck Beard', chin_curtain: 'Chin Curtain',
  scruffy_beard: 'Scruffy Beard', short_goatee: 'Short Goatee',
  lip_beard: 'Lip Beard', chin_stubble: 'Chin Stubble',
  full_sideburns: 'Full Sideburns', salt_pepper_beard: 'Salt & Pepper Beard',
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
  const pick = <T>(value: unknown, values: readonly T[], fallback: T): T =>
    values.includes(value as T) ? value as T : fallback;
  const intInRange = (value: unknown, fallback: number, min: number, max: number): number => {
    const n = typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : fallback;
    return Math.max(min, Math.min(max, n));
  };
  const raw = a ?? defaultStaffAppearance();
  return {
    ...raw,
    bodyType:    pick(raw.bodyType, BODY_TYPES, 'average'),
    heightIn:    intInRange(raw.heightIn, 71, 60, 84),
    weightLb:    intInRange(raw.weightLb, 195, 140, 340),
    faceIdx:     normalizeFaceIndex(raw.faceIdx),
    hairIdx:     normalizeHairIndex(raw.hairIdx),
    facialHair:  normalizeFacialHairId(raw.facialHair),
    skinTone:    intInRange(raw.skinTone, 2, 0, 7),
    clothing:    pick(raw.clothing, CLOTHING_STYLES, 'sideline_suit'),
    hairColor:   pick(raw.hairColor, HAIR_COLORS, 'brown'),
    eyeColor:    pick(raw.eyeColor, EYE_COLORS, 'brown'),
    eyebrowStyle: pick(raw.eyebrowStyle, EYEBROW_STYLES, 'natural'),
    accessory:   pick(raw.accessory, ACCESSORIES, 'none'),
    tattoos:     pick(raw.tattoos, TATTOOS_LEVELS, 'none'),
    beardColor:  typeof raw.beardColor === 'string' ? raw.beardColor : '#3a2a1a',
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

    // New 2K5 Franchise Extensions
    contractYearsLeft: 2,
    salary: 4,
    careerWins: 0,
    careerLosses: 0,
    championshipRings: 0,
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
    // New 2K5 Franchise Extensions
    contractYearsLeft: 3,
    salary: 4,
    careerWins: 0,
    careerLosses: 0,
    championshipRings: 0,
  };
}

// ─── Expanded staff department + effects model ─────────────────────────────

export type StaffEffectPosition = 'QB' | 'RB' | 'WR' | 'TE' | 'OL' | 'DL' | 'LB' | 'DB' | 'K' | 'P';
export const STAFF_DEPARTMENT_ROLES: readonly StaffRole[] = [
  'hc', 'oc', 'dc', 'stc', 'qb', 'rb', 'wr', 'te', 'ol', 'dl', 'lb', 'db', 'strength',
];

export interface StaffAssignments {
  /** User-controlled staff slots. Missing entries are repaired on load. */
  [role: string]: StaffProfile | undefined;
}

export interface ResolvedStaffEffects {
  /** Multipliers are bounded and are applied once per domain. */
  playCalling: number;
  adjustments: number;
  development: number;
  training: number;
  fatigueRate: number;
  recovery: number;
  injuryRisk: number;
  drills: number;
  specialTeams: number;
  trust: number;
  opportunity: number;
  /** Human-readable explanation for pre-game and career feedback. */
  reasons: string[];
}

const POSITION_COACH_ROLE: Record<StaffEffectPosition, StaffRole> = {
  QB: 'qb', RB: 'rb', WR: 'wr', TE: 'te', OL: 'ol',
  DL: 'dl', LB: 'lb', DB: 'db', K: 'stc', P: 'stc',
};

const ROLE_RATING_LABEL: Record<StaffRole, string> = {
  hc: 'Head Coach', oc: 'Offensive Coordinator', dc: 'Defensive Coordinator',
  stc: 'Special Teams Coordinator', gm: 'General Manager', owner: 'Team Owner',
  qb: 'Quarterbacks Coach', rb: 'Running Backs Coach', wr: 'Wide Receivers Coach',
  te: 'Tight Ends Coach', ol: 'Offensive Line Coach', dl: 'Defensive Line Coach',
  lb: 'Linebackers Coach', db: 'Defensive Backs Coach', strength: 'Strength & Conditioning',
};

function boundedRating(value: number | undefined, fallback = 70): number {
  return Math.max(40, Math.min(99, Number.isFinite(value) ? value! : fallback));
}

function roleRatingsFor(role: StaffRole, attributes: StaffAttributes): StaffRoleRatings {
  const a = (key: keyof StaffAttributes) => boundedRating(attributes[key]);
  switch (role) {
    case 'hc': return { adjustments: a('adaptability'), development: a('playerDevelopment'), trust: a('leadership'), opportunity: a('lockerRoomControl') };
    case 'oc': return { playCalling: a('playCallingIQ'), adjustments: a('adaptability'), development: a('playerDevelopment'), drills: a('playCallingIQ') };
    case 'dc': return { adjustments: a('adaptability'), development: a('playerDevelopment'), drills: a('playCallingIQ') };
    case 'stc': return { specialTeams: a('playCallingIQ'), adjustments: a('adaptability'), drills: a('playCallingIQ') };
    case 'strength': return { fitness: a('playerDevelopment'), recovery: a('adaptability'), injuryPrevention: a('riskManagement'), drills: a('playerDevelopment') };
    case 'gm':
    case 'owner': return { opportunity: a('leadership') };
    default: return { development: a('playerDevelopment'), drills: a('adaptability') };
  }
}

function clampGmRating(value: number | undefined, fallback: number): number {
  return Math.max(40, Math.min(99, Number.isFinite(value) ? value! : fallback));
}

/** Derive the explicit front-office contract from legacy generic attributes. */
export function gmRatingsFor(profile: Pick<StaffProfile, 'attributes' | 'gmRatings'>): GMRoleRatings {
  const a = profile.attributes;
  const current = profile.gmRatings;
  return {
    drafting: clampGmRating(current?.drafting, a.draftStrategy),
    scouting: clampGmRating(current?.scouting, a.scoutingAccuracy),
    trades: clampGmRating(current?.trades, (a.adaptability + a.riskManagement) / 2),
    contracts: clampGmRating(current?.contracts, a.capManagement),
    riskManagement: clampGmRating(current?.riskManagement, a.riskManagement),
  };
}

const GM_FIRST_NAMES = [
  'Avery', 'Bennett', 'Cameron', 'Dorian', 'Emery', 'Jules', 'Kendall', 'Lennox',
  'Marlowe', 'Nico', 'Quincy', 'Remy', 'Soren', 'Tatum', 'Wesley', 'Zane',
  'Arden', 'Blaine', 'Corbin', 'Davis', 'Ellis', 'Gideon', 'Hollis', 'Merritt',
  'Parker', 'Reese', 'Rylan', 'Sterling', 'Teagan', 'Vaughn', 'Whitney', 'Yale',
];
const GM_LAST_NAMES = [
  'Ashford', 'Bellamy', 'Briar', 'Caldwell', 'Cavanaugh', 'Dunmore', 'Everett',
  'Fairchild', 'Graves', 'Halloway', 'Kestrel', 'Langford', 'Marston', 'North',
  'Pemberton', 'Quill', 'Rains', 'Sable', 'Tolliver', 'Underwood', 'Vale',
  'Westbrook', 'Yarrow', 'Zeller', 'Bexley', 'Creston', 'Drayton', 'Farnham',
  'Greenway', 'Huxley', 'Lark', 'Merrick', 'Orwell', 'Prescott', 'Rook',
  'Sinclair', 'Tanner', 'Vesper', 'Wexler', 'Yates',
];

function stableHash(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function stablePick<T>(items: readonly T[], key: string, offset = 0): T {
  return items[(stableHash(`${key}:${offset}`) % items.length)]!;
}

/** Deterministically create a complete GM for a team/era combination. */
export function createTeamGMProfile(teamAbbr: string, season = 2026, eraId = 'modern'): TeamGMProfile {
  const seed = `${eraId}:${season}:${teamAbbr}`;
  const background = stablePick<StaffBackground>(
    ['analytics', 'scouting', 'former_player', 'assistant_coach', 'business_owner'], seed, 1,
  );
  const personality = stablePick<StaffPersonality>(
    ['aggressive', 'balanced', 'tactical', 'developmental', 'risk_taker'], seed, 2,
  );
  const base = buildAttributesFor(background, personality);
  const profile = newStaffDraft('gm') as TeamGMProfile;
  const firstName = stablePick(GM_FIRST_NAMES, seed, 3);
  const lastName = stablePick(GM_LAST_NAMES, seed, 4);
  profile.isCustom = false;
  profile.firstName = firstName;
  profile.lastName = lastName;
  profile.name = `${firstName} ${lastName}`;
  profile.displayName = profile.name;
  profile.age = 34 + (stableHash(seed) % 31);
  profile.background = background;
  profile.personality = personality;
  profile.attributes = base;
  profile.philosophy = {
    off: stablePick<OffPhilosophy>(
      ['air_raid', 'west_coast', 'pro_style', 'run_heavy', 'spread_option', 'innovative'], seed, 5,
    ),
    def: stablePick<DefPhilosophy>(
      ['blitz_heavy', 'zone', 'man_press', 'hybrid', 'turnover_focused'], seed, 6,
    ),
    identity: stablePick<TeamIdentity>(
      ['win_now', 'development', 'rebuild', 'draft_scout', 'cap_discipline'], seed, 7,
    ),
  };
  profile.appearance = {
    ...defaultStaffAppearance(),
    bodyType: stablePick<BodyType>(['lean', 'average', 'stocky', 'large'], seed, 8),
    heightIn: 66 + (stableHash(seed) % 16),
    weightLb: 165 + (stableHash(`${seed}:weight`) % 111),
    faceIdx: normalizeFaceIndex(stableHash(`${seed}:face`)),
    hairIdx: stableHash(`${seed}:hair`) % CANONICAL_HAIR_STYLES.length,
    skinTone: stableHash(`${seed}:skin`) % 8,
    facialHair: stablePick(FACIAL_HAIRS, seed, 9),
    clothing: stablePick<ClothingStyle>(['sideline_suit', 'hoodie', 'polo', 'formal', 'tracksuit'], seed, 10),
    hairColor: stablePick(HAIR_COLORS, seed, 11),
    eyeColor: stablePick(EYE_COLORS, seed, 12),
    eyebrowStyle: stablePick(EYEBROW_STYLES, seed, 13),
    accessory: stablePick(ACCESSORIES, seed, 14),
    tattoos: stablePick(TATTOOS_LEVELS, seed, 15),
  };
  profile.gmRatings = {
    drafting: clampGmRating(base.draftStrategy + (stableHash(`${seed}:draft`) % 9) - 4, 70),
    scouting: clampGmRating(base.scoutingAccuracy + (stableHash(`${seed}:scout`) % 9) - 4, 70),
    trades: clampGmRating((base.adaptability + base.riskManagement) / 2 + (stableHash(`${seed}:trade`) % 9) - 4, 70),
    contracts: clampGmRating(base.capManagement + (stableHash(`${seed}:contract`) % 9) - 4, 70),
    riskManagement: clampGmRating(base.riskManagement + (stableHash(`${seed}:risk`) % 9) - 4, 70),
  };
  profile.roleRatings = roleRatingsFor('gm', profile.attributes);
  return profile;
}

/** Create a neutral inherited staff member for any missing department slot. */
export function defaultStaffProfileForRole(role: StaffRole, teamAbbr = 'TEAM'): StaffProfile {
  const draft = newStaffDraft(role);
  const roleLabel = ROLE_RATING_LABEL[role] ?? role;
  const name = `${teamAbbr} ${roleLabel}`;
  draft.name = name;
  draft.displayName = name;
  draft.firstName = teamAbbr;
  draft.lastName = roleLabel;
  draft.isCustom = false;
  draft.roleRatings = roleRatingsFor(role, draft.attributes);
  if (role === 'stc') draft.philosophy = { ...draft.philosophy, identity: 'win_now' };
  if (role === 'strength') draft.philosophy = { ...draft.philosophy, identity: 'development' };
  return draft;
}

/** Fill missing slots without replacing an existing custom profile. */
export function normalizeStaffAssignments(
  existing: StaffAssignments | null | undefined,
  teamAbbr: string,
  primary?: StaffProfile | null,
): StaffAssignments {
  const out: StaffAssignments = { ...(existing ?? {}) };
  if (primary && !out[primary.role]) out[primary.role] = primary;
  for (const role of STAFF_DEPARTMENT_ROLES) {
    const current = out[role];
    if (!current || typeof current !== 'object') {
      out[role] = defaultStaffProfileForRole(role, teamAbbr);
      continue;
    }
    // Existing v1 profiles may not carry role ratings. Derive only the missing
    // metadata; never rewrite their identity, attributes, or progression.
    current.role = role;
    current.roleRatings = { ...roleRatingsFor(role, current.attributes), ...(current.roleRatings ?? {}) };
    if (role === 'gm') current.gmRatings = gmRatingsFor(current);
    current.name = staffDisplayName(current);
  }
  return out;
}

export function positionGroupForStaff(pos?: string): StaffEffectPosition | undefined {
  if (!pos) return undefined;
  if (pos === 'K' || pos === 'P') return pos;
  if (['LT', 'LG', 'C', 'RG', 'RT', 'OT', 'G'].includes(pos)) return 'OL';
  if (['LE', 'RE', 'DT', 'DE', 'EDGE'].includes(pos)) return 'DL';
  if (['MLB', 'OLB', 'LB'].includes(pos)) return 'LB';
  if (['CB', 'FS', 'SS', 'S'].includes(pos)) return 'DB';
  return (['QB', 'RB', 'WR', 'TE'].includes(pos) ? pos : undefined) as StaffEffectPosition | undefined;
}

function staffRating(profile: StaffProfile | undefined, key: keyof StaffRoleRatings, fallback = 70): number {
  if (!profile) return fallback;
  const direct = profile.roleRatings?.[key];
  if (direct !== undefined) return boundedRating(direct, fallback);
  const generic: Partial<Record<keyof StaffRoleRatings, keyof StaffAttributes>> = {
    playCalling: 'playCallingIQ', adjustments: 'adaptability', development: 'playerDevelopment',
    recovery: 'adaptability', drills: 'playerDevelopment', specialTeams: 'playCallingIQ',
    injuryPrevention: 'riskManagement', trust: 'leadership', opportunity: 'lockerRoomControl',
    fitness: 'playerDevelopment',
  };
  return boundedRating(generic[key] ? profile.attributes[generic[key]!] : fallback, fallback);
}

/**
 * Resolve staff once for a team/phase. Domain ownership is explicit:
 * OC owns play calling, HC+DC share adjustment quality, the position coach
 * owns position development/drills, strength owns fitness/recovery/injury,
 * and STC owns special teams. This prevents the old generic HC bonus from
 * being counted again through every coordinator.
 */
export function resolveStaffEffects(
  assignments: StaffAssignments | null | undefined,
  position?: string,
): ResolvedStaffEffects {
  const staff = assignments ?? {};
  const hc = staff.hc, oc = staff.oc, dc = staff.dc, stc = staff.stc, strength = staff.strength;
  const group = positionGroupForStaff(position);
  const positionCoach = group ? staff[POSITION_COACH_ROLE[group]] : undefined;
  const average = (values: number[], fallback = 70) => values.length
    ? values.reduce((sum, value) => sum + value, 0) / values.length : fallback;
  const pct = (rating: number, scale: number) => Math.max(-scale, Math.min(scale, (rating - 70) / 100));

  const playRating = staffRating(oc, 'playCalling', staffRating(hc, 'playCalling'));
  const adjRating = average([staffRating(hc, 'adjustments'), staffRating(dc, 'adjustments')]);
  const devRating = staffRating(positionCoach, 'development', staffRating(hc, 'development'));
  const drillRating = staffRating(positionCoach, 'drills', staffRating(oc, 'drills', devRating));
  const fitRating = staffRating(strength, 'fitness');
  const recoveryRating = staffRating(strength, 'recovery');
  const preventionRating = staffRating(strength, 'injuryPrevention');
  const stRating = staffRating(stc, 'specialTeams');
  const trustRating = staffRating(hc, 'trust');
  const opportunityRating = staffRating(hc, 'opportunity');
  const reasons: string[] = [];
  if (Math.abs(playRating - 70) >= 5) reasons.push(`OC play calling ${playRating >= 70 ? 'sharpens' : 'limits'} the plan`);
  if (Math.abs(adjRating - 70) >= 5) reasons.push(`HC/DC adjustments ${adjRating >= 70 ? 'improve' : 'slow'} reads`);
  if (group && Math.abs(devRating - 70) >= 5) reasons.push(`${ROLE_RATING_LABEL[POSITION_COACH_ROLE[group]]} development ${devRating >= 70 ? 'adds reps' : 'needs work'}`);
  if (Math.abs(fitRating - 70) >= 5) reasons.push(`Strength staff ${fitRating >= 70 ? 'protects' : 'stresses'} fitness`);
  if (Math.abs(stRating - 70) >= 5 && (group === 'K' || group === 'P')) reasons.push(`STC special-teams detail ${stRating >= 70 ? 'adds precision' : 'costs consistency'}`);

  return {
    playCalling: 1 + pct(playRating, 0.12),
    adjustments: 1 + pct(adjRating, 0.10),
    development: 1 + pct(devRating, 0.18),
    training: 1 + pct(drillRating, 0.15),
    // Lower fatigueRate is better; lower recovery means slower recovery.
    fatigueRate: 1 - pct(fitRating, 0.14),
    recovery: 1 + pct(recoveryRating, 0.20),
    injuryRisk: 1 - pct(preventionRating, 0.18),
    drills: 1 + pct(drillRating, 0.20),
    specialTeams: 1 + pct(stRating, 0.12),
    trust: 1 + pct(trustRating, 0.12),
    opportunity: 1 + pct(opportunityRating, 0.10),
    reasons,
  };
}

export function staffEffectSummary(effects: ResolvedStaffEffects): string[] {
  return [
    `Play calling ${effects.playCalling >= 1 ? '+' : ''}${Math.round((effects.playCalling - 1) * 100)}%`,
    `Development ${effects.development >= 1 ? '+' : ''}${Math.round((effects.development - 1) * 100)}%`,
    `Fatigue ${effects.fatigueRate <= 1 ? '' : '+'}${Math.round((1 - effects.fatigueRate) * 100)}%`,
    `Recovery ${effects.recovery >= 1 ? '+' : ''}${Math.round((effects.recovery - 1) * 100)}%`,
  ];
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
  ...FACIAL_HAIR_IDS,
];

/** Wrap-around cycler — used by all wizard "◀ X ▶" rows. */
export function cycle<T>(arr: readonly T[], current: T, dir: 1 | -1): T {
  const i = arr.indexOf(current);
  const n = arr.length;
  return arr[(i + dir + n) % n] ?? arr[0]!;
}
