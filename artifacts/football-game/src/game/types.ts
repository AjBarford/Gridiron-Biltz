import type { RatedPlayer, OffensiveStyle, Tempo, SharedPlayerPersonality, Position, Archetype } from './roster2026';
import type { StaffProfile } from './staffProfile';
import type { EraId } from './eras';
import type { BadgeId, DevelopmentTrait, DNATendency, RankedBadge } from './dna';
import type { CrowdReactionKey } from './audio';

export interface Vec2 { x: number; y: number; }

export type LiveMomentumMomentKind =
  | 'third_down_stop'
  | 'red_zone_stand'
  | 'explosive_play'
  | 'sack'
  | 'turnover';

/** Short-lived presentation state for a meaningful completed snap. */
export interface LiveMomentumMoment {
  kind: LiveMomentumMomentKind;
  team: 'home' | 'away';
  label: string;
  commentary: string;
  crowdReaction: CrowdReactionKey;
  accent: string;
  strength: number;
  timer: number;
}

export type PlayerRole =
  | 'QB' | 'RB' | 'FB' | 'WR' | 'TE'
  | 'C' | 'LG' | 'RG' | 'LT' | 'RT'
  | 'LE' | 'DT' | 'RE' | 'EDGE' | 'DL'
  | 'MLB' | 'OLB' | 'LB'
  | 'CB' | 'DB' | 'FS' | 'SS' | 'S'
  | 'K' | 'P';
export type PlayerStyle = 'Cannon Arm' | 'Scrambler' | 'Tank' | 'Technician' | 'Speed' | 'Power';

export interface PlayerDNAProfile {
  tendencies?: DNATendency[];
  badges?: RankedBadge[];
  development?: DevelopmentTrait;
  signatureBadge?: BadgeId;
}

export interface PlayerPersonaProfile extends SharedPlayerPersonality {}

export interface Player {
  id: number;
  name: string;
  position?: string | Position;
  overall?: number;
  arch?: Archetype;
  num?: number;

  morale?: PlayerMorale;
  contract?: PlayerContract;
  persona?: PlayerPersonaProfile;
  dna?: PlayerDNAProfile;
  rankedBadges?: RankedBadge[];
  injury?: Injury;
  retired?: boolean;
  seasonStats?: SeasonStat;
  career?: PlayerCareer;

  // Runtime fields used by GameEngine must be present on every spawned player.
  x: number;
  y: number;
  aiAggression?: number;
  accelRate?: number;
  angularVel?: number;
  rotation?: number;
  ragdoll?: boolean;
  currentRoute?: string;
  vx: number;
  vy: number;
  role: PlayerRole;
  isOffense: boolean;
  weight: number;
  maxSpeed: number;
  isCarrier: boolean;
  isTackled: boolean;
  tackleTimer: number;
  routePoints: Vec2[];
  routeIndex: number;
  routeActive: boolean;
  number: number;
  isUserControlled: boolean;
  blockTarget: number | null;
  coverTarget: number | null;
  engaged: boolean;
  engagedTimer: number;
  facingRight: boolean;
  animFrame: number;
  animTimer: number;
  style: PlayerStyle;
  age: number;
  stamina: number;
  scrambleTime?: number;
  gapAssignment: 'A' | 'B' | 'C' | null;
  jukeCooldown: number;
  hurdleTimer: number;
  stiffArmTimer: number;
  spinCooldown?: number;
  tackleSlideTimer?: number;
  wrJamTimer?: number;
  isSpy?: boolean;
  boostTimer: number;
  boostCooldown: number;
  hitStickTimer: number;
  blockerState?: 'idle' | 'engaged' | 'holding' | 'losing' | 'resetting';
  rushState?: 'stance' | 'mirror' | 'drive' | 'edge_win' | 'inside_counter'
    | 'disengage' | 'stalemate' | 'sack' | 'engage' | 'shear' | 'break';
  rushMove?: 'bull' | 'swim' | 'rip' | 'spin';
  stuntPartner?: number | null;
  wrState?: WrState;
  ratings?: RatedPlayer;
  coachOff?: OffensiveStyle;
  coachTempo?: Tempo;
  coachAggr?: number;
  spriteAnim?: 'idle' | 'run' | 'throw' | 'catch' | 'tackle' | 'dive' | 'celebrate'
    | 'sprint' | 'backpedal' | 'cut' | 'shotgun_set' | 'handoff' | 'pitch'
    | 'slide' | 'kneel' | 'celebrate2' | 'celebrate3' | 'injured';
  trajectoryPoints?: any[];
  receiverPassingWindows?: any[];
  touchJoystick?: { getX(): number; getY(): number };
}

export interface Ball {
  trajectoryPoints: any[];
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  spin: number; spinDir: number;
  carrier: Player | null;
  inFlight: boolean; landed: boolean; incomplete: boolean; shadow: number;
  tipped: boolean; tipTimer: number;
}

// ── Enhanced Franchise Types (add near the bottom) ───────────────────────
export interface PlayerContract {
  salary: number;      // Annual wage in millions or thousands
  yearsLeft: number;   // Remaining contract duration
  guaranteed?: number; // Total guaranteed money left
  isDeadMoney?: boolean; // Flag if contract is counting against cap after cut
}

export interface FreeAgent {
  player: RatedPlayer;
  /** Asking annual salary in millions. */
  salaryM: number;
  signed: boolean;
  signedTeamIdx?: number;
  demandedYears: number;
  loyaltyModifier: number;
  marketInterest: number;
  /** Legacy alias used by older UI drafts. */
  contractAsk?: PlayerContract;
  interest?: number;
}

/** Hand-authored modern-era free-agent board (generic names). */
export type ModernFreeAgentName =
  | 'Tyson Hill'
  | 'Darian Slayton'
  | 'Kevin Moore'
  | 'Tyler Decker'
  | 'Braden Wagner'
  | 'Jon Bosa'
  | 'Brennan Cooks'
  | 'Rahim Mostert'
  | 'Kellan Hunt'
  | 'Julian Smith'
  | 'Colton Robinson'
  | 'Hudson Reddick'
  | 'Landon Floyd'
  | 'Jalen Poyer'
  | 'Jaden Peppers';

export interface OwnerEconomy {
  cash: number;
  revenue: number;
  expenses: number;
  ticketPrice: number;
  fanEngagement: number;
  stadiumLevel: number;     // 1-10
  capacity: number;
}

export interface TeamHistory {
  championships: number;
  playoffAppearances: number;
  totalWins: number;
  totalLosses: number;
  allTimeRecord: string;
}

export interface TeamStanding {
  teamIdx: number;
  wins: number; losses: number; ties: number;
  pf: number; pa: number;
  divWins: number; divLosses: number; divTies: number;
  confWins: number; confLosses: number; confTies: number;
}

export interface LeaderRow {
  player: RatedPlayer;
  teamIdx: number;
  stat: SeasonStat;
  value: number;
}

// ==============================
// TYPES v3.2 (FIXED CORE MODEL)
// ==============================

export type PlayerMoraleState =
  | "Happy"
  | "Neutral"
  | "Frustrated"
  | "Demanding"
  | "Toxic";

export interface PlayerMorale {
  state: PlayerMoraleState;
  value: number;
}

// ------------------------------
// SEASON STATS (UPGRADED)
// ------------------------------
export interface SeasonStat {
  season: number;
  teamId: number;
  gamesPlayed: number;

  // ── Passing ──
  passingYards?: number;
  passAtt?: number;
  passComp?: number;
  touchdowns?: number; // Passing TDs
  interceptionsThrown?: number;
  sacksAllowed?: number;

