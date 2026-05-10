// GRIDIRON DNA BUILDER™
// ─────────────────────────────────────────────────────────────────────────────
// Phase 3 — Original archetype + attribute + progression system.
//   Pillars: Physical · Technical · Mental · Tendencies · Development Potential
// Pure data + functions. No canvas / engine imports.
// All created players start at 65 OVR regardless of preset (enforced by
// `normalizeAttrsToOvr`); preset choice biases the *shape* of the rating
// distribution, not the ceiling.
// ─────────────────────────────────────────────────────────────────────────────

import type { CareerAttributes } from './career';
import { computeCareerOvr } from './career';

// ── Pillar 1 · Physical ──────────────────────────────────────────────────────
export type Frame = 'Lean' | 'Athletic' | 'Muscular' | 'Powerful' | 'Heavy';
export type Tier = 1 | 2 | 3 | 4 | 5;        // 1 = elite, 5 = below avg

export interface PhysicalTraits {
  frame: Frame;
  speedTier:    Tier;
  strengthTier: Tier;
  agilityTier:  Tier;
  staminaTier:  Tier;
}

// ── Pillar 2 · Technical (sport skills — only relevant fields populated) ─────
export interface TechnicalSkills {
  throwing?:     Tier;
  catching?:     Tier;
  routeRunning?: Tier;
  ballCarrying?: Tier;
  blocking?:     Tier;
  tackling?:     Tier;
  coverage?:     Tier;
  passRush?:     Tier;
  kicking?:      Tier;
}

// ── Pillar 3 · Mental ────────────────────────────────────────────────────────
export interface MentalTraits {
  awareness:   Tier;
  composure:   Tier;       // performance under pressure
  leadership:  Tier;
  footballIQ:  Tier;
  clutch:      Tier;
}

// ── Pillar 4 · Tendencies (max 3 picks; see TENDENCY_POOL) ───────────────────
export type DNATendency =
  // Universal
  | 'film_rat' | 'team_captain' | 'iron_man' | 'gym_rat' | 'student_of_game'
  // Offensive
  | 'aggressive_deep' | 'check_down' | 'scrambler' | 'pocket_passer'
  | 'play_action' | 'rpo' | 'red_zone_target' | 'yac_threat' | 'contested_catch'
  | 'crisp_routes' | 'home_run_hitter' | 'patient_runner' | 'break_tackles'
  | 'pass_catch_back' | 'mauler' | 'finesse_block'
  // Defensive
  | 'edge_speed' | 'bull_rush' | 'spy_qb' | 'gap_shoot' | 'two_gap'
  | 'press_man' | 'zone_drop' | 'jump_routes' | 'big_hitter' | 'blitz_threat';

// ── Pillar 5 · Development Potential ─────────────────────────────────────────
export type DevelopmentTrait = 'Normal' | 'Star' | 'Superstar' | 'X-Factor';

/** XP multiplier per dev trait — applied to all practice / game gains. */
export const DEV_XP_MULT: Record<DevelopmentTrait, number> = {
  Normal:    1.00,
  Star:      1.15,
  Superstar: 1.30,
  'X-Factor': 1.50,
};

/** Cap on lifetime OVR (the player can never grow past this). */
export const DEV_OVR_CAP: Record<DevelopmentTrait, number> = {
  Normal:    86,
  Star:      91,
  Superstar: 96,
  'X-Factor': 99,
};

// ── Animation packages (cosmetic + small gameplay flavor — engine reads later) ─
export type AnimationPackId =
  | 'classic'        | 'rocket_arm' | 'sidearm'  | 'flick'
  | 'pile_breaker'   | 'glide'      | 'snake'    | 'press_jam'
  | 'edge_bend'      | 'plunge'     | 'wrap_form' | 'true_strike';

