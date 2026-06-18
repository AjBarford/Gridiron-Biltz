// ═══════════════════════════════════════════════════════════════════════════════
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
  | 'Workhorse';       // every-down, high volume back

export type WRArchetype =
  | 'Deep Threat'       // 4.3 speed, vertical routes
  | 'Route Technician'  // crisp breaks, precise route tree
  | 'Slot'              // inside separator, quick release
  | 'Possession'        // contested catches, YAC after contact
  | 'YAC Specialist';   // catches short, runs long

export type TEArchetype =
  | 'Vertical'   // seam runner, in-line pass-catcher
  | 'Blocking'   // run-first, FB-type utility
  | 'Receiving'; // every-route TE, mismatch weapon

export type OLArchetype =
  | 'Pass Protector' // anchor, slide, kick-step
  | 'Run Blocker'    // drive, pull, combo blocks
  | 'Athletic';      // versatile, mobile, can do both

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
  | 'Nose Tackle';         // massive, two-gap anchor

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
  // ── RB ──────────────────────────────────────────────────────────────────
  | 'break_tackles'    // refuses first contact, falls forward
  | 'cutback'          // patient, waits for cutback lane
  | 'pass_catcher'     // check-down weapon, routes out of backfield
  | 'patient_runner'   // lets blocks develop before hitting hole
  | 'home_run_hitter'  // one cut and gone, big-play threat
  | 'pass_block'       // picks up blitzers, stays in to protect
  // ── WR / TE ─────────────────────────────────────────────────────────────
  | 'contested_catch'  // wins 50/50 balls, physical at catch point
  | 'yac_threat'       // yards after catch, broken tackles
  | 'deep_threat'      // vertical separation specialist
  | 'crisp_routes'     // sharp breaks, releases vs press
  | 'Vertical_Threat'  // seam + post routes, threatens deep middle
  | 'Blocking'         // willing blocker in run game
  | 'red_zone_target'  // big body, back-shoulder fades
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
  | 'big_hitter';   // levels ball-carriers, causes fumbles


// ─────────────────────────────────────────────────────────────────────────────
// [POSITIONS]
// ─────────────────────────────────────────────────────────────────────────────

export type Position =
  | 'QB' | 'RB' | 'WR' | 'TE'          // Offense — skill
  | 'LT' | 'LG' | 'C' | 'RG' | 'RT'   // Offense — line
  | 'LE' | 'DT' | 'RE'                  // Defense — line
  | 'MLB' | 'OLB'                        // Defense — linebackers
  | 'CB' | 'FS' | 'SS'                  // Defense — secondary
  | 'K' | 'P';                           // Special teams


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


// ─────────────────────────────────────────────────────────────────────────────
// [CONTRACT]
// ─────────────────────────────────────────────────────────────────────────────