  // ── Rushing ──
  rushingYards?: number;
  rushingAtt?: number;
  rushingLong?: number;
  rushingTouchdowns?: number;
  fumblesLost?: number;

  // ── Receiving (Missing completely) ──
  receptions?: number;
  receivingYards?: number;
  receivingLong?: number;
  receivingTouchdowns?: number;
  targets?: number;

  // ── Defense & Interceptions ──
  tackles?: number;
  tacklesForLoss?: number;
  sacks?: number;
  interceptionsCaught?: number;
  forcedFumbles?: number;
  fumblesRecovered?: number;
  passesDefended?: number;
  defensiveTouchdowns?: number;

  // ── Kicker / Punter season aggregates ──────────────────────────────────
  fgAtt?: number;
  fgMade?: number;
  fgLng?: number;
  xpAtt?: number;
  xpMade?: number;
  punts?: number;
  puntYds?: number;
  puntLng?: number;
  netPuntYds?: number;
  puntI20?: number;

  // ── Return Game (Missing completely) ──
  kickReturns?: number;
  kickReturnYards?: number;
  kickReturnTouchdowns?: number;
  puntReturns?: number;
  puntReturnYards?: number;
  puntReturnTouchdowns?: number;

  // ── Advanced analytics ──
  epa?: number;
  successPlays?: number;
  explosivePlays?: number;
}


// ------------------------------
// CAREER HISTORY (PLAYER CARD FIX)
// ------------------------------
export interface PlayerCareer {
  seasons: SeasonStat[];
}

// ------------------------------
// CONTRACT / INJURY / RETIREMENT (UPGRADED)
// ------------------------------
export interface Injury {
  type: "Minor" | "Major" | "SeasonEnding";
  gamesOut: number;
  active: boolean;
}

// ------------------------------
// TEAM RECORD (FIXED NAME ISSUE)
// ------------------------------
export interface SeasonRecord {
  wins: number;
  losses: number;
}

export interface Team {
  id: number;
  name: string;
  rating: number;

  players: Player[];

  record: SeasonRecord; // FIXED: was missing elsewhere

  chemistry?: number;
}

// ------------------------------
// GAME / MATCHUP FIX (YOUR ERROR)
// ------------------------------
export interface Matchup {
  homeTeamId: number;
  awayTeamId: number;
  week: number;
  homeScore?: number;
  awayScore?: number;
  played: boolean;
  round?: number;
  conference?: string;
  rewardsApplied?: boolean;
  homeConversionSummary?: any;
  [key: string]: any;
}
// ------------------------------
// FRANCHISE STATE (UPGRADED)
// ------------------------------
export interface FranchiseState {
  season: number;
  week: number;
  champion: number | null;
  userTeamIdx: number;
  fired: boolean;
  teams: Team[];
  schedule: Matchup[];
  playoffs: Matchup[];
  draftClass: Player[];
  freeAgents: FreeAgent[];
  feed: string[];
  eraId?: EraId;
  /** Optional compatibility fields for the detailed FranchiseState owner office. */
  ownerMode?: boolean;
  gridironCoins?: number;
  /** Versioned granular owner pricing plan; legacy summaries remain below. */
  ownerPricing?: import('./franchise').OwnerPricingPlan;
  ticketPrice?: number;
  parkingPrice?: number;
  sodaPrice?: number;
  promoType?: 'bobblehead' | 'tshirt' | 'mittens' | 'alumni' | 'scarf' | 'hoodie' | 'hat' | 'beanie' | 'poster' | 'pennant' | 'none';
  gateLevel?: number;
  renovationPending?: boolean;
  tvDealSigned?: boolean;
  stadiumCapacity?: number;
  ownerRevenueSeason?: number;
}

export interface Particle {
  x: number; y: number;
  vx: number; vy: number;
  life: number; maxLife: number;
  color: string; size: number;
  type: 'turf' | 'hit' | 'confetti' | 'star' | 'weather';
  gravity: number;
}

export interface RosterPlayer { num: number; name: string; age?: number; style?: PlayerStyle; }
export interface NFLTeam {
  offenseRank?: number;
  rankLevel?: any;
  name: string;
  city: string;
  abbr: string;
  tier: 'High School' | 'College' | 'Pro'; // 👈 Add this line
  primary: string;
  grades?: Record<string, number>;        // e.g. { "Math": 92, "Athletics": 88 }
  nilBalance?: number;                    // College only
  relationships?: Array<{ name: string; level: number; type: string }>;
  secondary: string;
  textColor: string;
  /** Optional override for the procedural logo shape assigned to this team. */
  logoShape?: string;
  /** Optional 1–3 character monogram shown inside the logo instead of the abbr. */
  logoMonogram?: string;
  roster?: Partial<Record<PlayerRole, RosterPlayer[]>>;
}

export type PlayId =
  // inside run
  | 'hb_dive' | 'qb_sneak' | 'tush_push' | 'iso' | 'inside_zone' | 'power' | 'draw' | 'trap' | 'counter'
  // outside run
  | 'outside_zone' | 'toss_sweep' | 'jet_sweep' | 'stretch' | 'wildcat'
  // short pass
  | 'slant' | 'hitch' | 'short_out' | 'drag' | 'curl_flat' | 'checkdown_screen' | 'stick'
  // medium pass
  | 'crossing' | 'mesh' | 'smash' | 'spacing' | 'te_seam' | 'post' | 'flood'
  // deep pass
  | 'pa_post' | 'pa_boot' | 'double_move' | 'corner' | 'four_verts' | 'go_route' | 'fade' | 'hail_mary'
  // screen / option
  | 'screen' | 'wr_screen' | 'option' | 'rpo';

/** Pre-snap formation controlling QB/RB alignment. */
export type PlayFormation =
  | 'under_center' | 'shotgun' | 'pistol' | 'i_form' | 'empty' | 'wildcat';

export type PlayCategory =
  | 'run_inside' | 'run_outside'
  | 'short_pass' | 'medium_pass' | 'deep_pass'
  | 'screen' | 'option';

/**
 * Play-call UI tabs used by GameEngine.
 * Root row (mobile + PC): suggested, types, formation, favorites, recent.
 * Type cards drill into: run, short_pass, long_pass, pa.
 * Legacy category tabs remain valid for older saves.
 */
export type PlayTab =
  | 'suggested' | 'types' | 'formation' | 'favorites' | 'recent'
  | 'run' | 'short_pass' | 'medium_pass' | 'deep_pass' | 'long_pass'
  | 'screen' | 'option' | 'pa';

export const PLAY_CALL_ROOT_TABS: readonly PlayTab[] = [
  'suggested', 'run', 'long_pass', 'short_pass', 'favorites',
];

export const PLAY_TYPE_TABS: readonly PlayTab[] = [
  'run', 'long_pass', 'short_pass', 'pa',
];

export const PLAY_TAB_LABEL: Record<PlayTab, string> = {
  suggested: 'BEST',
  types: 'PLAY TYPE',
  formation: 'FORM',
  favorites: 'FAVS',
  recent: 'RECENT',
  run: 'RUN',
  short_pass: 'SHORT',
  medium_pass: 'MED',
  deep_pass: 'DEEP',
  long_pass: 'LONG',
  screen: 'SCREEN',
  option: 'OPTION',
  pa: 'PA / TRICK',
};

export function isPlayCallRootTab(tab: PlayTab): boolean {
  return (PLAY_CALL_ROOT_TABS as readonly string[]).includes(tab);
}