// ── Signature badges (data only; gameplay hooks land in a later patch) ───────
export type BadgeId =
  | 'gunslinger'      | 'magic_feet'     | 'pocket_presence'  | 'ice_in_veins'
  | 'truck_stick'     | 'second_gear'    | 'glue_hands'       | 'route_artist'
  | 'after_burner'    | 'island_corner'  | 'centerfielder'    | 'edge_demon'
  | 'mountain'        | 'enforcer'       | 'ice_kicker'       | 'film_room'
  | 'captain'         | 'workhorse';

// ─────────────────────────────────────────────────────────────────────────────
// Master DNA object stored on the save slot
// ─────────────────────────────────────────────────────────────────────────────
export interface GridironDNA {
  /** Preset id when the user chose a template; null when fully custom. */
  preset:        DNAPresetId | null;
  isCustom:      boolean;
  inspiredBy:    string;             // "inspired by ___" tagline (presets only)
  playStyle:     string;             // one-line summary

  physical:      PhysicalTraits;
  technical:     TechnicalSkills;
  mental:        MentalTraits;
  tendencies:    DNATendency[];      // max 3
  development:   DevelopmentTrait;

  // Derived (filled by `materializeDNA`)
  signatureBadges: BadgeId[];
  animationPack:   AnimationPackId;
}

// ─────────────────────────────────────────────────────────────────────────────
// Preset templates
// ─────────────────────────────────────────────────────────────────────────────
export type DNAPresetId =
  | 'dual_threat_qb' | 'pocket_surgeon' | 'field_general' | 'improviser'
  | 'power_runner'   | 'home_run_threat'
  | 'route_technician' | 'deep_threat'
  | 'shutdown_corner' | 'ball_hawk'
  | 'pass_rush_monster' | 'run_stuffing_nose'
  | 'lockdown_safety' | 'accurate_kicker';

export interface DNAPreset {
  id:         DNAPresetId;
  name:       string;
  positions:  string[];          // career-position labels this preset fits
  inspiredBy: string;            // legal "inspired by" — never the real name verbatim
  playStyle:  string;            // 1-line summary
  blurb:      string;            // 2-line description
  build:      Omit<GridironDNA, 'preset' | 'isCustom' | 'inspiredBy' | 'playStyle'>;
}

const t = (n: number): Tier => Math.max(1, Math.min(5, n)) as Tier;

