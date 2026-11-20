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
  | 'press_man' | 'zone_drop' | 'jump_routes' | 'big_hitter' | 'blitz_threat'
  | 'deep_speed' | 'slot_technician' | 'veteran_savvy' | 'chase_down'
  | 'set_the_edge' | 'coverage_lb' | 'north_south' | 'return_threat';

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
  | 'bazooka'         | 'magic_feet'     | 'pocket_presence'  | 'ice_in_veins'
  | 'truck_stick'     | 'second_gear'    | 'glue_hands'       | 'route_artist'
  | 'after_burner'    | 'island_corner'  | 'centerfielder'    | 'edge_demon'
  | 'mountain'        | 'enforcer'       | 'ice_kicker'       | 'film_room'
  | 'captain'         | 'workhorse'
  // QB
  | 'deep_ball_wizard' | 'red_zone_surgeon' | 'audible_master' | 'no_look_pass' | 'comeback_king'
  // RB
  | 'vision_back' | 'contact_balance' | 'juke_master' | 'goal_line_hammer' | 'pass_pro_back' | 'stiff_arm'
  // WR
  | 'contested_specialist' | 'slot_wizard' | 'deep_threat_menace' | 'yac_machine' | 'red_zone_specialist'
  // TE
  | 'mismatch_nightmare' | 'move_tight_end' | 'inline_enforcer'
  // EDGE / defensive line
  | 'edge_bend' | 'speed_to_power' | 'corner_turner' | 'strip_sack' | 'qb_hunter' | 'chaos_agent' | 'contain_closer'
  // Defensive tackles
  | 'pocket_collider' | 'double_team_eater' | 'gap_wrecker' | 'run_anchor' | 'swim_artist' | 'interior_enforcer'
  // Linebackers
  | 'blitz_missile' | 'run_fit' | 'spy_master' | 'hook_zone' | 'tackle_machine' | 'green_dot' | 'pursuit_angle'
  // Cornerbacks
  | 'press_jammer' | 'mirror_match' | 'route_closer' | 'ballhawk' | 'punch_out' | 'recovery_artist'
  // Safeties
  | 'robber' | 'deep_sentinel' | 'alley_enforcer' | 'bait_master' | 'last_line'
  // Specialists
  | 'long_range' | 'clutch_leg' | 'coffin_corner' | 'pin_deep' | 'hang_time'
  // Additional offensive identities
  | 'release_artist' | 'pocket_anchor' | 'pull_leader'
  | 'track_star' | 'veteran_instinct' | 'set_edge' | 'slot_lockdown';

/** Ranked tiers, lowest to highest. */
export type BadgeRank = 'Normal' | 'Stud' | 'Starter' | 'Star' | 'Superstar' | 'Elite';

export interface RankedBadge {
  id: BadgeId;
  rank: BadgeRank;
  /** 0..100 progress toward the next tier. Stored so franchise growth is stable. */
  progress: number;
}

export interface BadgeDefinition {
  id: BadgeId;
  label: string;
  icon: string;
  positions: string[];
  activation: string;
}

export const BADGE_RANK_ORDER: BadgeRank[] = ['Normal', 'Stud', 'Starter', 'Star', 'Superstar', 'Elite'];
export const BADGE_RANK_COLORS: Record<BadgeRank, string> = {
  Normal: '#9aa7b4',
  Stud: '#cd7f32',
  Starter: '#d5dde5',
  Star: '#f2c94c',
  Superstar: '#63d9ff',
  Elite: '#d991ff',
};
export const BADGE_RANK_GAMEPLAY_SCALE: Record<BadgeRank, number> = {
  Normal: 0.72,
  Stud: 0.82,
  Starter: 0.92,
  Star: 1,
  Superstar: 1.1,
  Elite: 1.18,
};
export const BADGE_RANK_XP_MULT: Record<BadgeRank, number> = {
  Normal: 1,
  Stud: 1.01,
  Starter: 1.025,
  Star: 1.04,
  Superstar: 1.06,
  Elite: 1.08,
};
/** Two-letter glyph for compact roster-row rendering (Star/Starter/Superstar/Stud all start with "S"). */
export const BADGE_RANK_ABBR: Record<BadgeRank, string> = {
  Normal: 'NM',
  Stud: 'SD',
  Starter: 'SR',
  Star: 'ST',
  Superstar: 'SS',
  Elite: 'EL',
};

const badge = (id: BadgeId, label: string, icon: string, positions: string[], activation: string): BadgeDefinition =>
  ({ id, label, icon, positions, activation });