export interface Play {
  id: PlayId;
  name: string;
  isRun: boolean;
  description: string;
  category?: PlayCategory;
  /** Pre-snap formation — shapes QB/RB/WR alignment before snap. */
  formation?: PlayFormation;
}

/** Actions that are meaningful for a locked Career athlete. */
export type CareerGameplayAction =
  | 'move' | 'sprint' | 'snap' | 'pass' | 'carrier'
  | 'route' | 'block' | 'rush' | 'coverage' | 'kick' | 'punt';

/**
 * The concise contract shown to a Career player before and during a snap.
 * Keep this presentation- and input-facing data together so desktop prompts
 * and touch controls cannot drift into different role assumptions.
 */
export interface CareerAssignmentCue {
  position: string;
  unit: 'offense' | 'defense' | 'special';
  title: string;
  preSnap: string;
  live: string;
  actions: readonly CareerGameplayAction[];
}

export type DefPlayId =
  | 'man_coverage'|'cover_2'|'zone_blitz'|'engage_8'|'cover_3'
  | 'quarter'|'nickel_blitz'|'goal_line'|'run_contain'
  // defense v3
  | 'cover_4'|'dime'|'tampa_2'|'zero_blitz'
  // defensive concept package — pressure, match, and front-specific calls
  | 'db_fire_2'|'sam_will_blitz'|'dime_blitz_3'|'mike_blitz_0'
  | 'mlb_cross_fire_3'|'cover_4_quarters'|'cover_3_match'
  | 'cover_2_trap'|'man_free'|'nickel_fire'|'double_a_gap';

export interface DefPlay { id: DefPlayId; name: string; description: string; }

/**
 * The live meaning of a defensive call.  This is intentionally independent of
 * the presentation name so old saves can continue to store a DefPlay while
 * the engine gets a stable set of football responsibilities.
 */
export type DefensiveShell = 'single_high' | 'two_high' | 'quarters' | 'zero';
export type DefensiveCoverage = 'man' | 'zone' | 'match';
export type DefensiveRushIntent = 'four_man' | 'five_man' | 'six_man' | 'seven_man' | 'eight_man';
export type DefensiveLeverage =
  | 'inside' | 'outside' | 'trail' | 'press' | 'over_top'
  | 'flat' | 'hook' | 'seam' | 'spy' | 'box';
export type DefensiveRunFit = 'gap' | 'spill' | 'box' | 'contain' | 'alley' | 'light_box';
export type DefensiveAssignmentTransition = 'lock' | 'carry' | 'pass_off' | 'rally' | 'robber';

export interface DefensiveSchemeSemantics {
  shell: DefensiveShell;
  coverage: DefensiveCoverage;
  rushIntent: DefensiveRushIntent;
  rushCount: number;
  boxCount: number;
  leverage: DefensiveLeverage;
  runFit: DefensiveRunFit;
  underneath: 'man' | 'flat_hook' | 'hook_curl' | 'match' | 'empty';
  deep: 'none' | 'halves' | 'thirds' | 'quarters' | 'middle';
  handoff: boolean;
  conservative: boolean;
  pressure: boolean;
  scrambleReaction: 'spy' | 'contain' | 'rally' | 'late';
}

export interface DefensiveAssignment extends DefensiveSchemeSemantics {
  call: DefPlayId;
  responsibility: string;
  /** Resolved team/era personality, kept as public football language for UI and AI. */
  identityLabel?: string;
  identityPressureBias?: number;
  identityRunCommitment?: number;
  identityAdjustmentSpeed?: number;
  leverageSide?: 'inside' | 'outside' | 'top' | 'bottom';
  targetId?: number | null;
  zoneX?: number;
  zoneY?: number;
  state: 'pre_snap' | 'carry' | 'break' | 'pass_off' | 'rally' | 'recover';
}

export type GamePhase =
  | 'landing' | 'guest_warning' | 'favorite_team' | 'tutorial'
  | 'main_menu' | 'coming_soon' | 'settings_menu' | 'conquest_hub' | 'play_now_sub' | 'team_select'
  | 'legends_select' | 'legends_profile' | 'legends_moments' | 'legends_intro'
  | 'legends_complete' | 'legends_failed'
  | 'customization_hub' | 'customization_player_editor' | 'customization_team_editor'
  | 'match_prep' | 'match_prep_roster' | 'match_prep_depthchart' | 'sliders' | 'player_customize'
  | 'opening_video' | 'commentary' | 'broadcast_intro' | 'tunnel_entrance' | 'intro' | 'coin_toss' | 'kickoff' | 'simulate_until_on_field'
  | 'cpu_punt' | 'cpu_field_goal'
  | 'play_call' | 'huddle' | 'pre_snap' | 'live' | 'pass_mode' | 'ball_in_air'
  | 'tackle_anim' | 'replay' | 'result' | 'touchdown' | 'turnover' | 'fumble_scramble' | 'pause' | 'game_over' | 'highlight_reel'
  | 'halftime_show'       // ← Big-Game halftime concert (Q2 → Q3 transition)
  | 'kick_meter' | 'penalty' | 'penalty_anim' | 'post_td_choice' |
  // ── Franchise Mode phases ──
   'franchise_hub' | 'franchise_standings' | 'franchise_schedule'
  | 'franchise_results'
  | 'franchise_playoffs'
  | 'franchise_champion' | 'franchise_stats' | 'franchise_freeagency' | 'franchise_draft_lobby' | 'franchise_draft' | 'franchise_draft_class_edit'

  // ── Advanced Franchise & Eras ──
  | 'franchise_slot_select' | 'franchise_new_era' | 'franchise_new_role' | 'franchise_new_team' | 'franchise_staff_choice' | 'franchise_staff_preset' | 'franchise_staff_create' | 'franchise_staff_summary' | 'franchise_owner' | 'franchise_gm' | 'franchise_coach' | 'franchise_gameplan'

  // ── New roster / staff screens ──
  | 'franchise_roster' | 'franchise_boxscores' | 'franchise_depthchart' | 'franchise_coaching_carousel' | 'franchise_team_card'

  // ── High-IQ Franchise Extensions (Missing Systems Added) ──
  | 'franchise_contract_negotiation' // Dedicated front-office screen for mid-season re-signings
  | 'franchise_trade_center'        // Dedicated UI for building package trades and picking targets
  | 'franchise_history_hall'        // Retro record book tracking past champions, MVPs, and rings
  | 'franchise_league_awards'       // Screen displaying MVP, OPOY, DPOY voting races
  | 'franchise_training_camp'       // Preseason player development drills and stat boosts
  | 'franchise_finance_dashboard'   // Stadium upgrades, ticket pricing, and concession tracking

  // ── Playoff System ──
  | 'playoff_setup'
  | 'playoff_bracket'
  | 'playoff_game'
  | 'playoff_results'
  | 'checkPlayoffBracketClick'
  | 'drawPlayoffBracket'

  // ── Trades ──
  | 'franchise_trade'

  // ── Auto-GM ──
  | 'franchise_auto_gm'

  // ── Practice Mode ──
  | 'practice_setup'
  | 'practice'
  | 'practice_eval'

  // ── Minigames ──
  | 'minigames_menu'

  // ── Player profile overlay ──
  | 'player_profile'

  // Career Mode phases
  | 'career_hub' | 'career_slot_menu' | 'career_create' | 'career_home'| 'career_upgrade' | 'career_shop' | 'career_relationships' | 'career_trophy_room'
  | 'coin_store'  // ── Gridiron Coin Store (main menu) ──
  // Customization Phase 4
  | 'customization_coach_editor'
  // Customization Phase 5 — Roster Saves & Roster Select
  | 'customization_saves'
  | 'customization_roster_select'
  // Customization Phase 6 — My Player (create-a-player appearance editor)
  | 'customization_my_player'
  // Customization — Era Roster Editor (team counts/rosters/coaching/stadiums per era)
  | 'customization_era_editor'
  // ── Career Game Phases (Phase 1 Player Lock) ──
  /** Depth-chart + role summary shown before the player enters a career game. */
  | 'career_pregame'
  /** Post-game career report: XP earned, trust delta, objectives, stats. */
  | 'career_results'
  /** Weekly Career Mode plan — commitments are confirmed once before advancing. */
  | 'career_week_plan'
  // ── New Franchise phases ──
  /** Contract negotiation screen — re-sign / cut / extend player contracts. */
  | 'franchise_contract'
  // ── New Career phases ──
  /** Career free agency — spend coins to sign with a new BLF team. */
  | 'career_fa'
  /** Read-only roster list for the career team (HS/College/Pro). */
  | 'career_roster_view'
  /** Read-only depth chart for the career team (HS/College/Pro). */
  | 'career_depth_chart'
  // ── Scouting combine mini-game ──
  | 'combine_menu'
  // ── Career Road to Greatness / Draft Trajectory ──
  | 'career_road_to_greatness'
  // ── Hall of Fame viewer (career + franchise) ──
  | 'career_hof'
  | 'franchise_hof'
  // ── Franchise Team Accomplishments ──
  | 'franchise_accomplishments'
  | 'franchise_injured_list'
  | 'franchise_facilities'
  | 'franchise_coordinators'
  | 'franchise_coach_card'
  | 'franchise_hire_coach'
  | 'franchise_history'
  /** Preseason week hub — sim/play preseason games. */
  | 'franchise_preseason'
  /** Roster cut week — trim to 53 + optional practice squad. */
  | 'franchise_roster_cut'
  /** Bye-week hub — user's team has the week off. */
  | 'franchise_bye_week'
  /** ESPN-style franchise news feed. */
  | 'franchise_news'
  /** ESPN-style career news feed. */
  | 'career_news'
  /** Team card modal — shows offense/defense/scoring rank, playoff %, injuries, leaders. */
  | 'franchise_team_card'
  /** Franchise Preview — confirms team/staff/era details before creating the save. */
  | 'franchise_preview';