export const DNA_PRESETS: DNAPreset[] = [
  // ─── QB (4) ──────────────────────────────────────────────────────────────
  {
    id: 'dual_threat_qb',
    name: 'Dual-Threat QB',
    positions: ['QB'],
    inspiredBy: 'Inspired by Lamar-style mobile QBs',
    playStyle: 'Live arm + elite scramble — collapse pockets answered with feet.',
    blurb: 'Breaks the play, makes you miss in the open field, throws on the move.',
    build: {
      physical:  { frame: 'Athletic', speedTier: t(1), strengthTier: t(3), agilityTier: t(1), staminaTier: t(2) },
      technical: { throwing: t(2), ballCarrying: t(2) },
      mental:    { awareness: t(3), composure: t(2), leadership: t(2), footballIQ: t(3), clutch: t(2) },
      tendencies: ['scrambler', 'play_action', 'aggressive_deep'],
      development: 'Superstar',
      signatureBadges: ['magic_feet', 'gunslinger', 'after_burner'],
      animationPack: 'flick',
    },
  },
  {
    id: 'pocket_surgeon',
    name: 'Pocket Surgeon',
    positions: ['QB'],
    inspiredBy: 'Inspired by Burrow-style operators',
    playStyle: 'Stand tall in chaos, place the ball where only your guy can get it.',
    blurb: 'Anticipation throws, no fear in the pocket, surgical between the numbers.',
    build: {
      physical:  { frame: 'Lean', speedTier: t(4), strengthTier: t(3), agilityTier: t(3), staminaTier: t(3) },
      technical: { throwing: t(1) },
      mental:    { awareness: t(1), composure: t(1), leadership: t(2), footballIQ: t(1), clutch: t(1) },
      tendencies: ['pocket_passer', 'aggressive_deep', 'film_rat'],
      development: 'Superstar',
      signatureBadges: ['pocket_presence', 'gunslinger', 'ice_in_veins'],
      animationPack: 'classic',
    },
  },
  {
    id: 'field_general',
    name: 'Field General',
    positions: ['QB'],
    inspiredBy: 'Inspired by Manning-era system QBs',
    playStyle: 'Pre-snap chess master — checks you out of every losing matchup.',
    blurb: 'Lives at the line of scrimmage. Reads coverage, kills bad plays.',
    build: {
      physical:  { frame: 'Athletic', speedTier: t(5), strengthTier: t(3), agilityTier: t(4), staminaTier: t(3) },
      technical: { throwing: t(2) },
      mental:    { awareness: t(1), composure: t(1), leadership: t(1), footballIQ: t(1), clutch: t(2) },
      tendencies: ['pocket_passer', 'check_down', 'student_of_game'],
      development: 'Star',
      signatureBadges: ['film_room', 'captain', 'pocket_presence'],
      animationPack: 'classic',
    },
  },
  {
    id: 'improviser',
    name: 'The Improviser',
    positions: ['QB'],
    inspiredBy: 'Inspired by Mahomes-style off-platform wizards',
    playStyle: 'Sidearm, no-look, jump-pass — when the script breaks, magic begins.',
    blurb: 'Off-platform throwers who turn busted plays into highlights.',
    build: {
      physical:  { frame: 'Athletic', speedTier: t(3), strengthTier: t(3), agilityTier: t(2), staminaTier: t(2) },
      technical: { throwing: t(1), ballCarrying: t(3) },
      mental:    { awareness: t(2), composure: t(1), leadership: t(2), footballIQ: t(2), clutch: t(1) },
      tendencies: ['aggressive_deep', 'scrambler', 'play_action'],
      development: 'X-Factor',
      signatureBadges: ['gunslinger', 'pocket_presence', 'ice_in_veins'],
      animationPack: 'sidearm',
    },
  },

  // ─── RB (2) ──────────────────────────────────────────────────────────────
  {
    id: 'power_runner',
    name: 'Power Runner',
    positions: ['RB'],
    inspiredBy: 'Inspired by Henry-style downhill bruisers',
    playStyle: 'North-south freight train. Wears defenses down by the 4th quarter.',
    blurb: 'Stiff-arms defenders into the dirt. Best between the tackles.',
    build: {
      physical:  { frame: 'Powerful', speedTier: t(2), strengthTier: t(1), agilityTier: t(3), staminaTier: t(1) },
      technical: { ballCarrying: t(1), blocking: t(3) },
      mental:    { awareness: t(3), composure: t(2), leadership: t(3), footballIQ: t(3), clutch: t(2) },
      tendencies: ['break_tackles', 'patient_runner', 'iron_man'],
      development: 'Star',
      signatureBadges: ['truck_stick', 'workhorse', 'enforcer'],
      animationPack: 'pile_breaker',
    },
  },
  {
    id: 'home_run_threat',
    name: 'Home-Run Threat',
    positions: ['RB'],
    inspiredBy: 'Inspired by Gibbs-style game-breakers',
    playStyle: 'One cut and gone — a 70-yard touchdown lurks every snap.',
    blurb: 'Catches passes, returns kicks, and burns angles in space.',
    build: {
      physical:  { frame: 'Lean', speedTier: t(1), strengthTier: t(4), agilityTier: t(1), staminaTier: t(2) },
      technical: { ballCarrying: t(2), catching: t(2) },
      mental:    { awareness: t(3), composure: t(3), leadership: t(4), footballIQ: t(3), clutch: t(2) },
      tendencies: ['home_run_hitter', 'pass_catch_back', 'yac_threat'],
      development: 'Superstar',
      signatureBadges: ['second_gear', 'after_burner', 'glue_hands'],
      animationPack: 'glide',
    },
  },

  // ─── WR (2) ──────────────────────────────────────────────────────────────
  {
    id: 'route_technician',
    name: 'Route Technician',
    positions: ['WR'],
    inspiredBy: 'Inspired by Jefferson-style craftsmen',
    playStyle: 'Wins with footwork — separation by inches, every snap, every route.',
    blurb: 'Crisp breaks, soft hands, lives in space.',
    build: {
      physical:  { frame: 'Athletic', speedTier: t(2), strengthTier: t(4), agilityTier: t(1), staminaTier: t(2) },
      technical: { catching: t(1), routeRunning: t(1) },
      mental:    { awareness: t(2), composure: t(2), leadership: t(3), footballIQ: t(2), clutch: t(2) },
      tendencies: ['crisp_routes', 'yac_threat', 'film_rat'],
      development: 'Superstar',
      signatureBadges: ['route_artist', 'glue_hands', 'after_burner'],
      animationPack: 'snake',
    },
  },
  {
    id: 'deep_threat',
    name: 'Deep Threat',
    positions: ['WR'],
    inspiredBy: 'Inspired by Hill-style burners',
    playStyle: 'Pure speed kill — corners give you 9 yards of cushion and still bite on the double-move.',
    blurb: 'Track-star fast, lives over the top.',
    build: {
      physical:  { frame: 'Lean', speedTier: t(1), strengthTier: t(5), agilityTier: t(1), staminaTier: t(2) },
      technical: { catching: t(3), routeRunning: t(3) },
      mental:    { awareness: t(3), composure: t(2), leadership: t(4), footballIQ: t(3), clutch: t(2) },
      tendencies: ['aggressive_deep', 'home_run_hitter', 'yac_threat'],
      development: 'X-Factor',
      signatureBadges: ['after_burner', 'second_gear', 'island_corner'],
      animationPack: 'glide',
    },
  },

  // ─── CB (2) ──────────────────────────────────────────────────────────────
  {
    id: 'shutdown_corner',
    name: 'Shutdown Corner',
    positions: ['CB'],
    inspiredBy: 'Inspired by Surtain-style islands',
    playStyle: 'Travel with the WR1 — lock him down, dare them to throw away from you.',
    blurb: 'Press technique, mirror feet, no panic.',
    build: {
      physical:  { frame: 'Athletic', speedTier: t(1), strengthTier: t(3), agilityTier: t(1), staminaTier: t(2) },
      technical: { coverage: t(1), tackling: t(3) },
      mental:    { awareness: t(2), composure: t(1), leadership: t(2), footballIQ: t(2), clutch: t(1) },
      tendencies: ['press_man', 'jump_routes', 'student_of_game'],
      development: 'Superstar',
      signatureBadges: ['island_corner', 'after_burner', 'ice_in_veins'],
      animationPack: 'press_jam',
    },
  },
  {
    id: 'ball_hawk',
    name: 'Ball Hawk',
    positions: ['CB', 'S', 'FS', 'SS'],
    inspiredBy: 'Inspired by Ramsey-style playmakers',
    playStyle: 'Sees the route before the QB throws. Picks live in your highlight reel.',
    blurb: 'High-IQ baiter. Gambles, but rarely loses.',
    build: {
      physical:  { frame: 'Athletic', speedTier: t(2), strengthTier: t(3), agilityTier: t(1), staminaTier: t(2) },
      technical: { coverage: t(1), tackling: t(3), catching: t(2) },
      mental:    { awareness: t(1), composure: t(2), leadership: t(2), footballIQ: t(1), clutch: t(2) },
      tendencies: ['jump_routes', 'zone_drop', 'film_rat'],
      development: 'Superstar',
      signatureBadges: ['centerfielder', 'island_corner', 'film_room'],
      animationPack: 'true_strike',
    },
  },

  // ─── DL / EDGE (2) ───────────────────────────────────────────────────────
  {
    id: 'pass_rush_monster',
    name: 'Pass-Rushing Monster',
    positions: ['DE', 'EDGE', 'OLB'],
    inspiredBy: 'Inspired by Parsons-style hybrid edges',
    playStyle: 'First step that ends drives — bend the edge, chase from the back side.',
    blurb: 'Speed-to-power, relentless motor, can drop into coverage.',
    build: {
      physical:  { frame: 'Powerful', speedTier: t(1), strengthTier: t(2), agilityTier: t(2), staminaTier: t(2) },
      technical: { passRush: t(1), tackling: t(2), coverage: t(4) },
      mental:    { awareness: t(2), composure: t(2), leadership: t(3), footballIQ: t(2), clutch: t(2) },
      tendencies: ['edge_speed', 'bull_rush', 'blitz_threat'],
      development: 'X-Factor',
      signatureBadges: ['edge_demon', 'second_gear', 'enforcer'],
      animationPack: 'edge_bend',
    },
  },
  {
    id: 'run_stuffing_nose',
    name: 'Run-Stuffing Nose',
    positions: ['DT'],
    inspiredBy: 'Inspired by Vea-style mountains',
    playStyle: 'Two-gap anchor — eats double teams so the LBs run free.',
    blurb: 'Immovable in the A-gap. Defenses live and die on his snaps.',
    build: {
      physical:  { frame: 'Heavy', speedTier: t(5), strengthTier: t(1), agilityTier: t(4), staminaTier: t(2) },
      technical: { tackling: t(2), passRush: t(4), blocking: t(3) },
      mental:    { awareness: t(2), composure: t(2), leadership: t(3), footballIQ: t(2), clutch: t(3) },
      tendencies: ['two_gap', 'gap_shoot', 'iron_man'],
      development: 'Star',
      signatureBadges: ['mountain', 'enforcer', 'workhorse'],
      animationPack: 'plunge',
    },
  },

  // ─── S (1) ───────────────────────────────────────────────────────────────
  {
    id: 'lockdown_safety',
    name: 'Lockdown Safety',
    positions: ['FS', 'SS', 'S'],
    inspiredBy: 'Inspired by Fitzpatrick-style centerfielders',
    playStyle: 'Quarterbacks the secondary — lines up the call, then cleans up the mess.',
    blurb: 'Range, instincts, sure tackler in space.',
    build: {
      physical:  { frame: 'Athletic', speedTier: t(2), strengthTier: t(3), agilityTier: t(2), staminaTier: t(2) },
      technical: { coverage: t(1), tackling: t(2), catching: t(3) },
      mental:    { awareness: t(1), composure: t(1), leadership: t(1), footballIQ: t(1), clutch: t(1) },
      tendencies: ['zone_drop', 'big_hitter', 'team_captain'],
      development: 'Superstar',
      signatureBadges: ['centerfielder', 'wrap_form' as BadgeId, 'captain'],
      animationPack: 'wrap_form',
    },
  },

  // ─── K (1) ───────────────────────────────────────────────────────────────
  {
    id: 'accurate_kicker',
    name: 'Accurate Kicker',
    positions: ['K'],
    inspiredBy: 'Inspired by Tucker-style automatics',
    playStyle: 'Money from 55. Crowd noise? Doesn\'t exist.',
    blurb: 'Pure form, ice-cold under pressure.',
    build: {
      physical:  { frame: 'Athletic', speedTier: t(4), strengthTier: t(3), agilityTier: t(3), staminaTier: t(2) },
      technical: { kicking: t(1) },
      mental:    { awareness: t(2), composure: t(1), leadership: t(3), footballIQ: t(2), clutch: t(1) },
      tendencies: ['iron_man', 'film_rat', 'student_of_game'],
      development: 'Star',
      signatureBadges: ['ice_kicker', 'ice_in_veins', 'film_room'],
      animationPack: 'true_strike',
    },
  },
];