export const BADGE_DEFINITIONS: Record<BadgeId, BadgeDefinition> = {
  bazooka: badge('bazooka', 'Bazooka', '➤', ['QB'], 'Deep or tight-window throw with a set platform.'),
  magic_feet: badge('magic_feet', 'Magic Feet', '✦', ['QB'], 'Escapes pressure or throws accurately on the move.'),
  pocket_presence: badge('pocket_presence', 'Pocket Presence', '⌂', ['QB'], 'Reads pressure and finds a safe answer.'),
  ice_in_veins: badge('ice_in_veins', 'Ice in Veins', '♦', ['QB', 'K', 'P'], 'Late-game or high-leverage snap.'),
  truck_stick: badge('truck_stick', 'Truck Stick', '▲', ['RB', 'TE'], 'Meets a lighter tackler with momentum.'),
  second_gear: badge('second_gear', 'Second Gear', '»', ['RB', 'WR', 'TE'], 'Hits daylight after the first level.'),
  glue_hands: badge('glue_hands', 'Glue Hands', '●', ['RB', 'WR', 'TE'], 'Catch at the target point, especially in traffic.'),
  route_artist: badge('route_artist', 'Route Artist', '⌁', ['WR', 'TE'], 'Breaks at the correct depth against leverage.'),
  after_burner: badge('after_burner', 'After Burner', '↑', ['RB', 'WR', 'CB', 'S'], 'Accelerates into open grass.'),
  island_corner: badge('island_corner', 'Island Corner', '◇', ['CB', 'S', 'FS', 'SS'], 'Maintains man leverage against a primary target.'),
  centerfielder: badge('centerfielder', 'Centerfielder', '⌒', ['CB', 'S', 'FS', 'SS'], 'Reads the throw from deep zone.'),
  edge_demon: badge('edge_demon', 'Edge Demon', '↗', ['DE', 'EDGE', 'OLB'], 'Wins the corner without abandoning contain.'),
  mountain: badge('mountain', 'Mountain', '■', ['OL', 'C', 'LG', 'RG', 'LT', 'RT', 'DT', 'TE'], 'Anchors a power collision or double team.'),
  enforcer: badge('enforcer', 'Enforcer', '✚', ['DL', 'DE', 'DT', 'EDGE', 'LB', 'MLB', 'OLB', 'S'], 'Closes a legal tackle window with leverage.'),
  ice_kicker: badge('ice_kicker', 'Ice Kicker', '†', ['K', 'P'], 'High-pressure kick with stable timing.'),
  film_room: badge('film_room', 'Film Room', '▤', ['QB', 'LB', 'MLB', 'CB', 'S'], 'Recognizes a repeated tendency after evidence.'),
  captain: badge('captain', 'Captain', '★', ['QB', 'C', 'LB', 'MLB', 'S'], 'Keeps nearby teammates composed after adversity.'),
  workhorse: badge('workhorse', 'Workhorse', '◆', ['RB', 'TE', 'DL', 'LB'], 'Sustains effectiveness through a heavy workload.'),

  // ── QB (+5) ──────────────────────────────────────────────────────────────
  deep_ball_wizard: badge('deep_ball_wizard', 'Deep Ball Wizard', '☄', ['QB'], 'Drops a rainbow throw into stride 40+ yards downfield.'),
  red_zone_surgeon: badge('red_zone_surgeon', 'Red Zone Surgeon', '⊕', ['QB'], 'Threads a throw into a tight window inside the 20.'),
  audible_master: badge('audible_master', 'Audible Master', '⌘', ['QB'], 'Checks into the right play before the snap.'),
  no_look_pass: badge('no_look_pass', 'No-Look Passer', '◉', ['QB'], 'Holds the safety with his eyes before delivering elsewhere.'),
  comeback_king: badge('comeback_king', 'Comeback King', '⏫', ['QB'], 'Drives the offense while trailing in the fourth quarter.'),

  // ── RB (+6) ──────────────────────────────────────────────────────────────
  vision_back: badge('vision_back', 'Vision Back', '◈', ['RB'], 'Sees the cutback lane before it fully opens.'),
  contact_balance: badge('contact_balance', 'Contact Balance', '⚖', ['RB'], 'Absorbs an arm tackle and stays on his feet.'),
  juke_master: badge('juke_master', 'Juke Master', '⤳', ['RB', 'WR'], 'Makes a defender miss in the open field with a move.'),
  goal_line_hammer: badge('goal_line_hammer', 'Goal-Line Hammer', '▼', ['RB', 'FB'], 'Finishes a run inside the 5-yard line.'),
  pass_pro_back: badge('pass_pro_back', 'Pass-Pro Anchor', '⛨', ['RB'], 'Picks up a blitzer in protection.'),
  stiff_arm: badge('stiff_arm', 'Stiff-Arm Specialist', '✋', ['RB'], 'Extends and sheds a diving tackler.'),

  // ── WR (+5) ──────────────────────────────────────────────────────────────
  contested_specialist: badge('contested_specialist', 'Contested Specialist', '⤒', ['WR', 'TE'], 'Wins a 50/50 ball at the highest point.'),
  slot_wizard: badge('slot_wizard', 'Slot Wizard', '⟡', ['WR'], 'Separates on a quick-breaking route from the slot.'),
  deep_threat_menace: badge('deep_threat_menace', 'Deep Threat Menace', '➶', ['WR'], 'Runs past coverage on a vertical route.'),
  yac_machine: badge('yac_machine', 'YAC Machine', '⇶', ['WR', 'RB', 'TE'], 'Turns a short catch into extra yards after contact.'),
  red_zone_specialist: badge('red_zone_specialist', 'Red-Zone Specialist', '⊛', ['WR', 'TE'], 'Comes down with a catch inside the 10-yard line.'),

  // ── TE (+3) ──────────────────────────────────────────────────────────────
  mismatch_nightmare: badge('mismatch_nightmare', 'Mismatch Nightmare', '⧉', ['TE'], 'Wins a route against a linebacker or safety.'),
  move_tight_end: badge('move_tight_end', 'Move Tight End', '⇄', ['TE'], 'Creates separation from an in-line or flexed alignment.'),
  inline_enforcer: badge('inline_enforcer', 'In-Line Enforcer', '▣', ['TE'], 'Seals the edge or wins a run-blocking rep in-line.'),

  // ── Defensive front: EDGE / rushers ─────────────────────────────────────
  edge_bend: badge('edge_bend', 'Edge Bend', '◜', ['DE', 'EDGE', 'LE', 'RE', 'OLB'], 'Turns the corner without losing speed or contain.'),
  speed_to_power: badge('speed_to_power', 'Speed to Power', '↯', ['DE', 'EDGE', 'LE', 'RE', 'OLB'], 'Converts get-off speed into a long-arm rush.'),
  corner_turner: badge('corner_turner', 'Corner Turner', '◥', ['DE', 'EDGE', 'LE', 'RE', 'OLB'], 'Wins the outside shoulder and shortens the path to the QB.'),
  strip_sack: badge('strip_sack', 'Strip-Sack Artist', '⚡', ['DE', 'EDGE', 'LE', 'RE', 'OLB'], 'Targets the throwing arm when the QB is wrapped up.'),
  qb_hunter: badge('qb_hunter', 'QB Hunter', '☠', ['DE', 'EDGE', 'LE', 'RE', 'OLB'], 'Finishes a pressure instead of running past the pocket.'),
  chaos_agent: badge('chaos_agent', 'Chaos Agent', '✹', ['DE', 'EDGE', 'LE', 'RE', 'OLB'], 'Creates pressure from a stunt, counter, or late pursuit angle.'),
  contain_closer: badge('contain_closer', 'Contain Closer', '◁', ['DE', 'EDGE', 'LE', 'RE', 'OLB'], 'Keeps outside leverage while closing down a scramble lane.'),

  // ── Defensive front: tackles ────────────────────────────────────────────
  pocket_collider: badge('pocket_collider', 'Pocket Collider', '▰', ['DL', 'DT'], 'Compresses the pocket so edge rushers can finish.'),
  double_team_eater: badge('double_team_eater', 'Double-Team Eater', '▦', ['DL', 'DT'], 'Occupies two blockers and keeps the linebackers clean.'),
  gap_wrecker: badge('gap_wrecker', 'Gap Wrecker', '✖', ['DL', 'DT'], 'Splits a gap before the run can develop.'),
  run_anchor: badge('run_anchor', 'Run Anchor', '⚓', ['DL', 'DT'], 'Holds the point against a downhill double team.'),
  swim_artist: badge('swim_artist', 'Swim Artist', '∿', ['DL', 'DT'], 'Uses quick hands to cross the blocker’s face.'),
  interior_enforcer: badge('interior_enforcer', 'Interior Enforcer', '✚', ['DL', 'DT'], 'Turns a square collision into a violent, legal stop.'),

  // ── Linebackers ─────────────────────────────────────────────────────────
  blitz_missile: badge('blitz_missile', 'Blitz Missile', '➹', ['LB', 'MLB', 'OLB'], 'Arrives through the crease before the protection can sort.'),
  run_fit: badge('run_fit', 'Run-Fit Reader', '⌖', ['LB', 'MLB', 'OLB'], 'Fits the correct gap instead of chasing the first motion.'),
  spy_master: badge('spy_master', 'Spy Master', '◎', ['LB', 'MLB', 'OLB'], 'Mirrors a mobile QB and closes the escape window.'),
  hook_zone: badge('hook_zone', 'Hook-Zone Hawk', '⌒', ['LB', 'MLB', 'OLB'], 'Sits under crossing routes and squeezes throwing lanes.'),
  tackle_machine: badge('tackle_machine', 'Tackle Machine', '▣', ['LB', 'MLB', 'OLB'], 'Wraps up in space and limits yards after contact.'),
  green_dot: badge('green_dot', 'Green Dot', '●', ['LB', 'MLB'], 'Recognizes formation changes and gets the front aligned.'),
  pursuit_angle: badge('pursuit_angle', 'Pursuit Angle', '↗', ['LB', 'MLB', 'OLB'], 'Takes the shortest realistic path to the ball carrier.'),

  // ── Cornerbacks ─────────────────────────────────────────────────────────
  press_jammer: badge('press_jammer', 'Press Jammer', '⊣', ['CB'], 'Disrupts the release without losing the route leverage.'),
  mirror_match: badge('mirror_match', 'Mirror Match', '≋', ['CB'], 'Matches the receiver’s break with a low wasted step count.'),
  route_closer: badge('route_closer', 'Route Closer', '⌁', ['CB'], 'Reads the stem and closes before the ball arrives.'),
  ballhawk: badge('ballhawk', 'Ballhawk', '◇', ['CB', 'S', 'FS', 'SS'], 'Tracks the passer’s eyes and attacks the catch point.'),
  punch_out: badge('punch_out', 'Punch-Out', '✦', ['CB', 'S', 'FS', 'SS'], 'Targets the ball after securing leverage on the tackle.'),
  recovery_artist: badge('recovery_artist', 'Recovery Artist', '↺', ['CB', 'S', 'FS', 'SS'], 'Recovers from a stumble and stays in the play.'),

  // ── Safeties ────────────────────────────────────────────────────────────
  robber: badge('robber', 'Robber', '⌞', ['S', 'FS', 'SS'], 'Reads the QB and cuts an underneath route from depth.'),
  deep_sentinel: badge('deep_sentinel', 'Deep Sentinel', '△', ['S', 'FS', 'SS'], 'Protects the deepest threat and erases explosive plays.'),
  alley_enforcer: badge('alley_enforcer', 'Alley Enforcer', '➤', ['S', 'FS', 'SS'], 'Arrives downhill with leverage on perimeter runs.'),
  bait_master: badge('bait_master', 'Bait Master', '◌', ['S', 'FS', 'SS'], 'Shows a window, then closes it when the QB commits.'),
  last_line: badge('last_line', 'Last Line', '⬟', ['S', 'FS', 'SS'], 'Prevents the final missed tackle from becoming six points.'),

  // ── Specialists ─────────────────────────────────────────────────────────
  long_range: badge('long_range', 'Long Range', '↗', ['K'], 'Keeps enough leg to threaten from beyond  fifty yards.'),
  clutch_leg: badge('clutch_leg', 'Clutch Leg', '♦', ['K'], 'Keeps the strike calm in a high-leverage moment.'),
  coffin_corner: badge('coffin_corner', 'Coffin Corner', '⌟', ['P'], 'Places a punt away from the return lane near the sideline.'),
  pin_deep: badge('pin_deep', 'Pin Deep', '⌄', ['P'], 'Combines hang time and placement to trap a returner deep.'),
  track_star: badge('track_star', 'Track Star', '⟳', ['WR', 'RB', 'CB'], 'Separates vertically and finishes with a second gear.'),
  veteran_instinct: badge('veteran_instinct', 'Veteran Instinct', '⌖', ['LB', 'S', 'FS', 'SS', 'CB', 'WR'], 'Reads formation and ball before the play fully develops.'),
  set_edge: badge('set_edge', 'Set the Edge', '◃', ['LT', 'RT', 'DE', 'EDGE', 'OLB'], 'Keeps outside leverage and forces the run back inside.'),
  slot_lockdown: badge('slot_lockdown', 'Slot Lockdown', '⊠', ['CB', 'WR'], 'Wins leverage in the slot against option routes.'),
  hang_time: badge('hang_time', 'Hang Time', '⌁', ['P'], 'Gives coverage units time to arrive before the return begins.'),

  // ── Additional offensive identities ─────────────────────────────────────
  release_artist: badge('release_artist', 'Release Artist', '⇥', ['WR', 'TE'], 'Wins the first three steps against press coverage.'),
  pocket_anchor: badge('pocket_anchor', 'Pocket Anchor', '▥', ['OL', 'C', 'LG', 'RG', 'LT', 'RT'], 'Keeps the pocket firm against a power rush.'),
  pull_leader: badge('pull_leader', 'Pull Leader', '↪', ['OL', 'LG', 'RG'], 'Gets across the formation and leads the run through the crease.'),
};