// ── Per-player stat line tracked across the whole game ──
export interface PlayerStatLine {
  team: 'home' | 'away';
  role: PlayerRole;
  name: string;
  num: number;
  abbr?: string; // team abbreviation for color lookup in stat cards

  // ── Passing ──
  passAtt: number;
  passComp: number;
  passYds: number;
  passTD: number;
  passInt: number;
  sacksAllowed?: number; // Added to track QB pressure or Offensive Line efficiency

  // ── Rushing ──
  rushAtt: number;
  rushYds: number;
  rushTD: number;

  // ── Receiving ──
  rec: number;
  recYds: number;
  recTD: number;

  // ── Base Defense ──
  tackles: number;
  sacks: number;
  ints: number;

  // ── Extended stats (optional — populated where tracked) ─────────────────
  fumbles?: number;
  passLng?: number;
  rushLng?: number;
  recLng?: number;
  recTgt?: number;
  tfl?: number;
  pbu?: number;
  ff?: number;
  fr?: number;
  intYds?: number;
  assists?: number;
  fumblesLost?: number;       // Added for backfield/receiver turnover logic
  defensiveTD?: number;       // Added for accurate Pick-6/Scoop-and-Score logs
  /** Assignment-aware career grading counters. */
  blocks?: number;
  assignmentWins?: number;
  assignmentMistakes?: number;
  missedTackles?: number;
  drops?: number;

  // ── Kicker / Punter / Special Teams ─────────────────────────────────────
  fgAtt?: number;
  fgMade?: number;
  fgLng?: number;
  xpAtt?: number;
  xpMade?: number;
  punts?: number;
  puntYds?: number;
  puntLng?: number;
  netPuntYds?: number;
  puntI20?: number;

  // ── Return Game Aggregates ──
  kickRet?: number;
  kickRetYds?: number;
  kickRetLng?: number;
  kickRetTD?: number;         // FIXED: Was missing touchdown tracking for kick returns
  puntRet?: number;          // FIXED: Punt returns were completely unmapped
  puntRetYds?: number;
  puntRetLng?: number;
  puntRetTD?: number;

  // ── Advanced analytics ──
  epa?: number;
  successPlays?: number;
  explosivePlays?: number;
}

export type Difficulty = 'Rookie' | 'Pro' | 'All-Star' | 'Champion' | 'Hall of Fame';
export type Weather = 'Clear' | 'Rain' | 'Snow' | 'Thin Air';
export type TimeOfDay = 'Day' | 'Afternoon' | 'Night';
export type JerseyType = 'Home' | 'Away' | 'Alt' | 'Throwback' | 'Rivalry' | 'Rush';
export type GameLanguage = 'en' | 'es' | 'pt' | 'ja' | 'fr';

export interface GameSliders {
  qbAccuracy: number;
  aiPassRush: number;
  /** How tightly zone defenders honor their landmarks before a declared run/scramble. */
  zoneDiscipline: number;
  /** How strongly teammates use staggered pursuit/support lanes instead of piling onto one tackle. */
  teamwork: number;
  speedThreshold: number;
  commentaryVolume: number;
  /** Catch difficulty: higher values make contested and routine catches less forgiving. */
  catchDifficulty: number;
  /** Tackle assistance window: higher values give the controlled defender a cleaner wrap window. */
  tackleAssist: number;
  /** Ball security: higher values reduce carrier fumble risk. */
  ballSecurity: number;
  /** Snap-to-snap stamina drain multiplier. */
  fatigueRate: number;
  /** Live injury frequency multiplier. */
  injuryRate: number;
  /** Penalty frequency when penalties are enabled. */
  penaltyFrequency: number;
  /** Weather impact on ball handling, kicking, and traction. */
  weatherImpact: number;
  /** Offensive run-block effectiveness. */
  runBlocking: number;
  /** Defensive coverage tightness. */
  passCoverage: number;
  /** Kicker meter forgiveness. */
  kickAccuracy: number;
  hotSeatMode: boolean;
  commentaryEnabled: boolean;
  onScreenKeyboard: 'auto' | 'on' | 'off';
  /** Random | Male Only | Female Only — controls ref gender assignment in spawnRefs() */
  refereeGender: 'random' | 'male' | 'female';
  /**
   * Phase 1 v2 engine feature flag. When true, Game.tsx mounts the new
   * modular engine in `src/game/v2/` instead of the legacy GameEngine.
   * Defaults to false so existing Franchise/Career/Practice keep working.
   * See `src/game/v2/README.md` for the v2 architecture.
   */
  useV2Engine: boolean;
  /**
   * Auto-Trade mode. When true, incoming CPU trade offers are automatically
   * accepted/rejected during week simulation based on value delta.
   * When false (Manual), offers queue in the GM panel for user review.
   */
  autoTrade: boolean;
  /**
   * Pass Mode B — Timed Catch (§3D). When true, a shrinking timing ring appears
   * over the intended receiver after the throw. Press Space at the right moment
   * for a catch bonus; miss the window for a penalty. Default false (Mode A).
   */
  passModeB: boolean;
  /**
   * Menu Music. When true, background music loops on the main menu and
   * related screens. Automatically fades out when a game starts.
   */
  menuMusicEnabled: boolean;
  /**
   * Quarter length in minutes. Options: 1,2,3,4,5,8,10,12,15. Default 5.
   * Old saves without this field default to 5.
   */
  quarterLength: number;
  /**
   * Play Style (Madden-style control scope).
   * full     — user controls both offense and defense (default).
   * offense  — user controls only when their team has the ball; defense is fully AI.
   * defense  — user controls only when defending; offense is fully AI.
   * moments  — user controls only on big-moment plays (red zone, 4th down, late close game).
   * Career Mode ignores this setting (player lock always applies).
   */
  playStyle: 'full' | 'offense' | 'defense' | 'moments';
  /**
   * Auto Snap (offense only). When true the ball snaps automatically after a
   * short realistic delay, so the user doesn't have to press SNAP manually.
   */
  autoSnap: boolean;
  /**
   * Penalties toggle. When ON, flag calls trigger the cinematic referee
   * announcement + Accept/Decline choice screen. When OFF, penalties are
   * silently skipped — game flows continuously.
   */
  penaltiesEnabled: boolean;
  /** Injuries toggle. When OFF, no in-game tackle injuries occur. */
  injuriesEnabled: boolean;
  /** Auto-Sub. When ON, coach automatically substitutes the backup when a starter is injured. */
  autoSubEnabled: boolean;
  /**
   * Camera perspective mode.
   *   broadcast   — classic side-scrolling tracking at 1.0 zoom (default).
   *   madden      — behind-offense vertical presentation, 1.15→0.95 dynamic zoom.
   *   allpro_zoom — cinematic low-angle locked at 1.3 zoom for tackle drama.
   */
  cameraMode: 'broadcast' | 'overhead' | 'madden' | 'allpro_zoom';
}