/** Lookup a preset by id. */
export function getPreset(id: DNAPresetId): DNAPreset | undefined {
  return DNA_PRESETS.find(p => p.id === id);
}

/** Presets eligible for the given career-position label. */
export function presetsForPosition(pos: string): DNAPreset[] {
  return DNA_PRESETS.filter(p => p.positions.includes(pos));
}

// ─────────────────────────────────────────────────────────────────────────────
// Tendency pool — what the user can pick in CUSTOM mode (max 3)
// ─────────────────────────────────────────────────────────────────────────────
export const TENDENCY_LABELS: Record<DNATendency, string> = {
  film_rat:           'Film Rat',
  team_captain:       'Team Captain',
  iron_man:           'Iron Man',
  gym_rat:            'Gym Rat',
  student_of_game:    'Student of the Game',
  aggressive_deep:    'Aggressive Deep',
  check_down:         'Check Down',
  scrambler:          'Scrambler',
  pocket_passer:      'Pocket Passer',
  play_action:        'Play Action',
  rpo:                'RPO',
  red_zone_target:    'Red-Zone Target',
  yac_threat:         'YAC Threat',
  contested_catch:    'Contested Catch',
  crisp_routes:       'Crisp Routes',
  home_run_hitter:    'Home-Run Hitter',
  patient_runner:     'Patient Runner',
  break_tackles:      'Break Tackles',
  pass_catch_back:    'Pass-Catching Back',
  mauler:             'Mauler',
  finesse_block:      'Finesse Blocker',
  edge_speed:         'Edge Speed',
  bull_rush:          'Bull Rush',
  spy_qb:             'QB Spy',
  gap_shoot:          'Gap Shooter',
  two_gap:            'Two-Gap Anchor',
  press_man:          'Press Man',
  zone_drop:          'Zone Drop',
  jump_routes:        'Jump Routes',
  big_hitter:         'Big Hitter',
  blitz_threat:       'Blitz Threat',
};

