// ═══════════════════════════════════════════════════════════════════════════════

// @ts-nocheck
import { SHARED_FIRST_NAMES, SHARED_LAST_NAMES, SHARED_HOMETOWNS } from './identityCatalog';
import { backfillAuthoredDefensiveRatings } from './playerOverrides';
// 2026 NFL CUSTOM-CANON ROSTER DATABASE — TYPE DEFINITIONS
// ═══════════════════════════════════════════════════════════════════════════════
//
// ⚡ QUICK REFERENCE — what lives in this file:
//   [ARCHETYPES]     Position-specific player archetypes
//   [TENDENCIES]     On-field behavioral tags used by the AI engine
//   [POSITIONS]      All valid roster positions
//   [PLAYER]         RatedPlayer — the core player object
//   [CAREER STATS]   Per-season stat line attached to any player
//   [CONTRACT]       Contract details (value, years, guarantees, breakdown)
//   [AWARDS]         Award badges shown on player cards
//   [TENDENCY DETAIL] Advanced numeric scouting ratings
//   [COACHING]       Full coaching staff object (HC + coordinators)
//   [TEAM ROSTER]    Top-level team object (abbr + coaching + players)
//
// ── Canon overrides active in this universe ────────────────────────────────
//   NYG / NYE  → QB Jason Dart,  RB Cam Skattebo
//   TEN        → QB Cam Ward,    WR Wan'Dale Robinson + Carnell Tate
//   LVR        → QB F. Mendoza (R1 #1 pick),  QB2 K. Cousins
//   LAR        → WR Derek Vance  (fictional stand-in for Davante Adams)
//   CIN        → DT Dex Lawton   (fictional stand-in for Dexter Lawrence)
//   BAL        → RB Trey Hickerson
//   IND        → QB D. Jones
//   NOS        → QB Tyler Shough, RB Travis Etienne
//   DEN        → WR J. Waddell   (fictional stand-in for Jaylen Waddle)
//   ATL        → QB T. Tagoa     (fictional stand-in for Tua Tagovailoa)
//   MIA        → QB Malik Donovan (fictional stand-in for Malik Willis)
//   Tyreek Hill → REMOVED — unsigned free agent
// ═══════════════════════════════════════════════════════════════════════════════


// ─────────────────────────────────────────────────────────────────────────────
// [ARCHETYPES]
// ─────────────────────────────────────────────────────────────────────────────

export type QBArchetype =
  | 'Scrambler'       // run-first, elusive, designed QB runs
  | 'Dual Threat'     // elite runner AND passer
  | 'Field General'   // cerebral, pre-snap, accurate
  | 'Gunslinger'      // big arm, aggressive, high upside/risk
  | 'Mobile Passer'   // extends plays, occasional scrambles
  | 'Veteran'         // experience-driven, situational savant
  | 'Game_Manager'    // protect the ball, let defense win
  | 'Elite Adaptive'; // can do everything at elite level

export type RBArchetype =
  | 'Power'            // north-south, break tackles
  | 'Elusive'          // cuts, jukes, wiggle
  | 'Receiving'        // pass-catcher, check-down specialist
  | 'Elusive Speedster'// pure speed + elusiveness
  | 'Power Speedster'
  | 'Receiving Speedster'
  | 'Elusive Power'
  | 'Possession Block'
  | 'Workhorse';       // every-down, high volume back

export type WRArchetype =
  | 'Deep Threat'       // 4.3 speed, vertical routes
  | 'Route Technician'  // crisp breaks, precise route tree
  | 'Slot'              // inside separator, quick release
  | 'Possession'        // contested catches, YAC after contact
  | 'YAC Specialist'   // catches short, runs long
  | 'Vertical Threat'
  | 'Slot Utility'
  | 'Physical Threat'
  | 'Slot Specialist';

export type TEArchetype =
  | 'Vertical'   // seam runner, in-line pass-catcher
  | 'Blocking'   // run-first, FB-type utility
  | 'Receiving'; // every-route TE, mismatch weapon

export type OLArchetype =
  | 'Pass Protector' // anchor, slide, kick-step
  | 'Run Blocker'    // drive, pull, combo blocks
  | 'Athletic'      // versatile, mobile, can do both
  | 'Inline Blocker'
  | 'Power Block';

export type DefArchetype =
  | 'Pass Rusher'          // edge/interior speed + power
  | 'Run Stopper'          // gap control, two-gap, shed blocks
  | 'Ball Hawk'            // interceptions, instincts, range
  | 'Hybrid'               // can play multiple roles
  | 'Disruptor'            // batted balls, disrupts passing lanes
  | 'Playmaking Safety'    // roams deep, creates turnovers
  | 'Run-Stuffing Safety'  // box presence, downhill tackler
  | 'Coverage Safety'      // deep center-field, zone drops
  | 'Press Man'            // jams WRs, tight man coverage
  | 'Versatile Coverage LB'// drops, man, zone
  | 'Run-Stuffing LB'      // fills gaps, takes on blockers
  | 'Pass-Rushing LB'      // edge off linebacker
  | 'Coverage LB'          // drops into zone or man
  | 'Shutdown Corner'      // #1 CB, shuts down elite WRs
  | 'Man Coverage Corner'  // press, trail, bracket
  | 'Nose Tackle'         // massive, two-gap anchor
  | 'Man Specialist'
  | 'Zone Specialist'
  | 'Blitzing Safety'
  | 'Hybrid Safety'
  | 'Coverage Safety'
  | 'Run-Stuffing Safety'
  | 'Zone Coverer'
  | 'Speed Rusher'
  | 'Power Rusher'
  | 'Aggressive Rusher'
  | 'Technical Rusher'
  | 'Jump Snapper'
  | 'Situational Rusher'
  | 'Blitz A-Gapper'
  | 'Speed Bender'
  | 'Speed Explosive'
  | 'Run Wall'
  | 'Heavy Hitter'
  | 'Run Stuffer'
  | 'Interior Penetrator'
  | 'Deep Centerfielder'
  | 'Physical Boundary Back';

export type STArchetype =
  | 'Power Leg'  // 60+ yard range, kickoffs deep
  | 'Accuracy'   // reliable 50yd and in, iced-game specialist
  | 'Directional';// pins returners, net punting specialist

export type Archetype =
  | QBArchetype | RBArchetype | WRArchetype | TEArchetype
  | OLArchetype | DefArchetype | STArchetype;


// ─────────────────────────────────────────────────────────────────────────────
// [TENDENCIES]  — AI engine uses these to drive play-call & player behavior
// ─────────────────────────────────────────────────────────────────────────────

export type Tendency =
  // ── QB ──────────────────────────────────────────────────────────────────
  | 'scramble_often'          // tucks and runs under pressure
  | 'pocket_passer'           // stays in pocket, trusts protection
  | 'aggressive_deep'         // targets 20+ yards often
  | 'check_down'              // defaults to safe short throws
  | 'play_action'             // loves PA bootlegs + nakeds
  | 'rpo_run'                 // reads the mesh, keeps often
  | 'off_platform'            // throws well off-balance / sidearm
  | 'quick_release'           // sub-2.5s release, beats blitzes
  | 'loves_deep_shots'        // 40+ air yards, vertical aggression
  | 'loves_short_shots'       // YAC-first, horizontal concepts
  | 'loves_medium_shots'      // 10-20 yard strike zone preference
  | 'excellent_pocket_presence'// rarely gets blind-sided
  | 'poor_pocket_presence'    // takes unnecessary sacks
  | 'conservative'            // low-risk decisions throughout
  | 'accurate_distributor'    // high completion %, spreads ball
  | 'aggressive'              // throws into tight windows
  | 'high_pocket_presence'    // feels rush, steps up naturally
  | 'escape_pressure'         // extends plays outside pocket
  | 'safe_decisions'          // avoids turnovers, manages game
  | 'pocket_guardian'         // protects ball near endzone
  | 'Game_Manager'            // game-management mode tendencies
  | 'Elite_Adaptive'          // adjusts to any look / scheme
  | 'high_variance'           // boom/bust — big play or turnover
  | 'low_variance'            // consistent, fewer peaks and valleys
  | 'high_accuracy'           // above-average completion tendency
  | 'low_accuracy'            // streaky, mechanical issues
  | 'high_throw_power'        // elite arm strength
  | 'gunslinger_risky'
  | 'throw_on_run'
  // ── RB ──────────────────────────────────────────────────────────────────
  | 'break_tackles'    // refuses first contact, falls forward
  | 'cutback'          // patient, waits for cutback lane
  | 'pass_catcher'     // check-down weapon, routes out of backfield
  | 'patient_runner'   // lets blocks develop before hitting hole
  | 'home_run_hitter'  // one cut and gone, big-play threat
  | 'pass_block'       // picks up blitzers, stays in to protect
  | 'short_yardage'    // downhill option for conversions and goal-line work
  | 'third_down_back'  // passing-down specialist
  // ── WR / TE ─────────────────────────────────────────────────────────────
  | 'contested_catch'  // wins 50/50 balls, physical at catch point
  | 'yac_threat'       // yards after catch, broken tackles
  | 'deep_threat'      // vertical separation specialist
  | 'crisp_routes'     // sharp breaks, releases vs press
  | 'Vertical_Threat'  // seam + post routes, threatens deep middle
  | 'Blocking'         // willing blocker in run game
  | 'red_zone_target'  // big body, back-shoulder fades
  | 'spectacular_catch_magnet' // elite hands, wins difficult/acrobatic catches
  | 'back_shoulder'    // wins the sideline timing throw
  | 'return_specialist'// contributes as a returner
  | 'block_tight'      // in-line run block specialist
  | 'block_vertical'   // walls off in vertical run lanes
  | 'block_horizontal' // cuts off pursuit in outside zone
  | 'block_inside'     // gap-scheme run blocker
  | 'block_outside'    // zone-stretch run blocker
  // ── OL ──────────────────────────────────────────────────────────────────
  | 'pull_blocker'  // excels pulling on counters / sweeps
  | 'reach_block'   // gets to second level, seals backside
  | 'anchor'        // holds ground vs bull rush
  | 'bull_rush'     // drives defensive linemen off the ball
  // ── DEF ─────────────────────────────────────────────────────────────────
  | 'edge_speed'    // wins with burst off the snap
  | 'spy_qb'        // assigned to QB spy duties
  | 'gap_shoot'     // shoots gaps, penetrates backfield
  | 'two_gap'       // controls two gaps vs blockers
  | 'blitz_threat'  // scheming blitz package specialist
  | 'press_man'     // jams WR at line of scrimmage
  | 'zone_drop'     // sinks into zone, pattern matches
  | 'jump_routes'   // baits QB, undercuts routes
  | 'big_hitter'   // levels ball-carriers, causes fumbles
  | 'pass_rush_finesse'
  | 'pass_rush_power'
  | 'pass_rush_aggressive'
  | 'pass_rush_technical'
  | 'jump_snap'
  | 'jump_ball'
  | 'blitz_a_gap'
  | 'speed_bend'
  | 'speed_explosive'
  | 'contain_outside'
  | 'heavy_hit'
  | 'contain_inside'
  | 'drop_into_coverage'
  | 'drop_into_zone'
  | 'drop_into_man'
  | 'swim_move'
  | 'hand_swipe'
  | 'line_contain'
  | 'pass_tipping'
  | 'pocket_push'
  | 'inside_hand_placement'
  | 'aggressive_press'
  | 'shadow_receiver'
  | 'ball_swat'
  | 'click_and_close'
  | 'inside_slot_drop'
  | 'trail_technique'
  | 'aggressive_tackle'
  | 'over_commit_double_move'
  | 'boundary_bail'
  | 'ball_track'
  | 'bait_throw'
  | 'disrupt_seam'

// ─────────────────────────────────────────────────────────────────────────────
// [POSITIONS]
// ─────────────────────────────────────────────────────────────────────────────

export type Position =
  | 'QB' | 'RB' | 'FB' | 'WR' | 'TE'          // Offense — skill
  | 'LT' | 'LG' | 'C' | 'RG' | 'RT'   // Offense — line
  | 'LE' | 'DT' | 'RE' | 'EDGE'         // Defense — line / edge
  | 'MLB' | 'OLB' | 'LB'                // Defense — linebackers
  | 'CB' | 'FS' | 'SS'                  // Defense — secondary
  | 'K' | 'P';                           // Special teams

const QB_ARCHETYPES: ReadonlySet<Archetype> = new Set([
  'Scrambler', 'Dual Threat', 'Field General', 'Gunslinger',
  'Mobile Passer', 'Veteran', 'Game_Manager', 'Elite Adaptive',
]);
const RB_ARCHETYPES: ReadonlySet<Archetype> = new Set([
  'Power', 'Elusive', 'Receiving', 'Elusive Speedster', 'Power Speedster',
  'Receiving Speedster', 'Elusive Power', 'Possession Block', 'Workhorse',
]);
const WR_ARCHETYPES: ReadonlySet<Archetype> = new Set([
  'Deep Threat', 'Route Technician', 'Slot', 'Possession', 'YAC Specialist',
  'Vertical Threat', 'Slot Utility', 'Physical Threat', 'Slot Specialist',
]);
const TE_ARCHETYPES: ReadonlySet<Archetype> = new Set(['Vertical', 'Blocking', 'Receiving']);
const OL_ARCHETYPES: ReadonlySet<Archetype> = new Set([
  'Pass Protector', 'Run Blocker', 'Athletic', 'Inline Blocker', 'Power Block',
]);
const DEF_ARCHETYPES: ReadonlySet<Archetype> = new Set([
  'Pass Rusher', 'Run Stopper', 'Ball Hawk', 'Hybrid', 'Disruptor',
  'Playmaking Safety', 'Run-Stuffing Safety', 'Coverage Safety', 'Press Man',
  'Versatile Coverage LB', 'Run-Stuffing LB', 'Pass-Rushing LB', 'Coverage LB',
  'Shutdown Corner', 'Man Coverage Corner', 'Nose Tackle', 'Man Specialist',
  'Zone Specialist', 'Blitzing Safety', 'Hybrid Safety', 'Zone Coverer',
  'Speed Rusher', 'Power Rusher', 'Aggressive Rusher', 'Technical Rusher',
  'Jump Snapper', 'Situational Rusher', 'Blitz A-Gapper', 'Speed Bender',
  'Speed Explosive', 'Run Wall', 'Heavy Hitter', 'Run Stuffer',
  'Interior Penetrator', 'Deep Centerfielder', 'Physical Boundary Back',
]);
const ST_ARCHETYPES: ReadonlySet<Archetype> = new Set(['Power Leg', 'Accuracy', 'Directional']);

/** Archetypes permitted for each roster position, shared by roster regressions. */
export const ARCHETYPES_BY_POSITION: Readonly<Record<Position, ReadonlySet<Archetype>>> = {
  QB: QB_ARCHETYPES,
  RB: RB_ARCHETYPES,
  FB: new Set([...RB_ARCHETYPES, ...TE_ARCHETYPES]),
  WR: WR_ARCHETYPES,
  TE: TE_ARCHETYPES,
  LT: OL_ARCHETYPES,
  LG: OL_ARCHETYPES,
  C: OL_ARCHETYPES,
  RG: OL_ARCHETYPES,
  RT: OL_ARCHETYPES,
  LE: DEF_ARCHETYPES,
  DT: DEF_ARCHETYPES,
  RE: DEF_ARCHETYPES,
  EDGE: DEF_ARCHETYPES,
  MLB: DEF_ARCHETYPES,
  OLB: DEF_ARCHETYPES,
  LB: DEF_ARCHETYPES,
  CB: DEF_ARCHETYPES,
  FS: DEF_ARCHETYPES,
  SS: DEF_ARCHETYPES,
  K: ST_ARCHETYPES,
  P: ST_ARCHETYPES,
};


// ─────────────────────────────────────────────────────────────────────────────
// [CAREER STATS]  — attach to any player via careerStats[]
// ─────────────────────────────────────────────────────────────────────────────

export interface PlayerSeasonStat {
  year: number;
  team: string;
  gp: number;   // games played
  gs: number;   // games started
  // Passing (QB)
  cmp?: number; att?: number; pct?: number;
  pyds?: number; ptd?: number; pint?: number; rtg?: number;
  // Rushing (QB / RB)
  ratt?: number; ryds?: number; rtd?: number;
  // Receiving (WR / TE / RB)
  rec?: number; recyds?: number; rectd?: number;
  // Defense (DL / LB / DB)
  sk?: number; tck?: number; int?: number; pdef?: number;
}

/** Personality data that can travel with a player between Career and Franchise.
 * Kept in the roster model so every roster source (authored, era, custom, or
 * imported) can carry the same identity without a second player abstraction. */
export interface SharedPlayerPersonality {
  trait: string;
  motivation: string;
  interests: string[];
  personality: string;
  hometown: string;
  college: string;
  favCoachStyle: string;
  tradeRequestRisk: number;
  preferredEnv: string;
}

/** Optional identity/history payload shared by Career and Franchise. */
export interface SharedPlayerIdentity {
  stableId: string;
  origin: 'career' | 'franchise';
  careerSlotId?: number;
  careerStage?: string;
  personality?: SharedPlayerPersonality;
  morale?: number;
  chemistry?: number;
  leadership?: number;
  rolePreference?: string;
  roleLabel?: string;
  contractMotivation?: string;
  schemePreferences?: string[];
  rivalries?: string[];
  personalGoals?: string[];
  developmentOutlook?: string;
  health?: number;
  careerLegacy?: string;
  futureCoachEligible?: boolean;
  mentorScore?: number;
  history?: PlayerSeasonStat[];
  appearance?: {
    skinTone?: number;
    faceIdx?: number;
    hairIdx?: number;
    hairColor?: string;
    facialHair?: string;
  };
}


// ─────────────────────────────────────────────────────────────────────────────
// [CONTRACT]
// ─────────────────────────────────────────────────────────────────────────────

export type ContractGuaranteeType = "full" | "rolling" | "conditional";

export interface PlayerContract {
  totalValue: number;       // total deal value in $M
  incentiveCap: number;     // max value with all incentives hit in $M
  yearsRemaining: number;   // seasons left including current
  expiryYear: number;       // season the deal ends
  noTradeClause: boolean;
  fullyGuaranteed?: number; // fully guaranteed money in $M
  rollingGuarantee?: number;// injury-protection rolling guarantee in $M
  managementCamp?: string;  // mandatory camp / fine clauses
  signingBonus?: number;    // original signing bonus in $M, amortized straight-line
                             // over the contract for cap-hit/dead-cap math. When
                             // absent, callers estimate it as ~20% of totalValue.
  annualBreakdown: Array<{
    year: number;
    cash: number;           // cash flow that season in $M
    guaranteedCash?: number; // guaranteed cash assigned to that season in $M
    guaranteeType?: ContractGuaranteeType;
  }>;
}


// ─────────────────────────────────────────────────────────────────────────────
// [AWARDS]
// ─────────────────────────────────────────────────────────────────────────────

export interface PlayerAward {
  icon: string;   // emoji shown on card  e.g. '🏆'
  label: string;  // short title          e.g. 'NFL MVP'
  desc: string;   // detail / years       e.g. '2021, 2023'
  year?: number;  // most recent year won
}


// ─────────────────────────────────────────────────────────────────────────────
// [TENDENCY DETAIL]  — numeric scouting scores shown in advanced scout tab
// ─────────────────────────────────────────────────────────────────────────────

export interface PlayerTendencyDetail {
  driveScramble: number;    // 0-99  likelihood to scramble / escape pocket
  shotSelection: number;    // 0-99  deep vs check-down preference
  contestedShot: number;    // 0-99  throws into tight coverage
  flashyPasser: number;     // 0-99  creative / no-look / shovel passes
  dishToOpenMan: number;    // 0-99  finds open receiver when scrambling
  stepbackFadeaway: number; // 0-99  off-platform / fadeaway throw frequency
}


// ─────────────────────────────────────────────────────────────────────────────
// [GEAR]  — equipment cosmetics attached to any player
// ─────────────────────────────────────────────────────────────────────────────

export type MouthguardStyle = 'clear' | 'white' | 'team' | 'black';
export type VisorStyle      = 'clear' | 'gold'  | 'blue' | 'smoke' | 'holo';
export type SleevesStyle    = 'white' | 'black' | 'team' | 'carbon';

export interface PlayerGear {
  /** Colored mouthguard strip on the facemask chin bar. null = none. */
  mouthguard: MouthguardStyle | null;
  /** Tinted visor band across the face shield. null = default clear tint. Suppressed at night games. */
  visor:      VisorStyle      | null;
  /** Colored arm sleeve overlay on both arms. null = use team accent stripe. */
  armSleeves: SleevesStyle    | null;
}

/** Returns a default all-null gear object so existing records stay valid. */
export function defaultGear(): PlayerGear {
  return { mouthguard: null, visor: null, armSleeves: null };
}

// ─────────────────────────────────────────────────────────────────────────────
// [PLAYER]  — core object for every player in the database
// ─────────────────────────────────────────────────────────────────────────────

export interface RatedPlayer {
  // ── Identity ──────────────────────────────────────────────────────────────
  num: number;              // jersey number
  name: string;             // display name; historical era rosters may use authored real-player identities
  pos: Position;
  ovr: number;              // 0-99 overall rating
  arch: Archetype;
  role?: string;            // e.g. 'Franchise Elite QB'
  age?: number;
  birthday?: string;        // 'YYYY-MM-DD' — engine ages on this date
  college?: string;
  height?: number;          // inches  e.g. 76 = 6'4"
  weight?: number;          // lbs
  experience_years?: number;
  clutch_factor?: number;   // 0-99  performance boost in close games

  // ── Draft history ─────────────────────────────────────────────────────────
  draftYear?: number;
  draftTeam?: string;       // team abbreviation
  draftRound?: number;
  draftPick?: number;       // overall pick number

  // ── Core athleticism ──────────────────────────────────────────────────────
  spd?: number;  // speed
  acc?: number;  // acceleration
  agi?: number;  // agility
  str?: number;  // strength
  awr?: number;  // awareness / football IQ
  sta?: number;  // stamina
  inj?: number;  // injury resistance (99 = iron man)

  // ── Passing (QB) ──────────────────────────────────────────────────────────
  thp?: number;               // throw power
  tha?: number;               // throw accuracy
  throwOnRun?: number;        // accuracy while scrambling
  throwUnderPressure?: number;// composure with pass rush closing
  breakSack?: number;         // evade / escape before sack completes
  playAction?: number;        // PA fake sell; opens receivers

  // ── Receiving (WR / TE / RB) ──────────────────────────────────────────────
  cat?: number;               // catching
  rte?: number;               // route running
  catchingTraffic?: number;   // over-middle / contested reliability
  spectacularCatch?: number;  // one-handed, diving, acrobatic grabs
  release?: number;           // off-the-line vs press
  jump?: number;              // vertical / jump-ball wins

  // ── Ball carrier ──────────────────────────────────────────────────────────
  juke?: number;
  breakTackle?: number;
  stiffArm?: number;
  elusiveness?: number;
  changeOfDirection?: number;
  ballCarrying?: number;      // fumble resistance
  playRecognition?: number;
  bsv?: number;               // ball security summary stat

  // ── Blocking ──────────────────────────────────────────────────────────────
  blk?: number;               // overall blocking summary
  leadBlocking?: number;
  impactBlocking?: number;
  pbp?: number;  // pass block power
  rbp?: number;  // run block power
  pbf?: number;  // pass block finesse
  rbf?: number;  // run block finesse
  powerMoves?: number;
  finesseMoves?: number;

  // ── Defense ───────────────────────────────────────────────────────────────
  tak?: number;           // tackling
  psr?: number;           // pass rush skill
  cov?: number;           // coverage overall
  hitPower?: number;
  zoneCoverage?: number;
  manCoverage?: number;
  press?: number;         // press-coverage skill vs WR release

  // ── Development ───────────────────────────────────────────────────────────
  potential?: number;     // 0-99 ceiling; drives growth rate
  workEthic?: number;
  coachability?: number;
  veteranResilience?: number;
  developmentType?: 'NORMAL' | 'HIGH_POTENTIAL' | 'LATE_BLOOMER' | 'STEADY' | 'DECLINING_SLOWLY' | 'DECLINING_FAST' | 'BOOM_OR_BUST';
  /** Stable franchise badge progression. Optional for legacy and authored rosters. */
  rankedBadges?: import('./dna').RankedBadge[];
  /** Career/Franchise shared identity. Optional for all pre-bridge saves. */
  sharedIdentity?: SharedPlayerIdentity;
  /** Historical identity metadata used only by authored era rosters. */
  historicalIdentity?: {
    stableId: string;
    eraId: string;
    sourceNote: string;
    contractNote?: string;
  };

  // ── Behaviors ─────────────────────────────────────────────────────────────
  tend?: Tendency[];
  tendencyDetail?: PlayerTendencyDetail;

  // ── Rich data ─────────────────────────────────────────────────────────────
  contract?: PlayerContract;
  awards?: PlayerAward[];
  careerStats?: PlayerSeasonStat[];

  // ── Portrait / appearance ─────────────────────────────────────────────────
  portrait?: string;      // path e.g. '/portraits/malone.png'
  skinTone?: number;      // 0 (lightest) – 7 (darkest)
  faceIdx?: number;       // canonical face preset index
  hairIdx?: number;       // canonical portrait hairstyle index
  hairColor?: 'black' | 'light_brown' | 'dark_brown' | 'brown' | 'blonde' | 'red' | 'auburn' | 'gray' | 'white' | 'bald';
  facialHair?: import('./appearanceCatalog').CanonicalFacialHairId;

  // ── Equipment ─────────────────────────────────────────────────────────────
  /** On-field gear loadout (visor, mouthguard, arm sleeves). */
  gear?: PlayerGear;
}


// ─────────────────────────────────────────────────────────────────────────────
// [COACHING]
// ─────────────────────────────────────────────────────────────────────────────

export type OffensiveStyle = 'Air Raid' | 'West Coast' | 'Balanced' | 'Run Heavy' | 'Vertical Attack' | 'RPO-focused';
export type DefensiveStyle = 'Blitz Heavy' | 'Zone Coverage' | 'Man Coverage' | 'Hybrid';
export type Tempo          = 'Fast' | 'Average' | 'Slow';
export type HeadCoachType  = 'Offensive-minded' | 'Defensive-minded' | 'Balanced' | 'Aggressive' | 'Conservative';

export type CoachRole = 'HC' | 'OC' | 'DC' | 'STC';
export type CoachPersona =
  | 'innovator'
  | 'ground_and_pound'
  | 'gunslinger'
  | 'blitz_aggressor'
  | 'zone_master'
  | 'situational_manager'
  | 'specialist';

/** Role-specific coach ratings used by live play calling and special teams.
 * These are deliberately separate from player ratings: staff should tilt
 * decisions and execution without replacing the players on the field. */
export interface CoachIdentityAttributes {
  playCallingIQ: number;
  adaptability: number;
  aggression: number;
  situationalIQ: number;
  playerDevelopment: number;
  clockManagement: number;
  riskManagement: number;
  runGame: number;
  passGame: number;
  pressure: number;
  coverage: number;
  runFit: number;
  disguise: number;
  kickPower: number;
  kickAccuracy: number;
  returnGame: number;
  coverageTeams: number;
  teaching: number;
}

/** Complete authored/generated staff identity shown in team and franchise
 * views. All fields are plain data so old saves can ignore the extension. */
export interface CoachIdentityProfile {
  role: CoachRole;
  name: string;
  firstName: string;
  lastName: string;
  age: number;
  heightIn: number;
  weightLb: number;
  persona: CoachPersona;
  philosophy: string;
  identity: string;
  biography: string;
  hometown: string;
  almaMater: string;
  attributes: CoachIdentityAttributes;
}

export interface CoachingStaff {
  // ── Head coach ────────────────────────────────────────────────────────────
  hc: string;                   // fictional name
  hcType?: HeadCoachType;
  hcAggressiveness?: number;    // 0-99
  clockMgmt?: number;           // 0-99  two-minute / late-game decisions
  riskTolerance?: number;       // 0-99
  playerDevelopment?: number;   // 0-99  boosts young player growth
  gameAdjustment?: number;      // 0-99  half-time scheme changes

  // ── Scheme ────────────────────────────────────────────────────────────────
  off: OffensiveStyle;
  def: DefensiveStyle;
  tempo: Tempo;
  fourthDownAggression: number; // 0-100  drives 4th-down go-for-it AI

  // ── Coordinators ──────────────────────────────────────────────────────────
  ocName?: string;              // offensive coordinator
  ocAggressiveness?: number;    // 0-99
  dcName?: string;              // defensive coordinator
  dcAggressiveness?: number;    // 0-99
  stcName?: string;             // special teams coordinator
  stcAggressiveness?: number;   // 0-99

  // ── Complete staff identities (added without changing legacy fields) ─────
  hcProfile?: CoachIdentityProfile;
  ocProfile?: CoachIdentityProfile;
  dcProfile?: CoachIdentityProfile;
  stcProfile?: CoachIdentityProfile;

  // ── HC portrait (staffPortrait.ts palette refs) ───────────────────────────
  hcSkinTone?: number;          // 0-7
  hcFaceIdx?: number;           // 0-7
  hcHairIdx?: number;           // 0-25
  hcHairColor?: 'black' | 'brown' | 'blonde' | 'red' | 'auburn' | 'gray' | 'white' | 'bald';

  notes?: string;               // scouting / flavor text
}

// ─────────────────────────────────────────────────────────────────────────────
// [DEFENSIVE IDENTITY] — team personality used by the live defensive coordinator
// ─────────────────────────────────────────────────────────────────────────────

export type DefensiveIdentityShell = 'single_high' | 'two_high' | 'quarters' | 'zero';
export type DefensiveIdentityLeverage = 'inside' | 'outside' | 'press' | 'over_top' | 'flat' | 'hook';
export type DefensiveIdentityRunFit = 'gap' | 'spill' | 'box' | 'contain' | 'alley' | 'light_box';

/**
 * A compact, user-facing team defensive personality. Numeric fields are
 * preferences, not ratings: the game still layers them over down, distance,
 * score, personnel, fatigue, and anti-repeat rules.
 */
export interface TeamDefensiveIdentity {
  key: string;
  label: string;
  preferredShells: Record<DefensiveIdentityShell, number>;
  pressureBias: number;       // -1..1: four-man rush ↔ pressure packages
  runCommitment: number;      // -1..1: light box ↔ extra-gap commitment
  disguise: number;           // 0..1: pre-snap disguise / late rotation
  adjustmentSpeed: number;    // 0..1: route exchange and scramble response
  leverage: DefensiveIdentityLeverage;
  runFit: DefensiveIdentityRunFit;
  preferredCalls?: Record<string, number>;
}

export interface TeamRoster2026Identity {
  /** Optional on legacy/custom records; resolver supplies a safe default. */
  defensiveIdentity?: TeamDefensiveIdentity;
}

/**
 * Every playable fictional pro team has an explicit defensive personality.
 * Keep these descriptive rather than tying them to real-world branding; the
 * same table is used by ordinary games and era-generated rosters.
 */
export const TEAM_DEFENSIVE_IDENTITIES: Record<string, TeamDefensiveIdentity> = {
  BUF: { key: 'split_field', label: 'Split-Field Match', preferredShells: { single_high: 0.65, two_high: 1.35, quarters: 1.2, zero: 0.45 }, pressureBias: 0.05, runCommitment: -0.05, disguise: 0.72, adjustmentSpeed: 0.78, leverage: 'over_top', runFit: 'gap', preferredCalls: { cover_4: 1.18, cover_3: 1.08, tampa_2: 1.08 } },
  MIA: { key: 'speed_pressure', label: 'Speed Pressure', preferredShells: { single_high: 1.15, two_high: 0.9, quarters: 0.8, zero: 1.05 }, pressureBias: 0.42, runCommitment: 0.05, disguise: 0.5, adjustmentSpeed: 0.84, leverage: 'outside', runFit: 'contain', preferredCalls: { nickel_blitz: 1.2, zone_blitz: 1.15, cover_3: 1.05 } },
  NEP: { key: 'situational_match', label: 'Situational Match', preferredShells: { single_high: 0.95, two_high: 1.12, quarters: 1.12, zero: 0.55 }, pressureBias: 0.1, runCommitment: 0, disguise: 0.8, adjustmentSpeed: 0.9, leverage: 'inside', runFit: 'gap', preferredCalls: { cover_4: 1.16, tampa_2: 1.1, zone_blitz: 1.08 } },
  NYA: { key: 'split_safety', label: 'Split-Safety Match', preferredShells: { single_high: 0.78, two_high: 1.3, quarters: 1.15, zero: 0.5 }, pressureBias: 0.08, runCommitment: -0.08, disguise: 0.75, adjustmentSpeed: 0.8, leverage: 'over_top', runFit: 'alley', preferredCalls: { cover_4: 1.16, dime: 1.12, cover_2: 1.08 } },
  BAL: { key: 'pressure_front', label: 'Pressure Front', preferredShells: { single_high: 1.15, two_high: 0.8, quarters: 0.72, zero: 1.2 }, pressureBias: 0.5, runCommitment: 0.18, disguise: 0.7, adjustmentSpeed: 0.7, leverage: 'press', runFit: 'spill', preferredCalls: { zero_blitz: 1.22, zone_blitz: 1.16, engage_8: 1.1 } },
  CIN: { key: 'coverage_rush', label: 'Coverage Rush', preferredShells: { single_high: 0.95, two_high: 1.08, quarters: 1.1, zero: 0.45 }, pressureBias: -0.12, runCommitment: -0.02, disguise: 0.62, adjustmentSpeed: 0.76, leverage: 'over_top', runFit: 'gap', preferredCalls: { cover_4: 1.12, cover_3: 1.1, dime: 1.08 } },
  CLE: { key: 'gap_control', label: 'Gap Control', preferredShells: { single_high: 1.0, two_high: 0.86, quarters: 0.7, zero: 1.05 }, pressureBias: 0.18, runCommitment: 0.38, disguise: 0.4, adjustmentSpeed: 0.58, leverage: 'inside', runFit: 'box', preferredCalls: { engage_8: 1.2, run_contain: 1.16, cover_3: 1.05 } },
  PIT: { key: 'blitz_front', label: 'Blitz Front', preferredShells: { single_high: 1.14, two_high: 0.72, quarters: 0.6, zero: 1.18 }, pressureBias: 0.58, runCommitment: 0.3, disguise: 0.58, adjustmentSpeed: 0.65, leverage: 'press', runFit: 'spill', preferredCalls: { zone_blitz: 1.2, nickel_blitz: 1.18, zero_blitz: 1.16 } },
  HOU: { key: 'multiple_front', label: 'Multiple Front', preferredShells: { single_high: 1.08, two_high: 1.0, quarters: 0.92, zero: 0.78 }, pressureBias: 0.22, runCommitment: 0.12, disguise: 0.68, adjustmentSpeed: 0.72, leverage: 'outside', runFit: 'gap', preferredCalls: { zone_blitz: 1.13, cover_3: 1.1, nickel_blitz: 1.08 } },
  IND: { key: 'press_bail', label: 'Press-and-Bail', preferredShells: { single_high: 1.08, two_high: 0.95, quarters: 0.92, zero: 0.62 }, pressureBias: 0.15, runCommitment: 0.08, disguise: 0.55, adjustmentSpeed: 0.68, leverage: 'outside', runFit: 'contain', preferredCalls: { man_coverage: 1.13, cover_3: 1.08, run_contain: 1.1 } },
  JAX: { key: 'edge_contain', label: 'Edge Contain', preferredShells: { single_high: 1.1, two_high: 0.82, quarters: 0.74, zero: 0.86 }, pressureBias: 0.2, runCommitment: 0.26, disguise: 0.45, adjustmentSpeed: 0.62, leverage: 'outside', runFit: 'contain', preferredCalls: { run_contain: 1.24, cover_3: 1.08, nickel_blitz: 1.08 } },
  TEN: { key: 'hybrid_match', label: 'Hybrid Match', preferredShells: { single_high: 1.0, two_high: 1.05, quarters: 1.0, zero: 0.7 }, pressureBias: 0.16, runCommitment: 0.08, disguise: 0.64, adjustmentSpeed: 0.75, leverage: 'inside', runFit: 'gap', preferredCalls: { cover_3: 1.1, zone_blitz: 1.1, cover_4: 1.08 } },
  DEN: { key: 'deep_quarters', label: 'Deep Quarters', preferredShells: { single_high: 0.72, two_high: 1.0, quarters: 1.38, zero: 0.35 }, pressureBias: -0.2, runCommitment: -0.12, disguise: 0.7, adjustmentSpeed: 0.78, leverage: 'over_top', runFit: 'light_box', preferredCalls: { quarter: 1.25, cover_4: 1.2, dime: 1.1 } },
  KCM: { key: 'simulated_pressure', label: 'Simulated Pressure', preferredShells: { single_high: 1.0, two_high: 1.15, quarters: 1.0, zero: 0.72 }, pressureBias: 0.28, runCommitment: 0.02, disguise: 0.88, adjustmentSpeed: 0.82, leverage: 'inside', runFit: 'gap', preferredCalls: { zone_blitz: 1.18, tampa_2: 1.12, cover_3: 1.08 } },
  LVR: { key: 'man_pressure', label: 'Man Pressure', preferredShells: { single_high: 1.28, two_high: 0.65, quarters: 0.55, zero: 1.12 }, pressureBias: 0.46, runCommitment: 0.16, disguise: 0.52, adjustmentSpeed: 0.66, leverage: 'press', runFit: 'spill', preferredCalls: { man_coverage: 1.16, nickel_blitz: 1.2, zero_blitz: 1.12 } },
  LAS: { key: 'two_high_match', label: 'Two-High Match', preferredShells: { single_high: 0.78, two_high: 1.3, quarters: 1.18, zero: 0.4 }, pressureBias: -0.02, runCommitment: -0.04, disguise: 0.78, adjustmentSpeed: 0.82, leverage: 'over_top', runFit: 'alley', preferredCalls: { cover_4: 1.15, cover_2: 1.1, dime: 1.08 } },
  DAL: { key: 'aggressive_quarters', label: 'Aggressive Quarters', preferredShells: { single_high: 0.86, two_high: 1.0, quarters: 1.28, zero: 0.64 }, pressureBias: 0.24, runCommitment: 0.06, disguise: 0.62, adjustmentSpeed: 0.75, leverage: 'over_top', runFit: 'alley', preferredCalls: { cover_4: 1.2, quarter: 1.1, zone_blitz: 1.08 } },
  NYE: { key: 'disguise_pressure', label: 'Disguise and Pressure', preferredShells: { single_high: 1.15, two_high: 1.02, quarters: 0.8, zero: 0.98 }, pressureBias: 0.34, runCommitment: 0.16, disguise: 0.86, adjustmentSpeed: 0.78, leverage: 'press', runFit: 'spill', preferredCalls: { zone_blitz: 1.16, man_coverage: 1.12, nickel_blitz: 1.14 } },
  PHI: { key: 'wide_front', label: 'Wide Front Pressure', preferredShells: { single_high: 1.08, two_high: 0.88, quarters: 0.72, zero: 1.02 }, pressureBias: 0.4, runCommitment: 0.22, disguise: 0.55, adjustmentSpeed: 0.7, leverage: 'outside', runFit: 'spill', preferredCalls: { zone_blitz: 1.17, run_contain: 1.12, nickel_blitz: 1.1 } },
  WAS: { key: 'zone_match', label: 'Zone Match', preferredShells: { single_high: 0.9, two_high: 1.1, quarters: 1.12, zero: 0.5 }, pressureBias: 0.04, runCommitment: 0.02, disguise: 0.74, adjustmentSpeed: 0.86, leverage: 'inside', runFit: 'gap', preferredCalls: { cover_3: 1.14, cover_4: 1.12, tampa_2: 1.08 } },
  CHI: { key: 'bear_front', label: 'Bear Front', preferredShells: { single_high: 1.08, two_high: 0.7, quarters: 0.6, zero: 1.16 }, pressureBias: 0.3, runCommitment: 0.48, disguise: 0.38, adjustmentSpeed: 0.55, leverage: 'inside', runFit: 'box', preferredCalls: { engage_8: 1.2, goal_line: 1.08, run_contain: 1.16 } },
  DET: { key: 'aggressive_run_fit', label: 'Aggressive Run Fit', preferredShells: { single_high: 1.12, two_high: 0.8, quarters: 0.68, zero: 1.08 }, pressureBias: 0.3, runCommitment: 0.42, disguise: 0.45, adjustmentSpeed: 0.64, leverage: 'inside', runFit: 'spill', preferredCalls: { engage_8: 1.16, zone_blitz: 1.12, run_contain: 1.15 } },
  GBP: { key: 'pattern_match', label: 'Pattern Match', preferredShells: { single_high: 0.82, two_high: 1.08, quarters: 1.22, zero: 0.48 }, pressureBias: 0.02, runCommitment: -0.02, disguise: 0.76, adjustmentSpeed: 0.82, leverage: 'over_top', runFit: 'alley', preferredCalls: { cover_4: 1.18, quarter: 1.1, cover_3: 1.08 } },
  MIN: { key: 'pressure_match', label: 'Pressure Match', preferredShells: { single_high: 1.08, two_high: 1.0, quarters: 0.82, zero: 0.9 }, pressureBias: 0.32, runCommitment: 0.14, disguise: 0.7, adjustmentSpeed: 0.75, leverage: 'inside', runFit: 'spill', preferredCalls: { zone_blitz: 1.16, cover_3: 1.1, nickel_blitz: 1.1 } },
  ATL: { key: 'cover_three_rally', label: 'Cover Three Rally', preferredShells: { single_high: 1.3, two_high: 0.82, quarters: 0.7, zero: 0.5 }, pressureBias: 0.04, runCommitment: 0.1, disguise: 0.58, adjustmentSpeed: 0.7, leverage: 'flat', runFit: 'gap', preferredCalls: { cover_3: 1.25, run_contain: 1.08, zone_blitz: 1.06 } },
  CAP: { key: 'nickel_match', label: 'Nickel Match', preferredShells: { single_high: 0.82, two_high: 1.16, quarters: 1.2, zero: 0.46 }, pressureBias: 0.12, runCommitment: -0.1, disguise: 0.72, adjustmentSpeed: 0.82, leverage: 'inside', runFit: 'alley', preferredCalls: { dime: 1.18, cover_4: 1.12, nickel_blitz: 1.08 } },
  NOS: { key: 'fire_zone', label: 'Fire Zone', preferredShells: { single_high: 1.12, two_high: 0.86, quarters: 0.7, zero: 0.88 }, pressureBias: 0.38, runCommitment: 0.12, disguise: 0.58, adjustmentSpeed: 0.68, leverage: 'outside', runFit: 'spill', preferredCalls: { zone_blitz: 1.22, nickel_blitz: 1.1, cover_3: 1.08 } },
  TAM: { key: 'tampa_shell', label: 'Tampa Shell', preferredShells: { single_high: 0.72, two_high: 1.35, quarters: 0.95, zero: 0.38 }, pressureBias: -0.08, runCommitment: -0.02, disguise: 0.62, adjustmentSpeed: 0.74, leverage: 'hook', runFit: 'gap', preferredCalls: { tampa_2: 1.3, cover_2: 1.16, cover_3: 1.06 } },
  ARC: { key: 'dime_discipline', label: 'Dime Discipline', preferredShells: { single_high: 0.62, two_high: 1.18, quarters: 1.24, zero: 0.3 }, pressureBias: -0.22, runCommitment: -0.2, disguise: 0.8, adjustmentSpeed: 0.88, leverage: 'over_top', runFit: 'light_box', preferredCalls: { dime: 1.22, quarter: 1.18, cover_4: 1.12 } },
  LAR: { key: 'disguise_quarters', label: 'Disguise Quarters', preferredShells: { single_high: 0.82, two_high: 1.12, quarters: 1.3, zero: 0.46 }, pressureBias: 0.1, runCommitment: -0.04, disguise: 0.9, adjustmentSpeed: 0.84, leverage: 'over_top', runFit: 'alley', preferredCalls: { cover_4: 1.2, quarter: 1.14, zone_blitz: 1.06 } },
  SF4: { key: 'wide_nine_contain', label: 'Wide-Nine Contain', preferredShells: { single_high: 1.08, two_high: 0.9, quarters: 0.78, zero: 0.75 }, pressureBias: 0.24, runCommitment: 0.2, disguise: 0.52, adjustmentSpeed: 0.72, leverage: 'outside', runFit: 'contain', preferredCalls: { run_contain: 1.2, cover_3: 1.1, zone_blitz: 1.08 } },
  SEA: { key: 'legion_quarters', label: 'Legion Quarters', preferredShells: { single_high: 0.9, two_high: 1.02, quarters: 1.34, zero: 0.52 }, pressureBias: 0.12, runCommitment: 0.02, disguise: 0.78, adjustmentSpeed: 0.8, leverage: 'outside', runFit: 'alley', preferredCalls: { cover_4: 1.22, quarter: 1.14, cover_3: 1.08 } },
};

export function defaultTeamDefensiveIdentity(abbr: string): TeamDefensiveIdentity {
  // Stable fallback for legacy saves, custom teams, and future expansion slots.
  let hash = 2166136261;
  for (const ch of abbr) { hash ^= ch.charCodeAt(0); hash = Math.imul(hash, 16777619); }
  const variants: TeamDefensiveIdentity[] = [
    { key: 'default_zone', label: 'Balanced Zone', preferredShells: { single_high: 1.05, two_high: 1.05, quarters: 1, zero: 0.55 }, pressureBias: 0, runCommitment: 0, disguise: 0.55, adjustmentSpeed: 0.65, leverage: 'inside', runFit: 'gap', preferredCalls: { cover_3: 1.08 } },
    { key: 'default_man', label: 'Balanced Man', preferredShells: { single_high: 1.15, two_high: 0.9, quarters: 0.82, zero: 0.72 }, pressureBias: 0.12, runCommitment: 0.08, disguise: 0.45, adjustmentSpeed: 0.62, leverage: 'press', runFit: 'gap', preferredCalls: { man_coverage: 1.08 } },
    { key: 'default_match', label: 'Balanced Match', preferredShells: { single_high: 0.9, two_high: 1.05, quarters: 1.12, zero: 0.5 }, pressureBias: 0.04, runCommitment: -0.04, disguise: 0.68, adjustmentSpeed: 0.74, leverage: 'over_top', runFit: 'alley', preferredCalls: { cover_4: 1.08 } },
  ];
  return { ...variants[Math.abs(hash) % variants.length]!, preferredShells: { ...variants[Math.abs(hash) % variants.length]!.preferredShells }, preferredCalls: { ...variants[Math.abs(hash) % variants.length]!.preferredCalls } };
}


// ─────────────────────────────────────────────────────────────────────────────
// [TEAM ROSTER]  — top-level object consumed by every game mode
// ─────────────────────────────────────────────────────────────────────────────

export interface TeamRoster2026 {
  abbr: string;           // 3-letter team abbreviation
  team: string;           // fictional full team name
  coaching: CoachingStaff;
  players: RatedPlayer[];
  defensiveIdentity?: TeamDefensiveIdentity;
   /** Explicit personnel order for the depth-chart screen. Keys use the UI
    * groups plus source-card aliases (LDE, NT, RDE, WLB, LILB, RILB, SLB,
    * LCB, RCB, NB); values use `${jersey}|${display name}` so the authored
    * lineup survives OVR ties. */
  depthChart?: Record<string, string[]>;
  /** Team-specific defensive packages shown in the Franchise handbook and
   * used as the human-readable bridge between fronts and play calls. */
  defensiveFormations?: TeamDefensiveFormation[];
}

export interface TeamDefensiveFormation {
  id: string;
  label: string;
  front: string;
  coverage: string;
  personnel: string;
  description: string;
  calls: string[];
}

// ─────────────────────────────────────────────────────────────────────────────
// [VALIDATION]  — creation-time schema checks
// ─────────────────────────────────────────────────────────────────────────────

/** Attributes that belong only on players, never on coaching-staff entries. */
const _PLAYER_ONLY_ATTRS: (keyof RatedPlayer)[] = ['spd', 'acc', 'str', 'tak', 'cat'];

/**
 * Validate a partial RatedPlayer before insertion.
 * Returns a (possibly empty) list of human-readable error strings.
 * Missing appearance fields are filled with safe defaults — never throws.
 */
export function validateRatedPlayer(
  p: Partial<RatedPlayer>,
  existingNums?: number[],
): string[] {
  const errors: string[] = [];
  const isCoach = p.pos === undefined || (p.role ?? '').toLowerCase().includes('coach');

  // (a) Coaches must not carry player-only attributes
  if (isCoach) {
    for (const k of _PLAYER_ONLY_ATTRS) {
      if (p[k] !== undefined && (p[k] as number) !== 0) {
        errors.push(`Coach record has player-only attribute '${k}'=${p[k]}; remove it.`);
      }
    }
  }

  // (b) Jersey number uniqueness (if an existing-num list is provided)
  if (existingNums && p.num !== undefined && existingNums.includes(p.num)) {
    errors.push(`Jersey number ${p.num} already exists in this team — must be unique.`);
  }

  // (c) Fill missing appearance fields with safe defaults; warn but never throw
  if ((p as Partial<RatedPlayer>).skinTone === undefined) {
    (p as any).skinTone = 0;
    console.warn('[validateRatedPlayer] skinTone missing — defaulting to 0');
  }
  if ((p as Partial<RatedPlayer>).hairIdx === undefined) {
    (p as any).hairIdx = 0;
    console.warn('[validateRatedPlayer] hairIdx missing — defaulting to 0');
  }
  if ((p as Partial<RatedPlayer>).hairColor === undefined) {
    (p as any).hairColor = 'black';
    console.warn('[validateRatedPlayer] hairColor missing — defaulting to "black"');
  }

  return errors;
}

// ─── Complete league-wide staff identity generation ────────────────────────
// The authored roster intentionally keeps the old compact coaching fields
// readable. These helpers fill the richer identity layer once, after canon
// overrides are applied, so every team has four complete staff profiles.
const _COACH_FIRST_NAMES = [...SHARED_FIRST_NAMES];
const _COACH_LAST_NAMES = [...SHARED_LAST_NAMES];
const _COACH_CITIES = [...SHARED_HOMETOWNS];
const _COACH_SCHOOLS = [
  'Great Lakes State', 'North Valley', 'Piedmont Tech', 'Red River College',
  'Coastal Plains', 'Mountain State', 'Metro State', 'Atlantic Union',
];

function _coachHash(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function _coachRating(seed: string, offset: number, min = 62, max = 94): number {
  return min + (_coachHash(`${seed}:${offset}`) % (max - min + 1));
}

function _coachName(name: string | undefined, seed: string, role: CoachRole): {
  name: string; firstName: string; lastName: string;
} {
  const explicit = (name ?? '').trim();
  const generated = explicit || `${_COACH_FIRST_NAMES[_coachHash(`${seed}:${role}:first`) % _COACH_FIRST_NAMES.length]} ${_COACH_LAST_NAMES[_coachHash(`${seed}:${role}:last`) % _COACH_LAST_NAMES.length]}`;
  const parts = generated.split(/\s+/);
  return {
    name: generated,
    firstName: parts[0] ?? generated,
    lastName: parts.slice(1).join(' ') || 'Coach',
  };
}

function _coachPersona(coaching: CoachingStaff, role: CoachRole): CoachPersona {
  if (role === 'OC') {
    if (coaching.off === 'Run Heavy') return 'ground_and_pound';
    if (coaching.off === 'Air Raid' || coaching.off === 'Vertical Attack') return 'gunslinger';
    if (coaching.off === 'RPO-focused') return 'innovator';
    return 'situational_manager';
  }
  if (role === 'DC') {
    if (coaching.def === 'Blitz Heavy') return 'blitz_aggressor';
    if (coaching.def === 'Zone Coverage') return 'zone_master';
    return coaching.def === 'Man Coverage' ? 'blitz_aggressor' : 'situational_manager';
  }
  if (role === 'STC') return 'specialist';
  if (coaching.hcType === 'Aggressive') return 'innovator';
  if (coaching.hcType === 'Conservative') return 'situational_manager';
  return coaching.hcType === 'Defensive-minded' ? 'zone_master' : 'situational_manager';
}

function _coachProfile(
  abbr: string,
  teamName: string,
  coaching: CoachingStaff,
  role: CoachRole,
  explicitName?: string,
): CoachIdentityProfile {
  const seed = `${abbr}:${role}:${explicitName ?? ''}`;
  const named = _coachName(explicitName, abbr, role);
  const persona = _coachPersona(coaching, role);
  const base = _coachRating(seed, 1);
  const aggression = Math.max(40, Math.min(99,
    _coachRating(seed, 2, 50, 94) + ((coaching.hcAggressiveness ?? coaching.fourthDownAggression ?? 70) - 70) / 4,
  ));
  const attributes: CoachIdentityAttributes = {
    playCallingIQ: _coachRating(seed, 3, 58, 97),
    adaptability: _coachRating(seed, 4, 58, 97),
    aggression,
    situationalIQ: _coachRating(seed, 5, 58, 97),
    playerDevelopment: coaching.playerDevelopment ?? _coachRating(seed, 6),
    clockManagement: coaching.clockMgmt ?? _coachRating(seed, 7),
    riskManagement: coaching.riskTolerance ?? _coachRating(seed, 8),
    runGame: _coachRating(seed, 9, 55, 96),
    passGame: _coachRating(seed, 10, 55, 96),
    pressure: _coachRating(seed, 11, 55, 96),
    coverage: _coachRating(seed, 12, 55, 96),
    runFit: _coachRating(seed, 13, 55, 96),
    disguise: _coachRating(seed, 14, 55, 96),
    kickPower: _coachRating(seed, 15, 55, 96),
    kickAccuracy: _coachRating(seed, 16, 55, 96),
    returnGame: _coachRating(seed, 17, 55, 96),
    coverageTeams: _coachRating(seed, 18, 55, 96),
    teaching: _coachRating(seed, 19, 58, 97),
  };

  // Make the role's lane visibly matter without turning any one coach into a
  // hidden player-rating multiplier.
  if (role === 'OC') {
    attributes.passGame = Math.max(attributes.passGame, coaching.off === 'Air Raid' ? 86 : 70);
    attributes.runGame = Math.max(attributes.runGame, coaching.off === 'Run Heavy' ? 86 : 70);
  } else if (role === 'DC') {
    attributes.pressure = Math.max(attributes.pressure, coaching.def === 'Blitz Heavy' ? 86 : 70);
    attributes.coverage = Math.max(attributes.coverage, coaching.def === 'Zone Coverage' ? 86 : 70);
  } else if (role === 'STC') {
    attributes.kickAccuracy = Math.max(attributes.kickAccuracy, 72);
    attributes.coverageTeams = Math.max(attributes.coverageTeams, 72);
    attributes.returnGame = Math.max(attributes.returnGame, 72);
  }

  const philosophy =
    role === 'HC' ? `${coaching.hcType ?? 'Balanced'} leadership · ${coaching.fourthDownAggression ?? 50}/100 fourth-down aggression`
    : role === 'OC' ? `${coaching.off} · ${coaching.tempo} tempo · ${persona.replaceAll('_', ' ')}`
    : role === 'DC' ? `${coaching.def} · pressure ${attributes.pressure}/99 · disguise ${attributes.disguise}/99`
    : `Field-position specialist · kick precision ${attributes.kickAccuracy}/99 · return detail ${attributes.returnGame}/99`;

  return {
    role,
    ...named,
    age: 34 + (_coachHash(`${seed}:age`) % 29),
    heightIn: 66 + (_coachHash(`${seed}:height`) % 17),
    weightLb: 165 + (_coachHash(`${seed}:weight`) % 111),
    persona,
    philosophy,
    identity: `${persona.replaceAll('_', ' ')} ${role} for ${teamName}`,
    biography: `${named.name} is the ${role === 'HC' ? 'head coach' : role === 'OC' ? 'offensive coordinator' : role === 'DC' ? 'defensive coordinator' : 'special teams coordinator'} of ${teamName}. ${philosophy}.`,
    hometown: _COACH_CITIES[_coachHash(`${seed}:city`) % _COACH_CITIES.length]!,
    almaMater: _COACH_SCHOOLS[_coachHash(`${seed}:school`) % _COACH_SCHOOLS.length]!,
    attributes,
  };
}

// ─── Custom 2026 canon coaching overrides ───
// User-mandated assignments for the alternate-universe season. Applied at
// module-eval time below so any consumer reading from ROSTER_DB_2026 sees
// the canonical staff.
export const COACHING_CANON_2026: Record<string, Partial<CoachingStaff>> = {
  // Requested named assignments in the fictional team universe.
  LAS: {
    ocName: 'Mike McDaniel',
    off: 'RPO-focused',
    tempo: 'Fast',
    ocAggressiveness: 88,
    notes: 'Motion-heavy spacing, RPO answers, and creative perimeter formations',
  },
  MIA: {
    hc: 'Jeff Hafley',
    hcType: 'Defensive-minded',
    def: 'Man Coverage',
    hcAggressiveness: 82,
    fourthDownAggression: 76,
    gameAdjustment: 91,
    notes: 'Aggressive press coverage with fast second-half defensive adjustments',
  },
  ATL: {
    hc: 'Kevin Stefanski',
    hcType: 'Offensive-minded',
    off: 'West Coast',
    tempo: 'Average',
    fourthDownAggression: 74,
    clockMgmt: 90,
    playerDevelopment: 88,
    notes: 'Play-action sequencing, condensed formations, and disciplined game management',
  },
  // Giants: John Harbaugh (defensive-minded, aggressive on 4th down)
  NYE: {
    hc: 'John Harbaugh', hcType: 'Defensive-minded',
    hcAggressiveness: 86, fourthDownAggression: 90,
    clockMgmt: 92, riskTolerance: 80, playerDevelopment: 88, gameAdjustment: 92,
    hcSkinTone: 2, hcFaceIdx: 4, hcHairIdx: 6, hcHairColor: 'gray',
    ocName: 'Matt Nagy',
    ocAggressiveness: 82,
    dcName: 'Dennard Wilson',
    stcName: 'Chris Horton', stcAggressiveness: 80,
  },
  // Titans: Robert Saleh HC (defensive-minded, conservative) + Brian Daboll OC (Air Raid)
  TEN: {
    hc: 'Robert Saleh', hcType: 'Defensive-minded',
    hcAggressiveness: 70, fourthDownAggression: 66,
    clockMgmt: 80, riskTolerance: 62, playerDevelopment: 84, gameAdjustment: 80,
    def: 'Hybrid', dcName: 'Robert Saleh', dcAggressiveness: 78,
    ocName: 'Brian Daboll', off: 'Air Raid', ocAggressiveness: 88,
    notes: 'Saleh-led hybrid front, Daboll Air Raid passing concepts',
  },
  // ── 2026 Coaching Carousel ──
  DET: {
    hc: 'Dan Campbell', hcType: 'Aggressive',
    hcAggressiveness: 99, fourthDownAggression: 96,
    clockMgmt: 86, riskTolerance: 96, playerDevelopment: 92, gameAdjustment: 90,
    hcSkinTone: 2, hcFaceIdx: 6, hcHairIdx: 10, hcHairColor: 'bald',
    stcName: 'Dave Fipp', stcAggressiveness: 84,
    notes: 'Bite kneecaps. Ultra-aggressive 4th-down identity.',
  },
  PHI: {
    hc: 'Nick Sirianni', hcType: 'Offensive-minded',
    hcAggressiveness: 88, fourthDownAggression: 92,
    clockMgmt: 82, riskTolerance: 86, playerDevelopment: 84, gameAdjustment: 86,
    off: 'RPO-focused', tempo: 'Fast',
    notes: 'Tush-push enforcer, RPO + run-heavy with Hurts as runner',
  },
  NEP: {
    hc: 'Mike Vrabel', hcType: 'Defensive-minded',
    hcAggressiveness: 82, fourthDownAggression: 76,
    clockMgmt: 88, riskTolerance: 72, playerDevelopment: 86, gameAdjustment: 88,
    def: 'Hybrid', dcAggressiveness: 84,
    hcSkinTone: 2, hcFaceIdx: 2, hcHairIdx: 5, hcHairColor: 'brown',
    stcName: 'Joe Judge', stcAggressiveness: 76,
    notes: 'Physical, situational football — disciplined fronts',
  },
  LAR: {
    hc: 'Sean McVay', hcType: 'Offensive-minded',
    hcAggressiveness: 90, fourthDownAggression: 82,
    clockMgmt: 92, riskTolerance: 80, playerDevelopment: 88, gameAdjustment: 96,
    off: 'West Coast', tempo: 'Fast', ocAggressiveness: 90,
    hcSkinTone: 1, hcFaceIdx: 5, hcHairIdx: 3, hcHairColor: 'brown',
    stcName: 'Ejiro Evero', stcAggressiveness: 78,
    notes: 'Wide-zone, play-action concepts off 11 personnel',
  },
  SF4: {
    hc: 'Kyle Shanahan', hcType: 'Offensive-minded',
    hcAggressiveness: 86, fourthDownAggression: 80,
    clockMgmt: 88, riskTolerance: 78, playerDevelopment: 90, gameAdjustment: 96,
    off: 'West Coast', tempo: 'Average', ocAggressiveness: 88,
    hcSkinTone: 1, hcFaceIdx: 4, hcHairIdx: 5, hcHairColor: 'blonde',
    stcName: 'Brian Schneider', stcAggressiveness: 82,
    notes: 'Outside-zone identity, scheming receivers open',
  },
  SEA: {
    hc: 'Mike Macdonald', hcType: 'Defensive-minded',
    hcAggressiveness: 80, fourthDownAggression: 74,
    clockMgmt: 84, riskTolerance: 72, playerDevelopment: 86, gameAdjustment: 90,
    def: 'Hybrid', dcAggressiveness: 88,
    hcSkinTone: 2, hcFaceIdx: 0, hcHairIdx: 2, hcHairColor: 'brown',
    stcName: 'Larry Izzo', stcAggressiveness: 80,
    notes: 'Multiple-look defense, late-down coverage disguises',
  },
  DAL: {
    hc: 'Brian Schottenheimer', hcType: 'Offensive-minded',
    hcAggressiveness: 78, fourthDownAggression: 74,
    clockMgmt: 80, riskTolerance: 70, playerDevelopment: 78, gameAdjustment: 80,
    off: 'Balanced', tempo: 'Average', ocAggressiveness: 80,
    notes: 'Pass-first balanced attack with downhill run game',
  },
  // Bills: Joe Brady promoted to HC
  BUF: {
    hc: 'Joe Brady', hcType: 'Offensive-minded',
    hcAggressiveness: 90, fourthDownAggression: 84,
    clockMgmt: 80, riskTolerance: 86, playerDevelopment: 84, gameAdjustment: 86,
    off: 'Vertical Attack', tempo: 'Fast', ocAggressiveness: 90,
    notes: 'Allen-led RPO + designed QB runs in red zone',
  },
  // Raiders: Klint Kubiak elevated to HC
  LVR: {
    hc: 'Klint Kubiak', hcType: 'Offensive-minded',
    hcAggressiveness: 82, fourthDownAggression: 78,
    clockMgmt: 82, riskTolerance: 76, playerDevelopment: 82, gameAdjustment: 84,
    off: 'West Coast', tempo: 'Average', ocAggressiveness: 82,
    notes: 'Shanahan-tree wide-zone, play-action layering',
  },
  // Steelers: Mike McCarthy takes over
  PIT: {
    hc: 'Mike McCarthy', hcType: 'Offensive-minded',
    hcAggressiveness: 76, fourthDownAggression: 72,
    clockMgmt: 88, riskTolerance: 70, playerDevelopment: 84, gameAdjustment: 84,
    off: 'Balanced', tempo: 'Average', ocAggressiveness: 80,
    notes: 'Pro-style West Coast offense, two-back personnel groupings',
  },
  // Browns: Todd Monken elevated to HC
  CLE: {
    hc: 'Todd Monken', hcType: 'Offensive-minded',
    hcAggressiveness: 86, fourthDownAggression: 82,
    clockMgmt: 80, riskTolerance: 80, playerDevelopment: 84, gameAdjustment: 84,
    off: 'Air Raid', tempo: 'Fast', ocAggressiveness: 90,
    notes: 'Spread sets, vertical concepts off motion',
  },
  // Chiefs: Andy Reid (canonical)
  KCM: {
    hc: 'Andy Reid', hcType: 'Offensive-minded',
    hcAggressiveness: 92, fourthDownAggression: 86,
    clockMgmt: 78, riskTolerance: 86, playerDevelopment: 92, gameAdjustment: 98,
    off: 'West Coast', tempo: 'Fast', ocAggressiveness: 92,
    hcSkinTone: 2, hcFaceIdx: 3, hcHairIdx: 5, hcHairColor: 'gray',
    stcName: 'Dave Toub', stcAggressiveness: 90,
    notes: 'Mahomes-led West Coast/spread hybrid, late-game wizardry',
  },
};

// Apply canon overrides at module load. Safe: ROSTER_DB_2026 is a const ref,
// but its property values are mutable plain objects.
function _applyCoachingCanon(): void {
  for (const [abbr, override] of Object.entries(COACHING_CANON_2026)) {
    const team = ROSTER_DB_2026[abbr];
    if (team) team.coaching = { ...team.coaching, ...override };
  }
}

function _ensureCompleteCoachingStaff(): void {
  for (const team of Object.values(ROSTER_DB_2026)) {
    const c = team.coaching;
    const hcProfile = c.hcProfile ?? _coachProfile(team.abbr, team.team, c, 'HC', c.hc);
    const ocProfile = c.ocProfile ?? _coachProfile(team.abbr, team.team, c, 'OC', c.ocName);
    const dcProfile = c.dcProfile ?? _coachProfile(team.abbr, team.team, c, 'DC', c.dcName);
    const stcProfile = c.stcProfile ?? _coachProfile(team.abbr, team.team, c, 'STC', c.stcName);

    // Keep legacy display fields in sync so old coaching cards, save exports,
    // and the new identity cards all show the same person.
    c.hc = hcProfile.name;
    c.ocName = ocProfile.name;
    c.dcName = dcProfile.name;
    c.stcName = stcProfile.name;
    c.hcProfile = hcProfile;
    c.ocProfile = ocProfile;
    c.dcProfile = dcProfile;
    c.stcProfile = stcProfile;
  }
}

export const ROSTER_DB_2026: Record<string, TeamRoster2026> = {
  // ════════════════════════ AFC EAST ════════════════════════
  BUF: {
    abbr: 'BUF', team: 'Buffalo Guardians',
    coaching: { hc: 'Joe Brady', off: 'Vertical Attack', def: 'Hybrid', fourthDownAggression: 78, tempo: 'Fast', notes: 'Allen-led RPO + designed QB runs in red zone' },
    players: [
      // ==================== QUARTERBACKS ====================
      { num: 17, name: 'Nathan Brooks', pos: 'QB', ovr: 97, arch: 'Gunslinger', role: 'Elite Quarterback', draftPick:7, draftRound: 1, draftYear: 2018, draftTeam: 'BUF', age: 30, experience_years: 8, inj: 88, sta: 90, clutch_factor: 95, spd: 88, agi: 82, str: 92, awr: 92, thp: 98, tha: 89, throwOnRun: 85, throwUnderPressure: 92, breakSack: 82, playAction: 88, skinTone: 0, faceIdx: 5, hairIdx: 4, hairColor: 'brown', facialHair: 'mustache', tend: ['aggressive_deep', "rpo_run", "escape_pressure"],
        contract: {
          totalValue: 330, incentiveCap: 350, yearsRemaining: 5, expiryYear: 2031, noTradeClause: true,
          rollingGuarantee: 250,
          annualBreakdown: [
            { year: 2026, cash: 58, guaranteedCash: 58, guaranteeType: "rolling" },
            { year: 2027, cash: 55, guaranteedCash: 55, guaranteeType: "rolling" },
            { year: 2028, cash: 52, guaranteedCash: 52, guaranteeType: "rolling" },
            { year: 2029, cash: 50, guaranteedCash: 45, guaranteeType: "rolling" },
            { year: 2030, cash: 48, guaranteedCash: 40, guaranteeType: "rolling" }
          ]
        },
        awards: [
          { icon: "🏆", label: "NFL MVP", desc: "2024", year: 2024 },
          { icon: "🏟️", label: "GRAND IRON CLASSIC  ×2", desc: "2020, 2023", year: 2023 },
        ],
      },
      {num: 11, name: 'Ryan Whitaker', pos: 'QB', ovr: 72, arch: 'Field General', age: 28, experience_years: 6, inj: 82, sta: 78, clutch_factor: 74, spd: 65, awr: 78, thp: 84, tha: 80, tend: ['safe_decisions', 'check_down'] },
      {num: 6, name: 'Tyler Brennan', pos: 'QB', ovr: 68, arch: 'Mobile Passer', age: 24, experience_years: 1, inj: 85, sta: 88, clutch_factor: 70, spd: 84, thp: 86, tha: 74},
      // ==================== RUNNING BACKS ====================
      { num: 4, name: "Marcus Coleman", pos: 'RB', ovr: 88, arch: "Elusive", age: 26, draftPick: 63, draftRound: 2, draftYear: 2022, draftTeam: 'BUF', experience_years: 4, inj: 86, sta: 89,  clutch_factor: 84,  spd: 92, acc: 90, agi: 91,  str: 78,  cat: 78,  awr: 82, tend: ["cutback", "home_run_hitter"],
        contract: {
          totalValue: 46, incentiveCap: 48, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false,
          rollingGuarantee: 28.82,
          annualBreakdown: [
            { year: 2026, cash: 10 }, { year: 2027, cash: 12 }, { year: 2028, cash: 11.8 },
            { year: 2029, cash: 12.2 }
          ]
        },
        careerStats: [
            { year: 2022, team: 'BUF', gp: 16, gs: 0, ratt: 89, ryds: 507, rtd: 2, rec: 21, recyds: 180, rectd: 1 },
            { year: 2023, team: 'BUF', gp: 17, gs: 13, ratt: 237, ryds: 1122, rtd: 2, rec: 44, recyds: 445, rectd: 4},
            { year: 2024, team: 'BUF', gp: 17, gs: 17, ratt: 242, ryds: 1072, rtd: 10, rec: 52, recyds: 445, rectd: 1 },
            { year: 2025, team: 'BUF', gp: 17, gs: 17, ratt: 251, ryds: 1115, rtd: 8, rec: 49, recyds: 410, rectd: 3 }
        ]
      }, 
      { num: 26, name: "Darius Powell", pos: "RB", ovr: 76, arch: "Power", age: 25, experience_years: 3, inj: 84, sta: 87, clutch_factor: 78, spd: 86, str: 82, tend: ["break_tackles", "pass_block"], contract: { totalValue: 9.0, incentiveCap: 10.5, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 4.5, annualBreakdown: [ { year: 2026, cash: 3.2 }, { year: 2027, cash: 3.0 }, { year: 2028, cash: 2.8 } ] }
      },
      { num: 33,  name: "Jordan Ellis", pos: "RB",  ovr: 74, arch: "Receiving", age: 23, experience_years: 1, inj: 80, sta: 85, spd:80, agi:76, cat:73, rte:70, tend: ["pass_catcher"], contract: { totalValue: 3.1, incentiveCap: 3.4, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 1.2, annualBreakdown: [ { year: 2026, cash: 1.1 }, { year: 2027, cash: 1.0 }, { year: 2028, cash: 1.0 } ] }
      },

      // ==================== WIDE RECEIVERS ====================
      { num: 2, name: 'Devin Moore', pos: 'WR', ovr: 86, arch: 'Possession', age: 27, draftPick:24, draftRound: 1, draftYear: 2018, draftTeam: 'CAR',experience_years: 5, inj: 90, sta: 88, clutch_factor: 85, spd: 90, agi: 91, acc: 92, cat: 90, rte: 84, awr: 85, tend: ["contested_catch", "red_zone_target"],  contract: { totalValue: 110, incentiveCap: 110, yearsRemaining: 4, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 81.53, annualBreakdown: [ { year: 2026, cash: 23.74 }, { year: 2027, cash: 23.49 }, { year: 2028, cash: 23.49 }, { year: 2029, cash: 23.49 } ] },
      },
      // Real Player: Keon Coleman
      { num: 0, name: 'Kyler Coleman', pos: 'WR', ovr: 85, arch: 'Possession', role: 'Starting Boundary Target', age: 23, birthday: '2003-05-17', college: 'Florida State',
        height: 75, // 6'3"
        weight: 213,
        experience_years: 2,
        clutch_factor: 87,
        draftYear: 2024,
        draftTeam: 'BUF',
        draftRound: 2,
        draftPick: 33,
        spd: 88, acc: 91, agi: 86, str: 76, awr: 84, sta: 90, inj: 93,
        cat: 86, rte: 82, catchingTraffic: 90, spectacularCatch: 94, release: 82, jump: 95,
        juke: 75, breakTackle: 82, stiffArm: 74, elusiveness: 72, changeOfDirection: 84, ballCarrying: 80, bsv: 78,
        skinTone: 2, faceIdx: 5, hairIdx: 1, hairColor: 'black',
        tend: ['contested_catch', 'red_zone_target', 'loves_medium_shots'],
        potential: 92,
        contract: {
          totalValue: 10.1, incentiveCap: 10.8, yearsRemaining: 2, expiryYear: 2028,
          noTradeClause: false, rollingGuarantee: 5.4,
          annualBreakdown: [ { year: 2026, cash: 2.2 }, { year: 2027, cash: 2.6 } ]
        },
        awards: [ { icon: "🏆", label: "ALL-ROOKIE HONOR", desc: "Top-Tier First Year Campaign", year: 2024 } ]
      },

      // Real Player: Joshua Palmer
      { num: 15, name: 'Jared Palmer', pos: 'WR', ovr: 81, arch: 'Possession', role: 'Starting Boundary Target', age: 26, birthday: '1999-09-22', college: 'Tennessee', height: 73, weight: 210, experience_years: 5, clutch_factor: 83, draftYear: 2021, draftTeam: 'LAS', draftRound: 3, draftPick: 77, spd: 87, acc: 89, agi: 87, str: 70, awr: 83, sta: 89, inj: 86, cat: 83, rte: 84, catchingTraffic: 82, spectacularCatch: 80, release: 78, jump: 85, juke: 72, breakTackle: 68, elusiveness: 70, changeOfDirection: 84, ballCarrying: 78, bsv: 77, skinTone: 2, faceIdx: 8, hairIdx: 2, hairColor: 'black', tend: ['loves_medium_shots', 'contested_catch'],
        contract: { totalValue: 14.5, incentiveCap: 16.0, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 6.5, annualBreakdown: [ { year: 2026, cash: 7.0 }, { year: 2027, cash: 7.5 } ] }, awards: []
      },

      // Real Player: Mecole Hardman Jr.
      { num: 17, name: 'Malik Hardman', pos: 'WR', ovr: 77, arch: 'Deep Threat', role: 'Speed Specialist / Returner', age: 28, birthday: '1998-03-12', college: 'Georgia', height: 70, weight: 187, experience_years: 7, clutch_factor: 86, draftYear: 2019, draftTeam: 'KC', draftRound: 2, draftPick: 56, spd: 94, acc: 93, agi: 91, str: 55, awr: 80, sta: 86, inj: 82, cat: 78, rte: 76, catchingTraffic: 70, spectacularCatch: 74, release: 78, jump: 83, juke: 88, elusiveness: 90, changeOfDirection: 92, ballCarrying: 74, bsv: 73, skinTone: 2, faceIdx: 11, hairIdx: 4, hairColor: 'black', tend: ['deep_threat', 'yac_threat', 'loves_short_shots'], contract: { totalValue: 3.5, incentiveCap: 4.2, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.0, annualBreakdown: [ { year: 2026, cash: 3.5 } ] }, awards: [ { icon: "🏆", label: "WORLD CHAMPION x3", desc: "Super Bowl Championship Legacy", year: 2025 } ]
      },

      // Real Player: Tyrell Shavers
      { num: 14, name: 'Trevon Shavers', pos: 'WR', ovr: 72, arch: 'Possession', role: 'Rotational Receiver Depth', age: 26, birthday: '1999-08-30', college: 'San Diego State', height: 76, weight: 211, experience_years: 2, clutch_factor: 70, draftYear: 2023, draftTeam: 'BUF', draftRound: 7, draftPick: 258, spd: 88, acc: 89, agi: 84, str: 73, awr: 74, sta: 84, inj: 88, cat: 76, rte: 73, catchingTraffic: 78, spectacularCatch: 75, release: 72, jump: 87, skinTone: 2, faceIdx: 14, hairIdx: 1, hairColor: 'black', tend: ['loves_medium_shots', 'red_zone_target'], potential: 76, contract: { totalValue: 1.8, incentiveCap: 2.1, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.1, annualBreakdown: [ { year: 2026, cash: 1.1 } ] }, awards: []
      },

      // Real Player: Skyler Bell (Rookie Draft Choice Out of UConn)
      { num: 81, name: 'Shane Bell', pos: 'WR', ovr: 71, arch: 'Slot', role: 'Rookie Receiver Prospect', age: 22, birthday: '2003-12-14', college: 'UConn', height: 72, weight: 190, experience_years: 0, clutch_factor: 72, draftYear: 2026, draftTeam: 'BUF', draftRound: 6, draftPick: 198, spd: 90, acc: 91, agi: 89, str: 58, awr: 68, sta: 85, inj: 91, cat: 75, rte: 74, catchingTraffic: 68, spectacularCatch: 72, release: 70, jump: 82, skinTone: 2, faceIdx: 16, hairIdx: 2, hairColor: 'black', tend: ['loves_short_shots', 'yac_threat'], potential: 83, contract: { totalValue: 4.2, incentiveCap: 4.4, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.15, annualBreakdown: [ { year: 2026, cash: 1.02 }, { year: 2027, cash: 1.04 }, { year: 2028, cash: 1.06 }, { year: 2029, cash: 1.08 } ] }, awards: []
      },

      // ==========================================
      // 🛡️ TIGHT ENDS (TE)
      // ==========================================

      // Real Player: Dalton Kincaid
      { num: 86, name: 'Devon Kincaid', pos: 'TE', ovr: 89, arch: 'Receiving', role: 'Franchise Elite Tight End', age: 26, birthday: '1999-10-18', college: 'Utah', height: 76, weight: 240, experience_years: 3, clutch_factor: 92, draftYear: 2023, draftTeam: 'BUF', draftRound: 1, draftPick: 25, spd: 85, acc: 88, agi: 87, str: 78, awr: 88, sta: 92, inj: 90, cat: 90, rte: 88, catchingTraffic: 88, spectacularCatch: 86, release: 75, jump: 89, juke: 76, breakTackle: 68, elusiveness: 74, changeOfDirection: 86, ballCarrying: 80, bsv: 81, blk: 72, leadBlocking: 65, impactBlocking: 72, pbp: 64, rbp: 70, skinTone: 0, faceIdx: 1, hairIdx: 2, hairColor: 'brown', tend: ['Vertical_Threat', 'yac_threat', 'loves_medium_shots'], potential: 94, contract: { totalValue: 13.4, incentiveCap: 13.4, yearsRemaining: 1, expiryYear: 2027, noTradeClause: true, rollingGuarantee: 13.4, annualBreakdown: [ { year: 2026, cash: 3.4 } ] }, awards: []
      },

      // Real Player: Dawson Knox
      { num: 88, name: 'Drake Knox', pos: 'TE', ovr: 82, arch: 'Vertical', role: 'Elite Secondary Tight End', age: 29, birthday: '1996-11-14', college: 'Ole Miss', height: 76, weight: 254, experience_years: 7, clutch_factor: 85, draftYear: 2019, draftTeam: 'BUF', draftRound: 3, draftPick: 96, spd: 82, acc: 85, agi: 80, str: 84, awr: 85, sta: 89, inj: 86, cat: 80, rte: 76, catchingTraffic: 82, spectacularCatch: 78, release: 72, jump: 86, juke: 62, breakTackle: 76, elusiveness: 65, changeOfDirection: 78, ballCarrying: 82, bsv: 80, blk: 80, leadBlocking: 76, impactBlocking: 82, pbp: 74, rbp: 80, skinTone: 0, faceIdx: 6, hairIdx: 1, hairColor: 'brown', tend: ['Vertical_Threat', 'Blocking', 'red_zone_target'], potential: 82, contract: { totalValue: 52.0, incentiveCap: 56.0, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 32.0, annualBreakdown: [ { year: 2026, cash: 13.0 }, { year: 2027, cash: 14.3 } ] }, awards: [ { icon: "🏟️", label: "PRO BOWL SELECTION", desc: "Elite Red-Zone Presence", year: 2022 } ]
      },

// ============================================================================
// 🧱 BUFFALO GUARDIANS OFFENSIVE LINE DATABASE (COMPACT INLINE REFACTOR - NO VANCE)
// ============================================================================

// Real Player: Dion Dawkins
{ num: 73, name: 'Marcus Sterling', pos: 'LT', ovr: 90, arch: 'Pass Protector', role: 'Franchise Left Tackle', age: 32, birthday: '1994-04-26', college: 'Temple', height: 77, weight: 320, experience_years: 9, clutch_factor: 92, draftYear: 2017, draftTeam: 'BUF', draftRound: 2, draftPick: 63, spd: 65, acc: 72, agi: 70, str: 92, awr: 93, sta: 94, inj: 95, blk: 91, leadBlocking: 84, impactBlocking: 89, pbp: 93, rbp: 88, pbf: 92, rbf: 86, potential: 90, contract: { totalValue: 60.5, incentiveCap: 64.0, yearsRemaining: 2, expiryYear: 2028, noTradeClause: true, rollingGuarantee: 28.3, annualBreakdown: [ { year: 2026, cash: 16.5 }, { year: 2027, cash: 18.2 } ] }, awards: [ { icon: "🏆", label: "ALL-IRON SELECTION", desc: "Multi-Year Pro Bowl Anchor", year: 2024 } ] },

// Real Player: David Edwards
{ num: 76, name: 'Gavin Rutherford', pos: 'LG', ovr: 80, arch: 'Run Blocker', role: 'Starting Left Guard', age: 28, birthday: '1997-03-20', college: 'Wisconsin', height: 78, weight: 308, experience_years: 7, clutch_factor: 80, draftYear: 2019, draftTeam: 'LAR', draftRound: 5, draftPick: 169, spd: 62, acc: 68, agi: 65, str: 89, awr: 85, sta: 90, inj: 88, blk: 81, leadBlocking: 83, impactBlocking: 80, pbp: 78, rbp: 84, pbf: 76, rbf: 82, potential: 80, contract: { totalValue: 6.0, incentiveCap: 6.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 2.5, annualBreakdown: [ { year: 2026, cash: 3.1 } ] }, awards: [ { icon: "🏆", label: "PIXEL BOWL CHAMPION x1", desc: "Pixel Bowl Titlist", year: 2021 } ] },

// Real Player: Connor McGovern
{ num: 66, name: 'Garrett Montgomery', pos: 'C', ovr: 82, arch: 'Pass Protector', role: 'Starting Center', age: 28, birthday: '1997-11-03', college: 'Penn State', height: 77, weight: 306, experience_years: 7, clutch_factor: 83, draftYear: 2019, draftTeam: 'DAL', draftRound: 3, draftPick: 90, spd: 64, acc: 70, agi: 69, str: 88, awr: 86, sta: 91, inj: 92, blk: 82, leadBlocking: 76, impactBlocking: 79, pbp: 85, rbp: 78, pbf: 84, rbf: 76, potential: 82, contract: { totalValue: 22.35, incentiveCap: 24.0, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 11.0, annualBreakdown: [ { year: 2026, cash: 7.45 } ] }, awards: [] },

// Real Player: O'Cyrus Torrence
{ num: 64, name: 'Preston Gentry', pos: 'RG', ovr: 84, arch: 'Run Blocker', role: 'Starting Right Guard', age: 26, birthday: '2000-01-20', college: 'Florida', height: 77, weight: 330, experience_years: 3, clutch_factor: 84, draftYear: 2023, draftTeam: 'BUF', draftRound: 2, draftPick: 59, spd: 60, acc: 71, agi: 66, str: 94, awr: 86, sta: 91, inj: 93, blk: 85, leadBlocking: 88, impactBlocking: 90, pbp: 80, rbp: 88, pbf: 78, rbf: 85, potential: 91, contract: { totalValue: 6.2, incentiveCap: 6.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 2.1, annualBreakdown: [ { year: 2026, cash: 1.55 } ] }, awards: [] },

// Real Player: Spencer Brown
{ num: 79, name: 'Wesley Fletcher', pos: 'RT', ovr: 85, arch: 'Athletic', role: 'Starting Right Tackle', age: 28, birthday: '1998-02-28', college: 'Northern Iowa', height: 80, weight: 311, experience_years: 5, clutch_factor: 85, draftYear: 2021, draftTeam: 'BUF', draftRound: 3, draftPick: 93, spd: 73, acc: 80, agi: 76, str: 91, awr: 87, sta: 92, inj: 89, blk: 86, leadBlocking: 85, impactBlocking: 88, pbp: 84, rbp: 86, pbf: 82, rbf: 84, potential: 88, contract: { totalValue: 72.0, incentiveCap: 76.0, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 45.0, annualBreakdown: [ { year: 2026, cash: 17.5 }, { year: 2027, cash: 18.0 }, { year: 2028, cash: 18.5 } ] }, awards: [] },

// Real Player: Alec Anderson
{ num: 70, name: 'Julian Cross', pos: 'RT', ovr: 74, arch: 'Athletic', role: 'Primary Swing Tackle', age: 26, birthday: '1999-10-15', college: 'UCLA', height: 77, weight: 305, experience_years: 4, clutch_factor: 73, draftYear: 2022, draftTeam: 'BUF', draftRound: 7, draftPick: 255, spd: 66, acc: 72, agi: 71, str: 86, awr: 78, sta: 85, inj: 88, blk: 75, leadBlocking: 74, impactBlocking: 76, pbp: 74, rbp: 75, pbf: 72, rbf: 73, potential: 77, contract: { totalValue: 2.4, incentiveCap: 2.6, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.2, annualBreakdown: [ { year: 2026, cash: 1.2 } ] }, awards: [] },

// Real Player: Sedrick Van Pran-Granger
{ num: 60, name: 'Lucas Harrison', pos: 'C', ovr: 75, arch: 'Run Blocker', role: 'Backup Interior Lineman', age: 24, birthday: '2001-10-22', college: 'Georgia', height: 76, weight: 298, experience_years: 2, clutch_factor: 76, draftYear: 2024, draftTeam: 'BUF', draftRound: 5, draftPick: 141, spd: 65, acc: 71, agi: 68, str: 89, awr: 75, sta: 86, inj: 90, blk: 76, leadBlocking: 80, impactBlocking: 78, pbp: 71, rbp: 78, pbf: 70, rbf: 76, potential: 84, contract: { totalValue: 4.2, incentiveCap: 4.4, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.38, annualBreakdown: [ { year: 2026, cash: 1.01 }, { year: 2027, cash: 1.05 } ] }, awards: [] },

// Real Player: Tylan Grable
{ num: 72, name: 'Logan Blackwood', pos: 'LT', ovr: 70, arch: 'Pass Protector', role: 'Offensive Line Prospect', age: 26, birthday: '2000-03-04', college: 'UCF', height: 77, weight: 306, experience_years: 2, clutch_factor: 70, draftYear: 2024, draftTeam: 'BUF', draftRound: 6, draftPick: 204, spd: 68, acc: 74, agi: 72, str: 85, awr: 70, sta: 84, inj: 87, blk: 71, leadBlocking: 66, impactBlocking: 72, pbp: 73, rbp: 68, pbf: 72, rbf: 66, potential: 79, contract: { totalValue: 4.1, incentiveCap: 4.3, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.15, annualBreakdown: [ { year: 2026, cash: 0.98 }, { year: 2027, cash: 1.02 } ] }, awards: [] },

// Real Player: Travis Glover
{ num: 75, name: 'Nolan Hendricks', pos: 'LG', ovr: 71, arch: 'Run Blocker', role: 'Interior Line Reserve', age: 25, birthday: '2000-08-14', college: 'Georgia State', height: 78, weight: 323, experience_years: 2, clutch_factor: 71, draftYear: 2024, draftTeam: 'GB', draftRound: 5, draftPick: 202, spd: 60, acc: 66, agi: 64, str: 88, awr: 72, sta: 84, inj: 89, blk: 72, leadBlocking: 75, impactBlocking: 74, pbp: 68, rbp: 75, pbf: 66, rbf: 73, potential: 80, contract: { totalValue: 4.15, incentiveCap: 4.3, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.16, annualBreakdown: [ { year: 2026, cash: 1.0 } ] }, awards: [] },

// ============================================================================
// 🧱 BUFFALO GUARDIANS DEFENSIVE LINE DATABASE (COMPACT INLINE REFACTOR - NO VANCE)
// ============================================================================

// ── EDGE RUSHERS / DEFENSIVE ENDS (LE/RE) ───────────────────────────────────

// Real Player: Gregory Rousseau
{ num: 50, name: 'Garrett Rossmore', pos: 'RE', ovr: 88, arch: 'Pass Rusher', role: 'Franchise Elite Edge', age: 26, birthday: '2000-04-05', college: 'Miami', height: 78, weight: 266, experience_years: 5, clutch_factor: 88, draftYear: 2021, draftTeam: 'BUF', draftRound: 1, draftPick: 30, spd: 84, acc: 89, agi: 85, str: 86, awr: 88, sta: 91, inj: 92, pbp: 55, rbp: 75, powerMoves: 88, finesseMoves: 82, playRecognition: 89, tak: 83, psr: 87, cov: 35, hitPower: 82, zoneCoverage: 25, manCoverage: 18, press: 10, potential: 91, contract: { totalValue: 14.58, incentiveCap: 14.58, yearsRemaining: 1, expiryYear: 2027, noTradeClause: true, rollingGuarantee: 14.58, annualBreakdown: [ { year: 2026, cash: 14.58 } ] }, awards: [] },

// Real Player: A.J. Epenesa
{ num: 57, name: 'Arthur Edwards', pos: 'LE', ovr: 82, arch: 'Pass Rusher', role: 'Starting Edge Defender', age: 27, birthday: '1998-09-15', college: 'Iowa', height: 77, weight: 260, experience_years: 6, clutch_factor: 82, draftYear: 2020, draftTeam: 'BUF', draftRound: 2, draftPick: 54, spd: 81, acc: 85, agi: 80, str: 84, awr: 83, sta: 87, inj: 89, pbp: 52, rbp: 68, powerMoves: 85, finesseMoves: 74, playRecognition: 82, tak: 77, psr: 81, cov: 30, hitPower: 79, zoneCoverage: 22, manCoverage: 15, press: 5, potential: 83, contract: { totalValue: 28.0, incentiveCap: 30.0, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 16.5, annualBreakdown: [ { year: 2026, cash: 9.35 } ] }, awards: [] },

// Real Player: TJ Sanders (2025 Draft Selection Out of South Carolina)
{ num: 90, name: 'Thomas Sanderson', pos: 'RE', ovr: 77, arch: 'Interior Penetrator', role: 'Defensive Line Rotation', age: 22, birthday: '2004-01-28', college: 'South Carolina', height: 77, weight: 290, experience_years: 1, clutch_factor: 76, draftYear: 2025, draftTeam: 'BUF', draftRound: 3, draftPick: 81, spd: 74, acc: 82, agi: 76, str: 88, awr: 74, sta: 86, inj: 89, pbp: 60, rbp: 72, powerMoves: 78, finesseMoves: 74, playRecognition: 75, tak: 76, psr: 76, cov: 28, hitPower: 79, zoneCoverage: 20, manCoverage: 12, press: 5, potential: 86, contract: { totalValue: 5.2, incentiveCap: 5.5, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 1.25, annualBreakdown: [ { year: 2026, cash: 1.15 } ] }, awards: [] },

// Real Player: Javon Solomon
{ num: 56, name: 'Julian Sterling', pos: 'LE', ovr: 76, arch: 'Speed Rusher', role: 'Pass Rush Depth', age: 23, birthday: '2001-01-20', college: 'Troy', height: 73, weight: 246, experience_years: 2, clutch_factor: 74, draftYear: 2024, draftTeam: 'BUF', draftRound: 5, draftPick: 168, spd: 86, acc: 90, agi: 85, str: 75, awr: 73, sta: 85, inj: 88, pbp: 42, rbp: 55, powerMoves: 72, finesseMoves: 81, playRecognition: 74, tak: 71, psr: 77, cov: 32, hitPower: 76, potential: 86, contract: { totalValue: 4.2, incentiveCap: 4.4, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.22, annualBreakdown: [ { year: 2026, cash: 1.03 } ] }, awards: [] },

// ── DEFENSIVE TACKLES / INTERIOR LINEMEN (DT) ───────────────────────────────

// Real Player: Ed Oliver
{ num: 91, name: 'Ethan Rutherford', pos: 'DT', ovr: 89, arch: 'Interior Penetrator', role: 'Franchise Interior Anchor', age: 29, birthday: '1997-12-16', college: 'Houston', height: 73, weight: 287, experience_years: 7, clutch_factor: 89, draftYear: 2019, draftTeam: 'BUF', draftRound: 1, draftPick: 9, spd: 78, acc: 86, agi: 80, str: 91, awr: 90, sta: 88, inj: 89, playRecognition: 91, tak: 86, psr: 88, cov: 32, hitPower: 84, zoneCoverage: 22, manCoverage: 15, press: 5, pbp: 82, rbp: 88, powerMoves: 80, finesseMoves: 89, potential: 90, contract: { totalValue: 68.0, incentiveCap: 71.0, yearsRemaining: 2, expiryYear: 2028, noTradeClause: true, rollingGuarantee: 45.0, annualBreakdown: [ { year: 2026, cash: 16.25 }, { year: 2027, cash: 17.0 } ] }, awards: [] },

// Real Player: DaQuan Jones
{ num: 92, name: 'Dorian Jenkins', pos: 'DT', ovr: 83, arch: 'Nose Tackle', role: 'Interior Run Anchor', age: 34, birthday: '1991-12-27', college: 'Penn State', height: 76, weight: 320, experience_years: 12, clutch_factor: 81, draftYear: 2014, draftTeam: 'TEN', draftRound: 4, draftPick: 112, spd: 58, acc: 68, agi: 60, str: 94, awr: 88, sta: 84, inj: 82, playRecognition: 92, tak: 88, psr: 74, cov: 20, hitPower: 85, zoneCoverage: 15, manCoverage: 10, press: 5, pbp: 80, rbp: 91, powerMoves: 81, finesseMoves: 55, potential: 83, contract: { totalValue: 16.0, incentiveCap: 17.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 10.5, annualBreakdown: [ { year: 2026, cash: 8.0 } ] }, awards: [] },

// Real Player: DeWayne Carter
{ num: 98, name: 'Demetrius Blackwood', pos: 'DT', ovr: 76, arch: 'Run Wall', role: 'Interior Line Rotation', age: 24, birthday: '2000-12-10', college: 'Duke', height: 74, weight: 302, experience_years: 2, clutch_factor: 75, draftYear: 2024, draftTeam: 'BUF', draftRound: 3, draftPick: 95, spd: 68, acc: 76, agi: 70, str: 88, awr: 76, sta: 84, inj: 90, pbp: 71, rbp: 80, powerMoves: 78, finesseMoves: 66, playRecognition: 77, tak: 76, psr: 73, hitPower: 79, potential: 85, contract: { totalValue: 5.4, incentiveCap: 5.7, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 1.35, annualBreakdown: [ { year: 2026, cash: 1.25 } ] }, awards: [] },

// Real Player: Matt Milano
{ num: 58, name: 'Mason Miller', pos: 'LB', ovr: 89, arch: 'Versatile Coverage LB', role: 'Defensive Captain / Playmaker', age: 31, birthday: '1994-07-28', college: 'Boston College', height: 72, weight: 223, experience_years: 9, clutch_factor: 91, draftYear: 2017, draftTeam: 'BUF', draftRound: 5, draftPick: 163, spd: 86, acc: 89, agi: 88, str: 76, awr: 92, sta: 91, inj: 80, playRecognition: 94, tak: 88, psr: 66, cov: 89, hitPower: 82, zoneCoverage: 90, manCoverage: 81, press: 50, potential: 89, contract: { totalValue: 44.0, incentiveCap: 46.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: true, rollingGuarantee: 27.5, annualBreakdown: [ { year: 2026, cash: 12.8 } ] }, awards: [ { icon: "🏆", label: "ALL-PRO LINEBACKER", desc: "First-Team Selection Elite Honors", year: 2022 } ] },

// Real Player: Bradley Chubb (Newly Acquired Edge Linebacker Asset)
{ num: 55, name: 'Brandon Chambers', pos: 'LB', ovr: 86, arch: 'Pass-Rushing LB', role: 'Elite Edge Disruptor', age: 30, birthday: '1996-06-24', college: 'NC State', height: 76, weight: 268, experience_years: 8, clutch_factor: 86, draftYear: 2018, draftTeam: 'DEN', draftRound: 1, draftPick: 5, spd: 83, acc: 88, agi: 82, str: 86, awr: 88, sta: 89, inj: 82, playRecognition: 88, tak: 82, psr: 88, cov: 40, hitPower: 84, zoneCoverage: 35, manCoverage: 28, press: 15, potential: 86, contract: { totalValue: 110.0, incentiveCap: 115.0, yearsRemaining: 3, expiryYear: 2029, noTradeClause: true, rollingGuarantee: 53.2, annualBreakdown: [ { year: 2026, cash: 19.4 }, { year: 2027, cash: 20.1 }, { year: 2028, cash: 22.5 } ] }, awards: [ { icon: "🏟️", label: "ALL-CONFERENCE SELECTION", desc: "Multi-Year Pro Bowl Honors", year: 2024 } ] },

// Real Player: Terrel Bernard
{ num: 43, name: 'Tristan Bennett', pos: 'LB', ovr: 85, arch: 'Field General', role: 'Starting Middle Linebacker', age: 26, birthday: '1999-05-07', college: 'Baylor', height: 73, weight: 224, experience_years: 4, clutch_factor: 87, draftYear: 2022, draftTeam: 'BUF', draftRound: 3, draftPick: 89, spd: 85, acc: 88, agi: 86, str: 78, awr: 87, sta: 92, inj: 89, playRecognition: 88, tak: 86, psr: 72, cov: 81, hitPower: 80, zoneCoverage: 83, manCoverage: 72, press: 40, potential: 89, contract: { totalValue: 5.3, incentiveCap: 5.7, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.2, annualBreakdown: [ { year: 2026, cash: 1.45 } ] }, awards: [] },

// Real Player: Dorian Williams
{ num: 42, name: 'Derek Watson', pos: 'LB', ovr: 78, arch: 'Run Stuffer', role: 'Linebacker Depth Rotation', age: 25, birthday: '2001-06-28', college: 'Tulane', height: 73, weight: 228, experience_years: 3, clutch_factor: 78, draftYear: 2023, draftTeam: 'BUF', draftRound: 3, draftPick: 91, spd: 84, acc: 86, agi: 83, str: 80, awr: 78, sta: 87, inj: 90, playRecognition: 79, tak: 81, psr: 70, cov: 72, hitPower: 83, zoneCoverage: 74, manCoverage: 62, press: 35, potential: 84, contract: { totalValue: 5.4, incentiveCap: 5.8, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.35, annualBreakdown: [ { year: 2026, cash: 1.35 } ] }, awards: [] },

// ── CORNERBACKS: LCB / RCB ──────────────────────────────────────────────────
{ num: 21, name: 'Marcus Hairston', pos: 'CB', ovr: 79, arch: 'Man Coverage Corner', role: 'Starting Cornerback', age: 22, birthday: '2003-12-14', college: 'Kentucky', height: 73, weight: 181, experience_years: 0, clutch_factor: 78, draftYear: 2026, draftTeam: 'BUF', draftRound: 2, draftPick: 54, spd: 92, acc: 93, agi: 91, str: 64, awr: 72, sta: 89, inj: 91, cat: 76, rte: 32, spectacularCatch: 72, jump: 88, changeOfDirection: 91, playRecognition: 74, bsv: 68, tak: 66, psr: 10, cov: 78, hitPower: 60, zoneCoverage: 74, manCoverage: 80, press: 77, potential: 89, contract: { totalValue: 6.2, incentiveCap: 6.6, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 2.4, annualBreakdown: [ { year: 2026, cash: 1.25 }, { year: 2027, cash: 1.45 }, { year: 2028, cash: 1.65 }, { year: 2029, cash: 1.85 } ] }, awards: [] },
{ num: 25, name: 'David Igbinosun', pos: 'CB', ovr: 78, arch: 'Physical Boundary Back', role: 'Starting Boundary CB', age: 22, birthday: '2004-04-10', college: 'Ohio State', height: 74, weight: 193, experience_years: 0, clutch_factor: 75, draftYear: 2026, draftTeam: 'BUF', draftRound: 3, draftPick: 86, spd: 91, acc: 91, agi: 89, str: 70, awr: 71, sta: 88, inj: 92, cat: 70, rte: 28, changeOfDirection: 88, playRecognition: 72, bsv: 66, tak: 70, psr: 10, cov: 77, hitPower: 65, zoneCoverage: 73, manCoverage: 78, press: 81, potential: 88, contract: { totalValue: 5.1, incentiveCap: 5.4, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 1.15, annualBreakdown: [ { year: 2026, cash: 1.1 }, { year: 2027, cash: 1.2 }, { year: 2028, cash: 1.3 }, { year: 2029, cash: 1.5 } ] }, awards: [] },
// ── SAFETIES: SS / FS ────────────────────────────────────────────────────────

{ num: 24, name: 'Carter Bishop', pos: 'SS', ovr: 81, arch: 'Run-Stuffing Safety', role: 'Starting Strong Safety', age: 23, birthday: '2002-08-07', college: 'Utah', height: 74, weight: 206, experience_years: 2, clutch_factor: 78, draftYear: 2024, draftTeam: 'BUF', draftRound: 2, draftPick: 60, spd: 89, acc: 91, agi: 88, str: 75, awr: 80, sta: 91, inj: 90, cat: 73, spectacularCatch: 65, jump: 86, playRecognition: 81, tak: 80, psr: 15, cov: 80, hitPower: 82, zoneCoverage: 79, manCoverage: 75, press: 66, potential: 89, contract: { totalValue: 5.8, incentiveCap: 6.2, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 1.45, annualBreakdown: [ { year: 2026, cash: 1.35 } ] }, awards: [] },
{ num: 33, name: 'Jordan Kilgore', pos: 'SS', ovr: 76, arch: 'Hybrid Safety', role: 'Strong Safety Depth', age: 21, birthday: '2004-10-12', college: 'South Carolina', height: 73, weight: 204, experience_years: 0, clutch_factor: 74, draftYear: 2026, draftTeam: 'BUF', draftRound: 4, draftPick: 118, spd: 88, acc: 89, agi: 86, str: 72, awr: 72, sta: 87, inj: 90, cat: 68, playRecognition: 74, tak: 75, psr: 12, cov: 75, hitPower: 76, zoneCoverage: 74, manCoverage: 71, press: 62, potential: 87, contract: { totalValue: 4.4, incentiveCap: 4.7, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.5, annualBreakdown: [ { year: 2026, cash: 0.95 }, { year: 2027, cash: 1.05 }, { year: 2028, cash: 1.15 }, { year: 2029, cash: 1.25 } ] }, awards: [] },
{ num: 8, name: 'Corey Gardner', pos: 'SS', ovr: 82, arch: 'Hybrid Safety', role: 'Sub-Package DB Anchor', age: 28, birthday: '1997-12-20', college: 'Florida', height: 71, weight: 210, experience_years: 7, clutch_factor: 87, draftYear: 2019, draftTeam: 'NO', draftRound: 4, draftPick: 105, spd: 89, acc: 91, agi: 90, str: 72, awr: 84, sta: 90, inj: 84, cat: 78, spectacularCatch: 72, jump: 85, playRecognition: 85, tak: 74, psr: 14, cov: 81, hitPower: 74, zoneCoverage: 82, manCoverage: 78, press: 75, potential: 82, contract: { totalValue: 20.0, incentiveCap: 22.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 10.0, annualBreakdown: [ { year: 2026, cash: 6.5 } ] }, awards: [ { icon: "🏆", label: "INTERCEPTION CO-LEADER", desc: "Elite Turnover Tracker", year: 2022 } ] },
{ num: 22, name: 'Gavin Stone', pos: 'FS', ovr: 83, arch: 'Coverage Safety', role: 'Starting Free Safety', age: 27, birthday: '1999-04-19', college: 'Iowa', height: 71, weight: 210, experience_years: 6, clutch_factor: 83, draftYear: 2020, draftTeam: 'BAL', draftRound: 7, draftPick: 219, spd: 87, acc: 88, agi: 86, str: 68, awr: 86, sta: 90, inj: 88, cat: 80, spectacularCatch: 75, jump: 84, playRecognition: 88, tak: 72, psr: 10, cov: 84, hitPower: 65, zoneCoverage: 87, manCoverage: 72, press: 55, potential: 84, contract: { totalValue: 14.0, incentiveCap: 15.0, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 6.0, annualBreakdown: [ { year: 2026, cash: 7.0 } ] }, awards: [ { icon: "🏆", label: "CONFERENCE INT LEADER", desc: "7 Interception Campaign", year: 2023 } ] },
{ num: 3, name: 'Derek Hamlin', pos: 'FS', ovr: 76, arch: 'Coverage Safety', role: 'Backup Free Safety', age: 28, birthday: '1998-03-24', college: 'Pittsburgh', height: 72, weight: 200, experience_years: 5, clutch_factor: 85, draftYear: 2021, draftTeam: 'BUF', draftRound: 6, draftPick: 212, spd: 86, acc: 88, agi: 85, str: 66, awr: 80, sta: 86, inj: 90, cat: 72, playRecognition: 81, tak: 74, psr: 10, cov: 75, hitPower: 68, zoneCoverage: 77, manCoverage: 68, press: 50, potential: 77, contract: { totalValue: 1.2, incentiveCap: 1.4, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.3, annualBreakdown: [ { year: 2026, cash: 1.2 } ] }, awards: [ { icon: "🏆", label: "COMEBACK PLAYER OF THE YEAR", desc: "Inspirational Journey Award", year: 2023 } ] },

// ── SPECIAL TEAMS (ST) ──────────────────────────────────────────────────────

{ num: 2, name: 'Tate Bass', pos: 'K', ovr: 81, arch: 'Accuracy', role: 'Starting Placekicker', age: 29, birthday: '1997-02-14', college: 'Georgia Southern', height: 68, weight: 185, experience_years: 6, clutch_factor: 88, draftYear: 2020, draftTeam: 'BUF', draftRound: 6, draftPick: 188, spd: 70, acc: 72, agi: 65, str: 62, awr: 84, sta: 94, inj: 96, thp: 40, tha: 35, powerMoves: 85, finesseMoves: 88, potential: 82, contract: { totalValue: 20.4, incentiveCap: 21.5, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 12.3, annualBreakdown: [ { year: 2026, cash: 4.4 } ] }, awards: [] },
{ num: 8, name: 'Sterling Martin', pos: 'P', ovr: 78, arch: 'Directional', role: 'Starting Punter', age: 36, birthday: '1990-02-27', college: 'Appalachian State', height: 73, weight: 210, experience_years: 13, clutch_factor: 80, draftYear: 2013, draftTeam: 'DET', draftRound: 5, draftPick: 165, spd: 62, acc: 65, agi: 60, str: 64, awr: 88, sta: 92, inj: 90, thp: 55, tha: 45, powerMoves: 83, finesseMoves: 84, potential: 78, contract: { totalValue: 4.1, incentiveCap: 4.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.1, annualBreakdown: [ { year: 2026, cash: 2.1 } ] }, awards: [] }
    ],
  },
  MIA: {
    abbr: 'MIA', team: 'Miami Wave',
    coaching: { hc: 'Mike McDaniel', off: 'West Coast', def: 'Zone Coverage', fourthDownAggression: 70, tempo: 'Fast', notes: 'Pre-snap motion + outside-zone identity, leans on speed' },
    players: [
      // ==================== QUARTERBACKS ====================
// Real Player: Malik Willis 
      { num: 7, name: "Malik Donovan", pos: 'QB', ovr: 82, arch: "Mobile Passer", role: "Starting QB", age: 27, birthday: '1999-05-25', college: 'Liberty', height: 73, weight: 225, experience_years: 5, clutch_factor: 83, draftYear: 2022, draftTeam: 'TEN', draftRound: 3, draftPick: 86, spd: 88, acc: 91, agi: 86, str: 82, awr: 80, sta: 88, inj: 84, thp: 92, tha: 82, throwOnRun: 85, throwUnderPressure: 78, breakSack: 84, playAction: 80, juke: 82, breakTackle: 74, stiffArm: 68, elusiveness: 80, changeOfDirection: 85, ballCarrying: 75, playRecognition: 15, bsv: 72, skinTone: 2, faceIdx: 3, hairIdx: 4, hairColor: 'black', tend: ["scramble_often", "rpo_run", "escape_pressure", "off_platform"], potential: 88, contract: { totalValue: 67.5, incentiveCap: 71.5, yearsRemaining: 3, expiryYear: 2029, noTradeClause: true, rollingGuarantee: 45.0, annualBreakdown: [ { year: 2026, cash: 23.75 }, { year: 2027, cash: 21.5 }, { year: 2028, cash: 22.5 } ]
  },
  awards: []
},

   { num: 14, name: 'Quinn Ellis', pos: 'QB', ovr: 74, arch: "Mobile Passer", role: "Developmental Passer", age: 25, birthday: '2001-03-15', college: 'Texas', height: 74, weight: 210, experience_years: 2, clutch_factor: 72, draftYear: 2024, draftTeam: 'DAL', draftRound: 4, draftPick: 120, spd: 86, acc: 88, agi: 84, str: 70, awr: 75, sta: 85, inj: 82, thp: 88, tha: 78, throwOnRun: 82, throwUnderPressure: 74, breakSack: 76, playAction: 81, juke: 75, breakTackle: 60, stiffArm: 45, elusiveness: 74, changeOfDirection: 82, ballCarrying: 72, playRecognition: 15, bsv: 70, skinTone: 0, faceIdx: 2, hairIdx: 1, hairColor: 'blonde', tend: ["scramble_often", "escape_pressure", "play_action"], potential: 82, contract: { totalValue: 4.8, incentiveCap: 5.2, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 1.2, annualBreakdown: [  { year: 2026, cash: 1.1 }, { year: 2027, cash: 1.3 } ] },
  awards: []
},
      // ==================== RUNNING BACKS ====================
      // Real Player: De'Von Achane (Miami Dolphins Marquee Contract Extension Realignment)
      { num: 31, name: "Devon Archer", pos: 'RB', ovr: 89, arch: "Elusive Speedster", role: "Franchise Dynamic Back", age: 24, birthday: '2001-10-13', college: 'Texas A&M', height: 69,  weight: 188, experience_years: 3,  clutch_factor: 87,  draftYear: 2023, draftTeam: 'MIA', draftRound: 3, draftPick: 84, spd: 96, acc: 94, agi: 93, str: 74, awr: 82, sta: 92, inj: 85, cat: 82, rte: 78, catchingTraffic: 72, spectacularCatch: 68, release: 65, jump: 80, juke: 92, breakTackle: 68, stiffArm: 55, elusiveness: 94, changeOfDirection: 93, ballCarrying: 78, playRecognition: 20, bsv: 76, skinTone: 2, faceIdx: 2, hairIdx: 3, hairColor: 'black', tend: ["home_run_hitter", "cutback", "pass_catcher"], potential: 91, contract: { totalValue: 64.0, incentiveCap: 68.0, yearsRemaining: 4, expiryYear: 2030, noTradeClause: true, rollingGuarantee: 32.0, annualBreakdown: [ { year: 2026, cash: 16.0 }, { year: 2027, cash: 16.0 }, { year: 2028, cash: 16.0 }, { year: 2029, cash: 16.0 } ] }, awards: [ { icon: "🏆", label: "SPEED DEMON AWARD", desc: "Highest Yards Per Carry Average", year: 2023 } ]
      },
      // Real Player: Jaylen Wright
      { num: 21, name: "Jaylen Rhodes", pos: 'RB', ovr: 76, arch: "Power", role: "Change of Pace Back", age: 23, birthday: '2003-04-01', college: 'Tennessee', height: 71, weight: 210, experience_years: 2, clutch_factor: 74, draftYear: 2024, draftTeam: 'MIA', draftRound: 4, draftPick: 120, spd: 87, acc: 91, agi: 86, str: 84, awr: 75, sta: 86, inj: 82,  cat: 68,  rte: 62, catchingTraffic: 65, spectacularCatch: 58, release: 50, jump: 82, juke: 74, breakTackle: 85, stiffArm: 80, elusiveness: 72, changeOfDirection: 84, ballCarrying: 76, playRecognition: 15, bsv: 74, skinTone: 2, faceIdx: 4, hairIdx: 2, hairColor: 'black', tend: ["break_tackles", "patient_runner"], potential: 84, contract: { totalValue: 4.6, incentiveCap: 4.9, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.8, annualBreakdown: [ { year: 2026, cash: 1.1 }, { year: 2027, cash: 1.2 } ] }, awards: []
      },

      { num: 35, name: "Ollie Grant", pos: "RB", ovr: 74, arch: "Receiving", age: 24, experience_years: 1, inj: 80, sta: 84, clutch_factor: 70, spd: 88, cat: 80
      },

      { num: 14, name: 'Marcus Washington', pos: 'WR', ovr: 78, arch: 'Slot Specialist', role: 'Starting Inside Target', age: 24, birthday: '2001-02-09', college: 'Virginia', height: 69, weight: 194, experience_years: 2, clutch_factor: 78, draftYear: 2024, draftTeam: 'MIA', draftRound: 6, draftPick: 184, spd: 90, acc: 92, agi: 93, str: 56, awr: 79, sta: 88, inj: 90, cat: 82, rte: 83, catchingTraffic: 76, spectacularCatch: 74, release: 75, jump: 82, juke: 88, elusiveness: 86, changeOfDirection: 92, ballCarrying: 78, bsv: 76, skinTone: 2, faceIdx: 4, hairIdx: 2, hairColor: 'black', tend: ['loves_short_shots', 'yac_threat', 'crisp_routes'], potential: 84, contract: { totalValue: 4.2, incentiveCap: 4.5, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.22, annualBreakdown: [ { year: 2026, cash: 1.01 }, { year: 2027, cash: 1.05 } ] }, awards: [] },
      { num: 80, name: 'Christopher Bellamy', pos: 'WR', ovr: 74, arch: 'Possession', role: 'Rookie WR Target', age: 22, birthday: '2004-01-14', college: 'Louisville', height: 74, weight: 225, experience_years: 0, clutch_factor: 74, draftYear: 2026, draftTeam: 'CHI', draftRound: 4, draftPick: 112, spd: 87, acc: 89, agi: 84, str: 76, awr: 71, sta: 85, inj: 91, cat: 79, rte: 74, catchingTraffic: 81, spectacularCatch: 78, release: 74, jump: 86, skinTone: 2, faceIdx: 6, hairIdx: 1, hairColor: 'black', tend: ['contested_catch', 'loves_medium_shots', 'red_zone_target'], potential: 85, contract: { totalValue: 4.4, incentiveCap: 4.7, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.45, annualBreakdown: [ { year: 2026, cash: 1.05 }, { year: 2027, cash: 1.12 }, { year: 2028, cash: 1.18 } ] }, awards: [] },
      { num: 11, name: 'Jason Tolliver', pos: 'WR', ovr: 81, arch: 'Deep Threat', role: 'Starting Boundary Target', age: 26, birthday: '1999-10-29', college: 'South Alabama', height: 73, weight: 195, experience_years: 4, clutch_factor: 83, draftYear: 2022, draftTeam: 'DAL', draftRound: 3, draftPick: 88, spd: 91, acc: 92, agi: 88, str: 64, awr: 82, sta: 90, inj: 88, cat: 82, rte: 81, catchingTraffic: 78, spectacularCatch: 85, release: 78, jump: 91, juke: 76, changeOfDirection: 86, ballCarrying: 78, bsv: 77, skinTone: 2, faceIdx: 3, hairIdx: 4, hairColor: 'black', tend: ['deep_threat', 'loves_deep_shots', 'contested_catch'], potential: 83, contract: { totalValue: 5.4, incentiveCap: 5.8, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.4, annualBreakdown: [ { year: 2026, cash: 1.35 } ] }, awards: [] },
      { num: 82, name: 'Kyler Coleman', pos: 'WR', ovr: 75, arch: 'Slot', role: 'Rotational Slot Threat', age: 22, birthday: '2003-12-18', college: 'Mississippi State', height: 71, weight: 180, experience_years: 0, clutch_factor: 75, draftYear: 2026, draftTeam: 'CHI', draftRound: 3, draftPick: 84, spd: 91, acc: 91, agi: 89, str: 54, awr: 72, sta: 86, inj: 90, cat: 78, rte: 77, catchingTraffic: 72, spectacularCatch: 76, release: 72, jump: 82, juke: 84, elusiveness: 86, changeOfDirection: 90, ballCarrying: 75, bsv: 74, skinTone: 2, faceIdx: 8, hairIdx: 3, hairColor: 'black', tend: ['loves_short_shots', 'yac_threat'], potential: 86, contract: { totalValue: 5.1, incentiveCap: 5.4, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 1.15, annualBreakdown: [ { year: 2026, cash: 1.1 }, { year: 2027, cash: 1.2 } ] }, awards: [] },
      { num: 18, name: 'Carter Douglas', pos: 'WR', ovr: 73, arch: 'Deep Threat', role: 'Speed Utility Depth', age: 23, birthday: '2003-02-28', college: 'Florida', height: 75, weight: 200, experience_years: 1, clutch_factor: 70, draftYear: 2025, draftTeam: 'CHI', draftRound: 6, draftPick: 188, spd: 90, acc: 92, agi: 86, str: 62, awr: 70, sta: 84, inj: 88, cat: 76, rte: 72, release: 73, jump: 85, skinTone: 2, faceIdx: 12, hairIdx: 2, hairColor: 'black', tend: ['deep_threat', 'loves_deep_shots'], potential: 79, contract: { totalValue: 4.1, incentiveCap: 4.3, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 0.22, annualBreakdown: [ { year: 2026, cash: 0.95 } ] }, awards: [] },
      { num: 85, name: 'Ryan Miller', pos: 'WR', ovr: 71, arch: 'Possession', role: 'Reserve Receiver Depth', age: 26, birthday: '2000-05-18', college: 'Furman', height: 74, weight: 206, experience_years: 2, clutch_factor: 68, draftYear: 2024, draftTeam: 'CHI', draftRound: 7, draftPick: 232, spd: 86, acc: 88, agi: 82, str: 70, awr: 68, sta: 82, inj: 86, cat: 76, rte: 71, catchingTraffic: 75, release: 68, jump: 84, skinTone: 0, faceIdx: 14, hairIdx: 1, hairColor: 'brown', tend: ['loves_medium_shots', 'contested_catch'], potential: 74, contract: { totalValue: 1.8, incentiveCap: 2.1, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.05, annualBreakdown: [ { year: 2026, cash: 0.85 } ] }, awards: [] },
      { num: 80, name: 'Gavin Dunlap', pos: 'TE', ovr: 79, arch: 'Vertical Threat', role: 'Starting Receiving TE', age: 26, birthday: '2000-03-26', college: 'UCLA', height: 76, weight: 245, experience_years: 4, clutch_factor: 81, draftYear: 2022, draftTeam: 'DEN', draftRound: 3, draftPick: 80, spd: 83, acc: 86, agi: 82, str: 75, awr: 80, sta: 88, inj: 82, cat: 81, rte: 79, catchingTraffic: 76, spectacularCatch: 81, release: 73, jump: 85, blk: 68, leadBlocking: 62, impactBlocking: 68, skinTone: 0, faceIdx: 2, hairIdx: 3, hairColor: 'brown', tend: ['loves_medium_shots', 'Vertical_Threat'], potential: 82, contract: { totalValue: 4.8, incentiveCap: 5.2, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.1, annualBreakdown: [ { year: 2026, cash: 1.4 } ] }, awards: [] },
      { num: 88, name: 'Wyatt Kendrick', pos: 'TE', ovr: 75, arch: 'Inline Blocker', role: 'Rotational Inline TE', age: 24, birthday: '2002-04-18', college: 'Ohio State', height: 78, weight: 256, experience_years: 2, clutch_factor: 74, draftYear: 2024, draftTeam: 'MIN', draftRound: 5, draftPick: 142, spd: 78, acc: 82, agi: 75, str: 84, awr: 76, sta: 86, inj: 90, blk: 81, leadBlocking: 78, impactBlocking: 80, cat: 72, rte: 66, skinTone: 0, faceIdx: 4, hairIdx: 1, hairColor: 'light_brown', tend: ['block_tight', 'block_inside', 'loves_short_shots'], potential: 81, contract: { totalValue: 4.2, incentiveCap: 4.5, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.35, annualBreakdown: [ { year: 2026, cash: 1.05 } ] }, awards: [] },

      { num: 74, name: 'Phoenix Preston', pos: 'LT', ovr: 78, arch: 'Pass Protector', role: 'Starting Left Tackle', age: 23, birthday: '2002-02-12', college: 'Houston', height: 79, weight: 331, experience_years: 2, clutch_factor: 76, draftYear: 2024, draftTeam: 'MIA', draftRound: 2, draftPick: 55, spd: 68, acc: 75, agi: 72, str: 90, awr: 80, sta: 90, inj: 92, blk: 81, leadBlocking: 76, impactBlocking: 82, pbp: 84, rbp: 78, pbf: 82, rbf: 75, potential: 87, contract: { totalValue: 6.5, incentiveCap: 6.8, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 3.2, annualBreakdown: [ { year: 2026, cash: 1.55 } ] }, awards: [] },
{ num: 71, name: 'Kaelen Pride', pos: 'LG', ovr: 81, arch: 'Run Blocker', role: 'Starting Left Guard', age: 23, birthday: '2003-08-15', college: 'Alabama', height: 79, weight: 335, experience_years: 0, clutch_factor: 83, draftYear: 2026, draftTeam: 'CHI', draftRound: 1, draftPick: 11, spd: 66, acc: 74, agi: 70, str: 94, awr: 75, sta: 91, inj: 94, blk: 84, leadBlocking: 86, impactBlocking: 89, pbp: 78, rbp: 86, pbf: 76, rbf: 84, potential: 93, contract: { totalValue: 18.2, incentiveCap: 19.5, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 18.2, annualBreakdown: [ { year: 2026, cash: 3.5 }, { year: 2027, cash: 4.2 }, { year: 2028, cash: 4.8 } ] }, awards: [] },
{ num: 65, name: 'Jaxson Knight', pos: 'LG', ovr: 73, arch: 'Run Blocker', role: 'Interior Line Reserve', age: 26, birthday: '2000-01-20', college: 'Boston College', height: 77, weight: 306, experience_years: 3, clutch_factor: 71, draftYear: 2023, draftTeam: 'SF', draftRound: 6, draftPick: 215, spd: 61, acc: 68, agi: 65, str: 86, awr: 74, sta: 84, inj: 88, blk: 74, leadBlocking: 76, impactBlocking: 73, pbp: 70, rbp: 75, pbf: 68, rbf: 72, potential: 76, contract: { totalValue: 4.1, incentiveCap: 4.3, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.2, annualBreakdown: [ { year: 2026, cash: 1.1 } ] }, awards: [] },
{ num: 62, name: 'Ashton Blackstone', pos: 'C', ovr: 83, arch: 'Athletic', role: 'Starting Center', age: 28, birthday: '1997-10-28', college: 'Tulane', height: 73, weight: 295, experience_years: 7, clutch_factor: 85, draftYear: 2019, draftTeam: 'JAX', draftRound: 5, draftPick: 168, spd: 72, acc: 78, agi: 76, str: 89, awr: 87, sta: 92, inj: 91, blk: 84, leadBlocking: 82, impactBlocking: 80, pbp: 86, rbp: 81, pbf: 85, rbf: 79, potential: 84, contract: { totalValue: 21.0, incentiveCap: 23.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 10.5, annualBreakdown: [ { year: 2026, cash: 7.0 } ] }, awards: [] },
{ num: 60, name: 'Atlas Maverick', pos: 'C', ovr: 72, arch: 'Pass Protector', role: 'Interior Line Reserve', age: 24, birthday: '2002-04-10', college: 'UTEP', height: 75, weight: 302, experience_years: 2, clutch_factor: 70, draftYear: 2024, draftTeam: 'DET', draftRound: 7, draftPick: 230, spd: 63, acc: 69, agi: 68, str: 85, awr: 74, sta: 85, inj: 88, blk: 73, leadBlocking: 70, impactBlocking: 71, pbp: 76, rbp: 70, pbf: 74, rbf: 68, potential: 78, contract: { totalValue: 4.1, incentiveCap: 4.3, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.15, annualBreakdown: [ { year: 2026, cash: 0.98 } ] }, awards: [] },
{ num: 73, name: 'Jonah Savage', pos: 'RG', ovr: 80, arch: 'Run Blocker', role: 'Starting Right Guard', age: 23, birthday: '2003-01-15', college: 'Arizona', height: 77, weight: 330, experience_years: 0, clutch_factor: 80, draftYear: 2026, draftTeam: 'CHI', draftRound: 2, draftPick: 43, spd: 64, acc: 71, agi: 68, str: 92, awr: 76, sta: 90, inj: 93, blk: 82, leadBlocking: 84, impactBlocking: 85, pbp: 77, rbp: 84, pbf: 75, rbf: 82, potential: 89, contract: { totalValue: 6.2, incentiveCap: 6.6, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 1.5, annualBreakdown: [ { year: 2026, cash: 1.25 }, { year: 2027, cash: 1.45 } ] }, awards: [] },
{ num: 64, name: 'Darian Cruz', pos: 'RG', ovr: 79, arch: 'Power Block', role: 'Interior Guard Reserve', age: 25, birthday: '2001-01-20', college: 'LSU', height: 75, weight: 320, experience_years: 3, clutch_factor: 78, draftYear: 2023, draftTeam: 'PHI', draftRound: 4, draftPick: 105, spd: 61, acc: 68, agi: 66, str: 89, awr: 81, sta: 88, inj: 86, blk: 80, leadBlocking: 81, impactBlocking: 79, pbp: 76, rbp: 81, pbf: 74, rbf: 78, potential: 82, contract: { totalValue: 4.8, incentiveCap: 5.1, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.6, annualBreakdown: [ { year: 2026, cash: 1.2 } ] }, awards: [] },
{ num: 70, name: 'Austin Sterling', pos: 'RT', ovr: 83, arch: 'Pass Protector', role: 'Franchise Right Tackle', age: 26, birthday: '1999-08-11', college: 'USC', height: 77, weight: 320, experience_years: 6, clutch_factor: 84, draftYear: 2020, draftTeam: 'MIA', draftRound: 1, draftPick: 18, spd: 68, acc: 75, agi: 72, str: 91, awr: 86, sta: 91, inj: 89, blk: 85, leadBlocking: 79, impactBlocking: 83, pbp: 88, rbp: 81, pbf: 87, rbf: 79, potential: 85, contract: { totalValue: 36.0, incentiveCap: 39.0, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 18.0, annualBreakdown: [ { year: 2026, cash: 12.0 } ] }, awards: [] },
{ num: 77, name: 'Cyrus Wardwood', pos: 'RT', ovr: 76, arch: 'Pass Protector', role: 'Veteran Tackle Depth', age: 24, birthday: '2002-04-12', college: 'Penn State', height: 77, weight: 314, experience_years: 2, clutch_factor: 73, draftYear: 2024, draftTeam: 'NE', draftRound: 3, draftPick: 68, spd: 63, acc: 70, agi: 68, str: 88, awr: 78, sta: 86, inj: 89, blk: 77, leadBlocking: 72, impactBlocking: 74, pbp: 80, rbp: 73, pbf: 79, rbf: 70, potential: 84, contract: { totalValue: 5.2, incentiveCap: 5.5, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 1.1, annualBreakdown: [ { year: 2026, cash: 1.15 } ] }, awards: [] },

      // Defensive Line / Edge
// Real Player: Chop Robinson (Bio & Contract Verified for 2026 Season Parameters)
{ num: 44, name: "Chop Robinson", pos: 'LE', ovr: 84, arch: "Pass Rusher", role: "Elite Edge Rusher", age: 23, birthday: '2003-01-02', college: 'Penn State', height: 75, weight: 254, experience_years: 2, clutch_factor: 80, draftYear: 2024, draftTeam: 'MIA', draftRound: 1, draftPick: 21, spd: 88, acc: 94, agi: 87, str: 82,  awr: 81,  sta: 88, inj: 82, pbp: 45, rbp: 50, pbf: 40, rbf: 45, powerMoves: 78, finesseMoves: 86, playRecognition: 79, tak: 75, psr: 86, cov: 38, hitPower: 81, zoneCoverage: 30, manCoverage: 22, press: 10, skinTone: 2, faceIdx: 4, hairIdx: 6, hairColor: 'black', tend: ["edge_speed", "jump_snap", "speed_bend"], potential: 90, contract: { totalValue: 13.97, incentiveCap: 13.97, yearsRemaining: 2, expiryYear: 2028,
    noTradeClause: false,
    rollingGuarantee: 13.97, // Fully guaranteed rookie slot configuration
    annualBreakdown: [
      { year: 2026, cash: 3.18 },
      { year: 2027, cash: 3.82 }
    ]
  },
  awards: []
},

      {"num": 97, "name": "Josh Uche", "pos": "RE", "ovr": 82, "arch": "Pass Rusher", "age": 27, "experience_years": 5, "inj": 80, "sta": 84, "clutch_factor": 78, "spd": 86, "str": 84, "psr": 85, "tend": ["edge_speed", "bull_rush"]},
      {"num": 91, "name": "Zach Sieler", "pos": "DT", "ovr": 84, "arch": "Run Stopper", "age": 30, "experience_years": 7, "inj": 88, "sta": 85, "clutch_factor": 82, "str": 90, "tak": 86, "awr": 85, "tend": ["two_gap"]},
      {"num": 92, "name": "Kenneth Grant", "pos": "DT", "ovr": 80, "arch": "Pass Rusher", "age": 24, "experience_years": 1, "inj": 82, "sta": 87, "clutch_factor": 76, "str": 88, "psr": 82, "tend": ["gap_shoot"]},
      {"num": 94, "name": "Jordan Phillips", "pos": "DT", "ovr": 78, "arch": "Run Stopper", "age": 28, "experience_years": 6, "inj": 80, "sta": 82, "clutch_factor": 74, "str": 92, "tak": 84},

      // Linebackers
      {"num": 55, "name": "Jordyn Brooks", "pos": "MLB", "ovr": 85, "arch": "Hybrid", "age": 28, "experience_years": 6, "inj": 84, "sta": 88, "clutch_factor": 83, "spd": 84, "tak": 88, "cov": 82, "awr": 86, "tend": ["zone_drop", "blitz_threat"]},
      {"num": 52, "name": "Tyrel Dodson", "pos": "OLB", "ovr": 80, "arch": "Run Stopper", "age": 27, "experience_years": 5, "inj": 82, "sta": 85, "clutch_factor": 78, "spd": 82, "tak": 86, "cov": 76},
      {"num": 51, "name": "Willie Gay", "pos": "OLB", "ovr": 78, "arch": "Hybrid", "age": 26, "experience_years": 4, "inj": 80, "sta": 83, "clutch_factor": 75, "spd": 84, "tak": 82, "cov": 78},

      // Secondary
      {"num": 23, "name": "Storm Duck", "pos": "CB", "ovr": 80, "arch": "Hybrid", "age": 25, "experience_years": 3, "inj": 82, "sta": 86, "clutch_factor": 78, "spd": 90, "cov": 82, "awr": 80, "tend": ["press_man"]},
      {"num": 29, "name": "Marco Wilson", "pos": "CB", "ovr": 78, "arch": "Ball Hawk", "age": 26, "experience_years": 4, "inj": 80, "sta": 84, "clutch_factor": 76, "spd": 88, "cov": 80},
      {"num": 24, "name": "Juju Brents", "pos": "CB", "ovr": 77, "arch": "Hybrid", "age": 25, "experience_years": 2, "inj": 81, "sta": 83, "clutch_factor": 74, "spd": 89, "cov": 79},
      {"num": 25, "name": "Dante Trader Jr.", "pos": "FS", "ovr": 80, "arch": "Ball Hawk", "age": 24, "experience_years": 2, "inj": 83, "sta": 86, "clutch_factor": 81, "spd": 86, "tak": 80, "cov": 84, "tend": ["jump_routes"]},
      {"num": 36, "name": "Zayne Anderson", "pos": "SS", "ovr": 78, "arch": "Run Stopper", "age": 27, "experience_years": 4, "inj": 80, "sta": 82, "clutch_factor": 77, "spd": 84, "tak": 84, "cov": 76, "tend": ["big_hitter"]},

      // Special Teams
      {"num": 7, "name": "Ryan Patterson", "pos": "K", "ovr": 78, "arch": "Accuracy", "age": 26, "experience_years": 3, "inj": 90, "sta": 85, "clutch_factor": 82, "awr": 78},
      {"num": 8, "name": "Blake Pinion", "pos": "P", "ovr": 77, "arch": "Power Leg", "age": 29, "experience_years": 6, "inj": 85, "sta": 82, "clutch_factor": 75, "awr": 80}
    ],
  },
  NEP: {
    abbr: 'NEP', team: 'New England P',
    coaching: { hc: 'Vince Gable', off: 'Run Heavy', def: 'Blitz Heavy', fourthDownAggression: 64, tempo: 'Average', notes: 'Defense-first identity, situational pressure looks' },
    players: [
      { num: 10, name: 'Drayton Maye', pos: 'QB', ovr: 90, arch: 'Mobile Passer', role: 'Franchise Elite QB', age: 23, birthday: '2002-08-30', college: 'North Carolina', height: 76, weight: 223, experience_years: 2, clutch_factor: 89, draftYear: 2024, draftTeam: 'NE', draftRound: 1, draftPick: 3, spd: 84, acc: 86, agi: 78, str: 88, awr: 85, sta: 88, inj: 88, thp: 94, tha: 92, throwOnRun: 88, throwUnderPressure: 84, breakSack: 85, playAction: 86, juke: 72, breakTackle: 70, stiffArm: 60, elusiveness: 75, changeOfDirection: 80, ballCarrying: 82, playRecognition: 15, bsv: 78, skinTone: 0, faceIdx: 3, hairIdx: 1, hairColor: 'brown', tend: ['aggressive_deep', 'escape_pressure', 'scramble_often', 'play_action'], potential: 95, contract: { totalValue: 36.63, incentiveCap: 36.63, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 36.63, annualBreakdown: [ { year: 2026, cash: 8.35 }, { year: 2027, cash: 10.03 } ] }, awards: []
      },
      { num: 15, name:'Tommy Vance',    pos:'QB',  ovr:72, age: 25, experience_years: 3, arch:'Field General',  spd:68, awr:84, thp:82, tha:82, tend:['safe_decisions'] },
      { num:32, name:'Trevon Henderson',   pos:'RB',  ovr:87, age: 24, experience_years: 2, arch:'Receiving',      spd:88, cat:84, agi:84, tend:['pass_catcher'] },
      { num:38, name:'Rhamondre Carter',   pos:'RB',  ovr:80, age: 23, experience_years: 1, arch:'Power',          spd:84, acc:84, str:88, cat:80, awr:82, sta:86, inj:80, tend:['break_tackles','patient_runner'] },

      { num: 11, name: 'Ashton Blackwell', pos: 'WR', ovr: 93, arch: 'Physical Threat', role: 'Franchise Primary Weapon', age: 29, birthday: '1997-06-30', college: 'Ole Miss', height: 73, weight: 226, experience_years: 7, clutch_factor: 95, draftYear: 2019, draftTeam: 'TEN', draftRound: 2, draftPick: 51, spd: 91, acc: 92, agi: 89, str: 84, awr: 94, sta: 94, inj: 90, cat: 92, rte: 91, catchingTraffic: 94, spectacularCatch: 93, release: 94, jump: 92, juke: 85, breakTackle: 92, stiffArm: 88, elusiveness: 80, changeOfDirection: 88, ballCarrying: 88, bsv: 84, skinTone: 2, faceIdx: 1, hairIdx: 4, hairColor: 'black', tend: ['yac_threat', 'deep_threat', 'contested_catch'], potential: 93, contract: { totalValue: 96.0, incentiveCap: 100.0, yearsRemaining: 3, expiryYear: 2029, noTradeClause: true, rollingGuarantee: 60.0, annualBreakdown: [ { year: 2026, cash: 32.0 }, { year: 2027, cash: 32.0 } ] }, awards: [ { icon: "🏆", label: "ALL-IRON SELECTION", desc: "First-Team All-Pro Dominator", year: 2024 } ] },
      { num: 16, name: 'Malik Hawthorne', pos: 'WR', ovr: 76, arch: 'Possession Block', role: 'Rotational Boundary Depth', age: 32, birthday: '1993-09-16', college: 'North Carolina', height: 76, weight: 221, experience_years: 9, clutch_factor: 78, draftYear: 2017, draftTeam: 'PHI', draftRound: 4, draftPick: 118, spd: 87, acc: 88, agi: 83, str: 75, awr: 81, sta: 86, inj: 88, cat: 77, rte: 74, catchingTraffic: 79, spectacularCatch: 78, release: 74, jump: 85, skinTone: 2, faceIdx: 8, hairIdx: 1, hairColor: 'black', tend: ['contested_catch', 'red_zone_target'], potential: 76, contract: { totalValue: 3.0, incentiveCap: 3.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.0, annualBreakdown: [ { year: 2026, cash: 3.0 } ] }, awards: [ { icon: "🏆", label: "WORLD CHAMPION x1", desc: "Championship Ring Holder", year: 2023 } ] },
      { num: 87, name: 'Roderick Sterling', pos: 'WR', ovr: 83, arch: 'Route Technician', role: 'Starting Boundary Target', age: 26, birthday: '2000-04-13', college: 'Nevada', height: 74, weight: 204, experience_years: 4, clutch_factor: 86, draftYear: 2022, draftTeam: 'GB', draftRound: 4, draftPick: 132, spd: 89, acc: 91, agi: 91, str: 68, awr: 85, sta: 90, inj: 89, cat: 85, rte: 86, catchingTraffic: 84, spectacularCatch: 86, release: 82, jump: 88, juke: 80, elusiveness: 82, changeOfDirection: 90, ballCarrying: 80, bsv: 78, skinTone: 2, faceIdx: 3, hairIdx: 3, hairColor: 'black', tend: ['crisp_routes', 'loves_medium_shots'], potential: 87, contract: { totalValue: 4.3, incentiveCap: 4.6, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.6, annualBreakdown: [ { year: 2026, cash: 1.1 } ] }, awards: [] },
      { num: 22, name: 'Kaelen Wylder', pos: 'WR', ovr: 73, arch: 'Slot Utility', role: 'Reserve Receiver Depth', age: 25, birthday: '2001-03-24', college: 'Washington State', height: 70, weight: 186, experience_years: 2, clutch_factor: 70, draftYear: 2024, draftTeam: 'TB', draftRound: 7, draftPick: 241, spd: 88, acc: 90, agi: 87, str: 54, awr: 74, sta: 84, inj: 86, cat: 76, rte: 75, release: 70, jump: 80, skinTone: 2, faceIdx: 12, hairIdx: 2, hairColor: 'black', tend: ['loves_short_shots'], potential: 76, contract: { totalValue: 1.8, incentiveCap: 2.1, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.1, annualBreakdown: [ { year: 2026, cash: 0.85 } ] }, awards: [] },
      { num: 3, name: 'Darian Drake', pos: 'WR', ovr: 81, arch: 'Slot Specialist', role: 'Starting Inside Target', age: 25, birthday: '2000-11-30', college: 'Liberty', height: 68, weight: 192, experience_years: 3, clutch_factor: 82, draftYear: 2023, draftTeam: 'NE', draftRound: 6, draftPick: 210, spd: 91, acc: 93, agi: 94, str: 52, awr: 83, sta: 89, inj: 85, cat: 84, rte: 86, catchingTraffic: 76, spectacularCatch: 72, release: 78, jump: 83, juke: 89, elusiveness: 91, changeOfDirection: 94, ballCarrying: 76, bsv: 74, skinTone: 2, faceIdx: 5, hairIdx: 5, hairColor: 'black', tend: ['loves_short_shots', 'yac_threat', 'crisp_routes'], potential: 85, contract: { totalValue: 3.6, incentiveCap: 4.0, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.4, annualBreakdown: [ { year: 2026, cash: 1.2 } ] }, awards: [] },
      { num: 81, name: 'Evander Cross', pos: 'WR', ovr: 71, arch: 'Slot', role: 'Rookie Receiver Prospect', age: 22, birthday: '2004-05-18', college: 'Eastern Washington', height: 71, weight: 195, experience_years: 0, clutch_factor: 72, draftYear: 2026, draftTeam: 'CHI', draftRound: 5, draftPick: 151, spd: 87, acc: 89, agi: 86, str: 58, awr: 68, sta: 84, inj: 91, cat: 77, rte: 74, catchingTraffic: 75, release: 68, jump: 82, skinTone: 0, faceIdx: 15, hairIdx: 1, hairColor: 'brown', tend: ['loves_short_shots', 'check_down'], potential: 83, contract: { totalValue: 4.15, incentiveCap: 4.3, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.15, annualBreakdown: [ { year: 2026, cash: 0.95 }, { year: 2027, cash: 1.0 } ] }, awards: [] },
      { num:85, name:'Hunter Harrison',       pos:'TE',  ovr:80, age: 27, experience_years: 5, arch:'Receiving',      spd:80, str:80, cat:86, rte:80, awr:84 },
      { num:74, name:'William Cross',         pos:'LT',  ovr:74, age: 26, experience_years: 1, arch:'Pass Protector', str:90, awr:84 },
      { num:67, name:'M. Onwenu',      pos:'LG',  ovr:84, age: 26, experience_years: 4, arch:'Run Blocker',    str:90, awr:82, tend:['pull_blocker'] },
      { num:60, name:'Jared Wilson',     pos:'C',   ovr:80, age: 25, experience_years: 3, arch:'Pass Protector', str:82, awr:88, tend:['anchor'] },
      { num:71, name:'M. Strange',     pos:'RG',  ovr:72, age: 28, experience_years: 6, arch:'Run Blocker',    str:80, awr:72 },
      { num:78, name:'Morgan Moses',     pos:'RT',  ovr:74, age: 26, experience_years: 4, arch:'Pass Protector', str:80, awr:74 },
      { num:99, name:'C. Barmore',     pos:'DT',  ovr:84, age: 27, experience_years: 5, arch:'Pass Rusher',    spd:80, str:88, psr:88, awr:80, tend:['gap_shoot','bull_rush'] },
      { num:5, name:'D. Jones',        pos:'DT',  ovr:74, age: 26, experience_years: 4, arch:'Run Stopper',    str:84, tak:80, tend:['two_gap'] },
      { num:2, name:'H. Landry III',        pos:'LE',  ovr:82, age: 29, experience_years: 7, arch:'Pass Rusher',    spd:88, psr:86, tend:['edge_speed'] },
      { num:30, name:'G. Jacas',       pos:'RE',  ovr:84, age: 26, experience_years: 4, arch:'Pass Rusher',    spd:84, str:88, psr:90, awr:84, tend:['edge_speed','bull_rush'] },
      { num:14, name:'R. Spillane',     pos:'MLB', ovr:82, age: 29, experience_years: 7, arch:'Run Stopper',    spd:78, str:84, tak:88, awr:84, tend:['big_hitter'] },
      { num:53, name:'C. Elliss',       pos:'OLB', ovr:78, age: 25, experience_years: 3, arch:'Hybrid',         spd:80, tak:80, cov:74 },
      { num:0, name:'C. Gonzalez',    pos:'CB',  ovr:95, age: 29, experience_years: 7, arch:'Hybrid',         spd:92, agi:90, cov:93, tak:79, awr:91, tend:['press_man','jump_routes'] },
      { num:7, name:'C. Davis III',       pos:'CB',  ovr:82, age: 27, experience_years: 5, arch:'Hybrid',         spd:88, cov:85, awr:85 },
      { num:31, name:'K. Byard III',     pos:'FS',  ovr:80, age: 27, experience_years: 5, arch:'Run Stopper',    spd:84, tak:84, cov:78, awr:86, tend:['big_hitter'] },
      { num: 4, name:'C. Woodson',      pos:'SS',  ovr:74, age: 24, experience_years: 2, arch:'Hybrid',         spd:86, tak:88, cov:80, awr:84, tend:['big_hitter','zone_drop'] },
      { num: 36, name:'A. Borregales',      pos:'K',   ovr:78, age: 29, experience_years: 7, arch:'Accuracy',       str:78, awr:80 },
      { num: 17, name:'B. Baumann',     pos:'P',   ovr:74, age: 25, experience_years: 3, arch:'Directional',    str:78, awr:74 },
    ],
  },
  NYA: {
    abbr: 'NYA', team: 'New York Aviators',
    coaching: { hc: 'Aaron Glenn', off: 'Balanced', def: 'Man Coverage', fourthDownAggression: 68, tempo: 'Average', notes: 'Press-man secondary, blitz on obvious passing downs' },
    players: [
// Real Player: Geno Smith (Contract & Bio Verified for 2026 Season Parameters)
{ num: 7, name: 'Gavin Smith', pos: 'QB', ovr: 77, arch: 'Field General', role: 'Experienced Starter QB', age: 35, birthday: '1990-10-10', college: 'West Virginia', height: 75, weight: 221, experience_years: 13, clutch_factor: 85, draftYear: 2013, draftTeam: 'NYA', draftRound: 2, draftPick: 39, spd: 78, acc: 80, agi: 76, str: 80, awr: 84, sta: 88, inj: 84, thp: 88, tha: 83, throwOnRun: 81, throwUnderPressure: 82, breakSack: 74, playAction: 83, juke: 68, breakTackle: 58, stiffArm: 45, elusiveness: 70, changeOfDirection: 76, ballCarrying: 72, playRecognition: 15, bsv: 70, skinTone: 2, faceIdx: 5, hairIdx: 1, hairColor: 'black', tend: ['scramble_often', 'rpo_run', 'escape_pressure', 'pocket_passer'], potential: 77, contract: { totalValue: 25.0, incentiveCap: 28.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 10.0, annualBreakdown: [ { year: 2026, cash: 25.0 } ] }, awards: [ { icon: "🏆", label: "COMEBACK PLAYER OF THE YEAR", desc: "Award Winner", year: 2022 } ]
},

      { num: 9, name:'B. Cook',      pos:'QB',  ovr:72, age: 24, experience_years: 2, arch:'Mobile Passer',  spd:80, awr:80, thp:82, tha:82, tend:['scramble_often','safe_decisions'] },
// Real Player: Breece Hall (New York Jets Franchise Extension Realignment)
      { num: 20, name: 'Bryce Hall', pos: 'RB', ovr: 88, arch: 'Receiving', role: 'Franchise Elite RB', age: 25, birthday: '2001-05-31', college: 'Iowa State', height: 73, weight: 220, experience_years: 4, clutch_factor: 88, draftYear: 2022, draftTeam: 'NYA', draftRound: 2, draftPick: 36, spd: 94, acc: 92, agi: 90, str: 78, awr: 82, sta: 86, inj: 78, cat: 86, rte: 82, catchingTraffic: 78, spectacularCatch: 74, release: 70, jump: 84, juke: 90, breakTackle: 84, stiffArm: 80, elusiveness: 88, changeOfDirection: 90, ballCarrying: 85, playRecognition: 20, bsv: 82, skinTone: 2, faceIdx: 3, hairIdx: 4, hairColor: 'black', tend: ['home_run_hitter', 'pass_catcher', 'cutback'], potential: 92, contract: { totalValue: 43.5, incentiveCap: 45.75, yearsRemaining: 3, expiryYear: 2029, noTradeClause: true, rollingGuarantee: 29.0, annualBreakdown: [ { year: 2026, cash: 14.5 }, { year: 2027, cash: 14.5 }, { year: 2028, cash: 14.5 } ] }, awards: []
},

      { num:0, name:'B. Allen',       pos:'RB',  ovr:74, age: 23, experience_years: 1, arch:'Power',          spd:80, str:88, awr:78, tend:['break_tackles'] },
      { num:5, name:'G. Wilson',      pos:'WR',  ovr:90, age: 26, experience_years: 4, arch:'Route Technician', spd:90, agi:92, cat:88, rte:92, awr:88, tend:['crisp_routes','yac_threat'] },
      { num:11, name:'A. Mitchell',      pos:'WR',  ovr:76, age: 24, experience_years: 2, arch:'Possession',     spd:80, str:82, cat:82, rte:78, tend:['contested_catch','red_zone_target'] },
      { num:83, name:'O. Cooper.jr',      pos:'WR',  ovr:77, age: 27, experience_years: 5, arch:'Route Technician', spd:84, cat:84, rte:82, awr:86, tend:['crisp_routes'] },
      { num:81, name:'M. Taylor',     pos:'TE',  ovr:76, age: 23, experience_years: 1, arch:'Receiving',      spd:78, cat:82, rte:78, awr:80 },
      { num:77, name:'O. Fashanu',     pos:'LT',  ovr:80, age: 27, experience_years: 5, arch:'Pass Protector', str:84, agi:80, awr:78 },
      { num:71, name:'A. Tomlinson',   pos:'LG',  ovr:84, age: 26, experience_years: 4, arch:'Pass Protector', str:88, awr:84 },
      { num:55, name:'J. Tippmann',    pos:'C',   ovr:80, age: 26, experience_years: 4, arch:'Run Blocker',    str:84, awr:82, tend:['pull_blocker'] },
      { num:67, name:'J. Simpson',     pos:'RG',  ovr:74, age: 26, experience_years: 4, arch:'Run Blocker',    str:84, awr:74 },
      { num:75, name:'M. Becton',      pos:'RT',  ovr:78, age: 28, experience_years: 6, arch:'Pass Protector', str:92, awr:74, tend:['anchor'] },
      { num:99, name:'D. Onyemata',    pos:'DT',  ovr:78, age: 26, experience_years: 4, arch:'Pass Rusher',    spd:84, str:82, psr:76, tak:82, awr:80, tend:['gap_shoot','bull_rush'] },
      { num:91, name:'J. Franklin-Myers',pos:'DT',ovr:80, age: 26, experience_years: 4, arch:'Pass Rusher',    spd:80, str:84, psr:84, tend:['gap_shoot'] },
      { num:97, name:'W. McDonald',    pos:'LE',  ovr:82, age: 25, experience_years: 3, arch:'Pass Rusher',    spd:88, str:82, psr:86, tend:['edge_speed'] },
      { num:49, name:'D. Bailey',      pos:'RE',  ovr:80, age: 29, experience_years: 0, arch:'Pass Rusher',    spd:86, psr:82, tend:['edge_speed'] },
      { num:56, name:'Q. Williamson',  pos:'MLB', ovr:78, age: 29, experience_years: 7, arch:'Run Stopper',    spd:80, tak:86, awr:80, tend:['big_hitter'] },
      { num:44, name:'J. Sherwood',    pos:'OLB', ovr:74, age: 24, experience_years: 2, arch:'Hybrid',         spd:84, tak:80, cov:78 },
      { num: 23, name:'D. Ponds',     pos:'CB',  ovr:76, age: 24, experience_years: 2, arch:'Hybrid',         spd:90, agi:82, cov:82, tak:78, awr:82, tend:['press_man','jump_routes'] },
      { num:30, name:'T. Brown',      pos:'CB',  ovr:75, age: 24, experience_years: 2, arch:'Hybrid',         spd:84, cov:82, awr:82, tend:['press_man'] },
      { num:20, name:'M. Adams',       pos:'FS',  ovr:84, age: 26, experience_years: 4, arch:'Hybrid',         spd:84, tak:88, cov:84, awr:88, tend:['big_hitter','blitz_threat'] },
      { num: 8, name:'J. Whitehead',   pos:'SS',  ovr:78, age: 27, experience_years: 5, arch:'Run Stopper',    spd:82, tak:86, cov:78, tend:['big_hitter'] },
      { num: 9, name:'G. Zuerlein',    pos:'K',   ovr:80, age: 26, experience_years: 4, arch:'Power Leg',      str:90, awr:80 },
      { num: 6, name:'T. Mann',        pos:'P',   ovr:78, age: 27, experience_years: 5, arch:'Directional',    str:84, awr:80 },
    ],
  },

  // ════════════════════════ AFC NORTH ════════════════════════
  BAL: {
    abbr: 'BAL', team: 'Baltimore Razorwings',
    coaching: { hc: 'Jesse Minter', off: 'Run Heavy', def: 'Blitz Heavy', fourthDownAggression: 80, tempo: 'Average', notes: 'Aggressive blitzing + Logan-led RPO/zone read offense' },
    players: [
      { num: 8, name: 'Logan Jones', pos: 'QB', ovr: 96, arch: 'Dual Threat', role: 'Franchise QB', age: 31, experience_years: 9, college: 'Louisville', height: 74, weight: 212, draftPick: 32, draftRound: 1, draftYear: 2018, draftTeam: 'BAL', spd: 96, acc: 96, agi: 96, str: 84, awr: 90, thp: 92, tha: 88, sta: 94, inj: 84, tend: ['scramble_often','escape_pressure','off_platform'], contract: { totalValue: 260, incentiveCap: 275, yearsRemaining: 4, expiryYear: 2029, noTradeClause: true, rollingGuarantee: 140, annualBreakdown: [{ year: 2026, cash: 52 }, { year: 2027, cash: 55 }, { year: 2028, cash: 58 }, { year: 2029, cash: 60 }] } },
      { num: 7, name: 'Jacob Brennan', pos: 'QB', ovr: 76, arch: 'Pocket Passer', role: 'Veteran Backup', age: 33, experience_years: 10, college: 'NC State', height: 76, weight: 235, spd: 72, awr: 80, thp: 84, tha: 78, sta: 82, inj: 80, tend: ['check_down','safe_decisions'], contract: { totalValue: 8, incentiveCap: 9, yearsRemaining: 2, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 4, annualBreakdown: [{ year: 2026, cash: 4 }, { year: 2027, cash: 4 }] } },
      { num: 6, name: 'Joey Fagan', pos: 'QB', ovr: 68, arch: 'Mobile Passer', role: 'Practice Squad Callup', age: 24, experience_years: 1, college: 'UConn', height: 74, weight: 215, spd: 78, awr: 68, thp: 80, tha: 72, contract: { totalValue: 1.2, incentiveCap: 1.3, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.1, annualBreakdown: [{ year: 2026, cash: 1.0 }] } },
      { num: 14, name: 'Kellen Slade', pos: 'QB', ovr: 70, arch: 'Pocket Passer', role: 'Third String', age: 26, experience_years: 3, college: 'USC', height: 75, weight: 215, spd: 70, awr: 74, thp: 82, tha: 76, contract: { totalValue: 2.5, incentiveCap: 2.7, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.5, annualBreakdown: [{ year: 2026, cash: 1.5 }] } },
      { num: 22, name: 'Derek Harper', pos: 'RB', ovr: 90, arch: 'Power', role: 'Feature Back', age: 32, experience_years: 10, college: 'Alabama', height: 75, weight: 247, draftRound: 2, draftYear: 2016, draftTeam: 'TEN', spd: 86, acc: 82, str: 96, cat: 68, awr: 86, sta: 88, inj: 86, tend: ['break_tackles','home_run_hitter'], contract: { totalValue: 16, incentiveCap: 18, yearsRemaining: 2, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 8, annualBreakdown: [{ year: 2026, cash: 8 }, { year: 2027, cash: 8 }] } },
      { num: 33, name: 'Justin Hale', pos: 'RB', ovr: 78, arch: 'Receiving', role: 'Change of Pace', age: 28, experience_years: 6, college: 'Oklahoma State', height: 70, weight: 200, spd: 90, agi: 90, cat: 80, awr: 80, tend: ['pass_catcher','cutback'], contract: { totalValue: 6, incentiveCap: 6.5, yearsRemaining: 2, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 2, annualBreakdown: [{ year: 2026, cash: 3 }, { year: 2027, cash: 3 }] } },
      { num: 35, name: 'Adam Rand', pos: 'RB', ovr: 72, arch: 'Power', role: 'Depth Back', age: 23, experience_years: 1, college: 'Auburn', height: 73, weight: 220, spd: 86, str: 82, awr: 72, tend: ['break_tackles'], contract: { totalValue: 2.8, incentiveCap: 3.0, yearsRemaining: 3, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.4, annualBreakdown: [{ year: 2026, cash: 0.9 }, { year: 2027, cash: 1.0 }] } },
      { num: 4, name: 'Zane Foster', pos: 'WR', ovr: 87, arch: 'Route Technician', role: 'WR1', age: 25, experience_years: 3, college: 'Boston College', height: 69, weight: 182, spd: 92, agi: 94, cat: 86, rte: 88, awr: 84, tend: ['yac_threat','crisp_routes'], contract: { totalValue: 72, incentiveCap: 78, yearsRemaining: 4, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 36, annualBreakdown: [{ year: 2026, cash: 16 }, { year: 2027, cash: 18 }, { year: 2028, cash: 19 }] } },
      { num: 81, name: 'Devon Walker', pos: 'WR', ovr: 74, arch: 'Deep Threat', role: 'Outside Depth', age: 24, experience_years: 2, college: 'North Carolina', height: 74, weight: 195, spd: 90, cat: 78, rte: 76, awr: 74, tend: ['deep_threat'], contract: { totalValue: 4.2, incentiveCap: 4.5, yearsRemaining: 2, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.8, annualBreakdown: [{ year: 2026, cash: 1.4 }, { year: 2027, cash: 1.5 }] } },
      { num: 12, name: 'Rashad Bates', pos: 'WR', ovr: 80, arch: 'Route Technician', role: 'WR2', age: 26, experience_years: 5, college: 'Minnesota', height: 72, weight: 210, spd: 86, cat: 86, rte: 86, awr: 82, tend: ['crisp_routes','contested_catch'], contract: { totalValue: 32, incentiveCap: 34, yearsRemaining: 3, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 16, annualBreakdown: [{ year: 2026, cash: 10 }, { year: 2027, cash: 11 }, { year: 2028, cash: 11 }] } },
      { num: 83, name: 'LaJuan West', pos: 'WR', ovr: 72, arch: 'Slot', role: 'Slot Depth', age: 23, experience_years: 1, college: 'Florida Atlantic', height: 70, weight: 185, spd: 90, agi: 92, cat: 78, rte: 76, awr: 72, tend: ['yac_threat','loves_short_shots'], contract: { totalValue: 2.6, incentiveCap: 2.8, yearsRemaining: 3, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.3, annualBreakdown: [{ year: 2026, cash: 0.85 }] } },
      { num: 18, name: 'Jacob Lane', pos: 'WR', ovr: 73, arch: 'Deep Threat', role: 'Rookie Outside', age: 22, experience_years: 0, college: 'USC', height: 76, weight: 205, spd: 90, cat: 78, rte: 74, awr: 70, tend: ['deep_threat'], contract: { totalValue: 5.1, incentiveCap: 5.4, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 1.2, annualBreakdown: [{ year: 2026, cash: 1.1 }] } },
      { num: 15, name: 'Eli Sargent', pos: 'WR', ovr: 71, arch: 'Possession', role: 'Depth Receiver', age: 22, experience_years: 0, college: 'Indiana', height: 74, weight: 200, spd: 86, cat: 78, rte: 74, awr: 70, tend: ['crisp_routes'], contract: { totalValue: 4.4, incentiveCap: 4.6, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.6, annualBreakdown: [{ year: 2026, cash: 0.95 }] } },
      { num: 89, name: 'Marcus Andrews', pos: 'TE', ovr: 90, arch: 'Receiving', role: 'Starting TE', age: 30, experience_years: 8, college: 'Oklahoma', height: 77, weight: 247, spd: 80, str: 78, cat: 92, rte: 90, awr: 90, tend: ['red_zone_target','crisp_routes'], contract: { totalValue: 42, incentiveCap: 45, yearsRemaining: 3, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 20, annualBreakdown: [{ year: 2026, cash: 14 }, { year: 2027, cash: 14 }, { year: 2028, cash: 14 }] } },
      { num: 86, name: 'Josh Cuesta', pos: 'TE', ovr: 74, arch: 'Blocking', role: 'Inline TE', age: 25, experience_years: 2, college: 'Florida', height: 76, weight: 255, spd: 76, str: 84, blk: 78, awr: 74, contract: { totalValue: 3.2, incentiveCap: 3.4, yearsRemaining: 2, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.5, annualBreakdown: [{ year: 2026, cash: 1.2 }] } },
      { num: 87, name: 'Matt Hibbs', pos: 'TE', ovr: 70, arch: 'Blocking', role: 'Depth TE', age: 24, experience_years: 1, college: 'Penn State', height: 76, weight: 250, spd: 74, str: 82, blk: 74, awr: 70, contract: { totalValue: 1.8, incentiveCap: 1.9, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.1, annualBreakdown: [{ year: 2026, cash: 0.9 }] } },
      { num: 79, name: 'Ron Stanton', pos: 'LT', ovr: 84, arch: 'Pass Protector', role: 'Starting LT', age: 32, experience_years: 10, college: 'Notre Dame', height: 78, weight: 315, str: 88, awr: 86, blk: 86, pbp: 87, tend: ['anchor'], contract: { totalValue: 60, incentiveCap: 64, yearsRemaining: 3, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 28, annualBreakdown: [{ year: 2026, cash: 18 }, { year: 2027, cash: 19 }, { year: 2028, cash: 20 }] } },
      { num: 72, name: 'Carson Vince', pos: 'LT', ovr: 72, arch: 'Pass Protector', role: 'Swing Tackle', age: 23, experience_years: 1, college: 'Alabama', height: 77, weight: 310, str: 84, awr: 70, blk: 72, contract: { totalValue: 3.6, incentiveCap: 3.8, yearsRemaining: 3, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.4, annualBreakdown: [{ year: 2026, cash: 1.0 }] } },
      { num: 70, name: 'John Simmons', pos: 'LG', ovr: 78, arch: 'Run Blocker', role: 'Starting LG', age: 28, experience_years: 6, college: 'Clemson', height: 76, weight: 330, str: 90, awr: 78, blk: 80, rbp: 82, contract: { totalValue: 18, incentiveCap: 19, yearsRemaining: 3, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 8, annualBreakdown: [{ year: 2026, cash: 6 }, { year: 2027, cash: 6 }] } },
      { num: 62, name: 'Ryan Neuman', pos: 'LG', ovr: 72, arch: 'Athletic', role: 'Interior Flex', age: 25, experience_years: 2, college: 'Appalachian State', height: 75, weight: 305, str: 84, awr: 74, blk: 74, contract: { totalValue: 4.5, incentiveCap: 4.8, yearsRemaining: 2, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.0, annualBreakdown: [{ year: 2026, cash: 1.8 }] } },
      { num: 65, name: 'Cam Jurgen', pos: 'C', ovr: 86, arch: 'Athletic', role: 'Starting C', age: 27, experience_years: 5, college: 'Nebraska', height: 75, weight: 303, str: 86, agi: 84, awr: 88, blk: 86, tend: ['reach_block','pull'], contract: { totalValue: 36, incentiveCap: 38, yearsRemaining: 4, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 18, annualBreakdown: [{ year: 2026, cash: 8 }, { year: 2027, cash: 9 }, { year: 2028, cash: 9 }] } },
      { num: 63, name: 'Ola Ione', pos: 'C', ovr: 74, arch: 'Run Blocker', role: 'Interior Depth', age: 26, experience_years: 3, college: 'Idaho', height: 75, weight: 325, str: 88, awr: 74, blk: 76, contract: { totalValue: 5.2, incentiveCap: 5.5, yearsRemaining: 2, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.2, annualBreakdown: [{ year: 2026, cash: 2.0 }] } },
      { num: 67, name: 'Ola Ione', pos: 'RG', ovr: 74, arch: 'Run Blocker', role: 'Starting RG', age: 26, experience_years: 3, college: 'Idaho', height: 75, weight: 325, str: 88, awr: 74, blk: 76, contract: { totalValue: 5.2, incentiveCap: 5.5, yearsRemaining: 2, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.2, annualBreakdown: [{ year: 2026, cash: 2.0 }] } },
      { num: 64, name: 'Emery Jones', pos: 'RG', ovr: 71, arch: 'Run Blocker', role: 'Rookie Guard', age: 22, experience_years: 0, college: 'LSU', height: 77, weight: 320, str: 86, awr: 68, blk: 72, contract: { totalValue: 4.8, incentiveCap: 5.0, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.6, annualBreakdown: [{ year: 2026, cash: 1.0 }] } },
      { num: 74, name: 'Roger Rosen', pos: 'RT', ovr: 78, arch: 'Pass Protector', role: 'Starting RT', age: 24, experience_years: 2, college: 'Washington', height: 77, weight: 310, str: 84, agi: 80, awr: 76, blk: 78, contract: { totalValue: 8.4, incentiveCap: 9.0, yearsRemaining: 3, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 2.5, annualBreakdown: [{ year: 2026, cash: 2.2 }, { year: 2027, cash: 2.6 }] } },
      { num: 71, name: 'Chuma Edge', pos: 'RT', ovr: 72, arch: 'Pass Protector', role: 'Tackle Depth', age: 29, experience_years: 7, college: 'USC', height: 78, weight: 310, str: 84, awr: 74, blk: 74, contract: { totalValue: 3.0, incentiveCap: 3.2, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.5, annualBreakdown: [{ year: 2026, cash: 1.5 }] } },
      { num: 92, name: 'Nnamdi Mason', pos: 'DE', ovr: 88, arch: 'Pass Rusher', role: 'LDE', age: 28, experience_years: 6, spd: 84, str: 88, psr: 90, awr: 84, tend: ['gap_shoot','bull_rush'], contract: { totalValue: 48, incentiveCap: 52, yearsRemaining: 3, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 24, annualBreakdown: [{ year: 2026, cash: 16 }] } },
      { num: 95, name: 'Aeneas Peters', pos: 'DE', ovr: 72, arch: 'Pass Rusher', role: 'LDE Depth', age: 24, experience_years: 1, spd: 82, str: 78, psr: 74, awr: 70, contract: { totalValue: 2.4, incentiveCap: 2.6, yearsRemaining: 2, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.3, annualBreakdown: [{ year: 2026, cash: 1.0 }] } },
      { num: 98, name: 'Travis James', pos: 'DT', ovr: 82, arch: 'Run Stopper', role: 'NT', age: 26, experience_years: 4, str: 94, tak: 86, awr: 80, tend: ['two_gap','anchor'], contract: { totalValue: 20, incentiveCap: 22, yearsRemaining: 3, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 8, annualBreakdown: [{ year: 2026, cash: 7 }] } },
      { num: 97, name: 'John Jennings', pos: 'DT', ovr: 74, arch: 'Run Stopper', role: 'NT Depth', age: 36, experience_years: 13, str: 90, tak: 80, awr: 78, contract: { totalValue: 3.5, incentiveCap: 3.8, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.0, annualBreakdown: [{ year: 2026, cash: 2.0 }] } },
      { num: 93, name: 'Calais Carter', pos: 'DE', ovr: 80, arch: 'Run Stopper', role: 'RDE', age: 39, experience_years: 17, str: 90, tak: 84, psr: 78, awr: 88, tend: ['anchor','bull_rush'], contract: { totalValue: 6, incentiveCap: 7, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 2, annualBreakdown: [{ year: 2026, cash: 4 }] } },
      { num: 96, name: 'Brody Washington', pos: 'DE', ovr: 74, arch: 'Run Stopper', role: 'RDE Depth', age: 28, experience_years: 6, str: 86, tak: 80, awr: 76, contract: { totalValue: 4.5, incentiveCap: 4.8, yearsRemaining: 2, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.2, annualBreakdown: [{ year: 2026, cash: 2.0 }] } },
      { num: 91, name: 'David Olani', pos: 'DE', ovr: 68, arch: 'Pass Rusher', role: 'RDE Depth', age: 23, experience_years: 0, spd: 80, str: 74, psr: 70, awr: 66, contract: { totalValue: 1.5, incentiveCap: 1.6, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.1, annualBreakdown: [{ year: 2026, cash: 0.85 }] } },
      { num: 45, name: 'Mike Greer', pos: 'OLB', ovr: 74, arch: 'Speed Rusher', role: 'WLB', age: 23, experience_years: 1, spd: 86, tak: 76, psr: 76, awr: 72, contract: { totalValue: 3.2, incentiveCap: 3.4, yearsRemaining: 3, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.5, annualBreakdown: [{ year: 2026, cash: 1.0 }] } },
      { num: 49, name: 'Zion York', pos: 'OLB', ovr: 70, arch: 'Speed Rusher', role: 'WLB Depth', age: 22, experience_years: 0, spd: 84, tak: 72, awr: 68, contract: { totalValue: 2.0, incentiveCap: 2.1, yearsRemaining: 3, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.2, annualBreakdown: [{ year: 2026, cash: 0.8 }] } },
      { num: 41, name: 'Tavius Robins', pos: 'OLB', ovr: 72, arch: 'Run Stopper', role: 'WLB Depth', age: 25, experience_years: 3, spd: 82, tak: 78, awr: 74, contract: { totalValue: 3.0, incentiveCap: 3.2, yearsRemaining: 2, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.6, annualBreakdown: [{ year: 2026, cash: 1.2 }] } },
      { num: 0, name: 'Roquan Steele', pos: 'MLB', ovr: 96, arch: 'Hybrid', role: 'LILB', age: 29, experience_years: 8, spd: 88, str: 84, tak: 96, cov: 88, awr: 96, tend: ['blitz_threat','zone_drop','big_hitter'], contract: { totalValue: 100, incentiveCap: 108, yearsRemaining: 4, expiryYear: 2029, noTradeClause: true, rollingGuarantee: 50, annualBreakdown: [{ year: 2026, cash: 25 }] } },
      { num: 48, name: 'Jay Higgins', pos: 'MLB', ovr: 72, arch: 'Run Stopper', role: 'LILB Depth', age: 23, experience_years: 1, spd: 82, tak: 78, awr: 74, contract: { totalValue: 2.4, incentiveCap: 2.6, yearsRemaining: 3, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.3, annualBreakdown: [{ year: 2026, cash: 0.9 }] } },
      { num: 50, name: 'Trenton Simmons', pos: 'MLB', ovr: 78, arch: 'Hybrid', role: 'RILB', age: 25, experience_years: 3, spd: 86, tak: 82, cov: 78, awr: 78, contract: { totalValue: 8, incentiveCap: 9, yearsRemaining: 2, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 3, annualBreakdown: [{ year: 2026, cash: 4 }] } },
      { num: 40, name: 'Teddy Buchanan', pos: 'MLB', ovr: 72, arch: 'Run Stopper', role: 'RILB Depth', age: 23, experience_years: 1, spd: 84, tak: 76, awr: 72, contract: { totalValue: 2.2, incentiveCap: 2.4, yearsRemaining: 3, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.2, annualBreakdown: [{ year: 2026, cash: 0.85 }] } },
      { num: 91, name: 'Trey Henderson', pos: 'OLB', ovr: 92, arch: 'Pass Rusher', role: 'SLB', age: 31, experience_years: 9, spd: 88, str: 84, psr: 96, awr: 88, tend: ['edge_speed','bull_rush'], contract: { totalValue: 60, incentiveCap: 64, yearsRemaining: 2, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 30, annualBreakdown: [{ year: 2026, cash: 20 }] } },
      { num: 52, name: 'Ethan Burns', pos: 'OLB', ovr: 70, arch: 'Speed Rusher', role: 'SLB Depth', age: 22, experience_years: 0, spd: 84, psr: 72, awr: 68, contract: { totalValue: 1.8, incentiveCap: 1.9, yearsRemaining: 3, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.2, annualBreakdown: [{ year: 2026, cash: 0.75 }] } },
      { num: 2, name: 'Nate Wilkins', pos: 'CB', ovr: 82, arch: 'Man Coverage', role: 'LCB', age: 24, experience_years: 2, spd: 92, cov: 84, awr: 78, tend: ['press_man'], contract: { totalValue: 12, incentiveCap: 13, yearsRemaining: 3, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 4, annualBreakdown: [{ year: 2026, cash: 4 }] } },
      { num: 23, name: 'Chido Awu', pos: 'CB', ovr: 78, arch: 'Hybrid', role: 'LCB Depth', age: 30, experience_years: 8, spd: 86, cov: 82, awr: 80, contract: { totalValue: 8, incentiveCap: 9, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 2, annualBreakdown: [{ year: 2026, cash: 4 }] } },
      { num: 27, name: 'Bilal Kone', pos: 'CB', ovr: 70, arch: 'Hybrid', role: 'LCB Depth', age: 23, experience_years: 1, spd: 88, cov: 72, awr: 68, contract: { totalValue: 2.0, incentiveCap: 2.1, yearsRemaining: 2, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.2, annualBreakdown: [{ year: 2026, cash: 0.9 }] } },
      { num: 21, name: 'Jaylin Hawkins', pos: 'SS', ovr: 78, arch: 'Run Stopper', role: 'SS', age: 28, experience_years: 6, spd: 86, tak: 82, cov: 78, awr: 80, contract: { totalValue: 6, incentiveCap: 6.5, yearsRemaining: 2, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 2, annualBreakdown: [{ year: 2026, cash: 3 }] } },
      { num: 36, name: 'Keondre James', pos: 'SS', ovr: 72, arch: 'Ball Hawk', role: 'SS Depth', age: 24, experience_years: 2, spd: 86, tak: 74, cov: 74, awr: 70, contract: { totalValue: 2.2, incentiveCap: 2.4, yearsRemaining: 2, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.3, annualBreakdown: [{ year: 2026, cash: 1.0 }] } },
      { num: 38, name: 'Jahquez Robins', pos: 'SS', ovr: 68, arch: 'Run Stopper', role: 'SS Depth', age: 23, experience_years: 1, spd: 84, tak: 72, awr: 66, contract: { totalValue: 1.4, incentiveCap: 1.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.1, annualBreakdown: [{ year: 2026, cash: 0.8 }] } },
      { num: 24, name: 'Malaki Stark', pos: 'FS', ovr: 84, arch: 'Ball Hawk', role: 'FS', age: 24, experience_years: 2, spd: 90, cov: 86, awr: 82, tak: 78, tend: ['jump_routes'], contract: { totalValue: 14, incentiveCap: 15, yearsRemaining: 3, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 5, annualBreakdown: [{ year: 2026, cash: 4.5 }] } },
      { num: 26, name: 'Kvon Wallace', pos: 'FS', ovr: 74, arch: 'Hybrid', role: 'FS Depth', age: 28, experience_years: 6, spd: 86, cov: 76, awr: 76, contract: { totalValue: 3.5, incentiveCap: 3.8, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.8, annualBreakdown: [{ year: 2026, cash: 1.8 }] } },
      { num: 44, name: 'Marlon Hunt', pos: 'CB', ovr: 90, arch: 'Hybrid', role: 'RCB', age: 30, experience_years: 8, spd: 88, agi: 90, cov: 92, tak: 80, awr: 92, tend: ['press_man','jump_routes'], contract: { totalValue: 45, incentiveCap: 48, yearsRemaining: 2, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 22, annualBreakdown: [{ year: 2026, cash: 16 }] } },
      { num: 25, name: 'TJ Tampa', pos: 'CB', ovr: 74, arch: 'Man Coverage', role: 'RCB Depth', age: 24, experience_years: 2, spd: 88, cov: 76, awr: 72, contract: { totalValue: 3.0, incentiveCap: 3.2, yearsRemaining: 2, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.5, annualBreakdown: [{ year: 2026, cash: 1.2 }] } },
      { num: 29, name: 'Chandler Rivers', pos: 'CB', ovr: 70, arch: 'Hybrid', role: 'RCB Depth', age: 23, experience_years: 1, spd: 88, cov: 72, awr: 68, contract: { totalValue: 1.8, incentiveCap: 1.9, yearsRemaining: 2, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.2, annualBreakdown: [{ year: 2026, cash: 0.85 }] } },
      { num: 14, name: 'Kyle Hampton', pos: 'FS', ovr: 92, arch: 'Hybrid', role: 'Nickel', age: 25, experience_years: 4, spd: 88, str: 84, tak: 88, cov: 92, awr: 92, tend: ['big_hitter','jump_routes','blitz_threat'], contract: { totalValue: 80, incentiveCap: 86, yearsRemaining: 4, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 40, annualBreakdown: [{ year: 2026, cash: 20 }] } },
      { num: 37, name: 'Keyon Martin', pos: 'CB', ovr: 70, arch: 'Hybrid', role: 'Nickel Depth', age: 23, experience_years: 1, spd: 88, cov: 72, awr: 68, contract: { totalValue: 1.6, incentiveCap: 1.7, yearsRemaining: 2, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.1, annualBreakdown: [{ year: 2026, cash: 0.8 }] } },
      { num: 9, name: 'J. Tucker', pos: 'K', ovr: 96, arch: 'Accuracy', age: 34, experience_years: 12, str: 90, awr: 96, contract: { totalValue: 18, incentiveCap: 20, yearsRemaining: 3, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 8, annualBreakdown: [{ year: 2026, cash: 6 }] } },
      { num: 6, name: 'J. Stout', pos: 'P', ovr: 80, arch: 'Power Leg', age: 26, experience_years: 4, str: 88, awr: 78, contract: { totalValue: 6, incentiveCap: 6.5, yearsRemaining: 2, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 2, annualBreakdown: [{ year: 2026, cash: 3 }] } },
  ]},
  CIN: {
    abbr: 'CIN', team: 'Cincinnati B',
    coaching: { hc: 'Zac Taylor', off: 'Air Raid', def: 'Zone Coverage', fourthDownAggression: 72, tempo: 'Fast', notes: 'Spread-empty looks, Burrow quick game + shot plays' },
    players: [
      // Real Player: Joe Burrow (Extension Secured through 2029 Season Frame)
      { num: 9, name: 'Joey Burton', pos: 'QB', ovr: 96, arch: 'Field General', role: 'Franchise Elite QB', age: 29, birthday: '1996-12-10', college: 'LSU', height: 76, weight: 215, experience_years: 6, clutch_factor: 96, draftYear: 2020, draftTeam: 'CIN', draftRound: 1, draftPick: 1, spd: 74, acc: 81, agi: 80, str: 72, awr: 96, sta: 84, inj: 74, thp: 88, tha: 99, throwOnRun: 88, throwUnderPressure: 95, breakSack: 84, playAction: 92, juke: 65, breakTackle: 55, elusiveness: 68, changeOfDirection: 80, ballCarrying: 76, bsv: 78, skinTone: 3, faceIdx: 2, hairIdx: 1, hairColor: 'brown', tend: ['quick_release', 'pocket_passer', 'aggressive_deep', 'accurate_distributor'], potential: 96, contract: { totalValue: 275.0, incentiveCap: 280.0, yearsRemaining: 4, expiryYear: 2030, noTradeClause: true, rollingGuarantee: 219.01, annualBreakdown: [ { year: 2026, cash: 55.0 }, { year: 2027, cash: 55.0 }, { year: 2028, cash: 55.0 }, { year: 2029, cash: 55.0 } ] }, awards: [ { icon: "🏆", label: "CONFERENCE CHAMPION", desc: "Super Bowl Appearance", year: 2021 } ]
},

// Real Player: Joe Flacco (Veteran Depth Journey Variant Frame)
{ num: 16, name: 'John Fletcher', pos: 'QB', ovr: 76, arch: 'Field General', role: 'Veteran Backup QB', age: 41, birthday: '1985-01-16', college: 'Delaware', height: 78, weight: 245, experience_years: 18, clutch_factor: 85, draftYear: 2008, draftTeam: 'BAL', draftRound: 1, draftPick: 18, spd: 70, acc: 70, agi: 65, str: 76, awr: 80, sta: 82, inj: 85, thp: 82, tha: 84, throwOnRun: 68, throwUnderPressure: 78, breakSack: 62, playAction: 80, juke: 40, breakTackle: 45, ballCarrying: 70, bsv: 68, skinTone: 0, faceIdx: 5, hairIdx: 4, hairColor: 'brown', tend: ['safe_decisions', 'check_down', 'pocket_passer'], potential: 76, contract: { totalValue: 1.5, incentiveCap: 1.8, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.5, annualBreakdown: [ { year: 2026, cash: 1.5 } ] }, awards: [ { icon: "🏆", label: "GRAND IRON MVP", desc: "Super Bowl MVP Honor", year: 2012 } ]
},

// Real Player: Chase Brown (Rookie Contract Scale Assignment Phase)
{ num: 30, name: 'Chaz Brown', pos: 'RB', ovr: 84, arch: 'Elusive', role: 'Starting Running Back', age: 26, birthday: '2000-03-21', college: 'Illinois', height: 70, weight: 215, experience_years: 3, clutch_factor: 82, draftYear: 2023, draftTeam: 'CIN', draftRound: 5, draftPick: 163, spd: 90, acc: 90, agi: 90, str: 80, awr: 80, sta: 84, inj: 80, cat: 80, rte: 74, catchingTraffic: 72, release: 65, jump: 82, juke: 88, breakTackle: 76, stiffArm: 70, elusiveness: 87, changeOfDirection: 90, ballCarrying: 81, bsv: 80, skinTone: 2, faceIdx: 4, hairIdx: 2, hairColor: 'black', tend: ['cutback', 'home_run_hitter', 'pass_catcher'], potential: 87, contract: { totalValue: 4.12, incentiveCap: 4.25, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.28, annualBreakdown: [ { year: 2026, cash: 1.03 } ] }, awards: []
},

// Real Player: Zack Moss (Experienced Rotational Power Element)
{ num: 31, name: 'Zane Meadows', pos: 'RB', ovr: 78, arch: 'Power', role: 'Rotational Power Back', age: 28, birthday: '1997-12-15', college: 'Utah', height: 70, weight: 223, experience_years: 6, clutch_factor: 78, draftYear: 2020, draftTeam: 'BUF', draftRound: 3, draftPick: 86, spd: 84, acc: 86, agi: 82, str: 86, awr: 80, sta: 85, inj: 84, cat: 70, rte: 60, catchingTraffic: 68, juke: 72, breakTackle: 85, stiffArm: 82, elusiveness: 66, changeOfDirection: 80, ballCarrying: 83, bsv: 82, skinTone: 2, faceIdx: 7, hairIdx: 1, hairColor: 'black', tend: ['break_tackles', 'patient_runner'], potential: 78, contract: { totalValue: 8.0, incentiveCap: 8.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 3.2, annualBreakdown: [ { year: 2026, cash: 4.0 } ] }, awards: []
},

// Real Player: Ja'Marr Chase (Franchise Primary Boundary Weapon)
{ num: 1, name: 'Johnny Chase', pos: 'WR', ovr: 96, arch: 'Deep Threat', role: 'Franchise Elite WR', age: 26, birthday: '2000-03-01', college: 'LSU', height: 72, weight: 201, experience_years: 5, clutch_factor: 95, draftYear: 2021, draftTeam: 'CIN', draftRound: 1, draftPick: 5, spd: 96, acc: 94, agi: 94, str: 72, awr: 88, sta: 93, inj: 91, cat: 90, rte: 90, catchingTraffic: 88, spectacularCatch: 96, release: 93, jump: 92, juke: 88, breakTackle: 84, elusiveness: 91, changeOfDirection: 94, ballCarrying: 85, bsv: 82, skinTone: 2, faceIdx: 1, hairIdx: 5, hairColor: 'black', tend: ['deep_threat', 'yac_threat', 'contested_catch', 'loves_deep_shots'], potential: 97, contract: { totalValue: 92.0, incentiveCap: 95.0, yearsRemaining: 2, expiryYear: 2028, noTradeClause: true, rollingGuarantee: 54.0, annualBreakdown: [ { year: 2026, cash: 22.0 }, { year: 2027, cash: 24.0 } ] }, awards: [ { icon: "🏆", label: "OFFENSIVE ROOKIE OF THE YEAR", desc: "Historical Entry", year: 2021 } ]
},

// Real Player: Tee Higgins (Extension Terms Matched Precisely through 2028 Frame)
{ 
  num: 5, 
  name: 'Trenton Hodges', // Smooth generic swap stripping away 'Tee Higgins' parameters
  pos: 'WR', 
  ovr: 88, 
  arch: 'Possession', 
  role: 'Elite Starting WR',
  age: 27, 
  birthday: '1999-01-18', 
  college: 'Clemson',
  height: 76, 
  weight: 219,
  experience_years: 6, 
  clutch_factor: 88, 
  draftYear: 2020,
  draftTeam: 'CIN',
  draftRound: 2,
  draftPick: 33,
  spd: 86, acc: 88, agi: 85, str: 82, awr: 84, sta: 90, inj: 86,
  cat: 90, rte: 84, catchingTraffic: 91, spectacularCatch: 93, release: 82, jump: 94,
  juke: 72, breakTackle: 78, changeOfDirection: 84, ballCarrying: 80, bsv: 78,
  skinTone: 2, faceIdx: 3, hairIdx: 3, hairColor: 'black',
  tend: ['contested_catch', 'red_zone_target', 'loves_medium_shots'],
  potential: 89,
  contract: {
    totalValue: 115.0,
    incentiveCap: 120.0,
    yearsRemaining: 3, // Reflected 4-year deal context with 3 years tracking inside 2026 baseline boundaries
    expiryYear: 2029,
    noTradeClause: false,
    rollingGuarantee: 40.9,
    annualBreakdown: [
      { year: 2026, cash: 28.75 }, { year: 2027, cash: 28.75 }, { year: 2028, cash: 28.75 }
    ]
  },
  awards: []
},
      // Real Player: Andrei Iosivas (High-Upside Boundary Sub-Package Option)
      {
        num: 80,
        name: 'Andrew Ivy', // Clean generic name preserving the initial/pacing
        pos: 'WR',
        ovr: 77,
        arch: 'Deep Threat',
        role: 'Vertical Route Depth',
        age: 26,
        birthday: '1999-10-15',
        college: 'Princeton',
        height: 75, // 6'3"
        weight: 205,
        experience_years: 3,
        clutch_factor: 78,
        draftYear: 2023,
        draftTeam: 'CIN',
        draftRound: 6,
        draftPick: 206,
        spd: 92, acc: 91, agi: 87, str: 68, awr: 79, sta: 87, inj: 88,
        cat: 81, rte: 77, catchingTraffic: 74, spectacularCatch: 84, release: 78, jump: 91,
        juke: 70, elusiveness: 74, changeOfDirection: 85, ballCarrying: 78, bsv: 76,
        skinTone: 1, faceIdx: 4, hairIdx: 2, hairColor: 'black',
        tend: ['deep_threat', 'loves_deep_shots'],
        potential: 82,
        contract: {
          totalValue: 3.71, // Matches requested cap hit breakdown parameters
          incentiveCap: 3.95,
          yearsRemaining: 1, // Final leg of contract running through 2026 season context
          expiryYear: 2026,
          noTradeClause: false,
          rollingGuarantee: 0.0,
          annualBreakdown: [ { year: 2026, cash: 3.71 } ]
        },
        awards: []
      },

      // Real Player: Charlie Jones (Twitchy Return Threat & Inside Slot Asset)
      { num: 15, name: 'Chase Jenkins', pos: 'WR', ovr: 75,
        arch: 'Slot',
        role: 'Slot Receiver Depth / Returner',
        age: 27,
        birthday: '1998-10-29',
        college: 'Purdue',
        height: 71, weight: 188,
        experience_years: 3,
        clutch_factor: 76,
        draftYear: 2023,
        draftTeam: 'CIN',
        draftRound: 4,
        draftPick: 131,
        spd: 90, acc: 92, agi: 91, str: 58, awr: 77, sta: 86, inj: 84,
        cat: 82, rte: 80, catchingTraffic: 72, spectacularCatch: 75, release: 70, jump: 81,
        juke: 83, elusiveness: 85, changeOfDirection: 91, ballCarrying: 76, bsv: 75,
        skinTone: 0, faceIdx: 3, hairIdx: 1, hairColor: 'brown',
        tend: ['loves_short_shots', 'yac_threat'],
        potential: 78,
        contract: {
          totalValue: 1.31, // Formatted strictly per user parameter targets
          incentiveCap: 1.45,
          yearsRemaining: 1, // Final leg of rookie contract running through 2026 season context
          expiryYear: 2026,
          noTradeClause: false,
          rollingGuarantee: 0.0,
          annualBreakdown: [ { year: 2026, cash: 1.31 } ]
        },
        awards: []
      },

      // Real Player: Colbie Young (Big-Bodied Draft Prospect Out of Miami)
      { num: 83, name: 'Carter York', pos: 'WR', ovr: 73, arch: 'Possession', role: 'Rookie WR Depth', age: 23, birthday: '2003-01-20', college: 'Miami', height: 77, weight: 220, experience_years: 0, clutch_factor: 72, draftYear: 2026, draftTeam: 'CIN', draftRound: 6, draftPick: 194, spd: 86, acc: 88, agi: 83, str: 76, awr: 71, sta: 85, inj: 91, cat: 78, rte: 71, catchingTraffic: 80, spectacularCatch: 82, release: 74, jump: 88, juke: 62, breakTackle: 72, elusiveness: 58, changeOfDirection: 78, ballCarrying: 74, bsv: 72, skinTone: 2, faceIdx: 8, hairIdx: 3, hairColor: 'black', tend: ['contested_catch', 'red_zone_target'], potential: 83, contract: { totalValue: 4.32, incentiveCap: 4.5, yearsRemaining: 4, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 0.12, annualBreakdown: [ { year: 2026, cash: 1.08 }, { year: 2027, cash: 1.08 }, { year: 2028, cash: 1.08 }, { year: 2029, cash: 1.08 } ] }, awards: []
      },

      // Real Player: Mitchell Tinsley (Rotational Depth Piece)
      { num: 85, name: 'Marcus Turner', pos: 'WR', ovr: 71, arch: 'Possession', role: 'Reserve Wide Receiver', age: 26, birthday: '1999-11-20', college: 'Penn State', height: 72, weight: 205, experience_years: 3, clutch_factor: 70, draftYear: 2023, draftTeam: 'WAS', draftRound: 7, draftPick: 258, spd: 87, acc: 89, agi: 86, str: 68, awr: 73, sta: 84, inj: 85, cat: 78, rte: 74, catchingTraffic: 75, release: 68, jump: 82, skinTone: 2, faceIdx: 6, hairIdx: 1, hairColor: 'black', tend: ['loves_medium_shots'], potential: 73, contract: { totalValue: 1.07, incentiveCap: 1.2, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.05, annualBreakdown: [ { year: 2026, cash: 1.07 } ] }, awards: []
      },

      // Real Player: Ke'Shawn Williams (Speed Utility Slot Option)
      { num: 16, name: 'Kendrick Weaver', pos: 'WR', ovr: 69, arch: 'Slot', role: 'Reserve Wide Receiver',
        age: 24,
        birthday: '2001-12-05',
        college: 'Wake Forest',
        height: 70, // 5'10"
        weight: 185,
        experience_years: 1,
        clutch_factor: 68,
        draftYear: 2025,
        draftTeam: 'CIN',
        draftRound: 7,
        draftPick: 240,
        spd: 89, acc: 90, agi: 88, str: 55, awr: 68, sta: 82, inj: 88,
        cat: 74, rte: 72, catchingTraffic: 66, release: 72, jump: 80,
        skinTone: 2, faceIdx: 11, hairIdx: 2, hairColor: 'black',
        tend: ['loves_short_shots'],
        potential: 75,
        contract: {
          totalValue: 1.0,
          incentiveCap: 1.1,
          yearsRemaining: 1, // Depth contract structural assignment
          expiryYear: 2027,
          noTradeClause: false,
          rollingGuarantee: 0.0,
          annualBreakdown: [ { year: 2026, cash: 1.0 } ]
        },
        awards: []
      },
      // Real Player: Mike Gesicki (Big Slot Mismatch Element)
{ num: 88, name: 'Marcus Gentry', pos: 'TE', ovr: 83, arch: 'Receiving', role: 'Big Slot Specialist', age: 30, birthday: '1995-10-03',
  college: 'Penn State',
  height: 78, // 6'6"
  weight: 245,
  experience_years: 8,
  clutch_factor: 84,
  draftYear: 2018,
  draftTeam: 'MIA',
  draftRound: 2,
  draftPick: 42,
  spd: 84, acc: 86, agi: 83, str: 75, awr: 84, sta: 88, inj: 86,
  cat: 85, rte: 81, catchingTraffic: 82, spectacularCatch: 88, release: 74, jump: 93,
  juke: 70, breakTackle: 64, elusiveness: 68, changeOfDirection: 80, ballCarrying: 76, bsv: 78,
  blk: 65, leadBlocking: 58, impactBlocking: 66, pbp: 55, rbp: 60, pbf: 58, rbf: 54,
  skinTone: 0, faceIdx: 3, hairIdx: 2, hairColor: 'brown',
  tend: ['Vertical_Threat', 'contested_catch', 'loves_medium_shots'],
  potential: 83,
  contract: {
    totalValue: 22.75,
    incentiveCap: 23.5,
    yearsRemaining: 1, // Signed 3-year deal in 2024; final year is 2026
    expiryYear: 2027,
    noTradeClause: false,
    rollingGuarantee: 12.5,
    annualBreakdown: [ { year: 2026, cash: 7.58 } ]
  },
  awards: []
},

// Real Player: Drew Sample (Inline Blocking Specialist)
{
  num: 89,
  name: 'Drake Sanders', // Custom generic name variation stripping out real name identity
  pos: 'TE',
  ovr: 77,
  arch: 'Blocking',
  role: 'Inline Blocking TE',
  age: 30,
  birthday: '1996-04-16',
  college: 'Washington',
  height: 77, // 6'5"
  weight: 258,
  experience_years: 7,
  clutch_factor: 75,
  draftYear: 2019,
  draftTeam: 'CIN',
  draftRound: 2,
  draftPick: 52,
  spd: 78, acc: 81, agi: 76, str: 84, awr: 81, sta: 90, inj: 88,
  cat: 74, rte: 68, catchingTraffic: 76, spectacularCatch: 65, release: 65, jump: 81,
  juke: 55, breakTackle: 68, ballCarrying: 74, bsv: 75,
  blk: 86, leadBlocking: 84, impactBlocking: 85, pbp: 76, rbp: 85, pbf: 74, rbf: 82,
  skinTone: 0, faceIdx: 5, hairIdx: 1, hairColor: 'brown',
  tend: ['block_tight', 'block_inside', 'loves_short_shots'],
  potential: 77,
  contract: {
    totalValue: 10.5,
    incentiveCap: 11.0,
    yearsRemaining: 1, // Signed 3-year deal in 2024; final year is 2026
    expiryYear: 2027,
    noTradeClause: false,
    rollingGuarantee: 4.5,
    annualBreakdown: [ { year: 2026, cash: 3.5 } ]
  },
  awards: []
},

// Real Player: Orlando Brown Jr. (Elite Starting Left Tackle)
{
  num: 75,
  name: 'Owen Brooks', // Premium generic name matching real-world initials
  pos: 'LT',
  ovr: 88,
  arch: 'Pass Protector',
  role: 'Franchise Left Tackle',
  age: 30,
  birthday: '1996-05-02',
  college: 'Oklahoma',
  height: 80, // 6'8"
  weight: 345,
  experience_years: 8,
  clutch_factor: 87,
  draftYear: 2018,
  draftTeam: 'BAL',
  draftRound: 3,
  draftPick: 83,
  spd: 60, acc: 68, agi: 65, str: 94, awr: 91, sta: 92, inj: 93,
  blk: 89, leadBlocking: 82, impactBlocking: 88, pbp: 92, rbp: 86, pbf: 91, rbf: 82,
  potential: 88,
  contract: {
    totalValue: 38.58, // Total value based on extension context through 2028
    incentiveCap: 40.0,
    yearsRemaining: 3, // Validated through 2026, 2027, and 2028 active roster phases
    expiryYear: 2029,
    noTradeClause: true,
    rollingGuarantee: 24.5,
    annualBreakdown: [ { year: 2026, cash: 19.29 } ] // Custom 2026 cap tracking match
  },
  awards: [ { icon: "🏟️", label: "ALL-IRON SELECTION", desc: "Multi-Year Pro Bowl Anchor", year: 2024 } ]
},

// Real Player: Dylan Fairchild (Breakout Rookie Scale Guard)
{
  num: 62,
  name: 'Devon Foster', 
  pos: 'LG',
  ovr: 78,
  arch: 'Run Blocker',
  role: 'Starting Left Guard',
  age: 23,
  birthday: '2003-03-24',
  college: 'Georgia',
  height: 77, // 6'5"
  weight: 315,
  experience_years: 1, // Second active campaign in 2026 model parameters
  clutch_factor: 78,
  draftYear: 2025,
  draftTeam: 'CIN',
  draftRound: 3,
  draftPick: 92,
  spd: 66, acc: 72, agi: 70, str: 90, awr: 80, sta: 89, inj: 91,
  blk: 79, leadBlocking: 84, impactBlocking: 83, pbp: 76, rbp: 82, pbf: 74, rbf: 80,
  potential: 88,
  contract: {
    totalValue: 4.48,
    incentiveCap: 4.8,
    yearsRemaining: 3, // Tracks completely through the 2028 deployment phase
    expiryYear: 2029,
    noTradeClause: false,
    rollingGuarantee: 1.12,
    annualBreakdown: [ { year: 2026, cash: 1.12 } ]
  },
  awards: []
},

// Real Player: Ted Karras (Veteran Starting Center Core)
{
  num: 64,
  name: 'Thad Kendrick', 
  pos: 'C',
  ovr: 82,
  arch: 'Pass Protector',
  role: 'Starting Center',
  age: 33,
  birthday: '1993-03-15',
  college: 'Illinois',
  height: 76, // 6'4"
  weight: 310,
  experience_years: 10,
  clutch_factor: 86,
  draftYear: 2016,
  draftTeam: 'NE',
  draftRound: 6,
  draftPick: 221,
  spd: 62, acc: 68, agi: 66, str: 88, awr: 89, sta: 91, inj: 92,
  blk: 83, leadBlocking: 78, impactBlocking: 80, pbp: 86, rbp: 80, pbf: 85, rbf: 78,
  potential: 82,
  contract: {
    totalValue: 5.2,
    incentiveCap: 5.6,
    yearsRemaining: 1, // Contract concludes at the end of the 2026 schedule context
    expiryYear: 2027,
    noTradeClause: false,
    rollingGuarantee: 2.1,
    annualBreakdown: [ { year: 2026, cash: 5.2 } ]
  },
  awards: [ { icon: "🏆", label: "WORLD CHAMPION x2", desc: "Super Bowl Titlist", year: 2018 } ]
},

// Real Player: Dalton Risner (Experienced Extensions Guard Anchor)
{ num: 66, name: 'Drake Rigsby', pos: 'RG',
  ovr: 80,
  arch: 'Pass Protector',
  role: 'Starting Right Guard',
  age: 31,
  birthday: '1995-07-13',
  college: 'Kansas State',
  height: 77, // 6'5"
  weight: 312,
  experience_years: 7,
  clutch_factor: 83,
  draftYear: 2019,
  draftTeam: 'DEN',
  draftRound: 2,
  draftPick: 41,
  spd: 61, acc: 68, agi: 67, str: 89, awr: 85, sta: 88, inj: 86,
  blk: 81, leadBlocking: 74, impactBlocking: 78, pbp: 84, rbp: 77, pbf: 83, rbf: 75,
  potential: 80,
  contract: {
    totalValue: 3.25,
    incentiveCap: 3.5,
    yearsRemaining: 1, // Explicitly verified 1-year contract extension parameters
    expiryYear: 2027,
    noTradeClause: false,
    rollingGuarantee: 1.5,
    annualBreakdown: [ { year: 2026, cash: 3.25 } ]
  },
  awards: []
},

// Real Player: Amarius Mims (High-Pedigree Starting Right Tackle)
{ num: 71, name: 'Austin Miller', pos: 'RT', ovr: 83,
  arch: 'Pass Protector',
  role: 'Starting Right Tackle',
  age: 23,
  birthday: '2002-10-14',
  college: 'Georgia',
  height: 80, // 6'8"
  weight: 340,
  experience_years: 2,
  clutch_factor: 80,
  draftYear: 2024,
  draftTeam: 'CIN',
  draftRound: 1,
  draftPick: 18,
  spd: 68, acc: 75, agi: 72, str: 93, awr: 82, sta: 90, inj: 85,
  blk: 84, leadBlocking: 79, impactBlocking: 86, pbp: 88, rbp: 81, pbf: 86, rbf: 79,
  potential: 93,
  contract: {
    totalValue: 16.76,
    incentiveCap: 16.76,
    yearsRemaining: 2, // Retains 2026 and 2027 on standard initial rookie frame allocations
    expiryYear: 2028,
    noTradeClause: false,
    rollingGuarantee: 16.76,
    annualBreakdown: [ { year: 2026, cash: 4.19 } ]
  },
  awards: []
},

// Real Player: Jalen Rivers (Experienced Swing Guard Veteran)
{ num: 70, name: 'Jordan Ross', pos: 'LG', ovr: 75, arch: 'Run Blocker', role: 'Interior Line Reserve',
  age: 23,
  birthday: '2002-09-15',
  college: 'Miami',
  height: 77, // 6'5"
  weight: 330,
  experience_years: 1,
  clutch_factor: 74,
  draftYear: 2025,
  draftTeam: 'CIN',
  draftRound: 4,
  draftPick: 110,
  spd: 63, acc: 69, agi: 65, str: 89, awr: 76, sta: 85, inj: 88,
  blk: 76, leadBlocking: 78, impactBlocking: 75, pbp: 72, rbp: 78, pbf: 70, rbf: 76,
  potential: 82,
  contract: {
    totalValue: 4.4,
    incentiveCap: 4.7,
    yearsRemaining: 3,
    expiryYear: 2029,
    noTradeClause: false,
    rollingGuarantee: 0.6,
    annualBreakdown: [ { year: 2026, cash: 1.2 } ]
  },
  awards: []
},

// Real Player: Brian Parker II (Newly Drafted Developmental Rookie Option)
{ num: 67, name: 'Blake Porter', pos: 'RT', ovr: 71,
  arch: 'Athletic',
  role: 'Offensive Line Prospect',
  age: 22,
  birthday: '2003-11-04',
  college: 'Duke',
  height: 77, // 6'5"
  weight: 310,
  experience_years: 0,
  clutch_factor: 70,
  draftYear: 2026,
  draftTeam: 'CIN',
  draftRound: 5,
  draftPick: 148,
  spd: 65, acc: 72, agi: 71, str: 87, awr: 68, sta: 84, inj: 92,
  blk: 72, leadBlocking: 70, impactBlocking: 73, pbp: 72, rbp: 71, pbf: 74, rbf: 68,
  potential: 84,
  contract: {
    totalValue: 4.24,
    incentiveCap: 4.4,
    yearsRemaining: 4,
    expiryYear: 2030,
    noTradeClause: false,
    rollingGuarantee: 0.22,
    annualBreakdown: [ { year: 2026, cash: 1.01 } ]
  },
  awards: []
},
//Defense     
      // 🌟 position: 'DE' | Starter - Left Side (Real Player: Boye Mafe)
{
  num: 53,
  name: 'Bryce Mays', // Custom generic name matching real initials
  pos: 'LE',
  ovr: 86,
  arch: 'Pass Rusher',
  role: 'Elite Edge Rusher',
  age: 28,
  birthday: '1998-11-30',
  college: 'Minnesota',
  height: 76, // 6'4"
  weight: 255,
  experience_years: 4,
  clutch_factor: 84,
  draftYear: 2022,
  draftTeam: 'SEA',
  draftRound: 2,
  draftPick: 40,
  spd: 87, acc: 91, agi: 86, str: 82, awr: 85, sta: 89, inj: 90,
  pbp: 50, rbp: 62, powerMoves: 86, finesseMoves: 78,
  tak: 78, psr: 88, cov: 35, hitPower: 81, zoneCoverage: 28, manCoverage: 20, press: 10,
  potential: 88,
  contract: {
    totalValue: 60.0,
    incentiveCap: 63.5,
    yearsRemaining: 3, // Signed a 3-year deal in 2026 free agency
    expiryYear: 2029,
    noTradeClause: false,
    rollingGuarantee: 19.0,
    annualBreakdown: [ { year: 2026, cash: 17.0 } ] // Matches requested cap hit
  },
  awards: []
},

// 🌟 position: 'DE' | Starter - Right Side (Real Player: Myles Murphy)
{ num: 99, name: 'Marcus Murphy', pos: 'RE', ovr: 81, arch: 'Pass Rusher', role: 'Starting Edge Defender', age: 24, birthday: '2002-01-03', college: 'Clemson', height: 77, weight: 275, experience_years: 3, clutch_factor: 78, draftYear: 2023, draftTeam: 'CIN', draftRound: 1, draftPick: 28, spd: 84, acc: 89, agi: 81, str: 85, awr: 80, sta: 88, inj: 89, pbp: 58, rbp: 74, powerMoves: 83, finesseMoves: 75, playRecognition: 81, tak: 77, psr: 81, cov: 32, hitPower: 80, zoneCoverage: 22, manCoverage: 15, press: 5, potential: 89, contract: { totalValue: 14.44, incentiveCap: 14.44, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 14.44, annualBreakdown: [ { year: 2026, cash: 3.61 } ] }, awards: []
},

// 🌟 position: 'DE' | 2nd String Backup (Real Player: Cashius Howell)
{ num: 45, name: 'Cassius Howard', pos: 'LE', ovr: 75, arch: 'Speed Rusher', role: 'Pass Rush Depth', age: 23, birthday: '2003-02-14', college: 'Texas A&M', height: 76, weight: 245, experience_years: 1, clutch_factor: 74, draftYear: 2025, draftTeam: 'CIN', draftRound: 2, draftPick: 60, spd: 86, acc: 90, agi: 84, str: 76, awr: 72, sta: 85, inj: 88, pbp: 40, rbp: 52, powerMoves: 72, finesseMoves: 80, playRecognition: 73, tak: 70, psr: 76, cov: 38, hitPower: 74, zoneCoverage: 32, manCoverage: 22, press: 10, potential: 85, contract: { totalValue: 5.2, incentiveCap: 5.5, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 2.1, annualBreakdown: [ { year: 2026, cash: 1.14 } ] },
  awards: []
},

// 🌟 position: 'DE' | 3rd String Backup (Real Player: Cedric Johnson)
{ num: 52, name: 'Cole Jackson', pos: 'RE', ovr: 71, arch: 'Situational Rusher', role: 'Pass Rush Depth', age: 25, birthday: '2001-09-06', college: 'Ole Miss', height: 75, weight: 265, experience_years: 2, clutch_factor: 70, draftYear: 2024, draftTeam: 'CIN', draftRound: 6, draftPick: 214, spd: 81, acc: 85, agi: 78, str: 80, awr: 70, sta: 84, inj: 86, pbp: 48, rbp: 60, powerMoves: 74, finesseMoves: 70, playRecognition: 70, tak: 72, psr: 71, cov: 30, hitPower: 76, potential: 77, contract: { totalValue: 4.1, incentiveCap: 4.3, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.18, annualBreakdown: [ { year: 2026, cash: 1.05 } ] }, awards: []
},


// ── DEFENSIVE TACKLES / INTERIOR DISRUPTORS (DT) ────────────────────────────

// 🌟 position: 'DT' | Starter - Defensive Tackle Anchor (Real Player: Dexter Lawrence II)
{ num: 97, name: 'Devon Lawson', pos: 'DT', ovr: 96, arch: 'Nose Tackle', role: 'Franchise Interior Anchor', age: 28, birthday: '1997-11-12', college: 'Clemson', height: 76, weight: 342, experience_years: 7, clutch_factor: 94, draftYear: 2019, draftTeam: 'NYG', draftRound: 1, draftPick: 17, spd: 65, acc: 78, agi: 70, str: 97, awr: 95, sta: 90, inj: 92, pbp: 86, rbp: 95, powerMoves: 94, finesseMoves: 70, playRecognition: 96, tak: 92, psr: 88, cov: 25, hitPower: 90, zoneCoverage: 18, manCoverage: 10, press: 5, potential: 96, contract: { totalValue: 28.0, incentiveCap: 29.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: true, rollingGuarantee: 10.0, annualBreakdown: [ { year: 2026, cash: 15.33 } ] }, awards: [ { icon: "🏆", label: "ALL-IRON SELECTION", desc: "First-Team All-Pro DT", year: 2024 } ]
},

// 🌟 position: 'DT' | Starter - Defensive Tackle Nose (Real Player: B.J. Hill)
{ num: 92, name: 'Benny Hill', pos: 'DT', ovr: 83,
  arch: 'Run Wall',
  role: 'Interior Run Anchor',
  age: 31,
  birthday: '1995-04-20',
  college: 'NC State',
  height: 75, // 6'3"
  weight: 311,
  experience_years: 8,
  clutch_factor: 83,
  draftYear: 2018,
  draftTeam: 'NYG',
  draftRound: 3,
  draftPick: 69,
  spd: 68, acc: 76, agi: 71, str: 90, awr: 86, sta: 86, inj: 91,
  pbp: 75, rbp: 86, powerMoves: 82, finesseMoves: 72,
  playRecognition: 88, tak: 83, psr: 79, cov: 28, hitPower: 82, zoneCoverage: 20, manCoverage: 12, press: 5,
  potential: 83,
  contract: {
    totalValue: 36.35,
    incentiveCap: 38.0,
    yearsRemaining: 1, // Final tier year of veteran contract agreement
    expiryYear: 2027,
    noTradeClause: false,
    rollingGuarantee: 0.0,
    annualBreakdown: [ { year: 2026, cash: 12.11 } ] // Matches requested cap hit
  },
  awards: []
},

// 🌟 position: 'DT' | 2nd String Rotational DT (Real Player: Jonathan Allen)
{
  num: 93,
  name: 'Jordan Allen', // Altered first name generic setup
  pos: 'DT',
  ovr: 85,
  arch: 'Run Wall',
  role: 'Interior Line Reserve',
  age: 31,
  birthday: '1995-01-16',
  college: 'Alabama',
  height: 75, // 6'3"
  weight: 300,
  experience_years: 9,
  clutch_factor: 85,
  draftYear: 2017,
  draftTeam: 'WAS',
  draftRound: 1,
  draftPick: 17,
  spd: 66, acc: 75, agi: 72, str: 92, awr: 89, sta: 85, inj: 84,
  pbp: 78, rbp: 88, powerMoves: 85, finesseMoves: 74,
  playRecognition: 91, tak: 85, psr: 81, cov: 30, hitPower: 83, zoneCoverage: 22, manCoverage: 15, press: 5,
  potential: 85,
  contract: {
    totalValue: 25.0,
    incentiveCap: 26.5,
    yearsRemaining: 2, // Signed 2-year deal in 2026 free agency
    expiryYear: 2028,
    noTradeClause: false,
    rollingGuarantee: 7.5,
    annualBreakdown: [ { year: 2026, cash: 9.75 } ] // Matches requested cap hit
  },
  awards: [ { icon: "🏟️", label: "PRO BOWL TARGET", desc: "Interior Veteran Leader", year: 2023 } ]
},

// 🌟 position: 'DT' | 2nd String Rotational NT (Real Player: T.J. Slaton Jr.)
{
  num: 91,
  name: 'Tyler Slaton',
  pos: 'DT',
  ovr: 77,
  arch: 'Nose Tackle',
  role: 'Interior Run Wall Depth',
  age: 28,
  birthday: '1997-10-03',
  college: 'Florida',
  height: 76, // 6'4"
  weight: 330,
  experience_years: 5,
  clutch_factor: 75,
  draftYear: 2021,
  draftTeam: 'GB',
  draftRound: 5,
  draftPick: 142,
  spd: 60, acc: 71, agi: 64, str: 91, awr: 78, sta: 82, inj: 88,
  pbp: 68, rbp: 80, powerMoves: 75, finesseMoves: 55,
  playRecognition: 79, tak: 78, psr: 72, hitPower: 82,
  potential: 78,
  contract: {
    totalValue: 2.2,
    incentiveCap: 2.5,
    yearsRemaining: 1, // Cheap veteran-minimum/small scale placeholder
    expiryYear: 2027,
    noTradeClause: false,
    rollingGuarantee: 0.3,
    annualBreakdown: [ { year: 2026, cash: 1.1 } ]
  },
  awards: []
},

// 🌟 position: 'DT' | 3rd String Backup (Real Player: Kris Jenkins Jr.)
{ num: 96, name: 'Christian Jenkins',
  pos: 'DT',
  ovr: 75,
  arch: 'Interior Penetrator',
  role: 'Interior Line Reserve',
  age: 24,
  birthday: '2001-10-10',
  college: 'Michigan',
  height: 75, // 6'3"
  weight: 305,
  experience_years: 2,
  clutch_factor: 73,
  draftYear: 2024,
  draftTeam: 'CIN',
  draftRound: 2,
  draftPick: 49,
  spd: 71, acc: 78, agi: 72, str: 88, awr: 75, sta: 84, inj: 89,
  pbp: 72, rbp: 76, powerMoves: 76, finesseMoves: 70,
  playRecognition: 75, tak: 74, psr: 75, hitPower: 78,
  potential: 84,
  contract: {
    totalValue: 5.8,
    incentiveCap: 6.2,
    yearsRemaining: 2, // Standard low-cost rookie scale
    expiryYear: 2028,
    noTradeClause: false,
    rollingGuarantee: 1.5,
    annualBreakdown: [ { year: 2026, cash: 1.09 } ]
  },
  awards: []
},

// 🌟 position: 'DT' | 3rd String Backup (Real Player: Shemar Stewart)
{ num: 90, name: 'Shane Stewart', pos: 'DT', ovr: 72,
  arch: 'Run Wall',
  role: 'Interior Line Prospect',
  age: 22,
  birthday: '2004-01-14',
  college: 'Texas A&M',
  height: 78, // 6'6"
  weight: 290,
  experience_years: 0,
  clutch_factor: 71,
  draftYear: 2026,
  draftTeam: 'CIN',
  draftRound: 5,
  draftPick: 152,
  spd: 73, acc: 76, agi: 70, str: 87, awr: 68, sta: 82, inj: 91,
  pbp: 64, rbp: 72, powerMoves: 70, finesseMoves: 66,
  playRecognition: 67, tak: 71, psr: 69, hitPower: 75,
  potential: 83,
  contract: {
    totalValue: 4.24,
    incentiveCap: 4.4,
    yearsRemaining: 4,
    expiryYear: 2030,
    noTradeClause: false,
    rollingGuarantee: 0.2,
    annualBreakdown: [ { year: 2026, cash: 1.02 } ] // Fixed scale under $1.1M mark
  },
  awards: []
},
// 🌟 position: 'LB' | Starter (Real Player: Barrett Carter)
{ num: 40, name: 'Bryce Carter', pos: 'LB', ovr: 77, arch: 'Versatile Coverage LB', role: 'Starting Linebacker', age: 23, birthday: '2002-10-23', college: 'Clemson',
  height: 73, // 6'1"
  weight: 230,
  experience_years: 1,
  clutch_factor: 78,
  draftYear: 2025,
  draftTeam: 'CIN',
  draftRound: 2,
  draftPick: 48,
  spd: 86, acc: 88, agi: 85, str: 78, awr: 77, sta: 89, inj: 91,
  playRecognition: 77, tak: 79, psr: 72, cov: 76, hitPower: 80, zoneCoverage: 78, manCoverage: 72, press: 45,
  potential: 87,
  contract: {
    totalValue: 6.2, incentiveCap: 6.5, yearsRemaining: 3, expiryYear: 2029,
    noTradeClause: false, rollingGuarantee: 2.8,
    annualBreakdown: [ { year: 2026, cash: 1.15 } ]
  },
  awards: []
},

// 🌟 position: 'LB' | Starter (Real Player: Demetrius Knight Jr.)
{ num: 48, name: 'Damon Knight', pos: 'LB', ovr: 74, arch: 'Run-Stuffing LB', role: 'Starting Linebacker', age: 24, birthday: '2001-09-18', college: 'Charlotte', height: 74, // 6'2"
  weight: 235,
  experience_years: 1,
  clutch_factor: 72,
  draftYear: 2025,
  draftTeam: 'CIN',
  draftRound: 5,
  draftPick: 148,
  spd: 83, acc: 85, agi: 80, str: 82, awr: 72, sta: 86, inj: 88,
  playRecognition: 74, tak: 78, psr: 68, cov: 65, hitPower: 82, zoneCoverage: 68, manCoverage: 58, press: 35,
  potential: 81,
  contract: {
    totalValue: 4.4, incentiveCap: 4.6, yearsRemaining: 3, expiryYear: 2029,
    noTradeClause: false, rollingGuarantee: 0.4,
    annualBreakdown: [ { year: 2026, cash: 1.05 } ]
  },
  awards: []
},

// 🌟 position: 'LB' | 2nd String Backup (Real Player: Oren Burks)
{ num: 58, name: 'Owen Burks', pos: 'LB', ovr: 75, arch: 'Coverage LB', role: 'Linebacker Depth', age: 31, birthday: '1995-03-21', college: 'Vanderbilt',
  height: 75, // 6'3"
  weight: 233,
  experience_years: 8,
  clutch_factor: 74,
  draftYear: 2018,
  draftTeam: 'GB',
  draftRound: 3,
  draftPick: 88,
  spd: 84, acc: 86, agi: 82, str: 76, awr: 81, sta: 85, inj: 82,
  playRecognition: 80, tak: 74, psr: 64, cov: 73, hitPower: 75, zoneCoverage: 74, manCoverage: 68, press: 40,
  potential: 75,
  contract: {
    totalValue: 1.2, incentiveCap: 1.3, yearsRemaining: 1, expiryYear: 2027,
    noTradeClause: false, rollingGuarantee: 0.2,
    annualBreakdown: [ { year: 2026, cash: 1.2 } ]
  },
  awards: []
},

// 🌟 position: 'LB' | 2nd String Backup (Real Player: Joe Giles-Harris)
{ num: 44, name: 'Jordan Giles', pos: 'LB',
  ovr: 72,
  arch: 'Run-Stuffing LB',
  role: 'Linebacker Depth',
  age: 29,
  birthday: '1997-04-01',
  college: 'Duke',
  height: 74, // 6'2"
  weight: 234,
  experience_years: 5,
  clutch_factor: 70,
  draftYear: 2019,
  draftTeam: 'JAX',
  draftRound: 7,
  draftPick: 257,
  spd: 80, acc: 82, agi: 78, str: 80, awr: 76, sta: 84, inj: 86,
  playRecognition: 75, tak: 76, psr: 62, cov: 60, hitPower: 78, zoneCoverage: 62, manCoverage: 52, press: 30,
  potential: 72,
  contract: {
    totalValue: 1.1, incentiveCap: 1.2, yearsRemaining: 1, expiryYear: 2027,
    noTradeClause: false, rollingGuarantee: 0.1,
    annualBreakdown: [ { year: 2026, cash: 1.1 } ]
  },
  awards: []
},

// 🌟 position: 'LB' | 3rd String Backup (Real Player: Shaka Heyward)
{ num: 50,
  name: 'Shane Heyward',
  pos: 'LB',
  ovr: 70,
  arch: 'Run Stuffer',
  role: 'Linebacker Depth',
  age: 26,
  birthday: '2000-05-12',
  college: 'Duke',
  height: 75, // 6'3"
  weight: 235,
  experience_years: 2,
  clutch_factor: 68,
  draftYear: 2023,
  draftTeam: 'CIN',
  draftRound: 7,
  draftPick: 261,
  spd: 81, acc: 83, agi: 79, str: 78, awr: 71, sta: 82, inj: 88,
  playRecognition: 70, tak: 72, psr: 60, cov: 58, hitPower: 76, zoneCoverage: 60, manCoverage: 48, press: 30,
  potential: 76,
  contract: {
    totalValue: 1.05, incentiveCap: 1.15, yearsRemaining: 1, expiryYear: 2027,
    noTradeClause: false, rollingGuarantee: 0.0,
    annualBreakdown: [ { year: 2026, cash: 1.05 } ]
  },
  awards: []
},


// ── CORNERBACKS (CB) ────────────────────────────────────────────────────────

// 🌟 position: 'CB' | Starter (Real Player: Daxton Hill)
{
  num: 23,
  name: 'Devon Hill',
  pos: 'CB',
  ovr: 84,
  arch: 'Man Coverage Corner',
  role: 'Primary Cornerback',
  age: 25,
  birthday: '2000-09-29',
  college: 'Michigan',
  height: 72, // 6'0"
  weight: 192,
  experience_years: 4,
  clutch_factor: 85,
  draftYear: 2022,
  draftTeam: 'CIN',
  draftRound: 1,
  draftPick: 31,
  spd: 94, acc: 93, agi: 92, str: 66, awr: 85, sta: 92, inj: 88,
  cat: 78, rte: 35, spectacularCatch: 72, jump: 88, changeOfDirection: 92, playRecognition: 84, bsv: 72,
  tak: 70, psr: 10, cov: 85, hitPower: 64, zoneCoverage: 82, manCoverage: 86, press: 84,
  potential: 89,
  contract: {
    totalValue: 12.68, incentiveCap: 12.68, yearsRemaining: 1, expiryYear: 2027, // 5th-Year Option
    noTradeClause: false, rollingGuarantee: 12.68,
    annualBreakdown: [ { year: 2026, cash: 12.68 } ]
  },
  awards: []
},

// 🌟 position: 'CB' | Starter (Real Player: DJ Turner II)
{ num: 20,
  name: 'Dorian Turner',
  pos: 'CB',
  ovr: 81,
  arch: 'Man Coverage Corner',
  role: 'Starting Boundary CB',
  age: 25,
  birthday: '2000-11-09',
  college: 'Michigan',
  height: 71, // 5'11"
  weight: 188,
  experience_years: 3,
  clutch_factor: 78,
  draftYear: 2023,
  draftTeam: 'CIN',
  draftRound: 2,
  draftPick: 60,
  spd: 95, acc: 94, agi: 91, str: 62, awr: 80, sta: 90, inj: 87,
  cat: 72, rte: 30, spectacularCatch: 68, jump: 85, changeOfDirection: 90, playRecognition: 79, bsv: 68,
  tak: 65, psr: 10, cov: 81, hitPower: 58, zoneCoverage: 78, manCoverage: 83, press: 80,
  potential: 86,
  contract: {
    totalValue: 5.4, incentiveCap: 5.8, yearsRemaining: 1, expiryYear: 2027,
    noTradeClause: false, rollingGuarantee: 1.38,
    annualBreakdown: [ { year: 2026, cash: 1.38 } ]
  },
  awards: []
},

// 🌟 position: 'CB' | 2nd String Backup (Real Player: Tacario Davis)
{ num: 24, name: 'Trevor Davis',
  pos: 'CB',
  ovr: 76,
  arch: 'Physical Boundary Back',
  role: 'Nickel CB Rotation',
  age: 22,
  birthday: '2004-03-12',
  college: 'Arizona',
  height: 76, // 6'4"
  weight: 195,
  experience_years: 0,
  clutch_factor: 74,
  draftYear: 2026,
  draftTeam: 'CIN',
  draftRound: 3,
  draftPick: 80,
  spd: 91, acc: 92, agi: 88, str: 70, awr: 70, sta: 87, inj: 92,
  cat: 70, rte: 25, spectacularCatch: 74, jump: 90, changeOfDirection: 86, playRecognition: 70, bsv: 65,
  tak: 68, psr: 10, cov: 76, hitPower: 65, zoneCoverage: 74, manCoverage: 77, press: 78,
  potential: 88,
  contract: {
    totalValue: 4.6, incentiveCap: 4.9, yearsRemaining: 4, expiryYear: 2030,
    noTradeClause: false, rollingGuarantee: 1.15,
    annualBreakdown: [ { year: 2026, cash: 1.15 } ]
  },
  awards: []
},

// 🌟 position: 'CB' | 2nd String Backup (Real Player: Ja'Sir Taylor)
{ num: 29, name: 'Jason Taylor',
  pos: 'CB',
  ovr: 74,
  arch: 'Zone Coverer',
  role: 'Cornerback Depth',
  age: 27,
  birthday: '1999-01-08',
  college: 'Wake Forest',
  height: 70, // 5'10"
  weight: 185,
  experience_years: 4,
  clutch_factor: 72,
  draftYear: 2022,
  draftTeam: 'LAC',
  draftRound: 6,
  draftPick: 214,
  spd: 90, acc: 91, agi: 89, str: 60, awr: 75, sta: 86, inj: 85,
  cat: 68, changeOfDirection: 88, playRecognition: 75,
  tak: 62, psr: 10, cov: 74, hitPower: 52, zoneCoverage: 76, manCoverage: 71, press: 68,
  potential: 76,
  contract: {
    totalValue: 1.08, incentiveCap: 1.15, yearsRemaining: 1, expiryYear: 2027,
    noTradeClause: false, rollingGuarantee: 0.0,
    annualBreakdown: [ { year: 2026, cash: 1.08 } ]
  },
  awards: []
},

// 🌟 position: 'CB' | 3rd String Depth (Real Player: Jalen Davis)
{ num: 35, name: 'Jared Davis',
  pos: 'CB',
  ovr: 72,
  arch: 'Zone Coverer',
  role: 'Reserve Cornerback',
  age: 29,
  birthday: '1996-02-02',
  college: 'Utah State',
  height: 70, // 5'10"
  weight: 185,
  experience_years: 6,
  clutch_factor: 70,
  draftYear: 2018,
  draftTeam: 'MIA',
  draftRound: 7,
  draftPick: 256,
  spd: 88, acc: 89, agi: 87, str: 58, awr: 74, sta: 84, inj: 89,
  playRecognition: 73, tak: 60, cov: 71, zoneCoverage: 73, manCoverage: 68,
  potential: 72,
  contract: {
    totalValue: 1.05, incentiveCap: 1.15, yearsRemaining: 1, expiryYear: 2027,
    noTradeClause: false, rollingGuarantee: 0.0,
    annualBreakdown: [ { year: 2026, cash: 1.05 } ]
  },
  awards: []
},

// 🌟 position: 'CB' | 3rd String Depth (Real Player: DJ Ivey)
{ num: 38, name: 'Donovan Ivey',
  pos: 'CB',
  ovr: 70,
  arch: 'Man Specialist',
  role: 'Reserve Cornerback',
  age: 26,
  birthday: '2000-02-25',
  college: 'Miami',
  height: 73, // 6'1"
  weight: 192,
  experience_years: 3,
  clutch_factor: 68,
  draftYear: 2023,
  draftTeam: 'CIN',
  draftRound: 7,
  draftPick: 246,
  spd: 89, acc: 90, agi: 86, str: 64, awr: 70, sta: 83, inj: 82,
  playRecognition: 68, tak: 63, cov: 69, zoneCoverage: 67, manCoverage: 72, press: 73,
  potential: 74,
  contract: {
    totalValue: 0.98, incentiveCap: 1.05, yearsRemaining: 1, expiryYear: 2027,
    noTradeClause: false, rollingGuarantee: 0.0,
    annualBreakdown: [ { year: 2026, cash: 0.98 } ]
  },
  awards: []
},
// 🌟 position: 'S' | Starter (Real Player: Bryan Cook)
{
  num: 22,
  name: 'Brayden Cook',
  pos: 'SS',
  ovr: 83,
  arch: 'Run-Stuffing Safety',
  role: 'Starting Strong Safety',
  age: 26,
  birthday: '1999-09-07',
  college: 'Cincinnati',
  height: 73, // 6'1"
  weight: 206,
  experience_years: 4,
  clutch_factor: 82,
  draftYear: 2022,
  draftTeam: 'KC',
  draftRound: 2,
  draftPick: 62,spd: 88, acc: 90, agi: 87, str: 74, awr: 84, sta: 91, inj: 89,cat: 74, spectacularCatch: 66, jump: 85, playRecognition: 85,tak: 82, psr: 15, cov: 81, hitPower: 84, zoneCoverage: 80, manCoverage: 74, press: 62,potential: 86,contract: {totalValue: 10.5, incentiveCap: 11.5, yearsRemaining: 2, expiryYear: 2028,noTradeClause: false, rollingGuarantee: 4.5,annualBreakdown: [ { year: 2026, cash: 3.2 } ]},awards: [ { icon: "🏆", label: "WORLD CHAMPION x2", desc: "Super Bowl Rings", year: 2024 } ]},
      // 🌟 position: 'S' | Starter (Real Player: Jordan Battle)
      {num: 27,name: 'Jared Battle',pos: 'FS',ovr: 82,arch: 'Coverage Safety',role: 'Starting Free Safety',age: 25,birthday: '2000-12-14',college: 'Alabama',height: 73, weight: 206,experience_years: 3,clutch_factor: 80,draftYear: 2023,draftTeam: 'CIN',draftRound: 3,draftPick: 95,spd: 87, acc: 89, agi: 88, str: 72, awr: 83, sta: 90, inj: 90,cat: 76, spectacularCatch: 70, jump: 86, playRecognition: 83,tak: 77, psr: 12, cov: 82, hitPower: 75, zoneCoverage: 84, manCoverage: 75, press: 65,potential: 87,contract: {totalValue: 5.3, incentiveCap: 5.7, yearsRemaining: 1, expiryYear: 2027,noTradeClause: false, rollingGuarantee: 1.2,annualBreakdown: [ { year: 2026, cash: 1.41 } ]},awards: []},
      // 🌟 position: 'S' | 2nd String Backup (Real Player: Kyle Dugger)
      {num: 21,name: 'Kyler Douglas',pos: 'SS',ovr: 81,arch: 'Run-Stuffing Safety',role: 'Safety Safety Depth',age: 30,birthday: '1996-03-22',college: 'Lenoir-Rhyne',height: 74, weight: 222,experience_years: 6,clutch_factor: 83,draftYear: 2020,draftTeam: 'NE',draftRound: 2,draftPick: 37,spd: 87, acc: 88, agi: 85, str: 80, awr: 82, sta: 88, inj: 86,playRecognition: 84, tak: 81, psr: 20, cov: 78, hitPower: 86, zoneCoverage: 76, manCoverage: 72, press: 60,potential: 81,contract: {totalValue: 1.26, incentiveCap: 1.4, yearsRemaining: 1, expiryYear: 2027,noTradeClause: false, rollingGuarantee: 1.26,annualBreakdown: [ { year: 2026, cash: 1.26 } ]},awards: []},
      // 🌟 position: 'S' | 3rd String Depth (Real Player: PJ Jules)
      {num: 31,name: 'Perry Jules',pos: 'FS',ovr: 68,arch: 'Coverage Safety',role: 'Reserve Safety',age: 24,birthday: '2001-10-11',college: 'Southern Illinois',height: 71, weight: 195,experience_years: 2,clutch_factor: 66,draftYear: 2024,draftTeam: 'CIN',draftRound: 7,draftPick: 252,spd: 86, acc: 88, agi: 84, str: 65, awr: 68, sta: 84, inj: 85,playRecognition: 68, tak: 70, cov: 69, zoneCoverage: 71, manCoverage: 62,potential: 73,contract: {totalValue: 0.88, incentiveCap: 0.95, yearsRemaining: 1, expiryYear: 2027,noTradeClause: false, rollingGuarantee: 0.0,annualBreakdown: [ { year: 2026, cash: 0.88 } ]},awards: []},
      { num: 2, name:'E. McPherson',   pos:'K',   ovr:84, age: 29, experience_years: 7, arch:'Power Leg',      str:90, awr:82 },
      { num: 8, name:'B. Robbins',     pos:'P',   ovr:78, age: 29, experience_years: 7, arch:'Directional',    str:84, awr:78 },
    ],
  },
  CLE: {
    abbr: 'CLE', team: 'Cleveland B',
    coaching: { hc: 'Kevin Stefanski', off: 'West Coast', def: 'Hybrid', fourthDownAggression: 74, tempo: 'Average', notes: 'Heavy 12-personnel run game when healthy' },
    players: [
      { num: 12, name: 'Sterling Sanders', pos: 'QB', ovr: 82, arch: 'Gunslinger', role: 'Developing Starting QB', age: 24, birthday: '2002-02-07', college: 'Colorado', height: 74, weight: 212, experience_years: 1, clutch_factor: 84, draftYear: 2025, draftTeam: 'CLE', draftRound: 5, draftPick: 144, spd: 78, acc: 80, agi: 76, str: 68, awr: 88, sta: 86, inj: 88, thp: 90, tha: 86, throwOnRun: 82, throwUnderPressure: 80, breakSack: 74, playAction: 84, skinTone: 2, faceIdx: 3, hairIdx: 2, hairColor: 'black', tend: ['aggressive_deep', 'pocket_passer', 'play_action'], potential: 88, contract: { totalValue: 4.6, incentiveCap: 4.6, yearsRemaining: 3, expiryYear: 2028, noTradeClause: false, fullyGuaranteed: 4.6, rollingGuarantee: 4.6, signingBonus: 0.45, managementCamp: '2025 fifth-round rookie scale. Four-year $4.6M fully guaranteed. Signing bonus $0.45M.', annualBreakdown: [ { year: 2026, cash: 1.05, guaranteedCash: 1.05 }, { year: 2027, cash: 1.16, guaranteedCash: 1.16 }, { year: 2028, cash: 1.27, guaranteedCash: 1.27 } ] }, awards: [] },
      { num: 4, name: 'Dominic Wells', pos: 'QB', ovr: 78, arch: 'Mobile Passer', role: 'Veteran Starting QB', age: 30, birthday: '1995-09-14', college: 'Clemson', height: 74, weight: 223, experience_years: 9, clutch_factor: 76, draftYear: 2017, draftTeam: 'HOU', draftRound: 1, draftPick: 12, spd: 82, acc: 84, agi: 83, str: 72, awr: 76, sta: 80, inj: 68, thp: 90, tha: 78, throwOnRun: 84, throwUnderPressure: 74, breakSack: 80, playAction: 80, juke: 78, breakTackle: 72, elusiveness: 76, ballCarrying: 74, bsv: 70, skinTone: 2, faceIdx: 4, hairIdx: 2, hairColor: 'black', tend: ['scramble_often', 'aggressive_deep', 'throw_on_run'], potential: 78, contract: { totalValue: 230.0, incentiveCap: 230.0, yearsRemaining: 1, expiryYear: 2026, noTradeClause: true, fullyGuaranteed: 230.0, rollingGuarantee: 46.0, signingBonus: 126.4, managementCamp: 'Cash $46M each year 2022-26 (fully paid through 2025; 2026 current). 100% guaranteed $230M. Cut in 2026: $126.4M dead cap. Post-June 1 2027 release splits $86.2M dead into 2027 $34.6M and 2028 $51.6M void years.', annualBreakdown: [ { year: 2026, cash: 46.0, guaranteedCash: 46.0 } ] }, awards: [ { icon: '🏆', label: 'PRO BOWL SELECTION', desc: '2017, 2018, 2020', year: 2020 }, { icon: '🏆', label: 'PRO BOWL SELECTION', desc: 'Second selection', year: 2018 }, { icon: '🏆', label: 'PRO BOWL SELECTION', desc: 'Rookie-year selection', year: 2017 } ] },
      { num: 10, name: 'Quinn Jarvis', pos: 'RB', ovr: 84, arch: 'Power', role: 'Starting Feature Back', age: 22, birthday: '2003-10-29', college: 'Ohio State', height: 71, weight: 221, experience_years: 1, clutch_factor: 82, draftYear: 2025, draftTeam: 'CLE', draftRound: 2, draftPick: 36, spd: 88, acc: 90, agi: 84, str: 86, awr: 78, sta: 88, inj: 86, juke: 80, breakTackle: 88, stiffArm: 84, elusiveness: 76, changeOfDirection: 84, ballCarrying: 86, bsv: 82, cat: 72, rte: 62, skinTone: 2, faceIdx: 6, hairIdx: 1, hairColor: 'black', tend: ['break_tackles', 'patient_runner', 'north_south'], potential: 90, contract: { totalValue: 11.4, incentiveCap: 11.4, yearsRemaining: 3, expiryYear: 2028, noTradeClause: false, fullyGuaranteed: 11.4, rollingGuarantee: 11.4, signingBonus: 4.93, managementCamp: '2025 second-round scale. Four-year $11.4M fully guaranteed.', annualBreakdown: [ { year: 2026, cash: 1.36, guaranteedCash: 1.36 }, { year: 2027, cash: 1.88, guaranteedCash: 1.88 }, { year: 2028, cash: 2.39, guaranteedCash: 2.39 } ] }, awards: [] },
      { num: 25, name: 'Rowan Hayes', pos: 'RB', ovr: 76, arch: 'Power', role: 'Committee Back', age: 24, birthday: '2002-06-08', college: 'South Carolina', height: 72, weight: 217, experience_years: 1, clutch_factor: 74, draftYear: 2025, draftTeam: 'CLE', draftRound: 6, draftPick: 198, spd: 86, acc: 88, agi: 82, str: 82, awr: 72, sta: 84, inj: 84, juke: 76, breakTackle: 80, elusiveness: 74, ballCarrying: 80, bsv: 76, cat: 68, skinTone: 2, faceIdx: 8, hairIdx: 2, hairColor: 'black', tend: ['break_tackles', 'between_tackles'], potential: 82, contract: { totalValue: 4.3, incentiveCap: 4.5, yearsRemaining: 3, expiryYear: 2028, noTradeClause: false, fullyGuaranteed: 0.8, rollingGuarantee: 0.4, signingBonus: 0.22, annualBreakdown: [ { year: 2026, cash: 1.03, guaranteedCash: 0.2 }, { year: 2027, cash: 1.08 }, { year: 2028, cash: 1.15 } ] }, awards: [] },
      { num: 38, name: 'Julian Mack', pos: 'RB', ovr: 74, arch: 'Elusive', role: 'Change-of-Pace Back', age: 25, birthday: '2000-07-30', college: 'Notre Dame', height: 67, weight: 187, experience_years: 3, clutch_factor: 76, draftYear: 2023, draftTeam: 'DEN', draftRound: 7, draftPick: 241, spd: 90, acc: 92, agi: 90, str: 64, awr: 74, sta: 82, inj: 86, juke: 88, breakTackle: 68, elusiveness: 90, changeOfDirection: 91, ballCarrying: 74, bsv: 70, cat: 72, skinTone: 2, faceIdx: 9, hairIdx: 1, hairColor: 'black', tend: ['home_run_hitter', 'pass_catcher', 'cutback'], potential: 76, contract: { totalValue: 3.1, incentiveCap: 3.4, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.6, signingBonus: 0.15, annualBreakdown: [ { year: 2026, cash: 1.2, guaranteedCash: 0.4 } ] }, awards: [] },
      { num: 3, name: 'Jared Jewel', pos: 'WR', ovr: 84, arch: 'Route Technician', role: 'Starting Outside Receiver', age: 27, birthday: '1999-04-17', college: 'Alabama', height: 73, weight: 195, experience_years: 6, clutch_factor: 82, draftYear: 2020, draftTeam: 'DEN', draftRound: 1, draftPick: 15, spd: 90, acc: 91, agi: 90, str: 62, awr: 84, sta: 88, inj: 86, cat: 84, rte: 90, catchingTraffic: 80, spectacularCatch: 82, release: 86, jump: 84, juke: 82, elusiveness: 80, changeOfDirection: 88, ballCarrying: 78, bsv: 74, skinTone: 2, faceIdx: 5, hairIdx: 2, hairColor: 'black', tend: ['crisp_routes', 'yac_threat', 'loves_medium_shots'], potential: 84, contract: { totalValue: 52.5, incentiveCap: 58.0, yearsRemaining: 2, expiryYear: 2027, noTradeClause: false, fullyGuaranteed: 32.0, rollingGuarantee: 17.5, signingBonus: 13.0, annualBreakdown: [ { year: 2026, cash: 17.5, guaranteedCash: 17.5 }, { year: 2027, cash: 19.0, guaranteedCash: 8.0 } ] }, awards: [] },
      { num: 13, name: 'Kane Compton', pos: 'WR', ovr: 76, arch: 'Slot', role: 'Rookie Slot Receiver', age: 22, birthday: '2004-03-11', college: 'NC State', height: 71, weight: 190, experience_years: 0, clutch_factor: 74, draftYear: 2026, draftTeam: 'CLE', draftRound: 3, draftPick: 78, spd: 90, acc: 91, agi: 89, str: 58, awr: 72, sta: 84, inj: 90, cat: 78, rte: 80, catchingTraffic: 72, release: 80, jump: 78, skinTone: 2, faceIdx: 7, hairIdx: 1, hairColor: 'black', tend: ['slot_separator', 'yac_threat'], potential: 84, contract: { totalValue: 6.4, incentiveCap: 6.8, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, fullyGuaranteed: 3.1, signingBonus: 1.4, annualBreakdown: [ { year: 2026, cash: 1.35, guaranteedCash: 1.35 }, { year: 2027, cash: 1.52 }, { year: 2028, cash: 1.68 }, { year: 2029, cash: 1.85 } ] }, awards: [] },
      { num: 9, name: 'Darren Benton', pos: 'WR', ovr: 77, arch: 'Possession', role: 'Boundary Target', age: 23, birthday: '2003-11-27', college: 'Washington', height: 76, weight: 209, experience_years: 0, clutch_factor: 73, draftYear: 2026, draftTeam: 'CLE', draftRound: 4, draftPick: 112, spd: 86, acc: 87, agi: 82, str: 70, awr: 70, sta: 84, inj: 88, cat: 80, rte: 76, catchingTraffic: 78, spectacularCatch: 80, jump: 86, skinTone: 2, faceIdx: 10, hairIdx: 2, hairColor: 'black', tend: ['contested_catch', 'red_zone_target'], potential: 83, contract: { totalValue: 5.2, incentiveCap: 5.5, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, fullyGuaranteed: 1.8, signingBonus: 0.85, annualBreakdown: [ { year: 2026, cash: 1.12, guaranteedCash: 1.12 }, { year: 2027, cash: 1.25 }, { year: 2028, cash: 1.38 }, { year: 2029, cash: 1.45 } ] }, awards: [] },
      { num: 16, name: 'Isaac Briggs', pos: 'WR', ovr: 74, arch: 'Deep Threat', role: 'Vertical Specialist', age: 23, birthday: '2004-03-13', college: 'Texas', height: 71, weight: 180, experience_years: 1, clutch_factor: 72, draftYear: 2025, draftTeam: 'CLE', draftRound: 3, draftPick: 85, spd: 93, acc: 94, agi: 90, str: 54, awr: 70, sta: 82, inj: 84, cat: 74, rte: 76, release: 82, jump: 80, skinTone: 2, faceIdx: 12, hairIdx: 1, hairColor: 'black', tend: ['deep_threat', 'go_route'], potential: 84, contract: { totalValue: 6.1, incentiveCap: 6.4, yearsRemaining: 3, expiryYear: 2028, noTradeClause: false, fullyGuaranteed: 2.4, signingBonus: 1.15, annualBreakdown: [ { year: 2026, cash: 1.28, guaranteedCash: 0.8 }, { year: 2027, cash: 1.45 }, { year: 2028, cash: 1.62 } ] }, awards: [] },
      { num: 15, name: 'Marcus Cole', pos: 'WR', ovr: 72, arch: 'Slot', role: 'YAC Depth Receiver', age: 25, birthday: '2001-09-21', college: 'Western Kentucky', height: 71, weight: 215, experience_years: 2, clutch_factor: 70, draftYear: 2024, draftTeam: 'NYJ', draftRound: 3, draftPick: 65, spd: 90, acc: 91, agi: 86, str: 72, awr: 70, sta: 82, inj: 80, cat: 74, rte: 72, catchingTraffic: 70, juke: 80, elusiveness: 82, ballCarrying: 76, skinTone: 2, faceIdx: 11, hairIdx: 2, hairColor: 'black', tend: ['yac_threat', 'screen_game'], potential: 76, contract: { totalValue: 2.1, incentiveCap: 2.4, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.3, signingBonus: 0.12, annualBreakdown: [ { year: 2026, cash: 1.2 } ] }, awards: [] },
      { num: 18, name: 'Tyson Walsh', pos: 'WR', ovr: 71, arch: 'Possession', role: 'Special Teams Receiver', age: 27, birthday: '1999-05-13', college: 'Oklahoma State', height: 71, weight: 202, experience_years: 5, clutch_factor: 74, draftYear: 2021, draftTeam: 'BAL', draftRound: 4, draftPick: 131, spd: 88, acc: 88, agi: 84, str: 64, awr: 76, sta: 84, inj: 82, cat: 74, rte: 74, catchingTraffic: 72, skinTone: 2, faceIdx: 14, hairIdx: 1, hairColor: 'black', tend: ['special_teams', 'block_in_space'], potential: 71, contract: { totalValue: 2.4, incentiveCap: 2.7, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.4, annualBreakdown: [ { year: 2026, cash: 1.35 } ] }, awards: [] },
      { num: 11, name: 'C. Tillman', pos: 'WR', ovr: 74, age: 24, experience_years: 2, arch: 'Possession', spd: 84, cat: 84, rte: 74 },
      { num: 44, name: 'Harold Famile', pos: 'TE', ovr: 79, arch: 'Receiving', role: 'Starting Tight End', age: 23, birthday: '2004-07-20', college: 'Bowling Green', height: 76, weight: 241, experience_years: 1, clutch_factor: 78, draftYear: 2025, draftTeam: 'CLE', draftRound: 3, draftPick: 67, spd: 82, acc: 84, agi: 78, str: 78, awr: 76, sta: 86, inj: 88, cat: 82, rte: 80, catchingTraffic: 80, spectacularCatch: 78, blk: 72, leadBlocking: 70, impactBlocking: 74, skinTone: 2, faceIdx: 6, hairIdx: 1, hairColor: 'black', tend: ['yac_threat', 'red_zone_target', 'seam_threat'], potential: 86, contract: { totalValue: 6.8, incentiveCap: 7.2, yearsRemaining: 3, expiryYear: 2028, noTradeClause: false, fullyGuaranteed: 3.4, signingBonus: 1.55, annualBreakdown: [ { year: 2026, cash: 1.42, guaranteedCash: 1.42 }, { year: 2027, cash: 1.68 }, { year: 2028, cash: 1.94 } ] }, awards: [] },
      { num:73, name:'J. Wills Jr.',   pos:'LT',  ovr:78, age: 26, experience_years: 4, arch:'Pass Protector', str:84, awr:78 },
      { num:76, name:'J. Bitonio',     pos:'LG',  ovr:90, age: 28, experience_years: 6, arch:'Run Blocker',    str:90, awr:92, tend:['pull_blocker','anchor'] },
      { num:55, name:'E. Pocic',       pos:'C',   ovr:80, age: 26, experience_years: 4, arch:'Pass Protector', str:80, awr:84 },
      { num:78, name:'W. Teller',      pos:'RG',  ovr:88, age: 28, experience_years: 6, arch:'Run Blocker',    str:96, awr:84, tend:['pull_blocker','bull_rush'] },
      { num:79, name:'J. Conklin',     pos:'RT',  ovr:84, age: 25, experience_years: 3, arch:'Pass Protector', str:88, awr:86, tend:['anchor'] },
      { num:99, name:'D. Tomlinson',   pos:'DT',  ovr:78, age: 29, experience_years: 7, arch:'Run Stopper',    str:90, tak:84, tend:['two_gap'] },
      { num:91, name:'M. Smith',       pos:'DT',  ovr:74, age: 26, experience_years: 4, arch:'Pass Rusher',    str:84, psr:80 },
      { num:49, name:'Cole Schweser',  pos:'OLB',  ovr:85, age: 23, experience_years: 1, arch:'Pass Rusher',    spd:84, str:84, psr:88, awr:84,tak:88,},
      { num: 8, name: 'Jerry Verse', pos: 'LE', ovr: 89, arch: 'Pass Rusher', role: 'Franchise Edge Rusher', age: 25, birthday: '2000-11-04', college: 'Florida State', height: 76, weight: 265, experience_years: 2, clutch_factor: 88, draftYear: 2024, draftTeam: 'LAR', draftRound: 1, draftPick: 19, spd: 88, acc: 91, agi: 86, str: 88, awr: 84, sta: 90, inj: 90, psr: 92, tak: 84, powerMoves: 86, finesseMoves: 91, playRecognition: 84, hitPower: 88, zoneCoverage: 28, manCoverage: 22, press: 12, pbp: 62, rbp: 58, skinTone: 2, faceIdx: 8, hairIdx: 2, hairColor: 'black', tend: ['edge_speed', 'finesse_rush', 'bull_rush'], potential: 94, contract: { totalValue: 15.13, incentiveCap: 15.13, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, fullyGuaranteed: 15.13, rollingGuarantee: 5.03, signingBonus: 7.83, managementCamp: '2024 first-round rookie scale. Acquired from LAR in 2026. Four-year $15.13M fully guaranteed. 2026 cash $2.17M. 2027 cash $2.86M. UFA after 2027.', annualBreakdown: [ { year: 2026, cash: 2.17, guaranteedCash: 2.17 }, { year: 2027, cash: 2.86, guaranteedCash: 2.86 } ] }, awards: [ { icon: '🏆', label: 'DEFENSIVE ROOKIE OF THE YEAR', desc: '2024 campaign', year: 2024 }, { icon: '🏆', label: 'PRO BOWL SELECTION', desc: '2024, 2025', year: 2025 }, { icon: '🏆', label: 'PRO BOWL SELECTION', desc: 'Rookie-year selection', year: 2024 } ] },
      { num:90, name:'J. Smith',       pos:'RE',  ovr:88, age: 31, experience_years: 9, arch:'Pass Rusher',    spd:88, str:88, psr:90, awr:84, tend:['edge_speed'] },
      { num:53, name:'J. Owusu-Koramoah',pos:'MLB',ovr:86, age: 29, experience_years: 7,arch:'Hybrid',         spd:90, tak:84, cov:88, awr:84, tend:['zone_drop','blitz_threat'] },
      { num:41, name:'J. Hall',        pos:'OLB', ovr:74, age: 26, experience_years: 4, arch:'Run Stopper',    spd:80, tak:84 },
      { num:24, name:'Donovan Ward ',  pos:'CB',  ovr:84, age: 27, experience_years: 5, arch:'Hybrid',         spd:90, cov:88, awr:82, tend:['press_man'] },
      { num:21, name:'M. Newsome',     pos:'CB',  ovr:78, age: 27, experience_years: 5, arch:'Hybrid',         spd:88, cov:80, awr:78 },
      { num: 33, name:'J. Hawkins',     pos:'FS',  ovr:80, age: 27, experience_years: 5, arch:'Ball Hawk',      spd:86, cov:86, awr:82 },
      { num:23, name:'G. Delpit',      pos:'SS',  ovr:80, age: 29, experience_years: 7, arch:'Hybrid',         spd:84, tak:84, cov:80, awr:82 },
      { num: 7, name:'D. Hopkins',     pos:'K',   ovr:80, age: 29, experience_years: 7, arch:'Accuracy',       str:78, awr:84 },
      { num: 2, name:'C. Gillan',      pos:'P',   ovr:78, age: 30, experience_years: 8, arch:'Power Leg',      str:86, awr:78 },
    ],
  },
  PIT: {
    abbr: 'PIT', team: 'Ironhawks',
    coaching: { hc: 'Mike McCarthy', off: 'Run Heavy', def: 'Blitz Heavy', fourthDownAggression: 70, tempo: 'Average', notes: 'Trench-based identity, exotic pressures from Watt' },
    players: [
      { num: 2, name:'M. Rudolph',      pos:'QB',  ovr:75, age: 28, experience_years: 6, arch:'Field General',  spd:72, awr:84, thp:86, tha:85, sta:80, inj:90, tend:['aggressive_deep','play_action','pocket_passer'] },
      { num: 16, name:'D. Allar',      pos:'QB',  ovr:73, age: 27, experience_years: 5, arch:'Scrambler',      spd:84, agi:80, str:84, awr:74, thp:80, tha:74, tend:['scramble_often','rpo_run'] },
      { num:26, name:'J. Warren',      pos:'RB',  ovr:85, age: 25, experience_years: 3, arch:'Power',          spd:87, acc:89, str:90, cat:82, awr:84, sta:88, inj:84, tend:['break_tackles','patient_runner'] },
      { num:13, name:'R. Dowdle',      pos:'RB',  ovr:84, age: 25, experience_years: 3, arch:'Receiving',      spd:87, cat:88, agi:88, tend:['pass_catcher'] },
      { num:14, name:'D. Metcalf',     pos:'WR',  ovr:90, age: 27, experience_years: 5, arch:'Possession',     spd:90, str:96, cat:88, rte:80, awr:84, tend:['contested_catch','red_zone_target','deep_threat'] },
      { num:11, name:'M. Pittman Jr.', pos:'WR',  ovr:84, age: 28, experience_years: 6, arch:'Possession',     spd:84, str:84, cat:88, rte:80, awr:84, tend:['contested_catch'] },
      { num:13, name:'S. Wilson',      pos:'WR',  ovr:74, age: 25, experience_years: 3, arch:'Possession',     spd:84, cat:80, rte:74 },
      { num:88, name:'P. Freiermuth',  pos:'TE',  ovr:80, age: 28, experience_years: 6, arch:'Receiving',      spd:80, str:80, cat:86, rte:80, awr:84 },
      { num:74, name:'B. Jones',       pos:'LT',  ovr:84, age: 25, experience_years: 3, arch:'Pass Protector', str:88, awr:86, tend:['anchor'] },
      { num:65, name:'I. Seumalo',     pos:'LG',  ovr:78, age: 27, experience_years: 5, arch:'Run Blocker',    str:84, awr:80 },
      { num:67, name:'Z. Frazier',     pos:'C',   ovr:80, age: 26, experience_years: 4, arch:'Pass Protector', str:80, awr:84 },
      { num:79, name:'J. Daniels',     pos:'RG',  ovr:78, age: 26, experience_years: 4, arch:'Run Blocker',    str:84, awr:78 },
      { num:78, name:'T. Jones',       pos:'RT',  ovr:78, age: 28, experience_years: 6, arch:'Pass Protector', str:84, awr:78 },
      { num:97, name:'C. Heyward',     pos:'DT',  ovr:88, age: 31, experience_years: 9, arch:'Run Stopper',    str:92, tak:88, psr:82, awr:96, tend:['two_gap','anchor'] },
      { num:94, name:'L. Ogunjobi',    pos:'DT',  ovr:78, age: 28, experience_years: 6, arch:'Pass Rusher',    str:84, psr:82, tend:['gap_shoot'] },
      { num:90, name:'T. Watt',        pos:'LE',  ovr:99, age: 32, experience_years: 10, arch:'Pass Rusher',    spd:92, str:92, psr:99, tak:90, awr:96, tend:['edge_speed','bull_rush','blitz_threat'] },
      { num:55, name:'A. Highsmith',   pos:'RE',  ovr:84, age: 26, experience_years: 4, arch:'Pass Rusher',    spd:88, str:84, psr:88, tend:['edge_speed'] },
      { num: 6, name:'P. Queen',       pos:'MLB', ovr:84, age: 28, experience_years: 6, arch:'Hybrid',         spd:90, tak:84, cov:86, awr:84, tend:['zone_drop','blitz_threat'] },
      { num:50, name:'C. Roberts',     pos:'OLB', ovr:74, age: 26, experience_years: 4, arch:'Hybrid',         spd:84, tak:80, cov:78 },
      { num:24, name:'J. Porter Jr.',  pos:'CB',  ovr:84, age: 27, experience_years: 5, arch:'Hybrid',         spd:90, cov:86, tak:78, awr:80, tend:['press_man'] },
      { num:25, name:'D. Slay',       pos:'CB',  ovr:82, age: 33, experience_years: 11, arch:'Hybrid',        spd:88, cov:85, awr:88, tak:78, tend:['press_man','jump_routes'] },
      { num:39, name:'M. Fitzpatrick', pos:'FS',  ovr:90, age: 30, experience_years: 8, arch:'Ball Hawk',      spd:88, tak:84, cov:92, awr:96, tend:['jump_routes','zone_drop'] },
      { num:21, name:'D. Killebrew',   pos:'SS',  ovr:74, age: 24, experience_years: 2, arch:'Run Stopper',    spd:80, tak:84, cov:74 },
      { num: 7, name:'C. Boswell',     pos:'K',   ovr:88, age: 31, experience_years: 9, arch:'Accuracy',       str:84, awr:90 },
      { num: 4, name:'C. Waitman',     pos:'P',   ovr:78, age: 27, experience_years: 5, arch:'Power Leg',      str:88, awr:78 },
    ],
  },

  // ════════════════════════ AFC SOUTH ════════════════════════
  HOU: {
    abbr: 'HOU', team: 'Houston T',
    coaching: { hc: 'Xavier Sterling', off: 'Vertical Attack', def: 'Hybrid', fourthDownAggression: 78, tempo: 'Fast', notes: 'Stroud-led downfield passing, defense built on pass rush' },
    players: [

      // ── QUARTERBACKS (QB) ────────────────────────────────────────────────────────

      { num: 7, name: 'Christian Storm', pos: 'QB', ovr: 93, arch: 'Field General', role: 'Franchise Elite QB', age: 24, birthday: '2001-10-03', college: 'Ohio State', height: 75, weight: 218, experience_years: 3, clutch_factor: 94, draftYear: 2023, draftTeam: 'HOU', draftRound: 1, draftPick: 2, spd: 78, acc: 82, agi: 76, str: 72, awr: 91, sta: 94, inj: 91, thp: 91, tha: 95, throwOnRun: 86, throwUnderPressure: 90, breakSack: 78, playAction: 91, skinTone: 2, faceIdx: 1, hairIdx: 3, hairColor: 'black', tend: ['pocket_passer', 'quick_release', 'play_action', 'accurate_distributor'], potential: 96, contract: { totalValue: 36.2, incentiveCap: 36.2, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 36.2, annualBreakdown: [ { year: 2026, cash: 9.05 } ] }, awards: [ { icon: "🏆", label: "OFFENSIVE ROOKIE OF THE YEAR", desc: "Elite First Year Campaign", year: 2023 } ] },
      { num: 10, name: 'Derrick Meadows', pos: 'QB', ovr: 74, arch: 'Pass Protector', role: 'Primary Backup QB', age: 27, birthday: '1998-10-21', college: 'Stanford', height: 76, weight: 225, experience_years: 5, clutch_factor: 75, draftYear: 2021, draftTeam: 'HOU', draftRound: 3, draftPick: 67, spd: 68, acc: 72, agi: 68, str: 68, awr: 77, sta: 84, inj: 86, thp: 85, tha: 78, throwOnRun: 74, throwUnderPressure: 76, breakSack: 66, playAction: 78, skinTone: 0, faceIdx: 3, hairIdx: 1, hairColor: 'brown', tend: ['pocket_passer', 'safe_decisions', 'check_down'], potential: 74, contract: { totalValue: 4.5, incentiveCap: 5.0, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.5, annualBreakdown: [ { year: 2026, cash: 4.5 } ] }, awards: [] },
      { num: 15, name: 'Garrett Mercer', pos: 'QB', ovr: 70, arch: 'Field General', role: 'Rookie Prospect Depth', age: 23, birthday: '2003-03-24', college: 'Florida', height: 75, weight: 218, experience_years: 0, clutch_factor: 70, draftYear: 2026, draftTeam: 'HOU', draftRound: 5, draftPick: 144, spd: 74, acc: 78, agi: 72, str: 65, awr: 68, sta: 82, inj: 88, thp: 84, tha: 77, throwOnRun: 76, throwUnderPressure: 72, breakSack: 70, playAction: 75, skinTone: 0, faceIdx: 5, hairIdx: 2, hairColor: 'light_brown', tend: ['pocket_passer', 'check_down', 'play_action'], potential: 82, contract: { totalValue: 4.2, incentiveCap: 4.4, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.16, annualBreakdown: [ { year: 2026, cash: 1.01 }, { year: 2027, cash: 1.03 } ] }, awards: [] },

      // ── RUNNING BACKS (RB) ───────────────────────────────────────────────────────

      { num: 5, name: 'Devon Moncreif', pos: 'RB', ovr: 86, arch: 'Power Rusher', role: 'Starting Heavy Back', age: 29, birthday: '1997-06-07', college: 'Iowa State', height: 71, weight: 224, experience_years: 6, clutch_factor: 88, draftYear: 2020, draftTeam: 'CHI', draftRound: 3, draftPick: 73, spd: 85, acc: 88, agi: 83, str: 86, awr: 85, sta: 90, inj: 84, juke: 74, breakTackle: 90, stiffArm: 85, elusiveness: 68, changeOfDirection: 81, ballCarrying: 86, bsv: 84, cat: 74, rte: 65, skinTone: 2, faceIdx: 4, hairIdx: 1, hairColor: 'black', tend: ['break_tackles', 'patient_runner'], potential: 86, contract: { totalValue: 24.0, incentiveCap: 26.0, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 10.5, annualBreakdown: [ { year: 2026, cash: 8.0 } ] }, awards: [] },
      { num: 28, name: 'Wesley Matthews', pos: 'RB', ovr: 74, arch: 'Elusive', role: 'Rookie Backup Back', age: 22, birthday: '2004-01-15', college: 'USC', height: 70, weight: 205, experience_years: 0, clutch_factor: 72, draftYear: 2026, draftTeam: 'HOU', draftRound: 4, draftPick: 122, spd: 89, acc: 91, agi: 88, str: 70, awr: 70, sta: 85, inj: 91, juke: 82, breakTackle: 70, elusiveness: 80, changeOfDirection: 87, ballCarrying: 76, bsv: 74, skinTone: 2, faceIdx: 8, hairIdx: 2, hairColor: 'black', tend: ['home_run_hitter', 'cutback'], potential: 84, contract: { totalValue: 4.4, incentiveCap: 4.7, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.4, annualBreakdown: [ { year: 2026, cash: 1.05 }, { year: 2027, cash: 1.12 } ] }, awards: [] },
      { num: 34, name: 'Justin Jakes', pos: 'RB', ovr: 72, arch: 'Receiving', role: 'Change of Pace Depth', age: 24, birthday: '2001-08-18', college: 'Louisville', height: 70, weight: 185, experience_years: 2, clutch_factor: 70, draftYear: 2024, draftTeam: 'HOU', draftRound: 6, draftPick: 205, spd: 88, acc: 89, agi: 86, str: 60, awr: 72, sta: 83, inj: 82, juke: 78, breakTackle: 64, elusiveness: 82, changeOfDirection: 85, ballCarrying: 72, bsv: 70, cat: 76, rte: 70, skinTone: 2, faceIdx: 12, hairIdx: 3, hairColor: 'black', tend: ['pass_catcher', 'cutback'], potential: 76, contract: { totalValue: 4.1, incentiveCap: 4.3, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.15, annualBreakdown: [ { year: 2026, cash: 0.98 }, { year: 2027, cash: 1.02 } ] }, awards: [] },

      // ── WIDE RECEIVERS (WR) ──────────────────────────────────────────────────────

      { num: 12, name: 'Nolan Crawford', pos: 'WR', ovr: 90, arch: 'Possession', role: 'Franchise Elite WR', age: 27, birthday: '1999-03-19', college: 'Michigan', height: 76, weight: 215, experience_years: 5, clutch_factor: 92, draftYear: 2021, draftTeam: 'HOU', draftRound: 3, draftPick: 89, spd: 88, acc: 91, agi: 88, str: 78, awr: 88, sta: 92, inj: 90, cat: 91, rte: 89, catchingTraffic: 92, spectacularCatch: 88, release: 84, jump: 90, juke: 74, breakTackle: 82, elusiveness: 74, changeOfDirection: 85, ballCarrying: 84, bsv: 82, skinTone: 2, faceIdx: 2, hairIdx: 4, hairColor: 'black', tend: ['contested_catch', 'red_zone_target', 'loves_medium_shots'], potential: 91, contract: { totalValue: 72.5, incentiveCap: 75.0, yearsRemaining: 3, expiryYear: 2029, noTradeClause: true, rollingGuarantee: 52.0, annualBreakdown: [ { year: 2026, cash: 24.1 }, { year: 2027, cash: 24.1 } ] }, awards: [ { icon: "🏟️", label: "PRO BOWL TARGET", desc: "Top-Tier Production Threat", year: 2024 } ] },
      { num: 3, name: 'Tyler Dash', pos: 'WR', ovr: 85, arch: 'Deep Threat', role: 'Starting Speed Target', age: 26, birthday: '1999-10-29', college: 'Houston', height: 68, weight: 165, experience_years: 4, clutch_factor: 88, draftYear: 2023, draftTeam: 'HOU', draftRound: 3, draftPick: 69, spd: 95, acc: 96, agi: 93, str: 50, awr: 84, sta: 90, inj: 85, cat: 84, rte: 83, catchingTraffic: 72, spectacularCatch: 85, release: 82, jump: 81, juke: 90, elusiveness: 92, changeOfDirection: 94, ballCarrying: 72, bsv: 70, skinTone: 2, faceIdx: 5, hairIdx: 6, hairColor: 'black', tend: ['deep_threat', 'yac_threat', 'loves_deep_shots'], potential: 88, contract: { totalValue: 5.4, incentiveCap: 5.8, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.4, annualBreakdown: [ { year: 2026, cash: 1.4 } ] }, awards: [] },
      { num: 18, name: 'Julian North', pos: 'WR', ovr: 79, arch: 'Slot', role: 'Starting Inside Target', age: 23, birthday: '2002-11-25', college: 'Iowa State', height: 71, weight: 190, experience_years: 1, clutch_factor: 78, draftYear: 2025, draftTeam: 'HOU', draftRound: 4, draftPick: 114, spd: 90, acc: 92, agi: 91, str: 58, awr: 78, sta: 87, inj: 89, cat: 81, rte: 82, catchingTraffic: 76, spectacularCatch: 78, release: 74, jump: 83, juke: 84, elusiveness: 86, changeOfDirection: 90, ballCarrying: 78, bsv: 76, skinTone: 2, faceIdx: 11, hairIdx: 2, hairColor: 'black', tend: ['loves_short_shots', 'yac_threat', 'crisp_routes'], potential: 86, contract: { totalValue: 4.8, incentiveCap: 5.1, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 0.9, annualBreakdown: [ { year: 2026, cash: 1.15 }, { year: 2027, cash: 1.25 } ] }, awards: [] },
      { num: 81, name: 'Jordan Fletcher', pos: 'WR', ovr: 78, arch: 'Possession', role: 'Rookie WR Target', age: 23, birthday: '2003-01-18', college: 'Clemson', height: 75, weight: 205, experience_years: 0, clutch_factor: 80, draftYear: 2026, draftTeam: 'HOU', draftRound: 3, draftPick: 85, spd: 87, acc: 89, agi: 85, str: 74, awr: 72, sta: 86, inj: 91, cat: 82, rte: 77, catchingTraffic: 81, spectacularCatch: 83, release: 76, jump: 88, skinTone: 2, faceIdx: 6, hairIdx: 1, hairColor: 'black', tend: ['contested_catch', 'loves_medium_shots', 'red_zone_target'], potential: 87, contract: { totalValue: 5.2, incentiveCap: 5.5, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 1.25, annualBreakdown: [ { year: 2026, cash: 1.15 }, { year: 2027, cash: 1.25 }, { year: 2028, cash: 1.35 } ] }, awards: [] },
      { num: 14, name: 'Joshua King', pos: 'WR', ovr: 76, arch: 'Deep Threat', role: 'Rotational Receiver Depth', age: 26, birthday: '1999-10-10', college: 'Stanford', height: 74, weight: 204, experience_years: 4, clutch_factor: 74, draftYear: 2022, draftTeam: 'LAC', draftRound: 6, draftPick: 214, spd: 91, acc: 90, agi: 87, str: 62, awr: 76, sta: 85, inj: 84, cat: 78, rte: 75, catchingTraffic: 70, spectacularCatch: 81, release: 73, jump: 84, skinTone: 0, faceIdx: 14, hairIdx: 3, hairColor: 'brown', tend: ['deep_threat', 'loves_deep_shots'], potential: 77, contract: { totalValue: 2.1, incentiveCap: 2.4, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.4, annualBreakdown: [ { year: 2026, cash: 2.1 } ] }, awards: [] },
      { num: 19, name: 'Xavier Harrison', pos: 'WR', ovr: 72, arch: 'Possession', role: 'Reserve Receiver Depth', age: 26, birthday: '2000-06-01', college: 'Iowa State', height: 75, weight: 205, experience_years: 3, clutch_factor: 70, draftYear: 2023, draftTeam: 'HOU', draftRound: 6, draftPick: 205, spd: 86, acc: 88, agi: 84, str: 68, awr: 74, sta: 84, inj: 88, cat: 77, rte: 74, catchingTraffic: 75, release: 70, jump: 85, skinTone: 2, faceIdx: 9, hairIdx: 4, hairColor: 'black', tend: ['loves_medium_shots'], potential: 75, contract: { totalValue: 3.8, incentiveCap: 4.1, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.1, annualBreakdown: [ { year: 2026, cash: 1.05 } ] }, awards: [] },
      { num: 84, name: 'Jarred Watson', pos: 'WR', ovr: 73, arch: 'Slot', role: 'Reserve Receiver Depth', age: 27, birthday: '1999-04-04', college: 'Penn', height: 74, weight: 215, experience_years: 6, clutch_factor: 79, draftYear: 2020, draftTeam: 'KC', draftRound: 5, draftPick: 177, spd: 87, acc: 88, agi: 85, str: 66, awr: 77, sta: 85, inj: 86, cat: 79, rte: 76, catchingTraffic: 74, release: 72, jump: 82, skinTone: 2, faceIdx: 15, hairIdx: 1, hairColor: 'black', tend: ['loves_short_shots', 'check_down'], potential: 73, contract: { totalValue: 1.4, incentiveCap: 1.6, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.2, annualBreakdown: [ { year: 2026, cash: 1.4 } ] }, awards: [ { icon: "🏆", label: "WORLD CHAMPION x3", desc: "Super Bowl Championship Legacy", year: 2025 } ] },
      { num: 86, name: 'Dorian Shepherd', pos: 'TE', ovr: 83, arch: 'Receiving', role: 'Franchise Starting TE', age: 26, birthday: '1999-10-11', college: 'Stanford', height: 77, weight: 244, experience_years: 8, clutch_factor: 85, draftYear: 2018, draftTeam: 'DAL', draftRound: 4, draftPick: 137, spd: 81, acc: 85, agi: 83, str: 78, awr: 86, sta: 89, inj: 88, cat: 84, rte: 82, catchingTraffic: 83, spectacularCatch: 78, release: 74, jump: 86, juke: 68, breakTackle: 70, elusiveness: 66, changeOfDirection: 80, ballCarrying: 80, bsv: 78, blk: 74, leadBlocking: 68, impactBlocking: 74, skinTone: 0, faceIdx: 2, hairIdx: 2, hairColor: 'brown', tend: ['loves_medium_shots', 'Vertical_Threat', 'contested_catch'], potential: 84, contract: { totalValue: 36.0, incentiveCap: 39.0, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 18.0, annualBreakdown: [ { year: 2026, cash: 12.0 } ] }, awards: [] },
      { num: 87, name: 'Franklin Maxwell', pos: 'TE', ovr: 77, arch: 'Blocking', role: 'Inline Rotational TE', age: 28, birthday: '1997-12-07', college: 'LSU', height: 76, weight: 250, experience_years: 5, clutch_factor: 76, draftYear: 2021, draftTeam: 'NO', draftRound: 7, draftPick: 229, spd: 78, acc: 81, agi: 76, str: 84, awr: 80, sta: 86, inj: 85, cat: 74, rte: 70, catchingTraffic: 75, release: 66, jump: 81, blk: 84, leadBlocking: 80, impactBlocking: 82, pbp: 72, rbp: 83, skinTone: 0, faceIdx: 6, hairIdx: 1, hairColor: 'dark_brown', tend: ['block_tight', 'block_inside', 'loves_short_shots'], potential: 77, contract: { totalValue: 6.5, incentiveCap: 7.2, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 2.1, annualBreakdown: [ { year: 2026, cash: 3.25 } ] }, awards: [] },
      // ── LEFT TACKLES (LT) ────────────────────────────────────────────────────────

      { num: 74, name: 'Aaron Emerson', pos: 'LT', ovr: 81, arch: 'Run Blocker', role: 'Starting Left Tackle', age: 23, birthday: '2003-06-12', college: 'Minnesota', height: 78, weight: 330, experience_years: 0, clutch_factor: 78, draftYear: 2026, draftTeam: 'HOU', draftRound: 1, draftPick: 23, spd: 68, acc: 75, agi: 72, str: 91, awr: 74, sta: 90, inj: 93, blk: 83, leadBlocking: 85, impactBlocking: 86, pbp: 78, rbp: 85, pbf: 75, rbf: 82, potential: 91, contract: { totalValue: 14.8, incentiveCap: 15.5, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 14.8, annualBreakdown: [ { year: 2026, cash: 2.8 }, { year: 2027, cash: 3.3 }, { year: 2028, cash: 3.9 }, { year: 2029, cash: 4.8 } ] }, awards: [] },
      { num: 71, name: 'Bryce Fisher', pos: 'LT', ovr: 76, arch: 'Pass Protector', role: 'Swing Tackle Depth', age: 23, birthday: '2003-03-25', college: 'Notre Dame', height: 78, weight: 312, experience_years: 2, clutch_factor: 75, draftYear: 2024, draftTeam: 'HOU', draftRound: 2, draftPick: 59, spd: 65, acc: 71, agi: 70, str: 88, awr: 77, sta: 87, inj: 89, blk: 76, leadBlocking: 72, impactBlocking: 75, pbp: 78, rbp: 74, pbf: 77, rbf: 71, potential: 84, contract: { totalValue: 5.6, incentiveCap: 6.0, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 2.1, annualBreakdown: [ { year: 2026, cash: 1.35 }, { year: 2027, cash: 1.45 } ] }, awards: [] },

      // ── LEFT GUARDS (LG) ────────────────────────────────────────────────────────

      { num: 77, name: 'Weston Taylor', pos: 'LG', ovr: 88, arch: 'Run Blocker', role: 'Elite Starting Guard', age: 31, birthday: '1994-11-21', college: 'Virginia Tech', height: 76, weight: 315, experience_years: 8, clutch_factor: 87, draftYear: 2018, draftTeam: 'CLE', draftRound: 5, draftPick: 166, spd: 62, acc: 70, agi: 66, str: 94, awr: 91, sta: 92, inj: 91, blk: 90, leadBlocking: 92, impactBlocking: 94, pbp: 84, rbp: 93, pbf: 82, rbf: 91, potential: 88, contract: { totalValue: 42.0, incentiveCap: 45.0, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 24.0, annualBreakdown: [ { year: 2026, cash: 13.5 }, { year: 2027, cash: 14.5 } ] }, awards: [ { icon: "🏆", label: "ALL-IRON SELECTION", desc: "First-Team All-Pro Blocker", year: 2024 } ] },
      { num: 63, name: 'Ethan Browning', pos: 'LG', ovr: 75, arch: 'Pass Protector', role: 'Interior Swing Reserve', age: 29, birthday: '1996-09-17', college: 'SMU', height: 74, weight: 320, experience_years: 6, clutch_factor: 74, draftYear: 2020, draftTeam: 'DET', draftRound: 7, draftPick: 250, spd: 61, acc: 66, agi: 65, str: 86, awr: 80, sta: 85, inj: 84, blk: 75, leadBlocking: 73, impactBlocking: 74, pbp: 78, rbp: 73, pbf: 76, rbf: 71, potential: 75, contract: { totalValue: 2.2, incentiveCap: 2.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.5, annualBreakdown: [ { year: 2026, cash: 2.2 } ] }, awards: [] },

      // ── CENTERS (C) ──────────────────────────────────────────────────────────────

      { num: 61, name: 'Kyler Rutherford', pos: 'C', ovr: 75, arch: 'Athletic', role: 'Starting Center', age: 23, birthday: '2003-04-19', college: 'Georgia State', height: 76, weight: 310, experience_years: 0, clutch_factor: 74, draftYear: 2026, draftTeam: 'HOU', draftRound: 3, draftPick: 87, spd: 67, acc: 73, agi: 72, str: 87, awr: 72, sta: 88, inj: 91, blk: 76, leadBlocking: 77, impactBlocking: 75, pbp: 74, rbp: 76, pbf: 73, rbf: 74, potential: 86, contract: { totalValue: 4.8, incentiveCap: 5.1, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.8, annualBreakdown: [ { year: 2026, cash: 1.05 }, { year: 2027, cash: 1.15 }, { year: 2028, cash: 1.25 }, { year: 2029, cash: 1.35 } ] }, awards: [] },
      { num: 68, name: 'Jason Armstrong', pos: 'C', ovr: 72, arch: 'Run Blocker', role: 'Interior Line Reserve', age: 25, birthday: '2000-11-14', college: 'Troy', height: 75, weight: 308, experience_years: 3, clutch_factor: 70, draftYear: 2023, draftTeam: 'NE', draftRound: 4, draftPick: 107, spd: 59, acc: 65, agi: 63, str: 85, awr: 74, sta: 84, inj: 86, blk: 72, leadBlocking: 73, impactBlocking: 70, pbp: 68, rbp: 74, pbf: 66, rbf: 71, potential: 75, contract: { totalValue: 4.1, incentiveCap: 4.3, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.2, annualBreakdown: [ { year: 2026, cash: 1.1 } ] }, awards: [] },

      // ── RIGHT GUARDS (RG) ────────────────────────────────────────────────────────

      { num: 67, name: 'Edward Isley', pos: 'RG', ovr: 81, arch: 'Run Blocker', role: 'Starting Right Guard', age: 27, birthday: '1999-02-10', college: 'LSU', height: 75, weight: 315, experience_years: 4, clutch_factor: 79, draftYear: 2022, draftTeam: 'MIN', draftRound: 2, draftPick: 59, spd: 63, acc: 71, agi: 68, str: 90, awr: 82, sta: 89, inj: 88, blk: 82, leadBlocking: 84, impactBlocking: 83, pbp: 77, rbp: 84, pbf: 75, rbf: 82, potential: 83, contract: { totalValue: 5.8, incentiveCap: 6.2, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 2.1, annualBreakdown: [ { year: 2026, cash: 1.45 } ] }, awards: [] },
      { num: 62, name: 'Felix Newton', pos: 'RG', ovr: 74, arch: 'Blocking', role: 'Interior Line Reserve', age: 23, birthday: '2003-02-28', college: 'Oklahoma', height: 76, weight: 332, experience_years: 0, clutch_factor: 71, draftYear: 2026, draftTeam: 'HOU', draftRound: 5, draftPick: 153, spd: 60, acc: 68, agi: 64, str: 89, awr: 68, sta: 84, inj: 91, blk: 74, leadBlocking: 77, impactBlocking: 76, pbp: 70, rbp: 76, pbf: 68, rbf: 73, potential: 82, contract: { totalValue: 4.15, incentiveCap: 4.3, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.16, annualBreakdown: [ { year: 2026, cash: 0.95 }, { year: 2027, cash: 1.0 }, { year: 2028, cash: 1.05 }, { year: 2029, cash: 1.15 } ] }, awards: [] },

      // ── RIGHT TACKLES (RT) ────────────────────────────────────────────────────────

      { num: 72, name: 'Bradley Smith', pos: 'RT', ovr: 86, arch: 'Pass Protector', role: 'Franchise Right Tackle', age: 30, birthday: '1996-03-25', college: 'Auburn', height: 78, weight: 315, experience_years: 8, clutch_factor: 86, draftYear: 2018, draftTeam: 'IND', draftRound: 2, draftPick: 37, spd: 67, acc: 74, agi: 72, str: 91, awr: 89, sta: 92, inj: 88, blk: 87, leadBlocking: 80, impactBlocking: 84, pbp: 90, rbp: 83, pbf: 89, rbf: 81, potential: 86, contract: { totalValue: 72.0, incentiveCap: 76.0, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 42.0, annualBreakdown: [ { year: 2026, cash: 17.5 }, { year: 2027, cash: 18.0 }, { year: 2028, cash: 18.5 } ] }, awards: [] },
      { num: 75, name: 'Trenton Brownfield', pos: 'RT', ovr: 81, arch: 'Pass Protector', role: 'Veteran Tackle Depth', age: 33, birthday: '1993-04-13', college: 'Florida', height: 80, weight: 370, experience_years: 11, clutch_factor: 81, draftYear: 2015, draftTeam: 'SF', draftRound: 7, draftPick: 244, spd: 58, acc: 68, agi: 62, str: 95, awr: 84, sta: 82, inj: 78, blk: 80, leadBlocking: 75, impactBlocking: 83, pbp: 84, rbp: 78, pbf: 82, rbf: 74, potential: 81, contract: { totalValue: 4.5, incentiveCap: 5.2, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.5, annualBreakdown: [ { year: 2026, cash: 4.5 } ] }, awards: [ { icon: "🏆", label: "WORLD CHAMPION x1", desc: "Super Bowl Championship Ring", year: 2018 } ] },
      // ============================================================================
      // 🛡️ HOUSTON TEXANS DEFENSIVE DATABASE (COMPACT INLINE FORMAT)
      // ============================================================================

      // ── EDGE RUSHERS (LEDGE / REDGE) ─────────────────────────────────────────────

      { num: 51, name: 'William Archer', pos: 'LE', ovr: 92, arch: 'Pass Rusher', role: 'Franchise Elite Edge', age: 24, birthday: '2001-09-02', college: 'Alabama', height: 75, weight: 243, experience_years: 3, clutch_factor: 92, draftYear: 2023, draftTeam: 'HOU', draftRound: 1, draftPick: 3, spd: 87, acc: 91, agi: 88, str: 84, awr: 89, sta: 92, inj: 90, playRecognition: 90, tak: 83, psr: 92, cov: 35, hitPower: 82, zoneCoverage: 25, manCoverage: 18, press: 10, potential: 96, contract: { totalValue: 35.2, incentiveCap: 35.2, yearsRemaining: 1, expiryYear: 2027, noTradeClause: true, rollingGuarantee: 35.2, annualBreakdown: [ { year: 2026, cash: 9.1 } ] }, awards: [ { icon: "🏆", label: "DEFENSIVE ROOKIE OF THE YEAR", desc: "Elite First Year Campaign", year: 2023 } ] },
      { num: 92, name: 'Dorian Hayes', pos: 'LE', ovr: 74, arch: 'Situational Rusher', role: 'Edge Defender Depth', age: 26, birthday: '2000-01-21', college: 'TCU', height: 76, weight: 275, experience_years: 3, clutch_factor: 72, draftYear: 2023, draftTeam: 'HOU', draftRound: 4, draftPick: 109, spd: 80, acc: 85, agi: 78, str: 82, awr: 74, sta: 84, inj: 85, playRecognition: 74, tak: 72, psr: 75, hitPower: 76, potential: 80, contract: { totalValue: 4.3, incentiveCap: 4.6, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.8, annualBreakdown: [ { year: 2026, cash: 1.1 } ] }, awards: [] },
      { num: 55, name: 'Darnell Hunter', pos: 'RE', ovr: 91, arch: 'Pass Rusher', role: 'Elite Edge Disruptor', age: 31, birthday: '1994-10-29', college: 'LSU', height: 77, weight: 263, experience_years: 11, clutch_factor: 90, draftYear: 2015, draftTeam: 'MIN', draftRound: 3, draftPick: 88, spd: 85, acc: 89, agi: 86, str: 85, awr: 91, sta: 91, inj: 88, playRecognition: 91, tak: 82, psr: 92, cov: 40, hitPower: 80, zoneCoverage: 32, manCoverage: 25, press: 10, potential: 91, contract: { totalValue: 49.0, incentiveCap: 51.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: true, rollingGuarantee: 29.0, annualBreakdown: [ { year: 2026, cash: 24.5 } ] }, awards: [ { icon: "🏟️", label: "PRO BOWL SELECTION", desc: "Multi-Year Sack Master", year: 2024 } ] },
      { num: 90, name: 'Jalen Crawford', pos: 'RE', ovr: 81, arch: 'Power Rusher', role: 'Situational Edge Anchor', age: 33, birthday: '1993-02-14', college: 'South Carolina', height: 77, weight: 266, experience_years: 12, clutch_factor: 83, draftYear: 2014, draftTeam: 'HOU', draftRound: 1, draftPick: 1, spd: 78, acc: 84, agi: 80, str: 87, awr: 85, sta: 82, inj: 80, playRecognition: 86, tak: 77, psr: 81, hitPower: 81, potential: 81, contract: { totalValue: 12.0, incentiveCap: 13.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 3.5, annualBreakdown: [ { year: 2026, cash: 12.0 } ] }, awards: [] },

      // ── DEFENSIVE TACKLES (DT) ───────────────────────────────────────────────────

      { num: 93, name: 'Thomas Thornton', pos: 'DT', ovr: 73, arch: 'Nose Tackle', role: 'Interior Line Reserve', age: 26, birthday: '2000-09-09', college: 'Ohio State', height: 74, weight: 296, experience_years: 5, clutch_factor: 70, draftYear: 2021, draftTeam: 'CLE', draftRound: 4, draftPick: 132, spd: 63, acc: 71, agi: 65, str: 86, awr: 74, sta: 82, inj: 85, playRecognition: 72, tak: 73, psr: 68, hitPower: 74, potential: 75, contract: { totalValue: 1.2, incentiveCap: 1.4, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.1, annualBreakdown: [ { year: 2026, cash: 1.2 } ] }, awards: [] },
      { num: 97, name: 'Logan Blackwood', pos: 'DT', ovr: 78, arch: 'Interior Penetrator', role: 'Interior Line Rotation', age: 26, birthday: '2000-04-22', college: 'Houston', height: 78, weight: 283, experience_years: 4, clutch_factor: 76, draftYear: 2022, draftTeam: 'TB', draftRound: 2, draftPick: 33, spd: 74, acc: 81, agi: 76, str: 88, awr: 80, sta: 85, inj: 86, playRecognition: 79, tak: 75, psr: 79, hitPower: 77, potential: 83, contract: { totalValue: 4.8, incentiveCap: 5.1, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.2, annualBreakdown: [ { year: 2026, cash: 1.4 } ] }, awards: [] },
      { num: 98, name: 'Sheldon Reynolds', pos: 'DT', ovr: 83, arch: 'Interior Penetrator', role: 'Starting Defensive Tackle', age: 32, birthday: '1994-04-02', college: 'Louisville', height: 74, weight: 305, experience_years: 10, clutch_factor: 84, draftYear: 2016, draftTeam: 'NO', draftRound: 1, draftPick: 12, spd: 68, acc: 76, agi: 71, str: 91, awr: 87, sta: 84, inj: 80, playRecognition: 88, tak: 82, psr: 83, hitPower: 80, potential: 83, contract: { totalValue: 24.5, incentiveCap: 26.0, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 9.5, annualBreakdown: [ { year: 2026, cash: 9.75 } ] }, awards: [] },
      { num: 91, name: 'Kyler Masters', pos: 'DT', ovr: 72, arch: 'Run Wall', role: 'Interior Line Depth', age: 23, birthday: '2002-12-10', college: 'Ohio State', height: 75, weight: 315, experience_years: 2, clutch_factor: 71, draftYear: 2024, draftTeam: 'LAR', draftRound: 6, draftPick: 213, spd: 62, acc: 71, agi: 64, str: 89, awr: 70, sta: 83, inj: 90, playRecognition: 69, tak: 74, psr: 68, hitPower: 76, potential: 81, contract: { totalValue: 4.15, incentiveCap: 4.3, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.16, annualBreakdown: [ { year: 2026, cash: 1.0 } ] }, awards: [] },

      // ── LINEBACKERS (MLB / LB) ───────────────────────────────────────────────────

      { num: 45, name: 'Austin Sterling', pos: 'MLB', ovr: 86, arch: 'Field General', role: 'Starting Middle Linebacker', age: 28, birthday: '1997-11-04', college: 'Florida Atlantic', height: 73, weight: 228, experience_years: 7, clutch_factor: 88, draftYear: 2019, draftTeam: 'SF', draftRound: 5, draftPick: 148, spd: 85, acc: 88, agi: 86, str: 80, awr: 88, sta: 92, inj: 87, playRecognition: 89, tak: 87, psr: 72, cov: 82, hitPower: 85, zoneCoverage: 84, manCoverage: 74, press: 45, potential: 87, contract: { totalValue: 34.0, incentiveCap: 36.5, yearsRemaining: 2, expiryYear: 2028, noTradeClause: true, rollingGuarantee: 21.5, annualBreakdown: [ { year: 2026, cash: 11.5 }, { year: 2027, cash: 12.5 } ] }, awards: [] },
      { num: 43, name: 'Wesley Woodward', pos: 'MLB', ovr: 75, arch: 'Coverage LB', role: 'Rookie Linebacker Depth', age: 22, birthday: '2004-03-15', college: 'Clemson', height: 75, weight: 230, experience_years: 0, clutch_factor: 75, draftYear: 2026, draftTeam: 'HOU', draftRound: 3, draftPick: 86, spd: 84, acc: 86, agi: 84, str: 75, awr: 71, sta: 86, inj: 92, playRecognition: 70, tak: 74, psr: 64, cov: 74, hitPower: 76, zoneCoverage: 75, manCoverage: 66, press: 40, potential: 86, contract: { totalValue: 5.1, incentiveCap: 5.4, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 1.15, annualBreakdown: [ { year: 2026, cash: 1.1 }, { year: 2027, cash: 1.2 } ] }, awards: [] },
      { num: 40, name: 'Elijah Speedman', pos: 'LB', ovr: 83, arch: 'Versatile Coverage LB', role: 'Starting Outside Linebacker', age: 27, birthday: '1999-06-01', college: 'Tarleton State', height: 75, weight: 224, experience_years: 5, clutch_factor: 84, draftYear: 2021, draftTeam: 'IND', draftRound: 5, draftPick: 165, spd: 86, acc: 89, agi: 87, str: 76, awr: 84, sta: 90, inj: 88, playRecognition: 85, tak: 83, psr: 68, cov: 80, hitPower: 80, zoneCoverage: 81, manCoverage: 71, press: 45, potential: 84, contract: { totalValue: 14.5, incentiveCap: 15.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 6.5, annualBreakdown: [ { year: 2026, cash: 7.0 } ] }, awards: [] },
      { num: 39, name: 'Henry Towers', pos: 'LB', ovr: 79, arch: 'Run Stuffer', role: 'Linebacker Depth Rotation', age: 25, birthday: '2001-08-13', college: 'Alabama', height: 74, weight: 228, experience_years: 3, clutch_factor: 78, draftYear: 2023, draftTeam: 'HOU', draftRound: 5, draftPick: 167, spd: 83, acc: 86, agi: 81, str: 79, awr: 80, sta: 87, inj: 90, playRecognition: 81, tak: 80, psr: 70, cov: 71, hitPower: 79, zoneCoverage: 72, manCoverage: 60, press: 35, potential: 83, contract: { totalValue: 4.4, incentiveCap: 4.7, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.4, annualBreakdown: [ { year: 2026, cash: 1.05 } ] }, awards: [] },
      { num: 42, name: 'Marcus Maples', pos: 'LB', ovr: 76, arch: 'Coverage LB', role: 'Linebacker Depth', age: 25, birthday: '2001-03-04', college: 'Sacramento State', height: 75, weight: 217, experience_years: 2, clutch_factor: 73, draftYear: 2024, draftTeam: 'NE', draftRound: 3, draftPick: 76, spd: 84, acc: 86, agi: 85, str: 74, awr: 75, sta: 85, inj: 86, playRecognition: 74, tak: 74, psr: 60, cov: 76, hitPower: 74, zoneCoverage: 77, manCoverage: 70, press: 40, potential: 82, contract: { totalValue: 5.2, incentiveCap: 5.5, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 1.2, annualBreakdown: [ { year: 2026, cash: 1.2 }, { year: 2027, cash: 1.3 } ] }, awards: [] },
      // ============================================================================
      // 🏈 HOUSTON TEXANS SECONDARY DATABASE (COMPACT INLINE FORMAT)
      // ============================================================================

      // ── CORNERBACKS (CB) ─────────────────────────────────────────────────────────

      { num: 21, name: 'Dorian Sterling', pos: 'CB', ovr: 89, arch: 'Shutdown Corner', role: 'Starting Boundary Corner', age: 24, birthday: '2001-06-20', college: 'LSU', height: 72, weight: 190, experience_years: 4, clutch_factor: 90, draftYear: 2022, draftTeam: 'HOU', draftRound: 1, draftPick: 3, spd: 93, acc: 94, agi: 92, str: 64, awr: 88, sta: 93, inj: 84, cat: 78, rte: 35, changeOfDirection: 93, playRecognition: 88, bsv: 72, tak: 68, psr: 10, cov: 89, hitPower: 62, zoneCoverage: 88, manCoverage: 90, press: 88, potential: 93, contract: { totalValue: 34.6, incentiveCap: 34.6, yearsRemaining: 1, expiryYear: 2027, noTradeClause: true, rollingGuarantee: 34.6, annualBreakdown: [ { year: 2026, cash: 8.65 } ] }, awards: [] },
      { num: 23, name: 'Trenton Smythe', pos: 'CB', ovr: 74, arch: 'Zone Specialist', role: 'Cornerback Depth', age: 30, birthday: '1996-07-20', college: 'Central Arkansas', height: 71, weight: 190, experience_years: 6, clutch_factor: 75, draftYear: 2018, draftTeam: 'KC', draftRound: 6, draftPick: 196, spd: 91, acc: 90, agi: 87, str: 58, awr: 76, sta: 85, inj: 88, cat: 66, changeOfDirection: 86, playRecognition: 74, bsv: 64, tak: 60, cov: 73, zoneCoverage: 76, manCoverage: 68, press: 66, potential: 74, contract: { totalValue: 2.1, incentiveCap: 2.4, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.5, annualBreakdown: [ { year: 2026, cash: 2.1 } ] }, awards: [] },
      { num: 4, name: 'Kyler Lawson', pos: 'CB', ovr: 81, arch: 'Man Coverage Corner', role: 'Starting Boundary Corner', age: 22, birthday: '2004-01-23', college: 'Georgia', height: 71, weight: 180, experience_years: 2, clutch_factor: 82, draftYear: 2024, draftTeam: 'HOU', draftRound: 2, draftPick: 42, spd: 90, acc: 92, agi: 91, str: 60, awr: 81, sta: 91, inj: 89, cat: 74, rte: 30, changeOfDirection: 90, playRecognition: 81, bsv: 68, tak: 66, psr: 10, cov: 81, hitPower: 58, zoneCoverage: 78, manCoverage: 83, press: 80, potential: 88, contract: { totalValue: 5.8, incentiveCap: 6.2, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 1.45, annualBreakdown: [ { year: 2026, cash: 1.35 } ] }, awards: [] },
      { num: 24, name: 'Jared Stanford', pos: 'CB', ovr: 72, arch: 'Slot', role: 'Nickel CB Rotation', age: 24, birthday: '2001-11-10', college: 'Virginia', height: 71, weight: 190, experience_years: 2, clutch_factor: 70, draftYear: 2024, draftTeam: 'MIN', draftRound: 4, draftPick: 108, spd: 89, acc: 90, agi: 88, str: 58, awr: 73, sta: 85, inj: 86, cat: 68, changeOfDirection: 88, playRecognition: 72, bsv: 65, tak: 62, cov: 72, zoneCoverage: 74, manCoverage: 70, press: 68, potential: 79, contract: { totalValue: 4.2, incentiveCap: 4.5, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.4, annualBreakdown: [ { year: 2026, cash: 1.0 } ] }, awards: [] },
      { num: 5, name: 'Jordan Pierce', pos: 'CB', ovr: 83, arch: 'Slot', role: 'Starting Slot Nickel', age: 26, birthday: '2000-06-29', college: 'Baylor', height: 71, weight: 200, experience_years: 4, clutch_factor: 85, draftYear: 2022, draftTeam: 'HOU', draftRound: 2, draftPick: 37, spd: 91, acc: 92, agi: 90, str: 70, awr: 84, sta: 90, inj: 88, cat: 76, spectacularCatch: 72, jump: 86, playRecognition: 85, tak: 78, psr: 15, cov: 82, hitPower: 76, zoneCoverage: 84, manCoverage: 79, press: 74, potential: 86, contract: { totalValue: 5.4, incentiveCap: 5.8, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.38, annualBreakdown: [ { year: 2026, cash: 1.38 } ] }, awards: [] },
      { num: 27, name: 'Austin Howard', pos: 'CB', ovr: 70, arch: 'Zone Coverer', role: 'Nickel CB Depth', age: 23, birthday: '2002-12-14', college: 'Virginia Tech', height: 72, weight: 195, experience_years: 0, clutch_factor: 68, draftYear: 2026, draftTeam: 'HOU', draftRound: 6, draftPick: 194, spd: 89, acc: 91, agi: 86, str: 60, awr: 67, sta: 84, inj: 91, cat: 64, changeOfDirection: 85, playRecognition: 67, bsv: 63, tak: 61, cov: 70, zoneCoverage: 73, manCoverage: 65, press: 68, potential: 82, contract: { totalValue: 4.1, incentiveCap: 4.3, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.15, annualBreakdown: [ { year: 2026, cash: 0.92 } ] }, awards: [] },

      // ── SAFETIES: SS / FS ───────────────────────────────────────────────────────

      { num: 32, name: 'Ray Blackwood', pos: 'SS', ovr: 84, arch: 'Run-Stuffing Safety', role: 'Starting Strong Safety', age: 25, birthday: '2001-03-02', college: 'Middle Tennessee', height: 73, weight: 203, experience_years: 3, clutch_factor: 84, draftYear: 2023, draftTeam: 'PHI', draftRound: 7, draftPick: 245, spd: 88, acc: 90, agi: 87, str: 75, awr: 85, sta: 92, inj: 90, cat: 74, playRecognition: 86, tak: 81, psr: 10, cov: 82, hitPower: 80, zoneCoverage: 83, manCoverage: 75, press: 60, potential: 88, contract: { totalValue: 4.8, incentiveCap: 5.2, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.2, annualBreakdown: [ { year: 2026, cash: 1.2 } ] }, awards: [] },
      { num: 26, name: 'Marcus Stewart', pos: 'SS', ovr: 77, arch: 'Hybrid Safety', role: 'Safety Roster Depth', age: 32, birthday: '1993-09-16', college: 'North Carolina', height: 71, weight: 200, experience_years: 10, clutch_factor: 78, draftYear: 2016, draftTeam: 'TB', draftRound: 4, draftPick: 108, spd: 86, acc: 88, agi: 85, str: 72, awr: 82, sta: 86, inj: 82, playRecognition: 81, tak: 74, psr: 12, cov: 76, hitPower: 74, zoneCoverage: 77, manCoverage: 71, press: 58, potential: 77, contract: { totalValue: 2.4, incentiveCap: 2.8, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.8, annualBreakdown: [ { year: 2026, cash: 2.4 } ] }, awards: [] },
      { num: 28, name: 'Colin Bowman', pos: 'FS', ovr: 83, arch: 'Deep Centerfielder', role: 'Starting Free Safety', age: 21, birthday: '2004-12-30', college: 'USC', height: 75, weight: 205, experience_years: 1, clutch_factor: 87, draftYear: 2025, draftTeam: 'HOU', draftRound: 3, draftPick: 78, spd: 91, acc: 92, agi: 90, str: 68, awr: 80, sta: 93, inj: 91, cat: 81, spectacularCatch: 78, jump: 89, playRecognition: 82, tak: 74, psr: 10, cov: 84, hitPower: 72, zoneCoverage: 86, manCoverage: 78, press: 64, potential: 92, contract: { totalValue: 5.4, incentiveCap: 5.8, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 1.4, annualBreakdown: [ { year: 2026, cash: 1.3 }, { year: 2027, cash: 1.4 } ] }, awards: [] },
      { num: 31, name: 'Kyler Ramsay', pos: 'FS', ovr: 76, arch: 'Coverage Safety', role: 'Backup Free Safety', age: 22, birthday: '2004-04-15', college: 'USC', height: 72, weight: 195, experience_years: 0, clutch_factor: 73, draftYear: 2026, draftTeam: 'HOU', draftRound: 4, draftPick: 116, spd: 88, acc: 89, agi: 86, str: 65, awr: 71, sta: 86, inj: 91, playRecognition: 73, tak: 72, cov: 75, hitPower: 70, zoneCoverage: 77, manCoverage: 70, press: 55, potential: 86, contract: { totalValue: 4.4, incentiveCap: 4.7, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.5, annualBreakdown: [ { year: 2026, cash: 0.95 }, { year: 2027, cash: 1.05 } ] }, awards: [] },
      // ── SPECIAL TEAMS (ST) ───────────────────────────────────────────────────────
      { num: 15, name: 'Jason Fairford', pos: 'K', ovr: 84, arch: 'Accuracy', role: 'Starting Placekicker', age: 31, birthday: '1994-01-29', college: 'UCLA', height: 72, weight: 183, experience_years: 10, clutch_factor: 93, draftYear: 2016, draftTeam: 'HOU', draftRound: 7, draftPick: 256, spd: 70, acc: 72, agi: 65, str: 60, awr: 88, sta: 94, inj: 93, thp: 40, tha: 35, powerMoves: 86, finesseMoves: 91, potential: 84, contract: { totalValue: 15.9, incentiveCap: 16.5, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 11.0, annualBreakdown: [ { year: 2026, cash: 5.3 } ] }, awards: [] },
      { num: 6, name: 'Kyle Krueger', pos: 'P', ovr: 75, arch: 'Directional', role: 'Starting Punter', age: 24, birthday: '2002-04-12', college: 'South Carolina', height: 76, weight: 212, experience_years: 1, clutch_factor: 76, draftYear: 2025, draftTeam: 'HOU', draftRound: 7, draftPick: 240, spd: 66, acc: 70, agi: 64, str: 66, awr: 74, sta: 91, inj: 93, thp: 58, tha: 48, powerMoves: 82, finesseMoves: 81, potential: 83, contract: { totalValue: 2.8, incentiveCap: 3.1, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 0.1, annualBreakdown: [ { year: 2026, cash: 0.9 } ] }, awards: [] }
    ],
  },
  IND: {
    abbr: 'IND', team: 'Indianapolis C',
    coaching: { hc: 'Shane Steichen', off: 'Run Heavy', def: 'Zone Coverage', fourthDownAggression: 72, tempo: 'Average', notes: 'Run-first identity behind J. Taylor; play-action shots' },
    players: [
      // ── QUARTERBACKS (QB) ────────────────────────────────────────────────────────
      { num: 5, name: 'Arthur Richardson', pos: 'QB', ovr: 74, arch: 'Dual Threat', role: 'Franchise Dynamic QB', age: 24, birthday: '2002-05-22', college: 'Florida', height: 76, weight: 244, experience_years: 3, clutch_factor: 78, draftYear: 2023, draftTeam: 'IND', draftRound: 1, draftPick: 4, spd: 89, acc: 92, agi: 88, str: 84, awr: 74, sta: 91, inj: 82, thp: 95, tha: 71, throwOnRun: 85, throwUnderPressure: 70, breakSack: 90, playAction: 82, skinTone: 2, faceIdx: 4, hairIdx: 3, hairColor: 'black', tend: ['scramble_often', 'aggressive_deep', 'escape_pressure', 'rpo_run'], potential: 85, contract: { totalValue: 33.9, incentiveCap: 33.9, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 33.9, annualBreakdown: [ { year: 2026, cash: 8.47 } ] }, awards: [] },
      { num: 10, name: 'Raymond Leonard', pos: 'QB', ovr: 70, arch: 'Mobile Passer', role: 'Rookie Prospect Depth', age: 22, birthday: '2003-09-13', college: 'Notre Dame', height: 76, weight: 216, experience_years: 0, clutch_factor: 74, draftYear: 2026, draftTeam: 'IND', draftRound: 4, draftPick: 110, spd: 83, acc: 86, agi: 82, str: 70, awr: 68, sta: 84, inj: 90, thp: 88, tha: 75, throwOnRun: 80, throwUnderPressure: 70, breakSack: 75, playAction: 78, skinTone: 0, faceIdx: 5, hairIdx: 2, hairColor: 'light_brown', tend: ['scramble_often', 'escape_pressure', 'play_action'], potential: 85, contract: { totalValue: 4.4, incentiveCap: 4.6, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.22, annualBreakdown: [ { year: 2026, cash: 1.0 } ] }, awards: [] },

      // ── RUNNING BACKS (RB) ───────────────────────────────────────────────────────

      { num: 28, name: 'Jordan Taylor', pos: 'RB', ovr: 91, arch: 'Power', role: 'Franchise Elite RB', age: 27, birthday: '1999-01-25', college: 'Wisconsin', height: 70, weight: 226, experience_years: 6, clutch_factor: 90, draftYear: 2020, draftTeam: 'IND', draftRound: 2, draftPick: 41, spd: 92, acc: 93, agi: 88, str: 88, awr: 89, sta: 92, inj: 88, juke: 84, breakTackle: 92, stiffArm: 89, elusiveness: 78, changeOfDirection: 86, ballCarrying: 88, bsv: 86, cat: 76, rte: 70, skinTone: 2, faceIdx: 2, hairIdx: 4, hairColor: 'black', tend: ['break_tackles', 'home_run_hitter', 'patient_runner'], potential: 91, contract: { totalValue: 42.0, incentiveCap: 44.0, yearsRemaining: 1, expiryYear: 2027, noTradeClause: true, rollingGuarantee: 26.5, annualBreakdown: [ { year: 2026, cash: 14.0 } ] }, awards: [ { icon: "🏆", label: "RUSHING CHAMPION", desc: "Elite League Leading Campaign", year: 2021 } ] },
      { num: 21, name: 'Devon Giddens', pos: 'RB', ovr: 76, arch: 'Elusive', role: 'Rookie Backup Back', age: 23, birthday: '2003-08-30', college: 'Kansas State', height: 73, weight: 212, experience_years: 0, clutch_factor: 73, draftYear: 2026, draftTeam: 'IND', draftRound: 3, draftPick: 79, spd: 88, acc: 90, agi: 89, str: 74, awr: 72, sta: 86, inj: 91, juke: 82, breakTackle: 73, elusiveness: 80, changeOfDirection: 88, ballCarrying: 78, bsv: 76, skinTone: 2, faceIdx: 9, hairIdx: 1, hairColor: 'black', tend: ['home_run_hitter', 'cutback'], potential: 86, contract: { totalValue: 5.2, incentiveCap: 5.5, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 1.25, annualBreakdown: [ { year: 2026, cash: 1.15 } ] }, awards: [] },
      { num: 33, name: 'Shane McGowan', pos: 'RB', ovr: 72, arch: 'Receiving', role: 'Change of Pace Depth', age: 24, birthday: '2001-11-22', college: 'Oklahoma', height: 72, weight: 210, experience_years: 1, clutch_factor: 70, draftYear: 2025, draftTeam: 'IND', draftRound: 6, draftPick: 192, spd: 87, acc: 89, agi: 86, str: 68, awr: 70, sta: 84, inj: 85, juke: 76, breakTackle: 68, elusiveness: 78, changeOfDirection: 84, ballCarrying: 74, bsv: 72, cat: 78, rte: 72, skinTone: 2, faceIdx: 11, hairIdx: 2, hairColor: 'black', tend: ['pass_catcher', 'cutback'], potential: 78, contract: { totalValue: 4.1, incentiveCap: 4.3, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 0.22, annualBreakdown: [ { year: 2026, cash: 0.95 } ] }, awards: [] },

      // ── WIDE RECEIVERS (WR) ──────────────────────────────────────────────────────

      { num: 14, name: 'Austin Pierce', pos: 'WR', ovr: 84, arch: 'Deep Threat', role: 'Starting Boundary Target', age: 26, birthday: '2000-05-02', college: 'Cincinnati', height: 75, weight: 211, experience_years: 4, clutch_factor: 84, draftYear: 2022, draftTeam: 'IND', draftRound: 2, draftPick: 53, spd: 93, acc: 92, agi: 88, str: 72, awr: 84, sta: 91, inj: 90, cat: 83, rte: 81, catchingTraffic: 82, spectacularCatch: 89, release: 80, jump: 92, juke: 72, changeOfDirection: 86, ballCarrying: 80, bsv: 78, skinTone: 0, faceIdx: 3, hairIdx: 1, hairColor: 'brown', tend: ['deep_threat', 'loves_deep_shots', 'contested_catch'], potential: 86, contract: { totalValue: 6.6, incentiveCap: 7.0, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 2.5, annualBreakdown: [ { year: 2026, cash: 1.65 } ] }, awards: [] },
      { num: 10, name: 'Raymond Leonard', pos: 'QB', ovr: 70, arch: 'Mobile Passer', role: 'Rookie Prospect Depth', age: 22, birthday: '2003-09-13', college: 'Notre Dame', height: 76, weight: 216, experience_years: 0, clutch_factor: 74, draftYear: 2026, draftTeam: 'IND', draftRound: 4, draftPick: 110, spd: 83, acc: 86, agi: 82, str: 70, awr: 68, sta: 84, inj: 90, thp: 88, tha: 75, throwOnRun: 80, throwUnderPressure: 70, breakSack: 75, playAction: 78, skinTone: 0, faceIdx: 5, hairIdx: 2, hairColor: 'light_brown', tend: ['scramble_often', 'escape_pressure', 'play_action'], potential: 85, contract: { totalValue: 4.8, incentiveCap: 5.1, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.2, annualBreakdown: [ { year: 2026, cash: 1.05 } ] }, awards: [] },
      { num: 15, name: 'Nathan Westbrook', pos: 'WR', ovr: 77, arch: 'Possession', role: 'Rotational Receiver Depth', age: 29, birthday: '1997-03-21', college: 'Indiana', height: 76, weight: 211, experience_years: 6, clutch_factor: 78, draftYear: 2018, draftTeam: 'TEN', draftRound: 7, draftPick: 256, spd: 86, acc: 88, agi: 84, str: 73, awr: 81, sta: 86, inj: 88, cat: 81, rte: 78, catchingTraffic: 82, spectacularCatch: 76, release: 74, jump: 84, skinTone: 0, faceIdx: 4, hairIdx: 2, hairColor: 'brown', tend: ['loves_medium_shots', 'contested_catch'], potential: 77, contract: { totalValue: 2.5, incentiveCap: 2.8, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.5, annualBreakdown: [ { year: 2026, cash: 2.5 } ] }, awards: [] },
      { num: 11, name: 'Dorian Burks', pos: 'WR', ovr: 75, arch: 'Slot', role: 'Rotational Slot Threat', age: 23, birthday: '2003-02-18', college: 'Oklahoma', height: 71, weight: 195, experience_years: 2, clutch_factor: 75, draftYear: 2024, draftTeam: 'IND', draftRound: 5, draftPick: 142, spd: 91, acc: 91, agi: 89, str: 56, awr: 74, sta: 85, inj: 86, cat: 78, rte: 76, catchingTraffic: 72, spectacularCatch: 78, release: 72, jump: 80, skinTone: 2, faceIdx: 6, hairIdx: 2, hairColor: 'black', tend: ['loves_short_shots', 'yac_threat'], potential: 82, contract: { totalValue: 4.2, incentiveCap: 4.5, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.35, annualBreakdown: [ { year: 2026, cash: 1.05 } ] }, awards: [] },
      { num: 16, name: 'Arthur Dulin', pos: 'WR', ovr: 74, arch: 'Deep Threat', role: 'Reserve Speed Threat', age: 28, birthday: '1997-07-21', college: 'Malone', height: 73, weight: 215, experience_years: 7, clutch_factor: 76, draftYear: 2019, draftTeam: 'IND', draftRound: 7, draftPick: 257, spd: 92, acc: 90, agi: 86, str: 68, awr: 75, sta: 85, inj: 82, cat: 74, rte: 72, release: 78, jump: 86, skinTone: 2, faceIdx: 8, hairIdx: 1, hairColor: 'black', tend: ['deep_threat', 'loves_deep_shots'], potential: 74, contract: { totalValue: 1.5, incentiveCap: 1.8, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.2, annualBreakdown: [ { year: 2026, cash: 1.5 } ] }, awards: [] },
      { num: 84, name: 'Logan Treadwell', pos: 'WR', ovr: 71, arch: 'Possession', role: 'Reserve Receiver Depth', age: 31, birthday: '1995-06-14', college: 'Oli Miss', height: 74, weight: 215, experience_years: 10, clutch_factor: 72, draftYear: 2016, draftTeam: 'MIN', draftRound: 1, draftPick: 23, spd: 84, acc: 86, agi: 83, str: 74, awr: 78, sta: 82, inj: 84, cat: 79, rte: 74, catchingTraffic: 78, release: 70, jump: 82, skinTone: 2, faceIdx: 12, hairIdx: 4, hairColor: 'black', tend: ['loves_medium_shots'], potential: 71, contract: { totalValue: 1.2, incentiveCap: 1.4, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.0, annualBreakdown: [ { year: 2026, cash: 1.2 } ] }, awards: [] },
      { num: 17, name: 'Anthony Goulding', pos: 'WR', ovr: 73, arch: 'Slot', role: 'Speed Utility Depth', age: 24, birthday: '2002-03-24', college: 'Oregon State', height: 68, weight: 172, experience_years: 2, clutch_factor: 70, draftYear: 2024, draftTeam: 'IND', draftRound: 5, draftPick: 142, spd: 93, acc: 94, agi: 91, str: 48, awr: 71, sta: 84, inj: 88, cat: 75, rte: 74, release: 70, jump: 80, skinTone: 2, faceIdx: 14, hairIdx: 2, hairColor: 'black', tend: ['loves_short_shots', 'yac_threat'], potential: 80, contract: { totalValue: 4.1, incentiveCap: 4.3, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.3, annualBreakdown: [ { year: 2026, cash: 1.0 } ] }, awards: [] },
      { num: 81, name: 'Colton Owen', pos: 'WR', ovr: 71, arch: 'Possession', role: 'Rookie Receiver Prospect', age: 22, birthday: '2003-11-04', college: 'Notre Dame', height: 75, weight: 215, experience_years: 0, clutch_factor: 71, draftYear: 2026, draftTeam: 'IND', draftRound: 5, draftPick: 145, spd: 86, acc: 88, agi: 83, str: 72, awr: 68, sta: 84, inj: 91, cat: 76, rte: 72, catchingTraffic: 76, release: 68, jump: 85, skinTone: 0, faceIdx: 16, hairIdx: 1, hairColor: 'brown', tend: ['loves_medium_shots', 'contested_catch'], potential: 83, contract: { totalValue: 4.15, incentiveCap: 4.3, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.15, annualBreakdown: [ { year: 2026, cash: 0.95 }, { year: 2027, cash: 1.0 } ] }, awards: [] },
      // Real Player: Tyler Warren (2026 Rookie Sensation)
{ num: 89, name: 'Tate Warner', pos: 'TE', ovr: 86, arch: 'Receiving', role: 'Franchise Starting TE', age: 23, birthday: '2002-11-01', college: 'Penn State', height: 78, weight: 257, experience_years: 0, clutch_factor: 88, draftYear: 2026, draftTeam: 'IND', draftRound: 1, draftPick: 15, spd: 84, acc: 88, agi: 85, str: 80, awr: 82, sta: 92, inj: 94, cat: 86, rte: 83, catchingTraffic: 85, spectacularCatch: 88, release: 76, jump: 88, juke: 74, breakTackle: 78, elusiveness: 72, changeOfDirection: 84, ballCarrying: 80, bsv: 78, blk: 76, leadBlocking: 70, impactBlocking: 75, skinTone: 0, faceIdx: 2, hairIdx: 2, hairColor: 'brown', tend: ['loves_medium_shots', 'Vertical_Threat', 'contested_catch'], potential: 92, contract: { totalValue: 16.4, incentiveCap: 16.4, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 16.4, annualBreakdown: [ { year: 2026, cash: 3.6 }, { year: 2027, cash: 4.0 }, { year: 2028, cash: 4.2 }, { year: 2029, cash: 4.6 } ] }, awards: [] },

// Real Player: Mo Alie-Cox (Veteran Inline Red-Zone Specialist)
{ num: 81, name: 'Marcus Alie-Cox', pos: 'TE', ovr: 77, arch: 'Blocking', role: 'Inline Rotational TE', age: 32, birthday: '1993-09-19', college: 'VCU', height: 77, weight: 267, experience_years: 8, clutch_factor: 80, draftYear: 2017, draftTeam: 'IND', draftRound: 7, draftPick: 257, spd: 76, acc: 80, agi: 74, str: 87, awr: 82, sta: 85, inj: 88, cat: 74, rte: 70, catchingTraffic: 79, release: 68, jump: 84, blk: 85, leadBlocking: 82, impactBlocking: 84, pbp: 72, rbp: 84, skinTone: 2, faceIdx: 6, hairIdx: 1, hairColor: 'black', tend: ['block_tight', 'block_inside', 'red_zone_target'], potential: 77, contract: { totalValue: 5.2, incentiveCap: 5.8, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 2.5, annualBreakdown: [ { year: 2026, cash: 5.2 } ] }, awards: [] },

// ── LEFT TACKLES (LT) ────────────────────────────────────────────────────────

{ num: 79, name: 'Barrett Raymond', pos: 'LT', ovr: 85, arch: 'Pass Protector', role: 'Franchise Left Tackle', age: 26, birthday: '1997-09-23', college: 'Central Michigan', height: 78, weight: 305, experience_years: 4, clutch_factor: 85, draftYear: 2022, draftTeam: 'IND', draftRound: 3, draftPick: 77, spd: 70, acc: 76, agi: 75, str: 91, awr: 87, sta: 92, inj: 89, blk: 86, leadBlocking: 80, impactBlocking: 84, pbp: 88, rbp: 83, pbf: 87, rbf: 81, potential: 89, contract: { totalValue: 5.4, incentiveCap: 5.8, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.4, annualBreakdown: [ { year: 2026, cash: 1.4 } ] }, awards: [] },
{ num: 73, name: 'Bryce Freeland', pos: 'LT', ovr: 74, arch: 'Pass Protector', role: 'Swing Tackle Depth', age: 24, birthday: '2001-05-03', college: 'BYU', height: 80, weight: 302, experience_years: 3, clutch_factor: 73, draftYear: 2023, draftTeam: 'IND', draftRound: 4, draftPick: 106, spd: 72, acc: 78, agi: 74, str: 86, awr: 77, sta: 86, inj: 88, blk: 75, leadBlocking: 71, impactBlocking: 74, pbp: 76, rbp: 72, pbf: 75, rbf: 70, potential: 79, contract: { totalValue: 4.4, incentiveCap: 4.7, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.35, annualBreakdown: [ { year: 2026, cash: 1.1 } ] }, awards: [] },

// ── LEFT GUARDS (LG) ────────────────────────────────────────────────────────


{ num: 61, name: 'Donald Tucker', pos: 'LG', ovr: 72, arch: 'Run Blocker', role: 'Interior Guard Depth', age: 23, birthday: '2003-01-20', college: 'Marshall', height: 75, weight: 304, experience_years: 2, clutch_factor: 71, draftYear: 2024, draftTeam: 'IND', draftRound: 7, draftPick: 240, spd: 62, acc: 68, agi: 64, str: 86, awr: 74, sta: 84, inj: 89, blk: 73, leadBlocking: 75, impactBlocking: 73, pbp: 68, rbp: 75, pbf: 66, rbf: 72, potential: 78, contract: { totalValue: 3.8, incentiveCap: 4.1, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.1, annualBreakdown: [ { year: 2026, cash: 0.95 }, { year: 2027, cash: 1.05 } ] }, awards: [] },

// ── CENTERS (C) ──────────────────────────────────────────────────────────────

{ num: 60, name: 'Travis Bortolini', pos: 'C', ovr: 77, arch: 'Athletic', role: 'Starting Center', age: 24, birthday: '2002-06-18', college: 'Wisconsin', height: 76, weight: 310, experience_years: 2, clutch_factor: 78, draftYear: 2024, draftTeam: 'IND', draftRound: 4, draftPick: 117, spd: 70, acc: 75, agi: 74, str: 88, awr: 81, sta: 90, inj: 91, blk: 79, leadBlocking: 81, impactBlocking: 78, pbp: 77, rbp: 79, pbf: 76, rbf: 77, potential: 86, contract: { totalValue: 4.6, incentiveCap: 4.9, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.8, annualBreakdown: [ { year: 2026, cash: 1.15 }, { year: 2027, cash: 1.25 } ] }, awards: [] },
{ num: 65, name: 'Jordan Morrissey', pos: 'C', ovr: 73, arch: 'Run Blocker', role: 'Interior Line Reserve', age: 28, birthday: '1998-06-09', college: 'Pittsburgh', height: 75, weight: 305, experience_years: 5, clutch_factor: 73, draftYear: 2021, draftTeam: 'LV', draftRound: 7, draftPick: 230, spd: 59, acc: 65, agi: 63, str: 85, awr: 78, sta: 84, inj: 84, blk: 74, leadBlocking: 73, impactBlocking: 71, pbp: 70, rbp: 75, pbf: 68, rbf: 72, potential: 73, contract: { totalValue: 1.2, incentiveCap: 1.4, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.0, annualBreakdown: [ { year: 2026, cash: 1.2 } ] }, awards: [] },

// ── RIGHT GUARDS (RG) ────────────────────────────────────────────────────────

{ num: 71, name: 'Marcus Goncalves', pos: 'RG', ovr: 76, arch: 'Run Blocker', role: 'Starting Right Guard', age: 25, birthday: '2001-01-26', college: 'Pittsburgh', height: 78, weight: 320, experience_years: 2, clutch_factor: 76, draftYear: 2024, draftTeam: 'IND', draftRound: 3, draftPick: 79, spd: 64, acc: 71, agi: 68, str: 89, awr: 78, sta: 88, inj: 89, blk: 77, leadBlocking: 79, impactBlocking: 80, pbp: 75, rbp: 78, pbf: 73, rbf: 76, potential: 83, contract: { totalValue: 5.2, incentiveCap: 5.5, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 1.2, annualBreakdown: [ { year: 2026, cash: 1.25 }, { year: 2027, cash: 1.35 } ] }, awards: [] },
{ num: 62, name: 'Jarred Farmer', pos: 'RG', ovr: 71, arch: 'Run Blocker', role: 'Interior Line Prospect', age: 22, birthday: '2004-03-12', college: 'Florida', height: 77, weight: 310, experience_years: 0, clutch_factor: 70, draftYear: 2026, draftTeam: 'IND', draftRound: 6, draftPick: 185, spd: 61, acc: 67, agi: 65, str: 87, awr: 68, sta: 84, inj: 91, blk: 72, leadBlocking: 74, impactBlocking: 73, pbp: 68, rbp: 73, pbf: 66, rbf: 71, potential: 82, contract: { totalValue: 4.1, incentiveCap: 4.3, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.15, annualBreakdown: [ { year: 2026, cash: 0.92 }, { year: 2027, cash: 0.98 } ] }, awards: [] },

// ── RIGHT TACKLES (RT) ────────────────────────────────────────────────────────

{ num: 75, name: 'Jason Travis', pos: 'RT', ovr: 73, arch: 'Run Blocker', role: 'Starting Right Tackle', age: 23, birthday: '2003-05-18', college: 'Iowa State', height: 79, weight: 315, experience_years: 0, clutch_factor: 72, draftYear: 2026, draftTeam: 'IND', draftRound: 5, draftPick: 146, spd: 65, acc: 71, agi: 68, str: 88, awr: 70, sta: 85, inj: 92, blk: 74, leadBlocking: 76, impactBlocking: 75, pbp: 71, rbp: 75, pbf: 69, rbf: 72, potential: 84, contract: { totalValue: 4.2, incentiveCap: 4.4, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.18, annualBreakdown: [ { year: 2026, cash: 0.95 }, { year: 2027, cash: 1.01 } ] }, awards: [] },
{ num: 78, name: 'Logan Tenuta', pos: 'RT', ovr: 71, arch: 'Pass Protector', role: 'Veteran Tackle Depth', age: 27, birthday: '1999-02-14', college: 'Virginia Tech', height: 81, weight: 322, experience_years: 4, clutch_factor: 71, draftYear: 2022, draftTeam: 'BUF', draftRound: 6, draftPick: 209, spd: 59, acc: 66, agi: 64, str: 87, awr: 75, sta: 82, inj: 84, blk: 72, leadBlocking: 68, impactBlocking: 72, pbp: 74, rbp: 70, pbf: 73, rbf: 68, potential: 73, contract: { totalValue: 1.2, incentiveCap: 1.4, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.0, annualBreakdown: [ { year: 2026, cash: 1.2 } ] }, awards: [] },

// ── EDGE RUSHERS (REDGE / LEDGE) ─────────────────────────────────────────────

{ num: 97, name: 'Lucas Latimer', pos: 'RE', ovr: 87, arch: 'Pass Rusher', role: 'Franchise Elite Edge', age: 25, birthday: '2000-12-31', college: 'UCLA', height: 77, weight: 265, experience_years: 2, clutch_factor: 88, draftYear: 2024, draftTeam: 'IND', draftRound: 1, draftPick: 15, spd: 84, acc: 91, agi: 86, str: 84, awr: 85, sta: 90, inj: 91, pbp: 52, rbp: 72, powerMoves: 82, finesseMoves: 90, playRecognition: 84, tak: 78, psr: 88, cov: 35, hitPower: 81, potential: 93, contract: { totalValue: 17.0, incentiveCap: 17.0, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 17.0, annualBreakdown: [ { year: 2026, cash: 4.25 } ] }, awards: [] },
{ num: 91, name: 'Marcus Clement', pos: 'RE', ovr: 76, arch: 'Run Blocker', role: 'Edge Defender Depth', age: 28, birthday: '1997-12-30', college: 'Texas A&M', height: 77, weight: 270, experience_years: 4, clutch_factor: 75, draftYear: 2022, draftTeam: 'NYJ', draftRound: 4, draftPick: 117, spd: 78, acc: 83, agi: 76, str: 84, awr: 78, sta: 85, inj: 88, pbp: 62, rbp: 74, powerMoves: 78, finesseMoves: 68, playRecognition: 76, tak: 75, psr: 74, hitPower: 79, potential: 77, contract: { totalValue: 2.5, incentiveCap: 2.8, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.5, annualBreakdown: [ { year: 2026, cash: 2.5 } ] }, awards: [] },
{ num: 93, name: 'Corey Curtis', pos: 'RE', ovr: 73, arch: 'Situational Rusher', role: 'Rookie Pass Rush Depth', age: 22, birthday: '2004-03-12', college: 'Ohio State', height: 75, weight: 255, experience_years: 0, clutch_factor: 71, draftYear: 2026, draftTeam: 'IND', draftRound: 5, draftPick: 147, spd: 82, acc: 86, agi: 80, str: 76, awr: 68, sta: 84, inj: 91, playRecognition: 68, tak: 71, psr: 71, hitPower: 75, potential: 83, contract: { totalValue: 4.15, incentiveCap: 4.3, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.16, annualBreakdown: [ { year: 2026, cash: 0.95 } ] }, awards: [] },
{ num: 94, name: 'Austin Kendrick', pos: 'LE', ovr: 81, arch: 'Speed Rusher', role: 'Starting Left Edge', age: 29, birthday: '1996-05-03', college: 'LSU', height: 77, weight: 240, experience_years: 8, clutch_factor: 83, draftYear: 2018, draftTeam: 'OAK', draftRound: 3, draftPick: 87, spd: 85, acc: 88, agi: 86, str: 78, awr: 84, sta: 88, inj: 84, pbp: 48, rbp: 64, powerMoves: 74, finesseMoves: 84, playRecognition: 82, tak: 74, psr: 83, cov: 38, hitPower: 76, potential: 81, contract: { totalValue: 21.0, incentiveCap: 23.0, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 12.0, annualBreakdown: [ { year: 2026, cash: 7.0 } ] }, awards: [] },
{ num: 90, name: 'Jordan Tuim', pos: 'LE', ovr: 77, arch: 'Run Blocker', role: 'Rookie Edge Defender', age: 23, birthday: '2003-04-16', college: 'Ohio State', height: 76, weight: 270, experience_years: 0, clutch_factor: 76, draftYear: 2026, draftTeam: 'IND', draftRound: 3, draftPick: 78, spd: 79, acc: 84, agi: 78, str: 85, awr: 72, sta: 86, inj: 93, pbp: 65, rbp: 76, powerMoves: 80, finesseMoves: 72, playRecognition: 72, tak: 76, psr: 75, hitPower: 78, potential: 87, contract: { totalValue: 5.4, incentiveCap: 5.7, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 1.35, annualBreakdown: [ { year: 2026, cash: 1.15 }, { year: 2027, cash: 1.25 } ] }, awards: [] },
{ num: 44, name: 'Gavin Garrison', pos: 'LE', ovr: 70, arch: 'Speed Rusher', role: 'Edge Roster Depth', age: 23, birthday: '2003-01-20', college: 'Northern Illinois', height: 76, weight: 242, experience_years: 1, clutch_factor: 68, draftYear: 2025, draftTeam: 'IND', draftRound: 6, draftPick: 179, spd: 83, acc: 86, agi: 82, str: 72, awr: 67, sta: 83, inj: 88, playRecognition: 66, tak: 68, psr: 70, hitPower: 73, potential: 78, contract: { totalValue: 2.1, incentiveCap: 2.3, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.1, annualBreakdown: [ { year: 2026, cash: 1.0 } ] }, awards: [] },

// ── DEFENSIVE TACKLES (DT) ───────────────────────────────────────────────────

{ num: 99, name: 'David Buckman', pos: 'DT', ovr: 90, arch: 'Interior Penetrator', role: 'Franchise Interior Leader', age: 32, birthday: '1994-03-17', college: 'Oregon', height: 79, weight: 295, experience_years: 10, clutch_factor: 92, draftYear: 2016, draftTeam: 'SF', draftRound: 1, draftPick: 7, spd: 72, acc: 82, agi: 74, str: 93, awr: 94, sta: 89, inj: 91, playRecognition: 94, tak: 88, psr: 90, hitPower: 86, pbp: 84, rbp: 90, powerMoves: 91, finesseMoves: 83, potential: 90, contract: { totalValue: 84.0, incentiveCap: 88.0, yearsRemaining: 1, expiryYear: 2027, noTradeClause: true, rollingGuarantee: 56.3, annualBreakdown: [ { year: 2026, cash: 21.0 } ] }, awards: [ { icon: "🏆", label: "ALL-IRON SELECTION", desc: "First-Team All-Pro Interior Disruptor", year: 2024 } ] },
{ num: 92, name: 'Caleb Woodard', pos: 'DT', ovr: 76, arch: 'Interior Penetrator', role: 'Interior Line Rotation', age: 24, birthday: '2002-03-03', college: 'Auburn', height: 76, weight: 285, experience_years: 3, clutch_factor: 74, draftYear: 2023, draftTeam: 'GB', draftRound: 4, draftPick: 116, spd: 73, acc: 80, agi: 75, str: 86, awr: 77, sta: 85, inj: 86, playRecognition: 76, tak: 74, psr: 76, hitPower: 75, potential: 82, contract: { totalValue: 4.3, incentiveCap: 4.6, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.6, annualBreakdown: [ { year: 2026, cash: 1.1 } ] }, awards: [] },
{ num: 90, name: 'Garrett Stone', pos: 'DT', ovr: 85, arch: 'Run Wall', role: 'Starting Nose Tackle', age: 33, birthday: '1993-05-25', college: 'Albany', height: 76, weight: 315, experience_years: 10, clutch_factor: 86, draftYear: 2016, draftTeam: 'IND', draftRound: 7, draftPick: 255, spd: 59, acc: 69, agi: 61, str: 95, awr: 89, sta: 86, inj: 92, playRecognition: 91, tak: 89, psr: 76, hitPower: 86, pbp: 82, rbp: 92, powerMoves: 82, finesseMoves: 58, potential: 85, contract: { totalValue: 39.0, incentiveCap: 41.0, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 25.7, annualBreakdown: [ { year: 2026, cash: 13.0 }, { year: 2027, cash: 13.5 } ] }, awards: [] },
{ num: 98, name: 'Derrick Newton', pos: 'DT', ovr: 77, arch: 'Nose Tackle', role: 'Interior Run Blocker Depth', age: 30, birthday: '1995-10-01', college: 'Florida State', height: 73, weight: 312, experience_years: 8, clutch_factor: 78, draftYear: 2018, draftTeam: 'KC', draftRound: 3, draftPick: 75, spd: 56, acc: 66, agi: 60, str: 90, awr: 81, sta: 82, inj: 88, playRecognition: 80, tak: 79, psr: 70, hitPower: 82, potential: 77, contract: { totalValue: 2.6, incentiveCap: 2.9, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.8, annualBreakdown: [ { year: 2026, cash: 2.6 } ] }, awards: [ { icon: "🏆", label: "WORLD CHAMPION x2", desc: "Super Bowl Title Scale Holder", year: 2020 } ] },
{ num: 95, name: 'Jarred Turner', pos: 'DT', ovr: 75, arch: 'Interior Penetrator', role: 'Interior Line Reserve', age: 30, birthday: '1992-10-08', college: 'Notre Dame', height: 78, weight: 295, experience_years: 8, clutch_factor: 73, draftYear: 2015, draftTeam: 'MIA', draftRound: 1, draftPick: 14, spd: 71, acc: 77, agi: 72, str: 87, awr: 80, sta: 83, inj: 80, playRecognition: 78, tak: 73, psr: 75, hitPower: 74, potential: 75, contract: { totalValue: 1.5, incentiveCap: 1.8, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.0, annualBreakdown: [ { year: 2026, cash: 1.5 } ] }, awards: [] },

      // ── MIDDLE LINEBACKERS (MLB) ─────────────────────────────────────────────────

{ num: 11, name: 'Christian Adams', pos: 'MLB', ovr: 78, arch: 'Field General', role: 'Starting Middle Linebacker', age: 22, birthday: '2004-03-10', college: 'Georgia', height: 73, weight: 235, experience_years: 1, clutch_factor: 78, draftYear: 2025, draftTeam: 'IND', draftRound: 2, draftPick: 46, spd: 85, acc: 88, agi: 84, str: 79, awr: 78, sta: 89, inj: 91, playRecognition: 78, tak: 81, psr: 68, cov: 74, hitPower: 83, zoneCoverage: 75, manCoverage: 66, press: 40, potential: 88, contract: { totalValue: 5.8, incentiveCap: 6.2, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 2.5, annualBreakdown: [ { year: 2026, cash: 1.35 } ] }, awards: [] },
{ num: 43, name: 'Austin Armstrong', pos: 'MLB', ovr: 73, arch: 'Run Stuffer', role: 'Linebacker Depth Rotation', age: 24, birthday: '2001-09-05', college: 'UNLV', height: 74, weight: 230, experience_years: 2, clutch_factor: 72, draftYear: 2024, draftTeam: 'LV', draftRound: 7, draftPick: 223, spd: 82, acc: 85, agi: 80, str: 78, awr: 73, sta: 84, inj: 86, playRecognition: 72, tak: 75, psr: 60, cov: 65, hitPower: 79, zoneCoverage: 66, manCoverage: 58, press: 35, potential: 79, contract: { totalValue: 2.1, incentiveCap: 2.3, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.1, annualBreakdown: [ { year: 2026, cash: 1.0 } ] }, awards: [] },
{ num: 40, name: 'Wesley Woodward', pos: 'MLB', ovr: 70, arch: 'Coverage LB', role: 'Linebacker Depth', age: 23, birthday: '2002-11-20', college: 'LSU', height: 74, weight: 225, experience_years: 1, clutch_factor: 68, draftYear: 2025, draftTeam: 'IND', draftRound: 7, draftPick: 238, spd: 83, acc: 85, agi: 82, str: 74, awr: 68, sta: 83, inj: 88, playRecognition: 68, tak: 71, psr: 58, cov: 71, hitPower: 74, zoneCoverage: 72, manCoverage: 64, press: 40, potential: 76, contract: { totalValue: 1.8, incentiveCap: 2.0, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.0, annualBreakdown: [ { year: 2026, cash: 0.88 } ] }, awards: [] },
{ num: 41, name: 'Braden Barrett', pos: 'MLB', ovr: 69, arch: 'Run Stuffer', role: 'Rookie Linebacker Depth', age: 22, birthday: '2004-02-05', college: 'Oregon', height: 74, weight: 225, experience_years: 0, clutch_factor: 70, draftYear: 2026, draftTeam: 'IND', draftRound: 6, draftPick: 191, spd: 81, acc: 84, agi: 79, str: 76, awr: 65, sta: 82, inj: 90, playRecognition: 65, tak: 72, psr: 55, cov: 58, hitPower: 75, zoneCoverage: 62, manCoverage: 52, press: 30, potential: 81, contract: { totalValue: 4.1, incentiveCap: 4.3, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.12, annualBreakdown: [ { year: 2026, cash: 0.9 } ] }, awards: [] },
{ num: 47, name: 'Trevon Campbell', pos: 'MLB', ovr: 68, arch: 'Run-Stuffing LB', role: 'Linebacker Roster Depth', age: 24, birthday: '2002-05-18', college: 'Dartmouth', height: 74, weight: 230, experience_years: 1, clutch_factor: 66, draftYear: 2025, draftTeam: 'IND', draftRound: 7, draftPick: 248, spd: 80, acc: 83, agi: 78, str: 75, awr: 62, sta: 82, inj: 87, playRecognition: 62, tak: 74, psr: 52, cov: 60, hitPower: 72, zoneCoverage: 60, manCoverage: 50, press: 30, potential: 74, contract: { totalValue: 1.8, incentiveCap: 2.0, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.0, annualBreakdown: [ { year: 2026, cash: 0.85 } ] }, awards: [] },

// ── OUTSIDE LINEBACKERS (OLB) ────────────────────────────────────────────────

{ num: 59, name: 'Aaron Davis', pos: 'OLB', ovr: 79, arch: 'Versatile Coverage LB', role: 'Starting Outside Linebacker', age: 28, birthday: '1998-03-05', college: 'Appalachian State', height: 74, weight: 230, experience_years: 6, clutch_factor: 80, draftYear: 2020, draftTeam: 'CIN', draftRound: 4, draftPick: 107, spd: 84, acc: 86, agi: 84, str: 75, awr: 81, sta: 87, inj: 85, playRecognition: 81, tak: 78, psr: 65, cov: 77, hitPower: 76, zoneCoverage: 76, manCoverage: 70, press: 45, potential: 79, contract: { totalValue: 13.5, incentiveCap: 15.0, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 4.5, annualBreakdown: [ { year: 2026, cash: 6.5 } ] }, awards: [] },
{ num: 48, name: 'Jordan Carlton', pos: 'OLB', ovr: 77, arch: 'Coverage LB', role: 'Linebacker Depth Rotation', age: 23, birthday: '2002-12-14', college: 'FIU', height: 75, weight: 220, experience_years: 2, clutch_factor: 76, draftYear: 2024, draftTeam: 'IND', draftRound: 5, draftPick: 151, spd: 86, acc: 88, agi: 86, str: 73, awr: 76, sta: 86, inj: 89, playRecognition: 75, tak: 76, psr: 62, cov: 78, hitPower: 75, zoneCoverage: 79, manCoverage: 73, press: 40, potential: 85, contract: { totalValue: 4.2, incentiveCap: 4.5, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.35, annualBreakdown: [ { year: 2026, cash: 1.05 } ] }, awards: [] },

      // ── CORNERBACKS (CB) ─────────────────────────────────────────────────────────

{ num: 1, name: 'Sutton Garrison', pos: 'CB', ovr: 96, arch: 'Shutdown Corner', role: 'Franchise Elite CB', age: 25, birthday: '2000-08-31', college: 'Cincinnati', height: 75, weight: 190, experience_years: 4, clutch_factor: 94, draftYear: 2022, draftTeam: 'NYJ', draftRound: 1, draftPick: 4, spd: 93, acc: 94, agi: 93, str: 66, awr: 95, sta: 94, inj: 92, cat: 82, changeOfDirection: 93, playRecognition: 94, bsv: 74, tak: 72, cov: 96, hitPower: 65, zoneCoverage: 92, manCoverage: 97, press: 96, potential: 97, contract: { totalValue: 38.2, incentiveCap: 38.2, yearsRemaining: 1, expiryYear: 2027, noTradeClause: true, rollingGuarantee: 38.2, annualBreakdown: [ { year: 2026, cash: 9.55 } ] }, awards: [ { icon: "🏆", label: "ALL-IRON SELECTION", desc: "Multi-Year First-Team All-Pro", year: 2024 } ] },
{ num: 40, name: 'Jordan Jameson', pos: 'CB', ovr: 79, arch: 'Zone Coverer', role: 'Starting Boundary CB', age: 26, birthday: '2000-07-25', college: 'Texas A&M', height: 74, weight: 200, experience_years: 4, clutch_factor: 78, draftYear: 2022, draftTeam: 'IND', draftRound: 7, draftPick: 239, spd: 90, acc: 91, agi: 88, str: 60, awr: 81, sta: 90, inj: 88, cat: 71, changeOfDirection: 87, playRecognition: 80, bsv: 68, tak: 65, cov: 79, zoneCoverage: 82, manCoverage: 76, press: 74, potential: 82, contract: { totalValue: 4.3, incentiveCap: 4.6, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.2, annualBreakdown: [ { year: 2026, cash: 1.1 } ] }, awards: [] },
{ num: 24, name: 'Reggie Carter', pos: 'CB', ovr: 77, arch: 'Man Coverage Corner', role: 'Nickel CB Rotation', age: 22, birthday: '2004-02-14', college: 'Alabama', height: 72, weight: 185, experience_years: 1, clutch_factor: 76, draftYear: 2025, draftTeam: 'IND', draftRound: 2, draftPick: 52, spd: 91, acc: 92, agi: 90, str: 58, awr: 76, sta: 88, inj: 90, cat: 73, changeOfDirection: 89, playRecognition: 74, bsv: 65, tak: 62, cov: 77, zoneCoverage: 73, manCoverage: 79, press: 78, potential: 86, contract: { totalValue: 5.6, incentiveCap: 6.0, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 2.1, annualBreakdown: [ { year: 2026, cash: 1.35 } ] }, awards: [] },
{ num: 35, name: 'Channing Winters', pos: 'CB', ovr: 88, arch: 'Press Man', role: 'Starting Boundary CB', age: 30, birthday: '1996-05-16', college: 'Middle Tennessee', height: 73, weight: 196, experience_years: 8, clutch_factor: 89, draftYear: 2018, draftTeam: 'KC', draftRound: 4, draftPick: 112, spd: 92, acc: 92, agi: 91, str: 64, awr: 89, sta: 92, inj: 86, cat: 78, changeOfDirection: 91, playRecognition: 89, bsv: 70, tak: 68, cov: 88, zoneCoverage: 84, manCoverage: 89, press: 90, potential: 88, contract: { totalValue: 40.5, incentiveCap: 44.0, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 21.0, annualBreakdown: [ { year: 2026, cash: 13.5 }, { year: 2027, cash: 14.5 } ] }, awards: [ { icon: "🏟️", label: "PRO BOWL SELECTION", desc: "Elite Sub-Package Threat", year: 2024 } ] },
{ num: 29, name: 'Cameron Taylor', pos: 'CB', ovr: 84, arch: 'Physical Boundary Back', role: 'Starting Slot Nickel', age: 26, birthday: '1999-10-15', college: 'Nebraska', height: 71, weight: 205, experience_years: 4, clutch_factor: 85, draftYear: 2022, draftTeam: 'CIN', draftRound: 2, draftPick: 60, spd: 91, acc: 93, agi: 90, str: 70, awr: 84, sta: 91, inj: 88, cat: 75, changeOfDirection: 90, playRecognition: 83, bsv: 72, tak: 74, cov: 83, zoneCoverage: 79, manCoverage: 84, press: 85, potential: 87, contract: { totalValue: 6.2, incentiveCap: 6.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 2.2, annualBreakdown: [ { year: 2026, cash: 1.55 } ] }, awards: [] },

// ── SAFETIES: SS / FS ───────────────────────────────────────────────────────

{ num: 32, name: 'Aaron Hawkins', pos: 'SS', ovr: 80, arch: 'Playmaking Safety', role: 'Starting Strong Safety', age: 22, birthday: '2004-03-12', college: 'Houston', height: 72, weight: 195, experience_years: 0, clutch_factor: 80, draftYear: 2026, draftTeam: 'IND', draftRound: 2, draftPick: 47, spd: 89, acc: 91, agi: 88, str: 72, awr: 74, sta: 90, inj: 93, playRecognition: 74, tak: 76, cov: 80, hitPower: 79, zoneCoverage: 81, manCoverage: 74, press: 65, potential: 89, contract: { totalValue: 5.4, incentiveCap: 5.8, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 1.35, annualBreakdown: [ { year: 2026, cash: 1.15 } ] }, awards: [] },
{ num: 28, name: 'Harold Warner', pos: 'SS', ovr: 82, arch: 'Run-Stuffing Safety', role: 'Backup Strong Safety', age: 24, birthday: '2001-12-05', college: 'Wisconsin', height: 74, weight: 211, experience_years: 1, clutch_factor: 82, draftYear: 2025, draftTeam: 'IND', draftRound: 3, draftPick: 79, spd: 88, acc: 89, agi: 87, str: 76, awr: 79, sta: 91, inj: 90, playRecognition: 81, tak: 82, cov: 78, hitPower: 83, zoneCoverage: 79, manCoverage: 71, press: 62, potential: 87, contract: { totalValue: 4.8, incentiveCap: 5.1, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 1.1, annualBreakdown: [ { year: 2026, cash: 1.15 } ] }, awards: [] },
{ num: 33, name: 'Darian Scott', pos: 'SS', ovr: 73, arch: 'Hybrid Safety', role: 'Safety Roster Depth', age: 27, birthday: '1998-10-31', college: 'California', height: 74, weight: 208, experience_years: 3, clutch_factor: 70, draftYear: 2023, draftTeam: 'LAC', draftRound: 7, draftPick: 238, spd: 86, acc: 88, agi: 85, str: 68, awr: 74, sta: 84, inj: 82, playRecognition: 72, tak: 73, cov: 72, hitPower: 74, zoneCoverage: 74, manCoverage: 66, press: 55, potential: 75, contract: { totalValue: 1.2, incentiveCap: 1.4, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.1, annualBreakdown: [ { year: 2026, cash: 1.2 } ] }, awards: [] },
{ num: 26, name: 'Corey Bennett', pos: 'FS', ovr: 85, arch: 'Deep Centerfielder', role: 'Starting Free Safety', age: 28, birthday: '1997-07-19', college: 'California', height: 73, weight: 200, experience_years: 6, clutch_factor: 86, draftYear: 2020, draftTeam: 'LAR', draftRound: 4, draftPick: 126, spd: 89, acc: 91, agi: 89, str: 70, awr: 86, sta: 91, inj: 88, cat: 78, playRecognition: 86, tak: 77, cov: 84, hitPower: 72, zoneCoverage: 86, manCoverage: 75, press: 60, potential: 85, contract: { totalValue: 22.35, incentiveCap: 24.0, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 11.0, annualBreakdown: [ { year: 2026, cash: 7.45 } ] }, awards: [] },
{ num: 36, name: 'Jordan Owens', pos: 'FS', ovr: 75, arch: 'Coverage Safety', role: 'Backup Free Safety Depth', age: 31, birthday: '1995-07-22', college: 'Missouri Western', height: 75, weight: 210, experience_years: 7, clutch_factor: 80, draftYear: 2018, draftTeam: 'ARI', draftRound: 7, draftPick: 256, spd: 86, acc: 88, agi: 83, str: 73, awr: 78, sta: 85, inj: 91, playRecognition: 78, tak: 75, cov: 74, hitPower: 76, zoneCoverage: 75, manCoverage: 65, potential: 75, contract: { totalValue: 1.5, incentiveCap: 1.8, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.3, annualBreakdown: [ { year: 2026, cash: 1.5 } ] }, awards: [] },
{ num: 31, name: 'Trenton Washington', pos: 'FS', ovr: 71, arch: 'Coverage Safety', role: 'Safety Depth Prospect', age: 23, birthday: '2003-04-14', college: 'Texas', height: 74, weight: 205, experience_years: 0, clutch_factor: 68, draftYear: 2026, draftTeam: 'IND', draftRound: 6, draftPick: 186, spd: 87, acc: 88, agi: 84, str: 64, awr: 68, sta: 84, inj: 91, playRecognition: 68, tak: 68, cov: 70, hitPower: 70, zoneCoverage: 72, manCoverage: 62, potential: 82, contract: { totalValue: 4.1, incentiveCap: 4.3, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.15, annualBreakdown: [ { year: 2026, cash: 0.92 } ] }, awards: [] },

      // ── SPECIAL TEAMS (ST) ───────────────────────────────────────────────────────

{ num: 19, name: 'Bradley Garrison', pos: 'K', ovr: 78, arch: 'Accuracy', role: 'Starting Placekicker', age: 24, birthday: '1998-11-05', college: 'Notre Dame', height: 67, weight: 156, experience_years: 3, clutch_factor: 84, draftYear: 2023, draftTeam: 'NO', draftRound: 7, draftPick: 257, spd: 71, acc: 73, agi: 66, str: 55, awr: 81, sta: 93, inj: 95, thp: 35, tha: 35, powerMoves: 83, finesseMoves: 86, potential: 82, contract: { totalValue: 3.4, incentiveCap: 3.7, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.2, annualBreakdown: [ { year: 2026, cash: 1.1 } ] }, awards: [] },
{ num: 16, name: 'Sterling Shepard', pos: 'K', ovr: 72, arch: 'Power Leg', role: 'Backup Kicker / Depth', age: 25, birthday: '1999-11-20', college: 'Notre Dame', height: 74, weight: 201, experience_years: 2, clutch_factor: 74, draftYear: 2024, draftTeam: 'IND', draftRound: 7, draftPick: 254, spd: 70, acc: 71, agi: 64, str: 58, awr: 71, sta: 90, inj: 92, thp: 35, tha: 35, powerMoves: 85, finesseMoves: 74, potential: 79, contract: { totalValue: 1.8, incentiveCap: 2.1, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.1, annualBreakdown: [ { year: 2026, cash: 0.85 } ] }, awards: [] },
{ num: 2, name: 'Raymond Sanders', pos: 'P', ovr: 80, arch: 'Directional', role: 'Starting Punter', age: 32, birthday: '1994-09-08', college: 'Hawaii', height: 72, weight: 208, experience_years: 9, clutch_factor: 83, draftYear: 2017, draftTeam: 'IND', draftRound: 7, draftPick: 256, spd: 65, acc: 68, agi: 62, str: 66, awr: 86, sta: 94, inj: 94, thp: 55, tha: 45, powerMoves: 85, finesseMoves: 86, potential: 80, contract: { totalValue: 11.6, incentiveCap: 12.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 4.8, annualBreakdown: [ { year: 2026, cash: 2.9 } ] }, awards: [] },
    ],
  },
  JAX: {
    abbr: 'JAX', team: 'Jacksonville J',
    coaching: { hc: 'Liam Coen', off: 'Air Raid', def: 'Man Coverage', fourthDownAggression: 76, tempo: 'Fast', notes: 'Spread + RPO concepts; aggressive 4th-down calls' },
    players: [
      { num: 16, name: 'Trey Lawson', pos: 'QB', ovr: 82, arch: 'Gunslinger', role: 'Starting QB', age: 26, birthday: '1999-10-06', college: 'Clemson', height: 78, weight: 220, experience_years: 5, clutch_factor: 80, draftYear: 2021, draftTeam: 'JAX', draftRound: 1, draftPick: 1, spd: 80, acc: 82, agi: 78, str: 68, awr: 82, sta: 86, inj: 80, thp: 90, tha: 83, throwOnRun: 84, throwUnderPressure: 78, breakSack: 80, playAction: 82, skinTone: 2, faceIdx: 4, hairIdx: 4, hairColor: 'blonde', tend: ['play_action', 'aggressive_deep'], potential: 88, contract: { totalValue: 55.0, incentiveCap: 62.0, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 28.0, annualBreakdown: [ { year: 2026, cash: 18.0 }, { year: 2027, cash: 18.5 }, { year: 2028, cash: 18.5 } ] }, awards: [] },
      { num:11, name:'N. Mullens',       pos:'QB',  ovr:70, age: 26, experience_years: 4, arch:'Field General',  spd:68, awr:80, thp:80, tha:84, tend:['safe_decisions','quick_release'] },
      { num:27, name:'B. Tuten', pos:'RB',  ovr:79, age: 25, experience_years: 3, arch:'Elusive',        spd:80, agi:80, cat:72, awr:70, sta:84, tend:['home_run_hitter','cutback'] },
      { num:20, name:'T. Bigsby',      pos:'RB',  ovr:78, age: 23, experience_years: 1, arch:'Power',          spd:84, str:88, awr:78, tend:['break_tackles'] },
      { num: 5, name:'B. Thomas Jr.',  pos:'WR',  ovr:83, age: 24, experience_years: 2, arch:'Possession',     spd:88, str:84, cat:83, rte:81, awr:80, tend:['contested_catch','red_zone_target'] },
      { num:18, name:'D. Davis',       pos:'WR',  ovr:74, age: 27, experience_years: 5, arch:'Deep Threat',    spd:96, cat:78, rte:74, tend:['deep_threat'] },
      { num:14, name:'C. Kirk',        pos:'WR',  ovr:80, age: 25, experience_years: 3, arch:'Route Technician', spd:84, cat:84, rte:88, awr:82, tend:['crisp_routes'] },
      { num:88, name:'E. Engram',      pos:'TE',  ovr:84, age: 28, experience_years: 6, arch:'Receiving',      spd:84, cat:88, rte:84, awr:82, tend:['yac_threat'] },
      { num:78, name:'C. Robinson',    pos:'LT',  ovr:84, age: 27, experience_years: 5, arch:'Pass Protector', str:88, agi:80, awr:84 },
      { num:73, name:'E. Cushenberry', pos:'LG',  ovr:78, age: 29, experience_years: 7, arch:'Run Blocker',    str:84, awr:78 },
      { num:77, name:'M. Cox',         pos:'C',   ovr:74, age: 27, experience_years: 5, arch:'Pass Protector', str:80, awr:78 },
      { num:71, name:'B. Scherff',     pos:'RG',  ovr:84, age: 29, experience_years: 7, arch:'Run Blocker',    str:90, awr:88, tend:['pull_blocker'] },
      { num:74, name:'A. Cleveland',   pos:'RT',  ovr:74, age: 27, experience_years: 5, arch:'Pass Protector', str:84, awr:74 },
      { num:99, name:'D. Walker',      pos:'DT',  ovr:78, age: 25, experience_years: 3, arch:'Pass Rusher',    str:84, psr:82 },
      { num:91, name:'A. Hamilton',    pos:'DT',  ovr:74, age: 25, experience_years: 3, arch:'Run Stopper',    str:88, tak:80 },
      { num:55, name:'J. Allen',       pos:'LE',  ovr:88, age: 31, experience_years: 9, arch:'Pass Rusher',    spd:88, str:88, psr:90, awr:84, tend:['edge_speed','bull_rush'] },
      { num:90, name:'T. Hines-Allen', pos:'RE',  ovr:80, age: 27, experience_years: 5, arch:'Pass Rusher',    spd:84, psr:84 },
      { num:54, name:'F. Oluokun',     pos:'MLB', ovr:88, age: 29, experience_years: 7, arch:'Hybrid',         spd:86, tak:90, cov:84, awr:88, tend:['zone_drop'] },
      { num:44, name:'D. Lloyd',       pos:'OLB', ovr:78, age: 27, experience_years: 5, arch:'Hybrid',         spd:84, tak:84, cov:78 },
      { num:23, name:'T. Campbell',    pos:'CB',  ovr:84, age: 25, experience_years: 3, arch:'Hybrid',         spd:88, cov:86, awr:80, tend:['press_man'] },
      { num:24, name:'M. Lenoir',      pos:'CB',  ovr:78, age: 25, experience_years: 3, arch:'Hybrid',         spd:88, cov:80 },
      { num:31, name:'A. Wingard',     pos:'FS',  ovr:78, age: 29, experience_years: 7, arch:'Ball Hawk',      spd:84, cov:84, awr:80 },
      { num: 7, name:'A. Cisco',       pos:'SS',  ovr:78, age: 25, experience_years: 3, arch:'Ball Hawk',      spd:84, cov:82, awr:80, tend:['jump_routes'] },
      { num: 4, name:'C. Little',      pos:'K',   ovr:78, age: 28, experience_years: 6, arch:'Power Leg',      str:88, awr:78 },
      { num: 9, name:'L. Cooke',       pos:'P',   ovr:80, age: 27, experience_years: 5, arch:'Power Leg',      str:88, awr:80 },
    ],
  },
  TEN: {
    abbr: 'TEN', team: 'Tennessee T',
    coaching: { hc: 'Brian Callahan', off: 'Vertical Attack', def: 'Hybrid', fourthDownAggression: 70, tempo: 'Fast', notes: 'Three-way quarterback competition with Tristan Pace leading a versatile four-back rotation' },
    players: [
      // Real Player: Cam Ward (2025 High-Aura Rookie Sensation Out of Miami)
      { num: 1, name: 'Gavin Sterling', pos: 'QB', ovr: 83, arch: 'Dual Threat', role: 'Franchise Dynamic QB', age: 24, birthday: '2002-05-25', college: 'Miami', height: 74, weight: 223, experience_years: 1, clutch_factor: 88, draftYear: 2025, draftTeam: 'NYG', draftRound: 1, draftPick: 5, spd: 84, acc: 88, agi: 86, str: 72, awr: 81, sta: 92, inj: 90, thp: 91, tha: 84, throwOnRun: 88, throwUnderPressure: 84, breakSack: 85, playAction: 80, skinTone: 2, faceIdx: 1, hairIdx: 3, hairColor: 'black', tend: ['scramble_often', 'escape_pressure', 'play_action', 'throw_on_run'], potential: 93, contract: { totalValue: 34.2, incentiveCap: 34.2, yearsRemaining: 3, expiryYear: 2029, noTradeClause: true, rollingGuarantee: 34.2, annualBreakdown: [ { year: 2026, cash: 7.8 }, { year: 2027, cash: 8.5 } ] }, awards: [ { icon: "🏆", label: "ALL-ROOKIE SELECTION", desc: "Breakout Debut Campaign Sensation", year: 2025 } ] },

      // Real Player: Mitchell Trubisky (Experienced Veteran Backup Signal Caller)
      { num: 10, name: 'Matthew Trumbull', pos: 'QB', ovr: 73, arch: 'Veteran', role: 'Primary Backup QB', age: 32, birthday: '1994-08-20', college: 'North Carolina', height: 74, weight: 220, experience_years: 9, clutch_factor: 75, draftYear: 2017, draftTeam: 'CHI', draftRound: 1, draftPick: 2, spd: 74, acc: 78, agi: 73, str: 70, awr: 76, sta: 84, inj: 85, thp: 86, tha: 76, throwOnRun: 78, throwUnderPressure: 72, breakSack: 72, playAction: 76, skinTone: 0, faceIdx: 3, hairIdx: 1, hairColor: 'brown', tend: ['pocket_passer', 'check_down', 'safe_decisions'], potential: 73, contract: { totalValue: 2.5, incentiveCap: 2.8, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.5, annualBreakdown: [ { year: 2026, cash: 2.5 } ] }, awards: [] },

      // ── RUNNING BACKS (RB) ───────────────────────────────────────────────────────

      // Real Player: Tony Pollard (Elite Elusive Speed Back Anchor)
      { num: 20, name: 'Tyler Preston', pos: 'RB', ovr: 86, arch: 'Elusive', role: 'Franchise Starting Back', age: 29, birthday: '1997-04-30', college: 'Memphis', height: 72, weight: 209, experience_years: 7, clutch_factor: 87, draftYear: 2019, draftTeam: 'DAL', draftRound: 4, draftPick: 128, spd: 91, acc: 92, agi: 89, str: 74, awr: 86, sta: 91, inj: 88, juke: 88, breakTackle: 78, stiffArm: 74, elusiveness: 87, changeOfDirection: 90, ballCarrying: 85, bsv: 82, cat: 80, rte: 74, skinTone: 2, faceIdx: 2, hairIdx: 4, hairColor: 'black', tend: ['home_run_hitter', 'pass_catcher', 'cutback'], potential: 86, contract: { totalValue: 24.0, incentiveCap: 26.0, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 10.5, annualBreakdown: [ { year: 2026, cash: 8.0 }, { year: 2027, cash: 8.0 } ] }, awards: [ { icon: "🏟️", label: "CONFERENCE PRO BOWL", desc: "Top-Tier Total Yards Leader", year: 2024 } ] },

      // Real Player: Tyjae Spears (Dynamic Speed Scatter Shift Weapon)
      { num: 32, name: 'Tyson Savage', pos: 'RB', ovr: 80, arch: 'Receiving', role: 'Change of Pace Speedster', age: 25, birthday: '2001-06-15', college: 'Tulane', height: 70, weight: 201, experience_years: 3, clutch_factor: 80, draftYear: 2023, draftTeam: 'TEN', draftRound: 3, draftPick: 81, spd: 89, acc: 91, agi: 90, str: 70, awr: 80, sta: 87, inj: 85, juke: 85, breakTackle: 72, elusiveness: 84, changeOfDirection: 89, ballCarrying: 78, bsv: 76, cat: 78, rte: 72, skinTone: 2, faceIdx: 5, hairIdx: 2, hairColor: 'black', tend: ['pass_catcher', 'yac_threat', 'cutback'], potential: 84, contract: { totalValue: 5.4, incentiveCap: 5.7, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.2, annualBreakdown: [ { year: 2026, cash: 1.45 } ] }, awards: [] },

      // Real Player: Julius Chestnut (Heavy Power Run-Stuff Buffer)
      { num: 36, name: 'Julian Cross', pos: 'RB', ovr: 72, arch: 'Power', role: 'Short Yardage Heavy Asset', age: 25, birthday: '2000-10-26', college: 'Sacred Heart', height: 71, weight: 228, experience_years: 4, clutch_factor: 70, draftYear: 2022, draftTeam: 'TEN', draftRound: 7, draftPick: 255, spd: 85, acc: 86, agi: 80, str: 84, awr: 72, sta: 84, inj: 88, juke: 70, breakTackle: 82, stiffArm: 78, elusiveness: 62, ballCarrying: 75, bsv: 74, skinTone: 2, faceIdx: 8, hairIdx: 1, hairColor: 'black', tend: ['break_tackles', 'patient_runner'], potential: 74, contract: { totalValue: 1.4, incentiveCap: 1.6, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.2, annualBreakdown: [ { year: 2026, cash: 1.4 } ] }, awards: [] },

      // Real Player: Nicholas Singleton (High-Upside 2026 Draft Speed Weapon out of Penn State)
      { num: 26, name: 'Nolan Wylder', pos: 'RB', ovr: 76, arch: 'Elusive Speedster', role: 'Rookie High-Upside Asset', age: 22, birthday: '2004-01-11', college: 'Penn State', height: 72, weight: 222, experience_years: 0, clutch_factor: 78, draftYear: 2026, draftTeam: 'TEN', draftRound: 2, draftPick: 38, spd: 92, acc: 93, agi: 88, str: 80, awr: 73, sta: 88, inj: 92, juke: 82, breakTackle: 76, stiffArm: 75, elusiveness: 81, changeOfDirection: 86, ballCarrying: 77, bsv: 75, cat: 73, rte: 66, skinTone: 2, faceIdx: 11, hairIdx: 3, hairColor: 'black', tend: ['home_run_hitter', 'break_tackles'], potential: 88, contract: { totalValue: 6.8, incentiveCap: 7.2, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 3.5, annualBreakdown: [ { year: 2026, cash: 1.4 }, { year: 2027, cash: 1.6 }, { year: 2028, cash: 1.8 } ] }, awards: [] },
      // Real Player: Calvin Ridley (Elite Franchise Boundary Weapon)
      { num: 0, name: 'Ashton Sterling', pos: 'WR', ovr: 85, arch: 'Deep Threat', role: 'Franchise Primary Weapon', age: 31, birthday: '1994-12-20', college: 'Alabama', height: 73, weight: 190, experience_years: 8, clutch_factor: 88, draftYear: 2018, draftTeam: 'ATL', draftRound: 1, draftPick: 26, spd: 91, acc: 92, agi: 91, str: 64, awr: 88, sta: 91, inj: 88, cat: 85, rte: 87, catchingTraffic: 82, spectacularCatch: 86, release: 84, jump: 88, juke: 82, elusiveness: 84, changeOfDirection: 90, ballCarrying: 82, bsv: 80, skinTone: 2, faceIdx: 2, hairIdx: 4, hairColor: 'black', tend: ['deep_threat', 'yac_threat', 'crisp_routes'], potential: 85, contract: { totalValue: 92.0, incentiveCap: 92.0, yearsRemaining: 2, expiryYear: 2028, noTradeClause: true, rollingGuarantee: 46.9, annualBreakdown: [ { year: 2026, cash: 23.0 }, { year: 2027, cash: 23.0 } ] }, awards: [ { icon: "🏟️", label: "ALL-CONFERENCE HONORS", desc: "Elite Perimeter Production Anchor", year: 2024 } ] },

      // Real Player: Wan'Dale Robinson (Newly Extended Dynamic Slot Maestro)
      { num: 17, name: 'Roderick Pride', pos: 'WR', ovr: 82, arch: 'Slot Specialist', role: 'Starting Inside Target', age: 25, birthday: '2001-01-05', college: 'Kentucky', height: 68, weight: 185, experience_years: 4, clutch_factor: 84, draftYear: 2022, draftTeam: 'NYG', draftRound: 2, draftPick: 43, spd: 91, acc: 93, agi: 92, str: 52, awr: 84, sta: 90, inj: 86, cat: 84, rte: 86, catchingTraffic: 79, spectacularCatch: 75, release: 80, jump: 81, juke: 90, elusiveness: 92, changeOfDirection: 93, ballCarrying: 78, bsv: 76, skinTone: 2, faceIdx: 5, hairIdx: 2, hairColor: 'black', tend: ['loves_short_shots', 'yac_threat', 'crisp_routes'], potential: 86, contract: { totalValue: 70.0, incentiveCap: 78.0, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 38.0, annualBreakdown: [ { year: 2026, cash: 16.0 }, { year: 2027, cash: 17.5 }, { year: 2028, cash: 18.0 }, { year: 2029, cash: 18.5 } ] }, awards: [] },

      // Real Player: Carnell Tate (High-Upside 2026 Rookie Target Out of Ohio State)
      { num: 11, name: 'Phoenix Wylder', pos: 'WR', ovr: 78, arch: 'Route Technician', role: 'Starting Boundary Target', age: 21, birthday: '2005-02-01', college: 'Ohio State', height: 74, weight: 191, experience_years: 0, clutch_factor: 80, draftYear: 2026, draftTeam: 'TEN', draftRound: 1, draftPick: 22, spd: 90, acc: 91, agi: 88, str: 66, awr: 74, sta: 89, inj: 92, cat: 82, rte: 79, catchingTraffic: 78, spectacularCatch: 84, release: 76, jump: 89, skinTone: 2, faceIdx: 3, hairIdx: 3, hairColor: 'black', tend: ['crisp_routes', 'loves_medium_shots'], potential: 91, contract: { totalValue: 14.2, incentiveCap: 14.2, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 14.2, annualBreakdown: [ { year: 2026, cash: 2.6 }, { year: 2027, cash: 3.2 }, { year: 2028, cash: 3.8 }, { year: 2029, cash: 4.6 } ] }, awards: [] },

      // Real Player: Elic Ayomanor (Physical Red-Zone Possession Block Out of Stanford)
      { num: 80, name: 'Christopher Hawthorne', pos: 'WR', ovr: 76, arch: 'Possession', role: 'Rotational Boundary Depth', age: 22, birthday: '2003-11-10', college: 'Stanford', height: 75, weight: 210, experience_years: 0, clutch_factor: 78, draftYear: 2026, draftTeam: 'TEN', draftRound: 3, draftPick: 74, spd: 87, acc: 89, agi: 84, str: 76, awr: 71, sta: 85, inj: 91, cat: 79, rte: 74, catchingTraffic: 82, spectacularCatch: 80, release: 74, jump: 86, skinTone: 2, faceIdx: 8, hairIdx: 1, hairColor: 'black', tend: ['contested_catch', 'red_zone_target', 'loves_medium_shots'], potential: 85, contract: { totalValue: 5.2, incentiveCap: 5.5, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 1.25, annualBreakdown: [ { year: 2026, cash: 1.1 }, { year: 2027, cash: 1.2 } ] }, awards: [] },

      // Real Player: Chimere Dike (Versatile Speed Scatter Depth Element)
      { num: 16, name: 'Darian Cruz', pos: 'WR', ovr: 72, arch: 'Deep Threat', role: 'Reserve Receiver Depth', age: 24, birthday: '2002-03-24', college: 'Florida', height: 73, weight: 195, experience_years: 1, clutch_factor: 70, draftYear: 2025, draftTeam: 'CHI', draftRound: 6, draftPick: 192, spd: 88, acc: 90, agi: 86, str: 60, awr: 70, sta: 84, inj: 88, cat: 75, rte: 73, release: 70, jump: 82, skinTone: 0, faceIdx: 14, hairIdx: 2, hairColor: 'brown', tend: ['loves_short_shots', 'deep_threat'], potential: 78, contract: { totalValue: 4.1, incentiveCap: 4.3, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 0.2, annualBreakdown: [ { year: 2026, cash: 0.95 } ] }, awards: [] },

      // Real Player: Gunnar Helm (2026 Rookie High-Upside Pass Catching Threat)
      { num: 85, name: 'Gavin Sterling', pos: 'TE', ovr: 78, arch: 'Vertical Threat', role: 'Starting Receiving TE', age: 22, birthday: '2004-03-24', college: 'Texas', height: 77, weight: 250, experience_years: 0, clutch_factor: 80, draftYear: 2026, draftTeam: 'TEN', draftRound: 3, draftPick: 78, spd: 83, acc: 86, agi: 82, str: 76, awr: 72, sta: 89, inj: 91, cat: 80, rte: 77, catchingTraffic: 79, spectacularCatch: 81, release: 73, jump: 86, juke: 72, breakTackle: 70, elusiveness: 70, changeOfDirection: 82, ballCarrying: 76, bsv: 74, blk: 73, leadBlocking: 68, impactBlocking: 72, skinTone: 0, faceIdx: 2, hairIdx: 2, hairColor: 'brown', tend: ['loves_medium_shots', 'Vertical_Threat'], potential: 87, contract: { totalValue: 5.2, incentiveCap: 5.5, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 1.25, annualBreakdown: [ { year: 2026, cash: 1.15 }, { year: 2027, cash: 1.25 } ] }, awards: [] },

      // Real Player: Daniel Bellinger (Balanced Traditional Inline Blocker Anchor)
      { num: 82, name: 'Darian Blackwood', pos: 'TE', ovr: 79, arch: 'Inline Blocker', role: 'Starting Inline Anchor', age: 25, birthday: '2000-09-22', college: 'San Diego State', height: 77, weight: 255, experience_years: 4, clutch_factor: 78, draftYear: 2022, draftTeam: 'NYG', draftRound: 4, draftPick: 112, spd: 80, acc: 84, agi: 78, str: 84, awr: 81, sta: 89, inj: 88, blk: 83, leadBlocking: 80, impactBlocking: 82, pbp: 74, rbp: 83, cat: 77, rte: 72, catchingTraffic: 80, release: 70, jump: 83, skinTone: 0, faceIdx: 4, hairIdx: 1, hairColor: 'light_brown', tend: ['block_tight', 'block_inside', 'loves_short_shots'], potential: 82, contract: { totalValue: 4.6, incentiveCap: 4.9, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.6, annualBreakdown: [ { year: 2026, cash: 1.45 } ] }, awards: [] },

      // Real Player: Kylen Granson (Move Tight End Speed Utility Element)
      { num: 83, name: 'Kaelen Wylder', pos: 'TE', ovr: 76, arch: 'Receiving', role: 'Rotational Matchup Weapon', age: 28, birthday: '1998-03-27', college: 'SMU', height: 74, weight: 242, experience_years: 5, clutch_factor: 76, draftYear: 2021, draftTeam: 'IND', draftRound: 4, draftPick: 127, spd: 82, acc: 85, agi: 83, str: 72, awr: 79, sta: 85, inj: 84, cat: 79, rte: 76, catchingTraffic: 75, release: 74, jump: 82, juke: 74, elusiveness: 75, changeOfDirection: 84, ballCarrying: 75, blk: 66, leadBlocking: 60, impactBlocking: 65, skinTone: 2, faceIdx: 6, hairIdx: 3, hairColor: 'black', tend: ['loves_medium_shots', 'pass_catcher'], potential: 76, contract: { totalValue: 3.2, incentiveCap: 3.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.4, annualBreakdown: [ { year: 2026, cash: 3.2 } ] }, awards: [] },

      // Real Player: David Martin-Robinson (Developmental Hybrid Move Asset)
      { num: 89, name: 'Demetrius Cruz', pos: 'TE', ovr: 71, arch: 'Receiving', role: 'Tight End Roster Depth', age: 26, birthday: '2000-04-18', college: 'Temple', height: 76, weight: 247, experience_years: 2, clutch_factor: 70, draftYear: 2024, draftTeam: 'TEN', draftRound: 7, draftPick: 250, spd: 80, acc: 83, agi: 79, str: 73, awr: 72, sta: 83, inj: 86, cat: 73, rte: 70, release: 68, jump: 81, blk: 70, leadBlocking: 64, impactBlocking: 68, skinTone: 2, faceIdx: 12, hairIdx: 4, hairColor: 'black', tend: ['loves_short_shots'], potential: 75, contract: { totalValue: 2.1, incentiveCap: 2.3, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.1, annualBreakdown: [ { year: 2026, cash: 1.0 } ] }, awards: [] },

      // ============================================================================
      // 🧱 TENNESSEE TITANS OFFENSIVE LINE DATABASE (COMPACT INLINE FORMAT - HIGH AURA)
      // ============================================================================

      // ── LEFT TACKLES (LT) ────────────────────────────────────────────────────────

      // Real Player: Dan Moore Jr.
      { num: 65, name: 'Dorian Marshall', pos: 'LT', ovr: 78, arch: 'Run Blocker', role: 'Starting Left Tackle', age: 27, birthday: '1998-09-28', college: 'Texas A&M', height: 77, weight: 315, experience_years: 6, clutch_factor: 78, draftYear: 2021, draftTeam: 'PIT', draftRound: 4, draftPick: 128, spd: 64, acc: 71, agi: 68, str: 89, awr: 82, sta: 89, inj: 91, blk: 79, leadBlocking: 81, impactBlocking: 80, pbp: 76, rbp: 81, pbf: 74, rbf: 78, potential: 80, contract: { totalValue: 4.8, incentiveCap: 5.2, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.5, annualBreakdown: [ { year: 2026, cash: 4.8 } ] }, awards: [] },
      // Real Player: James Hudson III
      { num: 66, name: 'Jaxson Hawk', pos: 'LT', ovr: 73, arch: 'Pass Protector', role: 'Swing Tackle Depth', age: 27, birthday: '1999-05-13', college: 'Cincinnati', height: 77, weight: 313, experience_years: 6, clutch_factor: 72, draftYear: 2021, draftTeam: 'CLE', draftRound: 4, draftPick: 110, spd: 63, acc: 69, agi: 67, str: 86, awr: 75, sta: 84, inj: 88, blk: 74, leadBlocking: 70, impactBlocking: 73, pbp: 75, rbp: 71, pbf: 74, rbf: 68, potential: 74, contract: { totalValue: 2.2, incentiveCap: 2.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.4, annualBreakdown: [ { year: 2026, cash: 2.2 } ] }, awards: [] },

      // ── LEFT GUARDS (LG) ────────────────────────────────────────────────────────

      // Real Player: Peter Skoronski
      { num: 77, name: 'Preston Sterling', pos: 'LG', ovr: 86, arch: 'Pass Protector', role: 'Franchise Elite Guard', age: 25, birthday: '2001-07-31', college: 'Northwestern', height: 76, weight: 313, experience_years: 4, clutch_factor: 88, draftYear: 2023, draftTeam: 'TEN', draftRound: 1, draftPick: 11, spd: 68, acc: 76, agi: 74, str: 92, awr: 89, sta: 93, inj: 91, blk: 88, leadBlocking: 84, impactBlocking: 86, pbp: 90, rbp: 84, pbf: 89, rbf: 82, potential: 91, contract: { totalValue: 22.3, incentiveCap: 22.3, yearsRemaining: 1, expiryYear: 2027, noTradeClause: true, rollingGuarantee: 22.3, annualBreakdown: [ { year: 2026, cash: 6.2 } ] }, awards: [] },
      // Real Player: Atonio Mafi
      { num: 61, name: 'Atlas Moncreif', pos: 'LG', ovr: 72, arch: 'Power Block', role: 'Interior Line Reserve', age: 25, birthday: '2000-10-20', college: 'UCLA', height: 75, weight: 338, experience_years: 4, clutch_factor: 70, draftYear: 2023, draftTeam: 'NE', draftRound: 5, draftPick: 144, spd: 58, acc: 66, agi: 63, str: 90, awr: 74, sta: 84, inj: 89, blk: 73, leadBlocking: 76, impactBlocking: 75, pbp: 68, rbp: 75, pbf: 66, rbf: 73, potential: 76, contract: { totalValue: 4.1, incentiveCap: 4.4, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.15, annualBreakdown: [ { year: 2026, cash: 1.1 } ] }, awards: [] },

      // ── CENTERS (C) ──────────────────────────────────────────────────────────────

      // Real Player: Austin Schlottmann
      { num: 62, name: 'Ashton Stone', pos: 'C', ovr: 74, arch: 'Run Blocker', role: 'Starting Center', age: 30, birthday: '1995-10-08', college: 'TCU', height: 78, weight: 300, experience_years: 8, clutch_factor: 74, draftYear: 2018, draftTeam: 'DEN', draftRound: 7, draftPick: 256, spd: 61, acc: 67, agi: 65, str: 86, awr: 79, sta: 85, inj: 84, blk: 75, leadBlocking: 76, impactBlocking: 73, pbp: 72, rbp: 76, pbf: 71, rbf: 74, potential: 74, contract: { totalValue: 2.1, incentiveCap: 2.4, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.3, annualBreakdown: [ { year: 2026, cash: 2.1 } ] }, awards: [] },
      // Real Player: Pat Coogan
      { num: 64, name: 'Phoenix Cruz', pos: 'C', ovr: 71, arch: 'Run Blocker', role: 'Rookie Interior Reserve', age: 22, birthday: '2003-11-20', college: 'Notre Dame', height: 77, weight: 310, experience_years: 0, clutch_factor: 70, draftYear: 2026, draftTeam: 'TEN', draftRound: 6, draftPick: 188, spd: 60, acc: 66, agi: 64, str: 87, awr: 68, sta: 84, inj: 91, blk: 72, leadBlocking: 73, impactBlocking: 72, pbp: 66, rbp: 74, pbf: 65, rbf: 71, potential: 82, contract: { totalValue: 4.1, incentiveCap: 4.3, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.12, annualBreakdown: [ { year: 2026, cash: 0.92 } ] }, awards: [] },

      // ── RIGHT GUARDS (RG) ────────────────────────────────────────────────────────

      // Real Player: Fernando Carmona
      { num: 71, name: 'Fletcher Creed', pos: 'RG', ovr: 76, arch: 'Power Block', role: 'Starting Right Guard / Utility', age: 23, birthday: '2002-12-08', college: 'Arkansas', height: 77, weight: 324, experience_years: 0, clutch_factor: 78, draftYear: 2026, draftTeam: 'TEN', draftRound: 2, draftPick: 48, spd: 64, acc: 71, agi: 66, str: 91, awr: 74, sta: 90, inj: 93, blk: 78, leadBlocking: 82, impactBlocking: 81, pbp: 74, rbp: 80, pbf: 72, rbf: 77, potential: 86, contract: { totalValue: 6.4, incentiveCap: 6.8, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 2.1, annualBreakdown: [ { year: 2026, cash: 1.3 }, { year: 2027, cash: 1.5 } ] }, awards: [] },
      // Real Player: Jackson Slater
      { num: 60, name: 'Julian Savage', pos: 'RG', ovr: 72, arch: 'Athletic', role: 'Interior Line Reserve', age: 24, birthday: '2001-11-14', college: 'Sacramento State', height: 75, weight: 305, experience_years: 1, clutch_factor: 71, draftYear: 2025, draftTeam: 'TEN', draftRound: 5, draftPick: 150, spd: 66, acc: 72, agi: 70, str: 85, awr: 72, sta: 85, inj: 88, blk: 73, leadBlocking: 74, impactBlocking: 71, pbp: 71, rbp: 73, pbf: 69, rbf: 71, potential: 79, contract: { totalValue: 4.2, incentiveCap: 4.5, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 0.35, annualBreakdown: [ { year: 2026, cash: 1.05 } ] }, awards: [] },

      // ── RIGHT TACKLES (RT) ────────────────────────────────────────────────────────

      // Real Player: JC Latham
      { num: 55, name: 'Justice Lance', pos: 'RT', ovr: 85, arch: 'Power Block', role: 'Franchise Right Tackle', age: 23, birthday: '2003-02-08', college: 'Alabama', height: 78, weight: 342, experience_years: 3, clutch_factor: 86, draftYear: 2024, draftTeam: 'TEN', draftRound: 1, draftPick: 7, spd: 65, acc: 74, agi: 71, str: 95, awr: 86, sta: 92, inj: 94, blk: 87, leadBlocking: 88, impactBlocking: 91, pbp: 84, rbp: 89, pbf: 82, rbf: 86, potential: 93, contract: { totalValue: 26.0, incentiveCap: 26.0, yearsRemaining: 2, expiryYear: 2028, noTradeClause: true, rollingGuarantee: 26.0, annualBreakdown: [ { year: 2026, cash: 5.5 }, { year: 2027, cash: 7.2 } ] }, awards: [] },
      // Real Player: Brandon Crenshaw-Dickson
      { num: 79, name: 'Barrett Cross', pos: 'RT', ovr: 72, arch: 'Pass Protector', role: 'Veteran Tackle Depth', age: 25, birthday: '2000-11-10', college: 'San Diego State', height: 78, weight: 310, experience_years: 2, clutch_factor: 71, draftYear: 2024, draftTeam: 'DEN', draftRound: 7, draftPick: 232, spd: 62, acc: 68, agi: 66, str: 88, awr: 74, sta: 84, inj: 86, blk: 73, leadBlocking: 70, impactBlocking: 72, pbp: 76, rbp: 71, pbf: 74, rbf: 68, potential: 78, contract: { totalValue: 3.8, incentiveCap: 4.1, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.1, annualBreakdown: [ { year: 2026, cash: 0.95 } ] }, awards: [] },
      { num:99, name:'J. Sweat',       pos:'DT',  ovr:84, age: 28, experience_years: 6, arch:'Run Stopper',    str:90, tak:88, psr:80, awr:84, tend:['two_gap','anchor'] },
      { num:90, name:'T.K. McKinley',  pos:'DT',  ovr:78, age: 29, experience_years: 7, arch:'Pass Rusher',    str:84, psr:84, tend:['gap_shoot'] },
      { num:91, name:'A. Verse',       pos:'LE',  ovr:80, age: 25, experience_years: 3, arch:'Pass Rusher',    spd:88, str:80, psr:84, tend:['edge_speed'] },
      { num:58, name:'H. Landry',      pos:'RE',  ovr:78, age: 28, experience_years: 6, arch:'Pass Rusher',    spd:84, psr:84 },
      { num:50, name:'K. Murray',      pos:'MLB', ovr:80, age: 28, experience_years: 6, arch:'Run Stopper',    spd:84, tak:88, awr:82, tend:['big_hitter'] },
      { num:54, name:'J. Brownlee',    pos:'OLB', ovr:74, age: 26, experience_years: 4, arch:'Hybrid',         spd:84, tak:80, cov:78 },
      { num:21, name:'L.J. Jackson',   pos:'CB',  ovr:80, age: 25, experience_years: 3, arch:'Hybrid',         spd:88, cov:84, awr:80 },
      { num:23, name:'C. Sutton',      pos:'CB',  ovr:78, age: 26, experience_years: 4, arch:'Hybrid',         spd:84, cov:82 },
      { num:26, name:'A. Hooker',      pos:'FS',  ovr:80, age: 29, experience_years: 7, arch:'Ball Hawk',      spd:84, cov:86, awr:84, tend:['jump_routes'] },
      { num:37, name:'A. Adams',       pos:'SS',  ovr:80, age: 29, experience_years: 7, arch:'Hybrid',         spd:84, tak:88, cov:78, awr:82, tend:['big_hitter'] },
      { num: 5, name:'N. Folk',        pos:'K',   ovr:80, age: 28, experience_years: 6, arch:'Accuracy',       str:78, awr:88 },
      { num: 9, name:'R. Stonehouse',  pos:'P',   ovr:80, age: 30, experience_years: 8, arch:'Power Leg',      str:90, awr:78 },
    ],
  },

  // ════════════════════════ AFC WEST ════════════════════════
  DEN: {
    abbr: 'DEN', team: 'Denver B',
    coaching: { hc: 'Sean Payton', off: 'West Coast', def: 'Hybrid', fourthDownAggression: 76, tempo: 'Average', notes: 'Bo Nix quick-game; Mile-High vertical shots in thin air' },
    players: [
      { num:10, name:'B. Nix',         pos:'QB',  ovr:84, age: 27, experience_years: 5, arch:'Field General',  spd:84, agi:82, str:84, awr:88, thp:84, tha:90, sta:88, inj:88, tend:['quick_release','safe_decisions','play_action','rpo_run'] },
      { num: 6, name:'J. Stidham',     pos:'QB',  ovr:70, age: 25, experience_years: 3, arch:'Field General',  spd:74, awr:78, thp:82, tha:80 },
      { num:35, name:'J. McLaughlin',  pos:'RB',  ovr:78, age: 26, experience_years: 4, arch:'Receiving',      spd:88, cat:84, agi:88, awr:78, tend:['pass_catcher'] },
      { num:23, name:'A. Estimé',      pos:'RB',  ovr:76, age: 22, experience_years: 1, arch:'Power',          spd:84, str:88, awr:74, tend:['break_tackles'] },
      { num:14, name:'C. Sutton',      pos:'WR',  ovr:84, age: 27, experience_years: 5, arch:'Possession',     spd:84, str:84, cat:88, rte:82, awr:84, tend:['contested_catch','red_zone_target'] },
      { num:17, name:'J. Waddle',      pos:'WR',  ovr:86, age: 26, experience_years: 4, arch:'Deep Threat',    spd:97, agi:94, cat:84, rte:84, awr:80, skinTone:4, faceIdx:5, hairIdx:0, hairColor:'black', tend:['deep_threat','yac_threat'] },
      { num:12, name:'M. Mims Jr.',    pos:'WR',  ovr:74, age: 25, experience_years: 3, arch:'Deep Threat',    spd:96, cat:78, rte:74, tend:['deep_threat'] },
      { num:88, name:'A. Trautman',    pos:'TE',  ovr:74, age: 25, experience_years: 3, arch:'Blocking',       str:80, cat:78, rte:74, tend:['block_tight'] },
      { num:71, name:'G. Bolles',      pos:'LT',  ovr:84, age: 28, experience_years: 6, arch:'Pass Protector', str:88, awr:84, tend:['anchor'] },
      { num:65, name:'B. Powers',      pos:'LG',  ovr:78, age: 29, experience_years: 7, arch:'Run Blocker',    str:84, awr:80 },
      { num:50, name:'L. Cushenberry', pos:'C',   ovr:74, age: 25, experience_years: 3, arch:'Pass Protector', str:80, awr:80 },
      { num:74, name:'Q. Meinerz',     pos:'RG',  ovr:88, age: 31, experience_years: 9, arch:'Run Blocker',    str:92, awr:84, tend:['pull_blocker'] },
      { num:79, name:'M. McGlinchey',  pos:'RT',  ovr:80, age: 25, experience_years: 3, arch:'Pass Protector', str:84, awr:84 },
      { num:97, name:'D.J. Jones',     pos:'DT',  ovr:80, age: 27, experience_years: 5, arch:'Run Stopper',    str:88, tak:84, tend:['two_gap','anchor'] },
      { num:91, name:'M. Franklin',    pos:'DT',  ovr:78, age: 26, experience_years: 4, arch:'Pass Rusher',    str:84, psr:84 },
      { num:55, name:'B. Cooper',      pos:'LE',  ovr:78, age: 25, experience_years: 3, arch:'Pass Rusher',    spd:88, psr:84, tend:['edge_speed'] },
      { num:92, name:'J. Franklin-Myers',pos:'RE',ovr:80, age: 26, experience_years: 4, arch:'Pass Rusher',    spd:84, psr:84 },
      { num:54, name:'A. Singleton',   pos:'MLB', ovr:78, age: 25, experience_years: 3, arch:'Run Stopper',    spd:80, tak:84, awr:80 },
      { num:45, name:'C. Greenlaw',    pos:'OLB', ovr:84, age: 26, experience_years: 4, arch:'Hybrid',         spd:88, tak:88, cov:80, awr:84, tend:['big_hitter'] },
      { num:23, name:'P. Surtain II',  pos:'CB',  ovr:99, age: 30, experience_years: 8, arch:'Hybrid',         spd:90, agi:92, cov:99, tak:80, awr:96, tend:['press_man','jump_routes'] },
      { num:24, name:'R. Moss',        pos:'CB',  ovr:78, age: 26, experience_years: 4, arch:'Hybrid',         spd:88, cov:80, awr:78 },
      { num:21, name:'B. Simmons',     pos:'FS',  ovr:80, age: 26, experience_years: 4, arch:'Ball Hawk',      spd:84, cov:84, awr:84, tend:['jump_routes'] },
      { num: 3, name:'J. Jackson',     pos:'SS',  ovr:78, age: 25, experience_years: 3, arch:'Run Stopper',    spd:84, tak:88, cov:74, tend:['big_hitter'] },
      { num: 8, name:'W. Lutz',        pos:'K',   ovr:80, age: 27, experience_years: 5, arch:'Accuracy',       str:84, awr:84 },
      { num: 4, name:'R. Dixon',       pos:'P',   ovr:78, age: 30, experience_years: 8, arch:'Power Leg',      str:84, awr:80 },
    ],
  },
  KCM: {
    abbr: 'KCM', team: 'Kansas City Monarchs',
    coaching: { hc: 'Andy Reid', off: 'Air Raid', def: 'Hybrid', fourthDownAggression: 80, tempo: 'Fast', notes: 'Creative passing concepts, motion-heavy West Coast variant' },
    players: [
      { num: 1, name: 'Julian Downs', pos: 'WR', ovr: 83, arch: 'Slot', role: 'Starting Inside Target', age: 25, birthday: '2001-08-12', college: 'North Carolina', height: 69, weight: 171, experience_years: 3, clutch_factor: 86, draftYear: 2023, draftTeam: 'IND', draftRound: 3, draftPick: 79, spd: 91, acc: 93, agi: 94, str: 52, awr: 86, sta: 90, inj: 88, cat: 87, rte: 89, catchingTraffic: 85, spectacularCatch: 76, release: 84, jump: 81, juke: 92, elusiveness: 92, changeOfDirection: 94, ballCarrying: 78, bsv: 76, skinTone: 2, faceIdx: 3, hairIdx: 5, hairColor: 'black', tend: ['loves_short_shots', 'yac_threat', 'crisp_routes'], potential: 87, contract: { totalValue: 5.4, incentiveCap: 5.8, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.4, annualBreakdown: [ { year: 2026, cash: 1.35 } ] }, awards: [] },
      { num:15, name:'Patrick Malone', pos:'QB', ovr:99, arch:'Scrambler', role:'Franchise Elite QB', age:30, birthday:'1995-09-17', college:'West Texas Tech', height:74, weight:225, draftPick:10, draftRound:1, draftYear:2017, draftTeam:'KCM', experience_years:9, inj:92, sta:94, clutch_factor:99, spd:84, agi:90, str:96, awr:96, thp:96, tha:94,
        portrait:'/football-game/portraits/malone.png',
        skinTone:6, faceIdx:5, hairIdx:24, hairColor:'black', facialHair:'anchor_beard',
        tend:['off_platform','escape_pressure','scramble_often','play_action','aggressive_deep'],
        tendencyDetail:{
          driveScramble:75, shotSelection:85, contestedShot:90,
          flashyPasser:99, dishToOpenMan:95, stepbackFadeaway:98,
        },
        contract:{
          totalValue:450, incentiveCap:503,
          yearsRemaining:6, expiryYear:2031, noTradeClause:true,
          managementCamp:'Mandatory camp attendance — $500K fine per missed day',
          rollingGuarantee:141.4,
          annualBreakdown:[
            {year:2026,cash:56.75},{year:2027,cash:48.225},
            {year:2028,cash:43.814},{year:2029,cash:33.975},
            {year:2030,cash:44.525},{year:2031,cash:31.55},
          ],
        },
        awards:[
          {icon:'🏆',label:'BLF MVP',                    desc:'2018, 2022',                   year:2022},
          {icon:'🎯',label:'OFFENSIVE PLAYER OF THE YEAR',desc:'2018',                         year:2018},
          {icon:'💍',label:'BIG GAME CHAMPION  ×3',      desc:'Won: 2019, 2020, 2022',         year:2022},
          {icon:'🌟',label:'BIG GAME MVP  ×2',           desc:'MVP: 2019, 2022',               year:2022},
          {icon:'🏟️',label:'GRAND IRON CLASSIC  ×6',    desc:'6 selections',                  year:2024},
          {icon:'🎖️',label:'GRAND CLASSIC MVP',          desc:'2019',                          year:2019},
          {icon:'👑',label:'FIRST TEAM ELITE  ×2',       desc:'Top QB honors — 2 seasons',     year:2022},
          {icon:'⭐',label:'SECOND TEAM ELITE',           desc:'QB honors',                     year:2020},
          {icon:'🏈',label:'BIG GAME APPEARANCES  ×5',   desc:'2019, 2020, 2022, 2023, 2024', year:2024},
        ],
      },
      { num: 7, name:'C. Henne',       pos:'QB',  ovr:68, age: 27, experience_years: 5, arch:'Field General',  spd:60, awr:80, thp:78, tha:78 },
      { num: 9, name:'K. Walker III',  pos:'RB',  ovr:84, age: 26, experience_years: 4, arch:'Receiving',      spd:90, cat:86, agi:88, awr:80, sta:84, tend:['pass_catcher','home_run_hitter'] },
      { num:34, name:'I. Pacheco',     pos:'RB',  ovr:82, age: 25, experience_years: 3, arch:'Power',          spd:88, str:88, awr:80, tend:['break_tackles','patient_runner'] },
      { num: 1, name:'X. Worthy',      pos:'WR',  ovr:84, age: 28, experience_years: 6, arch:'Deep Threat',    spd:99, agi:92, cat:80, rte:80, awr:80, tend:['deep_threat','yac_threat'] },
      { num:11, name:'M. Hardman',     pos:'WR',  ovr:74, age: 27, experience_years: 5, arch:'Deep Threat',    spd:94, cat:78, rte:74, tend:['deep_threat'] },
      { num:13, name:'R. Rice',        pos:'WR',  ovr:84, age: 26, experience_years: 4, arch:'Route Technician', spd:88, agi:90, cat:88, rte:84, awr:80, tend:['yac_threat','crisp_routes'] },
      { num:87, name:'T. Kelce',       pos:'TE',  ovr:92, age: 29, experience_years: 7, arch:'Receiving',      spd:80, str:84, cat:96, rte:96, awr:96, tend:['red_zone_target','crisp_routes','contested_catch'] },
      { num:85, name:'N. Gray',        pos:'TE',  ovr:74, age: 27, experience_years: 5, arch:'Blocking',       str:84, cat:78, rte:74, tend:['block_tight'] },
      { num:74, name:'J. Taylor',      pos:'LT',  ovr:78, age: 27, experience_years: 5, arch:'Pass Protector', str:84, awr:78 },
      { num:79, name:'K. Smith',       pos:'LG',  ovr:80, age: 25, experience_years: 3, arch:'Run Blocker',    str:84, awr:80 },
      { num:62, name:'C. Humphrey',    pos:'C',   ovr:84, age: 25, experience_years: 3, arch:'Pass Protector', str:84, awr:88, tend:['anchor'] },
      { num:65, name:'T. Smith',       pos:'RG',  ovr:84, age: 29, experience_years: 7, arch:'Run Blocker',    str:88, awr:82, tend:['pull_blocker'] },
      { num:77, name:'J. Suamataia',   pos:'RT',  ovr:78, age: 25, experience_years: 3, arch:'Pass Protector', str:84, awr:74 },
      { num:55, name:'C. Jones',       pos:'DT',  ovr:96, age: 30, experience_years: 8, arch:'Pass Rusher',    spd:84, str:96, tak:88, psr:96, awr:92, tend:['gap_shoot','bull_rush','two_gap'] },
      { num:99, name:'T. Wharton',     pos:'DT',  ovr:80, age: 26, experience_years: 4, arch:'Pass Rusher',    str:84, psr:84 },
      { num:90, name:'C. Karlaftis',   pos:'LE',  ovr:84, age: 29, experience_years: 7, arch:'Pass Rusher',    spd:84, str:88, psr:88, tend:['bull_rush'] },
      { num:91, name:'M. Anudike-Uzomah',pos:'RE',ovr:78, age: 28, experience_years: 6, arch:'Pass Rusher',    spd:88, psr:82, tend:['edge_speed'] },
      { num:53, name:'N. Bolton',      pos:'MLB', ovr:84, age: 28, experience_years: 6, arch:'Run Stopper',    spd:84, tak:90, awr:84, tend:['big_hitter'] },
      { num:44, name:'L. Cook',        pos:'OLB', ovr:78, age: 25, experience_years: 3, arch:'Hybrid',         spd:84, tak:84, cov:78 },
      { num:5, name:'M. Delane',    pos:'CB',  ovr:76, age: 22, experience_years: 1, arch:'Hybrid',         spd:83, agi:82, cov:80, awr:80, tend:['press_man','jump_routes'] },
      { num:20, name:'J. Watson',      pos:'CB',  ovr:78, age: 26, experience_years: 4, arch:'Hybrid',         spd:88, cov:80 },
      { num:24, name:'B. Cook',        pos:'FS',  ovr:84, age: 25, experience_years: 3, arch:'Hybrid',         spd:88, tak:80, cov:84, awr:84, tend:['big_hitter'] },
      { num:32, name:'J. Reid',        pos:'SS',  ovr:80, age: 25, experience_years: 3, arch:'Run Stopper',    spd:84, tak:86, cov:78, awr:84 },
      { num: 7, name:'H. Butker',      pos:'K',   ovr:96, age: 31, experience_years: 9, arch:'Accuracy',       str:88, awr:96 },
      { num: 8, name:'M. Araiza',      pos:'P',   ovr:80, age: 26, experience_years: 4, arch:'Power Leg',      str:92, awr:78 },
    ],
  },
  LVR: {
    abbr: 'LVR', team: 'Las Vegas R',
    coaching: { hc: 'Klint Kubiak', off: 'Balanced', def: 'Zone Coverage', fourthDownAggression: 60, tempo: 'Average', notes: 'Ricardo-led balanced attack; Maxx Crosby anchors the front' },
    players: [
      // ── QB ──────────────────────────────────────────────────────────────
      { num: 15, name: 'Ricardo Mendez', pos: 'QB', ovr: 84, arch: 'Field General', role: 'Rookie Franchise QB',
        age: 23, birthday: '2003-10-01', college: 'Indiana', height: 77, weight: 225,
        experience_years: 0, clutch_factor: 90, draftYear: 2026, draftTeam: 'LVR', draftRound: 1, draftPick: 1,
        spd: 78, acc: 80, agi: 78, str: 80, awr: 88, sta: 88, inj: 90,
        thp: 86, tha: 92, throwOnRun: 80, throwUnderPressure: 86, breakSack: 74, playAction: 88,
        skinTone: 0, faceIdx: 1, hairIdx: 2, hairColor: 'brown', facialHair: 'none',
        tend: ['pocket_passer', 'safe_decisions', 'play_action', 'quick_release'], potential: 94,
        contract: { totalValue: 57.3, incentiveCap: 57.3, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 57.3,
          annualBreakdown: [ { year: 2026, cash: 10.2 }, { year: 2027, cash: 12.8 }, { year: 2028, cash: 15.6 }, { year: 2029, cash: 18.7 } ] },
        awards: [ { icon: '🏆', label: 'HEISMAN TROPHY', desc: 'College player of the year', year: 2025 }, { icon: '🏆', label: 'NATIONAL CHAMPION', desc: 'Led Indiana to a title', year: 2025 }, { icon: '🏟️', label: '1ST OVERALL PICK', desc: '2026 NFL Draft', year: 2026 } ] },
      { num: 12, name: "Connor O'Connor", pos: 'QB', ovr: 74, arch: 'Field General', role: 'Veteran Backup QB',
        age: 28, birthday: '1998-09-01', college: 'Purdue', height: 75, weight: 206,
        experience_years: 4, clutch_factor: 76, draftYear: 2023, draftTeam: 'LVR', draftRound: 4, draftPick: 135,
        spd: 68, acc: 70, agi: 68, str: 70, awr: 80, sta: 84, inj: 82,
        thp: 82, tha: 78, throwOnRun: 70, throwUnderPressure: 74, breakSack: 66, playAction: 76,
        skinTone: 0, faceIdx: 4, hairIdx: 1, hairColor: 'brown',
        tend: ['pocket_passer', 'safe_decisions', 'check_down'], potential: 74,
        contract: { totalValue: 3.7, incentiveCap: 3.7, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0,
          annualBreakdown: [ { year: 2026, cash: 3.67 } ] },
        awards: [] },

      // ── RB ──────────────────────────────────────────────────────────────
      { num: 2, name: 'Marcus Jentry', pos: 'RB', ovr: 84, arch: 'Power', role: 'Starting Running Back',
        age: 22, birthday: '2003-12-02', college: 'Boise State', height: 68, weight: 208,
        experience_years: 2, clutch_factor: 86, draftYear: 2025, draftTeam: 'LVR', draftRound: 1, draftPick: 6,
        spd: 88, acc: 90, agi: 88, str: 86, awr: 84, sta: 88, inj: 86,
        cat: 82, rte: 74, juke: 80, breakTackle: 88, stiffArm: 84, elusiveness: 82, ballCarrying: 80, bsv: 80,
        skinTone: 4, faceIdx: 6, hairIdx: 8, hairColor: 'black',
        tend: ['break_tackles', 'patient_runner', 'pass_catcher'], potential: 92,
        contract: { totalValue: 35.9, incentiveCap: 35.9, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 35.9,
          annualBreakdown: [ { year: 2026, cash: 2.5 }, { year: 2027, cash: 3.4 }, { year: 2028, cash: 4.4 } ] },
        awards: [ { icon: '🏆', label: 'DOAK WALKER AWARD', desc: 'College RB of the year', year: 2024 }, { icon: '🏆', label: 'MAXWELL AWARD', desc: 'College player of the year', year: 2024 }, { icon: '🏟️', label: 'HEISMAN RUNNER-UP', desc: '2,601 rushing yards', year: 2024 } ] },
      { num: 4, name: 'Devon Washburn Jr.', pos: 'RB', ovr: 74, arch: 'Power', role: 'Power Back',
        age: 23, birthday: '2003-04-12', college: 'Arkansas', height: 74, weight: 228,
        experience_years: 0, clutch_factor: 74, draftYear: 2026, draftTeam: 'LVR', draftRound: 5, draftPick: 168,
        spd: 82, acc: 80, agi: 74, str: 88, awr: 72, sta: 84, inj: 86,
        cat: 70, breakTackle: 84, stiffArm: 86, ballCarrying: 78,
        skinTone: 4, faceIdx: 5, hairIdx: 3, hairColor: 'black',
        tend: ['break_tackles', 'goal_line'], potential: 78,
        contract: { totalValue: 4.2, incentiveCap: 4.4, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.4,
          annualBreakdown: [ { year: 2026, cash: 0.9 }, { year: 2027, cash: 1.0 }, { year: 2028, cash: 1.1 }, { year: 2029, cash: 1.2 } ] },
        awards: [] },
      { num: 23, name: 'Jordan Lauber', pos: 'RB', ovr: 72, arch: 'Receiving', role: 'Third-Down Back',
        age: 26, birthday: '2000-06-18', college: 'New Hampshire', height: 69, weight: 204,
        experience_years: 3, clutch_factor: 72, draftYear: 2024, draftTeam: 'LVR', draftRound: 6, draftPick: 208,
        spd: 84, acc: 84, agi: 82, str: 72, awr: 74, sta: 82, inj: 80,
        cat: 78, rte: 70, juke: 74, breakTackle: 68, elusiveness: 76,
        skinTone: 0, faceIdx: 3, hairIdx: 2, hairColor: 'brown',
        tend: ['pass_catcher', 'cutback'], potential: 74,
        contract: { totalValue: 1.2, incentiveCap: 1.4, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0,
          annualBreakdown: [ { year: 2026, cash: 1.2 } ] },
        awards: [] },

      // ── WR ──────────────────────────────────────────────────────────────
      { num: 1, name: 'Marcus Tucker', pos: 'WR', ovr: 76, arch: 'Deep Threat', role: 'Lead Wide Receiver',
        age: 25, birthday: '2001-03-08', college: 'Cincinnati', height: 68, weight: 182,
        experience_years: 4, clutch_factor: 76, draftYear: 2023, draftTeam: 'LVR', draftRound: 3, draftPick: 100,
        spd: 96, acc: 94, agi: 92, str: 64, awr: 76, sta: 86, inj: 84,
        cat: 78, rte: 74, catchingTraffic: 70, spectacularCatch: 74, release: 78, jump: 80,
        skinTone: 2, faceIdx: 2, hairIdx: 4, hairColor: 'black',
        tend: ['deep_threat', 'yac_threat'], potential: 80,
        contract: { totalValue: 3.7, incentiveCap: 3.7, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0,
          annualBreakdown: [ { year: 2026, cash: 3.67 } ] },
        awards: [] },
      { num: 10, name: 'Malik Thornton Jr.', pos: 'WR', ovr: 74, arch: 'Deep Threat', role: 'Size-Speed Receiver',
        age: 23, birthday: '2003-05-20', college: 'Tennessee', height: 77, weight: 205,
        experience_years: 2, clutch_factor: 74, draftYear: 2025, draftTeam: 'LVR', draftRound: 4, draftPick: 120,
        spd: 94, acc: 92, agi: 84, str: 72, awr: 70, sta: 82, inj: 80,
        cat: 74, rte: 70, catchingTraffic: 68, spectacularCatch: 76, release: 72, jump: 88,
        skinTone: 4, faceIdx: 7, hairIdx: 5, hairColor: 'black',
        tend: ['deep_threat', 'jump_ball'], potential: 82,
        contract: { totalValue: 4.8, incentiveCap: 4.8, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 1.2,
          annualBreakdown: [ { year: 2026, cash: 1.1 }, { year: 2027, cash: 1.2 }, { year: 2028, cash: 1.3 } ] },
        awards: [] },
      { num: 19, name: 'Devin Benton', pos: 'WR', ovr: 72, arch: 'Possession', role: 'Rookie Slot',
        age: 24, birthday: '2002-08-14', college: 'Oregon', height: 73, weight: 195,
        experience_years: 0, clutch_factor: 72, draftYear: 2026, draftTeam: 'LVR', draftRound: 6, draftPick: 198,
        spd: 88, acc: 88, agi: 86, str: 66, awr: 70, sta: 84, inj: 86,
        cat: 76, rte: 74, catchingTraffic: 70, spectacularCatch: 70, release: 76, jump: 78,
        skinTone: 4, faceIdx: 8, hairIdx: 3, hairColor: 'black',
        tend: ['crisp_routes', 'yac_threat'], potential: 80,
        contract: { totalValue: 4.4, incentiveCap: 4.5, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.3,
          annualBreakdown: [ { year: 2026, cash: 0.9 }, { year: 2027, cash: 1.0 }, { year: 2028, cash: 1.1 }, { year: 2029, cash: 1.2 } ] },
        awards: [] },
      { num: 9, name: 'Marcus Naylor', pos: 'WR', ovr: 74, arch: 'Deep Threat', role: 'Speed Complement',
        age: 27, birthday: '1999-04-02', college: 'Michigan State', height: 72, weight: 190,
        experience_years: 5, clutch_factor: 74, draftYear: 2022, draftTeam: 'MIN', draftRound: 6, draftPick: 191,
        spd: 92, acc: 90, agi: 88, str: 66, awr: 76, sta: 84, inj: 82,
        cat: 76, rte: 76, catchingTraffic: 68, spectacularCatch: 72, release: 78, jump: 80,
        skinTone: 4, faceIdx: 9, hairIdx: 2, hairColor: 'black',
        tend: ['deep_threat', 'loves_short_shots'], potential: 74,
        contract: { totalValue: 35.0, incentiveCap: 35.0, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 18.0,
          annualBreakdown: [ { year: 2026, cash: 8.0 }, { year: 2027, cash: 9.0 }, { year: 2028, cash: 9.5 } ] },
        awards: [] },
      { num: 81, name: 'Devin Young', pos: 'WR', ovr: 70, arch: 'Possession', role: 'Special-Teams Receiver',
        age: 27, birthday: '1999-06-11', college: 'Lenoir-Rhyne', height: 74, weight: 224,
        experience_years: 5, clutch_factor: 70, draftYear: 2022, draftTeam: 'SEA', draftRound: 7, draftPick: 233,
        spd: 84, acc: 82, agi: 78, str: 74, awr: 72, sta: 84, inj: 84,
        cat: 72, rte: 68, catchingTraffic: 70, spectacularCatch: 66, release: 68, jump: 74,
        skinTone: 4, faceIdx: 10, hairIdx: 4, hairColor: 'black',
        tend: ['block_tight', 'possession'], potential: 70,
        contract: { totalValue: 1.3, incentiveCap: 1.4, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0,
          annualBreakdown: [ { year: 2026, cash: 1.32 } ] },
        awards: [] },
      { num: 18, name: 'John Beck', pos: 'WR', ovr: 72, arch: 'Possession', role: 'Possession Target',
        age: 23, birthday: '2003-02-16', college: 'TCU', height: 73, weight: 214,
        experience_years: 2, clutch_factor: 72, draftYear: 2025, draftTeam: 'LVR', draftRound: 2, draftPick: 58,
        spd: 84, acc: 84, agi: 80, str: 72, awr: 74, sta: 84, inj: 78,
        cat: 76, rte: 74, catchingTraffic: 74, spectacularCatch: 70, release: 72, jump: 74,
        skinTone: 0, faceIdx: 5, hairIdx: 1, hairColor: 'brown',
        tend: ['crisp_routes', 'possession', 'contested_catch'], potential: 80,
        contract: { totalValue: 6.4, incentiveCap: 6.4, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 3.2,
          annualBreakdown: [ { year: 2026, cash: 1.18 }, { year: 2027, cash: 1.4 }, { year: 2028, cash: 1.6 } ] },
        awards: [] },
      { num: 82, name: 'Marcus Whitman', pos: 'WR', ovr: 70, arch: 'Possession', role: 'Depth Receiver',
        age: 27, birthday: '1999-11-04', college: 'Michigan State', height: 75, weight: 227,
        experience_years: 6, clutch_factor: 70, draftYear: 2020, draftTeam: 'SEA', draftRound: 0, draftPick: 0,
        spd: 82, acc: 80, agi: 76, str: 74, awr: 72, sta: 82, inj: 80,
        cat: 74, rte: 70, catchingTraffic: 72, spectacularCatch: 68, release: 68, jump: 72,
        skinTone: 0, faceIdx: 6, hairIdx: 2, hairColor: 'brown',
        tend: ['possession', 'red_zone_target'], potential: 70,
        contract: { totalValue: 1.15, incentiveCap: 1.2, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0,
          annualBreakdown: [ { year: 2026, cash: 1.15 } ] },
        awards: [] },

      // ── TE ──────────────────────────────────────────────────────────────
      { num: 89, name: 'Blake Bowen', pos: 'TE', ovr: 92, arch: 'Receiving', role: 'Franchise Tight End',
        age: 23, birthday: '2002-12-13', college: 'Georgia', height: 76, weight: 235,
        experience_years: 3, clutch_factor: 92, draftYear: 2024, draftTeam: 'LVR', draftRound: 1, draftPick: 13,
        spd: 88, acc: 90, agi: 88, str: 78, awr: 88, sta: 90, inj: 86,
        cat: 94, rte: 92, catchingTraffic: 90, spectacularCatch: 90, release: 86, jump: 88,
        juke: 84, breakTackle: 78, elusiveness: 86, ballCarrying: 82, blk: 70,
        skinTone: 0, faceIdx: 2, hairIdx: 3, hairColor: 'brown',
        tend: ['yac_threat', 'red_zone_target', 'crisp_routes'], potential: 96,
        contract: { totalValue: 18.4, incentiveCap: 18.4, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 18.4,
          annualBreakdown: [ { year: 2026, cash: 2.44 }, { year: 2027, cash: 3.1 } ] },
        awards: [ { icon: '🏆', label: 'ALL-PRO', desc: 'First-team All-Pro', year: 2024 }, { icon: '🏟️', label: 'PRO BOWL', desc: 'Rookie of the Year finalist', year: 2024 } ] },
      { num: 87, name: 'Matthew Maye', pos: 'TE', ovr: 78, arch: 'Receiving', role: 'Starting Tight End',
        age: 25, birthday: '2001-07-06', college: 'Notre Dame', height: 76, weight: 256,
        experience_years: 4, clutch_factor: 78, draftYear: 2023, draftTeam: 'LVR', draftRound: 2, draftPick: 35,
        spd: 80, acc: 80, agi: 76, str: 82, awr: 78, sta: 84, inj: 84,
        cat: 82, rte: 76, catchingTraffic: 80, spectacularCatch: 74, release: 72, jump: 76, blk: 74,
        skinTone: 0, faceIdx: 4, hairIdx: 1, hairColor: 'brown',
        tend: ['possession', 'red_zone_target'], potential: 82,
        contract: { totalValue: 10.7, incentiveCap: 11.0, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 4.0,
          annualBreakdown: [ { year: 2026, cash: 2.67 }, { year: 2027, cash: 2.8 }, { year: 2028, cash: 3.0 } ] },
        awards: [] },
      { num: 80, name: 'Aaron Thompson', pos: 'TE', ovr: 72, arch: 'Blocking', role: 'Blocking Tight End',
        age: 30, birthday: '1996-06-20', college: 'Indiana', height: 75, weight: 253,
        experience_years: 9, clutch_factor: 72, draftYear: 2018, draftTeam: 'CAR', draftRound: 4, draftPick: 101,
        spd: 74, acc: 74, agi: 70, str: 84, awr: 78, sta: 82, inj: 78,
        cat: 72, rte: 68, catchingTraffic: 70, spectacularCatch: 64, release: 64, jump: 70, blk: 80, leadBlocking: 78, impactBlocking: 80,
        skinTone: 4, faceIdx: 6, hairIdx: 2, hairColor: 'black',
        tend: ['block_tight', 'possession'], potential: 72,
        contract: { totalValue: 1.43, incentiveCap: 1.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0,
          annualBreakdown: [ { year: 2026, cash: 1.43 } ] },
        awards: [] },

      // ── OL ──────────────────────────────────────────────────────────────
      { num: 74, name: 'Kaden Millen', pos: 'LT', ovr: 86, arch: 'Pass Protector', role: 'Starting Left Tackle',
        age: 31, birthday: '1995-10-09', college: 'UCLA', height: 80, weight: 326,
        experience_years: 9, clutch_factor: 84, draftYear: 2018, draftTeam: 'LVR', draftRound: 1, draftPick: 15,
        spd: 66, acc: 72, agi: 70, str: 90, awr: 86, sta: 88, inj: 78,
        blk: 86, leadBlocking: 82, impactBlocking: 84, pbp: 88, rbp: 84, pbf: 86, rbf: 82,
        skinTone: 0, faceIdx: 3, hairIdx: 1, hairColor: 'brown', facialHair: 'beard',
        tend: ['anchor', 'pass_block'], potential: 84,
        contract: { totalValue: 66.0, incentiveCap: 66.0, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 36.5,
          annualBreakdown: [ { year: 2026, cash: 20.2 }, { year: 2027, cash: 17.6 }, { year: 2028, cash: 17.6 } ] },
        awards: [ { icon: '🏟️', label: 'PRO BOWL', desc: 'Anchor left tackle', year: 2023 } ] },
      { num: 60, name: 'Christopher Granton', pos: 'LT', ovr: 72, arch: 'Pass Protector', role: 'Swing Tackle',
        age: 24, birthday: '2002-03-22', college: 'William & Mary', height: 76, weight: 304,
        experience_years: 2, clutch_factor: 72, draftYear: 2025, draftTeam: 'LVR', draftRound: 3, draftPick: 92,
        spd: 64, acc: 68, agi: 66, str: 84, awr: 70, sta: 84, inj: 86,
        blk: 72, leadBlocking: 70, impactBlocking: 72, pbp: 72, rbp: 70,
        skinTone: 4, faceIdx: 5, hairIdx: 2, hairColor: 'black',
        tend: ['pass_block'], potential: 78,
        contract: { totalValue: 5.2, incentiveCap: 5.2, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 1.4,
          annualBreakdown: [ { year: 2026, cash: 1.1 }, { year: 2027, cash: 1.2 }, { year: 2028, cash: 1.3 } ] },
        awards: [] },
      { num: 70, name: 'Steven Burfield', pos: 'LG', ovr: 76, arch: 'Run Blocker', role: 'Starting Left Guard',
        age: 26, birthday: '2000-07-19', college: 'UTSA', height: 76, weight: 300,
        experience_years: 5, clutch_factor: 76, draftYear: 2022, draftTeam: 'SFO', draftRound: 4, draftPick: 134,
        spd: 64, acc: 68, agi: 66, str: 86, awr: 78, sta: 86, inj: 84,
        blk: 76, leadBlocking: 78, impactBlocking: 78, pbp: 74, rbp: 78,
        skinTone: 0, faceIdx: 4, hairIdx: 1, hairColor: 'brown',
        tend: ['run_block'], potential: 78,
        contract: { totalValue: 1.76, incentiveCap: 1.8, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0,
          annualBreakdown: [ { year: 2026, cash: 1.76 } ] },
        awards: [] },
      { num: 77, name: 'Brett Cabell', pos: 'LG', ovr: 72, arch: 'Athletic', role: 'Guard Reserve',
        age: 25, birthday: '2001-09-03', college: 'Kansas', height: 76, weight: 308,
        experience_years: 2, clutch_factor: 72, draftYear: 2025, draftTeam: 'LVR', draftRound: 6, draftPick: 196,
        spd: 66, acc: 70, agi: 68, str: 84, awr: 70, sta: 84, inj: 86,
        blk: 72, leadBlocking: 70, impactBlocking: 72, pbp: 70, rbp: 72,
        skinTone: 0, faceIdx: 5, hairIdx: 2, hairColor: 'brown',
        tend: ['run_block'], potential: 76,
        contract: { totalValue: 4.6, incentiveCap: 4.6, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 0.6,
          annualBreakdown: [ { year: 2026, cash: 1.0 }, { year: 2027, cash: 1.1 }, { year: 2028, cash: 1.2 } ] },
        awards: [] },
      { num: 65, name: 'Travis Lindenbaum', pos: 'C', ovr: 90, arch: 'Pass Protector', role: 'Franchise Center',
        age: 26, birthday: '2000-04-07', college: 'Iowa', height: 74, weight: 305,
        experience_years: 5, clutch_factor: 90, draftYear: 2022, draftTeam: 'BAL', draftRound: 1, draftPick: 25,
        spd: 68, acc: 74, agi: 78, str: 88, awr: 92, sta: 92, inj: 90,
        blk: 90, leadBlocking: 88, impactBlocking: 88, pbp: 90, rbp: 88, pbf: 88, rbf: 86,
        skinTone: 0, faceIdx: 2, hairIdx: 1, hairColor: 'brown',
        tend: ['anchor', 'pass_block', 'run_block'], potential: 92,
        contract: { totalValue: 81.0, incentiveCap: 81.0, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 60.0,
          annualBreakdown: [ { year: 2026, cash: 30.0 }, { year: 2027, cash: 30.0 }, { year: 2028, cash: 21.0 } ] },
        awards: [ { icon: '🏟️', label: 'PRO BOWL', desc: '3x Pro Bowl', year: 2025 }, { icon: '🏆', label: 'ALL-PRO', desc: 'Highest-paid center', year: 2024 } ] },
      { num: 66, name: 'Tyler Zahn III', pos: 'C', ovr: 72, arch: 'Run Blocker', role: 'Interior Reserve',
        age: 24, birthday: '2002-11-28', college: 'Texas A&M', height: 79, weight: 319,
        experience_years: 0, clutch_factor: 72, draftYear: 2026, draftTeam: 'LVR', draftRound: 3, draftPick: 91,
        spd: 62, acc: 66, agi: 64, str: 88, awr: 70, sta: 86, inj: 90,
        blk: 72, leadBlocking: 74, impactBlocking: 74, pbp: 70, rbp: 74,
        skinTone: 0, faceIdx: 3, hairIdx: 1, hairColor: 'brown',
        tend: ['run_block'], potential: 80,
        contract: { totalValue: 5.6, incentiveCap: 5.6, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 1.6,
          annualBreakdown: [ { year: 2026, cash: 1.1 }, { year: 2027, cash: 1.3 }, { year: 2028, cash: 1.5 }, { year: 2029, cash: 1.7 } ] },
        awards: [] },
      { num: 58, name: 'Jordan Power-Johnson', pos: 'RG', ovr: 78, arch: 'Run Blocker', role: 'Starting Right Guard',
        age: 23, birthday: '2003-01-16', college: 'Oregon', height: 75, weight: 325,
        experience_years: 3, clutch_factor: 78, draftYear: 2024, draftTeam: 'LVR', draftRound: 2, draftPick: 44,
        spd: 64, acc: 70, agi: 68, str: 90, awr: 76, sta: 88, inj: 88,
        blk: 78, leadBlocking: 80, impactBlocking: 82, pbp: 74, rbp: 80,
        skinTone: 0, faceIdx: 4, hairIdx: 2, hairColor: 'brown',
        tend: ['run_block', 'mauler'], potential: 84,
        contract: { totalValue: 7.2, incentiveCap: 7.2, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 4.0,
          annualBreakdown: [ { year: 2026, cash: 1.59 }, { year: 2027, cash: 1.9 } ] },
        awards: [] },
      { num: 76, name: 'Connor Rodgers', pos: 'RG', ovr: 72, arch: 'Athletic', role: 'Guard Reserve',
        age: 25, birthday: '2001-05-09', college: 'Texas Tech', height: 76, weight: 312,
        experience_years: 2, clutch_factor: 72, draftYear: 2025, draftTeam: 'LVR', draftRound: 5, draftPick: 162,
        spd: 64, acc: 68, agi: 66, str: 86, awr: 70, sta: 84, inj: 86,
        blk: 72, leadBlocking: 72, impactBlocking: 74, pbp: 70, rbp: 74,
        skinTone: 0, faceIdx: 5, hairIdx: 1, hairColor: 'brown',
        tend: ['run_block'], potential: 76,
        contract: { totalValue: 4.4, incentiveCap: 4.4, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 0.5,
          annualBreakdown: [ { year: 2026, cash: 1.0 }, { year: 2027, cash: 1.1 }, { year: 2028, cash: 1.2 } ] },
        awards: [] },
      { num: 71, name: 'Derek Glazer', pos: 'RT', ovr: 76, arch: 'Run Blocker', role: 'Starting Right Tackle',
        age: 24, birthday: '2002-08-30', college: 'Maryland', height: 76, weight: 331,
        experience_years: 3, clutch_factor: 76, draftYear: 2024, draftTeam: 'LVR', draftRound: 3, draftPick: 77,
        spd: 62, acc: 66, agi: 64, str: 90, awr: 74, sta: 86, inj: 84,
        blk: 76, leadBlocking: 78, impactBlocking: 78, pbp: 72, rbp: 78,
        skinTone: 0, faceIdx: 3, hairIdx: 1, hairColor: 'brown',
        tend: ['run_block', 'anchor'], potential: 82,
        contract: { totalValue: 5.4, incentiveCap: 5.4, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 1.8,
          annualBreakdown: [ { year: 2026, cash: 1.33 }, { year: 2027, cash: 1.5 } ] },
        awards: [] },

      // ── Defense / special teams kept so the roster is playable ──────────
      { num: 98, name: 'Maxx Crosby', pos: 'LE', ovr: 96, arch: 'Pass Rusher', role: 'Franchise Edge', age: 29, experience_years: 8, college: 'Eastern Michigan', height: 77, weight: 255, spd: 90, str: 92, psr: 96, tak: 88, awr: 92, tend: ['edge_speed','bull_rush','blitz_threat'] },
      { num: 91, name: 'Tuli Tuipulotu', pos: 'RE', ovr: 80, arch: 'Pass Rusher', age: 24, experience_years: 3, spd: 82, str: 84, psr: 82, awr: 76 },
      { num: 95, name: 'Adam Butler', pos: 'DT', ovr: 78, arch: 'Run Stopper', age: 32, experience_years: 9, str: 88, tak: 80 },
      { num: 54, name: 'Nakobe Dean', pos: 'MLB', ovr: 80, arch: 'Hybrid', age: 26, experience_years: 4, spd: 84, tak: 84, cov: 80, awr: 82 },
      { num: 7, name: 'Quay Walker', pos: 'OLB', ovr: 78, arch: 'Run Stopper', age: 26, experience_years: 4, spd: 84, tak: 82, awr: 78 },
      { num: 26, name: 'Taron Johnson', pos: 'CB', ovr: 82, arch: 'Hybrid', age: 30, experience_years: 8, spd: 88, cov: 84, awr: 84, tend: ['press_man'] },
      { num: 21, name: 'Eric Stokes', pos: 'CB', ovr: 76, arch: 'Hybrid', age: 27, experience_years: 5, spd: 90, cov: 76 },
      { num: 32, name: 'Jeremy Chinn', pos: 'SS', ovr: 80, arch: 'Hybrid', age: 28, experience_years: 6, spd: 86, tak: 84, cov: 78, awr: 82 },
      { num: 6, name: 'Matt Gay', pos: 'K', ovr: 84, arch: 'Accuracy', age: 32, experience_years: 7, str: 80, awr: 88 },
      { num: 4, name: 'AJ Cole', pos: 'P', ovr: 86, arch: 'Directional', age: 30, experience_years: 7, str: 86, awr: 88 },
    ],
  },

  // ════════════════════════ NFC EAST ════════════════════════
  DAL: {
    abbr: 'DAL', team: 'Dallas Longhorns',
    coaching: { hc: 'Brian Schottenheimer', off: 'Air Raid', def: 'Man Coverage', fourthDownAggression: 70, tempo: 'Fast', notes: 'Dak quick game + Lamb iso routes; Parsons-led pressure' },
    players: [
      // Real Player: Dak Prescott
      { num: 4, name: 'Dane Presley', pos: 'QB', ovr: 90, arch: 'Field General', role: 'Franchise Elite QB', age: 32, birthday: '1993-07-29', college: 'Mississippi State', height: 74, weight: 238, experience_years: 10, clutch_factor: 92, draftYear: 2016, draftTeam: 'DAL', draftRound: 4, draftPick: 135, spd: 76, acc: 80, agi: 77, str: 75, awr: 94, sta: 95, inj: 90, thp: 91, tha: 90, throwOnRun: 84, throwUnderPressure: 90, breakSack: 80, playAction: 89, juke: 65, breakTackle: 68, elusiveness: 66, ballCarrying: 76, bsv: 78, skinTone: 2, faceIdx: 4, hairIdx: 1, hairColor: 'black', tend: ['pocket_passer', 'accurate_distributor', 'loves_medium_shots', 'high_pocket_presence'],  potential: 90, contract: { totalValue: 240.0, incentiveCap: 245.0, yearsRemaining: 3, expiryYear: 2029, noTradeClause: true, rollingGuarantee: 231.0, annualBreakdown: [ { year: 2026, cash: 60.0 }, { year: 2027, cash: 60.0 }, { year: 2028, cash: 60.0 } ] }, awards: [ { icon: "🏆", label: "PRO BOWL SELECTION", desc: "Elite Status", year: 2024 } ] 
      },

      // Real Player: Sam Howell
      { num: 14, name: 'Sean Howell', pos: 'QB', ovr: 76, arch: 'Gunslinger', role: 'Primary Backup QB', age: 25, birthday: '2000-09-16', college: 'North Carolina', height: 73, weight: 220, experience_years: 4, clutch_factor: 80, draftYear: 2022, draftTeam: 'WAS', draftRound: 5, draftPick: 144, spd: 79, acc: 82, agi: 78, str: 68, awr: 78, sta: 88, inj: 91, thp: 89, tha: 78, throwOnRun: 82, throwUnderPressure: 74, breakSack: 84, playAction: 80, juke: 68, breakTackle: 65, elusiveness: 70, ballCarrying: 70, bsv: 68, skinTone: 0, faceIdx: 2, hairIdx: 2, hairColor: 'brown', tend: ['scramble_often', 'aggressive', 'high_variance'], potential: 80, contract: { totalValue: 4.0, incentiveCap: 4.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.5, annualBreakdown: [ { year: 2026, cash: 4.0 } ] }, awards: []
      },

      // Real Player: Joe Milton III
      { num: 19, name: 'John Milton', 
        pos: 'QB',
        ovr: 68,
        arch: 'Gunslinger',
        role: 'Developmental QB',
        age: 26,
        birthday: '2000-03-06',
        college: 'Tennessee',
        height: 77, 
        weight: 245,
        experience_years: 2,
        clutch_factor: 70,
        draftYear: 2024,
        draftTeam: 'NE',
        draftRound: 6,
        draftPick: 193,
        spd: 82, acc: 85, agi: 76, str: 80, awr: 68, sta: 85, inj: 88,
        thp: 98, tha: 71, throwOnRun: 78, throwUnderPressure: 65, breakSack: 88, playAction: 74,
        juke: 58, breakTackle: 75, elusiveness: 60, ballCarrying: 72, bsv: 65,
        skinTone: 2, faceIdx: 7, hairIdx: 3, hairColor: 'black',
        tend: ['aggressive_deep', 'loves_deep_shots', 'scramble_often'],
        potential: 76,
        contract: {
          totalValue: 1.1, incentiveCap: 1.3, yearsRemaining: 1, expiryYear: 2027,
          noTradeClause: false, rollingGuarantee: 0.1,
          annualBreakdown: [ { year: 2026, cash: 1.1 } ]
        },
        awards: []
      },

      // ==========================================
      // 🏃‍♂️ RUNNING BACKS & FULLBACKS (RB/FB)
      // ==========================================

      // Real Player: Javonte Williams
      {
        num: 33,
        name: 'Jerome Walton', 
        pos: 'RB',
        ovr: 81, 
        arch: 'Power',
        role: 'Primary Workhorse Back',
        age: 26,
        birthday: '2000-04-25',
        college: 'North Carolina',
        height: 70, 
        weight: 220,
        experience_years: 5, 
        clutch_factor: 83,
        draftYear: 2021,
        draftTeam: 'DEN',
        draftRound: 2,
        draftPick: 35,
        spd: 87, acc: 90, agi: 86, str: 85, awr: 83, sta: 90, inj: 84,
        juke: 80, breakTackle: 92, stiffArm: 87, elusiveness: 74, changeOfDirection: 84, ballCarrying: 88, bsv: 86,
        cat: 75, rte: 70,
        skinTone: 2, faceIdx: 5, hairIdx: 2, hairColor: 'black',
        tend: ['break_tackles', 'patient_runner'],
        contract: {
          totalValue: 6.0, incentiveCap: 7.2, yearsRemaining: 1, expiryYear: 2027,
          noTradeClause: false, rollingGuarantee: 3.0,
          annualBreakdown: [ { year: 2026, cash: 6.0 } ]
        },
        awards: []
      },

      // Real Player: Jaydon Blue
      { num: 23, name: 'Jordan Blue', pos: 'RB', ovr: 77, arch: 'Elusive Speedster', role: 'Change of Pace Back', age: 21, birthday: '2005-01-18', college: 'Texas', height: 70, weight: 200, experience_years: 0, clutch_factor: 78, draftYear: 2026, draftTeam: 'DAL', draftRound: 3, draftPick: 88, spd: 94, acc: 93, agi: 91, str: 68, awr: 71, sta: 88, inj: 90, juke: 88, breakTackle: 70, stiffArm: 64, elusiveness: 90, changeOfDirection: 91, ballCarrying: 78, bsv: 76, cat: 72, rte: 68, skinTone: 2, faceIdx: 12, hairIdx: 4, hairColor: 'black', tend: ['home_run_hitter', 'cutback'], contract: { totalValue: 5.4, incentiveCap: 5.9, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 1.2, annualBreakdown: [ { year: 2026, cash: 1.1 }, { year: 2027, cash: 1.3 }, { year: 2028, cash: 1.4 }, { year: 2029, cash: 1.6 } ] },
        awards: []
      },

      // Real Player: Malik Davis
      { num: 34, name: 'Miles Davis', pos: 'RB', ovr: 72, arch: 'Receiving', role: 'Reserve Back', age: 26, birthday: '1998-11-16', college: 'Florida', height: 71, weight: 202,
        experience_years: 4, 
        clutch_factor: 72,
        draftYear: 2022,
        draftTeam: 'DAL',
        draftRound: 7,
        draftPick: 261,
        spd: 86, acc: 88, agi: 85, str: 66, awr: 74, sta: 84, inj: 85,
        juke: 78, breakTackle: 68, stiffArm: 60, elusiveness: 76, changeOfDirection: 83, ballCarrying: 75, bsv: 74,
        cat: 80, rte: 74,
        skinTone: 2, faceIdx: 3, hairIdx: 1, hairColor: 'black',
        tend: ['pass_catcher'],
        contract: {
          totalValue: 1.1, incentiveCap: 1.2, yearsRemaining: 1, expiryYear: 2027,
          noTradeClause: false, rollingGuarantee: 0.1,
          annualBreakdown: [ { year: 2026, cash: 1.1 } ]
        },
        awards: []
      },

      // Real Player: Hunter Luepke
      { num: 40, name: 'Hudson Lucas', pos: 'FB', ovr: 78, arch: 'Blocking', role: 'Starting Fullback', age: 26, birthday: '2000-02-28',
        college: 'North Dakota State', height: 73, weight: 238,
        experience_years: 4, 
        clutch_factor: 80,
        draftYear: 2023,
        draftTeam: 'DAL',
        draftRound: 7,
        draftPick: 259,
        spd: 74, acc: 82, agi: 75, str: 85, awr: 81, sta: 88, inj: 92,
        juke: 50, breakTackle: 80, stiffArm: 76, ballCarrying: 84, bsv: 84,
        cat: 74, rte: 60, catchingTraffic: 72,
        blk: 82, leadBlocking: 86, impactBlocking: 84, rbp: 82, rbf: 76,
        skinTone: 0, faceIdx: 6, hairIdx: 2, hairColor: 'brown',
        tend: ['block_tight', 'block_inside', 'pass_block'],
        contract: {
          totalValue: 3.2, incentiveCap: 3.5, yearsRemaining: 1, expiryYear: 2027,
          noTradeClause: false, rollingGuarantee: 0.5,
          annualBreakdown: [ { year: 2026, cash: 3.2 } ]
        },
        awards: []
      },

      // ==========================================
      // 🏈 WIDE RECEIVERS (WR)
      // ==========================================

      // Real Player: CeeDee Lamb
      { num: 88, name: 'Christian Lane', pos: 'WR', ovr: 98, arch: 'Route Technician', role: 'Franchise Elite WR', age: 27, birthday: '1999-04-08', college: 'Oklahoma', height: 74,  weight: 200, experience_years: 7, clutch_factor: 97, draftYear: 2020, draftTeam: 'DAL', draftRound: 1, draftPick: 17, spd: 93, acc: 94, agi: 96, str: 72, awr: 97, sta: 96, inj: 94, cat: 97, rte: 98, catchingTraffic: 94, spectacularCatch: 96, release: 92, jump: 90, juke: 94, breakTackle: 82, elusiveness: 94, changeOfDirection: 96, ballCarrying: 85, bsv: 84, skinTone: 2, faceIdx: 1, hairIdx: 6, hairColor: 'black', tend: ['crisp_routes', 'yac_threat', 'loves_medium_shots', 'contested_catch'],
        contract: { totalValue: 136.0, incentiveCap: 140.0, yearsRemaining: 3, expiryYear: 2029,
          noTradeClause: true, rollingGuarantee: 100.0,
          annualBreakdown: [ { year: 2026, cash: 34.0 }, { year: 2027, cash: 34.0 }, { year: 2028, cash: 34.0 } ]
        },
        awards: [ { icon: "🏆", label: "ALL-PRO EXTENSION", desc: "League Leading Production", year: 2024 } ]
      },

      // Real Player: George Pickens
      { num: 3, name: 'Grant Pickens',  pos: 'WR', ovr: 88,  arch: 'Deep Threat', role: 'Primary Wide Receiver', age: 25, birthday: '2001-03-04', college: 'Georgia', height: 75, weight: 200, experience_years: 5, clutch_factor: 90, draftYear: 2022, draftTeam: 'PIT', draftRound: 2, draftPick: 52, spd: 92, acc: 93, agi: 89, str: 75, awr: 88, sta: 92, inj: 91, cat: 90, rte: 86, catchingTraffic: 92, spectacularCatch: 98, release: 87, jump: 96, juke: 80, breakTackle: 78, elusiveness: 82, changeOfDirection: 88, ballCarrying: 81, bsv: 80, skinTone: 2, faceIdx: 8, hairIdx: 3, hairColor: 'black', tend: ['contested_catch', 'deep_threat', 'loves_deep_shots'], contract: { totalValue: 48.0, incentiveCap: 52.0, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 24.0, annualBreakdown: [ { year: 2026, cash: 15.0 }, { year: 2027, cash: 16.5 }, { year: 2028, cash: 16.5 } ]
        },
        awards: []
      },
      // Real Player: KaVontae Turpin
      { num: 9, name: 'Kevin Turner', pos: 'WR', ovr: 79, arch: 'Slot', role: 'Speed Specialist / Returner', age: 29, birthday: '1996-08-02', college: 'TCU', height: 69, weight: 153, experience_years: 5, clutch_factor: 84, draftYear: 2022, draftTeam: 'DAL', draftRound: 7, draftPick: 260, spd: 97, acc: 96, agi: 95, str: 50, awr: 80, sta: 89, inj: 88, cat: 81, rte: 80, catchingTraffic: 68, spectacularCatch: 75, release: 78, jump: 81, juke: 94, elusiveness: 95, changeOfDirection: 95, ballCarrying: 74, bsv: 72, skinTone: 2, faceIdx: 11, hairIdx: 2, hairColor: 'black',tend: ['yac_threat', 'loves_short_shots', 'home_run_hitter'],contract: {totalValue: 3.5, incentiveCap: 4.1, yearsRemaining: 1, expiryYear: 2027,noTradeClause: false, rollingGuarantee: 1.2,annualBreakdown: [ { year: 2026, cash: 3.5 } ]},awards: [ { icon: "🏟️", label: "RETURN MVP", desc: "All-Star Return Unit Specialist", year: 2023 } ]},
      // Real Player: Marquez Valdes-Scantling Frame Variant
      {num: 11,name: 'Marcus Valdes',pos: 'WR',ovr: 77,arch: 'Deep Threat',role: 'Vertical Route Depth',age: 31,birthday: '1994-10-10',college: 'South Florida',height: 76,weight: 206,experience_years: 9,clutch_factor: 78,draftYear: 2018,draftTeam: 'GB',draftRound: 5,draftPick: 174,spd: 93, acc: 90, agi: 86, str: 64, awr: 80, sta: 86, inj: 89,cat: 78, rte: 76, catchingTraffic: 72, spectacularCatch: 83, release: 80, jump: 87,juke: 70, elusiveness: 72, changeOfDirection: 84, ballCarrying: 76, bsv: 75,skinTone: 2, faceIdx: 5, hairIdx: 4, hairColor: 'black',tend: ['deep_threat', 'loves_deep_shots'],contract: {totalValue: 2.5, incentiveCap: 3.0, yearsRemaining: 1, expiryYear: 2027,noTradeClause: false, rollingGuarantee: 0.5,annualBreakdown: [ { year: 2026, cash: 2.5 } ]},awards: []},
      // Real Player: Jonathan Mingo
      {num: 81,name: 'Jordan Miller',pos: 'WR',ovr: 75,arch: 'Possession',role: 'Rotational Receiver',age: 25,birthday: '2001-04-20',college: 'Ole Miss',height: 74,weight: 220,experience_years: 4,clutch_factor: 74,draftYear: 2023,draftTeam: 'CAR',draftRound: 2,draftPick: 39,spd: 89, acc: 91, agi: 86, str: 76, awr: 76, sta: 88, inj: 91,cat: 80, rte: 78, catchingTraffic: 81, spectacularCatch: 79, release: 82, jump: 85,juke: 72, breakTackle: 78, elusiveness: 70, changeOfDirection: 83, ballCarrying: 80, bsv: 78,skinTone: 2, faceIdx: 9, hairIdx: 2, hairColor: 'black',tend: ['contested_catch', 'loves_short_shots'],contract: {totalValue: 4.2, incentiveCap: 4.8, yearsRemaining: 1, expiryYear: 2027,noTradeClause: false, rollingGuarantee: 1.0,annualBreakdown: [ { year: 2026, cash: 4.2 } ]},awards: []},
      // Real Player: Ryan Flournoy
      {num: 18,name: 'Ryan Fletcher',pos: 'WR',ovr: 74,arch: 'Possession',role: 'Roster Depth Receiver',age: 26,birthday: '1999-10-27',college: 'Southeast Missouri State',height: 73,weight: 200,experience_years: 3,clutch_factor: 75,draftYear: 2024,draftTeam: 'DAL',draftRound: 6,draftPick: 216,spd: 90, acc: 91, agi: 88, str: 70, awr: 74, sta: 87, inj: 88,cat: 82, rte: 77, catchingTraffic: 78, spectacularCatch: 82, release: 75, jump: 88,skinTone: 2, faceIdx: 6, hairIdx: 1, hairColor: 'black',tend: ['loves_medium_shots', 'contested_catch'],contract: {totalValue: 2.1, incentiveCap: 2.4, yearsRemaining: 2, expiryYear: 2028,noTradeClause: false, rollingGuarantee: 0.2,annualBreakdown: [ { year: 2026, cash: 1.0 }, { year: 2027, cash: 1.1 } ]},awards: []},
      // Real Player: Tyler Johnson
      {num: 84,name: 'Tyler Jackson',pos: 'WR',ovr: 73,arch: 'Slot',role: 'Reserve Receiver',age: 27,birthday: '1998-08-25',college: 'Minnesota',height: 73,weight: 206,experience_years: 6,clutch_factor: 76,draftYear: 2020,draftTeam: 'TB',draftRound: 5,draftPick: 161,spd: 86, acc: 88, agi: 87, str: 65, awr: 79, sta: 85, inj: 84,cat: 83, rte: 80, catchingTraffic: 80, spectacularCatch: 74, release: 70, jump: 81,skinTone: 2, faceIdx: 14, hairIdx: 3, hairColor: 'black',tend: ['loves_short_shots'],contract: {totalValue: 1.2, incentiveCap: 1.4, yearsRemaining: 1, expiryYear: 2027,noTradeClause: false, rollingGuarantee: 0.1,annualBreakdown: [ { year: 2026, cash: 1.2 } ]},awards: []},
      // ==========================================// 🛡️ TIGHT ENDS (TE)// ==========================================// 
      {num: 87,name: 'Jason Ferguson',pos: 'TE',ovr: 88,arch: 'Receiving',role: 'Elite Tight End',age: 27,birthday: '1999-01-18',college: 'Wisconsin',height: 77,weight: 244,experience_years: 5,clutch_factor: 91,draftYear: 2022,draftTeam: 'DAL',draftRound: 4,draftPick: 129,spd: 84, acc: 88, agi: 85, str: 80, awr: 90, sta: 93, inj: 91,cat: 89, rte: 86, catchingTraffic: 90, spectacularCatch: 85, release: 78, jump: 87,juke: 72, breakTackle: 76, elusiveness: 70, changeOfDirection: 84, ballCarrying: 82, bsv: 82,blk: 76, leadBlocking: 72, impactBlocking: 76, pbp: 71, rbp: 75,skinTone: 0, faceIdx: 3, hairIdx: 2, hairColor: 'brown',tend: ['Vertical_Threat', 'contested_catch', 'loves_medium_shots'],contract: {totalValue: 40.0, incentiveCap: 44.0, yearsRemaining: 3, expiryYear: 2029,noTradeClause: true, rollingGuarantee: 22.0,annualBreakdown: [ { year: 2026, cash: 12.0 }, { year: 2027, cash: 14.0 }, { year: 2028, cash: 14.0 } ]},awards: [ { icon: "🏟️", label: "PRO BOWL TARGET", desc: "Top-Tier Production Asset", year: 2024 } ]},
      // Real Player: Luke Schoonmaker
      {num: 86,name: 'Lucas Schoon',pos: 'TE',ovr: 77,arch: 'Vertical',role: 'Starting Tight End Depth',age: 27,birthday: '1998-09-28',college: 'Michigan',height: 78,weight: 250,experience_years: 4,clutch_factor: 76,draftYear: 2023,draftTeam: 'DAL',draftRound: 2,draftPick: 58,spd: 85, acc: 87, agi: 80, str: 82, awr: 77, sta: 89, inj: 86,cat: 76, rte: 73, catchingTraffic: 74, spectacularCatch: 72, release: 70, jump: 84,blk: 79, leadBlocking: 77, impactBlocking: 81, pbp: 72, rbp: 78,skinTone: 0, faceIdx: 5, hairIdx: 1, hairColor: 'blonde',tend: ['Vertical_Threat', 'Blocking'],contract: {totalValue: 6.2, incentiveCap: 6.8, yearsRemaining: 1, expiryYear: 2027,noTradeClause: false, rollingGuarantee: 2.0,annualBreakdown: [ { year: 2026, cash: 2.2 } ]},awards: []},
      // ==========================================// 🧱 OFFENSIVE LINE (OL)// ==========================================
// Real Player: Tyler Guyton
      { num: 60, name: 'Tate Guyton', pos: 'LT', ovr: 82, arch: 'Pass Protector', role: 'Starting Left Tackle', age: 24, birthday: '2001-06-11', college: 'Oklahoma', height: 80, weight: 322, experience_years: 3, clutch_factor: 80, draftYear: 2024, draftTeam: 'DAL', draftRound: 1, draftPick: 29, spd: 70, acc: 76, agi: 75, str: 91, awr: 81, sta: 92, inj: 90, blk: 84, leadBlocking: 78, impactBlocking: 85, pbp: 87, rbp: 82, pbf: 86, rbf: 80, potential: 90, contract: { totalValue: 13.2, incentiveCap: 14.0, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 6.0, annualBreakdown: [ { year: 2026, cash: 4.2 } ] }, awards: []
},

// Real Player: Nate Thomas
{ num: 74, name: 'Nathan Thomas', pos: 'LT', ovr: 70, arch: 'Run Blocker', role: 'Backup Tackle Depth', age: 24, birthday: '2002-05-15', college: 'Louisiana', height: 77, weight: 331,
  experience_years: 2,
  clutch_factor: 70,
  draftYear: 2024,
  draftTeam: 'DAL',
  draftRound: 7,
  draftPick: 233,
  spd: 62, acc: 68, agi: 65, str: 88, awr: 68, sta: 85, inj: 86,
  blk: 72, leadBlocking: 74, impactBlocking: 76, pbp: 68, rbp: 75, pbf: 66, rbf: 73,
  potential: 78,
  contract: {
    totalValue: 1.1, incentiveCap: 1.2, yearsRemaining: 2, expiryYear: 2028,
    noTradeClause: false, rollingGuarantee: 0.1,
    annualBreakdown: [ { year: 2026, cash: 0.5 }, { year: 2027, cash: 0.6 } ]
  },
  awards: []
},

// Real Player: Tyler Smith
{ num: 73, name: 'Tyson Smith', pos: 'LG', ovr: 91,
  arch: 'Run Blocker',
  role: 'Elite Starting Guard',
  age: 25,
  birthday: '2001-04-03',
  college: 'Tulsa',
  height: 77,
  weight: 332,
  experience_years: 5,
  clutch_factor: 88,
  draftYear: 2022,
  draftTeam: 'DAL',
  draftRound: 1,
  draftPick: 24,
  spd: 72, acc: 78, agi: 74, str: 94, awr: 91, sta: 94, inj: 93,
  blk: 92, leadBlocking: 91, impactBlocking: 95, pbp: 88, rbp: 95, pbf: 86, rbf: 93,
  potential: 94,
  contract: {
    totalValue: 11.4, incentiveCap: 12.5, yearsRemaining: 1, expiryYear: 2027,
    noTradeClause: false, rollingGuarantee: 5.8,
    annualBreakdown: [ { year: 2026, cash: 3.2 } ]
  },
  awards: [ { icon: "🏆", label: "ALL-IRON SELECTION", desc: "First-Team All-Pro Anchor", year: 2025 } ]
},

// Real Player: Trevor Keegan
 { num: 63,
  name: 'Trenton Keegan',
  pos: 'LG',
  ovr: 72,
  arch: 'Run Blocker',
  role: 'Interior Line Depth',
  age: 25,
  birthday: '2000-08-30',
  college: 'Michigan',
  height: 77,
  weight: 310,
  experience_years: 3,
  clutch_factor: 73,
  draftYear: 2024,
  draftTeam: 'PHI',
  draftRound: 5,
  draftPick: 172,
  spd: 60, acc: 66, agi: 64, str: 86, awr: 74, sta: 85, inj: 88,
  blk: 74, leadBlocking: 78, impactBlocking: 75, pbp: 68, rbp: 76, pbf: 66, rbf: 74,
  potential: 78,
  contract: {
    totalValue: 1.2, incentiveCap: 1.4, yearsRemaining: 2, expiryYear: 2028,
    noTradeClause: false, rollingGuarantee: 0.15,
    annualBreakdown: [ { year: 2026, cash: 0.6 }, { year: 2027, cash: 0.6 } ]
  },
  awards: []
},

// Real Player: Cooper Beebe
{ num: 56, name: 'Carter Beebe', pos: 'C', ovr: 81, arch: 'Athletic', role: 'Starting Center', age: 25, birthday: '2001-01-28', college: 'Kansas State', height: 75, weight: 322, experience_years: 3, clutch_factor: 82, draftYear: 2024, draftTeam: 'DAL', draftRound: 3, draftPick: 73, spd: 66, acc: 72, agi: 71, str: 90, awr: 84, sta: 91, inj: 90, blk: 82, leadBlocking: 84, impactBlocking: 82, pbp: 80, rbp: 83, pbf: 79, rbf: 82, potential: 88, contract: { totalValue: 5.4, incentiveCap: 5.8, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 1.2, annualBreakdown: [ { year: 2026, cash: 1.3 }, { year: 2027, cash: 1.5 } ] }, awards: []
},

// Real Player: Nick Leverett
{ num: 61, name: 'Noah Leverett', pos: 'C', ovr: 72, arch: 'Run Blocker',
  role: 'Interior Swing Reserve',
  age: 29,
  birthday: '1997-01-11',
  college: 'Rice',
  height: 76,
  weight: 310,
  experience_years: 6,
  clutch_factor: 74,
  draftYear: 2020,
  draftTeam: 'TB',
  draftRound: 7,
  draftPick: 256,
  spd: 58, acc: 64, agi: 62, str: 85, awr: 78, sta: 84, inj: 82,
  blk: 73, leadBlocking: 72, impactBlocking: 74, pbp: 68, rbp: 75, pbf: 68, rbf: 72,
  potential: 72,
  contract: {
    totalValue: 1.1, incentiveCap: 1.3, yearsRemaining: 1, expiryYear: 2027,
    noTradeClause: false, rollingGuarantee: 0.2,
    annualBreakdown: [ { year: 2026, cash: 1.1 } ]
  },
  awards: []
},

// Real Player: Tyler Booker
{
  num: 65,
  name: 'Trevon Booker',
  pos: 'RG',
  ovr: 80,
  arch: 'Run Blocker',
  role: 'Starting Right Guard',
  age: 21,
  birthday: '2004-12-10',
  college: 'Alabama',
  height: 77,
  weight: 325, experience_years: 0, clutch_factor: 83, draftYear: 2026, draftTeam: 'DAL', draftRound: 1, draftPick: 24, spd: 68, acc: 75, agi: 72, str: 92, awr: 76, sta: 92, inj: 94, blk: 82, leadBlocking: 86, impactBlocking: 88, pbp: 78, rbp: 85, pbf: 77, rbf: 82, potential: 92,
  contract: {
    totalValue: 14.2, incentiveCap: 15.0, yearsRemaining: 4, expiryYear: 2030,
    noTradeClause: false, rollingGuarantee: 14.2,
    annualBreakdown: [
      { year: 2026, cash: 2.6 }, { year: 2027, cash: 3.2 }, { year: 2028, cash: 3.8 }, { year: 2029, cash: 4.6 }
    ]
  },
  awards: []
},

// Real Player: T.J. Bass
{ num: 66, name: 'Trenton Bass', pos: 'RG', ovr: 76, arch: 'Athletic',
  role: 'Interior Line Reserve',
  age: 27,
  birthday: '1999-03-31',
  college: 'Oregon',
  height: 76,
  weight: 317,
  experience_years: 4,
  clutch_factor: 78,
  draftYear: 2023,
  draftTeam: 'DAL',
  draftRound: 7,
  draftPick: 259,
  spd: 63, acc: 68, agi: 68, str: 87, awr: 81, sta: 87, inj: 90,
  blk: 77, leadBlocking: 75, impactBlocking: 79, pbp: 75, rbp: 78, pbf: 74, rbf: 76,
  potential: 80,
  contract: {
    totalValue: 2.6, incentiveCap: 2.9, yearsRemaining: 1, expiryYear: 2027,
    noTradeClause: false, rollingGuarantee: 0.1,
    annualBreakdown: [ { year: 2026, cash: 2.6 } ]
  },
  awards: []
},

// Real Player: Terence Steele
{
  num: 78,
  name: 'Trevon Steele',
  pos: 'RT',
  ovr: 80,
  arch: 'Run Blocker',
  role: 'Starting Right Tackle',
  age: 29,
  birthday: '1997-06-04',
  college: 'Texas Tech',
  height: 78,
  weight: 318,
  experience_years: 7,
  clutch_factor: 80,
  draftYear: 2020,
  draftTeam: 'DAL',
  draftRound: 7,
  draftPick: 258,
  spd: 65, acc: 71, agi: 69, str: 89, awr: 84, sta: 90, inj: 86,
  blk: 81, leadBlocking: 83, impactBlocking: 85, pbp: 76, rbp: 84, pbf: 74, rbf: 81,
  potential: 81,
  contract: {
    totalValue: 82.5, incentiveCap: 86.0, yearsRemaining: 3, expiryYear: 2029,
    noTradeClause: false, rollingGuarantee: 50.0,
    annualBreakdown: [
      { year: 2026, cash: 14.0 }, { year: 2027, cash: 15.0 }, { year: 2028, cash: 16.5 }
    ]
  },
  awards: []
},

// Real Player: Drew Shelton
{
  num: 71,
  name: 'Drake Shelton',
  pos: 'RT',
  ovr: 71,
  arch: 'Pass Protector',
  role: 'Offensive Line Prospect',
  age: 23,
  birthday: '2003-05-18',
  college: 'Penn State',
  height: 77,
  weight: 306,
  experience_years: 0,
  clutch_factor: 71,
  draftYear: 2026,
  draftTeam: 'DAL',
  draftRound: 6,
  draftPick: 195,
  spd: 66, acc: 71, agi: 70, str: 86, awr: 67, sta: 86, inj: 91,
  blk: 72, leadBlocking: 66, impactBlocking: 71, pbp: 75, rbp: 69, pbf: 74, rbf: 67,
  potential: 84,
  contract: {
    totalValue: 4.1, incentiveCap: 4.3, yearsRemaining: 4, expiryYear: 2030,
    noTradeClause: false, rollingGuarantee: 0.15,
    annualBreakdown: [
      { year: 2026, cash: 0.90 }, { year: 2027, cash: 0.98 }, { year: 2028, cash: 1.04 }, { year: 2029, cash: 1.12 }
    ]
  },
  awards: []
},
// Real Player: Quinnen Williams (LDE1)
{
  num: 95,
  name: 'Quentin Williams',
  pos: 'LE',
  ovr: 94,
  arch: 'Run Wall',
  role: 'Franchise Defensive Anchor',
  age: 28,
  birthday: '1997-12-21',
  college: 'Alabama',
  height: 75,
  weight: 303,
  experience_years: 7,
  clutch_factor: 92,
  draftYear: 2019,
  draftTeam: 'NYJ',
  draftRound: 1,
  draftPick: 3,
  spd: 75, acc: 84, agi: 77, str: 95, awr: 94, sta: 89, inj: 91,
  playRecognition: 95, tak: 91, psr: 90, cov: 30, hitPower: 88, zoneCoverage: 25, manCoverage: 15, press: 5,
  pbp: 88, rbp: 94, powerMoves: 93, finesseMoves: 82,
  potential: 95,
  contract: {
    totalValue: 96.0, incentiveCap: 100.0, yearsRemaining: 2, expiryYear: 2028,
    noTradeClause: true, rollingGuarantee: 66.0,
    annualBreakdown: [ { year: 2026, cash: 24.0 }, { year: 2027, cash: 24.0 } ]
  },
  awards: [ { icon: "🏆", label: "ALL-IRON SELECTION", desc: "First-Team All-Pro DT", year: 2024 } ]
},

// Real Player: Tyrus Wheat (LDE2)
{
  num: 92,
  name: 'Tyler Wheaton',
  pos: 'LE',
  ovr: 71,
  arch: 'Run Stopper',
  role: 'Defensive Line Depth',
  age: 26,
  birthday: '1999-12-08',
  college: 'Mississippi State',
  height: 74,
  weight: 260,
  experience_years: 3,
  clutch_factor: 70,
  draftYear: 2023,
  draftTeam: 'DAL',
  draftRound: 7,
  draftPick: 257,
  spd: 78, acc: 80, agi: 75, str: 84, awr: 72, sta: 84, inj: 85,
  playRecognition: 70, tak: 74, psr: 72, cov: 45, hitPower: 76,
  powerMoves: 74, finesseMoves: 68,
  potential: 75,
  contract: {
    totalValue: 2.6, incentiveCap: 2.8, yearsRemaining: 1, expiryYear: 2027,
    noTradeClause: false, rollingGuarantee: 0.1,
    annualBreakdown: [ { year: 2026, cash: 2.6 } ]
  },
  awards: []
},

// Real Player: Tommy Dunn Jr. (LDE3)
{
  num: 91,
  name: 'Travis Dunn',
  pos: 'LE',
  ovr: 68,
  arch: 'Interior Penetrator',
  role: 'Defensive Line Depth',
  age: 23,
  birthday: '2003-01-15',
  college: 'Kansas',
  height: 75,
  weight: 310,
  experience_years: 0,
  clutch_factor: 68,
  draftYear: 2026,
  draftTeam: 'DAL',
  draftRound: 6,
  draftPick: 188,
  spd: 66, acc: 72, agi: 68, str: 88, awr: 65, sta: 82, inj: 88,
  playRecognition: 62, tak: 70, psr: 66, cov: 20, hitPower: 72,
  powerMoves: 70, finesseMoves: 58,
  potential: 80,
  contract: {
    totalValue: 4.1, incentiveCap: 4.3, yearsRemaining: 4, expiryYear: 2030,
    noTradeClause: false, rollingGuarantee: 0.15,
    annualBreakdown: [ { year: 2026, cash: 0.90 }, { year: 2027, cash: 0.98 } ]
  },
  awards: []
},


// ── NOSE TACKLE (NT) ────────────────────────────────────────────────────────

// Real Player: D.J. Dale / Withers Frame Variant (NT1)
{
  num: 96,
  name: 'Devon Withers',
  pos: 'DT',
  ovr: 75,
  arch: 'Nose Tackle',
  role: 'Interior Run Blocker',
  age: 25,
  birthday: '2000-10-30',
  college: 'Alabama',
  height: 73,
  weight: 300,
  experience_years: 3,
  clutch_factor: 74,
  draftYear: 2023,
  draftTeam: 'BUF',
  draftRound: 7,
  draftPick: 255,
  spd: 60, acc: 68, agi: 62, str: 90, awr: 76, sta: 82, inj: 86,
  playRecognition: 76, tak: 78, psr: 68, cov: 22, hitPower: 80,
  pbp: 72, rbp: 84, powerMoves: 74, finesseMoves: 52,
  potential: 79,
  contract: {
    totalValue: 2.8, incentiveCap: 3.1, yearsRemaining: 1, expiryYear: 2027,
    noTradeClause: false, rollingGuarantee: 0.2,
    annualBreakdown: [ { year: 2026, cash: 2.8 } ]
  },
  awards: []
},

// Real Player: Otito Ogbonnia (NT2)
{ num: 93, name: 'Owen Ogbonnia',
  pos: 'DT',
  ovr: 74,
  arch: 'Nose Tackle',
  role: 'Interior Line Reserve',
  age: 25,
  birthday: '2000-08-25',
  college: 'UCLA',
  height: 76,
  weight: 320,
  experience_years: 4,
  clutch_factor: 73,
  draftYear: 2022,
  draftTeam: 'LAC',
  draftRound: 5,
  draftPick: 160,
  spd: 58, acc: 66, agi: 60, str: 92, awr: 74, sta: 80, inj: 84,
  playRecognition: 74, tak: 76, psr: 65, cov: 15, hitPower: 82,
  pbp: 70, rbp: 82, powerMoves: 72, finesseMoves: 50,
  potential: 76,
  contract: {
    totalValue: 1.5, incentiveCap: 1.8, yearsRemaining: 1, expiryYear: 2027,
    noTradeClause: false, rollingGuarantee: 0.3,
    annualBreakdown: [ { year: 2026, cash: 1.5 } ]
  },
  awards: []
},

// Real Player: Jay Toia (NT3)
{
  num: 90,
  name: 'Jordan Toia',
  pos: 'DT',
  ovr: 71,
  arch: 'Run Stopper',
  role: 'Offensive Line Prospect',
  age: 23,
  birthday: '2003-02-14',
  college: 'UCLA',
  height: 75,
  weight: 325,
  experience_years: 0,
  clutch_factor: 70,
  draftYear: 2026,
  draftTeam: 'DAL',
  draftRound: 5,
  draftPick: 150,
  spd: 56, acc: 64, agi: 58, str: 91, awr: 68, sta: 84, inj: 90,
  playRecognition: 66, tak: 74, psr: 60, cov: 10, hitPower: 81,
  pbp: 65, rbp: 78, powerMoves: 68, finesseMoves: 48,
  potential: 83,
  contract: {
    totalValue: 4.3, incentiveCap: 4.5, yearsRemaining: 4, expiryYear: 2030,
    noTradeClause: false, rollingGuarantee: 0.25,
    annualBreakdown: [ { year: 2026, cash: 0.95 }, { year: 2027, cash: 1.0 } ]
  },
  awards: []
},

// ── RIGHT DEFENSIVE END (RDE) ──────────────────────────────────────────────

// Real Player: Kenny Clark (RDE1)
{ num: 97, name: 'Kendrick Clark', pos: 'RE', ovr: 86, arch: 'Nose Tackle', role: 'Interior Run Anchor', age: 30, birthday: '1995-10-04', college: 'UCLA',
  height: 75,
  weight: 314,
  experience_years: 10,
  clutch_factor: 86,
  draftYear: 2016,
  draftTeam: 'GB',
  draftRound: 1,
  draftPick: 27,
  spd: 66, acc: 75, agi: 68, str: 93, awr: 89, sta: 86, inj: 92,
  playRecognition: 91, tak: 87, psr: 82, cov: 20, hitPower: 84, zoneCoverage: 15, manCoverage: 10, press: 5,
  pbp: 80, rbp: 89, powerMoves: 86, finesseMoves: 68,
  potential: 86,
  contract: {
    totalValue: 64.0, incentiveCap: 68.0, yearsRemaining: 2, expiryYear: 2028,
    noTradeClause: false, rollingGuarantee: 35.5,
    annualBreakdown: [ { year: 2026, cash: 16.5 }, { year: 2027, cash: 17.5 } ]
  },
  awards: [ { icon: "🏟️", label: "PRO BOWL TARGET", desc: "Multi-Year Interior Leader", year: 2025 } ]
},

// Real Player: Jonathan Bullard (RDE2)
{ num: 99, name: 'Julian Bullard', pos: 'RE', ovr: 75, arch: 'Run Stopper', role: 'Defensive Line Rotation', age: 32, birthday: '1993-10-22', college: 'Florida', height: 75, weight: 290, experience_years: 10, clutch_factor: 76, draftYear: 2016, draftTeam: 'CHI', draftRound: 3, draftPick: 72, spd: 68, acc: 74, agi: 70, str: 88, awr: 82, sta: 82, inj: 84, playRecognition: 81, tak: 79, psr: 72, cov: 25, hitPower: 76, powerMoves: 75, finesseMoves: 66, potential: 75, contract: { totalValue: 2.2, incentiveCap: 2.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.5, annualBreakdown: [ { year: 2026, cash: 2.2 } ] }, awards: []
},

// Real Player: Kelvin Gilliam Jr. (RDE3)
{ num: 94, name: 'Kaleb Gilliam', pos: 'RE', ovr: 67, arch: 'Interior Penetrator', role: 'Defensive Line Depth', age: 23, birthday: '2002-11-12', college: 'Oklahoma', height: 75, weight: 295, experience_years: 0, clutch_factor: 65, draftYear: 2026, draftTeam: 'DAL', draftRound: 7, draftPick: 230, spd: 68, acc: 73, agi: 69, str: 86, awr: 64, sta: 80, inj: 89, playRecognition: 60, tak: 71, psr: 65, cov: 22, hitPower: 73, potential: 81, contract: { totalValue: 2.8, incentiveCap: 3.0, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.1, annualBreakdown: [ { year: 2026, cash: 0.65 }, { year: 2027, cash: 0.70 } ] }, awards: []
},
// ── WEAKSIDE OUTSIDE LINEBACKER (WLB) ───────────────────────────────────────

// Real Player: Rashan Gary (WLB1)
      { num: 52, name: 'Ryan Garrett', pos: 'LB', ovr: 88, arch: 'Pass-Rushing LB', role: 'Primary Edge Threat', age: 28, birthday: '1997-12-03', college: 'Michigan', height: 77, weight: 277, experience_years: 7, clutch_factor: 88, draftYear: 2019, draftTeam: 'GB', draftRound: 1, draftPick: 12, spd: 84, acc: 90, agi: 85, str: 89, awr: 88, sta: 90, inj: 87, playRecognition: 86, tak: 81, psr: 89, cov: 45, hitPower: 84, zoneCoverage: 40, manCoverage: 32, press: 15, powerMoves: 90, finesseMoves: 81, potential: 89, contract: { totalValue: 107.0, incentiveCap: 110.0, yearsRemaining: 3, expiryYear: 2029, noTradeClause: true, rollingGuarantee: 34.6, annualBreakdown: [ { year: 2026, cash: 19.5 }, { year: 2027, cash: 21.0 } ] }, awards: [ { icon: "🏆", label: "ALL-IRON SELECTION", desc: "Top Tier Pass Rusher", year: 2023 } ] },

// Real Player: James Houston IV (WLB2)
      { num: 59, name: 'Jared Houston', pos: 'LB', ovr: 77, arch: 'Pass-Rushing LB', role: 'Situational Edge Rusher', age: 27, birthday: '1998-11-16', college: 'Jackson State', height: 73, weight: 245, experience_years: 4, clutch_factor: 82, draftYear: 2022, draftTeam: 'DET', draftRound: 6, draftPick: 217, spd: 85, acc: 91, agi: 86, str: 76, awr: 76, sta: 84, inj: 80, playRecognition: 74, tak: 72, psr: 83, cov: 38, hitPower: 78, finesseMoves: 85, powerMoves: 70, potential: 79, contract: { totalValue: 3.4, incentiveCap: 3.8, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.2, annualBreakdown: [ { year: 2026, cash: 3.4 } ] }, awards: [] },
      // Real Player: LT Overton (WLB3)
{ num: 45, name: 'Logan Overton', pos: 'LB', ovr: 75, arch: 'Pass-Rushing LB', role: 'Elite Rookie Prospect', age: 22, birthday: '2004-03-10', college: 'Alabama', height: 77, weight: 265, experience_years: 0, clutch_factor: 80, draftYear: 2026, draftTeam: 'DAL', draftRound: 2, draftPick: 54, spd: 82, acc: 86, agi: 80, str: 84, awr: 70, sta: 88, inj: 93, playRecognition: 68, tak: 75, psr: 77, cov: 42, hitPower: 80, zoneCoverage: 45, manCoverage: 35,potential: 91,contract: {totalValue: 6.8, incentiveCap: 7.2, yearsRemaining: 4, expiryYear: 2030,noTradeClause: false, rollingGuarantee: 3.2,annualBreakdown: [ { year: 2026, cash: 1.4 }, { year: 2027, cash: 1.6 } ]},awards: []},
      // ── LEFT INSIDE LINEBACKER (LILB) ───────────────────────────────────────────. // Real Player: Marist Liufau (LILB1)
      {num: 57,name: 'Mason Liufau',pos: 'LB',ovr: 79,arch: 'Versatile Coverage LB',role: 'Starting Inside Linebacker',age: 25,birthday: '2001-02-09',college: 'Notre Dame',height: 74,weight: 234,experience_years: 3,clutch_factor: 78,draftYear: 2024,draftTeam: 'DAL',draftRound: 3,draftPick: 87,spd: 85, acc: 88, agi: 84, str: 76, awr: 79, sta: 89, inj: 88,playRecognition: 78, tak: 80, psr: 71, cov: 77, hitPower: 82, zoneCoverage: 79, manCoverage: 72, press: 45,potential: 85,contract: {totalValue: 5.6, incentiveCap: 6.0, yearsRemaining: 2, expiryYear: 2028,noTradeClause: false, rollingGuarantee: 1.4,annualBreakdown: [ { year: 2026, cash: 1.3 }, { year: 2027, cash: 1.5 } ]},awards: []},
      // Real Player: DeMarvion Overshown (LILB2)
      {num: 13,name: 'Devon Overshown',pos: 'LB',ovr: 81,arch: 'Run-Stuffing LB',role: 'Starting Linebacker Rotation',age: 25,birthday: '2000-08-13',college: 'Texas',height: 76,weight: 220,experience_years: 3,clutch_factor: 82,draftYear: 2023,draftTeam: 'DAL',draftRound: 3,draftPick: 90,spd: 86, acc: 88, agi: 85, str: 78, awr: 81, sta: 89, inj: 84,playRecognition: 81, tak: 82, psr: 72, cov: 74, hitPower: 83, zoneCoverage: 76, manCoverage: 68, press: 40,potential: 87,contract: {totalValue: 5.4, incentiveCap: 5.8, yearsRemaining: 1, expiryYear: 2027,noTradeClause: false, rollingGuarantee: 1.1,annualBreakdown: [ { year: 2026, cash: 1.4 } ]},awards: []},
      // Real Player: Jaishawn Barham (LILB3)
      {num: 40,name: 'Jalen Barham',pos: 'LB',ovr: 74,arch: 'Run-Stuffing LB',role: 'Rookie WR Prospect',age: 22,birthday: '2004-01-10',college: 'Michigan',height: 75,weight: 248,experience_years: 0,clutch_factor: 75,draftYear: 2026,draftTeam: 'DAL',draftRound: 3,draftPick: 88,spd: 84, acc: 87, agi: 81, str: 82, awr: 68, sta: 86, inj: 91,playRecognition: 70, tak: 78, psr: 68, cov: 65, hitPower: 84, zoneCoverage: 66, manCoverage: 58,potential: 88,contract: {totalValue: 5.2, incentiveCap: 5.5, yearsRemaining: 4, expiryYear: 2030,noTradeClause: false, rollingGuarantee: 1.2,annualBreakdown: [ { year: 2026, cash: 1.1 }, { year: 2027, cash: 1.3 } ]},awards: []},
      // ── RIGHT INSIDE LINEBACKER (RILB) ──────────────────────────────────────────// Real Player: Justin Barron (RILB1)
      {num: 41,name: 'Jordan Barron',pos: 'LB',ovr: 73,arch: 'Coverage LB',role: 'Interior Line Reserve',age: 24,birthday: '2002-04-12',college: 'Syracuse',height: 76,weight: 230,experience_years: 1,clutch_factor: 72,draftYear: 2025,draftTeam: 'DAL',draftRound: 6,draftPick: 200,spd: 85, acc: 86, agi: 83, str: 73, awr: 72, sta: 85, inj: 89,playRecognition: 70, tak: 74, psr: 62, cov: 75, hitPower: 76, zoneCoverage: 76, manCoverage: 70,potential: 82,contract: {totalValue: 2.4, incentiveCap: 2.6, yearsRemaining: 2, expiryYear: 2028,noTradeClause: false, rollingGuarantee: 0.15,annualBreakdown: [ { year: 2026, cash: 0.95 }, { year: 2027, cash: 1.0 } ]},awards: []},
      // Real Player: Dee Winters (RILB2)
      {num: 43,name: 'Dorian Winters',pos: 'LB',ovr: 72,arch: 'Run-Stuffing LB',role: 'Interior Line Reserve',age: 25,birthday: '2001-01-17',college: 'TCU',height: 73,weight: 230,experience_years: 3,clutch_factor: 74,draftYear: 2023,draftTeam: 'DAL',draftRound: 6,draftPick: 178,spd: 84, acc: 86, agi: 82, str: 75, awr: 74, sta: 85, inj: 84,playRecognition: 72, tak: 75, psr: 64, cov: 68, hitPower: 79, zoneCoverage: 69, manCoverage: 62,potential: 76,contract: {totalValue: 1.2, incentiveCap: 1.4, yearsRemaining: 1, expiryYear: 2027,noTradeClause: false, rollingGuarantee: 0.2,annualBreakdown: [ { year: 2026, cash: 1.2 } ]},awards: []},
      // Real Player: Shemar James (RILB3)
      {num: 46,name: 'Sterling James',pos: 'LB',ovr: 75,arch: 'Versatile Coverage LB',role: 'Rookie WR Prospect',age: 22,birthday: '2004-03-24',college: 'Florida',height: 73,weight: 230,experience_years: 0,clutch_factor: 78,draftYear: 2026,draftTeam: 'DAL',draftRound: 4,draftPick: 112,spd: 86, acc: 88, agi: 84, str: 76, awr: 71, sta: 87, inj: 90,playRecognition: 71, tak: 76, psr: 65, cov: 74, hitPower: 78, zoneCoverage: 76, manCoverage: 68,potential: 86,contract: {totalValue: 4.6, incentiveCap: 4.9, yearsRemaining: 4, expiryYear: 2030,noTradeClause: false, rollingGuarantee: 0.8,annualBreakdown: [ { year: 2026, cash: 1.0 }, { year: 2027, cash: 1.1 } ]},awards: []},
      // ── STRONGSIDE OUTSIDE LINEBACKER (SLB) ─────────────────────────────────────// Real Player: Curtis Robinson (SLB1)
      {num: 48,name: 'Carter Robinson',pos: 'LB',ovr: 71,arch: 'Run-Stuffing LB',role: 'Line Backer Reserve',age: 28,birthday: '1998-02-12',college: 'Stanford',height: 75,weight: 236,experience_years: 5,clutch_factor: 72,draftYear: 2021,draftTeam: 'SF',draftRound: 7,draftPick: 258,spd: 81, acc: 83, agi: 80, str: 78, awr: 75, sta: 84, inj: 81,playRecognition: 74, tak: 75, psr: 66, cov: 65, hitPower: 76, zoneCoverage: 65, manCoverage: 58,potential: 71,contract: {totalValue: 1.1, incentiveCap: 1.3, yearsRemaining: 1, expiryYear: 2027,noTradeClause: false, rollingGuarantee: 0.1,annualBreakdown: [ { year: 2026, cash: 1.1 } ]},awards: []},
      // Real Player: Langston Patterson (SLB2)
      {num: 49,name: 'Logan Patterson',pos: 'LB',ovr: 69,arch: 'Run-Stuffing LB',role: 'Offensive Line Prospect',age: 22,birthday: '2004-05-18',college: 'Vanderbilt',height: 73,weight: 230,experience_years: 0,clutch_factor: 71,draftYear: 2026,draftTeam: 'DAL',draftRound: 6,draftPick: 195,spd: 80, acc: 84, agi: 80, str: 79, awr: 66, sta: 85, inj: 88,playRecognition: 65, tak: 72, psr: 62, cov: 62, hitPower: 76,potential: 81,contract: {totalValue: 4.1, incentiveCap: 4.3, yearsRemaining: 4, expiryYear: 2030,noTradeClause: false, rollingGuarantee: 0.15,annualBreakdown: [ { year: 2026, cash: 0.90 }, { year: 2027, cash: 0.98 } ]},awards: []},
      // ── CORNERBACKS: LCB / RCB / NB ──────────────────────────────────────────────
// 🌟 position: 'LCB' | Starter (Real Player: Cobie Durant)
{
  num: 14,
  name: 'Caleb Durant',
  pos: 'CB',
  ovr: 81,
  arch: 'Zone Coverer',
  role: 'Starting Cornerback',
  age: 28,
  birthday: '1998-02-09',
  college: 'South Carolina State',
  height: 70,
  weight: 180,
  experience_years: 4,
  clutch_factor: 78,
  draftYear: 2022,
  draftTeam: 'LAR',
  draftRound: 4,
  draftPick: 142,
  spd: 92, acc: 93, agi: 91, str: 60, awr: 83, sta: 90, inj: 85,
  cat: 74, rte: 35, spectacularCatch: 70, jump: 86, changeOfDirection: 92, playRecognition: 82, bsv: 70,
  tak: 64, psr: 10, cov: 82, hitPower: 55, zoneCoverage: 84, manCoverage: 76, press: 72,
  potential: 83,
  contract: {
    totalValue: 4.1, incentiveCap: 4.5, yearsRemaining: 1, expiryYear: 2027,
    noTradeClause: false, rollingGuarantee: 0.8,
    annualBreakdown: [ { year: 2026, cash: 4.1 } ]
  },
  awards: []
},

// 🌟 position: 'LCB' | 2nd String (Real Player: Shavon Revel Jr.)
{
  num: 21,
  name: 'Sterling Revel',
  pos: 'CB',
  ovr: 78,
  arch: 'Physical Boundary Back',
  role: 'Sub-Package Corner',
  age: 22,
  birthday: '2003-10-15',
  college: 'East Carolina',
  height: 74,
  weight: 193,
  experience_years: 1,
  clutch_factor: 80,
  draftYear: 2025,
  draftTeam: 'DAL',
  draftRound: 1,
  draftPick: 24,
  spd: 93, acc: 92, agi: 89, str: 68, awr: 75, sta: 89, inj: 91,
  cat: 72, rte: 30, spectacularCatch: 76, jump: 91, changeOfDirection: 88, playRecognition: 74, bsv: 68,
  tak: 68, psr: 10, cov: 77, hitPower: 64, zoneCoverage: 75, manCoverage: 79, press: 81,
  potential: 91,
  contract: {
    totalValue: 14.5, incentiveCap: 15.2, yearsRemaining: 3, expiryYear: 2029,
    noTradeClause: false, rollingGuarantee: 14.5,
    annualBreakdown: [ { year: 2026, cash: 3.2 }, { year: 2027, cash: 3.8 }, { year: 2028, cash: 4.4 } ]
  },
  awards: []
},

// 🌟 position: 'LCB' | 3rd String (Real Player: Caelen Carson)
{
  num: 41,
  name: 'Carter Carson',
  pos: 'CB',
  ovr: 74,
  arch: 'Man Specialist',
  role: 'Cornerback Depth',
  age: 24,
  birthday: '2002-03-03',
  college: 'Wake Forest',
  height: 72,
  weight: 195,
  experience_years: 2,
  clutch_factor: 72,
  draftYear: 2024,
  draftTeam: 'DAL',
  draftRound: 5,
  draftPick: 174,
  spd: 90, acc: 91, agi: 88, str: 64, awr: 72, sta: 86, inj: 84,
  cat: 68, rte: 25, spectacularCatch: 65, jump: 84, changeOfDirection: 87, playRecognition: 70, bsv: 65,
  tak: 65, psr: 10, cov: 74, hitPower: 58, zoneCoverage: 71, manCoverage: 76, press: 74,
  potential: 82,
  contract: {
    totalValue: 4.2, incentiveCap: 4.6, yearsRemaining: 2, expiryYear: 2028,
    noTradeClause: false, rollingGuarantee: 0.4,
    annualBreakdown: [ { year: 2026, cash: 1.0 }, { year: 2027, cash: 1.1 } ]
  },
  awards: []
},

// 🌟 position: 'LCB' | 4th String (Real Player: Derion Kendrick)
{
  num: 11,
  name: 'Drake Kendrick',
  pos: 'CB',
  ovr: 78,
  arch: 'Zone Specialist',
  role: 'Cornerback Rotation',
  age: 25,
  birthday: '2000-08-24',
  college: 'Georgia',
  height: 72,
  weight: 190,
  experience_years: 4,
  clutch_factor: 76,
  draftYear: 2022,
  draftTeam: 'LAR',
  draftRound: 6,
  draftPick: 212,
  spd: 89, acc: 90, agi: 88, str: 63, awr: 79, sta: 88, inj: 82,
  cat: 72, rte: 32, changeOfDirection: 89, playRecognition: 78, bsv: 68,
  tak: 66, psr: 10, cov: 77, hitPower: 58, zoneCoverage: 79, manCoverage: 74, press: 71,
  potential: 82,
  contract: {
    totalValue: 3.6, incentiveCap: 4.0, yearsRemaining: 1, expiryYear: 2027,
    noTradeClause: false, rollingGuarantee: 0.4,
    annualBreakdown: [ { year: 2026, cash: 3.6 } ]
  },
  awards: []
},

// 🌟 position: 'RCB' | Starter (Real Player: DaRon Bland)
{ num: 26, name: 'Dorian Bland',
  pos: 'CB',
  ovr: 87,
  arch: 'Zone Coverer',
  role: 'Starting Boundary CB',
  age: 27,
  birthday: '1999-07-12',
  college: 'Fresno State',
  height: 72,
  weight: 197,
  experience_years: 4,
  clutch_factor: 94,
  draftYear: 2022,
  draftTeam: 'DAL',
  draftRound: 5,
  draftPick: 167,
  spd: 91, acc: 93, agi: 90, str: 68, awr: 87, sta: 93, inj: 90,
  cat: 84, rte: 30, catchingTraffic: 68, spectacularCatch: 82, jump: 88,
  juke: 60, changeOfDirection: 90, playRecognition: 91, bsv: 72,
  tak: 72, psr: 12, cov: 88, hitPower: 65, zoneCoverage: 92, manCoverage: 82, press: 80,
  potential: 89,
  contract: {
    totalValue: 4.3, incentiveCap: 4.6, yearsRemaining: 1, expiryYear: 2027,
    noTradeClause: false, rollingGuarantee: 0.8,
    annualBreakdown: [ { year: 2026, cash: 1.2 } ]
  },
  awards: [ { icon: "🏆", label: "ALL-IRON SELECTION", desc: "Historic Defensive Touchdown Record", year: 2023 } ]
},

// 🌟 position: 'RCB' | 2nd String (Real Player: Devin Moore)
{ num: 23, name: 'Darian Moore', pos: 'CB', ovr: 75, arch: 'Man Specialist', role: 'Backup Cornerback', age: 23, birthday: '2003-05-24', college: 'Florida', height: 75, weight: 200, experience_years: 1, clutch_factor: 74, draftYear: 2025, draftTeam: 'DAL', draftRound: 4, draftPick: 121, spd: 91, acc: 91, agi: 88, str: 65, awr: 70, sta: 85, inj: 88, cat: 70, rte: 28, spectacularCatch: 68, jump: 85, changeOfDirection: 87, playRecognition: 72, bsv: 66, tak: 62, psr: 10, cov: 75, hitPower: 60, zoneCoverage: 72, manCoverage: 77, press: 78, potential: 84, contract: { totalValue: 4.8, incentiveCap: 5.1, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 0.5, annualBreakdown: [ { year: 2026, cash: 1.1 }, { year: 2027, cash: 1.2 }, { year: 2028, cash: 1.3 } ] }, awards: []
},

// 🌟 position: 'RCB' | 3rd String (Real Player: Josh Butler)
{ num: 33, name: 'Justin Butler', pos: 'CB', ovr: 71, arch: 'Zone Coverer', role: 'Cornerback Depth', age: 29, birthday: '1996-11-20',
  college: 'Michigan State',
  height: 72,
  weight: 182,
  experience_years: 2,
  clutch_factor: 70,
  draftYear: 2020,
  draftTeam: 'DAL',
  draftRound: 7,
  draftPick: 255,
  spd: 89, acc: 89, agi: 87, str: 62, awr: 73, sta: 84, inj: 86, cat: 65, rte: 24, changeOfDirection: 86, playRecognition: 73, bsv: 64, tak: 60, psr: 10, cov: 71, hitPower: 52, zoneCoverage: 74, manCoverage: 68, press: 66, potential: 73,
  contract: {
    totalValue: 1.1, incentiveCap: 1.2, yearsRemaining: 1, expiryYear: 2027,
    noTradeClause: false, rollingGuarantee: 0.1,
    annualBreakdown: [ { year: 2026, cash: 1.1 } ]
  }, awards: []
},

// 🌟 position: 'RCB' | 4th String (Real Player: Ameer Speed)
{ num: 38, name: 'Aaron Speed', pos: 'CB', ovr: 69, arch: 'Physical Boundary Back', role: 'Special Teams Gunner', age: 26, birthday: '1999-10-11', college: 'Michigan State', height: 75, weight: 210, experience_years: 3, clutch_factor: 68, draftYear: 2023, draftTeam: 'NE', draftRound: 6, draftPick: 214, spd: 92, acc: 90, agi: 86, str: 70, awr: 66, sta: 85, inj: 89, playRecognition: 65, tak: 72, psr: 10, cov: 68, hitPower: 74, zoneCoverage: 66, manCoverage: 70, press: 75, potential: 74, contract: { totalValue: 1.0, incentiveCap: 1.1, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.0, annualBreakdown: [ { year: 2026, cash: 1.0 } ] }, awards: []
},

// 🌟 position: 'NB' | Starter (Real Player: Jalen Thompson)
{ num: 34, name: 'Jason Thompson', pos: 'CB', ovr: 85, arch: 'Hybrid', role: 'Starting Slot Nickel', age: 27, birthday: '1998-07-18', college: 'Washington State', height: 71, weight: 190, experience_years: 7, clutch_factor: 85, draftYear: 2019, draftTeam: 'ARI', draftRound: 5, draftPick: 160, spd: 89, acc: 91, agi: 89, str: 70, awr: 87, sta: 92, inj: 90, cat: 75, rte: 30, spectacularCatch: 68, jump: 85, playRecognition: 86, tak: 80, psr: 15, cov: 83, hitPower: 75, zoneCoverage: 84, manCoverage: 78, press: 68, potential: 86, contract: { totalValue: 24.0, incentiveCap: 26.5, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 13.0, annualBreakdown: [ { year: 2026, cash: 11.5 }, { year: 2027, cash: 12.5 } ] }, awards: []
},

// 🌟 position: 'NB' | 2nd String (Real Player: Markquese Bell)
      { num: 15, name: 'Marcus Bell', pos: 'CB', ovr: 79, arch: 'Hybrid', role: 'Nickel Alignment Reserve', age: 27, birthday: '1999-01-07', college: 'Florida A&M', height: 75, weight: 205, experience_years: 4, clutch_factor: 78, draftYear: 2022, draftTeam: 'DAL', draftRound: 7, draftPick: 256, spd: 88, acc: 89, agi: 86, str: 73, awr: 80, sta: 88, inj: 90, cat: 70, spectacularCatch: 65, jump: 84, playRecognition: 80, tak: 78, psr: 18, cov: 77, hitPower: 76, zoneCoverage: 78, manCoverage: 71, press: 60, potential: 82, contract: { totalValue: 3.4, incentiveCap: 3.8, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.0, annualBreakdown: [ { year: 2026, cash: 3.4 } ] }, awards: []
},
      // 🌟 position: 'NB' | 3rd String (Real Player: Julius Wood)
      { num: 36, name: 'Julian Wood', pos: 'CB', ovr: 70, arch: 'Hybrid', role: 'Nickel Defensive Depth', age: 25, birthday: '2001-03-10', college: 'East Carolina', height: 74, weight: 193, experience_years: 2, clutch_factor: 71, draftYear: 2024, draftTeam: 'DAL', draftRound: 7, draftPick: 248, spd: 86, acc: 88, agi: 83, str: 75, awr: 68, sta: 85, inj: 89, cat: 62, playRecognition: 71, tak: 76, psr: 12, cov: 68, hitPower: 80, zoneCoverage: 70, manCoverage: 60, press: 40, potential: 77,
  contract: {
    totalValue: 1.8, incentiveCap: 2.1, yearsRemaining: 2, expiryYear: 2028,
    noTradeClause: false, rollingGuarantee: 0.1, annualBreakdown: [ { year: 2026, cash: 0.85 }, { year: 2027, cash: 0.95 } ]},awards: []},
      // ── SAFETIES: SS / FS ────// 🌟 position: 'SS' | Starter (Real Player: Malik Hooker)
      {num: 28,name: 'Malcom Hooker',pos: 'SS', ovr: 82, arch: 'Coverage Safety',role: 'Starting Strong Safety',age: 30,birthday: '1996-04-02',college: 'Ohio State',height: 74,weight: 214,experience_years: 9,clutch_factor: 83,draftYear: 2017,draftTeam: 'IND',draftRound: 1,draftPick: 15,spd: 88, acc: 89, agi: 86, str: 66, awr: 86, sta: 88, inj: 80,cat: 78, spectacularCatch: 74, jump: 86,playRecognition: 85, tak: 74, psr: 10, cov: 82, hitPower: 68, zoneCoverage: 84, manCoverage: 72, press: 50,potential: 82,contract: {totalValue: 21.0, incentiveCap: 23.0, yearsRemaining: 1, expiryYear: 2027,noTradeClause: false, rollingGuarantee: 11.5,annualBreakdown: [ { year: 2026, cash: 7.0 } ]},awards: []},
      // 🌟 position: 'SS' | 2nd String (Real Player: P.J. Locke)
      {num: 18,name: 'Preston Locke',pos: 'SS',ovr: 77,arch: 'Hybrid Safety',role: 'Backup Strong Safety',age: 29,birthday: '1997-02-12',college: 'Texas',height: 70,weight: 202,experience_years: 7,clutch_factor: 76,draftYear: 2019,draftTeam: 'PIT',draftRound: 7,draftPick: 250,spd: 87, acc: 88, agi: 85, str: 68, awr: 79, sta: 87, inj: 84,cat: 72, playRecognition: 78,tak: 73, psr: 14, cov: 76, hitPower: 72, zoneCoverage: 78, manCoverage: 70, press: 55,potential: 77,contract: {totalValue: 7.0, incentiveCap: 8.2, yearsRemaining: 1, expiryYear: 2027,noTradeClause: false, rollingGuarantee: 3.5,annualBreakdown: [ { year: 2026, cash: 7.0 } ]},awards: []},
      // 🌟 position: 'SS' | 3rd String (Real Player: Alijah Clark)
      {num: 39,name: 'Austin Clark',pos: 'SS',ovr: 71,arch: 'Coverage Safety',role: 'Strong Safety Depth',age: 23,birthday: '2003-04-09',college: 'Syracuse',height: 73,weight: 185,experience_years: 0,clutch_factor: 70,draftYear: 2026,draftTeam: 'DAL',draftRound: 6,draftPick: 196,spd: 88, acc: 89, agi: 85, str: 63, awr: 67, sta: 86, inj: 91,cat: 73, playRecognition: 68,tak: 68, psr: 10, cov: 72, hitPower: 64, zoneCoverage: 74, manCoverage: 66, press: 52,potential: 84,contract: {totalValue: 4.1, incentiveCap: 4.3, yearsRemaining: 4, expiryYear: 2030,noTradeClause: false, rollingGuarantee: 0.15,annualBreakdown: [{ year: 2026, cash: 0.90 }, { year: 2027, cash: 0.98 }, { year: 2028, cash: 1.04 }, { year: 2029, cash: 1.12 }]},awards: []},
      // 🌟 position: 'FS' | Starter (Real Player: Caleb Downs)
      {num: 2,name: 'Collin Downs',pos: 'FS',ovr: 83,arch: 'Deep Centerfielder',role: 'Franchise Future DB',age: 21,birthday: '2004-12-30',college: 'Ohio State',height: 72,weight: 205,experience_years: 0,clutch_factor: 88,draftYear: 2026, draftTeam: 'DAL',draftRound: 1,draftPick: 15,spd: 90, acc: 92, agi: 91, str: 72, awr: 80, sta: 94, inj: 96,cat: 82, rte: 40, spectacularCatch: 78, jump: 88, changeOfDirection: 91, playRecognition: 82, bsv: 70,tak: 79, psr: 20, cov: 85, hitPower: 76, zoneCoverage: 87, manCoverage: 80, press: 72,potential: 96,contract: {totalValue: 16.4, incentiveCap: 17.5, yearsRemaining: 4, expiryYear: 2030,noTradeClause: false, rollingGuarantee: 16.4,annualBreakdown: [{ year: 2026, cash: 3.6 }, { year: 2027, cash: 4.0 }, { year: 2028, cash: 4.2 }, { year: 2029, cash: 4.6 }]},awards: []},
      // 🌟 position: 'FS' | 2nd String (Real Player: Reddy Steward)
      {num: 30,name: 'Ray Steward',pos: 'FS',ovr: 73,arch: 'Hybrid Safety',role: 'Backup Free Safety',age: 25,birthday: '2001-05-04',college: 'Troy',height: 71,weight: 180,experience_years: 2,clutch_factor: 73,draftYear: 2024,draftTeam: 'BUF',draftRound: 7,draftPick: 244,spd: 90, acc: 89, agi: 88, str: 60, awr: 71, sta: 85, inj: 88,cat: 64, rte: 26, changeOfDirection: 88, playRecognition: 71, bsv: 65,tak: 61, psr: 10, cov: 73, hitPower: 50, zoneCoverage: 70, manCoverage: 74, press: 72,potential: 79,contract: {totalValue: 2.1, incentiveCap: 2.4, yearsRemaining: 2, expiryYear: 2028,noTradeClause: false, rollingGuarantee: 0.2,annualBreakdown: [ { year: 2026, cash: 1.0 }, { year: 2027, cash: 1.1 } ]},awards: []},
      // 🌟 position: 'FS' | 3rd String (Real Player: Zion Childress)
      {num: 31,name: 'Zachary Childress',pos: 'FS',ovr: 72,arch: 'Hybrid Safety',role: 'Safety Roster Depth',age: 24,birthday: '2001-09-18',college: 'Kentucky',height: 72,weight: 195,experience_years: 0,clutch_factor: 72,draftYear: 2026,draftTeam: 'DAL',draftRound: 7,draftPick: 244,spd: 87, acc: 88, agi: 85, str: 68, awr: 68, sta: 85, inj: 90,cat: 68, playRecognition: 70,tak: 72, psr: 12, cov: 71, hitPower: 70, zoneCoverage: 72, manCoverage: 64, press: 50,potential: 81,contract: {totalValue: 2.8, incentiveCap: 3.1, yearsRemaining: 4, expiryYear: 2030,noTradeClause: false, rollingGuarantee: 0.08,annualBreakdown: [ { year: 2026, cash: 0.65 }, { year: 2027, cash: 0.70 }, { year: 2028, cash: 0.72 } ]},awards: [] }
    ],
  },

  NYE: {
    abbr: 'NYE', team: 'New York Empire',
    coaching: { hc: 'John Harbaugh', off: 'Vertical Attack', def: 'Hybrid', fourthDownAggression: 90, tempo: 'Fast', notes: 'Dart-led RPO + Skattebo power; Harbaugh aggressive on 4th down' },
    players: [
      // Real Player: Jaxson Dart (Giants 1st Round Franchise QB Selection)
      { num: 6, name: 'Jason Dart', pos: 'QB', ovr: 81, arch: 'Dual Threat', role: 'Franchise Future QB', age: 23, birthday: '2003-05-13', college: 'Ole Miss', height: 74, weight: 225, experience_years: 1, clutch_factor: 88, draftYear: 2025, draftTeam: 'NYE', draftRound: 1, draftPick: 25, spd: 86, acc: 88, agi: 85, str: 72, awr: 82, sta: 93, inj:86, thp: 90, tha: 84, throwOnRun: 86, throwUnderPressure: 80, breakSack: 82, playAction: 85, juke: 74, breakTackle: 65, stiffArm: 55, elusiveness: 76, changeOfDirection: 84, ballCarrying: 78, playRecognition: 20, bsv: 75, skinTone: 2, faceIdx: 1, hairIdx: 4, hairColor: 'brown', tend: [ 'scramble_often', 'rpo_run', 'aggressive_deep', 'escape_pressure', 'quick_release', 'off_platform' ], potential: 93, contract: { totalValue: 15.6, incentiveCap: 16.5, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 15.6, annualBreakdown: [ { year: 2026, cash: 3.4 }, { year: 2027, cash: 3.9 }, { year: 2028, cash: 4.5 } ] }, awards: [ ] 
      },

      // Real Player: Jameis Winston (Giants Veteran Backup QB Acquisition)
      { num: 19, name: 'Jordan West', pos: 'QB', ovr: 75, arch: 'Gunslinger', role: 'Primary Backup QB', age: 32, birthday: '1994-01-06', college: 'Florida State', height: 76, weight: 231, experience_years: 11, clutch_factor: 82, draftYear: 2015, draftTeam: 'TB', draftRound: 1, draftPick: 1, spd: 73, acc: 75, agi: 71, str: 74, awr: 76, sta: 88, inj: 86, thp: 92, tha: 78, throwOnRun: 75, throwUnderPressure: 72, breakSack: 76, playAction: 82, juke: 50, breakTackle: 58, stiffArm: 60, elusiveness: 55, changeOfDirection: 70, ballCarrying: 68, playRecognition: 15, bsv: 66, skinTone: 6, faceIdx: 8, hairIdx: 4, hairColor: 'black', tend: [ 'aggressive_deep', 'high_variance', 'loves_deep_shots', 'aggressive' ], potential: 76, contract: { totalValue: 4.0, incentiveCap: 5.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 2.5, annualBreakdown: [ { year: 2026, cash: 4.0 } ] }, awards: [ { icon: "🏆", label: "HEISMAN TROPHY", desc: "College Football MVP", year: 2013 } ]
      },
      // Real Player: Brandon Allen (Giants Third-String Veteran Depth)
      { num: 12, name: 'Blake Adams', pos: 'QB', ovr: 67, arch: 'Game_Manager', role: 'Reserve QB', age: 33, birthday: '1992-09-05', college: 'Arkansas', height: 74, weight: 209, experience_years: 10, clutch_factor: 73, draftYear: 2016, draftTeam: 'JAX', draftRound: 6, draftPick: 201, spd: 68, acc: 70, agi: 68, str: 62, awr: 73, sta: 82, inj: 85, thp: 83, tha: 76, throwOnRun: 72, throwUnderPressure: 74, breakSack: 65, playAction: 78, juke: 45, breakTackle: 40, stiffArm: 35, elusiveness: 48, changeOfDirection: 65, ballCarrying: 72, playRecognition: 18, bsv: 72, skinTone: 0, faceIdx: 3, hairIdx: 1, hairColor: 'brown', tend: [ 'check_down', 'safe_decisions', 'pocket_passer' ], potential: 67, contract: { totalValue: 1.2, incentiveCap: 1.4, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.3, annualBreakdown: [ { year: 2026, cash: 1.2 } ] }, awards: []
      },
      // Real Player: Cam Skattebo (Giants high-impact physical running back)
      { num: 44, name: 'Gage Henderson', pos: 'RB', ovr: 85, arch: 'Power', role: 'Primary Power Back', age: 24, birthday: '2002-02-05', college: 'Arizona State', height: 69, weight: 220, experience_years: 1, clutch_factor: 86, draftYear: 2025, draftTeam: 'NYE', draftRound: 4, draftPick: 105, spd: 84, acc: 89, agi: 85, str: 90, awr: 80, sta: 92, inj: 94, juke: 78, breakTackle: 93, stiffArm: 88, elusiveness: 70, changeOfDirection: 82, ballCarrying: 85, bsv: 84, cat: 78, rte: 64, catchingTraffic: 75, blk: 70, leadBlocking: 65, impactBlocking: 78, skinTone: 4, faceIdx: 2, hairIdx: 0, hairColor: 'black', tend: ['break_tackles', 'patient_runner', 'heavy_hit'], contract: { totalValue: 4.8, incentiveCap: 5.2, yearsRemaining: 2, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 1.1, annualBreakdown: [ { year: 2026, cash: 1.1 }, { year: 2027, cash: 1.3 } ] }, awards: []
      },

      // Real Player: Patrick Ricard (Giants powerhouse veteran lead blocker addition)
      { num: 42, name: 'Preston Rickert', pos: 'FB', ovr: 83, arch: 'Blocking', role: 'Starting Lead Blocker', age: 32, birthday: '1994-05-27', college: 'Maine', height: 75, weight: 305, experience_years: 9, clutch_factor: 80, draftYear: 2017, draftTeam: 'BAL', draftRound: 7, draftPick: 257, spd: 70, acc: 75, agi: 68, str: 94, awr: 89, sta: 88, inj: 95, juke: 30, breakTackle: 78, stiffArm: 80, ballCarrying: 82, bsv: 85, cat: 65, rte: 40, catchingTraffic: 72, blk: 89, leadBlocking: 94, impactBlocking: 92, rbp: 90, rbf: 82, skinTone: 0, faceIdx: 5, hairIdx: 1, hairColor: 'brown', tend: ['block_tight', 'block_inside', 'break_tackles'], contract: { totalValue: 4.0, incentiveCap: 4.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 2.0, annualBreakdown: [ { year: 2026, cash: 4.0 } ] }, awards: [ { icon: "🏆", label: "ALL-CONFERENCE FB", desc: "Elite Pro Bowl Blocker", year: 2023 } ]
      },

      // ==========================================
      // 🏈 WIDE RECEIVERS (WR)
      // ==========================================

      // Real Player: Malik Nabers (Elite Franchise Playmaker)
      { num: 1, name: 'Marcus Chase', pos: 'WR', ovr: 90, arch: 'Deep Threat', role: 'Franchise Primary Weapon', age: 23, birthday: '2003-07-28', college: 'LSU', height: 72, weight: 200, experience_years: 2, clutch_factor: 94, draftYear: 2024, draftTeam: 'NYG', draftRound: 1, draftPick: 6, spd: 94, acc: 95, agi: 93, str: 68, awr: 88, sta: 94, inj: 92, cat: 91, rte: 88, catchingTraffic: 86, spectacularCatch: 93, release: 88, jump: 92, juke: 91, elusiveness: 92, changeOfDirection: 94, ballCarrying: 88, bsv: 84, skinTone: 2, faceIdx: 2, hairIdx: 3, hairColor: 'black', tend: ['yac_threat', 'deep_threat', 'loves_deep_shots'], potential: 96, contract: { totalValue: 29.2, incentiveCap: 29.2, yearsRemaining: 2, expiryYear: 2028, noTradeClause: true, rollingGuarantee: 29.2, annualBreakdown: [ { year: 2026, cash: 5.1 }, { year: 2027, cash: 6.8 } ] }, awards: [ { icon: "🏆", label: "ALL-ROOKIE SELECTION", desc: "Phenomenal Debut Campaign breakout", year: 2024 } ] },

      // Real Player: Darnell Mooney (Dynamic Speed Burst & Route Technician)
      { num: 11, name: 'Darian Drake', pos: 'WR', ovr: 81, arch: 'Slot Specialist', role: 'Starting Inside Target', age: 28, birthday: '1997-10-29', college: 'Tulane', height: 71, weight: 173, experience_years: 6, clutch_factor: 82, draftYear: 2020, draftTeam: 'CHI', draftRound: 5, draftPick: 173, spd: 91, acc: 92, agi: 90, str: 54, awr: 83, sta: 89, inj: 86, cat: 82, rte: 84, catchingTraffic: 75, spectacularCatch: 81, release: 78, jump: 84, juke: 86, elusiveness: 88, changeOfDirection: 91, ballCarrying: 76, bsv: 74, skinTone: 2, faceIdx: 5, hairIdx: 2, hairColor: 'black', tend: ['loves_short_shots', 'yac_threat', 'crisp_routes'], potential: 81, contract: { totalValue: 39.0, incentiveCap: 41.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 26.0, annualBreakdown: [ { year: 2026, cash: 13.0 } ] }, awards: [] },

      // Real Player: Odell Beckham Jr. (Veteran Master Route Technician)
      { num: 13, name: 'Dorian Moon', pos: 'WR', ovr: 82, arch: 'Route Technician', role: 'Starting Boundary Target', age: 33, birthday: '1992-11-05', college: 'LSU', height: 71, weight: 200, experience_years: 12, clutch_factor: 91, draftYear: 2014, draftTeam: 'NYG', draftRound: 1, draftPick: 12, spd: 87, acc: 89, agi: 90, str: 62, awr: 88, sta: 84, inj: 78, cat: 88, rte: 86, catchingTraffic: 84, spectacularCatch: 94, release: 84, jump: 89, juke: 82, elusiveness: 80, changeOfDirection: 88, ballCarrying: 80, bsv: 78, skinTone: 2, faceIdx: 1, hairIdx: 5, hairColor: 'black', tend: ['crisp_routes', 'loves_medium_shots', 'spectacular_catch_magnet'], potential: 82, contract: { totalValue: 6.5, incentiveCap: 7.2, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 3.0, annualBreakdown: [ { year: 2026, cash: 6.5 } ] }, awards: [ { icon: "🏟️", label: "GIANTS LEGACY ICON", desc: "Multi-Year Pro Bowl Honors", year: 2016 } ] },

      // Real Player: Gunner Olszewski (Slot Operator & Returning Specialist)
      { num: 3, name: 'Oliver Beckett', pos: 'WR', ovr: 79, arch: 'Slot Specialist', role: 'Starting Inside Target', age: 29, birthday: '1996-11-26', college: 'Bemidji State', height: 70, weight: 190, experience_years: 7, clutch_factor: 83, draftYear: 2019, draftTeam: 'NE', draftRound: 7, draftPick: 257, spd: 89, acc: 91, agi: 91, str: 58, awr: 82, sta: 88, inj: 86, cat: 80, rte: 82, catchingTraffic: 76, release: 72, jump: 80, juke: 86, elusiveness: 88, changeOfDirection: 91, ballCarrying: 82, bsv: 84, skinTone: 0, faceIdx: 4, hairIdx: 1, hairColor: 'brown', tend: ['loves_short_shots', 'yac_threat', 'return_specialist'], potential: 79, contract: { totalValue: 2.2, incentiveCap: 2.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.8, annualBreakdown: [ { year: 2026, cash: 2.2 } ] }, awards: [ { icon: "🏆", label: "ALL-PRO RETURNER", desc: "League Leading Return Phenom", year: 2020 } ] },

      // Real Player: Calvin Austin III (Dynamic Speed Scatter Element)
      { num: 15, name: 'Carter Austin', pos: 'WR', ovr: 76, arch: 'Deep Threat', role: 'Speed Utility Depth', age: 27, birthday: '1999-03-24', college: 'Memphis', height: 69, weight: 162, experience_years: 4, clutch_factor: 74, draftYear: 2022, draftTeam: 'PIT', draftRound: 4, draftPick: 138, spd: 95, acc: 94, agi: 92, str: 48, awr: 76, sta: 86, inj: 84, cat: 76, rte: 74, catchingTraffic: 68, spectacularCatch: 78, release: 70, jump: 84, juke: 88, elusiveness: 91, changeOfDirection: 93, ballCarrying: 72, bsv: 70, skinTone: 2, faceIdx: 12, hairIdx: 4, hairColor: 'black', tend: ['deep_threat', 'yac_threat', 'loves_deep_shots'], potential: 77, contract: { totalValue: 1.4, incentiveCap: 1.6, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.1, annualBreakdown: [ { year: 2026, cash: 1.4 } ] }, awards: [] },

      // Real Player: Malachi Fields (Physical Red-Zone Target Asset)
      { num: 74, name: 'Mason Fields', pos: 'WR', ovr: 75, arch: 'Possession', role: 'Rookie Receiver Prospect', age: 22, birthday: '2004-02-10', college: 'Virginia', height: 76, weight: 220, experience_years: 0, clutch_factor: 78, draftYear: 2026, draftTeam: 'NYG', draftRound: 3, draftPick: 70, spd: 86, acc: 88, agi: 83, str: 78, awr: 72, sta: 86, inj: 91, cat: 79, rte: 73, catchingTraffic: 83, spectacularCatch: 81, release: 75, jump: 88, skinTone: 2, faceIdx: 6, hairIdx: 1, hairColor: 'black', tend: ['contested_catch', 'red_zone_target', 'loves_medium_shots'], potential: 86, contract: { totalValue: 5.4, incentiveCap: 5.7, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 1.35, annualBreakdown: [ { year: 2026, cash: 1.15 }, { year: 2027, cash: 1.25 } ] }, awards: [] },

      // Real Player: Isaiah Likely (Giants major elite tight end signing marquee)
      { num: 18, name: 'Isaac Lane', pos: 'TE', ovr: 86, arch: 'Receiving', role: 'Elite Tight End', age: 26, birthday: '2000-04-18', college: 'Coastal Carolina', height: 76, weight: 247, experience_years: 4, clutch_factor: 89, draftYear: 2022, draftTeam: 'BAL', draftRound: 4, draftPick: 139, spd: 85, acc: 88, agi: 86, str: 78, awr: 87, sta: 92, inj: 90, cat: 86, rte: 84, catchingTraffic: 85, spectacularCatch: 82, release: 76, jump: 88,juke: 74, breakTackle: 70, elusiveness: 72, changeOfDirection: 85, ballCarrying: 78, bsv: 80,blk: 72, leadBlocking: 68, impactBlocking: 74, pbp: 66, rbp: 71,skinTone: 2, faceIdx: 6, hairIdx: 3, hairColor: 'black',tend: ['Vertical_Threat', 'yac_threat', 'loves_medium_shots'],contract: {totalValue: 48.0, incentiveCap: 52.0, yearsRemaining: 3, expiryYear: 2029,noTradeClause: true, rollingGuarantee: 28.5,annualBreakdown: [ { year: 2026, cash: 15.5 }, { year: 2027, cash: 16.0 }, { year: 2028, cash: 16.5 } ] },awards: [] },
      // Real Player: Theo Johnson (Giants elite high-athleticism secondary tight end)
      {num: 84,name: 'Thomas Jennings',pos: 'TE',ovr: 78,arch: 'Vertical',role: 'Starting Tight End Depth',age: 25,birthday: '2001-02-26',college: 'Penn State',height: 78, weight: 264,experience_years: 2,clutch_factor: 78,draftYear: 2024,draftTeam: 'NYE',draftRound: 4,draftPick: 107,spd: 87, acc: 89, agi: 82, str: 82, awr: 78, sta: 90, inj: 91, cat: 78, rte: 74, catchingTraffic: 76, spectacularCatch: 75, release: 68, jump: 90,juke: 60, breakTackle: 68, elusiveness: 62, changeOfDirection: 78, ballCarrying: 74, bsv: 73,blk: 76, leadBlocking: 74, impactBlocking: 79, pbp: 70, rbp: 75,skinTone: 0, faceIdx: 2, hairIdx: 1, hairColor: 'brown',tend: ['Vertical_Threat', 'Blocking', 'loves_medium_shots'],contract: {totalValue: 5.2, incentiveCap: 5.6, yearsRemaining: 2, expiryYear: 2028,noTradeClause: false, rollingGuarantee: 1.8,annualBreakdown: [ { year: 2026, cash: 1.2 }, { year: 2027, cash: 1.4 } ] },awards: [] },
      // Real Player: Andrew Thomas (Elite Franchise Left Tackle)
      { num: 78, name: 'Adrian Thomas', pos: 'LT', ovr: 92, arch: 'Pass Protector', role: 'Franchise Left Tackle', age: 27, birthday: '1999-01-22', college: 'Georgia', height: 77, weight: 315, experience_years: 6, clutch_factor: 91, draftYear: 2020, draftTeam: 'NYE', draftRound: 1, draftPick: 4, spd: 68, acc: 74, agi: 72, str: 93, awr: 94, sta: 95, inj: 88, blk: 93, leadBlocking: 86, impactBlocking: 91, pbp: 95, rbp: 90, pbf: 94, rbf: 88, potential: 94, contract: { totalValue: 117.5, incentiveCap: 120.0, yearsRemaining: 4, expiryYear: 2030, noTradeClause: true, rollingGuarantee: 67.0, annualBreakdown: [ { year: 2026, cash: 19.5 }, { year: 2027, cash: 21.0 }, { year: 2028, cash: 22.5 }, { year: 2029, cash: 23.5 } ] }, awards: [ { icon: "🏆", label: "ALL-IRON SELECTION", desc: "First-Team All-Pro Anchor", year: 2024 } ] },
      // Real Player: Jon Runyan Jr. (Starting Guard Veteran)
      { num: 76, name: 'Jordan Rutherford', pos: 'LG', ovr: 80, arch: 'Pass Protector', role: 'Starting Left Guard', age: 28, birthday: '1997-08-08', college: 'Michigan', height: 76, weight: 307, experience_years: 6, clutch_factor: 84, draftYear: 2020, draftTeam: 'GB', draftRound: 6, draftPick: 192, spd: 64, acc: 71, agi: 70, str: 86, awr: 87, sta: 93, inj: 95, blk: 81, leadBlocking: 76, impactBlocking: 79, pbp: 85, rbp: 78, pbf: 83, rbf: 76, potential: 82, contract: { totalValue: 30.0, incentiveCap: 32.0, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 17.0, annualBreakdown: [ { year: 2026, cash: 10.0 }, { year: 2027, cash: 10.0 } ] }, awards: []
      },
// Real Player: J.C. Davis (Giants 6th Round Developmental Tackle Option)
      { num: 67, name: 'Jared Dawson', pos: 'LT', ovr: 70, arch: 'Pass Protector', role: 'Offensive Line Prospect', age: 23, birthday: '2003-04-12', college: 'Illinois', height: 76, weight: 322, experience_years: 0, clutch_factor: 72, draftYear: 2026, draftTeam: 'NYG', draftRound: 6, draftPick: 192, spd: 64, acc: 70, agi: 68, str: 88, awr: 68, sta: 86, inj: 91, blk: 71, leadBlocking: 68, impactBlocking: 73, pbp: 74, rbp: 68, pbf: 75, rbf: 66, potential: 83, contract: { totalValue: 4.1, incentiveCap: 4.3, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.18, annualBreakdown: [ { year: 2026, cash: 0.92 }, { year: 2027, cash: 0.98 }, { year: 2028, cash: 1.05 }, { year: 2029, cash: 1.15 } ] }, awards: [] },
      // Real Player: John Michael Schmitz (Starting Center Core)
      { num: 61, name: 'Justin Schmidt', pos: 'C', ovr: 79, arch: 'Athletic', role: 'Starting Center', age: 27, birthday: '1999-03-19', college: 'Minnesota', height: 75, weight: 320, experience_years: 3, clutch_factor: 80, draftYear: 2023, draftTeam: 'NYG', draftRound: 2, draftPick: 57, spd: 65, acc: 70, agi: 73, str: 88, awr: 83, sta: 92, inj: 87, blk: 80, leadBlocking: 83, impactBlocking: 78, pbp: 79, rbp: 81, pbf: 77, rbf: 82, potential: 85, contract: { totalValue: 6.4, incentiveCap: 6.8, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.6, annualBreakdown: [ { year: 2026, cash: 1.6 } ] },  awards: []  },
      // Real Player: Lucas Patrick (Experienced Multi-Position Interior Anchor)
      { num: 62, name: 'Logan Pace', pos: 'C', ovr: 73, arch: 'Run Blocker', role: 'Interior Swing Reserve', age: 32, birthday: '1993-07-30', college: 'Duke', height: 75, weight: 313, experience_years: 9, clutch_factor: 79, draftYear: 2016, draftTeam: 'GB', draftRound: 7, draftPick: 260, spd: 59, acc: 66, agi: 63, str: 86, awr: 82, sta: 85, inj: 80, blk: 74, leadBlocking: 75, impactBlocking: 72, pbp: 71, rbp: 76, pbf: 72, rbf: 74, potential: 73, contract: { totalValue: 1.2, incentiveCap: 1.4, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.25, annualBreakdown: [ { year: 2026, cash: 1.2 } ] }, awards: []
      },
      // Real Player: Aaron Stinnie (Veteran Guard Depth Asset)
      { num: 73, name: 'Austin Stone', pos: 'RG', ovr: 74, arch: 'Run Blocker', role: 'Interior Line Reserve', age: 32, birthday: '1994-02-17', college: 'James Madison', height: 75, weight: 312, experience_years: 8, clutch_factor: 74, draftYear: 2018, draftTeam: 'TEN', draftRound: 7, draftPick: 257, spd: 58, acc: 64, agi: 62, str: 87, awr: 80, sta: 84, inj: 82, blk: 75, leadBlocking: 77, impactBlocking: 76, pbp: 72, rbp: 78, pbf: 70, rbf: 75, potential: 74, contract: { totalValue: 1.5, incentiveCap: 1.7, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.4, annualBreakdown: [ { year: 2026, cash: 1.5 } ] }, awards: []
      },
      // Real Player: Francis Mauigoa (Giants Elite 1st Round Rookie Guard)
      { num: 70, name: 'Franklin Maui', pos: 'RG', ovr: 82, arch: 'Run Blocker', role: 'Starting Right Guard', age: 20, birthday: '2006-01-31', college: 'Miami', height: 78, weight: 335, experience_years: 0, clutch_factor: 85, draftYear: 2026, draftTeam: 'NYE', draftRound: 1, draftPick: 10, spd: 71, acc: 80, agi: 76, str: 94, awr: 78, sta: 94, inj: 96, blk: 84, leadBlocking: 88, impactBlocking: 92, pbp: 80, rbp: 89, pbf: 79, rbf: 86, potential: 95, contract: { totalValue: 30.9, incentiveCap: 31.5, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 30.9, annualBreakdown: [ { year: 2026, cash: 19.8 }, { year: 2027, cash: 3.1 }, { year: 2028, cash: 3.6 }, { year: 2029, cash: 4.4 } ] }, awards: [ { icon: "🏆", label: "JACOBS BLOCKING TROPHY", desc: "ACC Best Lineman Award", year: 2025 } ]
      },
      // Real Player: Jermaine Eluemunor (Versatile Starting Lineman)
      { num: 72, name: 'Julian Elam', pos: 'RT', ovr: 81, arch: 'Run Blocker', role: 'Starting Right Tackle', age: 31, birthday: '1994-11-27', college: 'Texas A&M', height: 76, weight: 330, experience_years: 9, clutch_factor: 82, draftYear: 2017, draftTeam: 'BAL', draftRound: 5, draftPick: 159, spd: 62, acc: 68, agi: 65, str: 91, awr: 85, sta: 90, inj: 91, blk: 82, leadBlocking: 80, impactBlocking: 84, pbp: 80, rbp: 84, pbf: 78, rbf: 83, potential: 81, contract: { totalValue: 14.0, incentiveCap: 15.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 6.75, annualBreakdown: [ { year: 2026, cash: 7.0 } ] }, awards: [] },
      // Real Player: Marcus Mbow (Giants Primary High-Promise Swing Piece)
      { num: 75, name: 'Miles Bowan', pos: 'RT', ovr: 75, arch: 'Athletic', role: 'Primary Swing Tackle', age: 23, birthday: '2003-01-14', college: 'Purdue', height: 77, weight: 305, experience_years: 1, clutch_factor: 78, draftYear: 2025, draftTeam: 'NYE', draftRound: 5, draftPick: 145, spd: 70, acc: 76, agi: 74, str: 89, awr: 75, sta: 88, inj: 89, blk: 76, leadBlocking: 78, impactBlocking: 80, pbp: 74, rbp: 77, pbf: 75, rbf: 76, potential: 86, contract: { totalValue: 4.3, incentiveCap: 4.5, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 0.31, annualBreakdown: [ { year: 2026, cash: 1.0 }, { year: 2027, cash: 1.1 }, { year: 2028, cash: 1.2 } ] }, awards: []
      },
      // 🌟 Real Player: Abdul Carter (Giants blue-chip Edge Rookie)
      { num: 3, name: 'Xavier Carter', pos: 'RE', ovr: 81, arch: 'Speed Rusher', role: 'Rising Star Edge', draftPick: 3, draftRound: 1, draftYear: 2025, draftTeam: 'NYE', age: 22, experience_years: 1, inj: 91, sta: 88, clutch_factor: 82, spd: 92, agi: 88, str: 78, awr: 74, thp: 15, tha: 10, throwOnRun: 10, throwUnderPressure: 12, breakSack: 20, playAction: 10, skinTone: 2, faceIdx: 8, hairIdx: 2, hairColor: 'black', facialHair: 'none', tend: ['edge_speed', 'jump_snap', 'pass_rush_finesse'], contract: { totalValue: 38.5, incentiveCap: 40.0, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 38.5, annualBreakdown: [ { year: 2026, cash: 8.8 }, { year: 2027, cash: 9.6 }, { year: 2028, cash: 10.4 } ] }, awards: [] 
      },
// 🛡️ Real Player: Kayvon Thibodeaux (Giants Edge rusher)
      { num: 5, name: 'Darius Gentry', pos: 'LE', ovr: 80, arch: 'Pass Rusher', role: 'Edge Rotation Anchor',age: 25, birthday: '2000-12-15', college: 'Oregon', height: 77, weight: 258, experience_years: 4, clutch_factor: 84, draftYear: 2022, draftTeam: 'NYE', draftRound: 1, draftPick: 5, spd: 88, acc: 89, agi: 84, str: 82, awr: 80, sta: 88, inj: 90, pbp: 45, rbp: 50, pbf: 40, rbf: 45, powerMoves: 82, finesseMoves: 78, tak: 76, psr: 83, cov: 35, hitPower: 80, zoneCoverage: 32, manCoverage: 25, press: 10, potential: 85, contract: { totalValue: 31.3, incentiveCap: 33.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 31.3, annualBreakdown: [ { year: 2026, cash: 11.8 } ] }, awards: []
      },
      // Real Player: Brian Burns (Giants franchise elite edge star)
      { num: 0, name: 'Marcus Blaze', pos: 'LE', ovr: 91, arch: 'Pass Rusher', role: 'Elite Edge Rusher', draftPick: 16, draftRound: 1, draftYear: 2019, draftTeam: 'CAR', age: 28, experience_years: 7, inj: 89, sta: 92, clutch_factor: 88, spd: 89, agi: 91, str: 82, awr: 89, thp: 20, tha: 15,throwOnRun: 12, throwUnderPressure: 15, breakSack: 25, playAction: 10, skinTone: 2, faceIdx: 3, hairIdx: 6, hairColor: 'black', facialHair: 'goatee', tend: ['swim_move', 'speed_bend', 'edge_speed'], contract: { totalValue: 141.0, incentiveCap: 150.0, yearsRemaining: 3, expiryYear: 2029, noTradeClause: true, rollingGuarantee: 87.5, annualBreakdown: [ { year: 2026, cash: 28.2 }, { year: 2027, cash: 29.0 }, { year: 2028, cash: 30.5 } ] }, awards: [ { icon: "🏟️", label: "ALL-IRON SELECTION", desc: "Multi-Year Pro Bowler", year: 2025 } ] 
      },

      // Real Player: Chauncey Golston
      { num: 57, name: 'Charles Griffin', pos: 'RE', ovr: 77, arch: 'Situational Rusher', role: 'Defensive Line Rotation', age: 28, birthday: '1998-02-10', college: 'Iowa', height: 77, weight: 277, experience_years: 6, clutch_factor: 78, draftYear: 2021, draftTeam: 'DAL', draftRound: 3, draftPick: 84, spd: 78, acc: 82, agi: 76, str: 84, awr: 80, sta: 84, inj: 88, pbp: 55, rbp: 65, pbf: 50, rbf: 60, powerMoves: 78, finesseMoves: 74, playRecognition: 82, tak: 79, psr: 77, cov: 40, hitPower: 76, zoneCoverage: 35, manCoverage: 28, press: 15, potential: 80, contract: { totalValue: 3.4, incentiveCap: 3.8, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.2, annualBreakdown: [ { year: 2026, cash: 3.4 } ] }, awards: []
      },
      // Real Player: D.J. Reader
      { num: 98, name: 'Devon Anchor', pos: 'DT', ovr: 85, arch: 'Nose Tackle', role: 'Interior Run Anchor', age: 32, birthday: '1994-07-01', college: 'Clemson', height: 75, weight: 335, experience_years: 10, clutch_factor: 87, draftYear: 2016, draftTeam: 'HOU', draftRound: 5, draftPick: 166, spd: 62, acc: 68, agi: 58, str: 96, awr: 92, sta: 85, inj: 82, tak: 88, psr: 72, cov: 20, hitPower: 86, zoneCoverage: 15, manCoverage: 10, press: 5, pbp: 84, rbp: 92, pbf: 70, rbf: 75, powerMoves: 86, finesseMoves: 60, playRecognition: 94, potential: 85, contract: { totalValue: 12.5, incentiveCap: 14.0, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 6.25, annualBreakdown: [ { year: 2026, cash: 6.25 }, { year: 2027, cash: 6.25 } ] }, awards: [] 
      },
      // 🛡️ Real Player: Shelby Harris (Veteran run wall interior defender)
      { num: 93, name: 'Sterling Harris',  pos: 'DT', ovr: 78,  arch: 'Run Wall', role: 'Defensive Rotation', draftPick: 235, draftRound: 7, draftYear: 2014, draftTeam: 'OAK', age: 34, experience_years: 12, inj: 80, sta: 82, clutch_factor: 80, spd: 65, agi: 60, str: 89, awr: 86, tak:78, hitPower:80, thp: 10, tha: 5, throwOnRun: 5, throwUnderPressure: 5, breakSack: 35, playAction: 5, skinTone: 2, faceIdx: 11, hairIdx: 1, hairColor: 'black', facialHair: 'beard', tend: ['hand_swipe', 'line_contain', 'pass_tipping'], contract: { totalValue: 1.5, incentiveCap: 1.8, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.5, annualBreakdown: [ { year: 2026, cash: 1.5 } ] }, awards: [] 
      },

      // 🛡️ Real Player: Darius Alexander (Giants rising young interior tackle)
      { num: 91, name: 'Zane Alexander', pos: 'DT', ovr: 77, arch: 'Interior Penetrator', role: 'Defensive Rotation', draftPick: 74, draftRound: 3, draftYear: 2025, draftTeam: 'NYG', age: 23, experience_years: 1, inj: 88, sta: 84, clutch_factor: 78, spd: 71, agi: 69, str: 88, awr: 75, tak:81, psr:79, hitPower:83, press:59, thp: 10, tha: 5, throwOnRun: 5, throwUnderPressure: 5, breakSack: 28, playAction: 5, skinTone: 2, faceIdx: 14, hairIdx: 2, hairColor: 'black', facialHair: 'none', tend: ['pocket_push', 'inside_hand_placement'], contract: { totalValue: 5.9, incentiveCap: 6.3, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 1.8, annualBreakdown: [ { year: 2026, cash: 1.2 }, { year: 2027, cash: 1.4 } ] }, awards: []
      },

      // 🌟 Real Player: Arvell Reese (Giants top-5 draft selection linebacker breakout)
      { num: 52, name: 'Arvell Sterling', pos: 'LB', ovr: 79, arch: 'Run Stuffer', role: 'Elite Rookie Prospect', age: 20, birthday: '2005-11-20', college: 'Ohio State', height: 76, weight: 243, experience_years: 0, clutch_factor: 80, draftYear: 2026, draftTeam: 'NYE', draftRound: 1, draftPick: 5, spd: 88, acc: 90, agi: 84, str: 85, awr: 71, sta: 89, inj: 93, thp: 18, tha: 12, throwOnRun: 10, throwUnderPressure: 11, breakSack: 22, playAction: 10, playRecognition: 74, tak: 82, psr: 76, cov: 68, hitPower: 86, zoneCoverage: 70, manCoverage: 62, press: 45, potential: 94, contract: { totalValue: 47.8, incentiveCap: 49.0, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 47.8, annualBreakdown: [ { year: 2026, cash: 11.2 }, { year: 2027, cash: 11.8 }, { year: 2028, cash: 12.2 }, { year: 2029, cash: 12.6 } ] }, awards: [] 
      },

      // 🛡️ Real Player: Micah McFadden (Giants starting Inside Linebacker)
    { num: 57, name: 'Luke McFadden', pos: 'MLB', ovr: 80, arch: 'Run Stuffer', role: 'Starting Linebacker', draftPick: 146, draftRound: 5, draftYear: 2022, draftTeam: 'NYE', age: 26, experience_years: 4, inj: 86, sta: 89, clutch_factor: 82, spd: 84, agi: 81, str: 82, awr: 80, thp: 15, tha: 10, throwOnRun: 5, throwUnderPressure: 5, breakSack: 20, playAction: 10, tak: 78, psr: 74, cov: 72, hitPower: 84, zoneCoverage: 76, manCoverage: 68, press: 50, potential: 84, skinTone: 2, faceIdx: 2, hairIdx: 1, hairColor: 'blonde', facialHair: 'none', tend: ['gap_shoot', 'heavy_hit', 'blitz_a_gap'], contract: { totalValue: 4.1, incentiveCap: 4.4, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.3, annualBreakdown: [ { year: 2026, cash: 1.1 } ] }, awards: []
      },

      // Real Player: Tremaine Edmunds (Giants free agent middle linebacker)
      { num: 49, name: 'Preston Empire', pos: 'LB', ovr: 86, arch: 'Run-Stuffing LB', role: 'Defensive Captain',
draftPick: 16, draftRound: 1, draftYear: 2018, draftTeam: 'BUF', age: 28, experience_years: 8, inj: 87, sta: 92, clutch_factor: 86, spd: 86, agi: 85, str: 84, awr: 90, thp: 22, tha: 14, throwOnRun: 11, throwUnderPressure: 15, breakSack: 24, playAction: 10, skinTone: 2, faceIdx: 4, hairIdx: 9, hairColor: 'black', facialHair: 'beard', tend: ['zone_drop', 'contain_outside', 'heavy_hit'], 
contract: { totalValue: 36.0, incentiveCap: 39.0, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 23.7, annualBreakdown: [ 
{ year: 2026, cash: 12.0 }, { year: 2027, cash: 12.0 } ] }, 
awards: [ { icon: "🏆", label: "DEFENSIVE MVP", desc: "All-Pro Honor", year: 2023 } ] },
      // Real Player: Andru "Dru" Phillips
      { num: 22, name: 'Austin Vector', pos: 'CB', ovr: 82, arch: 'Zone Coverer', role: 'Starting Slot DB', age: 24, birthday: '2001-11-30', college: 'Kentucky', height: 71, weight: 180, experience_years: 2, clutch_factor: 78, draftYear: 2024, draftTeam: 'NYE', draftRound: 3, draftPick: 70, spd: 91, acc: 93, agi: 92, str: 72, awr: 82, sta: 91, inj: 90, cat: 75, rte: 35, catchingTraffic: 62, spectacularCatch: 68, release: 50, jump: 85, juke: 62, breakTackle: 45, changeOfDirection: 91, playRecognition: 80, tak:74, bsv: 68, psr: 16, cov: 81, hitPower: 68, zoneCoverage: 83, manCoverage: 81, press: 75, potential: 86, contract: { totalValue: 5.8, incentiveCap: 6.2, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 1.4, annualBreakdown: [ 
{ year: 2026, cash: 1.3 }, { year: 2027, cash: 1.5 } ] }, awards: [] 
      },

      // Real Player: Paulson Adebo
      { num: 29, name: 'Preston Adebo', pos: 'CB', ovr: 82, arch: 'Man Specialist', role: 'Primary Cornerback', age: 27, birthday: '1999-07-03', college: 'Stanford', height: 73, weight: 198, experience_years: 5, clutch_factor: 88, draftYear: 2021, draftTeam: 'NO', draftRound: 3, draftPick: 76, spd: 91, acc: 92, agi: 90, str: 70, awr: 86, sta: 92, inj: 89, cat: 80, rte: 35, catchingTraffic: 68, spectacularCatch: 78, release: 55, jump: 88, juke: 58, breakTackle: 48, changeOfDirection: 89, playRecognition: 86, bsv: 72, tak: 72, psr: 12, cov: 82, hitPower: 66, zoneCoverage: 79, manCoverage: 84, press: 85, potential: 88,
        contract: { totalValue: 54.0, incentiveCap: 58.5, yearsRemaining: 2, expiryYear: 2028, noTradeClause: true, rollingGuarantee: 34.75, annualBreakdown: [ { year: 2026, cash: 17.5 }, { year: 2027, cash: 18.0 } ] }, awards: []
      },

      // Real Player: Greg Newsome II
      { num: 20, name: 'Gabriel Cross', pos: 'CB', ovr: 83, arch: 'Zone Coverer', role: 'Starting Cornerback', age: 26, birthday: '2000-05-18', college: 'Northwestern', height: 72, weight: 192, experience_years: 5, clutch_factor: 80, draftYear: 2021, draftTeam: 'CLE', draftRound: 1, draftPick: 26, spd: 93, acc: 92, agi: 94, str: 66, awr: 85, sta: 90, inj: 83, cat: 78, rte: 40, catchingTraffic: 60, spectacularCatch: 72, release: 60, jump: 85, juke: 62, breakTackle: 40, changeOfDirection: 93, playRecognition: 84, bsv: 70, tak: 65, psr: 10, cov: 84, hitPower: 60, zoneCoverage: 86, manCoverage: 80, press: 75, potential: 87, contract: { totalValue: 8.0, incentiveCap: 9.2, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 8.0, annualBreakdown: [ { year: 2026, cash: 8.0 } ] },  awards: [] },

      // 📉 Real Player: Deonte Banks (Giants cornerback entering a vital prove-it final year)
      { num: 2,  name: 'Devon Banks', pos: 'CB', ovr: 75, arch: 'Physical Boundary Back', role: 'Rotational Cornerback', draftPick: 24, draftRound: 1, draftYear: 2023, draftTeam: 'NYG', age: 25, experience_years: 3, inj: 91, sta: 88, clutch_factor: 70, spd: 94, agi: 91, str: 74, awr: 72, thp: 10, tha: 10, throwOnRun: 10, throwUnderPressure: 10, breakSack: 15, playAction: 10, skinTone: 2, faceIdx: 7, hairIdx: 5, hairColor: 'black', facialHair: 'none', tend: ['aggressive_tackle', 'over_commit_double_move', 'boundary_bail'], contract: { totalValue: 13.57, incentiveCap: 13.57, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 2.6, annualBreakdown: [ { year: 2026, cash: 2.6 } ] }, awards: []
      },

      // 🌟 Real Player: Colton Hood (Giants high-impact 2nd round rookie cornerback)
      { num: 24, name: 'Colby Hamilton', pos: 'CB', ovr: 76, arch: 'Physical Boundary Back', role: 'Rising Rookie DB', draftPick: 37, draftRound: 2, draftYear: 2026, draftTeam: 'NYE', age: 21, experience_years: 0, inj: 90, sta: 87, clutch_factor: 75, spd: 91, agi: 89, str: 72, awr: 70, thp: 10, tha: 10, throwOnRun: 5, throwUnderPressure: 10, breakSack: 12, playAction: 10, skinTone: 1, faceIdx: 4, hairIdx: 3, hairColor: 'brown', facialHair: 'none', tend: ['aggressive_tackle', 'boundary_bail', 'click_and_close'], contract: { totalValue: 9.4, incentiveCap: 10.2, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 4.8, annualBreakdown: [ { year: 2026, cash: 2.1 }, { year: 2027, cash: 2.3 }, { year: 2028, cash: 2.4 }, { year: 2029, cash: 2.6 } ] }, awards: []
      },

      // 🌟 Real Player: Javon Holland (Giants block-buster superstar safety transition)
      { num: 8, name: 'Jace Holland', pos: 'FS', ovr: 89, arch: 'Deep Centerfielder', role: 'Elite Safety Anchor', draftPick: 36, draftRound: 2, draftYear: 2021, draftTeam: 'MIA', age: 26, experience_years: 5, inj: 88, sta: 94, clutch_factor: 90, spd: 90, agi: 91, str: 72, awr: 91, thp: 14, tha: 10, throwOnRun: 12, throwUnderPressure: 11, breakSack: 20, playAction: 10,
skinTone: 3, faceIdx: 6, hairIdx: 3, hairColor: 'brown', facialHair: 'beard', tend: ['ball_track', 'bait_throw', 'disrupt_seam'], contract: { totalValue: 45.3, incentiveCap: 46.8, yearsRemaining: 2, expiryYear: 2028, noTradeClause: true, rollingGuarantee: 30.3, annualBreakdown: [ { year: 2026, cash: 15.1 }, { year: 2027, cash: 15.1 } ] }, awards: [ { icon: "🏆", label: "ALL-CONFERENCE DB", desc: "Elite Defender Tier", year: 2023 } ]
      },

      // Real Player: Ar'Darious Washington
      { num: 24, name: 'Austin West', pos: 'SS', ovr: 79, arch: 'Hybrid Safety', role: 'Sub-Package Specialist', age: 26, birthday: '1999-11-02', college: 'TCU', height: 68, weight: 180, experience_years: 5, clutch_factor: 82, draftYear: 2021, draftTeam: 'BAL', draftRound: 7, draftPick: 258, spd: 89, acc: 91, agi: 92, str: 62, awr: 81, sta: 88, inj: 85, cat: 76, rte: 50, catchingTraffic: 65, spectacularCatch: 70, release: 45, jump: 82, juke: 65, breakTackle: 45, stiffArm: 30, elusiveness: 72, changeOfDirection: 90, ballCarrying: 68, playRecognition: 82, bsv: 70, tak: 74, psr: 15, cov: 81, hitPower: 68, zoneCoverage: 83, manCoverage: 76, press: 70, potential: 83, contract: {  totalValue: 1.6, incentiveCap: 1.9, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.8, annualBreakdown: [ { year: 2026, cash: 1.6 } ] }, awards: [] },
      // Real Player: Tyler Nubin
      { num: 27, name: 'Talon Nexus', pos: 'FS', ovr: 84, arch: 'Deep Centerfielder', role: 'Starting Free Safety', age: 25, birthday: '2001-06-14', college: 'Minnesota', height: 73, weight: 205, experience_years: 2, clutch_factor: 85, draftYear: 2024, draftTeam: 'NYE', draftRound: 2, draftPick: 47,
spd: 88, acc: 90, agi: 90, str: 68, awr: 87, sta: 93, inj: 90, cat: 81, rte: 45, catchingTraffic: 70, spectacularCatch: 74, release: 30, jump: 85, juke: 55, breakTackle: 40, stiffArm: 35, elusiveness: 60, changeOfDirection: 86, ballCarrying: 72, playRecognition: 88, bsv: 75, tak: 75, psr: 20, cov: 86, hitPower: 72, zoneCoverage: 88, manCoverage: 80, press: 65, potential: 90,
contract: { totalValue: 7.2, incentiveCap: 7.8, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 3.8, annualBreakdown: [ { year: 2026, cash: 1.7 }, { year: 2027, cash: 1.9 } ] 
}, awards: [] 
      },
      // Real Player: Jason Pinnock
      { num: 27, name: 'Justin Pinnock', pos: 'SS', ovr: 79, arch: 'Hybrid Safety', role: 'Defensive Rotation', age: 27, birthday: '1999-06-27', college: 'Pittsburgh', height: 72, weight: 205, experience_years: 5, clutch_factor: 78, draftYear: 2021, draftTeam: 'NYJ', draftRound: 5, draftPick: 175, spd: 88, acc: 89, agi: 86, str: 70, awr: 81, sta: 87, inj: 90, cat: 74, rte: 30, catchingTraffic: 62, spectacularCatch: 68, jump: 86, playRecognition: 80, tak: 76, psr: 15, cov: 78, hitPower: 74, zoneCoverage: 79, manCoverage: 72, press: 55, potential: 82,
contract: { totalValue: 1.21, incentiveCap: 1.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.21, annualBreakdown: [ { year: 2026, cash: 1.21 } ] },
        awards: []
      },
      // 🏈 SPECIAL TEAMS DIVISION (KICKERS & PUNTERS ARRAY)
      // ============================================================================

      // Real Player: Dominic Zvada (Michigan Placekicking Sensation)
      { num: 19, name: 'Dylan Zvada', pos: 'K', ovr: 80, arch: 'Power Leg', role: 'Starting Placekicker', age: 22, birthday: '2004-03-10', college: 'Michigan', height: 75,  weight: 187, experience_years: 0, clutch_factor: 85, draftYear: 2026, draftTeam: 'NYE', draftRound: 7,  draftPick: 259, spd: 70, acc: 72, agi: 68, str: 65, awr: 74, sta: 95, inj: 95, thp: 55, tha: 40, powerMoves: 88, finesseMoves: 20, potential: 91, contract: { totalValue: 4.1, incentiveCap: 4.3, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.15, annualBreakdown: [ { year: 2026, cash: 0.95 }, { year: 2027, cash: 1.0 }, { year: 2028, cash: 1.05 }, { year: 2029, cash: 1.1 } ] }, awards: [ { icon: "🏆", label: "ALL-AMERICAN KICKER", desc: "Elite College Production", year: 2025 } ]
      },

      // Real Player: Ben Sauls (High-Accuracy Placekicker Option)
      { num: 90, name: 'Brendan Sauls', pos: 'K', ovr: 75, arch: 'Accuracy', role: 'Backup Placekicker', age: 24, birthday: '2001-08-30', college: 'Pittsburgh', height: 70, weight: 185, experience_years: 0, clutch_factor: 78, draftYear: 2026, draftTeam: 'NYE', draftRound: 7, draftPick: 262, spd: 72, acc: 70, agi: 65, str: 60, awr: 70, sta: 92, inj: 94, thp: 45, tha: 35, powerMoves: 82, finesseMoves: 84, potential: 84, contract: { totalValue: 2.8, incentiveCap: 3.1, yearsRemaining: 3, expiryYear: 2029,  noTradeClause: false, rollingGuarantee: 0.05, annualBreakdown: [ { year: 2026, cash: 0.85 }, { year: 2027, cash: 0.95 }, { year: 2028, cash: 1.0 } ] }, awards: []
      },

      // Real Player: Jordan Stout (Giants Dynamic Punting Weapon)
      { num: 15, name: 'Julian Stout', pos: 'P', ovr: 83, arch: 'Directional', role: 'Starting Punter', age: 27, birthday: '1998-08-04', college: 'Penn State', height: 75, weight: 214, experience_years: 5, clutch_factor: 82, draftYear: 2022, draftTeam: 'BAL', draftRound: 4, draftPick: 130, spd: 68, acc: 70, agi: 64, str: 68, awr: 85, sta: 96, inj: 96, thp: 62, tha: 50, throwOnRun: 45, powerMoves: 89, finesseMoves: 86, potential: 86, contract: { totalValue: 4.3, incentiveCap: 4.8, yearsRemaining: 2, expiryYear: 2028,  noTradeClause: false, rollingGuarantee: 2.1,  annualBreakdown: [ { year: 2026, cash: 2.1 }, { year: 2027, cash: 2.2 } ]  }, awards: [ { icon: "🏟️", label: "SPECIAL TEAMS PLAYER OF THE WEEK", desc: "Field Positioning Masterclass", year: 2024 } ]
      },
    ],
  },
  PHI: {
    abbr: 'PHI', team: 'Philadelphia E',
    coaching: { hc: 'Nate Stevens', off: 'Run Heavy', def: 'Blitz Heavy', fourthDownAggression: 92, tempo: 'Fast', notes: 'Tush push + Sincere Barrow explosive runs; very aggressive on 4th down' },
    players: [
      { num: 1, name:'Tyson Brooks', pos:'QB',  ovr:92, age: 30, experience_years: 8, arch:'Scrambler', spd:90, acc:88, agi:90, str:96, awr:88, thp:88, tha:84, sta:92, inj:88, tend:['scramble_often','rpo_run','play_action','escape_pressure'], height:76, weight:233, draftYear:2020, draftPick:2, draftRound:53,},
      { num: 16, name:'Aidan Dalton', pos:'QB',  ovr:71, age: 38, experience_years: 13, arch:'Field General',  spd:45, awr:60, thp:70, tha:72 , draftYear:2011, draftPick:35, draftRound:2, draftTeam:'CIN', height:74, weight:220},
      { num: 16, name:'Tyler Miller',  pos:'QB',  ovr:64, age: 25, experience_years: 3, arch:'Field General',  spd:45, awr:60, thp:70, tha:72 },
      { num:26, name:'Sincere Barrow', pos:'RB',  ovr:96, age: 27, experience_years: 5, arch:'Power', draftYear:2018, draftPick:2, draftRound:1, draftTeam:'NYE', spd:94, acc:94, agi:94, str:92, cat:84, awr:88, sta:90, inj:84, tend:['break_tackles','home_run_hitter','cutback'],
        contract: {
          totalValue: 41.2, incentiveCap: 56.2, yearsRemaining: 3, expiryYear: 2028,
          noTradeClause: false, fullyGuaranteed: 36.0, rollingGuarantee: 2.5, signingBonus: 15.08,
          annualBreakdown: [
            { year: 2026, cash: 2.25 },
            { year: 2027, cash: 16.0 },
            { year: 2028, cash: 19.2 },
          ],
        },
        awards: [
          { icon: '🏆', label: 'OFFENSIVE ROOKIE OF THE YEAR', desc: '2018 league honor', year: 2018 },
          { icon: '🏅', label: 'SIGNED WITH PHILADELPHIA', desc: 'Joined Philadelphia in 2024', year: 2024 },
          { icon: '🏆', label: 'RUSHING CHAMPION', desc: 'Led the league in rushing', year: 2024 },
          { icon: '🏆', label: 'OFFENSIVE PLAYER OF THE YEAR', desc: '2024 league honor', year: 2024 },
          { icon: '🏆', label: 'PIXEL BOWL CHAMPION', desc: 'Philadelphia champion', year: 2024 },
        ],
      },
      { num:30, name:'K. Shipley',     pos:'RB',  ovr:74, age: 24, experience_years: 2, arch:'Receiving',      spd:84, cat:84, agi:84, tend:['pass_catcher'] },
      { num:18, name:'M. Lemon',        pos:'WR',  ovr:76, age: 21, experience_years: 0, arch:'Deep Threat',     spd:91, acc:90, agi:89, str:72, cat:78, rte:76, awr:68, sta:84, inj:82, jump:86, release:78, potential:89, draftYear:2026, draftRound:2, draftPick:48, draftTeam:'PHI', tend:['deep_threat','crisp_routes'] },
      { num: 6, name:'Devin Sanders',       pos:'WR',  ovr:88, age: 29, experience_years: 7, arch:'Route Technician', spd:88, cat:88, rte:92, awr:88, tend:['crisp_routes','deep_threat'] },
      { num:11, name:'J. Wilson',      pos:'WR',  ovr:74, age: 26, experience_years: 4, arch:'Possession',     spd:84, cat:80, rte:74 },
      { num:88, name:'D. Goedert',     pos:'TE',  ovr:84, age: 24, experience_years: 2, arch:'Receiving',      spd:80, str:84, cat:88, rte:84, awr:84, tend:['red_zone_target'] },
      { num:79, name:'J. Mailata',     pos:'LT',  ovr:92, age: 33, experience_years: 11, arch:'Pass Protector', str:96, agi:78, awr:88, tend:['anchor'] },
      { num:62, name:'L. Johnson',     pos:'LG',  ovr:80, age: 29, experience_years: 7, arch:'Run Blocker',    str:88, awr:84, tend:['pull_blocker'] },
      { num:62, name:'C. Jurgens',     pos:'C',   ovr:84, age: 29, experience_years: 7, arch:'Athletic',       str:84, agi:84, awr:84, tend:['pull_blocker','reach_block'] },
      { num:66, name:'M. Steen',       pos:'RG',  ovr:74, age: 25, experience_years: 3, arch:'Run Blocker',    str:84, awr:74 },
      { num:65, name:'L. Johnson',     pos:'RT',  ovr:96, age: 33, experience_years: 11, arch:'Pass Protector', str:90, agi:84, awr:96, tend:['anchor'] },
      { num:91, name:'J. Davis',       pos:'DT',  ovr:80, age: 25, experience_years: 3, arch:'Run Stopper',    str:90, tak:84, awr:80, tend:['two_gap','anchor'] },
      { num:96, name:'M. Williams',    pos:'DT',  ovr:78, age: 29, experience_years: 7, arch:'Pass Rusher',    str:84, psr:84 },
      { num:55, name:'B. Graham',      pos:'LE',  ovr:80, age: 26, experience_years: 4, arch:'Pass Rusher',    spd:80, str:88, psr:84, awr:88, tend:['bull_rush'] },
      { num:56, name:'N. Smith',       pos:'RE',  ovr:84, age: 28, experience_years: 6, arch:'Pass Rusher',    spd:88, psr:88, tend:['edge_speed'] },
      { num:54, name:'Z. Baun',        pos:'MLB', ovr:88, age: 30, experience_years: 8, arch:'Hybrid',         spd:88, tak:90, cov:80, awr:88, tend:['big_hitter','blitz_threat'] },
      { num:22, name:'J. Edwards',     pos:'OLB', ovr:74, age: 25, experience_years: 3, arch:'Hybrid',         spd:84, tak:80, cov:78 },
      { num:31, name:'D. Mitchell',    pos:'CB',  ovr:84, age: 27, experience_years: 5, arch:'Hybrid',         spd:90, cov:86, awr:80, tend:['press_man'] },
      { num:24, name:'Q. Mitchell',    pos:'CB',  ovr:80, age: 25, experience_years: 3, arch:'Hybrid',         spd:88, cov:84, awr:80 },
      { num: 9, name:'C.J. Gardner-Johnson',pos:'FS',ovr:84, age: 27, experience_years: 5, arch:'Hybrid',      spd:84, tak:84, cov:84, awr:88, tend:['big_hitter','jump_routes'] },
      { num:23, name:'R. Blankenship', pos:'SS',  ovr:78, age: 25, experience_years: 3, arch:'Run Stopper',    spd:84, tak:86, cov:74, tend:['big_hitter'] },
      { num: 4, name:'J. Elliott',     pos:'K',   ovr:88, age: 28, experience_years: 6, arch:'Accuracy',       str:84, awr:90 },
      { num: 8, name:'B. Mann',        pos:'P',   ovr:80, age: 29, experience_years: 7, arch:'Directional',    str:84, awr:84 },
    ],
  },
  WAS: {
    abbr: 'WAS', team: 'Washington C',
    coaching: { hc: 'Dan Quinn', off: 'Vertical Attack', def: 'Man Coverage', fourthDownAggression: 74, tempo: 'Fast', notes: 'J. Daniels designed runs + downfield shots' },
    players: [
      { num: 5, name:'J. Daniels',     pos:'QB',  ovr:88, age: 28, experience_years: 6, arch:'Scrambler',      spd:94, agi:92, str:84, awr:84, thp:88, tha:88, sta:88, inj:84, tend:['scramble_often','rpo_run','escape_pressure','aggressive_deep'] },
      { num:11, name:'M. Mariota',     pos:'QB',  ovr:74, age: 26, experience_years: 4, arch:'Mobile Passer',  spd:84, awr:80, thp:84, tha:80, tend:['scramble_often'] },
      { num: 7, name:'B. Robinson',    pos:'RB',  ovr:84, age: 24, experience_years: 2, arch:'Power',          spd:88, str:90, cat:78, awr:80, sta:88, tend:['break_tackles','patient_runner'] },
      { num:25, name:'A. Ekeler',      pos:'RB',  ovr:80, age: 26, experience_years: 4, arch:'Receiving',      spd:88, cat:90, agi:90, awr:84, tend:['pass_catcher'] },
      { num: 3, name:'T. McLaurin',    pos:'WR',  ovr:90, age: 28, experience_years: 6, arch:'Route Technician', spd:92, cat:88, rte:92, awr:88, tend:['crisp_routes','deep_threat'] },
      { num:12, name:'D. Samuel',      pos:'WR',  ovr:84, age: 25, experience_years: 3, arch:'Possession',     spd:88, str:84, cat:84, rte:84, awr:84, tend:['yac_threat'] },
      { num:14, name:'O. Brown',       pos:'WR',  ovr:74, age: 25, experience_years: 3, arch:'Deep Threat',    spd:90, cat:78, rte:74, tend:['deep_threat'] },
      { num:80, name:'B. Sinnott',     pos:'TE',  ovr:74, age: 23, experience_years: 1, arch:'Receiving',      spd:80, cat:82, rte:78 },
      { num:74, name:'L. Coleman',     pos:'LT',  ovr:78, age: 27, experience_years: 5, arch:'Pass Protector', str:84, awr:78 },
      { num:71, name:'N. Allegretti',  pos:'LG',  ovr:74, age: 27, experience_years: 5, arch:'Run Blocker',    str:84, awr:74 },
      { num:55, name:'T. Biadasz',     pos:'C',   ovr:80, age: 29, experience_years: 7, arch:'Pass Protector', str:80, awr:84 },
      { num:73, name:'S. Cosmi',       pos:'RG',  ovr:84, age: 28, experience_years: 6, arch:'Run Blocker',    str:88, awr:84, tend:['pull_blocker'] },
      { num:78, name:'A. Thomas',      pos:'RT',  ovr:74, age: 27, experience_years: 5, arch:'Pass Protector', str:84, awr:74 },
      { num:97, name:'D. Payne',       pos:'DT',  ovr:88, age: 27, experience_years: 5, arch:'Run Stopper',    str:96, tak:88, psr:80, awr:88, tend:['two_gap','anchor'] },
      { num:99, name:'J. Allen',       pos:'DT',  ovr:88, age: 31, experience_years: 9, arch:'Pass Rusher',    spd:80, str:88, psr:90, tak:84, awr:84, tend:['gap_shoot','bull_rush'] },
      { num:55, name:'D. Wise',        pos:'LE',  ovr:74, age: 28, experience_years: 6, arch:'Pass Rusher',    spd:84, psr:80 },
      { num:90, name:'D. Roy',         pos:'RE',  ovr:74, age: 24, experience_years: 2, arch:'Pass Rusher',    spd:80, psr:80 },
      { num:54, name:'B. Wagner',      pos:'MLB', ovr:88, age: 28, experience_years: 6, arch:'Run Stopper',    spd:84, tak:96, cov:80, awr:96, tend:['big_hitter'] },
      { num:42, name:'J. Luvu',        pos:'OLB', ovr:84, age: 25, experience_years: 3, arch:'Hybrid',         spd:84, tak:88, cov:78, awr:80, tend:['blitz_threat'] },
      { num:23, name:'M. Lattimore',   pos:'CB',  ovr:84, age: 23, experience_years: 1, arch:'Hybrid',         spd:88, cov:88, awr:84, tend:['press_man'] },
      { num:24, name:'B. St-Juste',    pos:'CB',  ovr:78, age: 24, experience_years: 2, arch:'Hybrid',         spd:88, cov:80 },
      { num:30, name:'Q. Williams',    pos:'FS',  ovr:80, age: 28, experience_years: 6, arch:'Ball Hawk',      spd:84, cov:84, awr:80 },
      { num:21, name:'J. Forbes',      pos:'SS',  ovr:74, age: 25, experience_years: 3, arch:'Run Stopper',    spd:84, tak:80, cov:74 },
      { num: 7, name:'M. Wright',      pos:'K',   ovr:74, age: 29, experience_years: 7, arch:'Accuracy',       str:78, awr:78 },
      { num: 6, name:'T. Way',         pos:'P',   ovr:88, age: 30, experience_years: 8, arch:'Directional',    str:90, awr:90 },
    ],
  },

  // ════════════════════════ NFC NORTH ════════════════════════
  CHI: {
    abbr: 'CHI', team: 'Chicago B',
    coaching: { hc: 'Ben Johnson', off: 'West Coast', def: 'Hybrid', fourthDownAggression: 78, tempo: 'Fast', notes: 'Creative motion + screens; Williams shot plays off PA' },
    players: [
      { num:18, name:'Marcus Jenkins', pos: 'QB', ovr: 88, arch: 'Dual Threat', role: 'Franchise Future QB', age: 24, birthday: '2001-11-18', college: 'USC', height: 73, weight: 215, experience_years: 2, clutch_factor: 92, draftYear: 2024, draftTeam: 'CHI', draftRound: 1, draftPick: 1, spd: 87, acc: 89, agi: 88, str: 70, awr: 85, sta: 94, inj: 92, thp: 94, tha: 86, throwOnRun: 93, throwUnderPressure: 88, breakSack: 90, playAction: 86, skinTone: 2, faceIdx: 1, hairIdx: 3, hairColor: 'black', tend: ['escape_pressure', 'off_platform', 'aggressive_deep', 'scramble_often'], potential: 96, contract: { totalValue: 39.4, incentiveCap: 39.4, yearsRemaining: 2, expiryYear: 2028, noTradeClause: true, rollingGuarantee: 39.4, annualBreakdown: [ { year: 2026, cash: 9.8 }, { year: 2027, cash: 11.2 } ] }, awards: [ { icon: "🏆", label: "ALL-ROOKIE SELECTION", desc: "Breakout Debut Campaign", year: 2024 } ] },

        { num: 17, name: 'Barrett Stone', pos: 'QB', ovr: 74, arch: 'Mobile Passer', role: 'Primary Backup QB', age: 26, birthday: '2000-06-08', college: 'Shepherd', height: 75, weight: 213, experience_years: 3, clutch_factor: 82, draftYear: 2023, draftTeam: 'CHI', draftRound: 7, draftPick: 218, spd: 82, acc: 84, agi: 80, str: 68, awr: 76, sta: 86, inj: 88, thp: 86, tha: 77, throwOnRun: 80, throwUnderPressure: 74, breakSack: 78, playAction: 75, skinTone: 0, faceIdx: 3, hairIdx: 2, hairColor: 'brown', tend: ['scramble_often', 'escape_pressure', 'check_down'], potential: 78, contract: { totalValue: 2.8, incentiveCap: 3.1, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.2, annualBreakdown: [ { year: 2026, cash: 2.8 } ] }, awards: [] },
        { num: 12, name: 'Kyler Christian', pos: 'QB', ovr: 72, arch: 'Field General', role: 'Veteran Reserve QB', age: 38, birthday: '1988-02-17', college: 'Houston', height: 73, weight: 215, experience_years: 14, clutch_factor: 86, draftYear: 2012, draftTeam: 'HOU', draftRound: 3, draftPick: 88, spd: 66, acc: 68, agi: 65, str: 66, awr: 85, sta: 80, inj: 84, thp: 82, tha: 83, throwOnRun: 70, throwUnderPressure: 84, breakSack: 60, playAction: 85, skinTone: 0, faceIdx: 5, hairIdx: 1, hairColor: 'black', tend: ['pocket_passer', 'safe_decisions', 'check_down'], potential: 72, contract: { totalValue: 1.2, incentiveCap: 1.4, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.0, annualBreakdown: [ { year: 2026, cash: 1.2 } ] }, awards: [] },

        // ── RUNNING BACKS (RB) ───────────────────────────────────────────────────────

        { num: 4, name: 'Xavior Cruz', pos: 'RB', ovr: 84, arch: 'Elusive Speedster', role: 'Starting Rushing Weapon', age: 27, birthday: '1999-01-14', college: 'Georgia', height: 69, weight: 215, experience_years: 6, clutch_factor: 85, draftYear: 2020, draftTeam: 'DET', draftRound: 2, draftPick: 35, spd: 93, acc: 92, agi: 91, str: 74, awr: 84, sta: 89, inj: 84, juke: 90, breakTackle: 72, elusiveness: 89, changeOfDirection: 91, ballCarrying: 80, bsv: 78, cat: 82, rte: 78, skinTone: 2, faceIdx: 6, hairIdx: 4, hairColor: 'black', tend: ['home_run_hitter', 'pass_catcher', 'cutback'], potential: 84, contract: { totalValue: 24.0, incentiveCap: 26.0, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 14.0, annualBreakdown: [ { year: 2026, cash: 8.0 }, { year: 2027, cash: 8.5 } ] }, awards: [] },
        { num: 21, name: 'Kingston Malik', pos: 'RB', ovr: 78, arch: 'Power', role: 'Rotational Heavy Weapon', age: 23, birthday: '2002-07-02', college: 'Rutgers', height: 70, weight: 220, experience_years: 1, clutch_factor: 78, draftYear: 2025, draftTeam: 'CHI', draftRound: 4, draftPick: 110, spd: 87, acc: 89, agi: 83, str: 86, awr: 76, sta: 86, inj: 90, juke: 74, breakTackle: 86, stiffArm: 84, elusiveness: 68, changeOfDirection: 81, ballCarrying: 82, bsv: 80, skinTone: 2, faceIdx: 9, hairIdx: 2, hairColor: 'black', tend: ['break_tackles', 'patient_runner'], potential: 86, contract: { totalValue: 4.5, incentiveCap: 4.8, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 0.8, annualBreakdown: [ { year: 2026, cash: 1.1 }, { year: 2027, cash: 1.2 } ] }, awards: [] },
        { num: 23, name: 'Rocco Jagger', pos: 'RB', ovr: 77, arch: 'Workhorse', role: 'Change-of-Pace Option', age: 25, birthday: '2001-08-09', college: 'Texas', height: 72, weight: 222, experience_years: 3, clutch_factor: 76, draftYear: 2023, draftTeam: 'CHI', draftRound: 4, draftPick: 115, spd: 86, acc: 88, agi: 82, str: 83, awr: 79, sta: 87, inj: 89, juke: 72, breakTackle: 82, stiffArm: 78, elusiveness: 70, changeOfDirection: 80, ballCarrying: 80, bsv: 79, skinTone: 2, faceIdx: 12, hairIdx: 1, hairColor: 'black', tend: ['patient_runner', 'break_tackles'], potential: 81, contract: { totalValue: 4.3, incentiveCap: 4.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.5, annualBreakdown: [ { year: 2026, cash: 4.3 } ] }, awards: [] },

        // ── WIDE RECEIVERS (WR) ──────────────────────────────────────────────────────

        { num: 15, name: 'Reggie Valdez', pos: 'WR', ovr: 87, arch: 'Deep Threat', role: 'Franchise Primary Target', age: 24, birthday: '2002-06-03', college: 'Washington', height: 75, weight: 215, experience_years: 2, clutch_factor: 89, draftYear: 2024, draftTeam: 'CHI', draftRound: 1, draftPick: 9, spd: 93, acc: 92, agi: 91, str: 72, awr: 86, sta: 92, inj: 90, cat: 87, rte: 88, catchingTraffic: 85, spectacularCatch: 92, release: 84, jump: 93, juke: 82, breakTackle: 75, elusiveness: 84, changeOfDirection: 90, ballCarrying: 80, bsv: 78, skinTone: 2, faceIdx: 4, hairIdx: 3, hairColor: 'black', tend: ['deep_threat', 'contested_catch', 'loves_medium_shots'], potential: 93, contract: { totalValue: 19.2, incentiveCap: 19.2, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 19.2, annualBreakdown: [ { year: 2026, cash: 4.5 }, { year: 2027, cash: 5.2 } ] }, awards: [] },
        { num: 1, name: 'Zeus Thorne', pos: 'WR', ovr: 76, arch: 'Slot', role: 'Speed & Return Weapon', age: 23, birthday: '2002-11-20', college: 'LSU', height: 70, weight: 175, experience_years: 2, clutch_factor: 78, draftYear: 2024, draftTeam: 'CHI', draftRound: 5, draftPick: 144, spd: 94, acc: 95, agi: 93, str: 50, awr: 77, sta: 86, inj: 85, cat: 78, rte: 79, catchingTraffic: 68, spectacularCatch: 75, release: 78, jump: 82, juke: 86, elusiveness: 89, changeOfDirection: 92, ballCarrying: 72, bsv: 70, skinTone: 2, faceIdx: 2, hairIdx: 5, hairColor: 'black', tend: ['yac_threat', 'loves_short_shots'], potential: 82, contract: { totalValue: 4.1, incentiveCap: 4.3, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.3, annualBreakdown: [ { year: 2026, cash: 1.0 } ] }, awards: [] },
        { num: 3, name: 'Lucifer Reign', pos: 'WR', ovr: 82, arch: 'Route Technician', role: 'Elite Dynamic Option', age: 22, birthday: '2003-10-08', college: 'Missouri', height: 71, weight: 190, experience_years: 0, clutch_factor: 86, draftYear: 2026, draftTeam: 'CHI', draftRound: 1, draftPick: 12, spd: 91, acc: 93, agi: 94, str: 62, awr: 78, sta: 91, inj: 94, cat: 85, rte: 87, catchingTraffic: 80, spectacularCatch: 88, release: 82, jump: 86, juke: 88, elusiveness: 90, changeOfDirection: 93, ballCarrying: 78, bsv: 76, skinTone: 2, faceIdx: 5, hairIdx: 6, hairColor: 'black', tend: ['crisp_routes', 'yac_threat', 'loves_medium_shots'], potential: 94, contract: { totalValue: 15.8, incentiveCap: 16.5, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 15.8, annualBreakdown: [ { year: 2026, cash: 3.2 }, { year: 2027, cash: 3.8 }, { year: 2028, cash: 4.2 } ] }, awards: [] },
        { num: 81, name: 'Jaxson Wolf', pos: 'WR', ovr: 74, arch: 'Possession', role: 'Rotational Boundary Target', age: 24, birthday: '2001-09-15', college: 'Texas A&M', height: 74, weight: 210, experience_years: 1, clutch_factor: 72, draftYear: 2025, draftTeam: 'CHI', draftRound: 6, draftPick: 185, spd: 88, acc: 89, agi: 84, str: 72, awr: 73, sta: 84, inj: 89, cat: 77, rte: 74, catchingTraffic: 78, spectacularCatch: 76, release: 70, jump: 85, skinTone: 2, faceIdx: 15, hairIdx: 1, hairColor: 'black', tend: ['contested_catch', 'loves_medium_shots'], potential: 80, contract: { totalValue: 4.2, incentiveCap: 4.4, yearsRemaining: 3, expiryYear: 2029, noTradeClause: false, rollingGuarantee: 0.15, annualBreakdown: [ { year: 2026, cash: 1.02 } ] }, awards: [] },
        { num: 11, name: 'Kaelen Rigsby', pos: 'WR', ovr: 79, arch: 'Slot', role: 'Sub-Package Slot Threat', age: 31, birthday: '1994-08-08', college: 'Holy Cross', height: 68, weight: 180, experience_years: 8, clutch_factor: 84, draftYear: 2018, draftTeam: 'LA', draftRound: 7, draftPick: 248, spd: 90, acc: 92, agi: 91, str: 54, awr: 85, sta: 88, inj: 90, cat: 84, rte: 85, catchingTraffic: 76, release: 75, jump: 80, skinTone: 1, faceIdx: 7, hairIdx: 2, hairColor: 'black', tend: ['loves_short_shots', 'yac_threat'], potential: 79, contract: { totalValue: 12.0, incentiveCap: 13.5, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 4.5, annualBreakdown: [ { year: 2026, cash: 6.0 }, { year: 2027, cash: 6.0 } ] }, awards: [] },
      { num:80, name:'C. Kmet',        pos:'TE',  ovr:80, age: 25, experience_years: 3, arch:'Receiving',      spd:80, str:84, cat:86, rte:80, awr:84 },
      { num:75, name:'B. Jones',       pos:'LT',  ovr:78, age: 25, experience_years: 3, arch:'Pass Protector', str:84, awr:78 },
      { num:74, name:'T. Davis',       pos:'LG',  ovr:78, age: 25, experience_years: 3, arch:'Run Blocker',    str:88, awr:78 },
      { num:65, name:'C. Whitehair',   pos:'C',   ovr:80, age: 28, experience_years: 6, arch:'Pass Protector', str:80, awr:84 },
      { num:71, name:'M. Amegadjie',   pos:'RG',  ovr:74, age: 26, experience_years: 4, arch:'Run Blocker',    str:84, awr:74 },
      { num:78, name:'D. Wright',      pos:'RT',  ovr:74, age: 24, experience_years: 2, arch:'Pass Protector', str:84, awr:74 },
      { num:97, name:'A. Billings',    pos:'DT',  ovr:78, age: 28, experience_years: 6, arch:'Run Stopper',    str:90, tak:84, tend:['two_gap'] },
      { num:91, name:'G. Stewart',     pos:'DT',  ovr:74, age: 24, experience_years: 2, arch:'Pass Rusher',    str:84, psr:80 },
      { num:55, name:'M. Edwards',     pos:'LE',  ovr:84, age: 29, experience_years: 7, arch:'Pass Rusher',    spd:88, str:84, psr:88, tend:['edge_speed'] },
      { num:99, name:'D. Sweat',       pos:'RE',  ovr:84, age: 27, experience_years: 5, arch:'Pass Rusher',    spd:84, str:88, psr:88, awr:84, tend:['edge_speed','bull_rush'] },
      { num:54, name:'T.J. Edwards',   pos:'MLB', ovr:84, age: 26, experience_years: 4, arch:'Run Stopper',    spd:84, tak:88, awr:84, tend:['big_hitter'] },
      { num:44, name:'T. Brown',       pos:'OLB', ovr:74, age: 26, experience_years: 4, arch:'Hybrid',         spd:84, tak:80, cov:78 },
      { num:22, name:'J. Stevenson',   pos:'CB',  ovr:80, age: 25, experience_years: 3, arch:'Hybrid',         spd:88, cov:84, awr:80, tend:['press_man'] },
      { num:25, name:'K. Johnson',     pos:'CB',  ovr:74, age: 25, experience_years: 3, arch:'Hybrid',         spd:88, cov:78 },
      { num:39, name:'E. Jackson',     pos:'FS',  ovr:88, age: 27, experience_years: 5, arch:'Ball Hawk',      spd:88, cov:90, awr:88, tend:['jump_routes'] },
      { num:21, name:'K. Byard',       pos:'SS',  ovr:84, age: 26, experience_years: 4, arch:'Hybrid',         spd:84, tak:88, cov:84, awr:88, tend:['big_hitter','jump_routes'] },
      { num: 8, name:'C. Santos',      pos:'K',   ovr:80, age: 28, experience_years: 6, arch:'Accuracy',       str:84, awr:84 },
      { num: 6, name:'T. Gill',        pos:'P',   ovr:78, age: 30, experience_years: 8, arch:'Directional',    str:84, awr:78 },
    ],
  },
  DET: {
    abbr: 'DET', team: 'Detroit L',
    coaching: { hc: 'Donald Cameron', off: 'Balanced', def: 'Hybrid', fourthDownAggression: 96, tempo: 'Fast', notes: 'Most aggressive 4th-down team in the league; Gibson thunder-and-lightning', ocName: 'Mike Solari', dcName: 'Daronte Jones' },
    players: [
// ── QUARTERBACKS (QB) ────────────────────────────────────────────────────────
{ num: 16, name: 'Jason Garrison', pos: 'QB', ovr: 89, arch: 'Field General', role: 'Franchise Starter QB', age: 31, birthday: '1994-10-14', college: 'California', height: 76, weight: 217, experience_years: 10, clutch_factor: 90, draftYear: 2016, draftTeam: 'LA', draftRound: 1, draftPick: 1, spd: 72, acc: 74, agi: 70, str: 70, awr: 91, sta: 94, inj: 95, thp: 88, tha: 93, throwOnRun: 81, throwUnderPressure: 89, breakSack: 74, playAction: 92, juke: 50, breakTackle: 45, changeOfDirection: 72, playRecognition: 20, bsv: 72, skinTone: 0, faceIdx: 2, hairIdx: 1, hairColor: 'light_brown', tend: ['pocket_passer', 'quick_release', 'play_action'], potential: 89, contract: { totalValue: 212.0, incentiveCap: 212.0, yearsRemaining: 4, expiryYear: 2030, noTradeClause: true, rollingGuarantee: 170.0, annualBreakdown: [ { year: 2026, cash: 53.0 }, { year: 2027, cash: 53.0 }, { year: 2028, cash: 53.0 } ] }, awards: [ { icon: "🏆", label: "CONFERENCE CHAMPION", desc: "Led Team to Championship Game", year: 2023 } ] },
{ num: 10, name: 'Trevor Bridges', pos: 'QB', ovr: 75, arch: 'Veteran', role: 'Primary Backup QB', age: 33, birthday: '1992-11-10', college: 'Louisville', height: 74, weight: 215, experience_years: 11, clutch_factor: 84, draftYear: 2014, draftTeam: 'MIN', draftRound: 1, draftPick: 32, spd: 73, acc: 76, agi: 74, str: 65, awr: 82, sta: 85, inj: 80, thp: 84, tha: 83, throwOnRun: 76, throwUnderPressure: 80, breakSack: 68, playAction: 82, skinTone: 2, faceIdx: 4, hairIdx: 2, hairColor: 'black', tend: ['pocket_passer', 'safe_decisions', 'check_down'], potential: 75, contract: { totalValue: 3.5, incentiveCap: 4.2, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.5, annualBreakdown: [ { year: 2026, cash: 3.5 } ] }, awards: [] },
{ num: 12, name: 'Lucas Avery', pos: 'QB', ovr: 71, arch: 'Mobile Passer', role: 'Rookie Prospect Depth', age: 22, birthday: '2003-10-22', college: 'Illinois', height: 74, weight: 208, experience_years: 0, clutch_factor: 72, draftYear: 2026, draftTeam: 'DET', draftRound: 5, draftPick: 154, spd: 84, acc: 86, agi: 80, str: 62, awr: 68, sta: 84, inj: 88, thp: 86, tha: 76, throwOnRun: 82, throwUnderPressure: 72, breakSack: 78, playAction: 76, skinTone: 0, faceIdx: 6, hairIdx: 1, hairColor: 'brown', tend: ['scramble_often', 'escape_pressure', 'rpo_run'], potential: 84, contract: { totalValue: 4.2, incentiveCap: 4.4, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.18, annualBreakdown: [ { year: 2026, cash: 1.02 }, { year: 2027, cash: 1.04 } ] }, awards: [] },

// ── RUNNING BACKS (RB) ───────────────────────────────────────────────────────
{ num: 0, name: 'Julian Gibson', pos: 'RB', ovr: 88, arch: 'Elusive Speedster', role: 'Dynamic Playmaker', age: 24, birthday: '2002-03-20', college: 'Alabama', height: 69, weight: 200, experience_years: 3, clutch_factor: 89, draftYear: 2023, draftTeam: 'DET', draftRound: 1, draftPick: 12, spd: 94, acc: 93, agi: 92, str: 72, awr: 84, sta: 90, inj: 88, cat: 85, rte: 80, catchingTraffic: 72, juke: 91, breakTackle: 70, elusiveness: 92, changeOfDirection: 91, ballCarrying: 82, bsv: 80, skinTone: 2, faceIdx: 3, hairIdx: 4, hairColor: 'black', tend: ['home_run_hitter', 'pass_catcher', 'cutback'], potential: 93, contract: { totalValue: 17.8, incentiveCap: 17.8, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 17.8, annualBreakdown: [ { year: 2026, cash: 4.45 } ] }, awards: [] },
{ num: 11, name: 'Ian Palmer', pos: 'RB', ovr: 86, arch: 'Power', role: 'Starting Heavy Back', age: 27, birthday: '1999-10-11', college: 'Rutgers', height: 70, weight: 216, experience_years: 4, clutch_factor: 91, draftYear: 2022, draftTeam: 'KC', draftRound: 7, draftPick: 251, spd: 90, acc: 92, agi: 86, str: 85, awr: 85, sta: 91, inj: 90, juke: 76, breakTackle: 91, stiffArm: 86, elusiveness: 74, changeOfDirection: 84, ballCarrying: 88, bsv: 86, skinTone: 2, faceIdx: 7, hairIdx: 2, hairColor: 'black', tend: ['break_tackles', 'patient_runner'], potential: 87, contract: { totalValue: 32.0, incentiveCap: 34.5, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 16.0, annualBreakdown: [ { year: 2026, cash: 7.5 }, { year: 2027, cash: 8.5 } ] }, awards: [ { icon: "🏆", label: "WORLD CHAMPION x2", desc: "Super Bowl Championship Legacy", year: 2024 } ] },
{ num: 33, name: 'Silas Vance', pos: 'RB', ovr: 74, arch: 'Workhorse', role: 'Rotational Roster Depth', age: 24, birthday: '2001-10-29', college: 'Utah', height: 72, weight: 213, experience_years: 2, clutch_factor: 75, draftYear: 2024, draftTeam: 'DET', draftRound: 4, draftPick: 132, spd: 87, acc: 88, agi: 84, str: 80, awr: 74, sta: 86, inj: 88, juke: 74, breakTackle: 78, elusiveness: 72, changeOfDirection: 82, ballCarrying: 78, bsv: 76, skinTone: 1, faceIdx: 4, hairIdx: 1, hairColor: 'black', tend: ['patient_runner', 'break_tackles'], potential: 81, contract: { totalValue: 4.3, incentiveCap: 4.6, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.6, annualBreakdown: [ { year: 2026, cash: 1.05 }, { year: 2027, cash: 1.15 } ] }, awards: [] },

// ── WIDE RECEIVERS (WR) ──────────────────────────────────────────────────────

{ num: 14, name: 'Anubis Knight', pos: 'WR', ovr: 94, arch: 'Route Technician', role: 'Franchise Elite WR', age: 26, birthday: '1999-10-24', college: 'USC', height: 72, weight: 197, experience_years: 5, clutch_factor: 96, draftYear: 2021, draftTeam: 'DET', draftRound: 4, draftPick: 112, spd: 91, acc: 93, agi: 95, str: 68, awr: 95, sta: 94, inj: 94, cat: 95, rte: 97, catchingTraffic: 92, spectacularCatch: 90, release: 91, jump: 88, juke: 90, elusiveness: 91, changeOfDirection: 95, ballCarrying: 86, bsv: 84, skinTone: 1, faceIdx: 3, hairIdx: 6, hairColor: 'brown', tend: ['crisp_routes', 'yac_threat', 'loves_medium_shots'], potential: 95, contract: { totalValue: 120.0, incentiveCap: 120.0, yearsRemaining: 4, expiryYear: 2030, noTradeClause: true, rollingGuarantee: 77.0, annualBreakdown: [ { year: 2026, cash: 28.0 }, { year: 2027, cash: 30.0 }, { year: 2028, cash: 31.0 } ] }, awards: [ { icon: "🏆", label: "ALL-IRON SELECTION", desc: "First-Team All-Pro Pass Catcher", year: 2024 } ] },
{ num: 9, name: 'Gavin Drake', pos: 'WR', ovr: 80, arch: 'Slot', role: 'Starting Inside Target', age: 28, birthday: '1998-05-20', college: 'Wake Forest', height: 67, weight: 175, experience_years: 5, clutch_factor: 82, draftYear: 2021, draftTeam: 'ARI', draftRound: 7, draftPick: 247, spd: 89, acc: 92, agi: 93, str: 52, awr: 83, sta: 88, inj: 85, cat: 85, rte: 86, catchingTraffic: 78, spectacularCatch: 74, release: 78, jump: 80, juke: 88, elusiveness: 89, changeOfDirection: 92, ballCarrying: 76, bsv: 74, skinTone: 2, faceIdx: 8, hairIdx: 2, hairColor: 'black', tend: ['loves_short_shots', 'yac_threat'], potential: 81, contract: { totalValue: 4.5, incentiveCap: 5.2, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.5, annualBreakdown: [ { year: 2026, cash: 4.5 } ] }, awards: [] },
{ num: 1, name: 'Jameson West', pos: 'WR', ovr: 83, arch: 'Deep Threat', role: 'Starting Speed Target', age: 25, birthday: '2001-03-26', college: 'Alabama', height: 74, weight: 180, experience_years: 4, clutch_factor: 85, draftYear: 2022, draftTeam: 'DET', draftRound: 1, draftPick: 12, spd: 96, acc: 95, agi: 91, str: 58, awr: 81, sta: 90, inj: 84, cat: 80, rte: 81, catchingTraffic: 72, spectacularCatch: 88, release: 84, jump: 86, juke: 84, elusiveness: 91, changeOfDirection: 90, ballCarrying: 74, bsv: 72, skinTone: 2, faceIdx: 5, hairIdx: 4, hairColor: 'black', tend: ['deep_threat', 'loves_deep_shots', 'yac_threat'], potential: 88, contract: { totalValue: 17.4, incentiveCap: 17.4, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 17.4, annualBreakdown: [ { year: 2026, cash: 4.35 } ] }, awards: [] },
{ num: 82, name: 'Dorian Love', pos: 'WR', ovr: 74, arch: 'Slot', role: 'Rookie Receiver Prospect', age: 22, birthday: '2004-02-11', college: 'Georgia', height: 70, weight: 187, experience_years: 0, clutch_factor: 74, draftYear: 2026, draftTeam: 'DET', draftRound: 3, draftPick: 92, spd: 90, acc: 92, agi: 90, str: 54, awr: 72, sta: 86, inj: 90, cat: 79, rte: 78, catchingTraffic: 72, spectacularCatch: 76, release: 73, jump: 82, skinTone: 2, faceIdx: 12, hairIdx: 1, hairColor: 'black', tend: ['loves_short_shots', 'crisp_routes'], potential: 85, contract: { totalValue: 5.1, incentiveCap: 5.4, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 1.15, annualBreakdown: [ { year: 2026, cash: 1.1 }, { year: 2027, cash: 1.2 } ] }, awards: [] },
{ num: 85, name: 'Isaac Taggart', pos: 'WR', ovr: 70, arch: 'Possession', role: 'Reserve Roster Depth', age: 24, birthday: '2002-05-18', college: 'Arkansas', height: 76, weight: 215, experience_years: 1, clutch_factor: 68, draftYear: 2025, draftTeam: 'DET', draftRound: 7, draftPick: 242, spd: 85, acc: 86, agi: 80, str: 72, awr: 68, sta: 82, inj: 88, cat: 76, rte: 70, catchingTraffic: 78, spectacularCatch: 74, release: 68, jump: 86, skinTone: 0, faceIdx: 15, hairIdx: 2, hairColor: 'brown', tend: ['contested_catch', 'loves_medium_shots'], potential: 76, contract: { totalValue: 1.05, incentiveCap: 1.15, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.05, annualBreakdown: [ { year: 2026, cash: 0.52 }, { year: 2027, cash: 0.53 } ] }, awards: [] },

// ── TIGHT ENDS (TE) ──────────────────────────────────────────────────────────
      { num: 87, name: 'Sterling Porter', pos: 'TE', ovr: 89, arch: 'Receiving', role: 'Franchise Elite Tight End', age: 25, birthday: '2001-05-14', college: 'Iowa', height: 75, weight: 245, experience_years: 3, clutch_factor: 92, draftYear: 2023, draftTeam: 'DET', draftRound: 2, draftPick: 34, spd: 84, acc: 88, agi: 86, str: 80, awr: 89, sta: 92, inj: 90, cat: 89, rte: 87, catchingTraffic: 88, spectacularCatch: 84, release: 78, jump: 88, juke: 74, breakTackle: 72, elusiveness: 72, changeOfDirection: 85, ballCarrying: 81, bsv: 80, blk: 76, leadBlocking: 70, impactBlocking: 75, pbp: 68, rbp: 72, skinTone: 0, faceIdx: 1, hairIdx: 2, hairColor: 'brown', tend: ['Vertical_Threat', 'yac_threat', 'loves_medium_shots'], potential: 94, contract: { totalValue: 13.8, incentiveCap: 13.8, yearsRemaining: 1, expiryYear: 2027, noTradeClause: true, rollingGuarantee: 13.8, annualBreakdown: [ { year: 2026, cash: 3.45 } ] }, awards: [ { icon: "🏟️", label: "ALL-CONFERENCE SELECTION", desc: "Elite Pro Bowl Target Record", year: 2024 } ] },
      { num: 83, name: 'Cedric Wilson', pos: 'TE', ovr: 76, arch: 'Vertical', role: 'Rotational Tight End Asset', age: 30, birthday: '1995-11-20', college: 'Boise State', height: 74, weight: 200, experience_years: 7, clutch_factor: 79, draftYear: 2018, draftTeam: 'MIA', draftRound: 6, draftPick: 209, spd: 85, acc: 86, agi: 83, str: 68, awr: 82, sta: 86, inj: 84, cat: 80, rte: 78, catchingTraffic: 74, spectacularCatch: 75, release: 72, jump: 82, blk: 64, leadBlocking: 58, impactBlocking: 62, skinTone: 2, faceIdx: 11, hairIdx: 1, hairColor: 'black', tend: ['loves_medium_shots', 'Vertical_Threat'], potential: 76, contract: { totalValue: 12.75, incentiveCap: 14.0, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 4.2, annualBreakdown: [ { year: 2026, cash: 5.75 } ] }, awards: [] },
// ── LEFT TACKLES (LT) ────────────────────────────────────────────────────────
{ num: 58, name: 'Tavita Maiva', pos: 'LT', ovr: 96, arch: 'Athletic', role: 'Franchise Left Tackle', age: 25, birthday: '2000-10-09', college: 'Oregon', height: 77, weight: 335, experience_years: 5, clutch_factor: 94, draftYear: 2021, draftTeam: 'DET', draftRound: 1, draftPick: 7, spd: 74, acc: 81, agi: 78, str: 96, awr: 95, sta: 95, inj: 96, blk: 96, leadBlocking: 94, impactBlocking: 97, pbp: 94, rbp: 98, pbf: 92, rbf: 96, potential: 97, contract: { totalValue: 112.0, incentiveCap: 115.0, yearsRemaining: 4, expiryYear: 2030, noTradeClause: true, rollingGuarantee: 85.0, annualBreakdown: [ { year: 2026, cash: 24.1 }, { year: 2027, cash: 26.5 }, { year: 2028, cash: 28.0 } ] }, awards: [ { icon: "🏆", label: "ALL-IRON SELECTION", desc: "First-Team All-Pro Tackle", year: 2024 } ] },
{ num: 75, name: 'Gavin Manu', pos: 'LT', ovr: 71, arch: 'Run Blocker', role: 'Backup Tackle Depth', age: 25, birthday: '2001-01-20', college: 'British Columbia', height: 80, weight: 352, experience_years: 2, clutch_factor: 70, draftYear: 2024, draftTeam: 'DET', draftRound: 4, draftPick: 126, spd: 68, acc: 74, agi: 70, str: 91, awr: 70, sta: 85, inj: 88, blk: 73, leadBlocking: 75, impactBlocking: 78, pbp: 68, rbp: 76, pbf: 65, rbf: 74, potential: 82, contract: { totalValue: 4.4, incentiveCap: 4.7, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.45, annualBreakdown: [ { year: 2026, cash: 1.05 }, { year: 2027, cash: 1.15 } ] }, awards: [] },

// ── LEFT GUARDS (LG) ────────────────────────────────────────────────────────

{ num: 73, name: 'Christopher Mahogany', pos: 'LG', ovr: 77, arch: 'Run Blocker', role: 'Starting Left Guard', age: 25, birthday: '2000-10-11', college: 'Boston College', height: 75, weight: 322, experience_years: 2, clutch_factor: 76, draftYear: 2024, draftTeam: 'DET', draftRound: 6, draftPick: 210, spd: 63, acc: 70, agi: 68, str: 90, awr: 79, sta: 88, inj: 86, blk: 78, leadBlocking: 82, impactBlocking: 84, pbp: 75, rbp: 82, pbf: 72, rbf: 80, potential: 84, contract: { totalValue: 4.1, incentiveCap: 4.3, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.18, annualBreakdown: [ { year: 2026, cash: 0.98 }, { year: 2027, cash: 1.02 } ] }, awards: [] },
{ num: 70, name: 'Julian Scruggs', pos: 'LG', ovr: 81, arch: 'Pass Protector', role: 'Interior Swing Starter', age: 25, birthday: '2000-02-09', college: 'Penn State', height: 75, weight: 310, experience_years: 4, clutch_factor: 82, draftYear: 2023, draftTeam: 'HOU', draftRound: 2, draftPick: 62, spd: 65, acc: 71, agi: 72, str: 88, awr: 85, sta: 91, inj: 90, blk: 82, leadBlocking: 80, impactBlocking: 81, pbp: 85, rbp: 80, pbf: 84, rbf: 78, potential: 86, contract: { totalValue: 5.2, incentiveCap: 5.6, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.8, annualBreakdown: [ { year: 2026, cash: 1.4 } ] }, awards: [] },

// ── CENTERS (C) ──────────────────────────────────────────────────────────────

{ num: 63, name: 'Carter Mays', pos: 'C', ovr: 76, arch: 'Athletic', role: 'Starting Center', age: 25, birthday: '2001-02-08', college: 'Tennessee', height: 77, weight: 310, experience_years: 6, clutch_factor: 78, draftYear: 2020, draftTeam: 'CAR', draftRound: 6, draftPick: 212, spd: 64, acc: 71, agi: 72, str: 86, awr: 82, sta: 90, inj: 84, blk: 77, leadBlocking: 79, impactBlocking: 76, pbp: 75, rbp: 78, pbf: 76, rbf: 75, potential: 78, contract: { totalValue: 4.8, incentiveCap: 5.2, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.6, annualBreakdown: [ { year: 2026, cash: 1.2 }, { year: 2027, cash: 1.3 } ] }, awards: [] },
{ num: 65, name: 'Marcus Niese', pos: 'C', ovr: 72, arch: 'Run Blocker', role: 'Interior Line Backup', age: 28, birthday: '1998-05-14', college: 'Temple', height: 76, weight: 315, experience_years: 3, clutch_factor: 72, draftYear: 2023, draftTeam: 'DET', draftRound: 7, draftPick: 244, spd: 58, acc: 64, agi: 62, str: 85, awr: 75, sta: 85, inj: 88, blk: 73, leadBlocking: 74, impactBlocking: 72, pbp: 68, rbp: 75, pbf: 66, rbf: 72, potential: 74, contract: { totalValue: 2.1, incentiveCap: 2.3, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.1, annualBreakdown: [ { year: 2026, cash: 1.05 } ] }, awards: [] },

// ── RIGHT GUARDS (RG) ────────────────────────────────────────────────────────

{ num: 66, name: 'Trenton Ratledge', pos: 'RG', ovr: 79, arch: 'Run Blocker', role: 'Starting Right Guard', age: 23, birthday: '2002-12-14', college: 'Georgia', height: 78, weight: 315, experience_years: 0, clutch_factor: 83, draftYear: 2026, draftTeam: 'DET', draftRound: 2, draftPick: 61, spd: 67, acc: 75, agi: 72, str: 91, awr: 76, sta: 92, inj: 94, blk: 80, leadBlocking: 84, impactBlocking: 85, pbp: 76, rbp: 82, pbf: 74, rbf: 81, potential: 90, contract: { totalValue: 5.4, incentiveCap: 5.8, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 1.35, annualBreakdown: [ { year: 2026, cash: 1.15 }, { year: 2027, cash: 1.25 }, { year: 2028, cash: 1.4 } ] }, awards: [] },
{ num: 74, name: 'Caleb Sorsdal', pos: 'RG', ovr: 74, arch: 'Athletic', role: 'Interior Guard Reserve', age: 25, birthday: '2001-03-01', college: 'William & Mary', height: 78, weight: 305, experience_years: 3, clutch_factor: 73, draftYear: 2023, draftTeam: 'DET', draftRound: 5, draftPick: 152, spd: 64, acc: 70, agi: 69, str: 86, awr: 78, sta: 87, inj: 90, blk: 75, leadBlocking: 76, impactBlocking: 74, pbp: 72, rbp: 76, pbf: 71, rbf: 73, potential: 78, contract: { totalValue: 4.3, incentiveCap: 4.6, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.3, annualBreakdown: [ { year: 2026, cash: 1.1 } ] }, awards: [] },

// ── RIGHT TACKLES (RT) ────────────────────────────────────────────────────────

{ num: 77, name: 'Blake Miller', pos: 'RT', ovr: 80, arch: 'Run Blocker', role: 'Starting Right Tackle', age: 22, birthday: '2004-02-24', college: 'Clemson', height: 78, weight: 315, experience_years: 0, clutch_factor: 80, draftYear: 2026, draftTeam: 'DET', draftRound: 1, draftPick: 29, spd: 66, acc: 73, agi: 71, str: 90, awr: 74, sta: 90, inj: 95, blk: 82, leadBlocking: 84, impactBlocking: 85, pbp: 78, rbp: 84, pbf: 76, rbf: 81, potential: 92, contract: { totalValue: 13.2, incentiveCap: 14.0, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 13.2, annualBreakdown: [ { year: 2026, cash: 2.6 }, { year: 2027, cash: 3.1 }, { year: 2028, cash: 3.5 } ] }, awards: [] },
{ num: 72, name: 'Lucas Borom', pos: 'RT', ovr: 75, arch: 'Pass Protector', role: 'Swing Tackle Depth', age: 27, birthday: '1999-04-12', college: 'Missouri', height: 77, weight: 322, experience_years: 5, clutch_factor: 76, draftYear: 2021, draftTeam: 'CHI', draftRound: 5, draftPick: 151, spd: 61, acc: 68, agi: 66, str: 88, awr: 82, sta: 86, inj: 84, blk: 76, leadBlocking: 71, impactBlocking: 73, pbp: 79, rbp: 74, pbf: 78, rbf: 72, potential: 76, contract: { totalValue: 4.2, incentiveCap: 4.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.5, annualBreakdown: [ { year: 2026, cash: 4.2 } ] }, awards: [] },

// ── DEFENSIVE LINE (LDE / DT / RDE) ─────────────────────────────────────────

{ num: 97, name: 'Austin Hunter', pos: 'LE', ovr: 95, arch: 'Pass Rusher', role: 'Franchise Elite Edge', age: 25, birthday: '2000-08-09', college: 'Michigan', height: 79, weight: 268, experience_years: 4, clutch_factor: 93, draftYear: 2022, draftTeam: 'DET', draftRound: 1, draftPick: 2, spd: 87, acc: 92, agi: 88, str: 86, awr: 92, sta: 94, inj: 90, playRecognition: 93, tak: 84, psr: 96, cov: 35, hitPower: 83, zoneCoverage: 25, manCoverage: 18, press: 10, potential: 97, contract: { totalValue: 35.7, incentiveCap: 35.7, yearsRemaining: 1, expiryYear: 2027, noTradeClause: true, rollingGuarantee: 35.7, annualBreakdown: [ { year: 2026, cash: 14.5 } ] }, awards: [ { icon: "🏆", label: "ALL-IRON SELECTION", desc: "First-Team All-Pro Def", year: 2024 } ] },
{ num: 92, name: 'Tyson Lacy', pos: 'LE', ovr: 76, arch: 'Situational Rusher', role: 'Edge Defender Depth', age: 25, birthday: '2000-11-10', college: 'Oklahoma State', height: 76, weight: 285, experience_years: 3, clutch_factor: 74, draftYear: 2023, draftTeam: 'JAX', draftRound: 4, draftPick: 130, spd: 76, acc: 81, agi: 77, str: 84, awr: 77, sta: 84, inj: 88, playRecognition: 74, tak: 73, psr: 75, hitPower: 76, potential: 81, contract: { totalValue: 4.1, incentiveCap: 4.4, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.5, annualBreakdown: [ { year: 2026, cash: 1.1 } ] }, awards: [] },

{ num: 54, name: 'Allen Mack', pos: 'DT', ovr: 87, arch: 'Run Wall', role: 'Franchise Interior Anchor', age: 26, birthday: '2000-04-22', college: 'NC State', height: 74, weight: 315, experience_years: 5, clutch_factor: 86, draftYear: 2021, draftTeam: 'DET', draftRound: 3, draftPick: 72, spd: 71, acc: 82, agi: 74, str: 93, awr: 88, sta: 90, inj: 91, playRecognition: 89, tak: 86, psr: 84, cov: 22, hitPower: 85, zoneCoverage: 18, manCoverage: 10, press: 5, potential: 91, contract: { totalValue: 97.0, incentiveCap: 100.0, yearsRemaining: 4, expiryYear: 2030, noTradeClause: true, rollingGuarantee: 42.3, annualBreakdown: [ { year: 2026, cash: 15.0 }, { year: 2027, cash: 16.0 }, { year: 2028, cash: 18.0 } ] }, awards: [ { icon: "🏟️", label: "PRO BOWL TARGET", desc: "Elite Defensive Interior Leader", year: 2024 } ] },
{ num: 91, name: 'Tyson Weaver', pos: 'DT', ovr: 79, arch: 'Nose Tackle', role: 'Starting Defensive Tackle', age: 22, birthday: '2003-12-14', college: 'Ohio State', height: 75, weight: 320, experience_years: 0, clutch_factor: 78, draftYear: 2026, draftTeam: 'DET', draftRound: 2, draftPick: 52, spd: 65, acc: 75, agi: 68, str: 91, awr: 72, sta: 87, inj: 93, playRecognition: 74, tak: 78, psr: 76, hitPower: 81, potential: 90, contract: { totalValue: 5.6, incentiveCap: 6.0, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 1.35, annualBreakdown: [ { year: 2026, cash: 1.1 }, { year: 2027, cash: 1.25 } ] }, awards: [] },
{ num: 94, name: 'Lucas Owens', pos: 'DT', ovr: 78, arch: 'Interior Penetrator', role: 'Interior Line Rotation', age: 28, birthday: '1998-06-17', college: 'Washington', height: 75, weight: 292, experience_years: 5, clutch_factor: 75, draftYear: 2021, draftTeam: 'DET', draftRound: 2, draftPick: 41, spd: 73, acc: 81, agi: 74, str: 88, awr: 79, sta: 84, inj: 78, playRecognition: 77, tak: 74, psr: 79, hitPower: 76, potential: 81, contract: { totalValue: 4.3, incentiveCap: 4.6, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.8, annualBreakdown: [ { year: 2026, cash: 1.35 } ] }, awards: [] },
{ num: 98, name: 'Jordan Tucker', pos: 'DT', ovr: 73, arch: 'Run Wall', role: 'Interior Line Backup', age: 26, birthday: '1999-09-21', college: 'USC', height: 74, weight: 305, experience_years: 4, clutch_factor: 70, draftYear: 2021, draftTeam: 'JAX', draftRound: 4, draftPick: 106, spd: 62, acc: 70, agi: 65, str: 87, awr: 73, sta: 82, inj: 86, playRecognition: 71, tak: 73, psr: 68, hitPower: 75, potential: 75, contract: { totalValue: 1.2, incentiveCap: 1.4, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.1, annualBreakdown: [ { year: 2026, cash: 1.2 } ] }, awards: [] },

{ num: 90, name: 'Darren Wyatt', pos: 'RE', ovr: 81, arch: 'Pass Rusher', role: 'Starting Edge Defender', age: 27, birthday: '1998-10-31', college: 'South Carolina', height: 77, weight: 258, experience_years: 6, clutch_factor: 83, draftYear: 2020, draftTeam: 'MIN', draftRound: 4, draftPick: 117, spd: 83, acc: 88, agi: 82, str: 82, awr: 82, sta: 87, inj: 86, playRecognition: 81, tak: 76, psr: 82, cov: 35, hitPower: 78, potential: 83, contract: { totalValue: 12.5, incentiveCap: 14.5, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 4.5, annualBreakdown: [ { year: 2026, cash: 5.5 }, { year: 2027, cash: 6.5 } ] }, awards: [] },
{ num: 44, name: 'Dorian Moore', pos: 'RE', ovr: 75, arch: 'Speed Rusher', role: 'Edge Defender Depth', age: 23, birthday: '2002-12-05', college: 'Michigan', height: 75, weight: 256, experience_years: 2, clutch_factor: 76, draftYear: 2024, draftTeam: 'BAL', draftRound: 3, draftPick: 86, spd: 85, acc: 89, agi: 83, str: 78, awr: 72, sta: 86, inj: 90, playRecognition: 74, tak: 72, psr: 76, hitPower: 76, potential: 85, contract: { totalValue: 4.8, incentiveCap: 5.1, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.8, annualBreakdown: [ { year: 2026, cash: 1.1 }, { year: 2027, cash: 1.2 } ] }, awards: [] },

// ── LINEBACKERS (MLB / OLB) ──────────────────────────────────────────────────

{ num: 46, name: 'Jack Crawford', pos: 'MLB', ovr: 85, arch: 'Field General', role: 'Starting Middle Linebacker', age: 24, birthday: '2001-08-22', college: 'Iowa', height: 77, weight: 243, experience_years: 3, clutch_factor: 88, draftYear: 2023, draftTeam: 'DET', draftRound: 1, draftPick: 18, spd: 85, acc: 88, agi: 86, str: 80, awr: 86, sta: 92, inj: 92, playRecognition: 88, tak: 87, psr: 74, cov: 80, hitPower: 84, zoneCoverage: 81, manCoverage: 70, press: 45, potential: 92, contract: { totalValue: 14.7, incentiveCap: 14.7, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 14.7, annualBreakdown: [ { year: 2026, cash: 3.6 } ] }, awards: [] },
{ num: 49, name: 'Joseph Baker', pos: 'MLB', ovr: 71, arch: 'Run-Stuffing LB', role: 'Linebacker Depth', age: 28, birthday: '1998-02-26', college: 'Michigan State', height: 74, weight: 240, experience_years: 6, clutch_factor: 72, draftYear: 2020, draftTeam: 'DEN', draftRound: 7, draftPick: 252, spd: 80, acc: 82, agi: 79, str: 81, awr: 74, sta: 84, inj: 85, playRecognition: 74, tak: 75, psr: 61, cov: 60, hitPower: 76, potential: 73, contract: { totalValue: 1.1, incentiveCap: 1.2, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.1, annualBreakdown: [ { year: 2026, cash: 1.1 } ] }, awards: [] },

{ num: 55, name: 'Derrick Barnes', pos: 'OLB', ovr: 81, arch: 'Run-Stuffing LB', role: 'Starting Weakside LB', age: 26, birthday: '1999-05-29', college: 'Purdue', height: 73, weight: 238, experience_years: 5, clutch_factor: 82, draftYear: 2021, draftTeam: 'DET', draftRound: 4, draftPick: 113, spd: 84, acc: 86, agi: 83, str: 82, awr: 81, sta: 89, inj: 88, playRecognition: 81, tak: 83, psr: 72, cov: 70, hitPower: 83, zoneCoverage: 72, manCoverage: 64, press: 35, potential: 84, contract: { totalValue: 4.4, incentiveCap: 4.7, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.1, annualBreakdown: [ { year: 2026, cash: 1.35 } ] }, awards: [] },
{ num: 32, name: 'Damone Clark', pos: 'OLB', ovr: 78, arch: 'Run Stuffer', role: 'Linebacker Depth Rotation', age: 26, birthday: '2000-06-28', college: 'LSU', height: 75, weight: 240, experience_years: 4, clutch_factor: 78, draftYear: 2022, draftTeam: 'DAL', draftRound: 5, draftPick: 176, spd: 85, acc: 87, agi: 82, str: 79, awr: 77, sta: 87, inj: 85, playRecognition: 78, tak: 80, psr: 68, cov: 68, hitPower: 81, zoneCoverage: 70, manCoverage: 58, press: 30, potential: 81, contract: { totalValue: 4.2, incentiveCap: 4.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.35, annualBreakdown: [ { year: 2026, cash: 1.1 } ] }, awards: [] },

{ num: 45, name: 'Marcus Rodriguez', pos: 'OLB', ovr: 77, arch: 'Coverage LB', role: 'Starting Strongside LB', age: 26, birthday: '1999-08-05', college: 'Oklahoma State', height: 71, weight: 230, experience_years: 4, clutch_factor: 80, draftYear: 2022, draftTeam: 'DET', draftRound: 6, draftPick: 188, spd: 83, acc: 85, agi: 84, str: 75, awr: 79, sta: 86, inj: 88, playRecognition: 80, tak: 77, psr: 64, cov: 75, hitPower: 74, zoneCoverage: 75, manCoverage: 66, press: 40, potential: 79, contract: { totalValue: 3.8, incentiveCap: 4.1, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.2, annualBreakdown: [ { year: 2026, cash: 1.05 } ] }, awards: [] },
{ num: 51, name: 'James Rolder', pos: 'OLB', ovr: 70, arch: 'Run-Stuffing LB', role: 'Linebacker Depth', age: 22, birthday: '2003-11-15', college: 'Michigan', height: 74, weight: 233, experience_years: 0, clutch_factor: 68, draftYear: 2026, draftTeam: 'DET', draftRound: 6, draftPick: 198, spd: 80, acc: 83, agi: 78, str: 79, awr: 66, sta: 83, inj: 91, playRecognition: 66, tak: 71, psr: 60, cov: 56, hitPower: 76, potential: 83, contract: { totalValue: 4.1, incentiveCap: 4.3, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 0.15, annualBreakdown: [ { year: 2026, cash: 0.95 }, { year: 2027, cash: 1.0 } ] }, awards: [] },   
// ── CORNERBACKS (CB) ─────────────────────────────────────────────────────────

{ num: 4, name: 'Darnell Rigsby', pos: 'CB', ovr: 86, arch: 'Shutdown Corner', role: 'Starting Boundary Corner', age: 29, birthday: '1996-11-11', college: 'Kansas State', height: 69, weight: 188, experience_years: 8, clutch_factor: 88, draftYear: 2018, draftTeam: 'SF', draftRound: 5, draftPick: 142, spd: 91, acc: 92, agi: 92, str: 62, awr: 88, sta: 92, inj: 90, cat: 75, rte: 32, changeOfDirection: 92, playRecognition: 89, bsv: 70, tak: 68, psr: 10, cov: 87, hitPower: 60, zoneCoverage: 85, manCoverage: 88, press: 86, potential: 86, contract: { totalValue: 33.0, incentiveCap: 35.5, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 16.5, annualBreakdown: [ { year: 2026, cash: 10.5 }, { year: 2027, cash: 11.0 } ] }, awards: [] },
{ num: 21, name: 'Ryan Young', pos: 'CB', ovr: 77, arch: 'Press Man', role: 'Starting Boundary Corner', age: 30, birthday: '1996-05-23', college: 'Temple', height: 72, weight: 192, experience_years: 7, clutch_factor: 76, draftYear: 2019, draftTeam: 'IND', draftRound: 2, draftPick: 34, spd: 89, acc: 90, agi: 88, str: 68, awr: 81, sta: 87, inj: 84, cat: 70, rte: 28, changeOfDirection: 87, playRecognition: 80, bsv: 66, tak: 64, psr: 10, cov: 77, hitPower: 63, zoneCoverage: 72, manCoverage: 79, press: 84, potential: 77, contract: { totalValue: 6.0, incentiveCap: 6.5, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 2.0, annualBreakdown: [ { year: 2026, cash: 3.2 } ] }, awards: [] },
{ num: 24, name: 'Kyler Armstrong', pos: 'CB', ovr: 75, arch: 'Man Coverage Corner', role: 'Nickel CB Rotation', age: 21, birthday: '2004-10-15', college: 'Oregon State', height: 70, weight: 182, experience_years: 0, clutch_factor: 74, draftYear: 2026, draftTeam: 'DET', draftRound: 3, draftPick: 92, spd: 92, acc: 93, agi: 91, str: 60, awr: 71, sta: 89, inj: 91, cat: 72, rte: 30, changeOfDirection: 90, playRecognition: 70, bsv: 65, tak: 62, psr: 10, cov: 75, hitPower: 55, zoneCoverage: 71, manCoverage: 77, press: 76, potential: 87, contract: { totalValue: 5.2, incentiveCap: 5.5, yearsRemaining: 4, expiryYear: 2030, noTradeClause: false, rollingGuarantee: 1.2, annualBreakdown: [ { year: 2026, cash: 1.1 }, { year: 2027, cash: 1.2 } ] }, awards: [] },
{ num: 35, name: 'Nolan Winters', pos: 'CB', ovr: 71, arch: 'Zone Specialist', role: 'Cornerback Depth', age: 25, birthday: '2000-11-28', college: 'Saginaw Valley State', height: 73, weight: 197, experience_years: 2, clutch_factor: 68, draftYear: 2024, draftTeam: 'DET', draftRound: 7, draftPick: 245, spd: 90, acc: 90, agi: 86, str: 62, awr: 72, sta: 84, inj: 86, cat: 65, changeOfDirection: 86, playRecognition: 71, bsv: 64, tak: 60, cov: 71, zoneCoverage: 74, manCoverage: 67, press: 65, potential: 75, contract: { totalValue: 1.8, incentiveCap: 2.1, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.1, annualBreakdown: [ { year: 2026, cash: 0.85 } ] }, awards: [] },
{ num: 2, name: 'Reece Miller', pos: 'CB', ovr: 82, arch: 'Man Coverage Corner', role: 'Starting Slot Nickel', age: 26, birthday: '2000-01-25', college: 'Auburn', height: 71, weight: 190, experience_years: 4, clutch_factor: 83, draftYear: 2022, draftTeam: 'TEN', draftRound: 2, draftPick: 35, spd: 90, acc: 91, agi: 91, str: 64, awr: 83, sta: 91, inj: 89, cat: 76, rte: 34, changeOfDirection: 91, playRecognition: 83, bsv: 68, tak: 65, psr: 10, cov: 82, hitPower: 58, zoneCoverage: 79, manCoverage: 84, press: 82, potential: 85, contract: { totalValue: 5.4, incentiveCap: 5.8, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.4, annualBreakdown: [ { year: 2026, cash: 1.4 } ] }, awards: [] },
{ num: 27, name: 'Corey Ingram', pos: 'CB', ovr: 78, arch: 'Zone Coverer', role: 'Nickel CB Depth', age: 28, birthday: '1997-11-29', college: 'Rutgers', height: 69, weight: 187, experience_years: 5, clutch_factor: 79, draftYear: 2021, draftTeam: 'TB', draftRound: 7, draftPick: 251, spd: 89, acc: 91, agi: 90, str: 60, awr: 80, sta: 88, inj: 87, cat: 73, changeOfDirection: 89, playRecognition: 78, bsv: 66, tak: 66, cov: 78, zoneCoverage: 80, manCoverage: 74, press: 73, potential: 79, contract: { totalValue: 4.2, incentiveCap: 4.6, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.8, annualBreakdown: [ { year: 2026, cash: 1.3 } ] }, awards: [] },

// ── SAFETIES: SS / FS ───────────────────────────────────────────────────────

{ num: 32, name: 'Blake Bowman', pos: 'SS', ovr: 92, arch: 'Playmaking Safety', role: 'Franchise Elite DB', age: 24, birthday: '2001-10-22', college: 'Alabama', height: 72, weight: 203, experience_years: 3, clutch_factor: 94, draftYear: 2023, draftTeam: 'DET', draftRound: 2, draftPick: 45, spd: 90, acc: 92, agi: 91, str: 73, awr: 92, sta: 94, inj: 92, cat: 84, spectacularCatch: 76, jump: 88, playRecognition: 93, tak: 82, psr: 15, cov: 91, hitPower: 79, zoneCoverage: 92, manCoverage: 86, press: 80, potential: 95, contract: { totalValue: 8.4, incentiveCap: 8.4, yearsRemaining: 1, expiryYear: 2027, noTradeClause: true, rollingGuarantee: 8.4, annualBreakdown: [ { year: 2026, cash: 2.1 } ] }, awards: [ { icon: "🏆", label: "ALL-IRON SELECTION", desc: "First-Team All-Pro Defensive Back", year: 2024 } ] },
{ num: 28, name: 'Aaron Mack', pos: 'SS', ovr: 77, arch: 'Hybrid Safety', role: 'Backup Safety / Slot', age: 29, birthday: '1996-08-31', college: 'Pittsburgh', height: 69, weight: 184, experience_years: 8, clutch_factor: 78, draftYear: 2018, draftTeam: 'PHI', draftRound: 4, draftPick: 125, spd: 87, acc: 88, agi: 89, str: 62, awr: 81, sta: 85, inj: 76, cat: 75, playRecognition: 81, tak: 70, psr: 10, cov: 77, hitPower: 62, zoneCoverage: 76, manCoverage: 78, press: 75, potential: 77, contract: { totalValue: 2.5, incentiveCap: 3.1, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.0, annualBreakdown: [ { year: 2026, cash: 2.5 } ] }, awards: [ { icon: "🏆", label: "WORLD CHAMPION x1", desc: "Super Bowl Championship Ring", year: 2018 } ] },
{ num: 31, name: 'Kyle Jenkins', pos: 'FS', ovr: 87, arch: 'Ball Hawk', role: 'Starting Free Safety', age: 25, birthday: '2000-11-14', college: 'Illinois', height: 73, weight: 203, experience_years: 4, clutch_factor: 90, draftYear: 2022, draftTeam: 'DET', draftRound: 3, draftPick: 97, spd: 89, acc: 91, agi: 90, str: 68, awr: 87, sta: 92, inj: 91, cat: 82, spectacularCatch: 80, jump: 89, playRecognition: 88, tak: 75, psr: 10, cov: 86, hitPower: 76, zoneCoverage: 89, manCoverage: 74, press: 60, potential: 90, contract: { totalValue: 5.3, incentiveCap: 5.7, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 1.2, annualBreakdown: [ { year: 2026, cash: 1.45 } ] }, awards: [ { icon: "🏟️", label: "PRO BOWL SELECTION", desc: "Elite Interception Campaign", year: 2024 } ] },
{ num: 36, name: 'Colton Cross', pos: 'FS', ovr: 78, arch: 'Run-Stuffing Safety', role: 'Safety Roster Depth', age: 31, birthday: '1995-04-19', college: 'Virginia Tech', height: 74, weight: 209, experience_years: 9, clutch_factor: 80, draftYear: 2017, draftTeam: 'BAL', draftRound: 6, draftPick: 186, spd: 85, acc: 86, agi: 83, str: 78, awr: 83, sta: 86, inj: 84, playRecognition: 83, tak: 78, psr: 12, cov: 75, hitPower: 81, zoneCoverage: 76, manCoverage: 66, press: 55, potential: 78, contract: { totalValue: 1.5, incentiveCap: 1.8, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.5, annualBreakdown: [ { year: 2026, cash: 1.5 } ] }, awards: [] },
{ num: 39, name: 'Tyler Henderson', pos: 'FS', ovr: 70, arch: 'Coverage Safety', role: 'Reserve Safety Depth', age: 23, birthday: '2002-11-04', college: 'Notre Dame', height: 71, weight: 195, experience_years: 1, clutch_factor: 68, draftYear: 2025, draftTeam: 'LAC', draftRound: 7, draftPick: 240, spd: 87, acc: 88, agi: 84, str: 64, awr: 68, sta: 84, inj: 89, playRecognition: 68, tak: 69, cov: 69, zoneCoverage: 72, manCoverage: 63, potential: 78, contract: { totalValue: 2.1, incentiveCap: 2.3, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.1, annualBreakdown: [ { year: 2026, cash: 1.0 } ] }, awards: [] },

// ── SPECIAL TEAMS (ST) ───────────────────────────────────────────────────────

{ num: 34, name: 'Jordan Bates', pos: 'K', ovr: 82, arch: 'Power Leg', role: 'Starting Placekicker', age: 26, birthday: '1999-11-06', college: 'Arkansas', height: 71, weight: 202, experience_years: 2, clutch_factor: 92, draftYear: 2024, draftTeam: 'DET', draftRound: 7, draftPick: 256, spd: 73, acc: 75, agi: 68, str: 68, awr: 81, sta: 95, inj: 96, thp: 45, tha: 35, powerMoves: 91, finesseMoves: 85, potential: 86, contract: { totalValue: 4.8, incentiveCap: 5.2, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 2.2, annualBreakdown: [ { year: 2026, cash: 2.4 } ] }, awards: [ { icon: "🏆", label: "FIELD GOAL RECORD", desc: "64-Yard Arcade Match Winner", year: 2024 } ] },
{ num: 12, name: 'Jonah Fletcher', pos: 'P', ovr: 85, arch: 'Directional', role: 'Starting Punter', age: 29, birthday: '1996-09-01', college: 'Marquette', height: 74, weight: 215, experience_years: 6, clutch_factor: 85, draftYear: 2020, draftTeam: 'DET', draftRound: 7, draftPick: 257, spd: 68, acc: 71, agi: 66, str: 68, awr: 88, sta: 96, inj: 96, thp: 60, tha: 48, powerMoves: 90, finesseMoves: 91, potential: 85, contract: { totalValue: 14.8, incentiveCap: 15.5, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 7.5, annualBreakdown: [ { year: 2026, cash: 3.7 } ] }, awards: [ { icon: "🏆", label: "ALL-IRON SELECTION", desc: "First-Team All-Pro Punter", year: 2024 } ] }
    ],
  },
  GBP: {
    abbr: 'GBP', team: 'Green Bay P',
    coaching: { hc: 'Matt LaFleur', off: 'West Coast', def: 'Hybrid', fourthDownAggression: 72, tempo: 'Average', notes: 'Outside-zone identity, motion + play-action shots' },
    players: [
      { num:10, name:'J. Love',        pos:'QB',  ovr:91, age: 28, experience_years: 6, arch:'Gunslinger',     spd:82, awr:90, thp:96, tha:89, sta:90, inj:86, tend:['aggressive_deep','play_action','off_platform','escape_pressure'] },
      { num:18, name:'M. Willis',      pos:'QB',  ovr:74, age: 27, experience_years: 5, arch:'Scrambler',      spd:92, awr:74, thp:88, tha:74, skinTone:6, faceIdx:5, hairIdx:0, hairColor:'black', tend:['scramble_often'] },
      { num:33, name:'J. Jacobs',      pos:'RB',  ovr:88, age: 26, experience_years: 4, arch:'Power',          spd:88, acc:88, str:92, cat:78, awr:84, sta:88, tend:['break_tackles','patient_runner'] },
      { num:21, name:'A. Wilson',      pos:'RB',  ovr:74, age: 26, experience_years: 4, arch:'Power',          spd:84, str:84, awr:74 },
      { num:22, name:'M. Golden',      pos:'WR',  ovr:80, age: 25, experience_years: 3, arch:'Route Technician', spd:90, agi:88, cat:84, rte:84, awr:78, tend:['crisp_routes','yac_threat'] },
      { num:11, name:'J. Reed',        pos:'WR',  ovr:84, age: 25, experience_years: 3, arch:'Route Technician', spd:90, cat:84, rte:88, awr:80, tend:['crisp_routes'] },
      { num: 1, name:'D. Wicks',       pos:'WR',  ovr:78, age: 28, experience_years: 6, arch:'Possession',     spd:84, cat:84, rte:78 },
      { num:80, name:'T. Kraft',       pos:'TE',  ovr:80, age: 25, experience_years: 3, arch:'Receiving',      spd:80, cat:86, rte:80, awr:80 },
      { num:69, name:'R. Tom',         pos:'LT',  ovr:80, age: 29, experience_years: 7, arch:'Pass Protector', str:84, awr:84, tend:['anchor'] },
      { num:73, name:'A. Banks',       pos:'LG',  ovr:78, age: 28, experience_years: 6, arch:'Run Blocker',    str:84, awr:78 },
      { num:63, name:'J. Myers',       pos:'C',   ovr:84, age: 25, experience_years: 3, arch:'Pass Protector', str:84, awr:88 },
      { num:79, name:'S. Jenkins',     pos:'RG',  ovr:80, age: 28, experience_years: 6, arch:'Run Blocker',    str:88, awr:78 },
      { num:78, name:'Z. Tom',         pos:'RT',  ovr:84, age: 27, experience_years: 5, arch:'Pass Protector', str:84, agi:80, awr:82 },
      { num: 1, name:'M. Parsons',     pos:'DT',  ovr:99, age: 31, experience_years: 9, arch:'Pass Rusher',    spd:96, str:92, psr:99, tak:88, awr:92, tend:['edge_speed','bull_rush','blitz_threat','gap_shoot'] },
      { num:90, name:'K. Clark',       pos:'DT',  ovr:88, age: 28, experience_years: 6, arch:'Run Stopper',    str:96, tak:88, psr:84, awr:88, tend:['two_gap','anchor'] },
      { num:55, name:'R. Gary',        pos:'LE',  ovr:88, age: 30, experience_years: 8, arch:'Pass Rusher',    spd:90, str:88, psr:90, awr:84, tend:['edge_speed','bull_rush'] },
      { num:91, name:'P. Walker',      pos:'RE',  ovr:78, age: 27, experience_years: 5, arch:'Pass Rusher',    spd:88, psr:82, tend:['edge_speed'] },
      { num:11, name:'A. Carter',      pos:'MLB', ovr:80, age: 27, experience_years: 5, arch:'Hybrid',         spd:88, tak:84, cov:80, tend:['blitz_threat'] },
      { num:43, name:'I. Williams',    pos:'OLB', ovr:74, age: 24, experience_years: 2, arch:'Hybrid',         spd:84, tak:80, cov:78 },
      { num:29, name:'J. Alexander',   pos:'CB',  ovr:88, age: 28, experience_years: 6, arch:'Hybrid',         spd:90, agi:90, cov:90, awr:84, tend:['press_man','jump_routes'] },
      { num:39, name:'C. Nixon',       pos:'CB',  ovr:78, age: 27, experience_years: 5, arch:'Hybrid',         spd:88, cov:80 },
      { num:23, name:'J. McKinney',    pos:'FS',  ovr:84, age: 25, experience_years: 3, arch:'Ball Hawk',      spd:86, cov:88, awr:84, tend:['jump_routes'] },
      { num:25, name:'X. McKinney',    pos:'SS',  ovr:80, age: 29, experience_years: 7, arch:'Hybrid',         spd:84, tak:84, cov:80, tend:['big_hitter'] },
      { num: 2, name:'B. McManus',     pos:'K',   ovr:80, age: 27, experience_years: 5, arch:'Power Leg',      str:88, awr:84 },
      { num: 8, name:'D. Bidwell',     pos:'P',   ovr:78, age: 29, experience_years: 7, arch:'Directional',    str:84, awr:78 },
    ],
  },
  MIN: {
    abbr: 'MIN', team: 'Minnesota V',
    coaching: { hc: 'Kevin O\'Connell', off: 'Vertical Attack', def: 'Hybrid', fourthDownAggression: 76, tempo: 'Fast', notes: 'Justin Jefferson-led vertical passing; Flores aggressive defense' },
    players: [
      { num: 1, name:'K. Murray',      pos:'QB',  ovr:84, age: 28, experience_years: 6, arch:'Scrambler',      spd:94, agi:94, str:84, awr:80, thp:92, tha:84, sta:90, inj:84, tend:['scramble_often','rpo_run','escape_pressure','off_platform'] },
      { num: 4, name:'S. Mullens',     pos:'QB',  ovr:72, age: 26, experience_years: 4, arch:'Field General',  spd:62, awr:80, thp:78, tha:84 },
      { num:25, name:'A. Jones',       pos:'RB',  ovr:80, age: 27, experience_years: 5, arch:'Receiving',      spd:88, cat:84, agi:88, awr:84, tend:['pass_catcher','cutback'] },
      { num:32, name:'T. Chandler',    pos:'RB',  ovr:74, age: 25, experience_years: 3, arch:'Power',          spd:84, str:84, awr:74 },
      { num:18, name:'J. Jefferson',   pos:'WR',  ovr:99, age: 30, experience_years: 8, arch:'Route Technician', spd:94, agi:96, cat:96, rte:99, awr:92, tend:['crisp_routes','yac_threat','contested_catch'] },
      { num: 3, name:'J. Addison',     pos:'WR',  ovr:84, age: 27, experience_years: 5, arch:'Route Technician', spd:88, cat:84, rte:88, awr:80, tend:['crisp_routes'] },
      { num:11, name:'J. Nailor',      pos:'WR',  ovr:74, age: 23, experience_years: 1, arch:'Deep Threat',    spd:92, cat:78, rte:74, tend:['deep_threat'] },
      { num:87, name:'T. Hockenson',   pos:'TE',  ovr:88, age: 29, experience_years: 7, arch:'Receiving',      spd:80, str:80, cat:90, rte:88, awr:88, tend:['red_zone_target','crisp_routes'] },
      { num:75, name:'C. Darrisaw',    pos:'LT',  ovr:90, age: 31, experience_years: 9, arch:'Pass Protector', str:88, agi:84, awr:88, tend:['anchor'] },
      { num:64, name:'B. Ingram',      pos:'LG',  ovr:78, age: 25, experience_years: 3, arch:'Run Blocker',    str:84, awr:78 },
      { num:65, name:'G. Bradbury',    pos:'C',   ovr:80, age: 26, experience_years: 4, arch:'Pass Protector', str:80, awr:84 },
      { num:74, name:'D. Risner',      pos:'RG',  ovr:78, age: 28, experience_years: 6, arch:'Run Blocker',    str:84, awr:80 },
      { num:71, name:'B. O\'Neill',    pos:'RT',  ovr:84, age: 25, experience_years: 3, arch:'Pass Protector', str:84, agi:80, awr:84 },
      { num:99, name:'H. Phillips',    pos:'DT',  ovr:78, age: 27, experience_years: 5, arch:'Pass Rusher',    str:84, psr:84 },
      { num:91, name:'J. Davis',       pos:'DT',  ovr:74, age: 24, experience_years: 2, arch:'Run Stopper',    str:88, tak:80 },
      { num:55, name:'D. Hunter',      pos:'LE',  ovr:88, age: 28, experience_years: 6, arch:'Pass Rusher',    spd:88, str:84, psr:90, awr:84, tend:['edge_speed','bull_rush'] },
      { num:90, name:'J. Greenard',    pos:'RE',  ovr:84, age: 25, experience_years: 3, arch:'Pass Rusher',    spd:88, psr:88, tend:['edge_speed'] },
      { num:54, name:'I. Pace Jr.',    pos:'MLB', ovr:78, age: 29, experience_years: 7, arch:'Run Stopper',    spd:84, tak:84, awr:80 },
      { num:55, name:'B. Cashman',     pos:'OLB', ovr:80, age: 28, experience_years: 6, arch:'Hybrid',         spd:84, tak:84, cov:80, tend:['blitz_threat'] },
      { num:22, name:'B. Murphy II',   pos:'CB',  ovr:78, age: 25, experience_years: 3, arch:'Hybrid',         spd:88, cov:80 },
      { num:24, name:'S. Griffin',     pos:'CB',  ovr:74, age: 22, experience_years: 1, arch:'Hybrid',         spd:84, cov:78 },
      { num: 6, name:'C. Bynum',       pos:'FS',  ovr:84, age: 28, experience_years: 6, arch:'Ball Hawk',      spd:84, cov:84, awr:84, tend:['jump_routes'] },
      { num: 7, name:'H. Smith',       pos:'SS',  ovr:80, age: 27, experience_years: 5, arch:'Hybrid',         spd:80, tak:88, cov:80, awr:88, tend:['big_hitter','blitz_threat'] },
      { num: 3, name:'W. Reichard',    pos:'K',   ovr:78, age: 28, experience_years: 6, arch:'Accuracy',       str:80, awr:80 },
      { num: 4, name:'R. Wright',      pos:'P',   ovr:78, age: 30, experience_years: 8, arch:'Directional',    str:84, awr:78 },
    ],
  },

  // ════════════════════════ NFC SOUTH ════════════════════════
  ATL: {
    abbr: 'ATL', team: 'Atlanta F',
    coaching: { hc: 'Raheem Morris', off: 'West Coast', def: 'Zone Coverage', fourthDownAggression: 70, tempo: 'Average', notes: 'Tua quick game + Bijan Robinson outside zone' },
    players: [
      { num: 1, name:'T. Tagovailoa',  pos:'QB',  ovr:86, age: 30, experience_years: 8, arch:'Field General',  spd:74, awr:90, thp:84, tha:94, sta:78, inj:60, skinTone:5, faceIdx:3, hairIdx:0, hairColor:'black', tend:['quick_release','play_action','safe_decisions','pocket_passer'] },
      { num:14, name:'M. Penix Jr.',   pos:'QB',  ovr:78, age: 27, experience_years: 5, arch:'Gunslinger',     spd:74, awr:80, thp:96, tha:84, tend:['aggressive_deep','pocket_passer'] },
      { num: 7, name:'B. Robinson',    pos:'RB',  ovr:92, age: 28, experience_years: 6, arch:'Power',          spd:90, acc:92, agi:90, str:90, cat:84, awr:84, sta:90, inj:88, tend:['break_tackles','home_run_hitter','cutback','pass_catcher'] },
      { num:24, name:'T. Allgeier',    pos:'RB',  ovr:78, age: 25, experience_years: 3, arch:'Power',          spd:84, str:88, awr:78, tend:['break_tackles'] },
      { num:11, name:'D. London',      pos:'WR',  ovr:88, age: 30, experience_years: 8, arch:'Possession',     spd:84, str:88, cat:90, rte:84, awr:84, tend:['contested_catch','red_zone_target'] },
      { num:13, name:'D. Mooney',      pos:'WR',  ovr:80, age: 26, experience_years: 4, arch:'Deep Threat',    spd:90, cat:80, rte:78, tend:['deep_threat'] },
      { num:18, name:'R. McCloud',     pos:'WR',  ovr:74, age: 27, experience_years: 5, arch:'Possession',     spd:84, cat:80, rte:74 },
      { num: 8, name:'K. Pitts',       pos:'TE',  ovr:84, age: 24, experience_years: 2, arch:'Vertical',       spd:88, cat:88, rte:84, awr:80, tend:['yac_threat','red_zone_target'] },
      { num:74, name:'J. Matthews',    pos:'LT',  ovr:84, age: 27, experience_years: 5, arch:'Pass Protector', str:88, awr:88, tend:['anchor'] },
      { num:71, name:'M. Mahogany',    pos:'LG',  ovr:74, age: 24, experience_years: 2, arch:'Run Blocker',    str:84, awr:74 },
      { num:51, name:'D. Andrews',     pos:'C',   ovr:78, age: 25, experience_years: 3, arch:'Pass Protector', str:80, awr:84 },
      { num:63, name:'C. Lindstrom',   pos:'RG',  ovr:96, age: 30, experience_years: 8, arch:'Athletic',       str:90, agi:88, awr:96, tend:['pull_blocker','reach_block','anchor'] },
      { num:75, name:'K. McGary',      pos:'RT',  ovr:80, age: 27, experience_years: 5, arch:'Pass Protector', str:84, awr:80 },
      { num:96, name:'D. Davis',       pos:'DT',  ovr:78, age: 29, experience_years: 7, arch:'Run Stopper',    str:88, tak:84, tend:['two_gap'] },
      { num:97, name:'G. Jarrett',     pos:'DT',  ovr:84, age: 26, experience_years: 4, arch:'Pass Rusher',    str:88, psr:88, awr:88, tend:['gap_shoot','bull_rush'] },
      { num:90, name:'A. Orhorhoro',   pos:'LE',  ovr:74, age: 24, experience_years: 2, arch:'Pass Rusher',    spd:84, psr:80 },
      { num:98, name:'M. Judon',       pos:'RE',  ovr:84, age: 27, experience_years: 5, arch:'Pass Rusher',    spd:84, str:88, psr:88, awr:84, tend:['edge_speed','bull_rush'] },
      { num:54, name:'K. Elliss',      pos:'MLB', ovr:78, age: 28, experience_years: 6, arch:'Run Stopper',    spd:84, tak:88, awr:80 },
      { num:50, name:'T. Walker',      pos:'OLB', ovr:80, age: 26, experience_years: 4, arch:'Hybrid',         spd:88, tak:84, cov:78, tend:['blitz_threat'] },
      { num:23, name:'A.J. Terrell',   pos:'CB',  ovr:88, age: 28, experience_years: 6, arch:'Hybrid',         spd:90, cov:90, awr:84, tend:['press_man','jump_routes'] },
      { num:24, name:'M. Hufanga',     pos:'CB',  ovr:78, age: 26, experience_years: 4, arch:'Hybrid',         spd:88, cov:80 },
      { num:21, name:'J. Bates III',   pos:'FS',  ovr:88, age: 30, experience_years: 8, arch:'Ball Hawk',      spd:84, cov:90, awr:90, tend:['jump_routes','zone_drop'] },
      { num:25, name:'D. Williams',    pos:'SS',  ovr:80, age: 25, experience_years: 3, arch:'Hybrid',         spd:84, tak:86, cov:80 },
      { num: 5, name:'Y. Koo',         pos:'K',   ovr:88, age: 32, experience_years: 10, arch:'Accuracy',       str:84, awr:90 },
      { num: 4, name:'B. Pinion',      pos:'P',   ovr:80, age: 26, experience_years: 4, arch:'Directional',    str:84, awr:84 },
    ],
  },
  CAP: {
    abbr: 'CAP', team: 'Carolina P',
    coaching: { hc: 'Dave Canales', off: 'West Coast', def: 'Zone Coverage', fourthDownAggression: 64, tempo: 'Average', notes: 'Run-first identity; Bryce Young short-area passing' },
    players: [
      { num: 9, name:'B. Young',       pos:'QB',  ovr:78, age: 29, experience_years: 7, arch:'Mobile Passer',  spd:80, agi:84, str:74, awr:84, thp:80, tha:88, sta:84, inj:80, tend:['quick_release','escape_pressure','check_down'] },
      { num:14, name:'A. Dalton',      pos:'QB',  ovr:72, age: 27, experience_years: 5, arch:'Field General',  spd:60, awr:84, thp:78, tha:84 },
      { num:20, name:'C. Hubbard',     pos:'RB',  ovr:80, age: 24, experience_years: 2, arch:'Power',          spd:84, str:88, awr:80, sta:88, tend:['break_tackles','patient_runner'] },
      { num:24, name:'J. Brooks',      pos:'RB',  ovr:78, age: 24, experience_years: 2, arch:'Receiving',      spd:88, cat:84, agi:88, tend:['pass_catcher'] },
      { num:13, name:'J. Mingo',       pos:'WR',  ovr:74, age: 26, experience_years: 4, arch:'Possession',     spd:84, cat:80, rte:74 },
      { num:19, name:'A. Coker',       pos:'WR',  ovr:74, age: 26, experience_years: 4, arch:'Deep Threat',    spd:92, cat:78, rte:74, tend:['deep_threat'] },
      { num:80, name:'J. Sanders',     pos:'TE',  ovr:74, age: 25, experience_years: 3, arch:'Receiving',      spd:80, cat:82, rte:78 },
      { num:78, name:'I. Ekwonu',      pos:'LT',  ovr:84, age: 29, experience_years: 7, arch:'Pass Protector', str:88, awr:80 },
      { num:65, name:'D. Mays',        pos:'LG',  ovr:74, age: 25, experience_years: 3, arch:'Run Blocker',    str:84, awr:74 },
      { num:55, name:'A. Corbett',     pos:'C',   ovr:78, age: 26, experience_years: 4, arch:'Pass Protector', str:80, awr:80 },
      { num:74, name:'R. Hunt',        pos:'RG',  ovr:78, age: 25, experience_years: 3, arch:'Run Blocker',    str:84, awr:78 },
      { num:73, name:'T. Moton',       pos:'RT',  ovr:88, age: 29, experience_years: 7, arch:'Pass Protector', str:88, agi:80, awr:88, tend:['anchor'] },
      { num:97, name:'D. Jones',       pos:'DT',  ovr:78, age: 27, experience_years: 5, arch:'Pass Rusher',    str:84, psr:84 },
      { num:99, name:'T. Wonnum',      pos:'DT',  ovr:74, age: 25, experience_years: 3, arch:'Run Stopper',    str:88, tak:80 },
      { num:55, name:'J. Wonnum',      pos:'LE',  ovr:74, age: 25, experience_years: 3, arch:'Pass Rusher',    spd:84, psr:80 },
      { num:90, name:'D. Clowney',     pos:'RE',  ovr:80, age: 28, experience_years: 6, arch:'Pass Rusher',    spd:84, str:88, psr:84, awr:84 },
      { num:53, name:'S. Thompson',    pos:'MLB', ovr:78, age: 27, experience_years: 5, arch:'Run Stopper',    spd:84, tak:88, awr:80 },
      { num:42, name:'J. Chinn',       pos:'OLB', ovr:80, age: 28, experience_years: 6, arch:'Hybrid',         spd:88, tak:84, cov:80, tend:['big_hitter'] },
      { num:23, name:'M. Horn',        pos:'CB',  ovr:84, age: 25, experience_years: 3, arch:'Hybrid',         spd:88, cov:86, awr:80, tend:['press_man'] },
      { num:24, name:'D. Jackson',     pos:'CB',  ovr:74, age: 26, experience_years: 4, arch:'Hybrid',         spd:88, cov:78 },
      { num:33, name:'X. Woods',       pos:'FS',  ovr:78, age: 25, experience_years: 3, arch:'Ball Hawk',      spd:84, cov:82, awr:80 },
      { num:31, name:'S. Marshall',    pos:'SS',  ovr:74, age: 25, experience_years: 3, arch:'Run Stopper',    spd:80, tak:84, cov:74 },
      { num: 4, name:'E. Pineiro',     pos:'K',   ovr:78, age: 29, experience_years: 7, arch:'Accuracy',       str:80, awr:80 },
      { num: 8, name:'J. Hekker',      pos:'P',   ovr:78, age: 30, experience_years: 8, arch:'Directional',    str:84, awr:80 },
    ],
  },
  NOS: {
    abbr: 'NOS', team: 'New Orleans S',
    coaching: { hc: 'Kellen Moore', off: 'Air Raid', def: 'Hybrid', fourthDownAggression: 74, tempo: 'Fast', notes: 'Shough-led spread offense; Etienne home-run threat' },
    players: [
      { num: 6, name: 'Truman Cassel', pos: 'QB', ovr: 76, arch: 'Gunslinger', role: 'Bridge Starter QB', age: 26, birthday: '1999-09-28', college: 'Texas Tech', height: 77, weight: 230, experience_years: 1, clutch_factor: 78, draftYear: 2024, draftTeam: 'NOS', draftRound: 5, draftPick: 150, spd: 78, acc: 80, agi: 80, str: 86, awr: 80, sta: 88, inj: 80, thp: 90, tha: 84, throwOnRun: 82, throwUnderPressure: 78, breakSack: 85, playAction: 80, juke: 62, breakTackle: 55, changeOfDirection: 75, playRecognition: 15, bsv: 70, skinTone: 2, faceIdx: 0, hairIdx: 3, hairColor: 'brown', tend: ['aggressive_deep', 'play_action', 'off_platform'], potential: 82, contract: { totalValue: 4.5, incentiveCap: 4.8, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 1.2, annualBreakdown: [ { year: 2026, cash: 2.1 }, { year: 2027, cash: 2.4 } ] }, awards: [] 
      },
      { num: 7, name: 'Garrett Riser', pos: 'QB', ovr: 74, arch: 'Scrambler', role: 'Young Backup QB', age: 25, birthday: '2000-09-28', college: 'South Carolina', height: 73, weight: 215, experience_years: 2, clutch_factor: 82, draftYear: 2024, draftTeam: 'NOS', draftRound: 5, draftPick: 150, spd: 84, acc: 86, agi: 85, str: 72, awr: 75, sta: 86, inj: 84, thp: 88, tha: 80, throwOnRun: 86, throwUnderPressure: 74, breakSack: 80, playAction: 76, juke: 74, breakTackle: 50, changeOfDirection: 84, playRecognition: 10, bsv: 65, skinTone: 2, faceIdx: 3, hairIdx: 13, hairColor: 'dark_brown', tend: ['escape_pressure', 'throw_on_run'], potential: 80, contract: { totalValue: 3.8, incentiveCap: 4.0, yearsRemaining: 2, expiryYear: 2028, noTradeClause: false, rollingGuarantee: 0.8, annualBreakdown: [ { year: 2026, cash: 1.8 }, { year: 2027, cash: 2.0 } ] }, awards: [] 
      },
      { 
        num: 11, name: 'Braxton Vance', pos: 'QB', ovr: 72, arch: 'Gunslinger', role: 'Primary Backup QB', age: 26, birthday: '1999-08-03', college: 'BYU', height: 74, weight: 214, experience_years: 5, clutch_factor: 70, draftYear: 2021, draftTeam: 'NYA', draftRound: 1, draftPick: 2,
        spd: 80, acc: 82, agi: 82, str: 70, awr: 72, sta: 84, inj: 80, thp: 92, tha: 76, 
        throwOnRun: 80, throwUnderPressure: 70, breakSack: 72, playAction: 78, juke: 65, breakTackle: 48,
        changeOfDirection: 80, playRecognition: 12, bsv: 60, skinTone: 1, faceIdx: 1, hairIdx: 2, hairColor: 'brown',
        tend: ['aggressive_deep', 'gunslinger_risky'], potential: 76,
        contract: { 
          totalValue: 2.5, incentiveCap: 3.0, yearsRemaining: 1, expiryYear: 2027, noTradeClause: false, rollingGuarantee: 0.5, 
          annualBreakdown: [ { year: 2026, cash: 2.5 } ] 
        }, 
        awards: [] 
      },
      { num: 1, name:'T. Etienne',     pos:'RB',  ovr:84, age: 27, experience_years: 5, arch:'Elusive',        spd:96, acc:94, agi:92, str:78, cat:82, awr:80, sta:84, inj:80, tend:['home_run_hitter','cutback','pass_catcher'] },
      { num:41, name:'A. Kamara',      pos:'RB',  ovr:84, age: 25, experience_years: 3, arch:'Receiving',      spd:88, cat:90, agi:90, str:80, awr:88, sta:84, tend:['pass_catcher','cutback'] },
      { num:13, name:'C. Olave',       pos:'WR',  ovr:84, age: 27, experience_years: 5, arch:'Route Technician', spd:90, cat:84, rte:90, awr:84, tend:['crisp_routes','deep_threat'] },
      { num:10, name:'R. Shaheed',     pos:'WR',  ovr:78, age: 24, experience_years: 2, arch:'Deep Threat',    spd:96, cat:78, rte:74, tend:['deep_threat','yac_threat'] },
      { num:11, name:'B. Cooks',       pos:'WR',  ovr:78, age: 24, experience_years: 2, arch:'Deep Threat',    spd:88, cat:84, rte:84, awr:84, tend:['deep_threat'] },
      { num:80, name:'J. Hill',        pos:'TE',  ovr:78, age: 24, experience_years: 2, arch:'Vertical',       spd:84, cat:84, rte:78, awr:78 },
      { num:74, name:'T. Penning',     pos:'LT',  ovr:78, age: 26, experience_years: 4, arch:'Pass Protector', str:88, awr:74 },
      { num:67, name:'L. Jones',       pos:'LG',  ovr:74, age: 24, experience_years: 2, arch:'Run Blocker',    str:84, awr:74 },
      { num:79, name:'E. McCoy',       pos:'C',   ovr:80, age: 27, experience_years: 5, arch:'Pass Protector', str:80, awr:84 },
      { num:71, name:'C. Ruiz',        pos:'RG',  ovr:78, age: 26, experience_years: 4, arch:'Run Blocker',    str:84, awr:80 },
      { num:78, name:'T. Fuaga',       pos:'RT',  ovr:80, age: 26, experience_years: 4, arch:'Pass Protector', str:84, awr:78 },
      { num:96, name:'C. Roy',         pos:'DT',  ovr:74, age: 28, experience_years: 6, arch:'Run Stopper',    str:88, tak:80 },
      { num:99, name:'B. Bresee',      pos:'DT',  ovr:78, age: 27, experience_years: 5, arch:'Pass Rusher',    str:84, psr:84 },
      { num:91, name:'C. Jordan',      pos:'LE',  ovr:80, age: 26, experience_years: 4, arch:'Pass Rusher',    spd:80, str:84, psr:88, awr:88, tend:['bull_rush'] },
      { num:90, name:'C. Granderson',  pos:'RE',  ovr:78, age: 28, experience_years: 6, arch:'Pass Rusher',    spd:88, psr:82, tend:['edge_speed'] },
      { num:42, name:'D. Davis',       pos:'MLB', ovr:74, age: 28, experience_years: 6, arch:'Run Stopper',    spd:80, tak:84, awr:78 },
      { num:54, name:'P. Werner',      pos:'OLB', ovr:78, age: 25, experience_years: 3, arch:'Hybrid',         spd:84, tak:84, cov:78 },
      { num:28, name:'P. Adebo',       pos:'CB',  ovr:80, age: 26, experience_years: 4, arch:'Hybrid',         spd:88, cov:84, awr:80, tend:['press_man'] },
      { num:24, name:'A. Taylor',      pos:'CB',  ovr:78, age: 26, experience_years: 4, arch:'Hybrid',         spd:88, cov:80 },
      { num: 7, name:'T. Mathieu',     pos:'FS',  ovr:84, age: 29, experience_years: 7, arch:'Ball Hawk',      spd:84, cov:88, awr:90, tend:['jump_routes','zone_drop'] },
      { num:23, name:'M. Williams',    pos:'SS',  ovr:80, age: 29, experience_years: 7, arch:'Hybrid',         spd:84, tak:86, cov:80, tend:['big_hitter'] },
      { num: 3, name:'B. Grupe',       pos:'K',   ovr:78, age: 30, experience_years: 8, arch:'Accuracy',       str:80, awr:80 },
      { num: 8, name:'L. Cooke',       pos:'P',   ovr:80, age: 27, experience_years: 5, arch:'Power Leg',      str:88, awr:80 },
    ],
  },
  TAM: {
    abbr: 'TAM', team: 'Tampa Bay B',
    coaching: { hc: 'Todd Bowles', off: 'Vertical Attack', def: 'Blitz Heavy', fourthDownAggression: 70, tempo: 'Average', notes: 'Bowles exotic blitzes; Mayfield aggressive deep ball' },
    players: [
      { num:14, name:'B. Mayfield',    pos:'QB',  ovr:84, age: 25, experience_years: 3, arch:'Gunslinger',     spd:78, agi:80, str:88, awr:84, thp:88, tha:84, sta:88, inj:84, tend:['aggressive_deep','off_platform','escape_pressure'] },
      { num: 9, name:'K. Trask',       pos:'QB',  ovr:72, age: 24, experience_years: 2, arch:'Field General',  spd:62, awr:80, thp:84, tha:80 },
      { num: 7, name:'B. White',       pos:'RB',  ovr:84, age: 25, experience_years: 3, arch:'Receiving',      spd:88, cat:88, agi:88, str:78, awr:84, sta:86, tend:['pass_catcher','cutback'] },
      { num:27, name:'R. White III',   pos:'RB',  ovr:78, age: 27, experience_years: 5, arch:'Power',          spd:84, str:88, awr:78, tend:['break_tackles'] },
      { num: 4, name:'C. Godwin',      pos:'WR',  ovr:88, age: 27, experience_years: 5, arch:'Route Technician', spd:84, cat:88, rte:90, awr:88, tend:['crisp_routes','yac_threat'] },
      { num:10, name:'M. Evans',       pos:'WR',  ovr:90, age: 30, experience_years: 8, arch:'Possession',     spd:88, str:96, cat:90, rte:84, awr:90, tend:['contested_catch','red_zone_target','deep_threat'] },
      { num:18, name:'J. Egbuka',      pos:'WR',  ovr:80, age: 27, experience_years: 5, arch:'Route Technician', spd:88, cat:84, rte:84, awr:80, tend:['crisp_routes'] },
      { num:84, name:'C. Otton',       pos:'TE',  ovr:78, age: 26, experience_years: 4, arch:'Receiving',      spd:80, cat:84, rte:80, awr:78 },
      { num:76, name:'T. Wirfs',       pos:'LT',  ovr:96, age: 29, experience_years: 7, arch:'Pass Protector', str:90, agi:84, awr:96, tend:['anchor'] },
      { num:74, name:'B. Mauch',       pos:'LG',  ovr:74, age: 27, experience_years: 5, arch:'Run Blocker',    str:84, awr:74 },
      { num:55, name:'G. Hainsey',     pos:'C',   ovr:78, age: 25, experience_years: 3, arch:'Pass Protector', str:80, awr:80 },
      { num:67, name:'C. Mauch',       pos:'RG',  ovr:78, age: 29, experience_years: 7, arch:'Run Blocker',    str:84, awr:78 },
      { num:78, name:'L. Goedeke',     pos:'RT',  ovr:80, age: 26, experience_years: 4, arch:'Pass Protector', str:84, awr:78 },
      { num:93, name:'V. Vea',         pos:'DT',  ovr:90, age: 30, experience_years: 8, arch:'Run Stopper',    str:99, tak:88, psr:84, awr:88, tend:['two_gap','anchor','bull_rush'] },
      { num:97, name:'C. Hall',        pos:'DT',  ovr:78, age: 25, experience_years: 3, arch:'Pass Rusher',    str:84, psr:84 },
      { num:90, name:'L. David',       pos:'LE',  ovr:84, age: 27, experience_years: 5, arch:'Run Stopper',    spd:84, str:84, psr:80, tak:90, awr:96 },
      { num:91, name:'Y. Diabate',     pos:'RE',  ovr:78, age: 29, experience_years: 7, arch:'Pass Rusher',    spd:88, psr:82, tend:['edge_speed'] },
      { num:54, name:'L. Wirfs',       pos:'MLB', ovr:78, age: 27, experience_years: 5, arch:'Run Stopper',    spd:84, tak:84, awr:80 },
      { num:50, name:'J. Tryon-Shoyinka',pos:'OLB',ovr:78, age: 25, experience_years: 3,arch:'Pass Rusher',    spd:88, str:84, psr:84, tend:['edge_speed'] },
      { num:24, name:'C. Davis',       pos:'CB',  ovr:78, age: 26, experience_years: 4, arch:'Hybrid',         spd:88, cov:82 },
      { num:23, name:'Z. McCollum',    pos:'CB',  ovr:74, age: 26, experience_years: 4, arch:'Hybrid',         spd:88, cov:78 },
      { num:33, name:'A. Winfield Jr.',pos:'FS',  ovr:88, age: 29, experience_years: 7, arch:'Hybrid',         spd:84, tak:88, cov:88, awr:90, tend:['big_hitter','jump_routes','blitz_threat'] },
      { num:31, name:'M. Edwards',     pos:'SS',  ovr:78, age: 29, experience_years: 7, arch:'Hybrid',         spd:84, tak:84, cov:78 },
      { num: 3, name:'C. McLaughlin',  pos:'K',   ovr:78, age: 27, experience_years: 5, arch:'Accuracy',       str:80, awr:82 },
      { num: 8, name:'J. Camarda',     pos:'P',   ovr:84, age: 29, experience_years: 7, arch:'Power Leg',      str:90, awr:80 },
    ],
  },

  // ════════════════════════ NFC WEST ════════════════════════
  ARC: {
    abbr: 'ARC', team: 'Arizona Vipers',
    coaching: { hc: 'Jonathan Gannon', off: 'Vertical Attack', def: 'Hybrid', fourthDownAggression: 72, tempo: 'Fast', notes: ' Harrison Jr. shot plays' },
    players: [
      { num: 1, name:'Jace Branson',      pos:'QB',  ovr:78, age: 33, experience_years: 11, arch:'Game_Manager',      spd:70, acc:74, agi:73, str:80, awr:88, thp:84, tha:82, sta:86, inj:80, tend:['excellent_pocket_presence', 'conservative'] },
      { num: 15, name:'Grant Manning',      pos:'QB',  ovr:74, age: 30, experience_years: 8, arch:'Gunslinger',      spd:75, acc:77, agi:76, str:80, awr:74, thp:85, tha:82, sta:82, inj:79, tend:['loves_deep_shots','rpo_run','escape_pressure','off_platform'] },
      { num: 19, name:'Carson Blake',      pos:'QB',  ovr:77, age: 23, experience_years: 0, arch:'Field General', spd:78, acc:80, agi:79, str:82, awr:84, thp:83, tha:84, sta:84, inj:81, tend:['accurate_distributor'] },
      { num: 4, name:'Jeremiah Love',      pos:'RB',  ovr:85, age: 21, experience_years: 1, arch:'Elusive Speedster', draftYear:2026, draftRound:1, draftPick:3, draftTeam:'ARC',  spd:94, acc:93, agi:92, str:78, cat:81, awr:84, sta:88, tend:['home_run_hitter'] },
      { num: 6, name:'James Connors',      pos:'RB',  ovr:76, age: 31, experience_years: 7, arch:'Power',          spd:82, str:87, cat:78, awr:84, sta:86, tend:['break_tackles','patient_runner'] },
      { num:34, name:'Tyler Aldridge',      pos:'RB',  ovr:78, age: 23, experience_years: 1, arch:'Power',          spd:86, acc:85, str:88, awr:78 },
      { num:14, name:'M. Harrison Jr.',pos:'WR',  ovr:90, age: 30, experience_years: 8, arch:'Possession',     spd:90, str:84, cat:92, rte:88, awr:84, tend:['contested_catch','red_zone_target','crisp_routes'] },
      { num:13, name:'M. Wilson',      pos:'WR',  ovr:78, age: 25, experience_years: 3, arch:'Deep Threat',    spd:92, cat:80, rte:74, tend:['deep_threat'] },
      { num:11, name:'G. Dortch',      pos:'WR',  ovr:74, age: 24, experience_years: 2, arch:'Possession',     spd:84, cat:80, rte:74 },
      { num:88, name:'Tremaine Bridges', pos:'TE', ovr:99, age: 25, experience_years: 4, college:'Colorado State', height:76, weight:250, draftYear:2022, draftRound:2, draftPick:55, draftTeam:'ARC', arch:'Receiving', role:'Elite Mismatch Tight End', spd:86, acc:88, agi:86, str:88, cat:97, rte:94, awr:92, catchingTraffic:95, spectacularCatch:90, release:88, jump:92, sta:92, inj:86, clutch_factor:90, tend:['red_zone_target','crisp_routes','yac_threat','contested_catch'], contract:{ totalValue:92.0, incentiveCap:102.0, yearsRemaining:4, expiryYear:2030, noTradeClause:true, rollingGuarantee:48.0, annualBreakdown:[{year:2026,cash:18.0},{year:2027,cash:22.0},{year:2028,cash:25.0},{year:2029,cash:27.0}] } },
      { num:78, name:'P. Johnson',     pos:'LT',  ovr:78, age: 28, experience_years: 6, arch:'Pass Protector', str:84, awr:78 },
      { num:71, name:'E. Banks',       pos:'LG',  ovr:74, age: 26, experience_years: 4, arch:'Run Blocker',    str:84, awr:74 },
      { num:55, name:'H. Beachum',     pos:'C',   ovr:78, age: 28, experience_years: 6, arch:'Pass Protector', str:80, awr:80 },
      { num:66, name:'I. Adams',       pos:'RG',  ovr:74, age: 26, experience_years: 4, arch:'Run Blocker',    str:84, awr:74 },
      { num:74, name:'J. Jones',       pos:'RT',  ovr:78, age: 28, experience_years: 6, arch:'Pass Protector', str:84, awr:78 },
      { num:90, name:'D. Robinson',    pos:'DT',  ovr:74, age: 27, experience_years: 5, arch:'Run Stopper',    str:88, tak:80 },
      { num:99, name:'B. Sweat',       pos:'DT',  ovr:78, age: 25, experience_years: 3, arch:'Pass Rusher',    str:84, psr:84 },
      { num:55, name:'B. Williams',    pos:'LE',  ovr:78, age: 28, experience_years: 6, arch:'Pass Rusher',    spd:84, str:80, psr:84, tend:['edge_speed'] },
      { num:91, name:'D. Ojulari',     pos:'RE',  ovr:80, age: 27, experience_years: 5, arch:'Pass Rusher',    spd:88, psr:84, tend:['edge_speed'] },
      { num:54, name:'K. Wilson',      pos:'MLB', ovr:80, age: 29, experience_years: 7, arch:'Hybrid',         spd:88, tak:84, cov:80, tend:['blitz_threat'] },
      { num:47, name:'M. Pace',        pos:'OLB', ovr:74, age: 26, experience_years: 4, arch:'Hybrid',         spd:84, tak:80, cov:78 },
      { num:23, name:'S. Murphy II',   pos:'CB',  ovr:80, age: 27, experience_years: 5, arch:'Hybrid',         spd:88, cov:84, awr:78, tend:['press_man'] },
      { num:24, name:'M. Wilson',      pos:'CB',  ovr:74, age: 23, experience_years: 1, arch:'Hybrid',         spd:88, cov:78 },
      { num:30, name:'B. Baker',       pos:'FS',  ovr:84, age: 29, experience_years: 7, arch:'Hybrid',         spd:84, tak:88, cov:84, awr:84, tend:['big_hitter','jump_routes'] },
      { num:31, name:'J. Thompson',    pos:'SS',  ovr:74, age: 27, experience_years: 5, arch:'Run Stopper',    spd:80, tak:84, cov:74 },
      { num: 8, name:'C. Bauman',      pos:'K',   ovr:78, age: 27, experience_years: 5, arch:'Accuracy',       str:80, awr:82 },
      { num: 6, name:'B. Anger',       pos:'P',   ovr:84, age: 28, experience_years: 6, arch:'Directional',    str:88, awr:88 },
    ],
  },
  LAR: {
    abbr: 'LAR', team: 'Los Angeles R',
    coaching: { hc: 'Sean McVay', off: 'West Coast', def: 'Zone Coverage', fourthDownAggression: 74, tempo: 'Fast', notes: 'Heavy 11-personnel motion; Staffen vertical shots to Adair' },
    players: [
      { num: 9, name:'Mason Staffen',  pos:'QB',  ovr:95, age: 38, college:'Georgia', height:75, weight:220, experience_years:16, arch:'Gunslinger', role:'Franchise MVP Pocket Passer', spd:64, awr:99, thp:96, tha:94, throwUnderPressure:97, breakSack:78, playAction:94, sta:82, inj:78, clutch_factor:96, tend:['aggressive_deep','play_action','pocket_passer','off_platform'], contract:{ totalValue:84.0, incentiveCap:92.0, yearsRemaining:2, expiryYear:2027, noTradeClause:false, fullyGuaranteed:40.0, rollingGuarantee:28.0, annualBreakdown:[{year:2026,cash:42.0,guaranteedCash:40.0,guaranteeType:'full'},{year:2027,cash:42.0,guaranteedCash:28.0,guaranteeType:'rolling'}] }, awards:[{icon:'🏆',label:'PIXEL LEAGUE MVP',desc:'2025 Most Valuable Player',year:2025}] },
      { num:15, name:'Taye Simms',      pos:'QB',  ovr:78, age: 22, college:'Alabama', height:76, weight:215, experience_years:0, draftYear:2026, draftTeam:'LAR', draftRound:1, draftPick:13, arch:'Mobile Passer', role:'First-Round Quarterback Prospect', spd:82, agi:84, awr:72, thp:92, tha:82, throwOnRun:88, throwUnderPressure:74, breakSack:82, playAction:80, sta:88, inj:88, potential:92, developmentType:'HIGH_POTENTIAL', tend:['escape_pressure','play_action','aggressive_deep'], contract:{ totalValue:18.7, incentiveCap:21.0, yearsRemaining:4, expiryYear:2029, noTradeClause:false, rollingGuarantee:10.2, annualBreakdown:[{year:2026,cash:4.2},{year:2027,cash:4.5},{year:2028,cash:4.8},{year:2029,cash:5.2}] } },
      { num:13, name:'Stellan Benning',pos:'QB',  ovr:72, age: 28, college:'Georgia', height:70, weight:192, experience_years:3, arch:'Field General', spd:74, awr:80, thp:80, tha:78, throwOnRun:74, throwUnderPressure:70, playAction:78, sta:82, inj:82, tend:['quick_release','safe_decisions'], contract:{ totalValue:4.5, incentiveCap:5.0, yearsRemaining:1, expiryYear:2026, noTradeClause:false, rollingGuarantee:0.4, annualBreakdown:[{year:2026,cash:1.4}] } },
      { num:23, name:'Kyran Williamson',pos:'RB',  ovr:88, age: 26, college:'Notre Dame', height:69, weight:195, experience_years:4, arch:'Elusive', role:'Starting One-Cut Back', spd:90, acc:92, agi:94, str:78, cat:84, awr:82, sta:84, inj:78, juke:92, breakTackle:84, elusiveness:94, changeOfDirection:95, ballCarrying:82, bsv:84, clutch_factor:82, tend:['cutback','home_run_hitter','patient_runner'], contract:{ totalValue:22.5, incentiveCap:25.0, yearsRemaining:3, expiryYear:2028, noTradeClause:false, rollingGuarantee:11.0, annualBreakdown:[{year:2026,cash:6.5},{year:2027,cash:7.5},{year:2028,cash:8.5}] } },
      { num:24, name:'Blaine Corbin',  pos:'RB',  ovr:78, age: 26, college:'Michigan', height:68, weight:210, experience_years:3, draftYear:2024, draftTeam:'LAR', draftRound:3, draftPick:83, arch:'Power', spd:84, acc:82, agi:80, str:86, awr:78, sta:88, inj:86, cat:78, breakTackle:88, ballCarrying:86, bsv:86, tend:['break_tackles','short_yardage','pass_block'], contract:{ totalValue:6.4, incentiveCap:7.0, yearsRemaining:2, expiryYear:2027, noTradeClause:false, rollingGuarantee:2.2, annualBreakdown:[{year:2026,cash:1.8},{year:2027,cash:2.1}] } },
      { num:20, name:'Ronnell Rivas',  pos:'RB',  ovr:70, age: 27, college:'Fresno State', height:70, weight:195, experience_years:4, arch:'Receiving', spd:86, acc:88, agi:84, str:72, cat:82, rte:78, awr:74, sta:82, inj:84, juke:84, elusiveness:86, ballCarrying:76, bsv:78, tend:['pass_catcher','third_down_back','cutback'], contract:{ totalValue:1.6, incentiveCap:2.0, yearsRemaining:1, expiryYear:2026, noTradeClause:false, rollingGuarantee:0.2, annualBreakdown:[{year:2026,cash:1.1}] } },
      { num:17, name:'Dante Adair',    pos:'WR',  ovr:87, age: 33, college:'Fresno State', height:73, weight:215, experience_years:13, arch:'Route Technician', role:'Veteran Route Technician', spd:86, agi:92, cat:94, rte:98, awr:96, catchingTraffic:94, spectacularCatch:88, release:96, jump:86, sta:82, inj:80, clutch_factor:96, tend:['crisp_routes','contested_catch','red_zone_target','back_shoulder'], contract:{ totalValue:44.5, incentiveCap:49.0, yearsRemaining:1, expiryYear:2026, noTradeClause:true, rollingGuarantee:15.0, annualBreakdown:[{year:2026,cash:20.0}] } },
      { num:12, name:'Koa Nakoa',      pos:'WR',  ovr:97, age: 25, college:'Brigham Young', height:75, weight:205, experience_years:3, draftYear:2023, draftTeam:'LAR', draftRound:5, draftPick:177, arch:'Possession', role:'Elite YAC Possession Receiver', spd:90, acc:92, agi:92, str:86, cat:97, rte:91, awr:90, catchingTraffic:96, spectacularCatch:92, release:88, jump:94, sta:94, inj:88, juke:88, breakTackle:84, elusiveness:90, changeOfDirection:89, ballCarrying:88, bsv:90, clutch_factor:92, tend:['yac_threat','contested_catch','crisp_routes','red_zone_target','deep_threat'], contract:{ totalValue:80.0, incentiveCap:90.0, yearsRemaining:3, expiryYear:2028, noTradeClause:false, rollingGuarantee:42.0, annualBreakdown:[{year:2026,cash:12.0},{year:2027,cash:24.0},{year:2028,cash:28.0}] } },
      { num: 8, name:'Tavi Atwood',     pos:'WR',  ovr:74, age: 27, college:'Louisville', height:69, weight:165, experience_years:5, arch:'Deep Threat', spd:96, acc:97, agi:94, cat:80, rte:78, awr:72, release:82, jump:84, sta:86, inj:78, juke:88, elusiveness:91, tend:['deep_threat','yac_threat'], contract:{ totalValue:2.1, incentiveCap:2.7, yearsRemaining:1, expiryYear:2026, noTradeClause:false, rollingGuarantee:0.3, annualBreakdown:[{year:2026,cash:1.4}] } },
      { num:88, name:'Jalen Whitaker', pos:'WR',  ovr:76, age: 25, college:'Texas', height:73, weight:205, experience_years:2, draftYear:2024, draftTeam:'LAR', draftRound:6, draftPick:213, arch:'Possession', spd:86, acc:88, agi:84, str:72, cat:82, rte:80, awr:74, catchingTraffic:84, release:76, jump:88, sta:86, inj:88, tend:['contested_catch','crisp_routes','red_zone_target'], contract:{ totalValue:4.3, incentiveCap:4.8, yearsRemaining:2, expiryYear:2027, noTradeClause:false, rollingGuarantee:0.9, annualBreakdown:[{year:2026,cash:1.2},{year:2027,cash:1.4}] } },
      { num:19, name:'Xavian Smythe',  pos:'WR',  ovr:68, age: 27, college:'Jackson State', height:69, weight:170, experience_years:3, arch:'Slot', spd:94, acc:95, agi:93, cat:76, rte:74, awr:70, release:78, juke:88, elusiveness:90, sta:84, inj:84, tend:['deep_threat','yac_threat','return_specialist'], contract:{ totalValue:1.3, incentiveCap:1.8, yearsRemaining:1, expiryYear:2026, noTradeClause:false, rollingGuarantee:0.1, annualBreakdown:[{year:2026,cash:1.0}] } },
      { num: 4, name:'Konnor Mumford',  pos:'WR',  ovr:73, age: 23, college:'Pittsburgh', height:74, weight:205, experience_years:1, draftYear:2026, draftTeam:'LAR', draftRound:5, draftPick:156, arch:'Route Technician', spd:88, acc:90, agi:88, cat:78, rte:80, awr:68, release:76, jump:86, sta:88, inj:90, potential:82, tend:['crisp_routes','loves_medium_shots','yac_threat'], contract:{ totalValue:3.8, incentiveCap:4.4, yearsRemaining:4, expiryYear:2029, noTradeClause:false, rollingGuarantee:0.8, annualBreakdown:[{year:2026,cash:0.9},{year:2027,cash:1.0},{year:2028,cash:1.1},{year:2029,cash:1.2}] } },
      { num:89, name:'C. Allen',       pos:'TE',  ovr:78, age: 26, experience_years: 4, arch:'Receiving',      spd:80, cat:84, rte:80, awr:80 },
      { num:78, name:'A. Jackson',     pos:'LT',  ovr:80, age: 26, experience_years: 4, arch:'Pass Protector', str:84, awr:80 },
      { num:73, name:'S. Avila',       pos:'LG',  ovr:80, age: 29, experience_years: 7, arch:'Run Blocker',    str:84, awr:80 },
      { num:55, name:'B. Allen',       pos:'C',   ovr:80, age: 26, experience_years: 4, arch:'Pass Protector', str:80, awr:84 },
      { num:65, name:'K. Dotson',      pos:'RG',  ovr:80, age: 29, experience_years: 7, arch:'Run Blocker',    str:84, awr:80 },
      { num:79, name:'R. Havenstein',  pos:'RT',  ovr:80, age: 25, experience_years: 3, arch:'Pass Protector', str:84, awr:84 },
      // ── Base 3–4 defense imported from the LAR depth-chart card ──────────
      { num:92, name:'Caleb Trenton',  pos:'LE',  ovr:87, age: 26, college:'Richmond', experience_years:4, arch:'Pass Rusher', role:'Starting Left Defensive End', spd:82, acc:84, str:88, tak:84, psr:88, awr:82, sta:88, inj:86, tend:['edge_speed','gap_shoot'], contract:{ totalValue:8.4, incentiveCap:9.6, yearsRemaining:2, expiryYear:2027, noTradeClause:false, rollingGuarantee:3.2, annualBreakdown:[{year:2026,cash:4.0},{year:2027,cash:4.4}] } },
      { num:97, name:'Tariq Dalton',   pos:'LE',  ovr:75, age: 27, college:'Central Michigan', experience_years:5, arch:'Run Stopper', spd:76, str:88, tak:82, psr:72, awr:76, sta:86, inj:88, tend:['two_gap'], contract:{ totalValue:3.0, incentiveCap:3.6, yearsRemaining:1, expiryYear:2026, noTradeClause:false, rollingGuarantee:0.5, annualBreakdown:[{year:2026,cash:1.5}] } },
      { num:90, name:'Damon Farris',   pos:'DT',  ovr:83, age: 30, college:'Utah', experience_years:8, arch:'Run Stopper', role:'Starting Nose Tackle', spd:70, str:94, tak:88, psr:80, awr:84, sta:90, inj:84, tend:['two_gap','gap_shoot','bull_rush'], contract:{ totalValue:18.0, incentiveCap:20.0, yearsRemaining:2, expiryYear:2027, noTradeClause:false, rollingGuarantee:8.0, annualBreakdown:[{year:2026,cash:8.0},{year:2027,cash:8.5}] } },
      { num:93, name:'Tavian Hodge',   pos:'DT',  ovr:76, age: 24, college:'Ohio State', experience_years:2, arch:'Run Stopper', spd:74, str:86, tak:80, psr:74, awr:72, sta:86, inj:90, potential:82, tend:['two_gap'], contract:{ totalValue:5.1, incentiveCap:5.8, yearsRemaining:2, expiryYear:2027, noTradeClause:false, rollingGuarantee:1.0, annualBreakdown:[{year:2026,cash:1.5},{year:2027,cash:1.8}] } },
      { num:99, name:'Marcus Dorsey',  pos:'RE',  ovr:99, age: 31, college:'Pittsburgh', height:73, weight:285, experience_years:11, draftYear:2011, draftTeam:'STL', draftRound:1, draftPick:14, arch:'Pass Rusher', role:'Defensive Player of the Year / Sack Record Holder', spd:86, acc:90, agi:88, str:98, tak:94, psr:99, awr:99, sta:90, inj:86, powerMoves:99, finesseMoves:98, hitPower:94, clutch_factor:98, tend:['gap_shoot','bull_rush','two_gap','blitz_threat'], contract:{ totalValue:80.0, incentiveCap:88.0, yearsRemaining:3, expiryYear:2028, noTradeClause:true, fullyGuaranteed:42.0, rollingGuarantee:28.0, annualBreakdown:[{year:2026,cash:25.0},{year:2027,cash:26.0},{year:2028,cash:27.0}] }, awards:[{icon:'🏆',label:'DEFENSIVE PLAYER OF THE YEAR',desc:'2023 and 2025',year:2025},{icon:'★',label:'FIRST TEAM ALL-PRO',desc:'2023 and 2025',year:2025},{icon:'◆',label:'SINGLE-SEASON SACK RECORD',desc:'League record — 2025',year:2025}], careerStats:[{year:2025,team:'LAR',gp:17,gs:17,sk:23.5,tck:74,pdef:7}] },
      { num:51, name:'Darius Yates',    pos:'OLB', ovr:84, age: 26, college:'Tennessee', experience_years:4, arch:'Pass Rusher', role:'Starting Will Linebacker', spd:88, acc:90, agi:86, str:82, tak:84, psr:88, cov:70, awr:78, sta:88, inj:86, tend:['edge_speed','blitz_threat'], contract:{ totalValue:7.6, incentiveCap:8.8, yearsRemaining:2, expiryYear:2027, noTradeClause:false, rollingGuarantee:2.4, annualBreakdown:[{year:2026,cash:3.5},{year:2027,cash:3.9}] } },
      { num:44, name:'Jovanni Stroud',  pos:'OLB', ovr:76, age: 25, college:'North Carolina', experience_years:3, arch:'Hybrid', spd:86, acc:88, agi:84, str:78, tak:80, psr:76, cov:74, awr:74, sta:86, inj:88, tend:['edge_speed','zone_drop'], contract:{ totalValue:4.8, incentiveCap:5.5, yearsRemaining:2, expiryYear:2027, noTradeClause:false, rollingGuarantee:0.8, annualBreakdown:[{year:2026,cash:1.4},{year:2027,cash:1.7}] } },
      { num:58, name:'Warren Bell',    pos:'OLB', ovr:68, age: 24, college:'Arizona', experience_years:1, arch:'Hybrid', spd:82, acc:84, agi:80, str:74, tak:74, psr:68, cov:70, awr:66, sta:84, inj:90, potential:79, tend:['zone_drop'], contract:{ totalValue:3.0, incentiveCap:3.4, yearsRemaining:3, expiryYear:2028, noTradeClause:false, rollingGuarantee:0.5, annualBreakdown:[{year:2026,cash:0.9},{year:2027,cash:1.0},{year:2028,cash:1.1}] } },
      { num:54, name:'Noah Langston',  pos:'MLB', ovr:80, age: 28, college:'Colorado', experience_years:6, arch:'Run Stopper', role:'Starting Left Inside Linebacker', spd:82, acc:84, agi:80, str:86, tak:90, cov:78, awr:88, sta:90, inj:86, hitPower:88, tend:['big_hitter','zone_drop'], contract:{ totalValue:12.0, incentiveCap:13.4, yearsRemaining:2, expiryYear:2027, noTradeClause:false, rollingGuarantee:4.6, annualBreakdown:[{year:2026,cash:5.5},{year:2027,cash:6.0}] } },
      { num:52, name:'Gavin Stokes',   pos:'MLB', ovr:73, age: 27, college:'Iowa', experience_years:5, arch:'Run Stopper', spd:78, acc:80, agi:76, str:82, tak:84, cov:70, awr:80, sta:88, inj:88, tend:['big_hitter','zone_drop'], contract:{ totalValue:4.2, incentiveCap:4.8, yearsRemaining:1, expiryYear:2026, noTradeClause:false, rollingGuarantee:0.7, annualBreakdown:[{year:2026,cash:1.7}] } },
      { num:48, name:'Owen Spencer',   pos:'MLB', ovr:79, age: 24, college:'UCLA', experience_years:2, arch:'Hybrid', spd:84, acc:86, agi:82, str:80, tak:82, cov:80, awr:75, sta:86, inj:90, potential:84, tend:['zone_drop','blitz_threat'], contract:{ totalValue:5.7, incentiveCap:6.4, yearsRemaining:2, expiryYear:2027, noTradeClause:false, rollingGuarantee:1.1, annualBreakdown:[{year:2026,cash:1.6},{year:2027,cash:1.9}] } },
      { num:57, name:'Sincere Doyle',   pos:'MLB', ovr:72, age: 25, college:'Buffalo', experience_years:2, arch:'Run Stopper', spd:80, acc:82, agi:76, str:78, tak:80, cov:68, awr:72, sta:84, inj:88, tend:['big_hitter'], contract:{ totalValue:3.4, incentiveCap:4.0, yearsRemaining:2, expiryYear:2027, noTradeClause:false, rollingGuarantee:0.4, annualBreakdown:[{year:2026,cash:1.1},{year:2027,cash:1.3}] } },
      { num:95, name:'Marcus Granger', pos:'EDGE', ovr:99, age: 30, college:'Texas A&M', height:78, weight:272, experience_years:9, draftYear:2017, draftTeam:'CLE', draftRound:1, draftPick:1, arch:'Pass Rusher', role:'Starting SLB / Defensive End Edge Rusher', spd:91, acc:94, agi:90, str:96, tak:90, psr:99, awr:94, cov:76, sta:92, inj:90, powerMoves:98, finesseMoves:99, hitPower:92, clutch_factor:95, tend:['edge_speed','bull_rush','blitz_threat','pass_rush_power'], contract:{ totalValue:125.0, incentiveCap:138.0, yearsRemaining:4, expiryYear:2029, noTradeClause:true, fullyGuaranteed:58.0, rollingGuarantee:38.0, annualBreakdown:[{year:2026,cash:27.0,guaranteedCash:58.0,guaranteeType:'full'},{year:2027,cash:29.0,guaranteedCash:26.0,guaranteeType:'rolling'},{year:2028,cash:31.0,guaranteedCash:12.0,guaranteeType:'rolling'},{year:2029,cash:32.0,guaranteedCash:0.0,guaranteeType:'conditional'}] }, awards:[{icon:'🏆',label:'DEFENSIVE PLAYER OF THE YEAR',desc:'2023 and 2025',year:2025},{icon:'★',label:'FIRST TEAM ALL-PRO',desc:'2023 and 2025',year:2025},{icon:'◆',label:'SINGLE-SEASON SACK RECORD',desc:'League record — 2025',year:2025},{icon:'✦',label:'SACKS LEADER',desc:'Led the league — 2025',year:2025}] },
      { num:59, name:'Denzel Jefferson',pos:'OLB', ovr:74, age: 25, college:'Toledo', experience_years:3, arch:'Hybrid', spd:84, acc:86, agi:82, str:78, tak:78, psr:74, cov:76, awr:72, sta:86, inj:88, tend:['zone_drop','blitz_threat'], contract:{ totalValue:4.0, incentiveCap:4.6, yearsRemaining:1, expiryYear:2026, noTradeClause:false, rollingGuarantee:0.4, annualBreakdown:[{year:2026,cash:1.5}] } },
      { num:49, name:'Kendrick Tatum II',pos:'OLB', ovr:70, age: 27, college:'Florida State', experience_years:4, arch:'Hybrid', spd:82, acc:84, agi:80, str:76, tak:76, psr:70, cov:72, awr:70, sta:84, inj:86, tend:['edge_speed'], contract:{ totalValue:2.2, incentiveCap:2.8, yearsRemaining:1, expiryYear:2026, noTradeClause:false, rollingGuarantee:0.2, annualBreakdown:[{year:2026,cash:1.0}] } },
      { num:21, name:'Jamal Whitfield', pos:'CB',  ovr:81, age: 28, college:'Kentucky', experience_years:6, arch:'Hybrid', spd:90, acc:92, agi:90, cov:86, awr:82, tak:76, press:84, manCoverage:86, zoneCoverage:82, sta:88, inj:86, tend:['press_man','jump_routes'], contract:{ totalValue:9.0, incentiveCap:10.4, yearsRemaining:2, expiryYear:2027, noTradeClause:false, rollingGuarantee:3.2, annualBreakdown:[{year:2026,cash:4.1},{year:2027,cash:4.5}] } },
      { num:25, name:'Khalil Kendrick',pos:'SS',  ovr:80, age: 27, college:'Georgia Tech', experience_years:5, arch:'Ball Hawk', spd:88, acc:90, agi:86, cov:84, awr:82, tak:84, hitPower:86, zoneCoverage:86, sta:88, inj:88, tend:['big_hitter','zone_drop'], contract:{ totalValue:7.2, incentiveCap:8.2, yearsRemaining:2, expiryYear:2027, noTradeClause:false, rollingGuarantee:2.1, annualBreakdown:[{year:2026,cash:3.2},{year:2027,cash:3.6}] } },
      { num:36, name:'Darius McClain', pos:'SS',  ovr:74, age: 26, college:'Louisiana', experience_years:4, arch:'Run Stopper', spd:84, acc:86, agi:82, cov:76, awr:76, tak:86, hitPower:88, zoneCoverage:76, sta:86, inj:88, tend:['big_hitter','blitz_threat'], contract:{ totalValue:3.8, incentiveCap:4.4, yearsRemaining:1, expiryYear:2026, noTradeClause:false, rollingGuarantee:0.5, annualBreakdown:[{year:2026,cash:1.5}] } },
      { num:32, name:'Kendall Cross',  pos:'FS',  ovr:84, age: 30, college:'Utah', experience_years:8, arch:'Ball Hawk', role:'Starting Free Safety', spd:90, acc:92, agi:88, cov:90, awr:92, tak:78, zoneCoverage:92, manCoverage:78, sta:90, inj:86, tend:['zone_drop','jump_routes'], contract:{ totalValue:18.0, incentiveCap:20.0, yearsRemaining:2, expiryYear:2027, noTradeClause:false, rollingGuarantee:7.5, annualBreakdown:[{year:2026,cash:8.0},{year:2027,cash:8.5}] } },
      { num:30, name:'Elliot James',   pos:'FS',  ovr:72, age: 25, college:'Boston College', experience_years:3, arch:'Ball Hawk', spd:84, acc:86, agi:82, cov:78, awr:78, tak:72, zoneCoverage:80, sta:84, inj:88, tend:['zone_drop'], contract:{ totalValue:3.5, incentiveCap:4.0, yearsRemaining:1, expiryYear:2026, noTradeClause:false, rollingGuarantee:0.3, annualBreakdown:[{year:2026,cash:1.2}] } },
      { num:22, name:'Trevon Maxwell',pos:'CB',  ovr:93, age: 26, college:'Washington', experience_years:4, arch:'Hybrid', role:'Starting Right Cornerback', spd:94, acc:95, agi:94, cov:95, awr:88, tak:78, press:94, manCoverage:95, zoneCoverage:88, sta:90, inj:88, tend:['press_man','jump_routes'], contract:{ totalValue:18.5, incentiveCap:21.0, yearsRemaining:3, expiryYear:2028, noTradeClause:false, rollingGuarantee:9.0, annualBreakdown:[{year:2026,cash:6.0},{year:2027,cash:6.3},{year:2028,cash:6.7}] } },
      { num:27, name:'Elijah Foster Jr.',pos:'CB', ovr:78, age: 25, college:'Mississippi State', experience_years:3, arch:'Ball Hawk', spd:92, acc:94, agi:90, cov:82, awr:76, tak:70, press:78, manCoverage:84, zoneCoverage:76, sta:86, inj:84, tend:['jump_routes','bait_throw'], contract:{ totalValue:5.2, incentiveCap:6.0, yearsRemaining:2, expiryYear:2027, noTradeClause:false, rollingGuarantee:1.0, annualBreakdown:[{year:2026,cash:1.6},{year:2027,cash:1.8}] } },
      { num:38, name:'Zane Mercer',   pos:'CB',  ovr:73, age: 27, college:'Colorado State', experience_years:4, arch:'Hybrid', spd:88, acc:90, agi:86, cov:78, awr:74, tak:74, press:76, manCoverage:78, zoneCoverage:74, sta:84, inj:86, tend:['press_man'], contract:{ totalValue:2.8, incentiveCap:3.4, yearsRemaining:1, expiryYear:2026, noTradeClause:false, rollingGuarantee:0.3, annualBreakdown:[{year:2026,cash:1.1}] } },
      { num:43, name:'Qasim Lawson',  pos:'CB',  ovr:80, age: 24, college:'Penn State', experience_years:2, arch:'Hybrid', spd:90, acc:92, agi:88, cov:84, awr:72, tak:72, press:80, manCoverage:82, zoneCoverage:80, sta:86, inj:90, potential:85, tend:['press_man','jump_routes'], contract:{ totalValue:5.8, incentiveCap:6.6, yearsRemaining:2, expiryYear:2027, noTradeClause:false, rollingGuarantee:1.2, annualBreakdown:[{year:2026,cash:1.7},{year:2027,cash:2.0}] } },
      { num:26, name:'Jordan Wilkes',  pos:'CB',  ovr:72, age: 23, college:'Rutgers', experience_years:1, arch:'Hybrid', spd:86, acc:88, agi:84, cov:76, awr:68, tak:68, press:72, manCoverage:74, zoneCoverage:72, sta:84, inj:90, potential:80, tend:['zone_drop'], contract:{ totalValue:3.2, incentiveCap:3.8, yearsRemaining:3, expiryYear:2028, noTradeClause:false, rollingGuarantee:0.6, annualBreakdown:[{year:2026,cash:0.9},{year:2027,cash:1.0},{year:2028,cash:1.1}] } },
      { num: 2, name:'J. Karty',       pos:'K',   ovr:80, age: 26, experience_years: 4, arch:'Power Leg',      str:88, awr:78 },
      { num: 6, name:'E. Hekker',      pos:'P',   ovr:80, age: 30, experience_years: 8, arch:'Directional',    str:84, awr:84 },
    ],
    depthChart: {
      // The authored order mirrors the attached Base 3–4 card. The renderer
      // still exposes normal swap controls, so this is the default only.
      QB: ['9|Mason Staffen', '15|Taye Simms', '13|Stellan Benning'],
      RB: ['23|Kyran Williamson', '24|Blaine Corbin', '20|Ronnell Rivas'],
      WR: ['12|Koa Nakoa', '17|Dante Adair', '88|Jalen Whitaker', '19|Xavian Smythe', '8|Tavi Atwood', '4|Konnor Mumford'],
      TE: ['89|C. Allen'],
      OL: ['78|A. Jackson', '73|S. Avila', '55|B. Allen', '65|K. Dotson', '79|R. Havenstein'],
      DL: ['92|Caleb Trenton', '90|Damon Farris', '99|Marcus Dorsey', '97|Tariq Dalton', '93|Tavian Hodge'],
      LB: ['51|Darius Yates', '54|Noah Langston', '48|Owen Spencer', '95|Marcus Granger', '44|Jovanni Stroud', '52|Gavin Stokes', '58|Warren Bell', '57|Sincere Doyle', '59|Denzel Jefferson', '49|Kendrick Tatum II'],
      CB: ['21|Jamal Whitfield', '22|Trevon Maxwell', '27|Elijah Foster Jr.', '38|Zane Mercer', '43|Qasim Lawson', '26|Jordan Wilkes'],
      S: ['25|Khalil Kendrick', '36|Darius McClain', '32|Kendall Cross', '30|Elliot James'],
      K: ['2|J. Karty'],
      P: ['6|E. Hekker'],
      // Role-specific aliases preserve the source card's terminology for
      // scouting, future formation tools, and handbook copy.
      LDE: ['92|Caleb Trenton', '97|Tariq Dalton'],
      NT: ['90|Damon Farris', '93|Tavian Hodge'],
      RDE: ['99|Marcus Dorsey', '93|Tavian Hodge'],
      WLB: ['51|Darius Yates', '44|Jovanni Stroud', '58|Warren Bell'],
      LILB: ['54|Noah Langston', '52|Gavin Stokes'],
      RILB: ['48|Owen Spencer', '57|Sincere Doyle'],
      SLB: ['95|Marcus Granger', '59|Denzel Jefferson', '49|Kendrick Tatum II'],
      LCB: ['21|Jamal Whitfield'],
      RCB: ['22|Trevon Maxwell', '27|Elijah Foster Jr.', '38|Zane Mercer'],
      NB: ['43|Qasim Lawson', '26|Jordan Wilkes'],
      // Modern gameplay family: both DE spots and the strong-side edge are
      // edge rushers, even though the source card uses LDE/RDE/SLB labels.
      EDGE: ['92|Caleb Trenton', '99|Marcus Dorsey', '95|Marcus Granger'],
    },
    defensiveFormations: [
      {
        id: 'lar_base_34',
        label: 'Base 3–4',
        front: '3–4 Tite',
        coverage: 'Cover 3 Match',
        personnel: '3 DL · 4 LB · 2 CB · 2 S',
        description: 'Three bigs protect the inside linebackers while the edge pair sets the run wall. Best on early downs.',
        calls: ['cover_3_match', 'mlb_cross_fire_3', 'run_contain'],
      },
      {
        id: 'lar_nickel_335',
        label: 'Nickel 3–3–5',
        front: '3–3–5 Odd',
        coverage: 'Fire Zone',
        personnel: '3 DL · 3 LB · 5 DB',
        description: 'Bring a slot defender into the pressure picture without sacrificing a deep safety. Use against spread sets.',
        calls: ['nickel_fire', 'zone_blitz', 'cover_3_match'],
      },
      {
        id: 'lar_dime_326',
        label: 'Dime 3–2–6',
        front: '3–2–6',
        coverage: 'Quarters',
        personnel: '3 DL · 2 LB · 6 DB',
        description: 'Six defensive backs bracket vertical routes on obvious passing downs. The light box gives up some run leverage.',
        calls: ['dime', 'cover_4_quarters', 'dime_blitz_3'],
      },
      {
        id: 'lar_goal_line',
        label: 'Goal Line',
        front: '6–2 Bear',
        coverage: 'Zero Man',
        personnel: '6 DL · 2 LB · 3 DB',
        description: 'Cover every interior gap and force a winner outside. Save this call for short-yardage and the red zone.',
        calls: ['goal_line', 'engage_8', 'zero_blitz'],
      },
    ],
  },
  SF4: {
    abbr: 'SF4', team: 'San Francisco 4',
    coaching: { hc: 'Kyle Shanahan', off: 'West Coast', def: 'Hybrid', fourthDownAggression: 74, tempo: 'Average', notes: 'Motion-heavy zone-running scheme; YAC after the catch' },
    players: [
      { num:13, name:'B. Purdy',       pos:'QB',  ovr:88, age: 28, experience_years: 6, arch:'Field General',  spd:80, agi:84, str:80, awr:90, thp:84, tha:92, sta:88, inj:84, tend:['quick_release','play_action','safe_decisions','escape_pressure'] },
      { num:14, name:'B. Allen',       pos:'QB',  ovr:74, age: 25, experience_years: 3, arch:'Field General',  spd:74, awr:80, thp:80, tha:84 },
      { num:23, name:'C. McCaffrey',   pos:'RB',  ovr:96, age: 27, experience_years: 5, arch:'Receiving',      spd:92, acc:92, agi:96, str:80, cat:96, awr:90, sta:88, inj:78, tend:['pass_catcher','cutback','home_run_hitter','break_tackles'] },
      { num:28, name:'I. Guerendo',    pos:'RB',  ovr:78, age: 24, experience_years: 2, arch:'Power',          spd:88, str:88, awr:74 },
      { num:13, name:'M. Evans',       pos:'WR',  ovr:90, age: 30, experience_years: 8, arch:'Possession',     spd:88, str:96, cat:90, rte:84, awr:90, tend:['contested_catch','red_zone_target','deep_threat'] },
      { num: 5, name:'J. Jennings',    pos:'WR',  ovr:78, age: 24, experience_years: 2, arch:'Possession',     spd:84, cat:84, rte:78 },
      { num:11, name:'B. Aiyuk',       pos:'WR',  ovr:88, age: 30, experience_years: 8, arch:'Route Technician', spd:90, agi:92, cat:88, rte:90, awr:84, tend:['crisp_routes','yac_threat'] },
      { num:85, name:'G. Kittle',      pos:'TE',  ovr:96, age: 28, experience_years: 6, arch:'Receiving',      spd:84, str:88, cat:92, rte:90, awr:96, tend:['yac_threat','red_zone_target','contested_catch'] },
      { num:74, name:'T. Williams',    pos:'LT',  ovr:96, age: 30, experience_years: 8, arch:'Pass Protector', str:88, agi:84, awr:96, tend:['anchor'] },
      { num:75, name:'A. Banks',       pos:'LG',  ovr:80, age: 28, experience_years: 6, arch:'Run Blocker',    str:84, awr:80, tend:['pull_blocker'] },
      { num:73, name:'J. Brendel',     pos:'C',   ovr:78, age: 27, experience_years: 5, arch:'Pass Protector', str:80, awr:80 },
      { num:78, name:'D. Burford',     pos:'RG',  ovr:78, age: 25, experience_years: 3, arch:'Run Blocker',    str:84, awr:78 },
      { num:79, name:'C. McKivitz',    pos:'RT',  ovr:78, age: 27, experience_years: 5, arch:'Pass Protector', str:84, awr:78 },
      { num:97, name:'N. Bosa',        pos:'LE',  ovr:96, age: 29, experience_years: 7, arch:'Pass Rusher',    spd:90, str:90, psr:96, tak:88, awr:92, tend:['edge_speed','bull_rush','blitz_threat'] },
      { num:99, name:'J. Hargrave',    pos:'DT',  ovr:84, age: 28, experience_years: 6, arch:'Pass Rusher',    str:88, psr:88, awr:84, tend:['gap_shoot','bull_rush'] },
      { num:55, name:'M. Robinson',    pos:'DT',  ovr:78, age: 27, experience_years: 5, arch:'Run Stopper',    str:88, tak:80 },
      { num:91, name:'L. Floyd',       pos:'RE',  ovr:80, age: 29, experience_years: 7, arch:'Pass Rusher',    spd:88, str:84, psr:84, tend:['edge_speed'] },
      { num:54, name:'F. Warner',      pos:'MLB', ovr:99, age: 30, experience_years: 8, arch:'Hybrid',         spd:90, str:84, tak:96, cov:92, awr:99, tend:['zone_drop','blitz_threat','big_hitter'] },
      { num:57, name:'D. Greenlaw',    pos:'OLB', ovr:88, age: 29, experience_years: 7, arch:'Hybrid',         spd:88, tak:90, cov:84, awr:84, tend:['big_hitter'] },
      { num:21, name:'C. Ward',        pos:'CB',  ovr:84, age: 26, experience_years: 4, arch:'Hybrid',         spd:88, cov:86, awr:80, tend:['press_man'] },
      { num:22, name:'D. Lenoir',      pos:'CB',  ovr:80, age: 26, experience_years: 4, arch:'Hybrid',         spd:88, cov:84, awr:80 },
      { num: 4, name:'T. Hufanga',     pos:'FS',  ovr:84, age: 25, experience_years: 3, arch:'Hybrid',         spd:84, tak:88, cov:84, awr:84, tend:['big_hitter','blitz_threat'] },
      { num:31, name:'J. Mustapha',    pos:'SS',  ovr:78, age: 27, experience_years: 5, arch:'Run Stopper',    spd:84, tak:86, cov:78 },
      { num: 6, name:'J. Moody',       pos:'K',   ovr:80, age: 28, experience_years: 6, arch:'Power Leg',      str:88, awr:80 },
      { num: 2, name:'M. Wishnowsky',  pos:'P',   ovr:84, age: 30, experience_years: 8, arch:'Directional',    str:88, awr:88 },
    ],
  },
  SEA: {
    abbr: 'SEA', team: 'Seattle S',
    coaching: { hc: 'Mike Macdonald', off: 'Vertical Attack', def: 'Hybrid', fourthDownAggression: 74, tempo: 'Average', notes: 'Macdonald disguised pressures; Darnold deep-shot offense' },
    players: [
      { num:14, name:'Sam Flash',     pos:'QB',  ovr:84, age: 29, experience_years: 7, arch:'Gunslinger',     spd:78, agi:80, str:90, awr:82, thp:96, tha:84, sta:88, inj:84, tend:['aggressive_deep','off_platform','escape_pressure'] },
      { num: 7, name:'D. Lock',        pos:'QB',  ovr:72, age: 28, experience_years: 6, arch:'Mobile Passer',  spd:80, awr:76, thp:84, tha:78 },
      { num: 7, name:'K. Walker III',  pos:'RB',  ovr:84, age: 26, experience_years: 4, arch:'Power',          spd:88, str:88, cat:78, awr:80, sta:86, tend:['break_tackles','patient_runner'] },
      { num:22, name:'Z. Charbonnet',  pos:'RB',  ovr:78, age: 24, experience_years: 2, arch:'Receiving',      spd:84, cat:84, agi:88, tend:['pass_catcher'] },
      { num:16, name:'T-Bone Horten',     pos:'WR',  ovr:76, age: 27, experience_years: 5, arch:'Route Technician', spd:80, cat:81, rte:81, awr:80, tend:['crisp_routes','deep_threat'] },
      { num: 10, name:'Coop Clutch',     pos:'WR',  ovr:86, age: 27, experience_years: 5, arch:'Possession',     spd:86, str:86, cat:88, rte:80, awr:84, tend:['contested_catch','red_zone_target','deep_threat'] },
      { num:11, name:'Jax Enson',pos:'WR',  ovr:97, age: 25, experience_years: 3, arch:'Route Technician', spd:97, agi:97, cat:94, rte:94, awr:92, tend:['yac_threat','crisp_routes'] },
      { num:88, name:'A. Fant',        pos:'TE',  ovr:78, age: 25, experience_years: 3, arch:'Receiving',      spd:84, cat:84, rte:78, awr:80 },
      { num:77, name:'C. Cross',       pos:'LT',  ovr:84, age: 27, experience_years: 5, arch:'Pass Protector', str:84, agi:84, awr:84 },
{ num: 56, name: 'Quinn Nelson', pos: 'LG', ovr: 94, arch: 'Run Blocker', role: 'Franchise Elite Anchor', age: 30, birthday: '1996-03-19', college: 'Notre Dame', height: 77, weight: 330, experience_years: 8, clutch_factor: 96, draftYear: 2018, draftTeam: 'IND', draftRound: 1, draftPick: 6, spd: 64, acc: 72, agi: 70, str: 97, awr: 96, sta: 94, inj: 93, blk: 95, leadBlocking: 96, impactBlocking: 97, pbp: 91, rbp: 96, pbf: 90, rbf: 94, potential: 94, contract: { totalValue: 80.0, incentiveCap: 84.0, yearsRemaining: 1, expiryYear: 2027, noTradeClause: true, rollingGuarantee: 60.0, annualBreakdown: [ { year: 2026, cash: 20.0 } ] }, awards: [ { icon: "🏆", label: "ALL-IRON SELECTION", desc: "First-Team All-Pro Dominator", year: 2024 } ] },
      { num:55, name:'O. Oluwatimi',   pos:'C',   ovr:78, age: 27, experience_years: 5, arch:'Pass Protector', str:80, awr:80 },
      { num:67, name:'A. Lucas',       pos:'RG',  ovr:74, age: 26, experience_years: 4, arch:'Run Blocker',    str:84, awr:74 },
      { num:68, name:'G. Fant',        pos:'RT',  ovr:78, age: 27, experience_years: 5, arch:'Pass Protector', str:84, awr:78 },
      { num:97, name:'J. Reed',        pos:'DT',  ovr:84, age: 26, experience_years: 4, arch:'Run Stopper',    str:90, tak:88, psr:80, awr:84, tend:['two_gap'] },
      { num:91, name:'L. Murphy',      pos:'DT',  ovr:80, age: 29, experience_years: 7, arch:'Pass Rusher',    str:84, psr:84, tend:['gap_shoot'] },
      { num:55, name:'B. Mafe',        pos:'LE',  ovr:84, age: 26, experience_years: 4, arch:'Pass Rusher',    spd:88, str:84, psr:88, tend:['edge_speed'] },
      { num:52, name:'D. Hall',        pos:'RE',  ovr:78, age: 26, experience_years: 4, arch:'Pass Rusher',    spd:88, psr:84, tend:['edge_speed'] },
      { num:54, name:'B. Wagner',      pos:'MLB', ovr:88, age: 28, experience_years: 6, arch:'Run Stopper',    spd:84, tak:96, cov:80, awr:96, tend:['big_hitter'] },
      { num:42, name:'T. Knight',      pos:'OLB', ovr:78, age: 25, experience_years: 3, arch:'Hybrid',         spd:84, tak:84, cov:78 },
      { num:21, name:'Dev Spoon', pos:'CB',  ovr:87, age: 25, experience_years: 3, arch:'Hybrid',         spd:89, cov:88, awr:83, tend:['press_man'] },
      { num:23, name:'R. Bryant',      pos:'CB',  ovr:78, age: 27, experience_years: 5, arch:'Hybrid',         spd:88, cov:80 },
      { num: 3, name:'Jules Love',        pos:'FS',  ovr:80, age: 28, experience_years: 6, arch:'Ball Hawk',      spd:86, cov:84, awr:80 },
      { num: 6, name:'Nick Emman',       pos:'SS',  ovr:89, age: 24, experience_years: 2, arch:'Run Stopper',    spd:87, tak:89, cov:88 },
      { num: 6, name:'C. Nwosu',       pos:'SS',  ovr:74, age: 24, experience_years: 2, arch:'Run Stopper',    spd:80, tak:84, cov:74 },
      { num: 5, name:'J. Myers',       pos:'K',   ovr:84, age: 26, experience_years: 4, arch:'Accuracy',       str:84, awr:88 },
      { num: 9, name:'M. Dickson',     pos:'P',   ovr:96, age: 30, experience_years: 8, arch:'Power Leg',      str:96, awr:90 },
    ],
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Convenience accessors
// ─────────────────────────────────────────────────────────────────────────────

// Keep the authored 2026 roster compatible with the editor's full defensive
// OVR contract without changing any authored OVR values.
backfillAuthoredDefensiveRatings(
  Object.values(ROSTER_DB_2026).flatMap(team => team.players),
);

/** All teams as an array (stable order). */
export const ALL_ROSTERS_2026: TeamRoster2026[] = Object.values(ROSTER_DB_2026);

/** Look up a team's full roster + coaching by 3-letter abbreviation. */
export function getTeamRoster(abbr: string): TeamRoster2026 | undefined {
  return ROSTER_DB_2026[abbr];
}

/** Pull the depth chart at a given position for a team, sorted by overall (desc). */
export function getDepthChart(abbr: string, pos: Position): RatedPlayer[] {
  const team = ROSTER_DB_2026[abbr];
  if (!team) return [];
  return team.players.filter(p => p.pos === pos).sort((a, b) => b.ovr - a.ovr);
}

/** First non-injured starter at a position — used by injury auto-substitution.
 * Accepts either the persisted player-key array or a Set so callers can pass
 * `fr.injuries.map(i => i.playerKey)` without losing the lookup guarantee. */
export function getStarter(
  abbr: string,
  pos: Position,
  injuredKeys: ReadonlySet<string> | readonly string[] = [],
): RatedPlayer | undefined {
  const unavailable = injuredKeys instanceof Set ? injuredKeys : new Set(injuredKeys);
  return getDepthChart(abbr, pos).find(p => !unavailable.has(`${abbr}|${p.num}|${p.pos}`));
}


// Invoke canon overrides now that ROSTER_DB_2026 is fully initialized.
// Note: ALL_ROSTERS_2026 holds the same object refs, so its entries see the patch too.
const _POSITION_ARCHETYPE_REPAIRS: ReadonlyArray<
  readonly [teamAbbr: string, playerName: string, position: Position, archetype: Archetype]
> = [
  ['BUF', 'Tristan Bennett', 'LB', 'Coverage LB'],
  ['MIA', 'Gavin Dunlap', 'TE', 'Vertical'],
  ['MIA', 'Wyatt Kendrick', 'TE', 'Blocking'],
  ['NEP', 'Malik Hawthorne', 'WR', 'Possession'],
  ['HOU', 'Derrick Meadows', 'QB', 'Game_Manager'],
  ['HOU', 'Devon Moncreif', 'RB', 'Power'],
  ['HOU', 'Felix Newton', 'RG', 'Run Blocker'],
  ['HOU', 'Austin Sterling', 'MLB', 'Coverage LB'],
  ['HOU', 'Jared Stanford', 'CB', 'Man Specialist'],
  ['HOU', 'Jordan Pierce', 'CB', 'Man Specialist'],
  ['IND', 'Marcus Clement', 'RE', 'Run Stopper'],
  ['IND', 'Jordan Tuim', 'LE', 'Run Stopper'],
  ['IND', 'Christian Adams', 'MLB', 'Coverage LB'],
  ['TEN', 'Gavin Sterling', 'TE', 'Vertical'],
  ['TEN', 'Darian Blackwood', 'TE', 'Blocking'],
  ['DET', 'Jack Crawford', 'MLB', 'Coverage LB'],
];

function _applyPositionArchetypeRepairs(): void {
  for (const [teamAbbr, playerName, position, archetype] of _POSITION_ARCHETYPE_REPAIRS) {
    const player = ROSTER_DB_2026[teamAbbr]?.players.find(
      entry => entry.name === playerName && entry.pos === position,
    );
    if (!player) {
      throw new Error(`Missing roster archetype repair target: ${teamAbbr} ${playerName} (${position})`);
    }
    player.arch = archetype;
  }
}

_applyPositionArchetypeRepairs();
_applyCoachingCanon();
_ensureCompleteCoachingStaff();