/** Data describing a pending flag call waiting for the accept/decline screen. */
export interface PendingPenalty {
  name: string;           // "OFFSIDE" | "HOLDING" | "PASS INTERFERENCE" | etc.
  fullLabel: string;      // "Defense #55 — 5 Yard Penalty"
  yards: number;          // yards moved (positive = benefit to non-offending team)
  autoFirstDown: boolean; // automatic first down (e.g. DPI)
  onOffense: boolean;     // true if the foul is committed by the offense
  userIsOffense: boolean; // true when user controls the offensive team this play
  userGetsChoice: boolean;// true when non-offending team == user → show accept/decline
  playerNum: number;      // jersey # of the flagged player
  // Pre-penalty state snapshot (for decline / play stands)
  preFP: number; preDown: number; preDist: number; preLOS: number;
  // Possession before the play — restored on accepted defensive penalty so a
  // turnover that occurred during the flagged play is correctly nullified.
  prePossession?: 'home' | 'away';
  // Preview text under accept/decline buttons
  acceptPreview: string;  // e.g. "1st & 10 at OPP 42"
  declinePreview: string; // e.g. "3rd & 5 at OWN 38"
}

/**
 * Result of a CPU punt or field-goal attempt, computed once up front from the
 * kicker/punter's actual ratings + current weather, then played out visually
 * over a couple seconds before resolveCPUPunt/resolveCPUFG applies it to the
 * game state. Keeps "what happens" (attribute-driven math) and "how it looks"
 * (formation render) decoupled, same split as kickMeter → endKickoff.
 */
export interface CPUKickPreview {
  type: 'punt' | 'fg';
  kickerName: string;
  kickerArch: string;
  distance: number;        // punt: yards kicked. fg: attempt distance.
  hangTime: number;        // punt only — seconds ball is in the air
  isTouchback: boolean;    // punt only
  isInside20: boolean;     // punt only
  isShanked: boolean;      // punt only — poor accuracy roll
  returnYards: number;     // punt only — net return yards (0 if fair catch/touchback)
  returnerName: string;    // punt only
  isGood: boolean;         // fg only — kick result
  isBlocked: boolean;      // fg only — rare blocked kick
  weatherNote: string;     // short flavor string, e.g. "Snow knocked it down short"
}

/** Universal text-input field IDs (Career Mode name entry, etc.) */
export type TextFieldId =
  | ''
  | 'first' | 'last' | 'nick' | 'pron' 
  | 'staffFirst' | 'staffLast' | 'staffDisplay' | 'staffNick' | 'staffHome' | 'staffAlma' 
  | 'cpe_first' | 'cpe_last' | 'cpe_award_label' | 'cpe_award_desc' | 'cpe_history_team'
  | 'cte_name' | 'cte_city' | 'cte_stadium_name' | 'cte_logo_monogram'
  | 'cce_name' | 'cce_age' | 'cce_oc' | 'cce_dc' | 'cce_stc' | 'cce_gm_name' | 'cce_gm_age'
  | 'rsv_name'
  | 'cmp_first' | 'cmp_last' | 'cmp_jersey'
  | 'ere_first' | 'ere_last' | 'ere_hc_name' | 'ere_stadium_name' | 'ere_teamcount';

export interface GameSettings {
  weather: Weather;
  timeOfDay: TimeOfDay;
  language: GameLanguage;
  highContrast: boolean;
  reducedMotion: boolean;
  largeText: boolean;
  /** When false, locker-room morale does not move after games. */
  playerMoraleEnabled?: boolean;
  /** When false, work ethic / coachability stay neutral in progression. */
  playerPersonaEnabled?: boolean;
  /** Cuts shake, extra loops, and decorative flashes to save battery. */
  lowPowerMode?: boolean;
}

export interface Camera {
  x: number;
  y: number;
  zoom: number;
  targetZoom: number;
  shakeX: number;
  shakeY: number;
  shakeMag: number;
  shakeFade: number;

  // ── Add These Broadcast Fields to Clear Your Active Error ──
  activeAngle: 'BLIMP_WIDE' | 'SIDELINE_CRANE' | 'LOW_TRACKING' | 'Broadcast';
  angleTimer: number;
  strobeFlashIntensity: number;
  targetX?: number;
  targetY?: number;
  trackingStiffness?: number;
}

/**
 * SMFE Phase B — locks pass intent at fire time.
 * Created at throwBall() / doOffensePassAI() / checkdown sites; consumed by
 * Play Resolver (decides commentary cause) and instant replay; cleared in endPlay().
 */
// SMFE Phase C — PlayState envelope. Single source of truth for the per-play
// lifecycle. Set in setupPlay, mutated at known transitions (snap/release/
// catch/tackle/score), cleared in endPlay. Subsystems that previously read
// scattered booleans (isCarrier, ball.inFlight, phase) can now read this.
export type PlayKind = 'run' | 'pass' | 'screen' | 'option' | 'special';
export type BallStatus = 'with_qb' | 'in_air' | 'with_carrier' | 'loose' | 'dead';
export type PlayEvent =
  | 'snap' | 'handoff' | 'release' | 'catch' | 'tackle'
  | 'fumble' | 'interception' | 'touchdown' | 'incomplete' | 'sack';

/** Shared per-snap memory used by Quick Play, Franchise, Career, and Legends. */
export interface SnapMemory {
  playId: string | null;
  kind: PlayKind;
  snapClock: number;
  down: number;
  distance: number;
  fieldPosition: number;
  /** Last few called play ids so CPU adaptation and UI share one ring. */
  recentPlayIds?: string[];
}

export type SaveExitChoice = 'save_and_exit' | 'exit_without_saving' | 'cancel';

export interface ModeObjective {
  id: string;
  label: string;
  detail: string;
}