const POSITION_TENDENCY_POOL: Record<string, DNATendency[]> = {
  QB:   ['scrambler', 'pocket_passer', 'aggressive_deep', 'check_down', 'play_action', 'rpo', 'film_rat', 'team_captain', 'student_of_game'],
  RB:   ['break_tackles', 'patient_runner', 'home_run_hitter', 'pass_catch_back', 'iron_man', 'red_zone_target', 'gym_rat'],
  WR:   ['crisp_routes', 'yac_threat', 'contested_catch', 'aggressive_deep', 'red_zone_target', 'film_rat'],
  TE:   ['contested_catch', 'red_zone_target', 'crisp_routes', 'mauler', 'yac_threat'],
  OT:   ['mauler', 'finesse_block', 'iron_man', 'gym_rat'],
  G:    ['mauler', 'finesse_block', 'iron_man', 'gym_rat'],
  C:    ['mauler', 'finesse_block', 'team_captain', 'student_of_game', 'film_rat'],
  DT:   ['two_gap', 'gap_shoot', 'bull_rush', 'iron_man', 'gym_rat'],
  DE:   ['edge_speed', 'bull_rush', 'gap_shoot', 'big_hitter', 'gym_rat'],
  EDGE: ['edge_speed', 'bull_rush', 'spy_qb', 'blitz_threat', 'gym_rat'],
  OLB:  ['blitz_threat', 'edge_speed', 'spy_qb', 'zone_drop', 'press_man', 'big_hitter'],
  MLB:  ['big_hitter', 'spy_qb', 'zone_drop', 'blitz_threat', 'team_captain', 'film_rat'],
  CB:   ['press_man', 'zone_drop', 'jump_routes', 'big_hitter', 'film_rat'],
  FS:   ['zone_drop', 'jump_routes', 'big_hitter', 'team_captain', 'film_rat'],
  SS:   ['big_hitter', 'press_man', 'zone_drop', 'blitz_threat', 'team_captain'],
  S:    ['zone_drop', 'big_hitter', 'jump_routes', 'team_captain', 'film_rat'],
  K:    ['iron_man', 'film_rat', 'student_of_game'],
  P:    ['iron_man', 'film_rat', 'student_of_game'],
};