export interface NamedPlayerIdentity {
  name: string;
  title: string;
  badges: Array<{ id: BadgeId; rank: BadgeRank }>;
}

export const NAMED_PLAYER_IDENTITIES: Record<string, NamedPlayerIdentity> = {
  'patrick malone': {
    name: 'Patrick Malone', title: 'The Improviser',
    badges: [{ id: 'bazooka', rank: 'Elite' }, { id: 'magic_feet', rank: 'Superstar' }, { id: 'ice_in_veins', rank: 'Elite' }],
  },
  'johnny chase': {
    name: 'Johnny Chase', title: 'Boundary King',
    badges: [{ id: 'route_artist', rank: 'Superstar' }, { id: 'glue_hands', rank: 'Elite' }, { id: 'after_burner', rank: 'Superstar' }],
  },
  'nathan brooks': {
    name: 'Nathan Brooks', title: 'The Cannon',
    badges: [{ id: 'bazooka', rank: 'Elite' }, { id: 'pocket_presence', rank: 'Superstar' }, { id: 'magic_feet', rank: 'Star' }],
  },
  'marcus coleman': {
    name: 'Marcus Coleman', title: 'One-Cut Lightning',
    badges: [{ id: 'second_gear', rank: 'Superstar' }, { id: 'after_burner', rank: 'Star' }, { id: 'workhorse', rank: 'Starter' }],
  },
  'koa nakoa': {
    name: 'Koa Nakoa', title: 'Alpha Route',
    badges: [{ id: 'yac_machine', rank: 'Elite' }, { id: 'glue_hands', rank: 'Superstar' }, { id: 'deep_threat_menace', rank: 'Star' }],
  },
  'tremaine bridges': {
    name: 'Tremaine Bridges', title: 'The Mismatch',
    badges: [{ id: 'mismatch_nightmare', rank: 'Elite' }, { id: 'glue_hands', rank: 'Superstar' }, { id: 'route_artist', rank: 'Star' }],
  },
  'marcus granger': {
    name: 'Marcus Granger', title: 'The Edge Nightmare',
    badges: [{ id: 'corner_turner', rank: 'Elite' }, { id: 'speed_to_power', rank: 'Superstar' }, { id: 'strip_sack', rank: 'Star' }],
  },
  'm. parsons': {
    name: 'M. Parsons', title: 'The Chess Piece',
    badges: [{ id: 'chaos_agent', rank: 'Elite' }, { id: 'blitz_missile', rank: 'Superstar' }, { id: 'contain_closer', rank: 'Star' }],
  },
  'c. jones': {
    name: 'C. Jones', title: 'Pocket Collapse',
    badges: [{ id: 'pocket_collider', rank: 'Elite' }, { id: 'double_team_eater', rank: 'Superstar' }, { id: 'gap_wrecker', rank: 'Star' }],
  },
  'f. warner': {
    name: 'F. Warner', title: 'The Green Dot',
    badges: [{ id: 'green_dot', rank: 'Elite' }, { id: 'run_fit', rank: 'Superstar' }, { id: 'hook_zone', rank: 'Star' }],
  },
  'r. smith': {
    name: 'R. Smith', title: 'Every-Gap Captain',
    badges: [{ id: 'run_fit', rank: 'Elite' }, { id: 'tackle_machine', rank: 'Superstar' }, { id: 'spy_master', rank: 'Star' }],
  },
  'p. surtain ii': {
    name: 'P. Surtain II', title: 'The Eraser',
    badges: [{ id: 'mirror_match', rank: 'Elite' }, { id: 'press_jammer', rank: 'Superstar' }, { id: 'route_closer', rank: 'Star' }],
  },
  'j. tucker': {
    name: 'J. Tucker', title: 'Range and Ice',
    badges: [{ id: 'long_range', rank: 'Elite' }, { id: 'clutch_leg', rank: 'Superstar' }, { id: 'ice_kicker', rank: 'Star' }],
  },
  'm. dickson': {
    name: 'M. Dickson', title: 'The Pin Specialist',
    badges: [{ id: 'hang_time', rank: 'Elite' }, { id: 'pin_deep', rank: 'Superstar' }, { id: 'coffin_corner', rank: 'Star' }],
  },
};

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
  rankedBadges?: RankedBadge[];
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
      signatureBadges: ['magic_feet', 'bazooka', 'after_burner'],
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
      signatureBadges: ['pocket_presence', 'bazooka', 'ice_in_veins'],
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
      signatureBadges: ['bazooka', 'pocket_presence', 'ice_in_veins'],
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
  deep_speed:         'Deep Speed',
  slot_technician:    'Slot Technician',
  veteran_savvy:      'Veteran Savvy',
  chase_down:         'Chase Down',
  set_the_edge:       'Set the Edge',
  coverage_lb:        'Coverage Linebacker',
  north_south:        'North-South Runner',
  return_threat:      'Return Threat',
};