export interface RivalryMatchup {
  homeAbbr: string;
  awayAbbr: string;
  isRivalry: boolean;
  intensity: number;
  label: string;
}

export interface PlayState {
  playId: string | null;        // selectedPlay.id at snap
  kind: PlayKind;
  snapClock: number;            // s.timeRemaining seconds at snap (read-only after init)
  ballStatus: BallStatus;
  primaryCarrierId: number | null;
  lastEvent: PlayEvent;
  lastEventAt: number;          // s.phaseTimer of the most recent transition
}

// SMFE Phase D — Wide Receiver state machine. Each WR/TE/non-carrier RB
// runs through a discrete state per frame. Drives ball-tracking override,
// catch-type classification, sprite animation, and convoy-block selection.
// Computed centrally in `_updateWRStates()`; never set ad-hoc.
export type WrState =
  | 'pre_snap'        // before snap; not running
  | 'route_running'   // route active, ball not in air
  | 'ball_tracking'   // ball in air; this WR is heading to landing zone
  | 'contest_mode'    // ball in air + defender within 35px of landing
  | 'catch_attempt'   // ball within reach (z<22, dist<30) — catch resolves THIS frame
  | 'after_catch'     // isCarrier — YAC mode
  | 'blocking'        // run-play convoy (routeActive=false + blockTarget set)
  | 'fail_state';     // just dropped/missed catch (resets after a beat)

export type PassCause =
  | 'pending'        // ball still in flight
  | 'caught'         // intended (or any) receiver caught it
  | 'dropped'        // on-target throw, receiver hands failed
  | 'overthrown'     // ball landed beyond all receivers
  | 'broken_up'      // defender contested + caused incompletion
  | 'batted'         // tipped at line of scrimmage
  | 'intercepted'    // defender caught it
  | 'incomplete';    // generic / unknown (fallback)

export interface ActivePassState {
  /** Player.id of the receiver the QB targeted, or null if scramble-checkdown. */
  intendedReceiverId: number | null;
  /** Player.id of the throwing QB (used by stats hooks). */
  qbId: number | null;
  /** World-space target coordinates locked at fire time. */
  targetX: number;
  targetY: number;
  /** s.phaseTimer at moment of release. */
  releaseTime: number;
  /** Updated as the play resolves; read by `_resolveIncompletePass(cause)`. */
  cause: PassCause;
  /** World-space distance (px) from QB to aim point at release; drives the deep-ball catch penalty. */
  throwDepth?: number;
  /** Throwing QB's "tha" (throw accuracy) rating at release; offsets the deep-ball catch penalty. */
  qbAccuracy?: number;
}