export function tendenciesForPosition(pos: string): DNATendency[] {
  return POSITION_TENDENCY_POOL[pos] ?? POSITION_TENDENCY_POOL['QB']!;
}

// ─────────────────────────────────────────────────────────────────────────────
// DNA → Attribute derivation
// ─────────────────────────────────────────────────────────────────────────────

/** Tier (1=elite, 5=below avg) → attribute delta from a 70 baseline. */
const TIER_DELTA: Record<Tier, number> = { 1: +14, 2: +7, 3: 0, 4: -6, 5: -12 };

/** Apply a DNA's pillars to a base CareerAttributes object (does NOT normalize). */
export function applyDNAToAttributes(base: CareerAttributes, dna: GridironDNA): CareerAttributes {
  const out: CareerAttributes = { ...base };
  const cl = (v: number) => Math.max(40, Math.min(99, Math.round(v)));

  // Physical
  out.spd = cl(out.spd + TIER_DELTA[dna.physical.speedTier]);
  out.acc = cl(out.acc + Math.round(TIER_DELTA[dna.physical.speedTier] * 0.7));
  out.str = cl(out.str + TIER_DELTA[dna.physical.strengthTier]);
  out.agi = cl(out.agi + TIER_DELTA[dna.physical.agilityTier]);
  out.sta = cl(out.sta + Math.round(TIER_DELTA[dna.physical.staminaTier] * 0.6));
  // Frame nudges
  switch (dna.physical.frame) {
    case 'Lean':     out.spd = cl(out.spd + 2); out.str = cl(out.str - 2); break;
    case 'Powerful': out.str = cl(out.str + 3); out.spd = cl(out.spd - 1); break;
    case 'Heavy':    out.str = cl(out.str + 5); out.spd = cl(out.spd - 4); out.agi = cl(out.agi - 2); break;
    case 'Muscular': out.str = cl(out.str + 2); break;
    default: break;
  }

  // Technical (only the populated ones move; unset = no change)
  if (dna.technical.throwing)     { out.thp = cl(out.thp + TIER_DELTA[dna.technical.throwing]);
                                    out.tha = cl(out.tha + TIER_DELTA[dna.technical.throwing]); }
  if (dna.technical.catching)     { out.cat = cl(out.cat + TIER_DELTA[dna.technical.catching]); }
  if (dna.technical.routeRunning) { out.rte = cl(out.rte + TIER_DELTA[dna.technical.routeRunning]); }
  if (dna.technical.tackling)     { out.tak = cl(out.tak + TIER_DELTA[dna.technical.tackling]); }
  if (dna.technical.coverage)     { out.cov = cl(out.cov + TIER_DELTA[dna.technical.coverage]); }
  if (dna.technical.passRush)     { out.psr = cl(out.psr + TIER_DELTA[dna.technical.passRush]); }
  // ballCarrying biases agi+spd modestly (no dedicated rating)
  if (dna.technical.ballCarrying) {
    const d = Math.round(TIER_DELTA[dna.technical.ballCarrying] * 0.4);
    out.agi = cl(out.agi + d); out.acc = cl(out.acc + d);
  }
  // blocking biases str (no dedicated rating)
  if (dna.technical.blocking) {
    out.str = cl(out.str + Math.round(TIER_DELTA[dna.technical.blocking] * 0.5));
  }
  // kicking biases awr (the engine reads spd/awr for K placement)
  if (dna.technical.kicking) {
    out.awr = cl(out.awr + Math.round(TIER_DELTA[dna.technical.kicking] * 0.7));
  }

  // Mental
  out.awr = cl(out.awr + TIER_DELTA[dna.mental.awareness]);
  // Other mental traits don't map 1:1 onto career attributes — they live on the
  // DNA itself and feed the engine's clutch / leadership systems later.

  return out;
}