export interface PlayerContract {
  totalValue: number;       // total deal value in $M
  incentiveCap: number;     // max value with all incentives hit in $M
  yearsRemaining: number;   // seasons left including current
  expiryYear: number;       // season the deal ends
  noTradeClause: boolean;
  fullyGuaranteed?: number; // fully guaranteed money in $M
  rollingGuarantee?: number;// injury-protection rolling guarantee in $M
  managementCamp?: string;  // mandatory camp / fine clauses
  annualBreakdown: Array<{
    year: number;
    cash: number;           // cash flow that season in $M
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
// [PLAYER]  — core object for every player in the database
// ─────────────────────────────────────────────────────────────────────────────

export interface RatedPlayer {
  // ── Identity ──────────────────────────────────────────────────────────────
  num: number;              // jersey number
  name: string;             // fictional display name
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
  faceIdx?: number;       // 0-7  face shape
  hairIdx?: number;       // 0-25 hairstyle
  hairColor?: 'black' | 'brown' | 'blonde' | 'red' | 'auburn' | 'gray' | 'white' | 'bald';
  facialHair?: 'none' | 'stubble' | 'light_stubble' | 'mustache' | 'pencil_stache'
             | 'goatee' | 'anchor_beard' | 'fu_manchu' | 'beard'
             | 'boxed_beard' | 'veteran_beard' | 'chinstrap';
}


// ─────────────────────────────────────────────────────────────────────────────
// [COACHING]
// ─────────────────────────────────────────────────────────────────────────────

export type OffensiveStyle = 'Air Raid' | 'West Coast' | 'Balanced' | 'Run Heavy' | 'Vertical Attack' | 'RPO-focused';
export type DefensiveStyle = 'Blitz Heavy' | 'Zone Coverage' | 'Man Coverage' | 'Hybrid';
export type Tempo          = 'Fast' | 'Average' | 'Slow';
export type HeadCoachType  = 'Offensive-minded' | 'Defensive-minded' | 'Balanced' | 'Aggressive' | 'Conservative';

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

  // ── HC portrait (staffPortrait.ts palette refs) ───────────────────────────
  hcSkinTone?: number;          // 0-7
  hcFaceIdx?: number;           // 0-7
  hcHairIdx?: number;           // 0-25
  hcHairColor?: 'black' | 'brown' | 'blonde' | 'red' | 'auburn' | 'gray' | 'white' | 'bald';

  notes?: string;               // scouting / flavor text
}


// ─────────────────────────────────────────────────────────────────────────────
// [TEAM ROSTER]  — top-level object consumed by every game mode
// ─────────────────────────────────────────────────────────────────────────────

export interface TeamRoster2026 {
  abbr: string;           // 3-letter team abbreviation
  team: string;           // fictional full team name
  coaching: CoachingStaff;
  players: RatedPlayer[];
}

// ─── Custom 2026 canon coaching overrides ───
// User-mandated assignments for the alternate-universe season. Applied at
// module-eval time below so any consumer reading from ROSTER_DB_2026 sees
// the canonical staff.
export const COACHING_CANON_2026: Record<string, Partial<CoachingStaff>> = {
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

export interface TeamRoster2026 {
  abbr: string;
  team: string;
  coaching: CoachingStaff;
  players: RatedPlayer[];
}

export const ROSTER_DB_2026: Record<string, TeamRoster2026> = {
  // ════════════════════════ AFC EAST ════════════════════════
  BUF: {
    abbr: 'BUF', team: 'Buffalo Guardians',
    coaching: { hc: 'Joe Brady', off: 'Vertical Attack', def: 'Hybrid', fourthDownAggression: 78, tempo: 'Fast', notes: 'Allen-led RPO + designed QB runs in red zone' },
    players: [
      // ==================== QUARTERBACKS ====================
      { num: 17, name: 'Nathan Brooks', pos: 'QB', ovr: 97, arch: 'Gunslinger', role: 'Elite Quarterback',
        draftPick:7, draftRound: 1, draftYear: 2018, draftTeam: 'BUF',
        age: 30, experience_years: 8, inj: 88, sta: 90, clutch_factor: 95,
        spd: 88, agi: 82, str: 92, awr: 92, thp: 98, tha: 89,
        throwOnRun: 85, throwUnderPressure: 92, breakSack: 82, playAction: 88,
        // Portrait appearance — staffPortrait.ts palette refs in comments
        skinTone: 0, faceIdx: 5, hairIdx: 4, hairColor: 'brown', facialHair: 'mustache', // tone 0=lightest/white, face Athletic, Long Flowing hair
        tend: ['aggressive_deep', "rpo_run", "escape_pressure"],
        contract: {
          totalValue: 330, incentiveCap: 350, yearsRemaining: 5, expiryYear: 2031, noTradeClause: true,
          rollingGuarantee: 250,
          annualBreakdown: [
            { year: 2026, cash: 58 }, { year: 2027, cash: 55 }, { year: 2028, cash: 52 },
            { year: 2029, cash: 50 }, { year: 2030, cash: 48 }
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
      { num: 4, name: "Marcus Coleman", pos: 'RB', ovr: 88, arch: "Elusive", age: 26, draftPick:63, draftRound: 2, draftYear: 2022, draftTeam: 'BUF', experience_years: 4, inj: 86, sta: 89, clutch_factor: 84, spd: 92, acc: 90, agi: 91, str: 78, cat: 78,
        awr: 82, tend: ["cutback", "home_run_hitter"] },
      { num: 26, name: "Darius Powell",
        pos: "RB",
        ovr: 76,
        arch: "Power",
        age: 25,
        experience_years: 3,
        inj: 84,
        sta: 87,
        clutch_factor: 78,
        spd: 86,
        str: 82,
        tend: ["break_tackles", "pass_block"]
      },
      { num: 33, name: "Jordan Ellis", pos: "RB", ovr: 74,
        arch: "Receiving",
        age: 23,
        experience_years: 1,
        inj: 80,
        sta: 85,
        clutch_factor: 72,
        spd: 88,
        cat: 82,
        tend: ["pass_catcher"]
      },

      // ==================== WIDE RECEIVERS ====================
      { num: 2, name: 'Devin Moore', pos: 'WR', ovr: 86, arch: 'Possession', age: 27, draftPick:24, draftRound: 1, draftYear: 2018, draftTeam: 'CAR',experience_years: 5, inj: 90, sta: 88, clutch_factor: 85, spd: 90, agi: 91, acc: 92, cat: 90, rte: 84, awr: 85, tend: ["contested_catch", "red_zone_target"]
      },
      { num: 10, name: 'Khalil Brooks', pos: 'WR', ovr: 84, arch: 'Route Technician', age: 26, experience_years: 4, inj: 88, sta: 87, clutch_factor: 82, spd: 89, cat: 86, rte: 88, awr: 84, tend: ["yac_threat", "crisp_routes"]
      },
      { num: 0, name: "Keon Mitchell", pos: "WR", ovr: 80, arch: "Deep Threat", age: 24, experience_years: 2, inj: 82, sta: 85, clutch_factor: 80, spd: 94, cat: 78, rte: 76, tend: ["deep_threat"] },
      { num: 13, name: "Jamal Palmer", pos: 'WR', ovr: 76, arch: "Possession", age: 25, experience_years: 3, inj: 84, sta: 82, clutch_factor: 75, spd: 87, cat: 82, rte: 80
      },
      { num: 19, name: "Marcus Shakir", pos: "WR", ovr: 74, arch: "Route Technician", age: 27, experience_years: 4, inj: 80, sta: 83, clutch_factor: 72, spd: 88, rte: 82 },

      // ==================== TIGHT ENDS ====================
      { num: 88, name: "Derek Knox", pos: "TE", ovr: 82, arch: "Receiving", age: 29, experience_years: 7, inj: 85, sta: 80, clutch_factor: 83, spd: 78, str: 82, cat: 86, rte: 82, tend: ["red_zone_target"] },
      { num: 85, name: "Dalton Kinney", pos: "TE", ovr: 80, arch: "Receiving", age: 26, experience_years: 4, inj: 82, sta: 84, clutch_factor: 78, spd: 82, cat: 85, rte: 80, tend: ["yac_threat"]
      },

      // OFFENSIVE LINE (Remade + Depth)
      {num: 79, "name": "Spencer Dawson", "pos": "LT", ovr: 87, "arch": "Pass Protector", age: 28, experience_years: 6, inj: 88, sta: 86, clutch_factor: 82, "str": 90, "agi": 76, "awr": 88, tend: ["anchor"]},
      {"num": 71, "name": "Dion Dawkins", "pos": "LG", ovr: 83, "arch": "Run Blocker", "age": 30, "experience_years": 8, inj: 84, sta: 83, clutch_factor: 79, "str": 88, "awr": 85, "tend": ["pull_blocker"]},
      {"num": 60, "name": "Connor McGovern", "pos": "C", ovr: 83, arch: "Pass Protector", "age": 29, "experience_years": 7, inj: 86, sta: 84, clutch_factor: 80, "str": 85, "awr": 88, "tend": ["anchor"]},
      {"num": 75, "name": "O'Cyrus Torrence", "pos": "RG", "ovr": 82, arch: "Run Blocker", age: 26, experience_years: 4, inj: 87, sta: 85, clutch_factor: 78, "str": 92, "awr": 80, "tend": ["pull_blocker"]},
      {"num": 78, "name": "Spencer Brown", "pos": "RT", "ovr": 85, arch: "Pass Protector", age: 27, experience_years: 5, inj: 88, sta: 85, clutch_factor: 82, "str": 88, "agi": 74, "awr": 85, "tend": ["anchor"]},

      // O-Line Depth
      {num: 70, name: "Alec Anderson", pos: "LG", ovr: 76, "arch": "Run Blocker", age: 27, experience_years: 4, inj: 82, sta: 80, clutch_factor: 72, str: 86, awr: 78},
      {num: 65, name: "Nick Broeker", pos: "RG", ovr: 74, arch: "Pass Protector", age: 25, experience_years: 2, inj: 80, sta: 82, clutch_factor: 70, str: 84, awr: 76},
      {num: 67, name: "Travis Clayton", pos: "LT", ovr: 73, age: 24, experience_years: 2, "arch": "Athletic", inj: 78, sta: 81, "clutch_factor": 68, "str": 85, "agi": 72},
      {"num": 64, "name": "Austin Corbett", "pos": "C", "ovr": 75, "arch": "Pass Protector", "age": 31, "experience_years": 9, inj: 80, sta: 78, "clutch_factor": 74, "str": 82, "awr": 84},

      // ==================== DEFENSE ====================

      // Defensive Line
      {num: 50, name: "Greg Rousseau",pos: 'RE', ovr: 88, arch: "Pass Rusher", age: 27, "experience_years": 5, inj: 86, sta: 88, clutch_factor: 84, "spd": 86, str: 85, psr: 90, tak: 82, awr: 88, tend: ["edge_speed", "bull_rush"]},
      {num: 91, name: "Michael Hoecht", pos: "DT", ovr: 82, arch: "Run Stopper", age: 28, experience_years: 6, inj: 84, sta: 85, clutch_factor: 78, "str": 90, tak: 84, psr: 78, awr: 82, tend: ["two_gap"]},
      {"num": 94, "name": "T.J. Sanders", "pos": "DT", "ovr": 80, "arch": "Pass Rusher", "age": 24, experience_years: 2, inj: 82, sta: 87, clutch_factor: 76, "spd": 82, "str": 88, "psr": 85, "tend": ["gap_shoot"]},
      {"num": 55, "name": "Bradley Chubb", "pos": "LE", "ovr": 84, "arch": "Pass Rusher", "age": 30, experience_years: 8, inj: 80, sta: 82, clutch_factor: 85, "spd": 84, "str": 86, "psr": 88, "tend": ["edge_speed"]},

      // Linebackers
      {num: 8, name: "Terrel Bernard", pos: "MLB", ovr: 86, age: 28, experience_years: 6, arch: "Hybrid", inj: 85, sta: 88, clutch_factor: 82, spd: 84, tak: 88, "cov": 82, "awr": 87, "tend": ["zone_drop", "blitz_threat"]},
      {num: 44, name: "Joe Andreessen", pos: "OLB", ovr: 80, arch: "Run Stopper", age: 26, experience_years: 3, inj: 84, sta: 86, "clutch_factor": 78, spd: 82, tak: 85, cov: 76, awr: 82},
      {num: 35, name: "Jimmy Ciarlo", pos: "OLB", ovr: 76, "arch": "Hybrid", age: 25, experience_years: 2, inj: 80, sta: 83, clutch_factor: 74, "spd": 84, "tak": 80, "cov": 78},

      // Secondary
      {num: 47, name: "Christian Benford", pos: "CB", ovr: 85, arch: "Ball Hawk", age: 26, experience_years: 4, inj: 88, sta: 87, clutch_factor: 83, spd: 90, cov: 86, tak: 76, "awr": 85, "tend": ["press_man", "jump_routes"]},
      {num: 24, name: "Cole Bishop", pos: "FS", ovr: 84, arch: "Ball Hawk", age: 24, experience_years: 3, inj: 85, sta: 88, clutch_factor: 85, spd: 88, tak: 82, cov: 86, awr: 84, tend: ["jump_routes"]},
      {num: 23, name: "Dane Jackson", pos: "CB", ovr: 78, arch: "Hybrid", age: 29, experience_years: 6, inj: 82, sta: 80, clutch_factor: 76, spd: 88, cov: 80, awr: 82},
      {num: 31, name: "Toriano Pride", pos: "SS", ovr: 80, arch: "Run Stopper", age: 25, experience_years: 3, inj: 83, sta: 85, clutch_factor: 79, spd: 86, tak: 84, cov: 78, tend: ["big_hitter"]},

      // Special Teams
      {num: 2, name: "Tyler Bass", pos: "K", ovr: 86, arch: "Power Leg", age: 28, experience_years: 6, inj: 90, sta: 85, clutch_factor: 88, str: 88, awr: 85},
      {num: 9, name: "Sam Martin", pos: "P", ovr: 82, arch: 'Directional', age: 35, experience_years: 12, inj: 85, sta: 80, clutch_factor: 80, str: 82, awr: 84}
    ],
  },
  MIA: {
    abbr: 'MIA', team: 'Miami D',
    coaching: { hc: 'Mike McDaniel', off: 'West Coast', def: 'Zone Coverage', fourthDownAggression: 70, tempo: 'Fast', notes: 'Pre-snap motion + outside-zone identity, leans on speed' },
    players: [
      // ==================== QUARTERBACKS ====================
      { num: 7, name: "Malik Donovan", pos: 'QB', ovr: 82, arch: "Mobile Passer", age: 27, experience_years: 5, inj: 84, sta: 88, clutch_factor: 83, spd: 88, agi: 86, str: 82, awr: 80, thp: 92, tha: 82, tend: ["scramble_often", "rpo_run", "escape_pressure"] },
      { "num": 14,
        "name": "Quinn Ellis",
        "pos": "QB",
        "ovr": 74,
        "arch": "Mobile Passer",
        "age": 25,
        "experience_years": 2,
        "inj": 82,
        "sta": 85,
        "clutch_factor": 72,
        "spd": 86,
        "thp": 88,
        "tha": 78
      },
      { "num": 12, "name": "Cam Harlan", "pos": "QB", "ovr": 70,
        "arch": "Field General",
        "age": 24,
        "experience_years": 1,
        "inj": 80,
        "sta": 82,
        "clutch_factor": 68,
        "awr": 76,
        "thp": 84,
        "tha": 80
      },

      // ==================== RUNNING BACKS ====================
      {
        "num": 31,
        "name": "Devon Archer",
        "pos": "RB",
        "ovr": 89,
        "arch": "Elusive",
        "age": 24,
        "experience_years": 3,
        "inj": 85,
        "sta": 92,
        "clutch_factor": 87,
        "spd": 96,
        "acc": 94,
        "agi": 93,
        "str": 74,
        "cat": 82,
        "awr": 82,
        "tend": ["home_run_hitter", "cutback"]
      },
      {
        "num": 21,
        "name": "Jaylen Rhodes",
        "pos": "RB",
        "ovr": 76,
        "arch": "Power",
        "age": 23,
        "experience_years": 2,
        "inj": 82,
        "sta": 86,
        "clutch_factor": 74,
        "spd": 87,
        "str": 84,
        "tend": ["break_tackles"]
      },
      {
        "num": 35,
        "name": "Ollie Grant",
        "pos": "RB",
        "ovr": 74,
        "arch": "Receiving",
        "age": 24,
        "experience_years": 1,
        "inj": 80,
        "sta": 84,
        "clutch_factor": 70,
        "spd": 88,
        "cat": 80
      },

      // ==================== WIDE RECEIVERS ====================
      {
        "num": 4, name: "Tutu Caldwell", pos: "WR", ovr: 80, arch: "Deep Threat", age: 27,
        "experience_years": 5,
        "inj": 83,
        "sta": 85,
        "clutch_factor": 78,
        "spd": 94,
        "agi": 90,
        "cat": 82,
        "rte": 80,
        "tend": ["deep_threat", "yac_threat"]
      },
      {
        "num": 11,
        "name": "Malik Washington",
        "pos": "WR",
        "ovr": 78,
        "arch": "Route Technician",
        "age": 25,
        "experience_years": 3,
        "inj": 84,
        "sta": 86,
        "clutch_factor": 76,
        "spd": 88,
        "cat": 85,
        "rte": 86,
        "tend": ["crisp_routes"]
      },
      { num: 1, name: "Jalen Brooks", pos: "WR", ovr: 77, arch: "Possession",
        age: 26, experience_years: 4,inj: 82, sta: 84,
        clutch_factor: 80, spd: 86, cat: 84, rte: 82, tend: ["contested_catch"]
      },
      {
        "num": 13,
        "name": "Chris Bell",
        "pos": "WR",
        "ovr": 75,
        "arch": "Deep Threat",
        "age": 23,
        "experience_years": 1,
        "inj": 80,
        "sta": 83,
        "clutch_factor": 72,
        "spd": 92,
        "cat": 78
      },

      // ==================== TIGHT ENDS ====================
      {
        "num": 88,
        "name": "Greg Dalton",
        "pos": "TE",
        "ovr": 76,
        "arch": "Receiving",
        "age": 26,
        "experience_years": 4,
        "inj": 82,
        "sta": 80,
        "clutch_factor": 75,
        "spd": 80,
        "str": 82,
        "cat": 84,
        "rte": 78
      },
      { num: 85, name: 'Will Kramer', pos: "TE", ovr: 74, arch: "Blocking", age: 25, experience_years: 2, inj: 80, sta: 82, clutch_factor: 70, str: 85, cat: 76
      },

      // ==================== OFFENSIVE LINE ====================
      { num: 78, name: 'Patrick Lang', pos: 'LT', ovr: 78,
        "arch": "Pass Protector",
        "age": 26,
        "experience_years": 4,
        "inj": 84,
        "sta": 85,
        "clutch_factor": 76,
        "str": 86,
        "awr": 80
      },
      {
        "num": 67,
        "name": "Jonah Rivera",
        "pos": "LG",
        "ovr": 76,
        "arch": "Run Blocker",
        "age": 25,
        "experience_years": 3,
        "inj": 82,
        "sta": 83,
        "clutch_factor": 74,
        "str": 88
      },
      {
        "num": 65,
        "name": "Aaron Brewer",
        "pos": "C",
        "ovr": 79,
        "arch": "Pass Protector",
        "age": 28,
        "experience_years": 6,
        "inj": 85,
        "sta": 84,
        "clutch_factor": 78,
        "str": 82,
        "awr": 85
      },
      { num: 74,
        "name": "Austin Jackson",
        "pos": "RG",
        "ovr": 77,
        "arch": "Athletic",
        "age": 27,
        "experience_years": 5,
        "inj": 83,
        "sta": 82,
        "clutch_factor": 75,
        "str": 84,
        "agi": 76
      },
      {
        "num": 73,
        "name": "Kadyn Proctor",
        "pos": "RT",
        "ovr": 80,
        "arch": "Pass Protector", "age": 24, "experience_years": 2,
        "inj": 86,
        "sta": 87,
        "clutch_factor": 79,
        "str": 88,
        "awr": 78. },
      // Defensive Line / Edge
      {"num": 44, "name": "Chop Robinson", "pos": "LE", "ovr": 84, "arch": "Pass Rusher", "age": 24, "experience_years": 2, "inj": 82, "sta": 88, "clutch_factor": 80, "spd": 88, "str": 82, "psr": 86, "tend": ["edge_speed"]},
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
      { num:10, name:'Drayton Maye',        pos:'QB',  ovr:90, age: 29, experience_years: 3, arch:'Mobile Passer',  spd:84, agi:78, str:88, awr:85, thp:94, tha:92, sta:88, inj:88, tend:['aggressive_deep','escape_pressure'] },
      { num: 15, name:'Tommy Vance',    pos:'QB',  ovr:72, age: 25, experience_years: 3, arch:'Field General',  spd:68, awr:84, thp:82, tha:82, tend:['safe_decisions'] },
      { num:32, name:'Trevon Henderson',   pos:'RB',  ovr:87, age: 24, experience_years: 2, arch:'Receiving',      spd:88, cat:84, agi:84, tend:['pass_catcher'] },
      { num:38, name:'Rhamondre Carter',   pos:'RB',  ovr:80, age: 23, experience_years: 1, arch:'Power',          spd:84, acc:84, str:88, cat:80, awr:82, sta:86, inj:80, tend:['break_tackles','patient_runner'] },
      { num:3, name:'Dash Douglas',     pos:'WR',  ovr:78, age: 24, experience_years: 2, arch:'Possession',     spd:94, cat:82, rte:78, tend:['crisp_routes'] },
      { num:19, name:'K. Boutte',      pos:'WR',  ovr:72, age: 23, experience_years: 1, arch:'Deep Threat',    spd:90, cat:76, rte:72, tend:['deep_threat'] },
      { num:87, name:'Romeo Hayes',      pos:'WR',  ovr:81, age: 28, experience_years: 6, arch:'Route Technician', spd:88, cat:90, rte:84, awr:78 },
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
  NYJ: {
    abbr: 'NYJ', team: 'New York J',
    coaching: { hc: 'Aaron Glenn', off: 'Balanced', def: 'Man Coverage', fourthDownAggression: 68, tempo: 'Average', notes: 'Press-man secondary, blitz on obvious passing downs' },
    players: [
      { num: 7, name:'G. Smith',      pos:'QB',  ovr:77, age: 25, experience_years: 3, arch:'Field General',      spd:78, agi:76, str:80, awr:84, thp:88, tha:83, sta:88, inj:84, tend:['scramble_often','rpo_run','escape_pressure'] },
      { num: 9, name:'B. Cook',      pos:'QB',  ovr:72, age: 24, experience_years: 2, arch:'Mobile Passer',  spd:80, awr:80, thp:82, tha:82, tend:['scramble_often','safe_decisions'] },
      { num:20, name:'B. Hall',        pos:'RB',  ovr:88, age: 29, experience_years: 7, arch:'Receiving',      spd:94, acc:92, agi:90, str:78, cat:86, awr:82, sta:86, inj:78, tend:['home_run_hitter','pass_catcher'] },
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
    abbr: 'BAL', team: 'Baltimore R',
    coaching: { hc: 'Jesse Minter', off: 'Run Heavy', def: 'Blitz Heavy', fourthDownAggression: 80, tempo: 'Average', notes: 'Aggressive blitzing + Logan-led RPO/zone read offense' },
    players: [
      { num: 8, name:'Logan Jones',    pos:'QB',  ovr:96, age: 31, experience_years: 9, arch:'Dual Threat',   draftPick:32, draftRound: 1, draftYear: 2018, draftTeam: 'BAL', spd:96, acc:96, agi:96, str:84, awr:90, thp:92, tha:88, sta:94, inj:84, tend:['scramble_often','escape_pressure','off_platform'] },
      { num: 5, name:'T. Huntley',     pos:'QB',  ovr:72, age: 26, experience_years: 4, arch:'Mobile Passer',  spd:88, awr:74, thp:78, tha:78, tend:['scramble_often'] },
      { num:33, name:'T. Hill',   pos:'RB',  ovr:76, age: 22, experience_years: 1, arch:'Power',          spd:80, acc:80, agi:80, str:84, cat:74, awr:80, sta:86, inj:84, tend:['break_tackles','patient_runner'] },
      { num:22, name:'D. Henry',       pos:'RB',  ovr:90, age: 29, experience_years: 7, arch:'Power',draftPick:45, draftRound: 2, draftYear: 2016, draftTeam: 'TEN',          spd:88, acc:84, str:96, cat:70, awr:84, sta:88, inj:88, tend:['break_tackles','home_run_hitter'] },
      { num:35, name:'K. Mitchell',    pos:'RB',  ovr:74, age: 23, experience_years: 1, arch:'Elusive',        spd:90, agi:88, str:74, tend:['cutback'] },
      { num: 4, name:'Z. Flowers',     pos:'WR',  ovr:86, age: 27, experience_years: 5, arch:'Route Technician', spd:90, agi:92, cat:84, rte:86, awr:82, tend:['yac_threat','crisp_routes'] },
      { num:12, name:'R. Bateman',     pos:'WR',  ovr:78, age: 25, experience_years: 3, arch:'Route Technician', spd:84, cat:84, rte:84, awr:80, tend:['crisp_routes'] },
      { num:19, name:'N. Agholor',     pos:'WR',  ovr:72, age: 25, experience_years: 3, arch:'Possession',     spd:82, cat:80, rte:78 },
      { num:89, name:'M. Andrews',     pos:'TE',  ovr:90, age: 30, experience_years: 8, arch:'Receiving',      spd:80, str:78, cat:92, rte:90, awr:90, tend:['red_zone_target','crisp_routes'] },
      { num:79, name:'R. Stanley',     pos:'LT',  ovr:84, age: 26, experience_years: 4, arch:'Pass Protector', str:88, awr:86, tend:['anchor'] },
      { num:70, name:'A. Faalele',     pos:'LG',  ovr:78, age: 25, experience_years: 3, arch:'Run Blocker',    str:90, awr:74 },
      { num:64, name:'T. Linderbaum',  pos:'C',   ovr:88, age: 31, experience_years: 9, arch:'Athletic',       str:84, agi:84, awr:88, tend:['reach_block','pull_blocker'] },
      { num:65, name:'D. Mekari',      pos:'RG',  ovr:78, age: 27, experience_years: 5, arch:'Pass Protector', str:84, awr:80 },
      { num:74, name:'R. Rosengarten', pos:'RT',  ovr:76, age: 24, experience_years: 2, arch:'Pass Protector', str:82, agi:78, awr:74 },
      { num:96, name:'B. Pierce',      pos:'DT',  ovr:84, age: 29, experience_years: 7, arch:'Run Stopper',    str:92, tak:88, awr:84, tend:['two_gap','anchor'] },
      { num:90, name:'J. Madubuike',   pos:'DT',  ovr:88, age: 28, experience_years: 6, arch:'Pass Rusher',    spd:84, str:88, psr:90, awr:84, tend:['gap_shoot','bull_rush'] },
      { num:90, name:'T. Hendrickson', pos:'LE',  ovr:92, age: 30, experience_years: 8, arch:'Pass Rusher',    spd:88, str:84, psr:96, awr:88, tend:['edge_speed','bull_rush'] },
      { num:9, name:'Z. Young',     pos:'RE',  ovr:76, age: 27, experience_years: 5, arch:'Pass Rusher',    spd:78, str:80, psr:80, awr:82, tend:['bull_rush'] },
      { num: 0, name:'R. Smith',       pos:'MLB', ovr:96, age: 31, experience_years: 9, arch:'Hybrid',         spd:88, str:84, tak:96, cov:88, awr:96, tend:['blitz_threat','zone_drop','big_hitter'] },
      { num:32, name:'T. Queen',       pos:'OLB', ovr:84, age: 27, experience_years: 5, arch:'Hybrid',         spd:88, tak:84, cov:84, awr:82, tend:['blitz_threat'] },
      { num:21, name:'B. Stephens',    pos:'CB',  ovr:80, age: 24, experience_years: 2, arch:'Hybrid',         spd:88, cov:84, awr:78, tend:['press_man'] },
      { num:25, name:'M. Humphrey',    pos:'CB',  ovr:90, age: 25, experience_years: 3, arch:'Hybrid',         spd:88, agi:90, cov:92, tak:80, awr:92, tend:['press_man','jump_routes'] },
      { num:23, name:'A. Awuzie',      pos:'CB',  ovr:78, age: 25, experience_years: 3, arch:'Hybrid',         spd:86, cov:82 },
      { num: 2, name:'K. Hamilton',    pos:'FS',  ovr:92, age: 30, experience_years: 8, arch:'Hybrid',         spd:88, str:84, tak:88, cov:92, awr:92, tend:['big_hitter','jump_routes','blitz_threat'] },
      { num:31, name:'A. Washington',  pos:'SS',  ovr:78, age: 26, experience_years: 4, arch:'Ball Hawk',      spd:84, tak:80, cov:84, awr:80 },
      { num: 9, name:'J. Tucker',      pos:'K',   ovr:96, age: 34, experience_years: 12, arch:'Accuracy',       str:90, awr:96 },
      { num: 6, name:'J. Stout',       pos:'P',   ovr:80, age: 26, experience_years: 4, arch:'Power Leg',      str:88, awr:78 },
    ],
  },
  CIN: {
    abbr: 'CIN', team: 'Cincinnati B',
    coaching: { hc: 'Zac Taylor', off: 'Air Raid', def: 'Zone Coverage', fourthDownAggression: 72, tempo: 'Fast', notes: 'Spread-empty looks, Burrow quick game + shot plays' },
    players: [
      { num: 9, name:'Ryan Caldwell',      pos:'QB',  ovr:96, age: 32, experience_years: 5, arch:'Field General',draftPick:1, draftRound: 1, draftYear: 2020, draftTeam: 'CIN',  spd:74, awr:96, thp:88, tha:99, sta:84, inj:74, tend:['quick_release','pocket_passer','aggressive_deep'] },
      { num:16, name:'J. Flaco',    pos:'QB',  ovr:76, age: 41, experience_years: 12, arch:'Field General',draftPick:1, draftRound: 18, draftYear: 2008, draftTeam: 'BAL',  spd:70, awr:80, thp:82, tha:84, tend:['safe_decisions','check_down'] },
      { num:30, name:'C. Brown',       pos:'RB',  ovr:84, age: 23, experience_years: 3, arch:'Elusive',draftPick:163, draftRound: 5, draftYear: 2023, draftTeam: 'CIN',        spd:90, acc:90, agi:90, str:80, cat:80, awr:80, sta:84, inj:80, tend:['cutback','home_run_hitter'] },
      { num:30, name:'C. Moss',        pos:'RB',  ovr:78, age: 26, experience_years: 4, arch:'Power',          spd:84, str:86, awr:80, tend:['break_tackles'] },
      { num: 1, name:'J. Chase',       pos:'WR',  ovr:96, age: 29, experience_years: 4, arch:'Deep Threat',draftPick:5, draftRound: 1, draftYear: 2021, draftTeam: 'CIN',    spd:96, acc:94, agi:94, cat:90, rte:90, awr:88, tend:['deep_threat','yac_threat','contested_catch'] },
      { num:5, name:'T. Higgins',     pos:'WR',  ovr:88, age: 26, experience_years: 4, arch:'Possession',draftPick:33, draftRound: 2, draftYear: 2020, draftTeam: 'CIN',     spd:86, str:82, cat:90, rte:84, awr:84, tend:['contested_catch','red_zone_target'] },
      { num:80, name:'A. Iosivas',     pos:'WR',  ovr:74, age: 25, experience_years: 3, arch:'Possession',draftPick:206, draftRound: 6, draftYear: 2023, draftTeam: 'CIN',     spd:88, cat:80, rte:74 },
      { num:82, name:'M. Gesicki',     pos:'TE',  ovr:78, age: 27, experience_years: 5, arch:'Receiving',      spd:80, cat:86, rte:80, awr:78, tend:['red_zone_target'] },
      { num:73, name:'O. Brown',       pos:'LT',  ovr:84, age: 27, experience_years: 5, arch:'Pass Protector', str:90, awr:84, tend:['anchor'] },
      { num:60, name:'C. Volson',      pos:'LG',  ovr:74, age: 25, experience_years: 3, arch:'Run Blocker',    str:84, awr:74 },
      { num:67, name:'T. Karras',      pos:'C',   ovr:80, age: 29, experience_years: 7, arch:'Pass Protector', str:80, awr:88 },
      { num:65, name:'A. Cappa',       pos:'RG',  ovr:76, age: 27, experience_years: 5, arch:'Run Blocker',    str:84, awr:78 },
      { num:75, name:'A. Mims',        pos:'RT',  ovr:74, age: 28, experience_years: 6, arch:'Pass Protector', str:86, awr:72 },
      { num:97, name:'D. Lawrence',    pos:'DT',  ovr:94, age: 32, experience_years: 10, arch:'Run Stopper',    spd:80, str:96, tak:90, psr:88, awr:92, tend:['two_gap','bull_rush','anchor'] },
      { num:91, name:'B.J. Hill',      pos:'DT',  ovr:80, age: 27, experience_years: 5, arch:'Pass Rusher',    str:88, psr:84, tak:80, tend:['gap_shoot'] },
      { num:53, name:'B. Mafe', pos:'LE',  ovr:80, age: 26, experience_years: 4, arch:'Pass Rusher',    spd:76, str:78, psr:76, awr:78, tend:['edge_speed','bull_rush'] },
      { num:58, name:'C. Howell',     pos:'RE',  ovr:78, age: 29, experience_years: 7, arch:'Pass Rusher',    spd:82, psr:80, tend:['edge_speed'] },
      { num:55, name:'L. Wilson',      pos:'MLB', ovr:84, age: 25, experience_years: 3, arch:'Hybrid',         spd:88, tak:84, cov:84, awr:84, tend:['zone_drop'] },
      { num:50, name:'G. Pratt',       pos:'OLB', ovr:78, age: 27, experience_years: 5, arch:'Run Stopper',    spd:84, tak:84, cov:74 },
      { num:23, name:'D. Awuzie',      pos:'CB',  ovr:78, age: 23, experience_years: 1, arch:'Hybrid',         spd:86, cov:82, awr:78 },
      { num:27, name:'D.J. Turner',    pos:'CB',  ovr:80, age: 24, experience_years: 2, arch:'Hybrid',         spd:94, cov:80, tend:['press_man'] },
      { num:24, name:'D. Taylor-Demerson',pos:'FS',ovr:74, age: 24, experience_years: 2,arch:'Ball Hawk',      spd:84, cov:80, awr:74 },
      { num:36, name:'G. Battle',      pos:'SS',  ovr:78, age: 28, experience_years: 6, arch:'Run Stopper',    spd:82, tak:86, cov:74, awr:82 },
      { num: 2, name:'E. McPherson',   pos:'K',   ovr:84, age: 29, experience_years: 7, arch:'Power Leg',      str:90, awr:82 },
      { num: 8, name:'B. Robbins',     pos:'P',   ovr:78, age: 29, experience_years: 7, arch:'Directional',    str:84, awr:78 },
    ],
  },
  CLE: {
    abbr: 'CLE', team: 'Cleveland B',
    coaching: { hc: 'Kevin Stefanski', off: 'West Coast', def: 'Hybrid', fourthDownAggression: 74, tempo: 'Average', notes: 'Heavy 12-personnel run game when healthy' },
    players: [
      { num: 2, name:'Sterling Sanders',      pos:'QB',  ovr:82, age: 24, experience_years: 1, arch:'Gunslinger',     spd:78, awr:88, thp:90, tha:86, tend:['aggressive_deep','pocket_passer'] },
      { num:4, name:'D. Watson',      pos:'QB',  ovr:78, age: 27, experience_years: 8, arch:'Mobile Passer',  spd:84, agi:84, str:84, awr:80, thp:90, tha:82, sta:84, inj:74, tend:['scramble_often','aggressive_deep'] },
      { num:27, name:'J. Ford',        pos:'RB',  ovr:80, age: 25, experience_years: 3, arch:'Power',          spd:84, str:88, awr:78, sta:84, tend:['break_tackles','patient_runner'] },
      { num:3, name:'J. Wright',      pos:'RB',  ovr:84, age: 24, experience_years: 2, arch:'Receiving',      spd:88, cat:84, agi:84, tend:['pass_catcher'] },
      { num:80, name:'Jaylen Jaxon',       pos:'WR',  ovr:84, age: 24, experience_years: 5, arch:'Route Technician', spd:90, agi:92, cat:84, rte:92, awr:84, tend:['crisp_routes','yac_threat'] },
      { num:11, name:'C. Tillman',     pos:'WR',  ovr:74, age: 24, experience_years: 2, arch:'Possession',     spd:84, cat:84, rte:74 },
      { num:19, name:'E. Moore',       pos:'WR',  ovr:72, age: 24, experience_years: 2, arch:'Possession',     spd:82, cat:80, rte:74 },
      { num:81, name:'H. Njoku',       pos:'TE',  ovr:88, age: 30, experience_years: 8, arch:'Receiving',      spd:84, str:80, cat:88, rte:84, awr:84, tend:['yac_threat','red_zone_target'] },
      { num:73, name:'J. Wills Jr.',   pos:'LT',  ovr:78, age: 26, experience_years: 4, arch:'Pass Protector', str:84, awr:78 },
      { num:76, name:'J. Bitonio',     pos:'LG',  ovr:90, age: 28, experience_years: 6, arch:'Run Blocker',    str:90, awr:92, tend:['pull_blocker','anchor'] },
      { num:55, name:'E. Pocic',       pos:'C',   ovr:80, age: 26, experience_years: 4, arch:'Pass Protector', str:80, awr:84 },
      { num:78, name:'W. Teller',      pos:'RG',  ovr:88, age: 28, experience_years: 6, arch:'Run Blocker',    str:96, awr:84, tend:['pull_blocker','bull_rush'] },
      { num:79, name:'J. Conklin',     pos:'RT',  ovr:84, age: 25, experience_years: 3, arch:'Pass Protector', str:88, awr:86, tend:['anchor'] },
      { num:99, name:'D. Tomlinson',   pos:'DT',  ovr:78, age: 29, experience_years: 7, arch:'Run Stopper',    str:90, tak:84, tend:['two_gap'] },
      { num:91, name:'M. Smith',       pos:'DT',  ovr:74, age: 26, experience_years: 4, arch:'Pass Rusher',    str:84, psr:80 },
      { num:49, name:'Cole Schweser',  pos:'OLB',  ovr:85, age: 23, experience_years: 1, arch:'Pass Rusher',    spd:84, str:84, psr:88, awr:84,tak:88,},
      { num:95, name:'M. Garrett',     pos:'LE',  ovr:99, age: 33, experience_years: 11, arch:'Pass Rusher',    spd:96, str:96, psr:99, tak:88, awr:96, tend:['edge_speed','bull_rush'] },
      { num:90, name:'J. Smith',       pos:'RE',  ovr:88, age: 31, experience_years: 9, arch:'Pass Rusher',    spd:88, str:88, psr:90, awr:84, tend:['edge_speed'] },
      { num:53, name:'J. Owusu-Koramoah',pos:'MLB',ovr:86, age: 29, experience_years: 7,arch:'Hybrid',         spd:90, tak:84, cov:88, awr:84, tend:['zone_drop','blitz_threat'] },
      { num:41, name:'J. Hall',        pos:'OLB', ovr:74, age: 26, experience_years: 4, arch:'Run Stopper',    spd:80, tak:84 },
      { num:24, name:'Donovan Ward ',  pos:'CB',  ovr:84, age: 27, experience_years: 5, arch:'Hybrid',         spd:90, cov:88, awr:82, tend:['press_man'] },
      { num:21, name:'M. Newsome',     pos:'CB',  ovr:78, age: 27, experience_years: 5, arch:'Hybrid',         spd:88, cov:80, awr:78 },
      { num: 8, name:'J. Hawkins',     pos:'FS',  ovr:80, age: 27, experience_years: 5, arch:'Ball Hawk',      spd:86, cov:86, awr:82 },
      { num:23, name:'G. Delpit',      pos:'SS',  ovr:80, age: 29, experience_years: 7, arch:'Hybrid',         spd:84, tak:84, cov:80, awr:82 },
      { num: 4, name:'D. Hopkins',     pos:'K',   ovr:80, age: 29, experience_years: 7, arch:'Accuracy',       str:78, awr:84 },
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
    coaching: { hc: 'DeMeco Ryans', off: 'Vertical Attack', def: 'Hybrid', fourthDownAggression: 78, tempo: 'Fast', notes: 'Stroud-led downfield passing, defense built on pass rush' },
    players: [
      { num: 7, name:'C. Stroud',      pos:'QB',  ovr:83, age: 26, experience_years: 4, arch:'Gunslinger',     spd:78, awr:90, thp:91, tha:92, sta:88, inj:84, tend:['aggressive_deep','quick_release','pocket_passer'] },
      { num:11, name:'D. Mills',       pos:'QB',  ovr:72, age: 28, experience_years: 6, arch:'Field General',  spd:68, awr:80, thp:82, tha:82, tend:['safe_decisions'] },
      { num:25, name:'J. Mixon',       pos:'RB',  ovr:84, age: 23, experience_years: 1, arch:'Power',          spd:86, str:88, cat:80, awr:84, sta:88, tend:['break_tackles','patient_runner'] },
      { num:26, name:'D. Montgomery',  pos:'RB',  ovr:84, age: 27, experience_years: 5, arch:'Power',          spd:82, str:92, cat:80, awr:86, sta:90, skinTone:6, faceIdx:2, hairIdx:9, hairColor:'black', tend:['break_tackles','patient_runner'] },
      { num: 3, name:'N. Collins',     pos:'WR',  ovr:90, age: 26, experience_years: 4, arch:'Possession',     spd:88, str:88, cat:92, rte:84, awr:84, tend:['contested_catch','red_zone_target'] },
      { num:13, name:'C. Olave',       pos:'WR',  ovr:84, age: 27, experience_years: 5, arch:'Route Technician', spd:90, cat:84, rte:90, awr:84, tend:['crisp_routes','deep_threat'] },
      { num: 5, name:'J. Dell',        pos:'WR',  ovr:78, age: 26, experience_years: 4, arch:'Route Technician', spd:90, agi:90, cat:80, rte:84, tend:['yac_threat'] },
      { num:84, name:'D. Schultz',     pos:'TE',  ovr:80, age: 24, experience_years: 2, arch:'Receiving',      spd:78, cat:86, rte:82, awr:84 },
      { num:75, name:'L. Tunsil',      pos:'LT',  ovr:90, age: 30, experience_years: 8, arch:'Pass Protector', str:88, agi:84, awr:90, tend:['anchor'] },
      { num:74, name:'K. Green',       pos:'LG',  ovr:74, age: 24, experience_years: 2, arch:'Run Blocker',    str:84, awr:74 },
      { num:55, name:'J. Scruggs',     pos:'C',   ovr:78, age: 26, experience_years: 4, arch:'Pass Protector', str:80, awr:80 },
      { num:71, name:'T. Howard',      pos:'RG',  ovr:80, age: 25, experience_years: 3, arch:'Run Blocker',    str:84, awr:80 },
      { num:72, name:'B. Hutchinson',  pos:'RT',  ovr:78, age: 28, experience_years: 6, arch:'Pass Protector', str:84, awr:74 },
      { num:99, name:'M. Smith',       pos:'DT',  ovr:78, age: 27, experience_years: 5, arch:'Pass Rusher',    str:84, psr:82 },
      { num:96, name:'T. Settle',      pos:'DT',  ovr:74, age: 26, experience_years: 4, arch:'Run Stopper',    str:88, tak:80 },
      { num:90, name:'W. Anderson Jr.',pos:'LE',  ovr:93, age: 31, experience_years: 9, arch:'Pass Rusher',    spd:93, str:87, psr:93, awr:88, tend:['edge_speed'] },
      { num:58, name:'D. Hunter',      pos:'RE',  ovr:88, age: 28, experience_years: 6, arch:'Pass Rusher',    spd:88, str:84, psr:90, awr:88, tend:['edge_speed','bull_rush'] },
      { num:54, name:'A. Al-Shaair',   pos:'MLB', ovr:80, age: 26, experience_years: 4, arch:'Run Stopper',    spd:84, tak:88, awr:80, tend:['big_hitter'] },
      { num: 0, name:'C. Lassiter',    pos:'OLB', ovr:74, age: 28, experience_years: 6, arch:'Hybrid',         spd:84, tak:80, cov:78 },
      { num: 1, name:'D. Stingley Jr.',pos:'CB',  ovr:92, age: 31, experience_years: 9, arch:'Hybrid',         spd:92, agi:92, cov:94, awr:88, tend:['press_man','jump_routes'] },
      { num:23, name:'K. Jackson',     pos:'CB',  ovr:78, age: 24, experience_years: 2, arch:'Hybrid',         spd:88, cov:80 },
      { num:31, name:'J. Pitre',       pos:'FS',  ovr:84, age: 28, experience_years: 6, arch:'Ball Hawk',      spd:86, tak:84, cov:84, awr:84, tend:['big_hitter'] },
      { num:36, name:'J. Owens',       pos:'SS',  ovr:78, age: 26, experience_years: 4, arch:'Hybrid',         spd:84, tak:84, cov:78 },
      { num: 6, name:'K. Fairbairn',   pos:'K',   ovr:82, age: 29, experience_years: 7, arch:'Accuracy',       str:80, awr:84 },
      { num: 8, name:'T. Long',        pos:'P',   ovr:78, age: 28, experience_years: 6, arch:'Directional',    str:84, awr:78 },
    ],
  },
  IND: {
    abbr: 'IND', team: 'Indianapolis C',
    coaching: { hc: 'Shane Steichen', off: 'Run Heavy', def: 'Zone Coverage', fourthDownAggression: 72, tempo: 'Average', notes: 'Run-first identity behind J. Taylor; play-action shots' },
    players: [
      { num: 8, name:'D. Jones',       pos:'QB',  ovr:80, age: 27, experience_years: 5, arch:'Mobile Passer',  spd:88, agi:84, str:86, awr:78, thp:88, tha:80, sta:88, inj:74, tend:['scramble_often','escape_pressure','rpo_run'] },
      { num: 4, name:'A. Richardson',  pos:'QB',  ovr:78, age: 25, experience_years: 3, arch:'Scrambler',      spd:96, str:96, awr:70, thp:96, tha:74, tend:['scramble_often','aggressive_deep'] },
      { num:28, name:'J. Taylor',      pos:'RB',  ovr:90, age: 27, experience_years: 5, arch:'Power',          spd:94, acc:92, str:90, cat:74, awr:84, sta:88, inj:84, tend:['break_tackles','home_run_hitter'] },
      { num:25, name:'T. Goodson',     pos:'RB',  ovr:74, age: 23, experience_years: 1, arch:'Receiving',      spd:88, cat:80, agi:84 },
      { num:2, name:'J. Downs', pos:'WR',  ovr:76, age: 23, experience_years: 1, arch:'Possession',     spd:83, str:80, cat:82, rte:77, awr:84, tend:['contested_catch'] },
      { num:17, name:'A. Mitchell',    pos:'WR',  ovr:80, age: 25, experience_years: 3, arch:'Deep Threat',    spd:96, cat:80, rte:74, tend:['deep_threat'] },
      { num:14, name:'A. Pierce',      pos:'WR',  ovr:78, age: 27, experience_years: 5, arch:'Deep Threat',    spd:92, cat:80, rte:74, tend:['deep_threat'] },
      { num:80, name:'M. Alie-Cox',    pos:'TE',  ovr:74, age: 25, experience_years: 3, arch:'Blocking',       str:84, cat:78, rte:74, tend:['block_tight'] },
      { num:78, name:'B. Smith',       pos:'LT',  ovr:84, age: 26, experience_years: 4, arch:'Pass Protector', str:84, awr:84 },
      { num:72, name:'Q. Nelson',      pos:'LG',  ovr:96, age: 31, experience_years: 9, arch:'Run Blocker',    str:96, awr:90, tend:['pull_blocker','bull_rush','anchor'] },
      { num:63, name:'D. Kelly',       pos:'C',   ovr:80, age: 29, experience_years: 7, arch:'Pass Protector', str:80, awr:84 },
      { num:74, name:'W. Fries',       pos:'RG',  ovr:84, age: 25, experience_years: 3, arch:'Run Blocker',    str:88, awr:80, tend:['pull_blocker'] },
      { num:79, name:'B. Raimann',     pos:'RT',  ovr:84, age: 29, experience_years: 7, arch:'Pass Protector', str:84, agi:80, awr:84 },
      { num:90, name:'D. Buckner',     pos:'DT',  ovr:90, age: 27, experience_years: 5, arch:'Pass Rusher',    spd:80, str:92, tak:88, psr:92, awr:88, tend:['gap_shoot','bull_rush'] },
      { num:97, name:'G. Stewart',     pos:'DT',  ovr:74, age: 24, experience_years: 2, arch:'Run Stopper',    str:88, tak:80 },
      { num:51, name:'K. Paye',        pos:'LE',  ovr:80, age: 27, experience_years: 5, arch:'Pass Rusher',    spd:86, str:84, psr:84, tend:['edge_speed'] },
      { num:99, name:'L. Latu',        pos:'RE',  ovr:84, age: 25, experience_years: 3, arch:'Pass Rusher',    spd:88, str:80, psr:88, tend:['edge_speed'] },
      { num:53, name:'Z. Franklin',    pos:'MLB', ovr:84, age: 29, experience_years: 7, arch:'Run Stopper',    spd:88, tak:88, awr:82, tend:['big_hitter'] },
      { num:50, name:'S. Speed',       pos:'OLB', ovr:74, age: 27, experience_years: 5, arch:'Hybrid',         spd:84, tak:80, cov:78 },
      { num: 1, name:'S. Gardner',     pos:'CB',  ovr:96, age: 30, experience_years: 8, arch:'Hybrid',         spd:92, agi:92, cov:96, tak:78, awr:92, tend:['press_man','jump_routes'] },
      { num:21, name:'J. Jones',       pos:'CB',  ovr:80, age: 26, experience_years: 4, arch:'Hybrid',         spd:88, cov:82, awr:80 },
      { num:35, name:'N. Cross',       pos:'FS',  ovr:74, age: 27, experience_years: 5, arch:'Ball Hawk',      spd:84, cov:80, awr:74 },
      { num:31, name:'R. Bullard',     pos:'SS',  ovr:74, age: 24, experience_years: 2, arch:'Run Stopper',    spd:80, tak:84, cov:74 },
      { num: 6, name:'M. Gay',         pos:'K',   ovr:80, age: 30, experience_years: 8, arch:'Power Leg',      str:88, awr:80 },
      { num: 8, name:'R. Sanchez',     pos:'P',   ovr:78, age: 27, experience_years: 5, arch:'Directional',    str:84, awr:78 },
    ],
  },
  JAX: {
    abbr: 'JAX', team: 'Jacksonville J',
    coaching: { hc: 'Liam Coen', off: 'Air Raid', def: 'Man Coverage', fourthDownAggression: 76, tempo: 'Fast', notes: 'Spread + RPO concepts; aggressive 4th-down calls' },
    players: [
      { num: 1, name:'T. Lawrence',    pos:'QB',  ovr:88, age: 31, experience_years: 9, arch:'Gunslinger',     spd:82, awr:88, thp:96, tha:88, sta:88, inj:84, skinTone:2, faceIdx:4, hairIdx:4, hairColor:'blonde', tend:['aggressive_deep','play_action','pocket_passer'] },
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
    coaching: { hc: 'Brian Callahan', off: 'Vertical Attack', def: 'Hybrid', fourthDownAggression: 70, tempo: 'Fast', notes: 'Cam Ward shot-play offense; Henry-influenced power running' },
    players: [
      { num: 1, name:'C. Ward',        pos:'QB',  ovr:88, age: 30, experience_years: 8, arch:'Mobile Passer',  spd:88, agi:88, str:90, awr:80, thp:96, tha:84, sta:88, inj:84, skinTone:5, faceIdx:5, hairIdx:0, hairColor:'black', tend:['scramble_often','aggressive_deep','off_platform','escape_pressure'] },
      { num:17, name:'W. Levis',       pos:'QB',  ovr:74, age: 24, experience_years: 2, arch:'Gunslinger',     spd:80, awr:74, thp:96, tha:74, tend:['aggressive_deep'] },
      { num:25, name:'T. Pollard',     pos:'RB',  ovr:80, age: 23, experience_years: 1, arch:'Elusive',        spd:90, agi:90, cat:80, awr:80, sta:84, tend:['cutback','home_run_hitter'] },
      { num:32, name:'T. Spears',      pos:'RB',  ovr:78, age: 27, experience_years: 5, arch:'Receiving',      spd:88, cat:84, agi:88, tend:['pass_catcher'] },
      { num: 7, name:'W. Robinson',    pos:'WR',  ovr:82, age: 26, experience_years: 4, arch:'Route Technician', spd:90, agi:92, cat:86, rte:88, awr:80, tend:['yac_threat','crisp_routes'] },
      { num: 8, name:'C. Tate',        pos:'WR',  ovr:80, age: 27, experience_years: 5, arch:'Possession',     spd:86, str:80, cat:88, rte:84, awr:80, tend:['contested_catch','red_zone_target'] },
      { num:11, name:'C. Ridley',      pos:'WR',  ovr:84, age: 26, experience_years: 4, arch:'Deep Threat',    spd:92, cat:84, rte:88, awr:82, tend:['deep_threat','crisp_routes'] },
      { num:13, name:'T. Burks',       pos:'WR',  ovr:74, age: 24, experience_years: 2, arch:'Route Technician', spd:88, cat:80, rte:78 },
      { num:84, name:'C. Okonkwo',     pos:'TE',  ovr:80, age: 28, experience_years: 6, arch:'Receiving',      spd:84, cat:84, rte:80, awr:78 },
      { num:75, name:'J. Latham',      pos:'LT',  ovr:84, age: 26, experience_years: 4, arch:'Pass Protector', str:90, awr:80, tend:['anchor'] },
      { num:67, name:'P. Skoronski',   pos:'LG',  ovr:84, age: 26, experience_years: 4, arch:'Athletic',       str:84, agi:84, awr:84, tend:['pull_blocker'] },
      { num:55, name:'L. Daniels',     pos:'C',   ovr:78, age: 28, experience_years: 6, arch:'Pass Protector', str:80, awr:80 },
      { num:78, name:'D. Radunz',      pos:'RG',  ovr:74, age: 28, experience_years: 6, arch:'Run Blocker',    str:84, awr:74 },
      { num:71, name:'N. Petit-Frere', pos:'RT',  ovr:74, age: 28, experience_years: 6, arch:'Pass Protector', str:84, awr:74 },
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
      {
        num:15, name:'Patrick Malone', pos:'QB', ovr:99, arch:'Scrambler',
        role:'Franchise Elite QB',
        age:30, birthday:'1995-09-17', college:'West Texas Tech', height:74, weight:225,
        draftPick:10, draftRound:1, draftYear:2017, draftTeam:'KCM',
        experience_years:9, inj:92, sta:94, clutch_factor:99,
        spd:84, agi:90, str:96, awr:96, thp:96, tha:94,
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
          {icon:'🏆',label:'NFL MVP',                    desc:'2018, 2022',                   year:2022},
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
    coaching: { hc: 'Klint Kubiak', off: 'Balanced', def: 'Zone Coverage', fourthDownAggression: 60, tempo: 'Average', notes: 'Mendoza-led balanced attack; Maxx Crosby anchors front' },
    players: [
      { num: 15, name:'F. Mendoza',     pos:'QB',  ovr:84, age: 22, experience_years: 1, arch:'Field General',  spd:78, agi:80, str:84, awr:88, thp:84, tha:92, sta:88, inj:88, skinTone:4, faceIdx:1, hairIdx:2, hairColor:'black', draftPick:1, draftRound:1, draftYear:2026, draftTeam:'LVR', tend:['quick_release','safe_decisions','play_action','pocket_passer'] },
      { num: 8, name:'K. Cousins',     pos:'QB',  ovr:80, age: 28, experience_years: 6, arch:'Field General',  spd:64, awr:90, thp:84, tha:90, sta:84, inj:80, tend:['pocket_passer','play_action','safe_decisions'] },
      { num:2, name:'A. Jentey',      pos:'RB',  ovr:84, age: 24, experience_years: 2, arch:'Power',          spd:86, acc:86, str:90, cat:80, awr:84, sta:88, tend:['break_tackles','patient_runner'] },
      { num:25, name:'Z. Charbonnet',  pos:'RB',  ovr:76, age: 23, experience_years: 1, arch:'Power',          spd:84, str:86, awr:78, tend:['break_tackles'] },
      { num:11, name:'J. Meyers',      pos:'WR',  ovr:80, age: 25, experience_years: 3, arch:'Possession',     spd:82, cat:88, rte:84, awr:84, tend:['crisp_routes'] },
      { num: 1, name:'T. Tucker',      pos:'WR',  ovr:74, age: 27, experience_years: 5, arch:'Deep Threat',    spd:96, cat:78, rte:74, tend:['deep_threat'] },
      { num:13, name:'D. Mims',        pos:'WR',  ovr:72, age: 25, experience_years: 3, arch:'Possession',     spd:80, cat:80, rte:72 },
      { num:85, name:'B. Bowers',      pos:'TE',  ovr:92, age: 28, experience_years: 6, arch:'Receiving',      spd:88, str:80, cat:92, rte:90, awr:88, tend:['yac_threat','red_zone_target','crisp_routes'] },
      { num:74, name:'K. Miller',      pos:'LT',  ovr:78, age: 26, experience_years: 4, arch:'Pass Protector', str:84, awr:78 },
      { num:65, name:'D. Parham',      pos:'LG',  ovr:74, age: 26, experience_years: 4, arch:'Run Blocker',    str:84, awr:74 },
      { num:55, name:'J. Meinerz',     pos:'C',   ovr:74, age: 26, experience_years: 4, arch:'Pass Protector', str:80, awr:78 },
      { num:71, name:'C. Munford',     pos:'RG',  ovr:74, age: 25, experience_years: 3, arch:'Run Blocker',    str:84, awr:74 },
      { num:78, name:'T. Eluemunor',   pos:'RT',  ovr:78, age: 28, experience_years: 6, arch:'Pass Protector', str:84, awr:78 },
      { num:98, name:'M. Crosby',      pos:'LE',  ovr:96, age: 30, experience_years: 8, arch:'Pass Rusher',    spd:90, str:92, psr:96, tak:88, awr:92, tend:['edge_speed','bull_rush','blitz_threat'] },
      { num:91, name:'T. Tuipulotu',   pos:'DT',  ovr:78, age: 29, experience_years: 7, arch:'Pass Rusher',    str:84, psr:82, tend:['gap_shoot'] },
      { num:99, name:'A. Butler',      pos:'DT',  ovr:74, age: 24, experience_years: 2, arch:'Run Stopper',    str:88, tak:80 },
      { num:90, name:'M. Koonce',      pos:'RE',  ovr:80, age: 27, experience_years: 5, arch:'Pass Rusher',    spd:88, psr:84, tend:['edge_speed'] },
      { num:50, name:'D. Edwards',     pos:'MLB', ovr:80, age: 25, experience_years: 3, arch:'Run Stopper',    spd:84, tak:88, awr:82, tend:['big_hitter'] },
      { num:54, name:'R. White',       pos:'OLB', ovr:80, age: 28, experience_years: 6, arch:'Hybrid',         spd:88, tak:84, cov:78 },
      { num:24, name:'N. Hobbs',       pos:'CB',  ovr:80, age: 23, experience_years: 1, arch:'Hybrid',         spd:88, cov:84, awr:80, tend:['press_man'] },
      { num:21, name:'J. Bynum',       pos:'CB',  ovr:74, age: 22, experience_years: 1, arch:'Hybrid',         spd:88, cov:78 },
      { num:32, name:'M. Hooker',      pos:'FS',  ovr:78, age: 26, experience_years: 4, arch:'Ball Hawk',      spd:84, cov:84, awr:80 },
      { num: 3, name:'I. Pola-Mao',    pos:'SS',  ovr:74, age: 26, experience_years: 4, arch:'Hybrid',         spd:80, tak:84, cov:74 },
      { num: 2, name:'D. Carlson',     pos:'K',   ovr:90, age: 31, experience_years: 9, arch:'Power Leg',      str:90, awr:90 },
      { num: 6, name:'A. Cole',        pos:'P',   ovr:82, age: 26, experience_years: 4, arch:'Directional',    str:88, awr:80 },
    ],
  },
  LAC: {
    abbr: 'LAC', team: 'Los Angeles Co',
    coaching: { hc: 'Jim Harbaugh', off: 'Run Heavy', def: 'Man Coverage', fourthDownAggression: 78, tempo: 'Average', notes: 'Smashmouth identity, Hilliard vertical shots off play-action' },
    players: [
      { num:10, name:'Jonah Hilliard', pos:'QB',  ovr:92, age: 28, experience_years: 6,  arch:'Gunslinger',     spd:82, agi:80, str:96, awr:88, thp:99, tha:88, sta:88, inj:84, tend:['pocket_passer','aggressive_deep','play_action','off_platform','escape_pressure'] },
      { num:14, name:'T. Heinicke',    pos:'QB',  ovr:72, age: 26, experience_years: 4, arch:'Mobile Passer',  spd:80, awr:78, thp:80, tha:78, tend:['scramble_often'] },
      { num:30, name:'N. Harris',      pos:'RB',  ovr:80, age: 26, experience_years: 4, arch:'Power',          spd:84, str:90, cat:78, awr:80, sta:86, tend:['break_tackles','patient_runner'] },
      { num:24, name:'O. Dobbins',     pos:'RB',  ovr:78, age: 25, experience_years: 3, arch:'Elusive',        spd:88, agi:88, cat:78, awr:80, tend:['cutback'] },
      { num:11, name:'L. McConkey',    pos:'WR',  ovr:84, age: 26, experience_years: 4, arch:'Route Technician', spd:88, agi:90, cat:84, rte:90, awr:84, tend:['crisp_routes','yac_threat'] },
      { num: 1, name:'Q. Johnston',    pos:'WR',  ovr:78, age: 24, experience_years: 2, arch:'Deep Threat',    spd:92, cat:80, rte:74, tend:['deep_threat'] },
      { num:13, name:'J. Palmer',      pos:'WR',  ovr:74, age: 24, experience_years: 2, arch:'Possession',     spd:84, cat:80, rte:74 },
      { num:88, name:'W. Dissly',      pos:'TE',  ovr:80, age: 26, experience_years: 4, arch:'Blocking',       str:88, cat:80, rte:74, awr:84, tend:['block_tight'] },
      { num:74, name:'R. Slater',      pos:'LT',  ovr:96, age: 33, experience_years: 11, arch:'Pass Protector', str:88, agi:84, awr:96, tend:['anchor'] },
      { num:73, name:'Z. Bradbury',    pos:'LG',  ovr:78, age: 25, experience_years: 3, arch:'Pass Protector', str:84, awr:80 },
      { num:55, name:'B. Bozeman',     pos:'C',   ovr:80, age: 25, experience_years: 3, arch:'Pass Protector', str:80, awr:84 },
      { num:69, name:'M. Becton',      pos:'RG',  ovr:78, age: 28, experience_years: 6, arch:'Run Blocker',    str:90, awr:74 },
      { num:78, name:'J. Alt',         pos:'RT',  ovr:84, age: 26, experience_years: 4, arch:'Pass Protector', str:88, agi:80, awr:80 },
      { num:97, name:'P. Mekari',      pos:'DT',  ovr:78, age: 29, experience_years: 7, arch:'Run Stopper',    str:88, tak:84, tend:['two_gap'] },
      { num:91, name:'M. Pipkins',     pos:'DT',  ovr:74, age: 28, experience_years: 6, arch:'Run Stopper',    str:88, tak:80 },
      { num:55, name:'K. Mack',        pos:'LE',  ovr:88, age: 30, experience_years: 8, arch:'Pass Rusher',    spd:84, str:88, psr:90, awr:88, tend:['edge_speed','bull_rush'] },
      { num:90, name:'T. Bosa',        pos:'RE',  ovr:88, age: 28, experience_years: 6, arch:'Pass Rusher',    spd:88, str:88, psr:92, awr:84, tend:['edge_speed','bull_rush'] },
      { num:42, name:'D. Henley',      pos:'MLB', ovr:78, age: 29, experience_years: 7, arch:'Run Stopper',    spd:84, tak:88, awr:80 },
      { num:54, name:'D. Tranquill',   pos:'OLB', ovr:80, age: 27, experience_years: 5, arch:'Hybrid',         spd:84, tak:84, cov:80 },
      { num:20, name:'A. Samuel Jr.',  pos:'CB',  ovr:80, age: 27, experience_years: 5, arch:'Hybrid',         spd:88, cov:84, awr:80, tend:['press_man'] },
      { num:27, name:'C. Hart',        pos:'CB',  ovr:78, age: 27, experience_years: 5, arch:'Hybrid',         spd:88, cov:80 },
      { num:34, name:'D. James Jr.',   pos:'FS',  ovr:84, age: 28, experience_years: 6, arch:'Hybrid',         spd:84, tak:88, cov:84, awr:88, tend:['big_hitter','blitz_threat'] },
      { num:21, name:'A. Gilman',      pos:'SS',  ovr:74, age: 27, experience_years: 5, arch:'Run Stopper',    spd:80, tak:84, cov:74 },
      { num: 6, name:'C. Dicker',      pos:'K',   ovr:84, age: 30, experience_years: 8, arch:'Accuracy',       str:84, awr:88 },
      { num: 4, name:'J. Hekker',      pos:'P',   ovr:84, age: 30, experience_years: 8, arch:'Directional',    str:88, awr:88 },
    ],
  },

  // ════════════════════════ NFC EAST ════════════════════════
  DAL: {
    abbr: 'DAL', team: 'Dallas C',
    coaching: { hc: 'Brian Schottenheimer', off: 'Air Raid', def: 'Man Coverage', fourthDownAggression: 70, tempo: 'Fast', notes: 'Dak quick game + Lamb iso routes; Parsons-led pressure' },
    players: [
      { num: 4, name:'D. Prescott',    pos:'QB',  ovr:90, age: 30, experience_years: 8, arch:'Field General',  spd:74, awr:92, thp:88, tha:92, sta:84, inj:80, tend:['quick_release','play_action','pocket_passer','aggressive_deep'] },
      { num:19, name:'Joe Milton III',        pos:'QB',  ovr:72, age: 25, experience_years: 3, arch:'Field General',  spd:64, awr:80, thp:80, tha:82, tend:['safe_decisions'] },
      { num:23, name:'R. Williams',    pos:'RB',  ovr:78, age: 27, experience_years: 5, arch:'Power',          spd:84, str:88, awr:78, sta:84, tend:['break_tackles'] },
      { num:21, name:'E. Elliott',     pos:'RB',  ovr:74, age: 22, experience_years: 1, arch:'Power',          spd:78, str:88, awr:84, tend:['patient_runner','pass_block'] },
      { num:88, name:'C. Lamb',        pos:'WR',  ovr:96, age: 28, experience_years: 6, arch:'Route Technician', spd:92, agi:96, cat:92, rte:96, awr:88, tend:['crisp_routes','yac_threat','contested_catch'] },
      { num:18, name:'J. Tolbert',     pos:'WR',  ovr:78, age: 28, experience_years: 6, arch:'Deep Threat',    spd:92, cat:80, rte:78, tend:['deep_threat'] },
      { num:13, name:'J. Cooks',       pos:'WR',  ovr:78, age: 27, experience_years: 5, arch:'Deep Threat',    spd:88, cat:84, rte:84, awr:84, tend:['deep_threat'] },
      { num:87, name:'J. Ferguson',    pos:'TE',  ovr:80, age: 27, experience_years: 5, arch:'Receiving',      spd:80, cat:86, rte:82, awr:80 },
      { num:71, name:'T. Smith',       pos:'LT',  ovr:96, age: 33, experience_years: 11, arch:'Pass Protector', str:90, agi:84, awr:96, tend:['anchor'] },
      { num:64, name:'T. Beebe',       pos:'LG',  ovr:74, age: 28, experience_years: 6, arch:'Run Blocker',    str:84, awr:74 },
      { num:67, name:'C. Biadasz',     pos:'C',   ovr:84, age: 27, experience_years: 5, arch:'Pass Protector', str:84, awr:88 },
      { num:73, name:'Z. Martin',      pos:'RG',  ovr:92, age: 31, experience_years: 9, arch:'Run Blocker',    str:92, awr:96, tend:['pull_blocker','anchor'] },
      { num:78, name:'T. Steele',      pos:'RT',  ovr:74, age: 26, experience_years: 4, arch:'Pass Protector', str:84, awr:74 },
      { num:96, name:'M. Smith',       pos:'DT',  ovr:78, age: 27, experience_years: 5, arch:'Pass Rusher',    str:84, psr:84 },
      { num:98, name:'O. Odighizuwa',  pos:'DT',  ovr:84, age: 28, experience_years: 6, arch:'Pass Rusher',    spd:80, str:88, psr:88, awr:80, tend:['gap_shoot','bull_rush'] },
      { num:11, name:'M. Parsons',     pos:'LE',  ovr:99, age: 31, experience_years: 9, arch:'Pass Rusher',    spd:96, str:92, psr:99, tak:88, awr:92, tend:['edge_speed','bull_rush','blitz_threat'] },
      { num:90, name:'D. Lawrence',    pos:'RE',  ovr:84, age: 28, experience_years: 6, arch:'Pass Rusher',    spd:80, str:88, psr:88, awr:88, tend:['bull_rush'] },
      { num:54, name:'D. Wilson',      pos:'MLB', ovr:84, age: 27, experience_years: 5, arch:'Run Stopper',    spd:88, tak:88, awr:80, tend:['big_hitter'] },
      { num:43, name:'D. Clark',       pos:'OLB', ovr:74, age: 28, experience_years: 6, arch:'Hybrid',         spd:84, tak:80, cov:78 },
      { num:24, name:'T. Diggs',       pos:'CB',  ovr:88, age: 26, experience_years: 4, arch:'Ball Hawk',      spd:90, agi:88, cov:90, tak:78, awr:88, tend:['press_man','jump_routes'] },
      { num:27, name:'J. Bland',       pos:'CB',  ovr:84, age: 26, experience_years: 4, arch:'Hybrid',         spd:88, cov:86, awr:82, tend:['jump_routes'] },
      { num: 7, name:'D. Bland',       pos:'FS',  ovr:80, age: 27, experience_years: 5, arch:'Ball Hawk',      spd:84, cov:84, awr:84 },
      { num:31, name:'M. Hooker',      pos:'SS',  ovr:80, age: 26, experience_years: 4, arch:'Hybrid',         spd:84, tak:86, cov:80, tend:['big_hitter'] },
      { num: 2, name:'B. Aubrey',      pos:'K',   ovr:96, age: 30, experience_years: 8, arch:'Power Leg',      str:96, awr:92 },
      { num: 6, name:'B. Anger',       pos:'P',   ovr:84, age: 28, experience_years: 6, arch:'Directional',    str:88, awr:88 },
    ],
  },
  NYE: {
    abbr: 'NYE', team: 'New York Empire',
    coaching: { hc: 'John Harbaugh', off: 'Vertical Attack', def: 'Hybrid', fourthDownAggression: 90, tempo: 'Fast', notes: 'Dart-led RPO + Skattebo power; Harbaugh aggressive on 4th down' },
    players: [
      { num: 6,  name:'Jason Dart',     pos:'QB',  ovr:88, age:23, experience_years:1, arch:'Scrambler',       spd:92, agi:90, str:86, awr:81, thp:88, tha:80, sta:90, inj:88, draftYear:2025, draftTeam:'NYE', draftRound:1, draftPick:25, skinTone:2, faceIdx:1, hairIdx:2, hairColor:'brown', tend:['scramble_often','rpo_run','aggressive_deep','escape_pressure'] },
      { num:19,  name:'J. Winston',     pos:'QB',  ovr:74, age:25, experience_years:6, arch:'Mobile Passer',   spd:80, awr:76, thp:84, tha:81 },
      { num:44,  name:'Gage Henderson',    pos:'RB',  ovr:87, age:22, experience_years:1, arch:'Power',           spd:84, acc:86, str:94, cat:78, awr:80, sta:88, inj:84, skinTone:4, faceIdx:2, hairIdx:0, hairColor:'black', tend:['break_tackles','patient_runner'] },
      { num:26,  name:'T. Tracy',       pos:'RB',  ovr:76, age:24, experience_years:2, arch:'Power',           spd:84, str:86, awr:76, tend:['break_tackles'] },
      { num: 1,  name:'Marcus Chase,',      pos:'WR',  ovr:90, age:23, experience_years:2, arch:'Route Technician',spd:96, acc:97, release:93, changeOfDirection:96, sta:88, str:68, agi:94, cat:88, rte:90, awr:84, draftYear:2024, draftRound:1, draftPick:6, draftTeam:'NYE', tend:['yac_threat','crisp_routes'] },
      { num:13,  name:'D. Mooney',      pos:'WR',  ovr:78, age:26, experience_years:4, arch:'Deep Threat',     spd:90, cat:80, rte:78, tend:['deep_threat'] },
      { num:16,  name:'M. Fields',      pos:'WR',  ovr:77, age:22, experience_years:0, arch:'Possession',      spd:81, cat:84, rte:78, awr:76, sta:84, inj:82 },
      { num:18,  name:'I. Hodgins',     pos:'WR',  ovr:74, age:25, experience_years:3, arch:'Possession',      spd:80, cat:84, rte:74 },
      { num:85, name:'I. Likely',      pos:'TE',  ovr:82, age: 29, experience_years: 6, arch:'Vertical',       spd:88, cat:84, rte:80, tend:['yac_threat'] },
      { num:84,  name:'T. Johnson',     pos:'TE',  ovr:78, age:26, experience_years:4, arch:'Receiving',       spd:80, cat:84, rte:78, awr:78 },
      { num:78,  name:'A. Thomas',      pos:'LT',  ovr:90, age:30, experience_years:8, arch:'Pass Protector',  str:92, agi:80, awr:90, tend:['anchor'] },
      { num:65,  name:'J.C. Davis',     pos:'LG',  ovr:73, age:22, experience_years:0, arch:'Athletic',        spd:72, agi:74, str:82, awr:75, sta:80, inj:80 },
      { num:67,  name:'J. Schmitz',     pos:'C',   ovr:78, age:25, experience_years:3, arch:'Pass Protector',  str:80, awr:80 },
      { num:74,  name:'F. Mauigoa',     pos:'RG',  ovr:80, age:21, experience_years:0, arch:'Pass Protector',  spd:70, str:90, awr:78, sta:85, inj:86 },
      { num:75,  name:'J. Eluemunor',   pos:'RT',  ovr:78, age:28, experience_years:6, arch:'Pass Protector',  str:84, awr:78 },
      { num:90,  name:'K. Thibodeaux',  pos:'LE',  ovr:84, age:25, experience_years:3, arch:'Pass Rusher',     spd:90, str:84, psr:88, awr:80, tend:['edge_speed','bull_rush'] },
      { num:55,  name:'B. Burns',       pos:'RE',  ovr:88, age:28, experience_years:6, arch:'Pass Rusher',     spd:90, str:84, psr:92, tend:['edge_speed'] },
      { num:91,  name:'R. McCloud III', pos:'DT',  ovr:78, age:25, experience_years:3, arch:'Pass Rusher',     str:84, psr:82 },
      { num:99,  name:'D. Nunez',       pos:'DT',  ovr:74, age:28, experience_years:6, arch:'Run Stopper',     str:88, tak:80 },
      { num:52,  name:'A. Reese',       pos:'OLB', ovr:78, age:21, experience_years:0, arch:'Pass Rusher',     spd:83, str:82, tak:86, psr:80, cov:70, awr:76, sta:84, inj:82, tend:['edge_speed','blitz_threat'] },
      { num:51,  name:'J. Kelly',       pos:'OLB', ovr:75, age:23, experience_years:0, arch:'Pass Rusher',     spd:84, psr:82, tak:79, cov:72, awr:74, sta:84, inj:82 },
      { num:54,  name:'B. Okereke',     pos:'MLB', ovr:80, age:29, experience_years:7, arch:'Hybrid',          spd:88, tak:84, cov:80, awr:80, tend:['zone_drop'] },
      { num:50,  name:'M. Carter',      pos:'MLB', ovr:74, age:28, experience_years:6, arch:'Hybrid',          spd:84, tak:80, cov:78 },
      { num:24,  name:'D. Phillips',    pos:'CB',  ovr:80, age:26, experience_years:4, arch:'Hybrid',          spd:88, cov:84, awr:80, tend:['press_man'] },
      { num:30,  name:'C. Hood',        pos:'CB',  ovr:74, age:20, experience_years:0, arch:'Hybrid',          spd:86, agi:84, cov:78, tak:68, awr:70, sta:82, inj:80 },
      { num:21,  name:'C. Holmes',      pos:'CB',  ovr:72, age:23, experience_years:1, arch:'Hybrid',          spd:88, cov:78 },
      { num:32,  name:'J. Pinnock',     pos:'FS',  ovr:78, age:29, experience_years:7, arch:'Ball Hawk',       spd:84, cov:84, awr:80 },
      { num:25,  name:'D. Belton',      pos:'SS',  ovr:74, age:27, experience_years:5, arch:'Run Stopper',     spd:80, tak:84, cov:74 },
      { num: 4,  name:'J. Sanders',     pos:'K',   ovr:82, age:30, experience_years:8, arch:'Accuracy',        str:84, awr:88 },
      { num:11,  name:'J. Gillan',      pos:'P',   ovr:78, age:27, experience_years:5, arch:'Power Leg',       str:84, awr:78 },
    ],
  },
  NYG: {
    abbr: 'NYG', team: 'New York G',
    coaching: { hc: 'John Harbaugh', off: 'Vertical Attack', def: 'Hybrid', fourthDownAggression: 84, tempo: 'Fast', notes: 'Dart-led RPO + Skattebo power; aggressive on 4th down' },
    players: [
      { num: 6, name:'Jason Dart',     pos:'QB',  ovr:85, age: 29, experience_years: 7, arch:'Scrambler',      spd:92, agi:90, str:86, awr:81, thp:88, tha:80, sta:90, inj:88, skinTone:2, faceIdx:1, hairIdx:2, hairColor:'brown', tend:['scramble_often','rpo_run','aggressive_deep','escape_pressure'] },
      { num: 19, name:'J. Winston',        pos:'QB',  ovr:74, age: 25, experience_years: 3, arch:'Mobile Passer',  spd:80, awr:76, thp:84, tha:81 },
      { num:44, name:'C. Skattebo',    pos:'RB',  ovr:84, age: 27, experience_years: 5, arch:'Power',          spd:84, acc:86, str:94, cat:78, awr:80, sta:88, inj:84, skinTone:4, faceIdx:2, hairIdx:0, hairColor:'black', tend:['break_tackles','patient_runner'] },
      { num:26, name:'T. Tracy',       pos:'RB',  ovr:76, age: 24, experience_years: 2, arch:'Power',          spd:84, str:86, awr:76, tend:['break_tackles'] },
      { num: 1, name:'M. Nabers',      pos:'WR',  ovr:90, age: 29, experience_years: 7, arch:'Route Technician', spd:92, agi:94, cat:88, rte:90, awr:84, tend:['yac_threat','crisp_routes'] },
      { num:13, name:'D. Mooney',      pos:'WR',  ovr:78, age: 26, experience_years: 4, arch:'Deep Threat',    spd:90, cat:80, rte:78, tend:['deep_threat'] },
      { num:18, name:'I. Hodgins',     pos:'WR',  ovr:74, age: 25, experience_years: 3, arch:'Possession',     spd:80, cat:84, rte:74 },
      { num:84, name:'T. Johnson',     pos:'TE',  ovr:78, age: 26, experience_years: 4, arch:'Receiving',      spd:80, cat:84, rte:78, awr:78 },
      { num:78, name:'A. Thomas',      pos:'LT',  ovr:90, age: 30, experience_years: 8, arch:'Pass Protector', str:92, agi:80, awr:90, tend:['anchor'] },
      { num:73, name:'J. Runyan',      pos:'LG',  ovr:78, age: 29, experience_years: 7, arch:'Run Blocker',    str:84, awr:80 },
      { num:67, name:'J. Schmitz',     pos:'C',   ovr:78, age: 25, experience_years: 3, arch:'Pass Protector', str:80, awr:80 },
      { num:65, name:'G. Van Roten',   pos:'RG',  ovr:74, age: 28, experience_years: 6, arch:'Run Blocker',    str:80, awr:74 },
      { num:74, name:'J. Eluemunor',   pos:'RT',  ovr:78, age: 28, experience_years: 6, arch:'Pass Protector', str:84, awr:78 },
      { num:99, name:'D. Nunez',       pos:'DT',  ovr:74, age: 28, experience_years: 6, arch:'Run Stopper',    str:88, tak:80 },
      { num:91, name:'R. McCloud III', pos:'DT',  ovr:78, age: 25, experience_years: 3, arch:'Pass Rusher',    str:84, psr:82 },
      { num:90, name:'K. Thibodeaux',  pos:'LE',  ovr:84, age: 25, experience_years: 3, arch:'Pass Rusher',    spd:90, str:84, psr:88, awr:80, tend:['edge_speed','bull_rush'] },
      { num:55, name:'B. Burns',       pos:'RE',  ovr:88, age: 28, experience_years: 6, arch:'Pass Rusher',    spd:90, str:84, psr:92, tend:['edge_speed'] },
      { num:54, name:'B. Okereke',     pos:'MLB', ovr:80, age: 29, experience_years: 7, arch:'Hybrid',         spd:88, tak:84, cov:80, awr:80, tend:['zone_drop'] },
      { num:50, name:'M. Carter',      pos:'OLB', ovr:74, age: 28, experience_years: 6, arch:'Hybrid',         spd:84, tak:80, cov:78 },
      { num:24, name:'D. Phillips',    pos:'CB',  ovr:80, age: 26, experience_years: 4, arch:'Hybrid',         spd:88, cov:84, awr:80, tend:['press_man'] },
      { num:21, name:'C. Holmes',      pos:'CB',  ovr:74, age: 23, experience_years: 1, arch:'Hybrid',         spd:88, cov:80 },
      { num:32, name:'J. Pinnock',     pos:'FS',  ovr:78, age: 29, experience_years: 7, arch:'Ball Hawk',      spd:84, cov:84, awr:80 },
      { num:25, name:'D. Belton',      pos:'SS',  ovr:74, age: 27, experience_years: 5, arch:'Run Stopper',    spd:80, tak:84, cov:74 },
      { num: 57, name:'Arvell Reese',        pos:'OLB', ovr:78, age: 21, experience_years: 0, arch:'Pass Rusher',    spd:83, acc:85, str:82, tak:86, psr:80, cov:70, awr:76, sta:84, inj:82, tend:['edge_speed','blitz_threat'] },
      { num: 74, name:'Francis Mauigoa',     pos:'LG',  ovr:80, age: 21, experience_years: 0, arch:'Pass Protector', spd:70, acc:74, agi:70, str:90, awr:78, sta:85, inj:86, tend:['anchor','reach_block'] },
      { num: 30, name:'Colton Hood',         pos:'CB',  ovr:74, age: 20, experience_years: 0, arch:'Hybrid',         spd:86, agi:84, cov:78, tak:68, awr:70, sta:82, inj:80, tend:['press_man','jump_routes'] },
      { num: 16, name:'Malachi Fields',      pos:'WR',  ovr:77, age: 22, experience_years: 0, arch:'Possession',     spd:81, cat:84, rte:78, awr:76, sta:84, inj:82, tend:['contested_catch','red_zone_target'] },
      { num: 90, name:'Bobby Jamison-Travis',pos:'DT',  ovr:72, age: 23, experience_years: 0, arch:'Run Stopper',    spd:65, str:88, tak:76, psr:75, awr:72, sta:78, inj:80, tend:['two_gap'] },
      { num: 65, name:'J.C. Davis',          pos:'LT',  ovr:73, age: 22, experience_years: 0, arch:'Athletic',       spd:72, agi:74, str:82, awr:75, sta:80, inj:80, tend:['pull_blocker','reach_block'] },
      { num: 51, name:'Jack Kelly',          pos:'OLB', ovr:75, age: 23, experience_years: 0, arch:'Pass Rusher',    spd:84, acc:86, psr:82, tak:79, cov:72, awr:74, sta:84, inj:82, tend:['edge_speed','blitz_threat'] },
      { num: 4, name:'Jason Sanders',        pos:'K',   ovr:82, age: 30, experience_years: 8, arch:'Accuracy',       str:84, awr:88 },
      { num: 6, name:'J. Gillan',      pos:'P',   ovr:78, age: 27, experience_years: 5, arch:'Power Leg',      str:84, awr:78 },
    ],
  },
  PHI: {
    abbr: 'PHI', team: 'Philadelphia E',
    coaching: { hc: 'Nick Sirianni', off: 'Run Heavy', def: 'Blitz Heavy', fourthDownAggression: 92, tempo: 'Fast', notes: 'Tush push + Saquon explosive runs; very aggressive on 4th down' },
    players: [
      { num: 1, name:'J. Hurts',       pos:'QB',  ovr:92, age: 30, experience_years: 8, arch:'Scrambler',      spd:90, acc:88, agi:90, str:96, awr:88, thp:88, tha:84, sta:92, inj:88, tend:['scramble_often','rpo_run','play_action','escape_pressure'] },
      { num: 9, name:'K. McCord',      pos:'QB',  ovr:74, age: 25, experience_years: 3, arch:'Field General',  spd:74, awr:80, thp:84, tha:84 },
      { num:26, name:'S. Barkley',     pos:'RB',  ovr:96, age: 27, experience_years: 5, arch:'Power',          spd:94, acc:94, agi:94, str:92, cat:84, awr:88, sta:90, inj:84, tend:['break_tackles','home_run_hitter','cutback'] },
      { num:30, name:'K. Shipley',     pos:'RB',  ovr:74, age: 24, experience_years: 2, arch:'Receiving',      spd:84, cat:84, agi:84, tend:['pass_catcher'] },
      { num:18, name:'A.J. Brown',     pos:'WR',  ovr:96, age: 31, experience_years: 9, arch:'Possession',     spd:90, str:94, cat:96, rte:90, awr:88, tend:['contested_catch','red_zone_target','crisp_routes'] },
      { num: 6, name:'D. Smith',       pos:'WR',  ovr:88, age: 29, experience_years: 7, arch:'Route Technician', spd:88, cat:88, rte:92, awr:88, tend:['crisp_routes','deep_threat'] },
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
      { num:18, name:'C. Williams',    pos:'QB',  ovr:86, age: 31, experience_years: 9, arch:'Mobile Passer',  spd:84, agi:88, str:88, awr:82, thp:96, tha:84, sta:88, inj:88, tend:['scramble_often','aggressive_deep','play_action','off_platform'] },
      { num: 7, name:'T. Bagent',      pos:'QB',  ovr:70, age: 24, experience_years: 2, arch:'Field General',  spd:74, awr:80, thp:80, tha:78 },
      { num:24, name:'D. Swift',       pos:'RB',  ovr:80, age: 24, experience_years: 2, arch:'Receiving',      spd:90, cat:84, agi:88, awr:80, tend:['pass_catcher','cutback'] },
      { num:32, name:'R. Johnson',     pos:'RB',  ovr:74, age: 22, experience_years: 1, arch:'Power',          spd:84, str:86, awr:74 },
      { num:10, name:'D.J. Moore',     pos:'WR',  ovr:88, age: 26, experience_years: 4, arch:'Route Technician', spd:88, agi:90, cat:88, rte:90, awr:84, tend:['yac_threat','crisp_routes'] },
      { num: 1, name:'R. Odunze',      pos:'WR',  ovr:84, age: 28, experience_years: 6, arch:'Possession',     spd:88, str:84, cat:88, rte:82, awr:80, tend:['contested_catch'] },
      { num:13, name:'K. Allen',       pos:'WR',  ovr:80, age: 24, experience_years: 2, arch:'Route Technician', spd:80, cat:88, rte:90, awr:88, tend:['crisp_routes'] },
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
    coaching: { hc: 'Dan Campbell', off: 'Balanced', def: 'Hybrid', fourthDownAggression: 96, tempo: 'Fast', notes: 'Most aggressive 4th-down team in the league; Gibbs/Montgomery thunder-and-lightning' },
    players: [
      { num:16, name:'J. Goff',        pos:'QB',  ovr:90, age: 30, experience_years: 8, arch:'Field General',  spd:64, awr:96, thp:88, tha:96, sta:84, inj:84, tend:['quick_release','play_action','pocket_passer','aggressive_deep'] },
      { num: 7, name:'H. Hooker',      pos:'QB',  ovr:74, age: 25, experience_years: 3, arch:'Field General',  spd:74, awr:78, thp:84, tha:80 },
      { num: 0, name:'J. Gibbs',       pos:'RB',  ovr:90, age: 29, experience_years: 7, arch:'Receiving',      spd:96, agi:94, cat:88, awr:84, sta:86, tend:['home_run_hitter','pass_catcher','cutback'] },
      { num:35, name:'C. Reynolds',    pos:'RB',  ovr:78, age: 26, experience_years: 4, arch:'Power',          spd:82, str:88, awr:78, sta:86, tend:['break_tackles','patient_runner'] },
      { num: 2, name:'A. St. Brown',   pos:'WR',  ovr:96, age: 28, experience_years: 6, arch:'Route Technician', spd:88, agi:92, cat:96, rte:96, awr:96, tend:['crisp_routes','contested_catch'] },
      { num:11, name:'J. Williams',    pos:'WR',  ovr:84, age: 25, experience_years: 3, arch:'Deep Threat',    spd:96, cat:80, rte:78, tend:['deep_threat'] },
      { num:13, name:'T. Patrick',     pos:'WR',  ovr:74, age: 23, experience_years: 1, arch:'Possession',     spd:84, cat:84, rte:78 },
      { num:88, name:'S. LaPorta',     pos:'TE',  ovr:88, age: 28, experience_years: 6, arch:'Receiving',      spd:84, cat:90, rte:88, awr:84, tend:['red_zone_target','crisp_routes'] },
      { num:77, name:'T. Decker',      pos:'LT',  ovr:88, age: 29, experience_years: 7, arch:'Pass Protector', str:90, awr:88, tend:['anchor'] },
      { num:60, name:'G. Glasgow',     pos:'LG',  ovr:80, age: 28, experience_years: 6, arch:'Run Blocker',    str:84, awr:84, tend:['pull_blocker'] },
      { num:65, name:'F. Ragnow',      pos:'C',   ovr:96, age: 29, experience_years: 7, arch:'Pass Protector', str:88, awr:96, tend:['anchor','reach_block'] },
      { num:68, name:'K. Zeitler',     pos:'RG',  ovr:84, age: 28, experience_years: 6, arch:'Run Blocker',    str:88, awr:88, tend:['pull_blocker'] },
      { num:76, name:'P. Sewell',      pos:'RT',  ovr:96, age: 32, experience_years: 10, arch:'Athletic',       str:92, agi:84, awr:90, tend:['pull_blocker','anchor'] },
      { num:90, name:'D.J. Reader',    pos:'DT',  ovr:84, age: 26, experience_years: 4, arch:'Run Stopper',    str:96, tak:88, awr:88, tend:['two_gap','anchor'] },
      { num:99, name:'A. Onwuzurike',  pos:'DT',  ovr:78, age: 29, experience_years: 7, arch:'Pass Rusher',    str:84, psr:84 },
      { num:97, name:'A. Hutchinson',  pos:'LE',  ovr:96, age: 31, experience_years: 9, arch:'Pass Rusher',    spd:90, str:92, psr:96, tak:88, awr:90, tend:['edge_speed','bull_rush','blitz_threat'] },
      { num:91, name:'M. Davenport',   pos:'RE',  ovr:78, age: 27, experience_years: 5, arch:'Pass Rusher',    spd:84, psr:84 },
      { num:54, name:'A. Anzalone',    pos:'MLB', ovr:80, age: 27, experience_years: 5, arch:'Run Stopper',    spd:84, tak:88, awr:84, tend:['big_hitter'] },
      { num:44, name:'M. Barnes',      pos:'OLB', ovr:78, age: 28, experience_years: 6, arch:'Hybrid',         spd:84, tak:84, cov:78 },
      { num:23, name:'C. Sutton',      pos:'CB',  ovr:84, age: 26, experience_years: 4, arch:'Hybrid',         spd:88, cov:86, awr:84, tend:['press_man'] },
      { num: 7, name:'D.J. Reed',      pos:'CB',  ovr:80, age: 23, experience_years: 1, arch:'Hybrid',         spd:88, cov:84, awr:80 },
      { num: 2, name:'B. Branch',      pos:'FS',  ovr:84, age: 29, experience_years: 7, arch:'Hybrid',         spd:84, tak:88, cov:84, awr:84, tend:['big_hitter','jump_routes'] },
      { num:32, name:'K. Joseph',      pos:'SS',  ovr:78, age: 25, experience_years: 3, arch:'Run Stopper',    spd:84, tak:86, cov:78 },
      { num: 4, name:'J. Bates',       pos:'K',   ovr:84, age: 28, experience_years: 6, arch:'Accuracy',       str:84, awr:88 },
      { num: 8, name:'J. Fox',         pos:'P',   ovr:80, age: 29, experience_years: 7, arch:'Power Leg',      str:88, awr:78 },
    ],
  },
  GBP: {
    abbr: 'GBP', team: 'Green Bay P',
    coaching: { hc: 'Matt LaFleur', off: 'West Coast', def: 'Hybrid', fourthDownAggression: 72, tempo: 'Average', notes: 'Outside-zone identity, motion + play-action shots' },
    players: [
      { num:10, name:'J. Love',        pos:'QB',  ovr:90, age: 30, experience_years: 8, arch:'Gunslinger',     spd:80, awr:88, thp:96, tha:88, sta:88, inj:84, tend:['aggressive_deep','play_action','off_platform','escape_pressure'] },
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
      { num: 6, name:'T. Shough',      pos:'QB',  ovr:80, age: 29, experience_years: 7, arch:'Gunslinger',     spd:78, agi:80, str:90, awr:80, thp:96, tha:84, sta:88, inj:80, skinTone:2, faceIdx:0, hairIdx:3, hairColor:'brown', tend:['aggressive_deep','play_action','off_platform'] },
      { num: 9, name:'D. Carr',        pos:'QB',  ovr:78, age: 28, experience_years: 6, arch:'Field General',  spd:70, awr:88, thp:88, tha:84, tend:['pocket_passer','quick_release'] },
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
      { num:88, name:'T. McBride',     pos:'TE',  ovr:88, age: 30, experience_years: 8, arch:'Receiving',      spd:80, str:80, cat:90, rte:84, awr:84, tend:['red_zone_target','crisp_routes'] },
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
    coaching: { hc: 'Sean McVay', off: 'West Coast', def: 'Zone Coverage', fourthDownAggression: 74, tempo: 'Fast', notes: 'Heavy 11-personnel motion; Stafford vertical shots to Adams' },
    players: [
      { num: 9, name:'M. Stafford',    pos:'QB',  ovr:88, age: 27, experience_years: 5, arch:'Gunslinger',     spd:64, awr:96, thp:96, tha:90, sta:80, inj:74, tend:['aggressive_deep','play_action','pocket_passer','off_platform'] },
      { num:11, name:'J. Bennett',     pos:'QB',  ovr:72, age: 26, experience_years: 4, arch:'Field General',  spd:74, awr:80, thp:80, tha:78 },
      { num: 5, name:'K. Williams',    pos:'RB',  ovr:84, age: 25, experience_years: 3, arch:'Elusive',        spd:90, agi:92, cat:84, awr:80, sta:84, tend:['cutback','home_run_hitter'] },
      { num:24, name:'B. Corum',       pos:'RB',  ovr:78, age: 25, experience_years: 3, arch:'Power',          spd:84, str:86, awr:78, tend:['break_tackles'] },
      { num:17, name:'D. Adams',       pos:'WR',  ovr:92, age: 30, experience_years: 8, arch:'Route Technician', spd:88, agi:92, cat:96, rte:96, awr:96, tend:['crisp_routes','contested_catch','red_zone_target'] },
      { num:12, name:'P. Nacua',       pos:'WR',  ovr:90, age: 27, experience_years: 5, arch:'Route Technician', spd:88, str:84, cat:90, rte:88, awr:84, tend:['yac_threat','crisp_routes'] },
      { num:18, name:'T. Atwell',      pos:'WR',  ovr:74, age: 27, experience_years: 5, arch:'Deep Threat',    spd:96, cat:78, rte:74, tend:['deep_threat'] },
      { num:89, name:'C. Allen',       pos:'TE',  ovr:78, age: 26, experience_years: 4, arch:'Receiving',      spd:80, cat:84, rte:80, awr:80 },
      { num:78, name:'A. Jackson',     pos:'LT',  ovr:80, age: 26, experience_years: 4, arch:'Pass Protector', str:84, awr:80 },
      { num:73, name:'S. Avila',       pos:'LG',  ovr:80, age: 29, experience_years: 7, arch:'Run Blocker',    str:84, awr:80 },
      { num:55, name:'B. Allen',       pos:'C',   ovr:80, age: 26, experience_years: 4, arch:'Pass Protector', str:80, awr:84 },
      { num:65, name:'K. Dotson',      pos:'RG',  ovr:80, age: 29, experience_years: 7, arch:'Run Blocker',    str:84, awr:80 },
      { num:79, name:'R. Havenstein',  pos:'RT',  ovr:80, age: 25, experience_years: 3, arch:'Pass Protector', str:84, awr:84 },
      { num:99, name:'A. Donald',      pos:'DT',  ovr:96, age: 31, experience_years: 9, arch:'Pass Rusher',    spd:84, str:96, tak:90, psr:99, awr:99, tend:['gap_shoot','bull_rush','two_gap'] },
      { num:91, name:'K. Williams',    pos:'DT',  ovr:78, age: 27, experience_years: 5, arch:'Pass Rusher',    str:84, psr:84 },
      { num:51, name:'B. Young',       pos:'LE',  ovr:80, age: 29, experience_years: 7, arch:'Pass Rusher',    spd:88, psr:84, tend:['edge_speed'] },
      { num:90, name:'M. Fiske',       pos:'RE',  ovr:74, age: 27, experience_years: 5, arch:'Pass Rusher',    spd:84, psr:80 },
      { num:54, name:'C. Rozeboom',    pos:'MLB', ovr:78, age: 25, experience_years: 3, arch:'Run Stopper',    spd:84, tak:84, awr:80 },
      { num:50, name:'O. Speight',     pos:'OLB', ovr:74, age: 25, experience_years: 3, arch:'Hybrid',         spd:84, tak:80, cov:78 },
      { num:22, name:'T. McDuffie',    pos:'CB',  ovr:90, age: 28, experience_years: 6, arch:'Hybrid',         spd:90, agi:92, cov:92, awr:88, tend:['press_man','jump_routes'] },
      { num:23, name:'D. Witherspoon', pos:'CB',  ovr:78, age: 25, experience_years: 3, arch:'Hybrid',         spd:88, cov:80 },
      { num:25, name:'K. Kinchens',    pos:'FS',  ovr:80, age: 27, experience_years: 5, arch:'Ball Hawk',      spd:84, cov:84, awr:80 },
      { num:31, name:'Q. Lake',        pos:'SS',  ovr:74, age: 24, experience_years: 2, arch:'Run Stopper',    spd:80, tak:84, cov:74 },
      { num: 2, name:'J. Karty',       pos:'K',   ovr:80, age: 26, experience_years: 4, arch:'Power Leg',      str:88, awr:78 },
      { num: 6, name:'E. Hekker',      pos:'P',   ovr:80, age: 30, experience_years: 8, arch:'Directional',    str:84, awr:84 },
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
      { num:60, name:'L. Bradford',    pos:'LG',  ovr:74, age: 27, experience_years: 5, arch:'Run Blocker',    str:84, awr:74 },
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

/** First non-injured starter at a position — used by injury auto-substitution. */
export function getStarter(abbr: string, pos: Position, injuredKeys: Set<string> = new Set()): RatedPlayer | undefined {
  return getDepthChart(abbr, pos).find(p => !injuredKeys.has(`${abbr}|${pos}|${p.num}`));
}


// Invoke canon overrides now that ROSTER_DB_2026 is fully initialized.
// Note: ALL_ROSTERS_2026 holds the same object refs, so its entries see the patch too.
_applyCoachingCanon();