export interface GameState {
  phase: GamePhase;
  yardsToGain: number; 
  /** Active field wind speed vector magnitude multiplier. */
  windSpeed?: number;
  /** Active field wind heading direction in radians. */
  windAngle?: number;
  down: number; distance: number; fieldPosition: number; snapFieldPosition: number;
  homeScore: number; awayScore: number;
  quarter: number; timeRemaining: number;
  clockRunning: boolean;       // true while ball is in play (stops on incomplete, OOB, TO, etc.)
  homeTimeouts: number;        // timeouts remaining this half (resets to 3 at halftime)
  awayTimeouts: number;
  homeTeam: NFLTeam; awayTeam: NFLTeam;
  possession: 'home' | 'away';
  selectedPlay: Play | null;
  selectedDefPlay: DefPlay | null;
  /** User-facing defensive personality for the current opponent, if resolved. */
  activeDefensiveIdentityLabel?: string;
  /** User-facing CPU coordinator context for the current play-call phase. */
  activeCoordinatorRole?: 'OC' | 'DC';
  activeCoordinatorArchetype?: string;
  activeCoordinatorTendency?: string;
  /** Short-lived explanation shown after halftime evidence is applied. */
  coordinatorAdjustmentMessage?: string;
  coordinatorAdjustmentTimer?: number;
  difficulty: Difficulty;
  settings: GameSettings;
  sliders: GameSliders;
  homeJersey: JerseyType;
  awayJersey: JerseyType;
  customPlayerStyles: Partial<Record<PlayerRole, PlayerStyle>>;
  favoriteTeamIdx: number;
  guestMode: boolean;
  userName: string;
  /** Global unified Gridiron Coins wallet — earned in all modes, spent in the store. */
  gridironCoins: number;
  tutorialActive: boolean;
  tutorialStep: number;
  tutorialCategory: string;
  tutorialLessons: any[];
  tutorialProgress: number;
  tutorialError: string | null;
  tutorialMiniDrillActive: boolean;
  tutorialDrillScore: number;
  /** Modal coaching state for a live tutorial task. */
  tutorialPopup: 'instructions' | 'completed' | null;
  tutorialPopupMessage: string;
  comingSoonText: string;
  /** Persistent fictional Legends campaign progress. */
  legendsProgress?: import('./legends').LegendProgress;
  legendsSelectedMomentId?: string;
  legendsLastObjective?: string;
  prevMenuPhase: GamePhase;
  phaseTimer: number; resultText: string; firstDownMarker: number;
  selectedTeam1: number; selectedTeam2: number; selectedDifficulty: number;
  /** League options chosen before a new franchise. */
  ownerModeEnabled?: boolean;
  salaryCapEnabled?: boolean;
  fantasyDraftEnabled?: boolean;
  /** Quick Play historical context. Franchise eras remain owned by franchise state. */
  playNowEraId?: EraId;
  playNowYear?: number;
  /** Quick Play-only depth-chart overrides, keyed by `${teamAbbr}|${positionGroup}`.
   *  Loaded from the device-local, era/year-scoped Quick Play store; never
   *  shared with Franchise/Career saves. */
  playNowDepthChartOrder?: Record<string, string[]>;
  menuCursor: number; lastGainYards: number;
  tdAnimTimer: number; turnoverText: string;
  tdScorerName: string; tdScorerPos: string; tdYards: number;
  controlledTeam: 'home' | 'away';
  pausePrevPhase: GamePhase;
  commentaryStep: number;
  coinTossWinner: 'home' | 'away' | null;
  coinTossUserPick: 'heads' | 'tails' | null;
  coinTossResult: 'heads' | 'tails' | null;
  coinTossElect: 'receive' | 'kick' | null;
  kickingTeam: 'home' | 'away';
  // Special teams
  kickMeterType: 'punt' | 'fg' | 'kickoff';
  kickMeterPhase: 0 | 1 | 2;
  kickMeterAccuracy: number;
  kickMeterPower: number;
  // CPU punt/FG presentation — computed once (attributes + weather) then
  // played out on-field over a short timer before resolveCPU{Punt,FG} applies it.
  cpuKickPreview: CPUKickPreview | null;
  // Penalty
  penaltyFlag: boolean;
  pendingPenalty: PendingPenalty | null;
  // Pre-snap adjustment maps (cleared on snap)
  hotRoutes: Map<string, string>;          // playerId → route name
  preSnapAdjustments: Map<string, number>; // playerId → motion offset
  lineOfScrimmage: number;                 // x-coord of LOS this play
  offsideWarningTimer: number;             // cooldown before second offside call
  falseStartTimer: number;                 // cooldown before second false-start call
  // Sequencing / AI memory
  lastPlayIsRun: boolean;
  consecutiveRunGains: number;
  // ── Franchise Mode ──
  /** Active franchise save, or null if not in Franchise Mode. */
  franchise: import('./franchise').FranchiseState | null;
  /** True while a franchise game is being played (intercepts game_over). */
  franchiseActiveGame: boolean;
  /** Last set of simmed results — shown on the franchise_results screen. */
  franchiseSimResults: import('./franchise').Matchup[];
  // CPU coaching warning — pulses when the CPU coordinator adjusts to a run-stop call
  cpuAdjustWarning: boolean;
  cpuAdjustTimer: number;
  // Last completed tackle classification — drives HUD chip + box score flavor
  lastTackleType?: 'wrap' | 'hitstick' | 'dive' | 'shoulder';
  lastTackleHudTimer: number;  // seconds remaining to show the chip
  // Active offensive playbook tab in the play-call screen
  playCallTab: PlayTab;
  /** IDs of plays favorited by the user — persisted to localStorage. */
  playbookFavorites: PlayId[];
  /** Last 10 plays the user actually called — persisted to localStorage. */
  playbookRecent: PlayId[];
  /** Vertical scroll offset (rows) within the active tab's play list. */
  playbookScrollOffset: number;
  /** First tap previewed a play; second tap on the same card snaps. */
  playCallPreviewArmed: boolean;
  // Sideline atmosphere
  sidelineReaction: 'none' | 'cheer' | 'frustration' | 'celebrate' | 'groan';
  sidelineTimer: number;
  // Momentum / Heat Check
  momentumHome: number;     // 0..100
  momentumAway: number;     // 0..100
  heatCheckTeam: 'home' | 'away' | null; // currently active heat check (boost lasts the drive)
  heatCheckTimer: number;   // seconds remaining (max 30s safety cap)
  /** Transient, result-driven cue shown under the scorebug; never changes gameplay. */
  liveMomentumMoment?: LiveMomentumMoment;
  // Celebrations triggered after big plays — drives the on-screen animation
  celebrationName: '' | 'Rakai Dance' | 'Backflip Surf' | 'Zombieland' | 'Generic' | 'Point Sky' | 'Sixty Seven' | 'Sideline Slide' | 'Spike';
  celebrationTimer: number;
  practiceMode: boolean;
  practiceDrill: 'scrimmage' | '2min' | 'redzone' | 'special_teams' | 'situational' | 'lab';
  practiceSituation: 'third_long' | 'redzone' | 'goal_line' | '2min_warning';
  practiceLabMode: boolean;
  /** Starting field position for the Playbook Lab drill (user-configurable) */
  practiceFieldPos: number;
  /** Live practice telemetry for the current training session. */
  practiceReps: number;
  practiceSuccesses: number;
  practiceFailures: number;
  practiceStreak: number;
  practiceBestStreak: number;
  practiceBestScore: number;
  practiceSessionScore: number;
  practiceObjective: string;
  practiceFeedback: string;
  practiceFeedbackTimer: number;
  practiceScenarioTimer: number;
  practiceLastAction: string;
  /** Throw height override — shifts ball arc up/down for high-points and low balls */
  throwHeight: 'high' | 'normal' | 'low';
  /** Active category tab on the Minigames menu */
  minigamesTab: 'qb' | 'wr' | 'rb' | 'def' | 'st';
  // Play clock — counts down between snaps; 0 → delay of game penalty
  playClock: number;
  delayOfGameFlag: boolean;
  // Broadcast intro scene state machine (0 = stadium exterior, 1 = title card,
  // 2 = matchup card, 3 = player spotlight, then transition to tunnel intro)
  broadcastScene: number;
  // Injury notification banner shown across the HUD when a player leaves
  playerOutText: string;
  playerOutTimer: number;
  // Stats overlay toggle (B key) — full broadcast scorebook
  showStats: boolean;
  /** Active tab in the Settings menu. Transient UI state. */
  settingsTab: 'profile' | 'visuals' | 'audio' | 'gameplay' | 'controls' | 'sliders' | 'language' | 'accessibility' | 'ai';
  /** Index of the WR/TE currently focused for [A]-key hot route cycling (0-based). */
  hotRouteFocusIdx: number;
  // Per-player stats keyed by `${team}|${num}` aggregated across the game
  gameStats: Record<string, PlayerStatLine>;
  // QB tendency tracking — used for defensive adaptations mid-game
  qbTendency: {
    home: { deepThrows: number; scrambles: number; checkdowns: number };
    away: { deepThrows: number; scrambles: number; checkdowns: number };
  };
  /** SMFE Phase B — current pass envelope, or null if no pass live. */
  activePassState: ActivePassState | null;
  /** SMFE Phase C — current play envelope, or null between plays. */
  activePlayState: PlayState | null;
  /** Stable snapshot of the current play context, shared across game modes. */
  snapMemory?: SnapMemory | null;
  /** True when franchise/career has edits that have not been written to a slot. */
  unsavedChanges?: boolean;
  /** Set at kickoff when the two clubs are a stored rivalry pair. */
  rivalryGame?: boolean;
  /** Short mode-facing goal shown in hubs and pregame. */
  currentObjective?: string;
  // Catch window flash text (PERFECT CATCH!, DIVING GRAB!, etc.) + countdown
  catchWindowText: string;
  catchWindowTimer: number;
  // ── QB Throwing Physics System ──
  /** Active throw type selected by player (Q key cycles). Drives arc height + speed. */
  throwType: 'bullet' | 'touch' | 'lob';
  /** Lateral wind drift (px/s). Negative = blowing left, positive = right. Set at game start. */
  windX: number;
  /** Seconds QB has been in pass_mode aiming — drives release timing quality bonus/penalty. */
  passAimTimer: number;
  /** Current drag-to-throw vector used by the slingshot pass input bridge. */
  passTargetVector?: { x: number; y: number; power: number; angle: number };
  /** §3D Mode B: timing ring is live over the intended receiver awaiting Space input. */
  timedCatchActive: boolean;
  /** §3D Mode B: seconds remaining in the full timing window (flight time + grace). */
  timedCatchTimer: number;
  /** §3D Mode B: null while pending, resolved to 'perfect'/'good'/'poor' after input or timeout. */
  timedCatchQuality: 'perfect' | 'good' | 'poor' | null;
  // Player profile screen — set before navigating to 'player_profile' phase
  profilePlayer: { name: string; abbr: string; pos: string; age: number ; num: number; ovr: number } | null;
  // ── Career Mode ──
  /** Result of the last practice session evaluation — shown on practice_eval screen. */
  practiceEvalResult: {
    grade: string; score: number; xpEarned: number;
    attrGains: { key: string; label: string; delta: number }[];
    habitDetected: { type: 'good' | 'bad'; text: string } | null;
    coachFeedback: string; drillName: string;
  } | null;
  // Playoff Mode (add these)
  playoffSeeds: NFLTeam[];
  playoffRound: number;
  playoffMatchup: { home: NFLTeam; away: NFLTeam } | null;
  playoffs: { rounds: { name: string; matchups: any[] }[] } | null;
  champion: NFLTeam | null;
  playoffStartRound: number;
  playoffBracketAnim: number;        // for animations
  /** Active career save slot loaded into memory, or null when not in Career Mode. */
  activeCareer: import('./career').CareerSaveSlot | null;
  /** Combined / legacy player name (auto-derived = `${first} ${last}`.trim()). */
  careerCreateName: string;
  /** Player first name (universal name input). */
  careerCreateFirstName: string;
  /** Player last name (universal name input). */
  careerCreateLastName: string;
  /** Optional player nickname. */
  careerCreateNickname: string;
  /** Optional pronunciation guide for commentary. */
  careerCreatePronunciation: string;
  /** Currently focused text-input field id ('' = none). */
  activeTextField: TextFieldId;
  /** Whether a hardware keyboard has been detected (drives Auto on-screen kbd mode). */
  hasHardwareKeyboard: boolean;
  /** Position selected in career_create (string so no circular-import issues). */
  careerCreatePos: string;
  /** Archetype selected in career_create. */
  careerCreateArch: string;