/** Scale all attributes proportionally so `computeCareerOvr` ≈ targetOvr.
 *  Iteratively nudges each rating; preserves relative shape. */
export function normalizeAttrsToOvr(attrs: CareerAttributes, targetOvr: number): CareerAttributes {
  const out: CareerAttributes = { ...attrs };
  const keys = Object.keys(out) as (keyof CareerAttributes)[];
  for (let i = 0; i < 18; i++) {
    const cur = computeCareerOvr(out);
    const diff = targetOvr - cur;
    if (Math.abs(diff) <= 0) break;
    const step = diff > 0 ? Math.max(1, Math.ceil(diff * 0.6)) : Math.min(-1, Math.floor(diff * 0.6));
    for (const k of keys) {
      out[k] = Math.max(40, Math.min(99, out[k] + step));
    }
  }
  return out;
}

// ─────────────────────────────────────────────────────────────────────────────
// Public helpers used by the wizard / save-slot creation
// ─────────────────────────────────────────────────────────────────────────────

/** Career-mode floor: every player starts here regardless of build. */
export const CAREER_START_OVR = 65;

/** Build a fully-resolved DNA object from a preset. */
export function dnaFromPreset(presetId: DNAPresetId): GridironDNA {
  const p = getPreset(presetId);
  if (!p) return defaultDNA('QB');
  return {
    preset: p.id,
    isCustom: false,
    inspiredBy: p.inspiredBy,
    playStyle: p.playStyle,
    physical:    { ...p.build.physical },
    technical:   { ...p.build.technical },
    mental:      { ...p.build.mental },
    tendencies:  [...p.build.tendencies],
    development: p.build.development,
    signatureBadges: [...p.build.signatureBadges],
    animationPack:   p.build.animationPack,
  };
}