const POSITION_TENDENCY_POOL: Record<string, DNATendency[]> = {
  QB:   ['scrambler', 'pocket_passer', 'aggressive_deep', 'check_down', 'play_action', 'rpo', 'film_rat', 'team_captain', 'student_of_game'],
  RB:   ['break_tackles', 'patient_runner', 'home_run_hitter', 'pass_catch_back', 'iron_man', 'red_zone_target', 'gym_rat', 'north_south', 'return_threat'],
  WR:   ['crisp_routes', 'yac_threat', 'contested_catch', 'aggressive_deep', 'red_zone_target', 'film_rat', 'deep_speed', 'slot_technician', 'return_threat'],
  TE:   ['contested_catch', 'red_zone_target', 'crisp_routes', 'mauler', 'yac_threat', 'veteran_savvy'],
  OT:   ['mauler', 'finesse_block', 'iron_man', 'gym_rat', 'set_the_edge'],
  G:    ['mauler', 'finesse_block', 'iron_man', 'gym_rat'],
  C:    ['mauler', 'finesse_block', 'team_captain', 'student_of_game', 'film_rat'],
  DT:   ['two_gap', 'gap_shoot', 'bull_rush', 'iron_man', 'gym_rat'],
  DE:   ['edge_speed', 'bull_rush', 'gap_shoot', 'big_hitter', 'gym_rat', 'set_the_edge', 'chase_down'],
  EDGE: ['edge_speed', 'bull_rush', 'spy_qb', 'blitz_threat', 'gym_rat', 'set_the_edge', 'chase_down'],
  OLB:  ['blitz_threat', 'edge_speed', 'spy_qb', 'zone_drop', 'press_man', 'big_hitter', 'coverage_lb', 'chase_down'],
  MLB:  ['big_hitter', 'spy_qb', 'zone_drop', 'blitz_threat', 'team_captain', 'film_rat', 'coverage_lb', 'veteran_savvy'],
  CB:   ['press_man', 'zone_drop', 'jump_routes', 'big_hitter', 'film_rat', 'slot_technician', 'chase_down'],
  FS:   ['zone_drop', 'jump_routes', 'big_hitter', 'team_captain', 'film_rat', 'veteran_savvy'],
  SS:   ['big_hitter', 'press_man', 'zone_drop', 'blitz_threat', 'team_captain', 'veteran_savvy', 'chase_down'],
  S:    ['zone_drop', 'big_hitter', 'jump_routes', 'team_captain', 'film_rat', 'veteran_savvy'],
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

/**
 * Materialize the same DNA vocabulary for ordinary franchise/era players.
 *
 * Career players already carry a fully authored DNA object. Live franchise
 * rosters usually only carry ratings and tendency tags, so this adapter gives
 * those players a stable identity without expanding every roster record or
 * inventing a second save format. The seed makes ties vary by player number,
 * while the ratings remain the authority for strength of the profile.
 */
export function materializeGameplayDNA(
  ratings: Record<string, any> | null | undefined,
  role: string,
  seed = 0,
): GridironDNA {
  const r = ratings ?? {};
  const n = (key: string, fallback: number) =>
    typeof r[key] === 'number' ? r[key] : fallback;
  const ovr = n('ovr', 70);
  const tier = (value: number): Tier =>
    value >= 92 ? 1 : value >= 84 ? 2 : value >= 74 ? 3 : value >= 62 ? 4 : 5;
  const speed = n('spd', 70);
  const strength = n('str', 70);
  const agility = n('agi', 70);
  const awareness = n('awr', 70);
  const tendencies = Array.isArray(r.tend)
    ? r.tend.filter((value: unknown): value is DNATendency =>
      typeof value === 'string' && value in TENDENCY_LABELS,
    ).slice(0, 3)
    : [];
  const has = (tag: DNATendency) => tendencies.includes(tag);
  const pick = <T>(values: readonly T[]): T => values[Math.abs(seed) % values.length]!;
  const normalizedRole = role.toUpperCase();
  const isEdge = ['DE', 'EDGE', 'LE', 'RE'].includes(normalizedRole);
  const isInteriorDL = ['DL', 'DT'].includes(normalizedRole);
  const isLinebacker = ['LB', 'MLB', 'OLB'].includes(normalizedRole);
  const isCorner = ['CB', 'DB'].includes(normalizedRole);
  const isSafety = ['S', 'FS', 'SS'].includes(normalizedRole);

  let animationPack: AnimationPackId = 'classic';
  let signatureBadges: BadgeId[] = [];
  if (role === 'QB') {
    animationPack = has('scrambler') || speed >= 84 ? 'sidearm' : has('aggressive_deep') ? 'rocket_arm' : 'classic';
    signatureBadges = [];
    if (has('scrambler')) signatureBadges.push('magic_feet');
    if (has('aggressive_deep')) signatureBadges.push('bazooka', 'deep_ball_wizard');
    if (has('pocket_passer')) signatureBadges.push('pocket_presence');
    if (has('play_action') || has('rpo')) signatureBadges.push('audible_master');
    if (has('check_down')) signatureBadges.push('comeback_king');
    if (has('team_captain')) signatureBadges.push('captain');
    if (has('student_of_game') || has('film_rat')) signatureBadges.push('film_room');
    if (awareness >= 92) signatureBadges.push('no_look_pass');
    if (!signatureBadges.length) signatureBadges.push('pocket_presence');
  } else if (role === 'RB') {
    animationPack = has('break_tackles') || strength >= 84 ? 'pile_breaker' : speed >= 88 ? 'glide' : 'snake';
    signatureBadges = [];
    if (has('break_tackles')) signatureBadges.push('truck_stick', 'contact_balance');
    if (speed >= 88) signatureBadges.push('second_gear');
    if (has('patient_runner')) signatureBadges.push('vision_back');
    if (has('home_run_hitter')) signatureBadges.push('juke_master');
    if (has('pass_catch_back')) signatureBadges.push('yac_machine');
    if (has('red_zone_target')) signatureBadges.push('goal_line_hammer');
    if (has('iron_man') || has('gym_rat')) signatureBadges.push('workhorse');
    if (strength >= 88) signatureBadges.push('stiff_arm');
    if (!signatureBadges.length) signatureBadges.push('workhorse');
  } else if (role === 'WR') {
    animationPack = has('crisp_routes') || agility >= 86 ? 'snake' : speed >= 90 ? 'glide' : 'classic';
    signatureBadges = [];
    if (has('crisp_routes')) signatureBadges.push('route_artist');
    if (has('contested_catch')) signatureBadges.push('glue_hands', 'contested_specialist');
    if (speed >= 90 || has('aggressive_deep')) signatureBadges.push('after_burner', 'deep_threat_menace');
    if (has('yac_threat')) signatureBadges.push('yac_machine');
    if (has('red_zone_target')) signatureBadges.push('red_zone_specialist');
    if (agility >= 90) signatureBadges.push('juke_master', 'slot_wizard');
    if (has('film_rat')) signatureBadges.push('film_room');
    if (!signatureBadges.length) signatureBadges.push('after_burner');
  } else if (role === 'TE') {
    animationPack = has('mauler') ? 'plunge' : 'true_strike';
    signatureBadges = [];
    if (has('mauler')) signatureBadges.push('mountain', 'inline_enforcer');
    if (has('contested_catch')) signatureBadges.push('glue_hands', 'contested_specialist');
    if (has('red_zone_target')) signatureBadges.push('red_zone_specialist', 'mismatch_nightmare');
    if (has('crisp_routes')) signatureBadges.push('route_artist', 'move_tight_end');
    if (has('yac_threat')) signatureBadges.push('yac_machine');
    if (!signatureBadges.length) signatureBadges.push('glue_hands');
  } else if (['C', 'LG', 'RG', 'LT', 'RT', 'OL', 'T', 'G'].includes(normalizedRole)) {
    animationPack = has('finesse_block') || agility >= 80 ? 'edge_bend' : 'plunge';
    signatureBadges = [];
    if (has('finesse_block') || agility >= 82) signatureBadges.push('pull_leader');
    if (strength >= 86) signatureBadges.push('pocket_anchor');
    if (has('mauler')) signatureBadges.push('mountain');
    if (!signatureBadges.length) signatureBadges.push('mountain');
  } else if (isEdge) {
    animationPack = has('edge_speed') || speed >= 84 ? 'edge_bend' : 'plunge';
    signatureBadges = ['edge_demon'];
    if (speed >= 86 || has('edge_speed')) signatureBadges.push('edge_bend');
    if (strength >= 84 || n('pwm', 70) >= 86) signatureBadges.push('speed_to_power');
    if (n('fnm', n('psr', 70)) >= 84 || agility >= 84) signatureBadges.push('corner_turner');
    if (n('psr', 70) >= 86) signatureBadges.push('qb_hunter');
    if (n('hitPower', n('hit', 70)) >= 84) signatureBadges.push('strip_sack');
    if (awareness >= 86 && n('iq', awareness) >= 82) signatureBadges.push('chaos_agent');
    if (has('spy_qb') || awareness >= 90) signatureBadges.push('contain_closer');
  } else if (isInteriorDL) {
    animationPack = strength >= 84 ? 'plunge' : 'edge_bend';
    signatureBadges = [];
    if (n('pwm', 70) >= 84 || n('psr', 70) >= 84) signatureBadges.push('pocket_collider');
    if (strength >= 88 || n('weight', 280) >= 300) signatureBadges.push('double_team_eater');
    if (has('gap_shoot') || agility >= 80) signatureBadges.push('gap_wrecker');
    if (has('two_gap') || strength >= 86) signatureBadges.push('run_anchor');
    if (n('fnm', n('psr', 70)) >= 82 || agility >= 78) signatureBadges.push('swim_artist');
    if (n('hitPower', n('hit', 70)) >= 84 || has('big_hitter')) signatureBadges.push('interior_enforcer');
    if (!signatureBadges.length) signatureBadges.push('run_anchor');
  } else if (isLinebacker) {
    animationPack = has('blitz_threat') || speed >= 82 ? 'edge_bend' : 'plunge';
    signatureBadges = [];
    if (has('blitz_threat') || n('psr', 70) >= 82) signatureBadges.push('blitz_missile');
    if (has('gap_shoot') || has('big_hitter') || strength >= 82) signatureBadges.push('run_fit');
    if (has('spy_qb') || speed >= 84) signatureBadges.push('spy_master');
    if (has('zone_drop') || n('cov', 70) >= 78) signatureBadges.push('hook_zone');
    if (n('tak', 70) >= 84 || n('hitPower', n('hit', 70)) >= 84) signatureBadges.push('tackle_machine');
    if (normalizedRole === 'MLB' && (has('team_captain') || awareness >= 88)) signatureBadges.push('green_dot');
    if (awareness >= 84 || speed >= 82) signatureBadges.push('pursuit_angle');
    if (!signatureBadges.length) signatureBadges.push('run_fit');
  } else if (isCorner) {
    animationPack = has('press_man') ? 'press_jam' : 'true_strike';
    signatureBadges = [];
    if (has('press_man') || n('press', 70) >= 80) signatureBadges.push('press_jammer');
    if (agility >= 84 || n('cov', 70) >= 84) signatureBadges.push('mirror_match');
    if (has('jump_routes') || n('cov', 70) >= 86) signatureBadges.push('ballhawk');
    if (awareness >= 84 || n('cov', 70) >= 82) signatureBadges.push('route_closer');
    if (n('hitPower', n('hit', 70)) >= 80) signatureBadges.push('punch_out');
    if (agility >= 82 || n('inj', 70) >= 84) signatureBadges.push('recovery_artist');
    if (!signatureBadges.length) signatureBadges.push('mirror_match');
  } else if (isSafety) {
    animationPack = has('press_man') ? 'press_jam' : 'true_strike';
    signatureBadges = [];
    if (has('zone_drop') || n('cov', 70) >= 84) signatureBadges.push('deep_sentinel');
    if (has('jump_routes') || n('cov', 70) >= 82) signatureBadges.push('ballhawk');
    if (has('big_hitter') || n('hitPower', n('hit', 70)) >= 84) signatureBadges.push('alley_enforcer');
    if (awareness >= 88 || has('film_rat')) signatureBadges.push('robber');
    if (awareness >= 90 && n('iq', awareness) >= 86) signatureBadges.push('bait_master');
    if (speed >= 86 || n('tak', 70) >= 84) signatureBadges.push('last_line');
    if (!signatureBadges.length) signatureBadges.push('deep_sentinel');
  } else if (normalizedRole === 'K') {
    animationPack = 'true_strike';
    signatureBadges = [];
    if (n('kickPower', n('kpow', n('str', 70))) >= 84 || n('thp', 70) >= 84) signatureBadges.push('long_range');
    if (n('kickAccuracy', n('kac', n('awr', 70))) >= 84 || awareness >= 86) signatureBadges.push('clutch_leg');
    if (!signatureBadges.length) signatureBadges.push('ice_kicker');
  } else if (normalizedRole === 'P') {
    animationPack = 'true_strike';
    signatureBadges = [];
    if (n('puntAccuracy', n('pac', n('awr', 70))) >= 84 || awareness >= 84) signatureBadges.push('coffin_corner');
    if (n('puntPower', n('ppow', n('str', 70))) >= 84) signatureBadges.push('pin_deep');
    if (n('puntHang', n('hang', n('awr', 70))) >= 84 || speed >= 78) signatureBadges.push('hang_time');
    if (!signatureBadges.length) signatureBadges.push('ice_kicker');
  }

  // A rare tie-breaker makes same-rated players look different without
  // changing their core role. It only changes presentation metadata.
  if (seed % 7 === 0 && role === 'WR') animationPack = 'flick';
  if (seed % 11 === 0 && ['CB', 'S', 'FS', 'SS'].includes(role)) animationPack = 'wrap_form';

  const technical: TechnicalSkills = {};
  if (role === 'QB') technical.throwing = tier(n('tha', 70));
  if (role === 'RB') { technical.ballCarrying = tier(n('agi', 70)); technical.catching = tier(n('cat', 70)); }
  if (role === 'WR') { technical.catching = tier(n('cat', 70)); technical.routeRunning = tier(n('rte', 70)); }
  if (role === 'TE') { technical.catching = tier(n('cat', 70)); technical.blocking = tier(n('str', 70)); }
  if (['C', 'LG', 'RG', 'LT', 'RT'].includes(role)) technical.blocking = tier(n('str', 70));
  if (['CB', 'DB', 'S', 'FS', 'SS'].includes(role)) technical.coverage = tier(n('cov', 70));
  if (['DL', 'DT', 'DE', 'EDGE', 'LB', 'OLB', 'MLB'].includes(role)) technical.passRush = tier(n('psr', 70));

  const development: DevelopmentTrait =
    ovr >= 96 ? 'X-Factor' : ovr >= 90 ? 'Superstar' : ovr >= 84 ? 'Star' : 'Normal';
  const mental: MentalTraits = {
    awareness: tier(awareness),
    composure: tier(n('clutch_factor', awareness)),
    leadership: tier(n('leadership', awareness)),
    footballIQ: tier(n('iq', awareness)),
    clutch: tier(n('clutch_factor', awareness)),
  };
  const rankedBadges = rankedBadgesForPlayer({
    name: typeof r.name === 'string' ? r.name : '',
    role,
    ovr,
    signatureBadges,
    seed,
  });
  const identity = NAMED_PLAYER_IDENTITIES[String(r.name ?? '').trim().toLowerCase()];
  return {
    preset: null,
    isCustom: false,
    inspiredBy: 'Roster-generated Gridiron DNA',
    playStyle: identity?.title ?? pick(['Playmaker', 'Technician', 'Finisher', 'Field General']),
    physical: {
      frame: n('weight', 210) >= 280 ? 'Heavy' : n('weight', 210) >= 245 ? 'Powerful' : agility >= 84 ? 'Athletic' : 'Lean',
      speedTier: tier(speed),
      strengthTier: tier(strength),
      agilityTier: tier(agility),
      staminaTier: tier(n('sta', 70)),
    },
    technical,
    mental,
    tendencies,
    development,
    signatureBadges,
    rankedBadges,
    animationPack,
  };
}

export function badgeRankForOverall(ovr: number): BadgeRank {
  return ovr >= 97 ? 'Elite' : ovr >= 93 ? 'Superstar' : ovr >= 88 ? 'Star' :
    ovr >= 82 ? 'Starter' : ovr >= 74 ? 'Stud' : 'Normal';
}

export function rankedBadgesForPlayer(input: {
  name?: string;
  role: string;
  ovr: number;
  signatureBadges?: readonly BadgeId[];
  seed?: number;
}): RankedBadge[] {
  const named = NAMED_PLAYER_IDENTITIES[String(input.name ?? '').trim().toLowerCase()];
  if (named) return named.badges.map((entry, index) => ({
    ...entry,
    progress: Math.min(99, 38 + Math.max(0, input.ovr - 80) * 2 + index * 7),
  }));
  const baseRank = badgeRankForOverall(input.ovr);
  const ids = [...new Set(input.signatureBadges ?? [])].slice(0, input.ovr >= 92 ? 3 : input.ovr >= 82 ? 2 : 1);
  return ids.map((id, index) => {
    const baseIndex = BADGE_RANK_ORDER.indexOf(baseRank);
    const rankIndex = Math.max(0, baseIndex - (index > 0 ? 1 : 0));
    const progress = Math.abs(((input.seed ?? 0) * 17 + index * 29 + input.ovr * 3) % 100);
    return { id, rank: BADGE_RANK_ORDER[rankIndex]!, progress };
  });
}

export function primaryRankedBadge(input: {
  name?: string;
  pos?: string;
  ovr: number;
  rankedBadges?: readonly RankedBadge[];
}): RankedBadge | null {
  if (input.rankedBadges?.length) return input.rankedBadges[0] ?? null;
  const dna = materializeGameplayDNA(input, input.pos ?? 'QB', input.ovr * 31);
  return dna.rankedBadges?.[0] ?? null;
}

export function badgeDevelopmentMultiplier(badges: readonly RankedBadge[] | null | undefined): number {
  if (!badges?.length) return 1;
  const best = badges.reduce((winner, current) =>
    BADGE_RANK_ORDER.indexOf(current.rank) > BADGE_RANK_ORDER.indexOf(winner.rank) ? current : winner);
  return BADGE_RANK_XP_MULT[best.rank];
}

export function evolveRankedBadges(
  badges: readonly RankedBadge[],
  developmentPoints: number,
): RankedBadge[] {
  // One development event should never leapfrog multiple tiers. Badge growth
  // is intentionally slower than OVR growth and is earned through repetition.
  const points = Math.max(0, Math.min(8, developmentPoints));
  return badges.map((current, index) => {
    if (index > 0 || points <= 0 || current.rank === 'Elite') return { ...current };
    const total = current.progress + points;
    if (total < 100) return { ...current, progress: total };
    const nextRank = BADGE_RANK_ORDER[Math.min(BADGE_RANK_ORDER.length - 1, BADGE_RANK_ORDER.indexOf(current.rank) + 1)]!;
    return { ...current, rank: nextRank, progress: total - 100 };
  });
}

export interface GameplayDNAEffects {
  breakTackleBonus: number;
  catchBonus: number;
  routeBurst: number;
  blockLeverage: number;
  blockShed: number;
  passRush: number;
  hitPower: number;
  stripChance: number;
  coverageRead: number;
  pursuit: number;
  decisionIQ: number;
  composure: number;
  kickPower: number;
  kickAccuracy: number;
}

/**
 * Small, bounded gameplay deltas for an already-rated player.
 * DNA should decide close moments, never erase a rating mismatch or a
 * physically bad play. Callers still apply their own situational caps.
 */
export function gameplayDNAEffects(
  dna: GridironDNA | null | undefined,
  context: { role?: string; contested?: boolean; slot?: boolean; quarter?: number } = {},
): GameplayDNAEffects {
  const effects: GameplayDNAEffects = {
    breakTackleBonus: 0,
    catchBonus: 0,
    routeBurst: 0,
    blockLeverage: 0,
    blockShed: 0,
    passRush: 0,
    hitPower: 0,
    stripChance: 0,
    coverageRead: 0,
    pursuit: 0,
    decisionIQ: 0,
    composure: 0,
    kickPower: 0,
    kickAccuracy: 0,
  };
  if (!dna) return effects;
  const has = (tag: DNATendency) => dna.tendencies.includes(tag);
  const badge = (tag: BadgeId) => dna.signatureBadges.includes(tag);
  const rankScale = (tag: BadgeId): number => {
    const ranked = dna.rankedBadges?.find(entry => entry.id === tag);
    return ranked ? BADGE_RANK_GAMEPLAY_SCALE[ranked.rank] : 1;
  };
  if (has('break_tackles') || badge('truck_stick')) effects.breakTackleBonus += 0.035 * rankScale('truck_stick');
  if (has('yac_threat') || badge('second_gear')) effects.routeBurst += 0.025 * rankScale('second_gear');
  if (has('contested_catch') || badge('glue_hands')) effects.catchBonus += (context.contested ? 0.045 : 0.018) * rankScale('glue_hands');
  if (has('crisp_routes') || badge('route_artist')) effects.catchBonus += (context.contested ? 0 : 0.025) * rankScale('route_artist');
  if (context.slot && has('yac_threat')) effects.routeBurst += 0.018;
  if (has('mauler') || badge('mountain')) effects.blockLeverage += 0.045 * rankScale('mountain');
  if (has('finesse_block')) effects.blockLeverage += 0.035;
  if (badge('pocket_anchor')) effects.blockLeverage += 0.035 * rankScale('pocket_anchor');
  if (badge('pull_leader')) effects.blockLeverage += 0.025 * rankScale('pull_leader');
  if (has('bull_rush') || badge('enforcer')) effects.passRush += 0.045 * rankScale('enforcer');
  if (has('edge_speed') || badge('edge_demon')) effects.passRush += 0.035 * rankScale('edge_demon');
  if (badge('edge_bend') || badge('corner_turner')) effects.passRush += 0.028 * rankScale('edge_bend');
  if (badge('speed_to_power')) {
    effects.passRush += 0.025 * rankScale('speed_to_power');
    effects.blockShed += 0.025 * rankScale('speed_to_power');
  }
  if (badge('qb_hunter')) effects.passRush += 0.03 * rankScale('qb_hunter');
  if (badge('chaos_agent')) {
    effects.passRush += 0.018 * rankScale('chaos_agent');
    effects.decisionIQ += 0.025 * rankScale('chaos_agent');
  }
  if (badge('contain_closer')) effects.pursuit += 0.028 * rankScale('contain_closer');
  if (badge('strip_sack')) effects.stripChance += 0.035 * rankScale('strip_sack');
  if (badge('pocket_collider')) {
    effects.passRush += 0.025 * rankScale('pocket_collider');
    effects.blockShed += 0.02 * rankScale('pocket_collider');
  }
  if (badge('double_team_eater')) effects.blockShed += 0.035 * rankScale('double_team_eater');
  if (badge('gap_wrecker')) {
    effects.blockShed += 0.028 * rankScale('gap_wrecker');
    effects.pursuit += 0.012 * rankScale('gap_wrecker');
  }
  if (badge('run_anchor')) effects.blockShed += 0.035 * rankScale('run_anchor');
  if (badge('swim_artist')) effects.blockShed += 0.025 * rankScale('swim_artist');
  if (badge('interior_enforcer')) {
    effects.hitPower += 0.035 * rankScale('interior_enforcer');
    effects.stripChance += 0.015 * rankScale('interior_enforcer');
  }
  if (badge('blitz_missile')) {
    effects.passRush += 0.028 * rankScale('blitz_missile');
    effects.pursuit += 0.02 * rankScale('blitz_missile');
  }
  if (badge('run_fit')) {
    effects.pursuit += 0.025 * rankScale('run_fit');
    effects.decisionIQ += 0.018 * rankScale('run_fit');
  }
  if (badge('spy_master')) effects.pursuit += 0.03 * rankScale('spy_master');
  if (badge('hook_zone')) {
    effects.coverageRead += 0.026 * rankScale('hook_zone');
    effects.decisionIQ += 0.02 * rankScale('hook_zone');
  }
  if (badge('tackle_machine')) effects.hitPower += 0.02 * rankScale('tackle_machine');
  if (badge('green_dot')) effects.decisionIQ += 0.035 * rankScale('green_dot');
  if (badge('pursuit_angle')) effects.pursuit += 0.035 * rankScale('pursuit_angle');
  if (badge('press_jammer')) effects.coverageRead += 0.032 * rankScale('press_jammer');
  if (badge('mirror_match')) effects.coverageRead += 0.03 * rankScale('mirror_match');
  if (badge('route_closer')) {
    effects.coverageRead += 0.028 * rankScale('route_closer');
    effects.pursuit += 0.012 * rankScale('route_closer');
  }
  if (badge('ballhawk')) {
    effects.coverageRead += 0.034 * rankScale('ballhawk');
    effects.decisionIQ += 0.022 * rankScale('ballhawk');
  }
  if (badge('punch_out')) {
    effects.hitPower += 0.024 * rankScale('punch_out');
    effects.stripChance += 0.028 * rankScale('punch_out');
  }
  if (badge('recovery_artist')) effects.pursuit += 0.02 * rankScale('recovery_artist');
  if (badge('robber')) {
    effects.coverageRead += 0.03 * rankScale('robber');
    effects.decisionIQ += 0.03 * rankScale('robber');
  }
  if (badge('deep_sentinel')) {
    effects.coverageRead += 0.035 * rankScale('deep_sentinel');
    effects.pursuit += 0.015 * rankScale('deep_sentinel');
  }
  if (badge('alley_enforcer')) {
    effects.hitPower += 0.03 * rankScale('alley_enforcer');
    effects.pursuit += 0.02 * rankScale('alley_enforcer');
  }
  if (badge('bait_master')) {
    effects.coverageRead += 0.025 * rankScale('bait_master');
    effects.decisionIQ += 0.04 * rankScale('bait_master');
  }
  if (badge('last_line')) effects.pursuit += 0.035 * rankScale('last_line');
  if (badge('track_star')) effects.routeBurst += 0.03 * rankScale('track_star');
  if (badge('veteran_instinct')) effects.decisionIQ += 0.03 * rankScale('veteran_instinct');
  if (badge('set_edge')) effects.blockLeverage += 0.025 * rankScale('set_edge');
  if (badge('slot_lockdown')) effects.coverageRead += 0.03 * rankScale('slot_lockdown');
  if (has('jump_routes') || badge('centerfielder')) effects.coverageRead += 0.04 * rankScale('centerfielder');
  if (has('zone_drop')) effects.coverageRead += 0.025;
  // ── New position badges (bounded, thematically scoped) ──────────────────
  if (badge('vision_back')) effects.routeBurst += 0.02 * rankScale('vision_back');
  if (badge('contact_balance')) effects.breakTackleBonus += 0.03 * rankScale('contact_balance');
  if (badge('juke_master')) effects.routeBurst += 0.02 * rankScale('juke_master');
  if (badge('stiff_arm')) effects.breakTackleBonus += 0.025 * rankScale('stiff_arm');
  if (badge('goal_line_hammer')) effects.breakTackleBonus += 0.02 * rankScale('goal_line_hammer');
  if (badge('pass_pro_back') || badge('inline_enforcer')) effects.blockLeverage += 0.03 * rankScale('inline_enforcer');
  if (badge('contested_specialist')) effects.catchBonus += (context.contested ? 0.035 : 0) * rankScale('contested_specialist');
  if (badge('slot_wizard') && context.slot) effects.routeBurst += 0.02 * rankScale('slot_wizard');
  if (badge('deep_threat_menace')) effects.routeBurst += 0.02 * rankScale('deep_threat_menace');
  if (badge('yac_machine')) effects.routeBurst += 0.02 * rankScale('yac_machine');
  if (badge('red_zone_specialist')) effects.catchBonus += 0.02 * rankScale('red_zone_specialist');
  if (badge('mismatch_nightmare')) effects.catchBonus += 0.02 * rankScale('mismatch_nightmare');
  if (badge('move_tight_end')) effects.routeBurst += 0.015 * rankScale('move_tight_end');
  if (badge('comeback_king') && context.quarter && context.quarter >= 4) effects.composure += 0.02 * rankScale('comeback_king');
  if (badge('no_look_pass')) effects.composure += 0.01 * rankScale('no_look_pass');
  if (badge('release_artist')) effects.routeBurst += 0.018 * rankScale('release_artist');
  if (badge('long_range')) effects.kickPower += 0.05 * rankScale('long_range');
  if (badge('clutch_leg')) {
    effects.kickAccuracy += 0.04 * rankScale('clutch_leg');
    effects.composure += 0.018 * rankScale('clutch_leg');
  }
  if (badge('coffin_corner')) effects.kickAccuracy += 0.04 * rankScale('coffin_corner');
  if (badge('pin_deep')) effects.kickPower += 0.035 * rankScale('pin_deep');
  if (badge('hang_time')) effects.kickAccuracy += 0.025 * rankScale('hang_time');
  if (context.quarter && context.quarter >= 4 && dna.mental.clutch <= 2) effects.composure += 0.03;
  if (dna.development === 'X-Factor') {
    effects.breakTackleBonus += 0.01;
    effects.composure += 0.01;
  } else if (dna.development === 'Superstar') {
    effects.composure += 0.006;
  }
  effects.breakTackleBonus = Math.min(0.06, effects.breakTackleBonus);
  effects.catchBonus = Math.min(0.08, effects.catchBonus);
  effects.routeBurst = Math.min(0.055, effects.routeBurst);
  effects.blockLeverage = Math.min(0.08, effects.blockLeverage);
  effects.blockShed = Math.min(0.09, effects.blockShed);
  effects.passRush = Math.min(0.075, effects.passRush);
  effects.hitPower = Math.min(0.075, effects.hitPower);
  effects.stripChance = Math.min(0.08, effects.stripChance);
  effects.coverageRead = Math.min(0.06, effects.coverageRead);
  effects.pursuit = Math.min(0.08, effects.pursuit);
  effects.decisionIQ = Math.min(0.08, effects.decisionIQ);
  effects.kickPower = Math.min(0.08, effects.kickPower);
  effects.kickAccuracy = Math.min(0.08, effects.kickAccuracy);
  return effects;
}

/** Display name for a tier (1..5). */
export function tierLabel(n: Tier): string {
  return ['Elite', 'High', 'Average', 'Below Avg', 'Low'][n - 1] ?? 'Average';
}

/** All four development trait options (in display order). */
export const DEV_TRAITS: DevelopmentTrait[] = ['Normal', 'Star', 'Superstar', 'X-Factor'];