  player: { teamIdx: number; ovr: number; name: string };
  // Add this
  schedule: Matchup[];                                   // Add this
  week: number;            // Add this
  stats: any;
  xp: number;
  /** Index into TEAMS for the team picker in career_create. */
  careerCreateTeamIdx: number;
  // ── Phase 2 wizard fields ──
  /** Current step of the create wizard (0=Name+Pos, 1=Physique+Arch, 2=Team+Confirm). */
  careerCreateStep: number;
  /** Selected position group tab in wizard step 0. */
  careerCreatePosGroup: 'offense' | 'defense' | 'special';
  /** Height in inches (e.g. 73 = 6'1"). */
  careerCreateHeight: number;
  /** Weight in lbs. */
  careerCreateWeight: number;
  /** Two-way player toggle. */
  careerCreateTwoWay: boolean;
  /** Secondary position for two-way players. */
  careerCreatePos2: string;
  /** Secondary archetype for two-way players. */
  careerCreateArch2: string;
  // ── Phase 2 Appearance + Biography editor ──
  /** Current sub-tab in the Step 3 appearance editor. */
  careerAppearanceTab: import('./career').AppearanceTab;
  /** Live appearance draft (mutated by the editor; copied to slot on save). */
  careerAppearanceDraft: import('./career').AppearanceData | null;
  /** Live biography draft. */
  careerBiographyDraft: import('./career').BiographyData | null;
  /** True when re-entering the editor from the Career Hub to edit an existing slot
   *  (locks height + birthplace per spec; "SAVE" instead of "NEXT"). */
  careerEditingExisting: boolean;
  /** Index of the focused text input on Identity / Biography pages
   *  (so keyboard input goes into the right field). 0 = none/blurred. */
  careerEditingField: string;
  // ── Career entry flow (steps 4-7) ──
  /** Which roster the player chose: default 2026 rosters, their custom overrides, or community. */
  careerRosterChoice: 'default' | 'custom' | 'community';
  /** Starting point in the career journey. */
  careerStartLocation: 'hs_senior' | 'col_freshman' | 'col_sophomore' | 'col_junior' | 'col_senior' | 'blf_rookie' | 'blf_veteran';
  /** Recruit star rating chosen at HS/College starts (1–5). Ignored for BLF starts. */
  careerStarRating: number;
  /** Index into COLLEGE_TEAMS or HS_TEAMS for the level-based team picker (step 7). */
  careerLevelTeamIdx: number;
  // ── Phase 3 Gridiron DNA wizard step (step 2) ──
  /** PRESETS vs CUSTOM tab in the DNA step. */
  careerDNATab: 'presets' | 'custom';
  /** Index into the position-filtered preset list (PRESETS tab). */
  careerDNAPresetIdx: number;
  /** Live DNA draft mutated by both PRESETS and CUSTOM tabs; copied to slot on finalize. */
  careerDNADraft: import('./dna').GridironDNA | null;
  // ── Stadium / Lighting / Atmosphere world (set by _initWorldForGame on game start) ──
  /** Resolved home stadium for the active game (pro/college/HS/practice). null until startGame. */
  stadium: import('./world').Stadium | null;
  /** Current roof state — for retractable stadiums this can be toggled. */
  roofState: import('./world').RoofState;
  /** Crowd density 0..1 of capacity. Set once at startGame from team/weather/rivalry/popularity. */
  attendance: number;
  /** Per-frame lighting snapshot (recomputed each render from time/roof/weather). */
  lighting: import('./world').LightingState | null;
  /** Per-game atmosphere profile (energy/HFA/intensity). */
  atmosphere: import('./world').AtmosphereProfile | null;
  /** Field wear grid — degraded each play in registerPlayWear. */
  fieldWear: import('./world').FieldWearGrid | null;
  /** Deterministic seed for crowd render (so seat colors don't flicker). */
  crowdSeed: number;
  // ── Career Game Mode (Phase 1 Player Lock) ──
  /** True while a career-mode player-lock game is in progress (intercepts game_over). */
  careerGameActive: boolean;
  /** Player.id of the career player currently locked to user control, or null. */
  careerLockedPlayerId: number | null;
  /** True when the career player is off-field and the engine is auto-simming drives. */
  careerSimulating: boolean;
  /** Seconds elapsed in the current sim-skip sequence (drives overlay animation). */
  careerSimTimer: number;
  /** Short text summarising the last simmed drive (e.g. "CPU punts — your turn!"). */
  careerSimDriveText: string;
  /** Three game objectives generated per career game based on position + depth role. */
  careerGameObjectives: import('./career').CareerGameObjective[];
  /** Filled by _finalizeCareerGame(); drives the career_results screen. Null mid-game. */
  careerPostgameReport: import('./career').CareerPostgameReport | null;
  /** Running trust change accumulator for this game (applied to CareerSaveSlot on finalize). */
  careerTrustDelta: number;
  // ── Coach AI Depth Chart (Step 2) ──
  /** 0–100 fatigue for the career player; accumulates per snap, recovers on rest/quarter breaks. */
  careerFatigue: number;
  /** Total snaps played by the career player this game. */
  careerSnapCount: number;
  /** Plays remaining in coach-ordered rest (0 = not resting). Coach sets this when fatigued or over snap limit. */
  careerSubPlays: number;
  /** Coach message text (e.g. "Take a breather!"). Displayed in sim overlay. */
  careerCoachMessage: string;
  /** Seconds remaining to show the coach message (counts down per play). */
  careerCoachMsgTimer: number;
  // ── Box Score / Game-Level Tracking ──────────────────────────────────────
  /** Points scored per quarter, index 0=Q1..3=Q4 (OT appended if applicable). */
  homeQuarterScores: number[];
  awayQuarterScores: number[];
  /** Seconds of possession held by each team this game. */
  homeTimeOfPoss: number;
  awayTimeOfPoss: number;
  /** 3rd-down attempts and conversions for each team. */
  home3rdAtt: number; home3rdConv: number;
  away3rdAtt: number; away3rdConv: number;
  /** Total first downs earned by each team this game. */
  homeFirstDowns: number; awayFirstDowns: number;
  /** Turnovers committed by each team (INTs + fumbles lost + on-downs). */
  homeTurnovers: number; awayTurnovers: number;
}

// Add this at the bottom of types.ts
export interface RetroPatterns {
  ditherPattern: CanvasPattern | null;
  turfPattern: CanvasPattern | null;
}

// ── Stadium upgrade types (used by franchise stadium projects) ──────────────
export type StadiumProjectId = 'bowl' | 'suites' | 'videoboard' | 'turf' | 'club' | string;

export interface StadiumProjectDef {
  id: StadiumProjectId;
  name: string;
  desc: string;
  maxLevel: number;
  costM: number[];
  capacityAdd: number;
  ratingAdd: number;
  engagementAdd: number;
  facilityBump: number;
}

export interface StadiumQueuedUpgrade {
  id: StadiumProjectId;
  fromLevel?: number;
  toLevel?: number;
  targetLevel?: number;
  costM: number;
  season?: number;
  seasonQueued?: number;
}

export interface StadiumRenovationState {
  projects: Partial<Record<StadiumProjectId, number>>;
  queue: StadiumQueuedUpgrade[];
  capacity?: number;
  rating?: number;
  pendingLegacyReno?: boolean;
}