/** Sensible neutral DNA for the given career position (used as CUSTOM seed). */
export function defaultDNA(pos: string): GridironDNA {
  const tech: TechnicalSkills = {};
  if (pos === 'QB') tech.throwing = t(3);
  if (pos === 'RB') { tech.ballCarrying = t(3); tech.catching = t(3); }
  if (pos === 'WR') { tech.catching = t(3); tech.routeRunning = t(3); }
  if (pos === 'TE') { tech.catching = t(3); tech.blocking = t(3); }
  if (pos === 'CB' || pos === 'FS' || pos === 'SS' || pos === 'S') { tech.coverage = t(3); tech.tackling = t(3); }
  if (pos === 'DE' || pos === 'EDGE' || pos === 'OLB' || pos === 'MLB') { tech.tackling = t(3); tech.passRush = t(3); }
  if (pos === 'DT') { tech.tackling = t(3); tech.passRush = t(4); }
  if (pos === 'OT' || pos === 'G' || pos === 'C') tech.blocking = t(3);
  if (pos === 'K' || pos === 'P') tech.kicking = t(3);
  return {
    preset: null,
    isCustom: true,
    inspiredBy: 'Custom build',
    playStyle: 'Your own blueprint.',
    physical: { frame: 'Athletic', speedTier: t(3), strengthTier: t(3), agilityTier: t(3), staminaTier: t(3) },
    technical: tech,
    mental: { awareness: t(3), composure: t(3), leadership: t(3), footballIQ: t(3), clutch: t(3) },
    tendencies: [],
    development: 'Normal',
    signatureBadges: [],
    animationPack: 'classic',
  };
}

/** Display name for a tier (1..5). */
export function tierLabel(n: Tier): string {
  return ['Elite', 'High', 'Average', 'Below Avg', 'Low'][n - 1] ?? 'Average';
}

/** All four development trait options (in display order). */
export const DEV_TRAITS: DevelopmentTrait[] = ['Normal', 'Star', 'Superstar', 'X-Factor'];
