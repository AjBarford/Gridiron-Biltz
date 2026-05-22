import type {
  Ball,
  Camera,
  DefPlay,
  GamePhase,
  GameState,
  JerseyType,
  NFLTeam,
  Particle,
  PassCause,
  Play,
  PlayId,
  PlayTab,
  Player,
  PlayerRole,
  PlayerStatLine,
  PlayerStyle,
  TextFieldId,
  Vec2,
} from "./types";
import { applyAllCoachOverridesInPlace, coachCustomized, setCoachOverride, clearCoachOverride, getCoachOverride, invalidateCoachCache } from './coachOverrides';
import {
  getRosterSlots, saveCurrentToSlot, applySlot,
  deleteSlot as deleteRosterSlot,
  exportCurrentAsJSON, importFromJSON, exportSlotAsJSON,
  getActiveSlotLabel, getActiveSlotIdx, setActiveSlotIdx, resetToBaseRoster,
  MAX_SLOTS,
} from './rosterSaves';
import type { CompletedTrade } from './franchise';
import { TEAMS } from "./teams";
import { PLAYS, DEF_PLAYS } from "./plays";
import { getCommentary, type CommentaryCtx } from "./commentary";
import {
  computeLighting, timeOfDayFromSetting,
  createWearGrid, applyNaturalWearPattern, registerPlayWear,
  resolveGameDayAtmosphere, computeAttendance, renderCrowdBands,
  getProStadiumByAbbr,
  type WeatherCond,
} from "./world";
import {
  drawPlayerSprite, paletteForTeam, bodyKindForRole,
  defaultSkinForPlayer, deriveSpriteAnim, deriveFacing,
} from "./sprites/playerSprite";
import {
  initTunnelScene, updateTunnelScene, renderTunnelScene,
  type TunnelSceneState,
} from "./tunnel/tunnelScene";
import {
  ROSTER_DB_2026,
  type RatedPlayer,
  type Position,
  type Archetype,
} from "./roster2026";
import {
  applyRatingOverride,
  setOverride,
  clearPlayerOverride,
  clearTeamOverrides,
  playerHasOverride,
  teamHasOverrides,
  computeOvr,
  editableRatings,
  RATING_LABELS,
  invalidatePlayerCache,
  type RatingOverride,
} from "./playerOverrides";
import {
  getTeamOverride,
  setTeamOverride,
  clearTeamOverride,
  teamCustomized,
  applyAllTeamOverridesInPlace,
  bumpColorChannel,
  hexToRgb as cteHexToRgb,
  COLOR_PALETTE,
  invalidateTeamCache,
} from "./teamOverrides";
import {
  getJerseyOverride,
  setJerseyOverride,
  clearJerseyTypeOverride,
  jerseyCustomized,
  RIVALRY_TEAMS,
  type JerseyColors,
} from "./jerseyOverrides";
import {
  getStadiumOverride,
  setStadiumOverride,
  clearStadiumOverride,
  stadiumCustomized,
  TEAM_HISTORY_DEFAULTS,
} from "./stadiumOverrides";
import {
  createFranchise,
  saveFranchise,
  loadFranchise,
  clearFranchise,
  recordUserResult,
  simWeek,
  simPlayoffWeek,
  computeStandings,
  sortByStandings,
  computeSeeds,
  teamRating,
  winPct,
  buildWildCardRound,
  buildDivisionalRound,
  buildConferenceRound,
  buildSuperBowl,
  phaseLabel as franchisePhaseLabel,
  userRecord as franchiseUserRecord,
  pushFeed as franchisePushFeed,
  mvpRace,
  leadersByCategory,
  signFreeAgent,
  creditGameStats,
  generateDraftClass,
  computeDraftOrder,
  scoutProspect,
  awardWeeklyScoutPoints,
  cpuPickProspect,
  evaluateHotSeat,
  makePick,
  teamOnClock,
  currentRound,
  pickInRound,
  type Prospect,
  type FranchiseState,
  type FranchiseRole,
  type WeeklyFocus,
  type Matchup,
  type LeaderRow,
} from "./franchise";
import { ERAS, getEra, eraTeamLabel, type EraId } from "./eras";
import { loadSlots, saveSlot, deleteSlot, getDeviceId, type SaveSlotInfo } from "./saveSlots";
import {
  loadCareerSlots, writeCareerSlot, eraseCareerSlot, createCareerSlot, computeCareerOvr,
  formatCareerDate, CAREER_ARCHETYPES, CAREER_SLOT_COUNT, CAREER_POSITION_GROUPS,
  POSITION_BODY_LIMITS, baseAttrForPos, formatHeight, bodyAttrAdjust, bodyTypeLabel,
  keyRatingsForPos,
  archetypeDesc, ratingPreviewForPos, statDisplayForPos,
  type CareerSaveSlot, type CareerSeasonStats, type CreateCareerOpts,
  // Phase 2 appearance + biography
  type AppearanceData, type BiographyData, type AppearanceTab, type TattooLocation, type TattooStyle,
  defaultAppearance, defaultBiography, cloneAppearance, cloneBiography,
  SKIN_TONES, HAIR_COLORS, EYE_COLORS, HAIR_STYLES, FACIAL_HAIR_STYLES,
  HEAD_PRESET_NAMES, BODY_TYPES, TATTOO_LOCATIONS, TATTOO_STYLES,
  APPEARANCE_TAB_LABELS,
  BIO_FAMILY, BIO_PERSONALITY, BIO_MOTIVATION, BIO_ACADEMIC, BIO_LEADERSHIP, BIO_MEDIA,
} from "./career";
// Phase 3 — Gridiron DNA Builder™
import {
  type GridironDNA, type DNAPreset, type DevelopmentTrait, type DNATendency,
  presetsForPosition, dnaFromPreset, defaultDNA, tendenciesForPosition,
  TENDENCY_LABELS, DEV_TRAITS, DEV_XP_MULT, tierLabel,
} from "./dna";
// Staff Identity System (Franchise Mode)
import {
  type StaffProfile, type StaffRole, type StaffBackground, type StaffPersonality,
  type OffPhilosophy, type DefPhilosophy, type TeamIdentity, type ControlLevel,
  type BodyType, type ClothingStyle, type FacialHair, type StaffAttributes, type StaffAppearance,
  STAFF_ROLE_LABEL, STAFF_ROLE_ICON, BACKGROUND_LABEL, PERSONALITY_LABEL,
  OFF_PHILO_LABEL, DEF_PHILO_LABEL, IDENTITY_LABEL, CONTROL_LABEL,
  BODY_LABEL, CLOTHING_LABEL, FACIAL_HAIR_LABEL,
  STAFF_ROLES, BACKGROUNDS, PERSONALITIES,
  OFF_PHILOSOPHIES, DEF_PHILOSOPHIES, IDENTITIES, CONTROL_LEVELS,
  BODY_TYPES as STAFF_BODY_TYPES, CLOTHING_STYLES, FACIAL_HAIRS,
  newStaffDraft, inheritedStaffDraft, buildAttributesFor, cycle as staffCycle,
  staffDisplayName,
  // v3B Advanced Appearance (aliased to avoid clash with career.ts appearance arrays)
  type HairColor as StaffHairColor, type EyeColor as StaffEyeColor,
  type EyebrowStyle as StaffEyebrowStyle, type Accessory as StaffAccessory,
  type TattoosLevel as StaffTattoosLevel,
  HAIR_COLOR_LABEL as STAFF_HAIR_COLOR_LABEL, EYE_COLOR_LABEL as STAFF_EYE_COLOR_LABEL,
  EYEBROW_LABEL, ACCESSORY_LABEL, TATTOOS_LABEL,
  HAIR_COLORS as STAFF_HAIR_COLORS, EYE_COLORS as STAFF_EYE_COLORS,
  EYEBROW_STYLES, ACCESSORIES, TATTOOS_LEVELS,
  staffAppearanceWithDefaults, defaultStaffAppearance,
} from "./staffProfile";
// Staff portrait (2D pixel-art preview) + archetype presets
import { drawStaffPortrait, drawPlayerPortrait } from "./staffPortrait";
import {
  type MyPlayerData, type MyPlayerPosition,
  MY_PLAYER_POSITIONS,
  getMyPlayer, saveMyPlayer, resetMyPlayer,
} from "./myPlayer";
import { COLLEGE_TEAMS, HS_TEAMS, type CollegeTeam as CTeam, type HSTeam as HSTm } from './careerTeams';
import {
  preloadRefereeSprites,
  getRefereeFrame,
  REF_RENDER_W,
  REF_RENDER_H,
  type RefereeGender,
  type RefereeSignal,
} from "./sprites/refereeSprite";
import { type StaffPreset, presetsForRole, applyPresetToDraft } from "./staffPresets";

// ═══════════════════════════════════════════════════════════════════════════
//  GRIDIRON BLITZ — FEATURE EXPANSION GUIDE
//  ─────────────────────────────────────────────────────────────────────────
//  This block is the single reference for adding major new features.
//  Each section lists: what files to touch, what state to add, which of the
//  5 wiring places (ESC ×2, gear, settings-eligible, render router, click
//  router, update FSM) need updating, and any gotchas.
//
//  ── PLAYOFF MODE ──────────────────────────────────────────────────────────
//  Entry: Main Menu tile "Playoff Mode" → new phase 'playoff_setup'
//  Files: types.ts (add phases), GameEngine.ts (5 wiring places each),
//         franchise.ts (playoff bracket already exists via playoffs[])
//  Phases needed: 'playoff_setup' | 'playoff_bracket' | 'playoff_game'
//  State to add: s.playoffSeeds (ranked by win%), s.playoffRound, s.playoffMatchup
//  Flow: seed 12 teams → show bracket → simulate or play each round →
//        SB winner → 'franchise_champion' (reuse existing)
//  Gotcha: playoff bracket is partially built in franchise.ts generatePlayoffs()
//          — reuse that, don't duplicate.
//
//  ── CAREER MODE — PLAYER LOCK ─────────────────────────────────────────────
//  Entry: Career Home hub "PLAY" button or auto-trigger each week
//  Files: GameEngine.ts (career phases), types.ts
//  State to add: s.career.lockedPlayerId, s.career.playerLockActive
//  How it works:
//    1. In setupPlay(), find the career player in this.players by role+num.
//    2. Set s.userControlledId = career player id (or closest role match).
//    3. In applyInput(), gate user input to only the locked player.
//    4. Camera lerp follows lockedPlayer.x instead of ball carrier.
//    5. If career player is on defense: auto-control nearest to ball.
//  Phases: add 'career_game' (extends live gameplay with lock logic)
//  Gotcha: career.ts slot has pos/arch — map pos to PlayerRole for lookup.
//          Use getStarter(abbr, pos) to find the player in the live lineup.
//
//  ── CAREER MODE — SEASON EXPANSION ───────────────────────────────────────
//  Entry: Career Home → "SIM WEEK" or weekly schedule view
//  Files: career.ts (new file for season logic), GameEngine.ts
//  State to add: s.career.week, s.career.schedule (same Matchup[] shape),
//                s.career.xp, s.career.level
//  XP flow: awarded at end-play in doEndPlay() when career.playerLockActive.
//           Multipliers per practice drill already defined in replit.md.
//  Stats: write into fr.seasonStats (same key ${abbr}|${num}|${pos}) so
//         existing rFranchiseStats leaderboards pick career player up for free.
//  Phases needed: 'career_schedule' | 'career_results' | 'career_standings'
//  Gotcha: Career saves in localStorage 'gridiron_career_v2' — don't touch
//          franchise saves (different key).
//
//  ── FRANCHISE — EXPANDED FREE AGENCY ─────────────────────────────────────
//  Entry: Franchise Hub → "FREE AGENCY" button (offseason only)
//  Files: GameEngine.ts (rFranchiseFreeAgency already exists), franchise.ts
//  TODO: add cap space tracking (budget - sum(top22 OVR × salaryScale))
//        Wire cap check in signFreeAgent() before allowing the signing.
//        UI: show cap space in rFranchiseFreeAgency header.
//  Gotcha: staffProfile.capManagement (-20% cost) already hooks into
//          signFreeAgent() — don't break that path.
//
//  ── FRANCHISE — INJURIES / FATIGUE ────────────────────────────────────────
//  State: fr.injuries[] and fr.fatigue{} now typed (added to FranchiseState).
//  TODO: in simGame(), roll injury risk (inj rating + random) for each starter.
//        Add to fr.injuries[] with weeksOut. Depth chart auto-substitutes
//        via getStarter(abbr, pos, fr.injuries.map(i=>i.playerKey)).
//        Fatigue resets 20% each bye week; increases 10% each game played.
//
//  ── NEW GAME MODE STUBS ────────────────────────────────────────────────────
//  Hall of Fame / Legacy Mode: track career totals in fr.history[], show
//    HoF eligibility (5 seasons, 85+ OVR or multiple SB wins).
//    Phase: 'hall_of_fame' — render gallery of inducted legends.
//  Stadium Builder (Owner role): use fr.stadiumRating (already in FranchiseState).
//    Upgrade tiers cost budget; each tier adds +1 HFA bonus in simGame().
//  Mini-game expansion: QB Accuracy and WR Catch Lab are COMING SOON stubs
//    in the Practice Hub. Wire 'minigame_qb_accuracy' / 'minigame_wr_catch'
//    phases; each is a standalone drill scene. Use s.practiceMode=true.
//  Trade system: fr.tradeOffers (already typed as TradeOffer[]) — wire UI in
//    a new 'franchise_trade' phase. TradeOffer lives in franchise.ts.
// ═══════════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════
//  CONSTANTS
// ═══════════════════════════════════════════════════════
const CW = 960,
  CH = 540,
  FW = 1200,
  FH = 480;
const EZW = 100,
  YARD = 10,
  PF_X0 = EZW,
  PF_X1 = FW - EZW;
const GRAVITY = 900,
  // Pass flight speed in px/s. Retuned 2026-05 from 560 → 440 (~22% drop)
  // to match the parallel `BASE_SPD` slowdown — otherwise the ball flies
  // at the old pace while receivers cover ~22% less ground during flight,
  // making CPU lead-passes overshoot into coverage / out of bounds.
  PASS_SPD = 440;
const PW = 14,
  PH = 18;
const BASE_FRICTION = 0.8;
const ACCEL = 720;

type DiffKey = "Rookie" | "Pro" | "All-Star" | "Champion" | "Hall of Fame";
const DIFF: Record<DiffKey, { speed: number; pursuit: number }> = {
  Rookie: { speed: 0.5, pursuit: 0.38 },
  Pro: { speed: 0.65, pursuit: 0.55 },
  "All-Star": { speed: 0.8, pursuit: 0.72 },
  Champion: { speed: 0.92, pursuit: 0.88 },
  "Hall of Fame": { speed: 1.0, pursuit: 1.0 },
};
// Base movement speeds in PX/SECOND. Tuned 2026-05 for arcade-readable
// pacing — previous values (WR 290 etc.) compounded with sprint 1.45×,
// power-boost 1.45×, and speed slider 1.25× into ~760 px/s peak (full
// 960-px canvas crossed in ~1.25 s). New values target ~3 s canvas cross
// at full sprint+boost so plays are actually watchable. Relative ratios
// between positions are preserved so AI/coverage logic still tunes the
// same way.
const BASE_SPD: Record<string, number> = {
  WR: 226,
  CB: 218,
  RB: 209,
  S:  212,
  LB: 201,
  QB: 181,
  TE: 195,
  DL: 179,
  C:  134,
  LG: 133,
  RG: 133,
  LT: 131,
  RT: 131,
};
const WGT: Record<string, number> = {
  C: 3.2,
  LG: 3.1,
  RG: 3.1,
  LT: 3.0,
  RT: 3.0,
  DL: 2.8,
  TE: 2.3,
  LB: 2.1,
  RB: 2.0,
  S: 1.7,
  QB: 1.6,
  CB: 1.5,
  WR: 1.4,
};
const DEF_STYLE_BY_ROLE: Record<string, PlayerStyle> = {
  QB: "Cannon Arm",
  RB: "Tank",
  WR: "Scrambler",
  CB: "Scrambler",
  S: "Scrambler",
  TE: "Tank",
  LB: "Tank",
  DL: "Tank",
  C: "Tank",
  LG: "Tank",
  RG: "Tank",
  LT: "Tank",
  RT: "Tank",
};

// Player name pools (initials + last name style)
const NAMES: Record<string, string[]> = {
  QB: [
    "J. Allen",
    "L. Jackson",
    "P. Mahomes",
    "D. Prescott",
    "J. Burrow",
    "K. Murray",
  ],
  RB: [
    "D. Henry",
    "C. McCaffrey",
    "J. Gibbs",
    "T. Pollard",
    "A. Jones",
    "S. Barkley",
  ],
  WR: [
    "J. Chase",
    "S. Diggs",
    "T. Hill",
    "D. Adams",
    "C. Lamb",
    "J. Jefferson",
  ],
  TE: [
    "T. Kelce",
    "M. Andrews",
    "D. Waller",
    "T. Hockenson",
    "D. Goedert",
    "S. LaPorta",
  ],
  CB: [
    "J. Ramsey",
    "D. Gardner",
    "C. Sutton",
    "P. Peterson",
    "T. Diggs",
    "D. James",
  ],
  S: [
    "D. Ward",
    "M. Fitzpatrick",
    "K. Fuller",
    "J. Adams",
    "A. Winfield",
    "J. Byard",
  ],
  LB: [
    "F. Warner",
    "T. Edmunds",
    "D. Leonard",
    "J. Walker",
    "M. Parsons",
    "Z. Cunningham",
  ],
  DL: [
    "M. Garrett",
    "N. Bosa",
    "C. Jones",
    "B. Bruns",
    "Q. Williams",
    "D. Tomlinson",
  ],
  C: [
    "C. Linderbaum",
    "E. Brown",
    "T. Humphrey",
    "R. Hennessy",
    "C. Hughes",
    "F. Ragnow",
  ],
  LG: [
    "Q. Nelson",
    "J. Zeitler",
    "W. Gates",
    "D. Andrews",
    "B. Powers",
    "A. Wylie",
  ],
  RG: [
    "Z. Martin",
    "T. Roullier",
    "B. Hall",
    "M. Feiler",
    "P. Herbert",
    "C. Jurgens",
  ],
  LT: [
    "T. Smith",
    "D. Bakhtiari",
    "C. McGovern",
    "R. Armstead",
    "A. Thomas",
    "G. Bradbury",
  ],
  RT: [
    "L. Collins",
    "B. Scherff",
    "M. Onwenu",
    "L. Nix",
    "G. Little",
    "J. Conklin",
  ],
};
const nameIdx: Record<string, number> = {};
function nextName(role: string): string {
  const pool = NAMES[role] ?? ["P. Player"];
  const i = (nameIdx[role] ?? 0) % pool.length;
  nameIdx[role] = i + 1;
  return pool[i];
}
function resetNames() {
  Object.keys(nameIdx).forEach((k) => delete nameIdx[k]);
}
// Returns next roster entry from team for role, or null if none/exhausted
function nextRosterEntry(
  team: NFLTeam,
  role: PlayerRole,
): { num: number; name: string; style?: PlayerStyle } | null {
  const list = team.roster?.[role];
  if (!list || list.length === 0) return null;
  const key = `R:${team.abbr}:${role}`;
  const i = nameIdx[key] ?? 0;
  if (i >= list.length) return null;
  nameIdx[key] = i + 1;
  return list[i];
}

// ─── 2026 Roster DB → live engine bridge ───
// Map an engine PlayerRole to one or more granular Positions in roster2026.
function roleMatchesPos(role: PlayerRole, pos: Position): boolean {
  if ((role as string) === (pos as string)) return true;
  if (role === "DL") return pos === "DT" || pos === "LE" || pos === "RE";
  if (role === "LB") return pos === "MLB" || pos === "OLB";
  if (role === "S") return pos === "FS" || pos === "SS";
  return false;
}
// Look up the best-matching RatedPlayer for a (team, role, jersey#).
// Prefers exact jersey# at a matching position; falls back to highest-OVR starter at the role.
function lookupRatings(
  abbr: string,
  role: PlayerRole,
  num: number,
): RatedPlayer | undefined {
  const team = ROSTER_DB_2026[abbr];
  if (!team) return undefined;
  const exact = team.players.find(
    (p) => p.num === num && roleMatchesPos(role, p.pos),
  );
  if (exact) return applyRatingOverride(exact, abbr);
  const candidates = team.players.filter((p) => roleMatchesPos(role, p.pos));
  if (!candidates.length) return undefined;
  const best = candidates.reduce((b, p) => (p.ovr > b.ovr ? p : b), candidates[0]);
  return applyRatingOverride(best, abbr);
}
// Read a numeric rating with a 70 (league-avg) fallback.
function rate(p: Player | undefined, key: keyof RatedPlayer, fallback = 70): number {
  const v = p?.ratings?.[key] as number | undefined;
  return typeof v === "number" ? v : fallback;
}
// Has tendency tag?
function hasTend(p: Player | undefined, tag: string): boolean {
  return !!p?.ratings?.tend?.includes(tag as never);
}

// ═══════════════════════════════════════════════════════
//  HELPERS
// ═══════════════════════════════════════════════════════
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));
const d2 = (ax: number, ay: number, bx: number, by: number) =>
  Math.sqrt((bx - ax) ** 2 + (by - ay) ** 2);
const norm = (dx: number, dy: number): [number, number] => {
  const l = Math.sqrt(dx * dx + dy * dy) || 1;
  return [dx / l, dy / l];
};
const rnd = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

interface ColoredPlayer extends Player {
  tc: string;
  ac: string;
  txc: string;
}

// ─── JERSEY COLOR SYSTEM ─────────────────────────────
const JERSEY_TYPES: JerseyType[] = [
  "Home",
  "Away",
  "Alt",
  "Throwback",
  "Rivalry",
  "Rush",
];
function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}
function rgbToHex(r: number, g: number, b: number): string {
  const c = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}
function muteColor(hex: string, factor: number): string {
  const [r, g, b] = hexToRgb(hex);
  return rgbToHex(
    r * factor + 115 * (1 - factor),
    g * factor + 98 * (1 - factor),
    b * factor + 72 * (1 - factor),
  );
}
function applyJersey(
  team: NFLTeam,
  jersey: JerseyType,
): { tc: string; ac: string; txc: string } {
  const ov = getJerseyOverride(team.abbr, jersey);
  if (ov) return { tc: ov.jersey, ac: ov.accent, txc: ov.text };
  switch (jersey) {
    case "Home":
      return { tc: team.primary, ac: team.secondary, txc: team.textColor };
    case "Away":
      return { tc: "#ffffff", ac: team.primary, txc: team.primary };
    case "Alt":
      return { tc: team.secondary, ac: team.primary, txc: "#ffffff" };
    case "Throwback":
      return {
        tc: muteColor(team.primary, 0.55),
        ac: muteColor(team.secondary, 0.55),
        txc: "#fff5e0",
      };
    case "Rivalry":
      return { tc: "#0a0a0a", ac: team.primary, txc: "#ffffff" };
    case "Rush":
      return { tc: team.primary, ac: team.primary, txc: team.textColor };
  }
}

// Slider definition helper
interface SliderDef {
  key: keyof import("./types").GameSliders;
  label: string;
  desc: string;
  y: number;
}

// ═══════════════════════════════════════════════════════
//  GAME ENGINE
// ═══════════════════════════════════════════════════════
export class GameEngine {
  private ctx: CanvasRenderingContext2D;
  private keys = new Set<string>();
  private keysJP = new Set<string>();
  private mouse = { x: CW / 2, y: CH / 2, down: false };
  private passTarget: Vec2 | null = null;

  private state!: GameState;
  private players: ColoredPlayer[] = [];
  private ball!: Ball;
  private camera!: Camera;
  private particles: Particle[] = [];

  private commentaryText = "";
  private commentaryTimer = 0;
  private weatherTimer = 0;
  private activeSlider: string | null = null;
  /** True once the CPU QB has scrambled this play — prevents double-counting tendency. */
  private _qbScramblingThisPlay = false;
  /** SMFE Phase B — set by doOffensePassAI when no receiver is open AND QB is mobile.
   *  Honored at the top of doOffenseAI to bypass the throw and force a scramble. */
  private _qbForceScramble = false;
  /** Anti-repetition memory for CPU playcalling. Length-3 ring of play
   *  IDs the CPU just used; selectCPUPlay rerolls if the natural pick
   *  is in here AND the pool still has an alternative. Stops the
   *  "Counter / Counter / Counter" feel users complained about. */
  private _cpuRecentPlays: string[] = [];
  /** Last CPU pass target id — small score penalty in doOffensePassAI
   *  so the QB doesn't keep hammering the same WR when an equally-good
   *  read exists elsewhere. */
  private _cpuLastTargetId: number | null = null;
  /** s.phaseTimer at which the forced-scramble window expires (re-evaluate then). */
  private _qbScrambleEndAt = 0;
  private prevModalPhase: GamePhase = "match_prep";
  /** Saved focused text field when opening Settings — restored on BACK. */
  private prevActiveTextField: TextFieldId = '';
  private hoveredMenuBtn: string | null = null;
  private menuAnimT = 0;
  // Matchup screen fade — when a team cycles, the panel fades from 0→1 over 0.25 s
  private _mpFadeL = 1; private _mpFadeLTimer = 0;
  private _mpFadeR = 1; private _mpFadeRTimer = 0;
  private audioCtx: AudioContext | null = null;

  private boundKD!: (e: KeyboardEvent) => void;
  private boundKU!: (e: KeyboardEvent) => void;

  // Persists across game resets — not stored in GameState
  private showControls = true;

  // Per-team / per-position / per-jersey style edits.
  // Keyed by team.abbr → role → jersey num → style. We use `abbr` (not `city`)
  // because two teams share a city (e.g. New York Giants & New York Jets) and
  // we layer by role because jersey numbers can repeat across positions on
  // the same team. Persisted to localStorage so edits survive page reloads.
  private playerEdits: Record<string, Record<string, Record<number, PlayerStyle>>> = {};
  private static PLAYER_EDITS_KEY = 'gridiron_player_edits_v2';

  // Customize screen UI state (which position tab is selected)
  private customizePosTab: PlayerRole = 'QB';

  // ─── Phase 2 Player Editor (customization_player_editor) state ───
  // Three sub-views live inside one phase so the entire editor shares the
  // same gear/back-stack behavior. `_cpeView` selects which pane renders.
  // The editor reads ROSTER_DB_2026 live (franchise canon roster) and writes
  // through playerOverrides.ts so changes appear in gameplay on the next snap.
  private _cpeView: 'team' | 'roster' | 'edit' = 'team';
  private _cpeTeamAbbr: string | null = null;
  private _cpePos: Position = 'QB';
  private _cpeEditingNum: number | null = null;
  private _cpeRosterScroll: number = 0;

  // ─── Phase 3 Team Editor (customization_team_editor) state ───
  // Two sub-views: 'team' = 32-team picker grid, 'edit' = single team editor.
  // The edit view has 3 tabs: branding / uniforms / stadium.
  // No draft buffer — every adjust writes to localStorage immediately and
  // mutates TEAMS in place so the change is visible everywhere.
  private _cteView: 'team' | 'edit' = 'team';
  private _cteAbbr: string | null = null;
  private _cteTab: 'branding' | 'uniforms' | 'stadium' = 'branding';
  private _jEdType: JerseyType = 'Home';
  // Shared team-browser index for Roster Stats + Depth Chart (null = user team)
  private _frTeamViewIdx: number | null = null;
  // Phase to return to from player_profile overlay
  private _profileReturnPhase: GamePhase = 'franchise_stats';
  // Trade builder state
  private _ftStep: 0 | 1 = 0;
  private _ftTargetIdx: number = -1;
  private _ftOffering: number[] = [];   // indices into user roster
  private _ftWanting: number[]  = [];   // indices into target roster
  private _ftResult: 'accepted' | 'rejected' | null = null;
  private _ftResultTimer: number = 0;
  // Coach editor
  private _cceView: 'team' | 'edit' = 'team';
  private _cceAbbr: string | null = null;
  private _cceAppear: StaffAppearance = defaultStaffAppearance();
  // My Player editor (customization_my_player)
  private _cmpData: MyPlayerData = getMyPlayer();
  private _cmpHelmet = false;
  private _cmpCategory: 'face' | 'hair' | 'facialHair' | 'skinTone' | 'eyeColor' | 'accessory' = 'face';
  // Roster saves screen
  private _rsvSlots: ReturnType<typeof getRosterSlots> = [];
  private _rsvEditIdx: number = -1;   // -1 = not naming a slot
  private _rsvEditName: string = '';
  private _rsvMsg: string = '';
  private _rsvMsgTimer: number = 0;
  // Team wheel overlay (franchise hub)
  private _frTeamWheelOpen: boolean = false;
  // Export / Import bridge (polled by Game.tsx each frame)
  private _pendingExport: string | null = null;

  // Referees on the field — 3 zebra-striped officials that drift around,
  // dodge the ball carrier, and throw a yellow flag when a penalty fires.
  private refs: {
    x: number; y: number; tx: number; ty: number; vx: number; vy: number;
    flagT: number; flagX: number; flagY: number; flagAng: number;
    gender: RefereeGender;
    animT: number;       // monotonically increasing — drives walk/idle frame cycle
    signal: RefereeSignal;          // RESOLVED per-frame display signal — never set externally
    transientSignal: RefereeSignal | null;  // set by gameplay (TD / 1st down / incomplete); held while signalT > 0
    signalT: number;     // remaining seconds for transient signals
  }[] = [];

  // ─── INTRO PHASE STATE ──────────────────────────────────
  // Players run out of tunnels at each end zone with smoke particles before coin toss.
  private introT = 0;
  private introSmoke: { x: number; y: number; vx: number; vy: number; life: number; size: number }[] = [];
  // Pregame cinematic tunnel walkout (precedes existing 'intro')
  private tunnelScene: TunnelSceneState | null = null;

  // Set of injured players keyed `${'home'|'away'}|${role}|${num}` — they sit out the rest of the game.
  private injuredOut: Set<string> = new Set();

  // Cross-play fatigue map: key = `${teamSide}|${role}|${num}`, value = stamina 22-100.
  // Drains each play by position; cleared at game start (coin_toss → kickoff).
  private _playerFatigue: Map<string, number> = new Map();

  // Hit severity [0-1] written by checkTackle(), consumed by the injury risk calc same frame.
  private _lastHitSeverity = 0;

  // ─── REPLAY SYSTEM ──────────────────────────────────────
  // Ring buffer of player+ball snapshots captured during gameplay.
  // After a TD or sack we re-play the last few seconds at 0.7× speed
  // with a red "● REPLAY" watermark. User can skip with Space / click.
  private replayBuffer: Array<{
    px: number[]; py: number[];
    carrierIdx: number;        // index into players[] who held the ball, -1 if none
    bx: number; by: number; bz: number;
    ballInFlight: boolean;
  }> = [];
  private replayCaptureT = 0;
  private static REPLAY_CAPTURE_DT = 0.06;     // 60ms per frame ≈ 16fps capture
  private static REPLAY_BUFFER_MAX = 90;       // ≈ 5.4s of capture
  private replayElapsed = 0;
  private replayPostPhase: GamePhase = 'result';
  private replayLabel: 'TOUCHDOWN' | 'SACK' = 'TOUCHDOWN';
  // Saved player x/y so we can restore originals if replay is skipped early
  private replaySavedPx: number[] = [];
  private replaySavedPy: number[] = [];
  // Camera-lock on TD scorer for first 3s of touchdown phase
  private tdScorerX = FW / 2;
  private tdScorerY = FH / 2;
  // Score count-up animation (captures pre-TD score, ramps to post-TD score)
  private tdScoreFromHome = 0;
  private tdScoreFromAway = 0;
  private tdScoreToHome = 0;
  private tdScoreToAway = 0;
  // Menu intro / screen wipe animation state (driven from render() wrapper)
  private _uiTime = 0;
  private _lastUiTs = 0;
  private menuIntroT = 0;            // ramps up to ~1.2s on main_menu entry
  private wipeT = -1;                // -1 = idle, 0..0.45 = active
  private lastRenderedPhase: GamePhase | '' = '';


  // Kick meter state (private engine, not persisted to GameState render reads)
  private kickMeterNeedle = 50;
  private kickMeterFill = 0;
  private kickMeterDir = 1;
  // Sideline atmosphere
  private sidelineAnimT = 0;
  // Penalty tracking
  private hadEngagedBlock = false;
  /** Pass rush move type per defender id — assigned fresh each play at setupPlay() */
  private rushMoves = new Map<number, 'bull' | 'swim' | 'rip' | 'spin'>();
  // SMFE Trench System — paired defender ids that swap rush lanes mid-play
  // (loops outside while partner crosses inside). Populated for blitz calls.
  private _stuntPairs: Array<[number, number]> = [];

  // Slider positions (y relative to CH/2)
  private readonly SLIDERS: SliderDef[] = [
    {
      key: "qbAccuracy",
      label: "QB Accuracy",
      desc: "Affects pass precision for you and AI",
      y: -100,
    },
    {
      key: "aiPassRush",
      label: "AI Pass Rush",
      desc: "How aggressively defenders rush the QB",
      y: -40,
    },
    {
      key: "speedThreshold",
      label: "Speed Threshold",
      desc: "Overall movement speed multiplier",
      y: 20,
    },
    {
      key: "commentaryVolume",
      label: "Commentary Vol.",
      desc: "Volume for future audio integration",
      y: 80,
    },
  ];

  constructor(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
    void canvas;
    this.ctx = ctx;
    this.loadPlayerEdits();
    // Phase 3/4: re-apply saved branding + coaching overrides BEFORE initState()
    applyAllTeamOverridesInPlace(TEAMS);
    applyAllCoachOverridesInPlace();
    this.initState();
    this.loadPlaybookPrefs();
    this.setupListeners();
  }

  destroy() {
    window.removeEventListener("keydown", this.boundKD);
    window.removeEventListener("keyup", this.boundKU);
  }

  // ─── INPUT ───────────────────────────────────────────
  private setupListeners() {
    this.boundKD = (e: KeyboardEvent) => {
      if (!this.keys.has(e.key)) this.keysJP.add(e.key);
      this.keys.add(e.key);
      if (
        [
          " ",
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
          "Tab",
        ].includes(e.key)
      )
        e.preventDefault();
      if (e.key === "Escape" || e.key === "p" || e.key === "P") {
        if (
          ![
            "landing",
            "guest_warning",
            "favorite_team",
            "tutorial",
            "main_menu",
            "play_now_sub",
            "coming_soon",
            "customization_hub",
            "customization_player_editor",
            "customization_team_editor",
            "team_select",
            "match_prep",
            "sliders",
            "player_customize",
            "commentary",
            "broadcast_intro",
            "tunnel_entrance",
            "intro",
            "coin_toss",
            "huddle",
            "replay",
            "game_over",
            "kick_meter",
            "franchise_hub",
            "franchise_standings",
            "franchise_schedule",
            "franchise_results",
            "franchise_playoffs",
            "franchise_champion",
            "franchise_stats",
            "franchise_freeagency",
            "franchise_draft_lobby",
            "franchise_draft",
            "franchise_draft_class_edit",
            "franchise_slot_select",
            "franchise_new_era",
            "franchise_new_role",
            "franchise_new_team",
            "franchise_staff_choice",
            "franchise_staff_preset",
            "franchise_staff_create",
            "franchise_staff_summary",
            "franchise_owner",
            "franchise_gm",
            "franchise_coach",
            "franchise_gameplan",
            "franchise_roster",
            "franchise_boxscores",
            "franchise_depthchart",
            "franchise_coaching_carousel",
            "franchise_trade",
            "customization_coach_editor",
            "customization_my_player",
            "customization_saves",
            "customization_roster_select",
            "settings_menu",
            "practice_setup",
            "practice_eval",
            "minigames_menu",
            "player_profile",
            "career_hub",
            "career_slot_menu",
            "career_create",
            "career_home",
          ].includes(this.state.phase)
        )
          this.togglePause();
      }
      // 'B' toggles the broadcast scorebook overlay (works in any gameplay phase)
      if (e.key === "b" || e.key === "B") {
        const ph = this.state.phase;
        if (
          ["play_call", "pre_snap", "live", "pass_mode", "ball_in_air",
           "tackle_anim", "result", "touchdown", "turnover"].includes(ph)
        ) {
          this.state.showStats = !this.state.showStats;
        }
      }
      if (e.key === "Tab") {
        const ph = this.state.phase;
        if (["live", "pass_mode", "ball_in_air", "pre_snap"].includes(ph))
          this.switchDefender();
      }
    };
    this.boundKU = (e: KeyboardEvent) => this.keys.delete(e.key);
    window.addEventListener("keydown", this.boundKD);
    window.addEventListener("keyup", this.boundKU);
  }

  onMouseMove(x: number, y: number) {
    this.mouse.x = x;
    this.mouse.y = y;
    if (this.activeSlider && this.mouse.down)
      this.applySliderValue(this.activeSlider, x);
    this.updateHoverState(x, y);
  }
  
  private updateHoverState(x: number, y: number) {
    const ph = this.state.phase;
    const prev = this.hoveredMenuBtn;
    this.hoveredMenuBtn = null;
    const cx = CW / 2,
      cy = CH / 2;
    if (ph === "main_menu") {
      const buttons = [
        "play_now",
        "franchise",
        "career",
        "customization",
        "legends",
        "playoff",
        "practice",
        "settings",
      ];
      for (let i = 0; i < 8; i++) {
        const col = i < 4 ? 0 : 1,
          row = i % 4;
        // Gate hover by intro-stagger: button only hoverable once it has slid in
        const btnT = clamp((this.menuIntroT - 0.4 - row * 0.08) / 0.35, 0, 1);
        if (btnT < 0.6) continue;
        const bx = col === 0 ? cx - 380 : cx + 20,
          by = cy - 140 + row * 72;
        if (x > bx && x < bx + 360 && y > by && y < by + 64) {
          this.hoveredMenuBtn = buttons[i];
          break;
        }
      }
      if (
        !this.hoveredMenuBtn &&
        x > cx + 260 &&
        x < cx + 390 &&
        y > cy + 200 &&
        y < cy + 228
      )
        this.hoveredMenuBtn = "signout";
    } else if (ph === "play_now_sub") {
      const opts = ["exhibition", "live", "eras", "moments"];
      for (let i = 0; i < 4; i++) {
        const by = cy - 140 + i * 82;
        if (x > cx - 280 && x < cx + 280 && y > by && y < by + 72) {
          this.hoveredMenuBtn = opts[i];
          break;
        }
      }
      if (
        !this.hoveredMenuBtn &&
        x > cx - 80 &&
        x < cx + 80 &&
        y > cy + 202 &&
        y < cy + 232
      )
        this.hoveredMenuBtn = "back";
    }
    if (prev !== this.hoveredMenuBtn && this.hoveredMenuBtn)
      this.playClick(true);
  }

  private playClick(soft = false) {
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctx) return;
      if (!this.audioCtx) this.audioCtx = new Ctx();
      const c = this.audioCtx;
      if (c.state === "suspended") c.resume().catch(() => {});
      const osc = c.createOscillator(),
        gain = c.createGain();
      osc.frequency.value = soft ? 720 : 1100;
      osc.type = "triangle";
      const vol = soft ? 0.018 : 0.045;
      gain.gain.setValueAtTime(vol, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.06);
      osc.connect(gain).connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + 0.07);
    } catch {}
  }

  onMouseDown(x: number, y: number, btn: number) {
    if (btn !== 0) return;
    this.mouse = { x, y, down: true };
    // Universal Settings gear (top-right) — saves phase to prevModalPhase
    // and returns to it on close. Skipped on gameplay phases via the eligibility check.
    if (this._checkGlobalSettingsClick(x, y)) { this.playClick(false); return; }
    const ph = this.state.phase;
    const userOnOffense = this.state.possession === this.state.controlledTeam;

    // Pause button (below scoreboard, right side)
    // kick_meter tap (Space/click both work)
    if (ph === "kick_meter") {
      this.handleKickMeterTap();
      return;
    }

    
    
    if (y > 52 && y < 74 && x > CW - 72 && x < CW - 10) {
      if (
        ![
          "landing",
          "guest_warning",
          "favorite_team",
          "tutorial",
          "main_menu",
          "play_now_sub",
          "coming_soon",
          "customization_hub",
          "customization_player_editor",
          "customization_team_editor",
          "team_select",
          "match_prep",
          "sliders",
          "player_customize",
          "commentary",
          "intro",
          "coin_toss",
          "huddle",
          "replay",
          "kickoff",
          "game_over",
          "kick_meter",
          "franchise_hub",
          "franchise_standings",
          "franchise_schedule",
          "franchise_results",
          "franchise_playoffs",
          "franchise_champion",
          "franchise_stats",
          "franchise_freeagency",
          "franchise_draft_lobby",
          "franchise_draft",
          "franchise_draft_class_edit",
          "franchise_slot_select",
          "franchise_new_era",
          "franchise_new_role",
          "franchise_new_team",
          "franchise_staff_choice",
          "franchise_staff_preset",
          "franchise_staff_create",
          "franchise_staff_summary",
          "franchise_owner",
          "franchise_gm",
          "franchise_coach",
          "franchise_gameplan",
          "franchise_roster",
          "franchise_boxscores",
          "franchise_depthchart",
          "franchise_coaching_carousel",
          "franchise_trade",
          "customization_coach_editor",
          "customization_my_player",
          "customization_saves",
          "customization_roster_select",
          "practice_setup",
          "practice_eval",
          "player_profile",
          "career_hub",
          "career_slot_menu",
          "career_create",
          "career_home",
        ].includes(ph)
      ) {
        this.togglePause();
        return;
      }
    }


    if (
      [
        "main_menu",
        "play_now_sub",
        "team_select",
        "match_prep",
        "landing",
        "guest_warning",
        "favorite_team",
        "tutorial",
        "coming_soon",
        "customization_hub",
        "customization_player_editor",
        "customization_team_editor",
        "settings_menu",
        "practice_setup",
        "practice_eval",
        "minigames_menu",
        "player_profile",
        "career_hub",
        "career_slot_menu",
        "career_create",
        "career_home",
      ].includes(ph)
    )
      this.playClick(false);
    if (ph === "pause") {
      this.checkPauseClick(x, y);
      return;
    }
    if (ph === "landing") {
      this.checkLandingClick(x, y);
      return;
    }
    if (ph === "guest_warning") {
      this.checkGuestWarningClick(x, y);
      return;
    }
    if (ph === "favorite_team") {
      this.checkFavoriteTeamClick(x, y);
      return;
    }
    if (ph === "tutorial") {
      this.checkTutorialClick(x, y);
      return;
    }
    if (ph === "main_menu") {
      this.checkMainMenuClick(x, y);
      return;
    }
    if (ph === "play_now_sub") {
      this.checkPlayNowSubClick(x, y);
      return;
    }
    if (ph === "coming_soon") {
      this.state.phase = "main_menu";
      return;
    }
    if (ph === "customization_hub") {
      this.checkCustomizationHubClick(x, y);
      return;
    }
    if (ph === "customization_player_editor") {
      this.checkPlayerEditorClick(x, y);
      return;
    }
    if (ph === "customization_team_editor") {
      this.checkTeamEditorClick(x, y);
      return;
    }
    if (ph === "settings_menu") {
      this.checkSettingsMenuClick(x, y);
      return;
    }
    if (ph === "team_select") {
      this.checkTeamSelectClick(x, y);
    }
    if (ph === "match_prep") {
      this.checkMatchPrepClick(x, y);
    }
    if (ph === "sliders") {
      this.checkSlidersClick(x, y);
    }
    if (ph === "player_customize") {
      this.checkCustomizeClick(x, y);
    }
    if (ph === "play_call") {
      this.checkPlayCallClick(x, y);
    }
    if (ph === "commentary") {
      // Click-skip from commentary routes through the broadcast intro first
      // (cinematic stadium ext → title cards → spotlights), then the
      // existing tunnel intro. Matches the keyboard skip path in doCommentary.
      this.state.phase = "broadcast_intro";
      this.state.phaseTimer = 0;
      this.state.broadcastScene = 0;
    }
    if (ph === "broadcast_intro") {
      // Click advances to the next broadcast scene; final scene → tunnel walkout
      const s = this.state;
      if (s.broadcastScene >= 4) {
        this._startTunnelEntrance();
      } else {
        s.broadcastScene += 1;
        s.phaseTimer = 0;
      }
    }
    if (ph === "tunnel_entrance") {
      // Any click in tunnel scene = skip
      this._endTunnelEntrance();
    }
    if (ph === "coin_toss") {
      const s = this.state;
      // Phase A: pick heads or tails
      if (!s.coinTossUserPick) {
        const cx2 = CW / 2;
        // HEADS button: left of center
        if (x > cx2 - 180 && x < cx2 - 20 && y > 315 && y < 359) {
          s.coinTossUserPick = "heads";
          s.phaseTimer = 0;
        }
        // TAILS button: right of center
        if (x > cx2 + 20 && x < cx2 + 180 && y > 315 && y < 359) {
          s.coinTossUserPick = "tails";
          s.phaseTimer = 0;
        }
        return;
      }
      // Phase C: user won — pick receive or kick
      if (s.coinTossWinner && !s.coinTossElect && s.coinTossWinner === s.controlledTeam) {
        const cx2 = CW / 2;
        // RECEIVE button: CW/2-185 to CW/2-20
        if (x > cx2 - 185 && x < cx2 - 20 && y > 330 && y < 374) {
          s.coinTossElect = "receive";
          s.possession = s.coinTossWinner;
          s.kickingTeam = s.coinTossWinner === "home" ? "away" : "home";
        }
        // KICK button: CW/2+20 to CW/2+185
        if (x > cx2 + 20 && x < cx2 + 185 && y > 330 && y < 374) {
          s.coinTossElect = "kick";
          s.possession = s.coinTossWinner === "home" ? "away" : "home";
          s.kickingTeam = s.coinTossWinner;
        }
        return;
      }
      // Phase D: advance to kickoff
      if (s.coinTossWinner && s.coinTossElect) {
        this._playerFatigue.clear();
        this.injuredOut.clear();
        this._lastHitSeverity = 0;
        s.phase = "kickoff";
        s.phaseTimer = 0;
      }
      return;
    }
    if (ph === "huddle") {
      this.state.phase = "pre_snap";
      this.state.phaseTimer = 0;
      return;
    }
    if (ph === "kickoff" && this.state.phaseTimer > 1.5) {
      this.endKickoff();
    }
    if (ph === "game_over") {
      // Franchise Mode intercept
      if (this.state.franchiseActiveGame && this.state.franchise) {
        this.finishFranchiseGame();
        return;
      }
      // Practice Mode intercept — career: evaluate session; otherwise: return to setup
      if (this.state.practiceMode) {
        if (this.state.activeCareer) {
          this.evalPracticeSession();   // computes XP, grades, sets practice_eval phase
        } else {
          this.state.phase = "practice_setup";
          this.state.practiceMode = false;
        }
        return;
      }
      this.initState();
    }
    if (ph === "franchise_hub") { this.checkFranchiseHubClick(x, y); return; }
    if (ph === "franchise_freeagency") { this.checkFreeAgencyClick(x, y); return; }
    if (ph === "franchise_draft_lobby") { this.checkDraftLobbyClick(x, y); return; }
    if (ph === "franchise_draft") { this.checkDraftClick(x, y); return; }
    if (ph === "franchise_draft_class_edit") { this.checkDraftEditClick(x, y); return; }
    if (ph === "franchise_slot_select") { this.checkSlotSelectClick(x, y); return; }
    if (ph === "franchise_new_era")     { this.checkNewEraClick(x, y); return; }
    if (ph === "franchise_new_role")    { this.checkNewRoleClick(x, y); return; }
    if (ph === "franchise_staff_choice"){ this.checkStaffChoiceClick(x, y); return; }
    if (ph === "franchise_staff_preset"){ this.checkStaffPresetClick(x, y); return; }
    if (ph === "franchise_staff_create"){ this.checkStaffCreateClick(x, y); return; }
    if (ph === "franchise_staff_summary"){ this.checkStaffSummaryClick(x, y); return; }
    if (ph === "franchise_new_team")    { this.checkNewTeamClick(x, y); return; }
    if (ph === "franchise_owner")       { this.checkOwnerClick(x, y); return; }
    if (ph === "franchise_gm")          { this.checkGMClick(x, y); return; }
    if (ph === "franchise_coach")       { this.checkCoachClick(x, y); return; }
    if (ph === "franchise_gameplan")    { this.checkGameplanClick(x, y); return; }
    if (ph === "franchise_roster")      { this.checkFranchiseRosterViewClick(x, y); return; }
    if (ph === "franchise_boxscores")   { this.checkFranchiseBoxScoresClick(x, y); return; }
    if (ph === "franchise_depthchart")  { this.checkFranchiseDepthChartClick(x, y); return; }
    if (ph === "franchise_coaching_carousel") { this.checkFranchiseCoachingCarouselClick(x, y); return; }
    if (ph === "franchise_trade")       { this.checkFranchiseTradeClick(x, y); return; }
    if (ph === "practice_setup")  { this.checkPracticeSetupClick(x, y);  return; }
    if (ph === "practice_eval")   { this.checkPracticeEvalClick(x, y);   return; }
    if (ph === "minigames_menu")  { this.checkMinigamesMenuClick(x, y);  return; }
    if (ph === "franchise_stats") { this.checkFranchiseStatsClick(x, y); return; }
    if (ph === "player_profile")  { this.checkPlayerProfileClick(x, y); return; }
    if (ph === "customization_coach_editor") { this.checkCoachEditorClick(x, y); return; }
    if (ph === "customization_my_player")   { this.checkMyPlayerClick(x, y); return; }
    if (ph === "customization_saves")        { this.checkRosterSavesClick(x, y); return; }
    if (ph === "customization_roster_select") { this.checkRosterSelectClick(x, y); return; }
    if (ph === "career_hub")       { this.checkCareerHubClick(x, y); return; }
    if (ph === "career_slot_menu") { this.checkCareerSlotMenuClick(x, y); return; }
    if (ph === "career_create")    { this.checkCareerCreateClick(x, y); return; }
    if (ph === "career_home")      { this.checkCareerHomeClick(x, y); return; }
    if (ph === "franchise_results") { this.checkFranchiseResultsClick(x, y); return; }
    if (ph === "franchise_standings" || ph === "franchise_schedule" ||
        ph === "franchise_playoffs" || ph === "franchise_champion") {
      this.checkFranchiseModalClick(x, y);
      return;
    }
    if (ph === "result" || ph === "turnover") {
      this.state.phaseTimer = 99;
    }
    if (ph === "live" && userOnOffense) {
      this.state.phase = "pass_mode";
      this.state.passAimTimer = 0;
    }
  }

  onMouseUp(x: number, y: number, btn: number) {
    if (btn !== 0) return;
    this.mouse = { x, y, down: false };
    this.activeSlider = null;
    if (this.state.phase === "pass_mode") this.throwBall();
  }

  // ─── MOBILE INPUT INJECTION ───────────────────────────
  // Called by MobileControls overlay — do not call from game logic.

  /** Hold a key (movement, sprint). Auto-adds to just-pressed on first call. */
  public injectKeyDown(key: string) {
    if (!this.keys.has(key)) this.keysJP.add(key);
    this.keys.add(key);
  }

  /** Release a previously injected key. */
  public injectKeyUp(key: string) {
    this.keys.delete(key);
  }

  /** Fire a one-frame just-pressed event (Tab for player switch, Space for snap). */
  public injectJustPressed(key: string) {
    this.keysJP.add(key);
  }

  /** Mobile BOOST button — fires the R-key power-boost on the user-controlled player. */
  public touchPressBoost() {
    this.keysJP.add('r');
  }

  /** Returns the user-controlled player's boost state (for mobile overlay UI). */
  public getBoostState(): { active: boolean; cooldown: number; ready: boolean } {
    const p = this.players.find(pl => pl.isUserControlled);
    if (!p) return { active: false, cooldown: 0, ready: false };
    return {
      active: p.boostTimer > 0,
      cooldown: p.boostCooldown,
      ready: p.boostCooldown <= 0 && p.stamina > 30,
    };
  }

  /** Return the current game phase so the overlay can show/hide controls. */
  public getPhase(): GamePhase {
    return this.state.phase;
  }

  // ─── UNIVERSAL TEXT INPUT (hidden HTML <input> bridge) ────────────────────

  /** Returns currently focused text field info, or null if none focused. */
  public getActiveTextField(): { id: TextFieldId; value: string; max: number } | null {
    const id = this.state.activeTextField;
    if (!id) return null;
    return { id, value: this._readTextField(id), max: this._fieldMaxLen(id) };
  }

  /** Set focus to a specific text field (or '' to clear focus). */
  public setActiveTextField(id: TextFieldId): void {
    this.state.activeTextField = id;
  }

  /** Clear text-field focus (called on input blur). */
  public clearActiveTextField(): void {
    this.state.activeTextField = '';
  }

  /** Strips characters not allowed for the given field. Hometowns / Alma Maters
   *  allow digits, commas, and ampersands ("San Francisco, CA", "Texas A&M"); all
   *  other fields are restricted to letters/space/`'`/`-`/`.`. */
  private _sanitizeFieldText(id: TextFieldId, raw: string): string {
    if (id === 'cce_age') return raw.replace(/[^0-9]/g, '').slice(0, 3);
    const wide = id === 'staffHome' || id === 'staffAlma';
    return wide ? raw.replace(/[^a-zA-Z0-9'\-., &]/g, '')
                : raw.replace(/[^a-zA-Z'\-. ]/g, '');
  }
  /** Push a new value into the focused text field (called from HTML input.onInput). */
  public setActiveTextFieldText(raw: string): void {
    const id = this.state.activeTextField;
    if (!id) return;
    let clean = this._sanitizeFieldText(id, raw);
    const max = this._fieldMaxLen(id);
    if (clean.length > max) clean = clean.slice(0, max);
    // All persistence + cross-field sync lives in _writeTextField (single
    // source of truth for the hidden-input bridge). Career name aggregate
    // and staff display still need the post-write sync hooks.
    this._writeTextField(id, clean);
    this._syncCareerName();
  }

  /** Tell the engine a hardware keyboard exists (drives Auto on-screen kbd). */
  public setHasHardwareKeyboard(b: boolean): void {
    this.state.hasHardwareKeyboard = b;
  }

  /**
   * SOLE source of truth for whether the on-screen retro keyboard is visible.
   *
   *   ON   → always shows
   *   OFF  → never shows
   *   AUTO → shows only when no hardware keyboard has been detected
   *
   * IMPORTANT: This setting ONLY governs the on-screen keyboard UI overlay.
   * It must NEVER affect physical-keyboard or native-mobile-keyboard text input,
   * which always flow through the hidden HTML <input> bridge in Game.tsx.
   */
  public shouldShowOnScreenKeyboard(): boolean {
    const m = this.state.sliders.onScreenKeyboard;
    if (m === 'off') return false;
    if (m === 'on')  return true;
    // AUTO
    return !this.state.hasHardwareKeyboard;
  }

  private _fieldMaxLen(id: TextFieldId): number {
    if (id === 'pron') return 32;
    if (id === 'staffDisplay' || id === 'staffHome') return 30;
    if (id === 'staffAlma') return 40;
    if (id === 'cce_age') return 3;
    if (id === 'cmp_jersey') return 2;
    return 25;
  }
  private _readTextField(id: TextFieldId): string {
    const s = this.state;
    const sd = this._staffDraft;
    switch (id) {
      case 'first': return s.careerCreateFirstName;
      case 'last':  return s.careerCreateLastName;
      case 'nick':  return s.careerCreateNickname;
      case 'pron':  return s.careerCreatePronunciation;
      case 'staffFirst':   return sd?.firstName   ?? '';
      case 'staffLast':    return sd?.lastName    ?? '';
      case 'staffDisplay': return sd?.displayName ?? '';
      case 'staffNick':    return sd?.nickname    ?? '';
      case 'staffHome':    return sd?.hometown    ?? '';
      case 'staffAlma':    return sd?.almaMater   ?? '';
      case 'cte_name':         return this._cteAbbr ? (TEAMS.find(t => t.abbr === this._cteAbbr)?.name ?? '') : '';
      case 'cte_city':         return this._cteAbbr ? (TEAMS.find(t => t.abbr === this._cteAbbr)?.city ?? '') : '';
      case 'cte_stadium_name': return this._cteAbbr ? (getStadiumOverride(this._cteAbbr)?.name ?? this._cteDefaultStadiumName(this._cteAbbr)) : '';
      case 'cpe_first':
      case 'cpe_last': {
        if (!this._cteAbbr && (!this._cpeTeamAbbr || this._cpeEditingNum == null)) return '';
        const p = this._cpeTeamAbbr && this._cpeEditingNum != null
          ? this._cpeGetPlayer(this._cpeTeamAbbr, this._cpePos, this._cpeEditingNum) : undefined;
        const full = p?.name ?? '';
        const sp = full.indexOf(' ');
        return id === 'cpe_first'
          ? (sp > -1 ? full.slice(0, sp) : full)
          : (sp > -1 ? full.slice(sp + 1) : '');
      }
      case 'cce_name': {
        const abbr = this._cceAbbr ?? '';
        if (!abbr) return '';
        const ov = getCoachOverride(abbr);
        const db = ROSTER_DB_2026[abbr];
        return ov.hcName ?? db?.coaching.hc ?? '';
      }
      case 'cce_age': {
        const abbr = this._cceAbbr ?? '';
        if (!abbr) return '';
        const ov = getCoachOverride(abbr);
        return ov.hcAge != null ? String(ov.hcAge) : '';
      }
      case 'rsv_name': return this._rsvEditName;
      case 'cmp_first':  return this._cmpData.firstName;
      case 'cmp_last':   return this._cmpData.lastName;
      case 'cmp_jersey': return this._cmpData.jerseyNum > 0 ? String(this._cmpData.jerseyNum) : '';
      default:      return '';
    }
  }
  private _writeTextField(id: TextFieldId, val: string): void {
    const s = this.state;
    const sd = this._staffDraft;
    switch (id) {
      case 'first': s.careerCreateFirstName = val; break;
      case 'last':  s.careerCreateLastName  = val; break;
      case 'nick':  s.careerCreateNickname  = val; break;
      case 'pron':  s.careerCreatePronunciation = val; break;
      case 'staffFirst':   if (sd) { sd.firstName   = val; this._syncStaffName(); } break;
      case 'staffLast':    if (sd) { sd.lastName    = val; this._syncStaffName(); } break;
      case 'staffDisplay': if (sd) { sd.displayName = val; this._syncStaffName(); } break;
      case 'staffNick':    if (sd) { sd.nickname    = val; } break;
      case 'staffHome':    if (sd) { sd.hometown    = val; } break;
      case 'staffAlma':    if (sd) { sd.almaMater   = val; } break;
      case 'cte_name':
      case 'cte_city': {
        // Phase 3 team-branding write-through. Empty value is allowed mid-edit
        // (user clearing the field) — we only persist when the field is non-empty
        // so we don't store empty strings, but we mirror the change to TEAMS so
        // the HUD reflects the live edit immediately.
        if (!this._cteAbbr) break;
        const team = TEAMS.find(t => t.abbr === this._cteAbbr);
        if (team) {
          if (id === 'cte_name') team.name = val;
          else                   team.city = val;
        }
        if (val.length > 0) {
          setTeamOverride(this._cteAbbr, id === 'cte_name' ? { name: val } : { city: val });
        }
        break;
      }
      case 'cte_stadium_name': {
        if (!this._cteAbbr) break;
        if (val.length > 0) setStadiumOverride(this._cteAbbr, { name: val });
        break;
      }
      case 'cpe_first':
      case 'cpe_last': {
        if (!this._cpeTeamAbbr || this._cpeEditingNum == null) break;
        const p = this._cpeGetPlayer(this._cpeTeamAbbr, this._cpePos, this._cpeEditingNum);
        const cur = p?.name ?? '';
        const sp = cur.indexOf(' ');
        const curFirst = sp > -1 ? cur.slice(0, sp) : cur;
        const curLast  = sp > -1 ? cur.slice(sp + 1) : '';
        const newFirst = id === 'cpe_first' ? val : curFirst;
        const newLast  = id === 'cpe_last'  ? val : curLast;
        const combined = `${newFirst}${newLast ? ' ' + newLast : ''}`.trim();
        if (combined.length > 0) {
          setOverride(this._cpeTeamAbbr, this._cpePos, this._cpeEditingNum, { name: combined });
        }
        break;
      }
      case 'cce_name': {
        const abbr = this._cceAbbr ?? '';
        if (!abbr) break;
        setCoachOverride(abbr, { hcName: val });
        const db = ROSTER_DB_2026[abbr];
        if (db && val.length > 0) db.coaching.hc = val;
        break;
      }
      case 'cce_age': {
        const abbr = this._cceAbbr ?? '';
        if (!abbr) break;
        const n = parseInt(val, 10);
        if (!isNaN(n) && n >= 20 && n <= 80) setCoachOverride(abbr, { hcAge: n });
        break;
      }
      case 'rsv_name': this._rsvEditName = val; break;
      case 'cmp_first':  this._cmpData = { ...this._cmpData, firstName: val }; break;
      case 'cmp_last':   this._cmpData = { ...this._cmpData, lastName: val }; break;
      case 'cmp_jersey': {
        const n = parseInt(val, 10);
        if (!isNaN(n) && n >= 0 && n <= 99) this._cmpData = { ...this._cmpData, jerseyNum: n };
        break;
      }
    }
  }
  /** Keeps legacy `staffDraft.name` synced with the new free-text fields so all
   *  existing UI / sim hooks that read `.name` continue to work. */
  private _syncStaffName(): void {
    const sd = this._staffDraft; if (!sd) return;
    const display = (sd.displayName ?? '').trim();
    const full    = `${sd.firstName ?? ''} ${sd.lastName ?? ''}`.trim();
    sd.name = display || full || sd.name || '';
  }
  private _syncCareerName(): void {
    const s = this.state;
    s.careerCreateName = `${s.careerCreateFirstName} ${s.careerCreateLastName}`.trim();
  }

  /**
   * Handle a horizontal swipe gesture from the touch layer.
   * dx < 0 = swipe left (advance to next team/option)
   * dx > 0 = swipe right (go to previous team/option)
   */
  public onSwipeHorizontal(dx: number) {
    const s = this.state;
    if (s.phase === 'team_select') {
      const col = s.menuCursor; // 0=home, 1=away
      const tidx = col === 0 ? s.selectedTeam1 : s.selectedTeam2;
      const next = dx < 0
        ? (tidx + 1) % TEAMS.length
        : (tidx - 1 + TEAMS.length) % TEAMS.length;
      if (col === 0) s.selectedTeam1 = next; else s.selectedTeam2 = next;
    }
  }

  /** Whether the on-screen joystick/button overlay is enabled. */
  public getShowControls(): boolean {
    return this.showControls;
  }

  /** Toggle the on-screen controls overlay on/off. */
  public toggleShowControls() {
    this.showControls = !this.showControls;
  }

  /**
   * Mobile pass: set mouse-down without triggering click handlers.
   * Enters pass_mode from pre_snap (checked in update loop via mouse.down)
   * or from live phase (checked in onMouseDown).
   */
  public injectPassDown(cx: number, cy: number) {
    // For live phase, onMouseDown already handles phase transition
    if (this.state.phase === "live" &&
        this.state.possession === this.state.controlledTeam) {
      this.state.phase = "pass_mode";
      this.state.passAimTimer = 0;
    }
    this.mouse = { x: cx, y: cy, down: true };
  }

  /** Update the pass aim position while the PASS button is held. */
  public injectPassAim(cx: number, cy: number) {
    this.mouse.x = cx;
    this.mouse.y = cy;
  }

  /** Release the pass — throws if we're in pass_mode. */
  public injectPassUp(cx: number, cy: number) {
    this.mouse = { x: cx, y: cy, down: false };
    this.activeSlider = null;
    if (this.state.phase === "pass_mode") this.throwBall();
  }

  /**
   * Tap-to-switch: reverse the camera transform to find which player
   * the user tapped on, then switch user control to them.
   */
  public tryTapPlayer(canvasX: number, canvasY: number): boolean {
    const gamePhases: GamePhase[] = [
      "live", "pass_mode", "ball_in_air", "pre_snap", "tackle_anim",
    ];
    if (!gamePhases.includes(this.state.phase)) return false;
    // Reverse camera transform: canvas space → world space
    const cam = this.camera;
    const wx = (canvasX - CW / 2) / cam.zoom + cam.x;
    const wy = (canvasY - CH / 2) / cam.zoom + cam.y;
    const userOnOffense = this.state.possession === this.state.controlledTeam;
    const candidates = this.players.filter(
      p => p.isOffense === userOnOffense && !p.isTackled,
    );
    let closest: ColoredPlayer | null = null;
    let closestDist = 64; // world-unit tap radius
    for (const p of candidates) {
      const dist = Math.sqrt((p.x - wx) ** 2 + (p.y - wy) ** 2);
      if (dist < closestDist) { closestDist = dist; closest = p; }
    }
    if (closest) {
      this.players.forEach(p => { p.isUserControlled = false; });
      closest.isUserControlled = true;
      return true;
    }
    return false;
  }

  // ─── SLIDER HELPER ───────────────────────────────────
  private applySliderValue(key: string, mx: number) {
    const cx = CW / 2,
      lo = cx - 190,
      hi = cx + 190;
    const v = Math.round(clamp(((mx - lo) / (hi - lo)) * 100, 0, 100));
    const sl = this.state.sliders as unknown as Record<
      string,
      number | boolean
    >;
    if (key in sl && typeof sl[key] === "number") sl[key] = v;
  }

  /**
   * Master speed multiplier driven by the Speed Threshold slider (0-100).
   *
   * NEW range (2026-05 retune): 0.70× at slider=0, 0.90× at default
   * slider=50, 1.10× at slider=100. Old formula went from 0.75× to
   * 1.25× — the high end made gameplay literally faster than the eye
   * could track. Tightened range keeps player choice but caps the
   * "speed-of-light" failure mode the user hit. Default sits below 1.0
   * so the slider is genuinely a *threshold* (raise to bring stars
   * away from the pack) rather than a global accelerator.
   */
  private getSpeedMult(): number {
    return 0.90 + (this.state.sliders.speedThreshold - 50) / 250;
  }

  // ─── STATE INIT ──────────────────────────────────────
  private initState() {
    // Clear cinematic state — prevents stale tunnel scene leaking when user
    // returns to main menu mid-game and starts a new one.
    this.tunnelScene = null;
    this.introSmoke = [];
    this.introT = 0;
    // Reset CPU AI memory so play history / last target don't leak from a
    // previous game when the user quits to menu and starts a new match.
    this._cpuRecentPlays = [];
    this._cpuLastTargetId = null;
    this.state = {
      phase: "landing",
      down: 1,
      distance: 10,
      fieldPosition: 20,
      snapFieldPosition: 20,
      homeScore: 0,
      awayScore: 0,
      quarter: 1,
      timeRemaining: 180,
      homeTeam: TEAMS[13],
      awayTeam: TEAMS[17],
      possession: "home",
      selectedPlay: null,
      selectedDefPlay: null,
      difficulty: "Pro",
      settings: { weather: "Clear", timeOfDay: "Day" },
      sliders: {
        qbAccuracy: 75,
        aiPassRush: 60,
        speedThreshold: 50,
        commentaryVolume: 80,
        commentaryEnabled: true,
        hotSeatMode: false,
        onScreenKeyboard: 'auto',
        refereeGender: 'random',
        useV2Engine: false, // Phase 1 v2 engine OFF by default — see src/game/v2/README.md
        autoTrade: false,
      },
      homeJersey: "Home",
      awayJersey: "Away",
      userName: "COACH",
      comingSoonText: "",
      prevMenuPhase: "main_menu",
      customPlayerStyles: {},
      favoriteTeamIdx: 0,
      guestMode: false,
      tutorialStep: 0,
      phaseTimer: 0,
      resultText: "",
      firstDownMarker: 30,
      selectedTeam1: 13,
      selectedTeam2: 17,
      selectedDifficulty: 1,
      menuCursor: 0,
      lastGainYards: 0,
      tdAnimTimer: 0,
      turnoverText: "",
      controlledTeam: "home",
      pausePrevPhase: "play_call",
      commentaryStep: 0,
      coinTossWinner: null,
      coinTossUserPick: null,
      coinTossElect: null,
      kickingTeam: "away",
      kickMeterType: "punt",
      kickMeterPhase: 0,
      kickMeterAccuracy: 50,
      kickMeterPower: 0,
      penaltyFlag: false,
      lastPlayIsRun: false,
      consecutiveRunGains: 0,
      franchise: null,
      franchiseActiveGame: false,
      franchiseSimResults: [],
      cpuAdjustWarning: false,
      cpuAdjustTimer: 0,
      lastTackleHudTimer: 0,
      playCallTab: "run",
      playbookFavorites: [],
      playbookRecent: [],
      playbookScrollOffset: 0,
      sidelineReaction: "none",
      sidelineTimer: 0,
      momentumHome: 0,
      momentumAway: 0,
      heatCheckTeam: null,
      heatCheckTimer: 0,
      celebrationName: "",
      celebrationTimer: 0,
      practiceMode: false,
      practiceDrill: 'scrimmage',
      practiceSituation: 'third_long',
      practiceLabMode: false,
      practiceFieldPos: 20,
      minigamesTab: 'qb',
      throwHeight: 'normal',
      practiceEvalResult: null,
      profilePlayer: null,
      activeCareer: null,
      careerCreateName: '',
      careerCreateFirstName: '',
      careerCreateLastName: '',
      careerCreateNickname: '',
      careerCreatePronunciation: '',
      activeTextField: '',
      hasHardwareKeyboard: false,
      careerCreatePos: 'QB',
      careerCreateArch: 'Gunslinger',
      careerCreateTeamIdx: 0,
      careerCreateStep: 0,
      careerCreatePosGroup: 'offense',
      careerCreateHeight: 75,
      careerCreateWeight: 220,
      careerCreateTwoWay: false,
      careerCreatePos2: 'CB',
      careerCreateArch2: 'Ball Hawk',
      // Phase 2 appearance + biography wizard
      careerAppearanceTab: 'identity',
      careerAppearanceDraft: null,
      careerBiographyDraft: null,
      careerEditingExisting: false,
      careerEditingField: '',
      careerRosterChoice: 'default',
      careerStartLocation: 'blf_rookie',
      careerStarRating: 3,
      careerLevelTeamIdx: 0,
      // Phase 3 Gridiron DNA wizard
      careerDNATab: 'presets',
      careerDNAPresetIdx: 0,
      careerDNADraft: null,
      playClock: 25,
      delayOfGameFlag: false,
      broadcastScene: 0,
      playerOutText: "",
      playerOutTimer: 0,
      showStats: false,
      gameStats: {},
      activePassState: null,
      activePlayState: null,
      qbTendency: {
        home: { deepThrows: 0, scrambles: 0, checkdowns: 0 },
        away: { deepThrows: 0, scrambles: 0, checkdowns: 0 },
      },
      catchWindowText: '',
      catchWindowTimer: 0,
      throwType: 'touch',
      windX: 0,
      passAimTimer: 0,
      // ── Stadium / Lighting / Atmosphere world (populated by _initWorldForGame) ──
      stadium: null,
      roofState: 'open',
      attendance: 0.6,
      lighting: null,
      atmosphere: null,
      fieldWear: null,
      crowdSeed: 0,
    };
    this.camera = {
      x: FW / 2,
      y: FH / 2,
      zoom: 1.0,
      targetZoom: 1.0,
      shakeX: 0,
      shakeY: 0,
      shakeMag: 0,
      shakeFade: 0.82,
    };
    this.ball = this.mkBall(FW / 2, FH / 2);
    this.players = [];
    this.particles = [];
    this.commentaryText = "";
    this.commentaryTimer = 0;
    this.activeSlider = null;
    this.loadPlaybookPrefs();
  }

  private startGame() {
    const s = this.state;
    const diffs: DiffKey[] = [
      "Rookie",
      "Pro",
      "All-Star",
      "Champion",
      "Hall of Fame",
    ];
    s.difficulty = diffs[s.selectedDifficulty];
    // Sync indices FROM the displayed team objects — whatever match_prep is showing
    // is the source of truth, not stale defaults from initState.
    const _ti1 = TEAMS.findIndex(t => t.abbr === s.homeTeam.abbr);
    const _ti2 = TEAMS.findIndex(t => t.abbr === s.awayTeam.abbr);
    if (_ti1 >= 0) s.selectedTeam1 = _ti1;
    if (_ti2 >= 0) s.selectedTeam2 = _ti2;
    s.homeTeam = TEAMS[s.selectedTeam1]!;
    s.awayTeam = TEAMS[s.selectedTeam2]!;
    s.homeScore = 0;
    s.awayScore = 0;
    s.quarter = 1;
    s.timeRemaining = 180;
    s.possession = "home";
    s.fieldPosition = 20;
    s.down = 1;
    s.distance = 10;
    s.firstDownMarker = 30;
    s.commentaryStep = 0;
    s.coinTossWinner = null;
    s.kickingTeam = "away";
    s.phase = "commentary";
    s.phaseTimer = 0;
    this.camera.x = FW / 2;
    this.camera.y = FH / 2;
    this.camera.zoom = 1.0;
    this.camera.targetZoom = 1.0;
    this.particles = [];
    // ── Wind: randomized at game start based on weather ──
    const _windBase = s.settings.weather === 'Snow' ? 26 : s.settings.weather === 'Rain' ? 18 :
                      s.settings.weather === 'Thin Air' ? 4 : 8;
    s.windX = rnd(-_windBase, _windBase);
    s.throwType = 'touch';
    s.throwHeight = 'normal';
    s.passAimTimer = 0;
    this.commentaryText = "";
    this.commentaryTimer = 0;
    // ── Stadium / Lighting / Atmosphere world setup ──
    this._initWorldForGame();
  }

  private mkBall(x: number, y: number): Ball {
    return {
      x,
      y,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      spin: 0,
      spinDir: 1,
      carrier: null,
      inFlight: false,
      landed: false,
      incomplete: false,
      shadow: 0,
    };
  }

  private getFriction(): number {
    const w = this.state.settings.weather;
    if (w === "Snow") return 0.9;
    if (w === "Rain") return 0.87;
    if (w === "Thin Air") return 0.78; // less drag at altitude
    return BASE_FRICTION;
  }

  // ─── FORMATION SETUP ─────────────────────────────────
  private setupPlay() {
    this.players = [];
    this.particles = [];
    resetNames();
    const s = this.state;
    s.playClock = 25;
    s.delayOfGameFlag = false;
    const sx = PF_X0 + s.fieldPosition * YARD,
      cy = FH / 2;
    const play = s.selectedPlay!;
    const userOnOffense = s.possession === s.controlledTeam;

    // ── SMFE Phase C — initialize PlayState envelope ──────────────────────
    // Single source of truth for per-play lifecycle. Updated at known
    // transitions (release/catch/tackle/etc.) and cleared in endPlay().
    {
      const cat = play.category;
      const kind: import("./types").PlayKind =
        play.isRun ? 'run'
        : cat === 'screen' ? 'screen'
        : cat === 'option' ? 'option'
        : 'pass';
      s.activePlayState = {
        playId: play.id,
        kind,
        snapClock: s.timeRemaining,
        ballStatus: 'with_qb',
        primaryCarrierId: null,
        lastEvent: 'snap',
        lastEventAt: 0,
      };
    }

    // ── CPU coordinator: pick a defense when the user is on offense ──
    if (userOnOffense) {
      // Smart adjustment: 3+ consecutive successful runs forces a run-stop call
      if (s.consecutiveRunGains >= 3) {
        const runStop = DEF_PLAYS.filter(
          (d) => d.id === "engage_8" || d.id === "run_contain" || d.id === "goal_line",
        );
        s.selectedDefPlay = runStop[Math.floor(Math.random() * runStop.length)] ?? DEF_PLAYS[0];
        s.cpuAdjustWarning = true;
        s.cpuAdjustTimer = 4.0;
      } else if (!s.selectedDefPlay) {
        // Coach-style biased pool. Defense team is the one NOT in possession.
        const defTeam = s.possession === "home" ? s.awayTeam : s.homeTeam;
        const dCoach = ROSTER_DB_2026[defTeam.abbr]?.coaching;
        // Staff Identity override: when the defensive team is the user's franchise
        // team, the user's `philosophy.def` supersedes the ROSTER_DB_2026 default.
        // Maps StaffProfile DefPhilosophy onto the existing DefensiveStyle union.
        let dStyle = dCoach?.def;
        const fr = s.franchise;
        if (fr?.staffProfile && defTeam.abbr === TEAMS[fr.userTeamIdx]?.abbr) {
          const philoMap: Record<string, NonNullable<typeof dStyle>> = {
            blitz_heavy:      "Blitz Heavy",
            zone:             "Zone Coverage",
            man_press:        "Man Coverage",
            hybrid:           "Hybrid",
            turnover_focused: "Hybrid",
          };
          dStyle = philoMap[fr.staffProfile.philosophy.def] ?? dStyle;
        }
        const longYds = s.distance >= 8;
        let pool: typeof DEF_PLAYS;
        if (longYds) {
          pool = DEF_PLAYS.filter((d) => d.id === "cover_3" || d.id === "quarter" || d.id === "nickel_blitz");
        } else if (dStyle === "Blitz Heavy") {
          pool = DEF_PLAYS.filter((d) => d.id === "zone_blitz" || d.id === "nickel_blitz" || d.id === "engage_8");
        } else if (dStyle === "Zone Coverage") {
          pool = DEF_PLAYS.filter((d) => d.id === "cover_3" || d.id === "quarter" || d.id === "zone_blitz");
        } else if (dStyle === "Man Coverage") {
          pool = DEF_PLAYS.filter((d) => d.id === "man_coverage" || d.id === "nickel_blitz");
        } else {
          // Hybrid / unknown → mix everything sensible
          pool = DEF_PLAYS.filter((d) => d.id !== "goal_line");
        }
        if (!pool.length) pool = DEF_PLAYS.filter((d) => d.id !== "goal_line");
        s.selectedDefPlay = pool[Math.floor(Math.random() * pool.length)] ?? DEF_PLAYS[0];
      }
    }
    const oTeam = s.possession === "home" ? s.homeTeam : s.awayTeam;
    const dTeam = s.possession === "home" ? s.awayTeam : s.homeTeam;
    const speedMult = this.getSpeedMult();

    // QB style: deterministic per team + customization override
    const qbStyles: PlayerStyle[] = ["Cannon Arm", "Scrambler", "Tank"];
    const qbDefaultStyle = qbStyles[s.selectedTeam1 % 3];

    const mk = (
      id: number,
      role: PlayerRole,
      x: number,
      y: number,
      isOff: boolean,
      num: number,
    ): ColoredPlayer => {
      const defStyle =
        role === "QB" ? qbDefaultStyle : (DEF_STYLE_BY_ROLE[role] ?? "Tank");
      // Per-team jersey: home wears homeJersey, away wears awayJersey
      const teamSide: "home" | "away" =
        isOff === (s.possession === "home") ? "home" : "away";
      const teamRef = teamSide === "home" ? s.homeTeam : s.awayTeam;
      const jerseyType = teamSide === "home" ? s.homeJersey : s.awayJersey;
      const colors = applyJersey(teamRef, jerseyType);
      const tc = colors.tc,
        ac = colors.ac,
        txc = colors.txc;
      // Pull from team roster first; fall back to default name pool
      const rosterEntry = nextRosterEntry(teamRef, role);
      const playerName = rosterEntry ? rosterEntry.name : nextName(role);
      const playerNum = rosterEntry ? rosterEntry.num : num;
      const rosterStyle = rosterEntry?.style;
      // Per-player edit (e.g. user customized "J. Dart" on Giants) takes top priority.
      const perPlayerStyle = this.playerEdits[teamRef.abbr]?.[role]?.[playerNum];
      const style = perPlayerStyle ?? s.customPlayerStyles[role] ?? rosterStyle ?? defStyle;
      // Heat Check: +5% top speed for the team in possession of momentum
      const heatBoost = s.heatCheckTeam === teamSide ? 1.05 : 1.0;
      // 2026 DB lookup — attach rating snapshot for AI; QB also gets coaching context.
      const ratings = lookupRatings(teamRef.abbr, role, playerNum);
      const dbCoach = ROSTER_DB_2026[teamRef.abbr]?.coaching;
      // Speed gets a small per-player nudge from the player's spd rating (60..99 → -8%..+12%).
      const spdBoost = ratings?.spd != null ? 1 + (ratings.spd - 70) / 250 : 1;
      return {
        id,
        name: playerName,
        x,
        y,
        vx: 0,
        vy: 0,
        role,
        isOffense: isOff,
        weight: WGT[role] ?? 2,
        maxSpeed: (BASE_SPD[role] ?? 200) * speedMult * heatBoost * spdBoost,
        isCarrier: false,
        isTackled: false,
        tackleTimer: 0,
        routePoints: [],
        routeIndex: 0,
        routeActive: false,
        number: playerNum,
        isUserControlled: false,
        blockTarget: null,
        coverTarget: null,
        engaged: false,
        engagedTimer: 0,
        facingRight: isOff,
        animFrame: 0,
        animTimer: 0,
        style,
        stamina: this._playerFatigue.get(`${teamSide}|${role}|${playerNum}`) ?? 100,
        tc,
        age:10-66,
        ac,
        txc,
        gapAssignment: null,
        jukeCooldown: 0,
        hurdleTimer: 0,
        stiffArmTimer: 0,
        boostTimer: 0,
        boostCooldown: 0,
        hitStickTimer: 0,
        blockerState: isOff && (role === 'C' || role === 'LG' || role === 'RG' || role === 'LT' || role === 'RT' || role === 'TE') ? 'idle' : undefined,
        rushState: !isOff && (role === 'DL' || role === 'LB') ? 'stance' : undefined,
        ratings,
        coachOff: role === "QB" ? dbCoach?.off : undefined,
        coachTempo: role === "QB" ? dbCoach?.tempo : undefined,
        coachAggr: role === "QB" ? dbCoach?.fourthDownAggression : undefined,
      };
    };

    const C = mk(0, "C", sx, cy, true, 55);
    const LG = mk(1, "LG", sx, cy - 20, true, 67);
    const RG = mk(2, "RG", sx, cy + 20, true, 73);
    const LT = mk(3, "LT", sx, cy - 40, true, 74);
    const RT = mk(4, "RT", sx, cy + 40, true, 76);
    const TE = mk(5, "TE", sx, cy - 62, true, 89);
    const QB = mk(6, "QB", sx - 58, cy, true, 12);
    const RB = mk(7, "RB", sx - 108, cy, true, 28);
    const WL = mk(8, "WR", sx - 12, cy - 190, true, 88);
    const WR2 = mk(9, "WR", sx - 12, cy + 190, true, 80);
    const WM = mk(10, "WR", sx - 12, cy - 120, true, 84);
    const D1 = mk(11, "DL", sx + 24, cy - 28, false, 92);
    const D2 = mk(12, "DL", sx + 24, cy - 9, false, 96);
    const D3 = mk(13, "DL", sx + 24, cy + 9, false, 99);
    const D4 = mk(14, "DL", sx + 24, cy + 28, false, 91);
    const MB = mk(15, "LB", sx + 72, cy, false, 54);
    const LL = mk(16, "LB", sx + 72, cy - 55, false, 58);
    const LR = mk(17, "LB", sx + 72, cy + 55, false, 51);
    const CL = mk(18, "CB", sx + 26, cy - 190, false, 23);
    const CR = mk(19, "CB", sx + 26, cy + 190, false, 27);
    const FS = mk(20, "S", sx + 155, cy, false, 39);
    const SS = mk(21, "S", sx + 155, cy - 80, false, 33);

    // Gap assignments: A=middle, B=inner, C=outer (for second-level blocking)
    C.blockTarget = D2.id;
    C.gapAssignment = "A";
    LG.blockTarget = D1.id;
    LG.gapAssignment = "B";
    RG.blockTarget = D3.id;
    RG.gapAssignment = "B";
    LT.blockTarget = D4.id;
    LT.gapAssignment = "C";
    RT.blockTarget = MB.id;
    RT.gapAssignment = "C";
    CL.coverTarget = WL.id;
    CR.coverTarget = WR2.id;
    SS.coverTarget = WM.id;

    if (!play.isRun) {
      if (play.id === "short_out") {
        WL.routePoints = [
          { x: sx + 80, y: WL.y },
          { x: sx + 80, y: 45 },
        ];
        WR2.routePoints = [
          { x: sx + 80, y: WR2.y },
          { x: sx + 80, y: FH - 45 },
        ];
        WM.routePoints = [
          { x: sx + 65, y: WM.y },
          { x: sx + 65, y: cy - 40 },
        ];
      } else if (play.id === "go_route") {
        WL.routePoints = [{ x: sx + 400, y: WL.y }];
        WR2.routePoints = [{ x: sx + 400, y: WR2.y }];
        WM.routePoints = [{ x: sx + 360, y: WM.y }];
      } else if (play.id === "crossing") {
        WL.routePoints = [
          { x: sx + 80, y: WL.y },
          { x: sx + 260, y: cy - 25 },
        ];
        WR2.routePoints = [
          { x: sx + 80, y: WR2.y },
          { x: sx + 260, y: cy + 25 },
        ];
        WM.routePoints = [
          { x: sx + 60, y: WM.y },
          { x: sx + 190, y: cy },
        ];
      } else if (play.id === "slant") {
        WL.routePoints = [
          { x: sx + 55, y: WL.y },
          { x: sx + 160, y: cy - 60 },
        ];
        WR2.routePoints = [
          { x: sx + 55, y: WR2.y },
          { x: sx + 160, y: cy + 60 },
        ];
        WM.routePoints = [
          { x: sx + 50, y: WM.y },
          { x: sx + 140, y: cy - 20 },
        ];
      } else if (play.id === "rpo") {
        // RPO: short slants + RB flat route
        WL.routePoints = [
          { x: sx + 60, y: WL.y },
          { x: sx + 130, y: cy - 90 },
        ];
        WR2.routePoints = [
          { x: sx + 60, y: WR2.y },
          { x: sx + 130, y: cy + 90 },
        ];
        WM.routePoints = [
          { x: sx + 50, y: WM.y },
          { x: sx + 110, y: cy - 40 },
        ];
        RB.routePoints = [{ x: sx + 20, y: cy + 120 }];
        RB.routeActive = true;
      } else if (play.id === "screen") {
        // Screen: WRs run deep decoys, WL gets quick flat route
        WL.routePoints = [{ x: sx + 15, y: cy - 220 }]; // flat/screen route close to LOS
        WR2.routePoints = [{ x: sx + 320, y: WR2.y }]; // deep decoy
        WM.routePoints = [{ x: sx + 300, y: WM.y }]; // deep decoy
      } else if (play.id === "post") {
        // Post: up then diagonal inward
        WL.routePoints = [
          { x: sx + 110, y: WL.y },
          { x: sx + 320, y: cy - 55 },
        ];
        WR2.routePoints = [
          { x: sx + 110, y: WR2.y },
          { x: sx + 320, y: cy + 55 },
        ];
        WM.routePoints = [
          { x: sx + 100, y: WM.y },
          { x: sx + 290, y: cy },
        ];
      } else if (play.id === "hail_mary") {
        // Hail Mary: all WRs sprint to end zone
        WL.routePoints = [{ x: sx + 560, y: cy - 70 }];
        WR2.routePoints = [{ x: sx + 560, y: cy + 70 }];
        WM.routePoints = [{ x: sx + 560, y: cy }];
      } else if (play.id === "hitch") {
        // Hitch: WRs plant short and turn back to QB
        WL.routePoints = [{ x: sx + 90,  y: WL.y }];
        WR2.routePoints = [{ x: sx + 90, y: WR2.y }];
        WM.routePoints = [{ x: sx + 70,  y: WM.y }];
      } else if (play.id === "checkdown_screen") {
        // Screen behind the line, decoy verticals
        WL.routePoints = [{ x: sx + 15, y: cy - 220 }];
        WR2.routePoints = [{ x: sx + 320, y: WR2.y }];
        WM.routePoints = [{ x: sx + 300, y: WM.y }];
        RB.routePoints = [{ x: sx + 5, y: cy + 40 }];
        RB.routeActive = true;
      } else if (play.id === "corner") {
        // Up then diagonal break to the corner
        WL.routePoints = [
          { x: sx + 130, y: WL.y },
          { x: sx + 360, y: cy - 180 },
        ];
        WR2.routePoints = [
          { x: sx + 130, y: WR2.y },
          { x: sx + 360, y: cy + 180 },
        ];
        WM.routePoints = [
          { x: sx + 110, y: WM.y },
          { x: sx + 330, y: cy - 90 },
        ];
      } else if (play.id === "four_verts") {
        // Four streaks downfield (WL/WM/WR2 + TE seam)
        WL.routePoints = [{ x: sx + 460, y: WL.y }];
        WR2.routePoints = [{ x: sx + 460, y: WR2.y }];
        WM.routePoints = [{ x: sx + 440, y: WM.y - 30 }];
        TE.routePoints = [{ x: sx + 380, y: cy - 30 }];
        TE.routeActive = true;
      }
      WL.routeActive = WR2.routeActive = WM.routeActive = true;
    } else {
      if (play.id === "hb_dive") RB.routePoints = [{ x: sx + 240, y: cy }];
      if (play.id === "option")
        RB.routePoints = [
          { x: sx + 60, y: cy + 110 },
          { x: sx + 340, y: cy + 130 },
        ];
      if (play.id === "counter")
        RB.routePoints = [
          { x: sx + 30, y: cy + 60 },
          { x: sx + 280, y: cy - 90 },
        ];
      if (play.id === "stretch")
        RB.routePoints = [
          { x: sx + 20, y: cy + 200 },
          { x: sx + 350, y: cy + 180 },
        ];
      if (play.id === "jet_sweep") {
        // RB repositioned wide for the sweep
        RB.x = sx - 12;
        RB.y = cy + 175;
        RB.routePoints = [
          { x: sx + 30, y: cy + 190 },
          { x: sx + 360, y: cy + 175 },
        ];
      }
      // ── New playbook run aliases ──
      // Inside dives — straight downhill
      if (play.id === "inside_zone" || play.id === "power" || play.id === "draw") {
        RB.routePoints = [{ x: sx + 240, y: cy }];
      }
      // Outside runs — get to the edge then upfield
      if (play.id === "outside_zone") {
        RB.routePoints = [
          { x: sx + 25, y: cy + 180 },
          { x: sx + 350, y: cy + 160 },
        ];
      }
      if (play.id === "toss_sweep") {
        RB.routePoints = [
          { x: sx + 10, y: cy + 210 },
          { x: sx + 360, y: cy + 195 },
        ];
      }
    }

    this.players = [
      C,
      LG,
      RG,
      LT,
      RT,
      TE,
      QB,
      RB,
      WL,
      WR2,
      WM,
      D1,
      D2,
      D3,
      D4,
      MB,
      LL,
      LR,
      CL,
      CR,
      FS,
      SS,
    ];
    QB.isCarrier = true;
    if (userOnOffense) QB.isUserControlled = true;
    else MB.isUserControlled = true;
    this.ball = this.mkBall(QB.x, QB.y);
    this.ball.carrier = QB;
    s.snapFieldPosition = s.fieldPosition;
    this._qbScramblingThisPlay = false;
    this._qbForceScramble = false;
    this._qbScrambleEndAt = 0;
    s.activePassState = null;
    // ── SPY ASSIGNMENT: if offense QB is a scrambler, one LB shadows the QB ──
    for (const p of this.players) p.isSpy = false; // clear previous spy
    const offQBForSpy = this.players.find((p) => p.role === 'QB' && p.isOffense);
    const qbArchForSpy = offQBForSpy?.ratings?.arch;
    const needsSpy = qbArchForSpy === 'Scrambler' || qbArchForSpy === 'Mobile Passer' ||
                     qbArchForSpy === 'Elite Adaptive' ||
                     s.qbTendency[s.possession].scrambles >= 2;
    if (needsSpy && s.possession !== s.controlledTeam) {
      const spyCand = this.players.find((p) => !p.isOffense && p.role === 'LB' && !p.isTackled);
      if (spyCand) spyCand.isSpy = true;
    }
    // ── RUSH MOVE ASSIGNMENT: each DL gets a signature pass rush move based on ratings ──
    // Assigned fresh each play; used in doAI() to vary lateral trajectories on pass plays.
    this.rushMoves.clear();
    this._stuntPairs = [];
    for (const p of this.players.filter(pl => !pl.isOffense && (pl.role === 'DL' || pl.role === 'LB'))) {
      const psr = rate(p, 'psr', 70), str = rate(p, 'str', 70);
      const spd = rate(p, 'spd', 70), awr = rate(p, 'awr', 70);
      let move: 'bull' | 'swim' | 'rip' | 'spin';
      if (str >= 80)                   move = 'bull';   // power rusher — straight-on bull
      else if (spd >= 78 && psr >= 75) move = 'swim';   // speed/finesse — swim around
      else if (psr >= 80)              move = 'rip';    // pure edge rusher — rip under
      else if (awr >= 75 && psr >= 70) move = 'spin';   // quick thinker — spin move
      else move = (['bull', 'swim', 'rip', 'spin'] as const)[p.id % 4];
      this.rushMoves.set(p.id, move);
      p.rushMove = move;          // mirror onto Player so doBlockers can read without map lookup
      p.stuntPartner = null;      // reset every play
    }
    // ── STUNT / TWIST ASSIGNMENT (blitz formations only) ──
    // Pair two adjacent DLs so they swap lanes at t≈0.4s. One loops outside
    // while the other crosses underneath — classic E/T or T/E twist. Only fires
    // on aggressive defensive calls so it stays a situational change-up.
    const defCall = s.selectedDefPlay?.id;
    if (defCall === 'zone_blitz' || defCall === 'nickel_blitz') {
      const dls = this.players
        .filter(p => !p.isOffense && p.role === 'DL' && !p.isTackled)
        .sort((a, b) => a.y - b.y); // top → bottom
      // Pair the top two and the bottom two when we have 4 DL on the field.
      if (dls.length >= 2) {
        this._stuntPairs.push([dls[0].id, dls[1].id]);
        dls[0].stuntPartner = dls[1].id;
        dls[1].stuntPartner = dls[0].id;
      }
      if (dls.length >= 4) {
        this._stuntPairs.push([dls[2].id, dls[3].id]);
        dls[2].stuntPartner = dls[3].id;
        dls[3].stuntPartner = dls[2].id;
      }
    }
    s.phase = "huddle";
    s.phaseTimer = 0;
    const hz = CW / 2 / this.camera.zoom;
    this.camera.x = clamp(QB.x, hz + 20, FW - hz - 20);
    this.camera.y = FH / 2;
    this.camera.targetZoom = 1.0;
    this.camera.zoom = 1.0;
  }

  // ═══════════════════════════════════════════════════════
  //  MAIN UPDATE
  // ═══════════════════════════════════════════════════════
  update(dt: number) {
    this.pollGamepad();
    if (this.commentaryTimer > 0) {
      this.commentaryTimer -= dt;
      if (this.commentaryTimer < 0) this.commentaryTimer = 0;
    }
    // Tick celebration + heat-check timers regardless of phase
    if (this.state.celebrationTimer > 0) {
      this.state.celebrationTimer = Math.max(0, this.state.celebrationTimer - dt);
      if (this.state.celebrationTimer === 0) this.state.celebrationName = "";
    }
    if (this.state.heatCheckTimer > 0) {
      this.state.heatCheckTimer = Math.max(0, this.state.heatCheckTimer - dt);
      if (this.state.heatCheckTimer === 0) this.state.heatCheckTeam = null;
    }
    if (this.state.catchWindowTimer > 0)
      this.state.catchWindowTimer = Math.max(0, this.state.catchWindowTimer - dt);
    // Update referees (only meaningful during gameplay phases — guarded internally)
    this.updateRefs(dt);
    switch (this.state.phase) {
      case "landing":
        this.doLanding(dt);
        break;
      case "guest_warning":
        /* handled by clicks */ break;
      case "favorite_team":
        this.doFavoriteTeam(dt);
        break;
      case "tutorial":
        this.doTutorial(dt);
        break;
      case "main_menu":
        this.menuAnimT += dt;
        break;
      case "play_now_sub":
        this.menuAnimT += dt;
        break;
      case "coming_soon":
        this.menuAnimT += dt;
        if (
          this.keysJP.has(" ") ||
          this.keysJP.has("Enter") ||
          this.keysJP.has("Escape")
        )
          this.state.phase = "main_menu";
        break;
      case "customization_hub":
        this.menuAnimT += dt;
        if (this.keysJP.has("Escape")) this.state.phase = "main_menu";
        break;
      case "customization_player_editor":
        this.menuAnimT += dt;
        if (this.keysJP.has("Escape")) {
          // Step back one view; ESC at the top view returns to the hub.
          if (this._cpeView === "edit") {
            this._cpeView = "roster";
            this.state.activeTextField = "";
          } else if (this._cpeView === "roster") {
            this._cpeView = "team";
          } else {
            this.state.phase = "customization_hub";
          }
        }
        break;
      case "customization_team_editor":
        this.menuAnimT += dt;
        if (this.keysJP.has("Escape")) {
          // Step back one view; ESC at top view returns to the hub.
          if (this._cteView === "edit") {
            this._cteView = "team";
            this.state.activeTextField = "";
          } else {
            this.state.phase = "customization_hub";
          }
        }
        break;
      case "practice_setup":
        this.menuAnimT += dt;
        if (this.keysJP.has("Escape")) this.state.phase = "main_menu";
        break;
      case "practice":
        break;
      case "career_hub":
      case "career_slot_menu":
      case "career_home":
        this.menuAnimT += dt;
        if (this.keysJP.has("Escape")) this.state.phase = "main_menu";
        break;
      case "career_create":
        this.menuAnimT += dt;
        this.doCareerCreate(dt);
        break;
      case "team_select":
        this.doTeamSelect(dt);
        break;
      case "match_prep":
        this.doMatchPrep(dt);
        break;
      case "sliders":
        /* handled by clicks */ break;
      case "player_customize":
        /* handled by clicks */ break;
      case "commentary":
        this.doCommentary(dt);
        break;
      case "broadcast_intro":
        this.doBroadcastIntro(dt);
        break;
      case "tunnel_entrance":
        this.doTunnelEntrance(dt);
        break;
      case "intro":
        this.doIntro(dt);
        break;
      case "coin_toss":
        this.doCoinToss(dt);
        break;
      case "replay":
        this.doReplay(dt);
        break;
      case "kickoff":
        this.doKickoff(dt);
        break;
      case "play_call":
        this.doPlayCall(dt);
        break;
      case "huddle":
        this.doHuddle(dt);
        break;
      case "pre_snap":
        this.doPreSnap(dt);
        break;
      case "live":
        this.doLive(dt);
        break;
      case "pass_mode":
        this.doPassMode(dt);
        break;
      case "ball_in_air":
        this.doBallInAir(dt);
        break;
      case "tackle_anim":
        this.doTackleAnim(dt);
        break;
      // 'replay' is handled above next to coin_toss to keep the broadcast
      // group together
      case "result":
        this.doResult(dt);
        break;
      case "touchdown":
        this.doTouchdown(dt);
        break;
      case "turnover":
        this.doTurnover(dt);
        break;
      case "kick_meter":
        this.doKickMeter(dt);
        break;
      case "pause":
      case "game_over":
      case "franchise_hub":
      case "franchise_standings":
      case "franchise_schedule":
      case "franchise_results":
      case "franchise_playoffs":
      case "franchise_champion":
      case "franchise_stats":
      case "franchise_freeagency":
      case "franchise_draft_lobby":
      case "franchise_draft":
      case "franchise_draft_class_edit":
        if (this.state.phase === "franchise_draft") this.tickDraft(dt);
        break;
      case "franchise_slot_select":
      case "franchise_new_era":
      case "franchise_new_role":
      case "franchise_new_team":
      case "franchise_owner":
      case "franchise_gm":
      case "franchise_coach":
      case "franchise_gameplan":
      case "franchise_roster":
      case "franchise_boxscores":
      case "franchise_depthchart":
      case "franchise_coaching_carousel":
      case "franchise_trade":
      case "customization_my_player":
      case "customization_coach_editor":
        if (this.state.phase === 'franchise_trade' && this._ftResultTimer > 0) {
          this._ftResultTimer = Math.max(0, this._ftResultTimer - dt);
          if (this._ftResultTimer <= 0) { this._ftResult = null; this.state.phase = 'franchise_hub'; }
        }
        break;
    }
    // Sideline animation timer
    const ss = this.state;
    if (ss.sidelineTimer > 0)
      ss.sidelineTimer = Math.max(0, ss.sidelineTimer - dt);
    else if (ss.sidelineTimer === 0 && ss.sidelineReaction !== "none")
      ss.sidelineReaction = "none";
    // Player-out injury banner countdown
    if (ss.playerOutTimer > 0) {
      ss.playerOutTimer = Math.max(0, ss.playerOutTimer - dt);
      if (ss.playerOutTimer === 0) ss.playerOutText = "";
    }
    this.sidelineAnimT += dt;
    this.doParticles(dt);
    // Capture replay snapshots during live gameplay
    {
      const ph = this.state.phase;
      if (ph === 'live' || ph === 'pass_mode' || ph === 'ball_in_air' || ph === 'tackle_anim') {
        this.replayCaptureT += dt;
        if (this.replayCaptureT >= GameEngine.REPLAY_CAPTURE_DT) {
          this.replayCaptureT = 0;
          this.captureReplaySnapshot();
        }
      }
    }
    this.doCamera(dt);
    this.weatherTimer += dt;
    this.keysJP.clear();
  }

  private pollGamepad() {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    for (const pad of pads) {
      if (!pad) continue;
      const ax = pad.axes[0] ?? 0,
        ay = pad.axes[1] ?? 0;
      const set = (k: string, c: boolean) =>
        c ? this.keys.add(k) : this.keys.delete(k);
      set("a", ax < -0.3);
      set("d", ax > 0.3);
      set("w", ay < -0.3);
      set("s", ay > 0.3);
      const aBtn = pad.buttons[0]?.pressed ?? false;
      if (aBtn && !this.keys.has(" ")) this.keysJP.add(" ");
      set(" ", aBtn);
      break;
    }
  }

  // ─── PHASE: LANDING ──────────────────────────────────
  private doLanding(_dt: number) {
    if (this.keysJP.has(" ") || this.keysJP.has("Enter")) {
      this.state.guestMode = true;
      this.state.userName = "GUEST";
      this.state.phase = "main_menu";
    }
  }
  private checkLandingClick(mx: number, my: number) {
    const cx = CW / 2,
      cy = CH / 2;
    if (mx > cx - 130 && mx < cx + 130 && my > cy + 30 && my < cy + 72) {
      this.state.guestMode = false;
      this.state.userName = "COACH";
      this.state.phase = "favorite_team";
      return;
    }
    if (mx > cx - 130 && mx < cx + 130 && my > cy + 82 && my < cy + 124) {
      this.state.guestMode = false;
      this.state.userName = "COACH";
      this.state.phase = "favorite_team";
      return;
    }
    if (mx > cx - 130 && mx < cx + 130 && my > cy + 134 && my < cy + 162) {
      this.state.guestMode = true;
      this.state.userName = "GUEST";
      this.state.phase = "guest_warning";
      return;
    }
  }

  // ─── PHASE: GUEST WARNING ────────────────────────────
  private checkGuestWarningClick(mx: number, my: number) {
    const cx = CW / 2,
      cy = CH / 2;
    if (mx > cx - 110 && mx < cx + 10 && my > cy + 20 && my < cy + 58) {
      this.state.phase = "main_menu";
      this.state.userName = "GUEST";
      return;
    }
    if (mx > cx + 10 && mx < cx + 130 && my > cy + 20 && my < cy + 58) {
      this.state.phase = "landing";
      this.state.guestMode = false;
      return;
    }
  }

  // ─── PHASE: FAVORITE TEAM ────────────────────────────
  private doFavoriteTeam(_dt: number) {
    if (this.keysJP.has("Enter") || this.keysJP.has(" ")) {
      this.state.phase = "tutorial";
    }
  }
  private checkFavoriteTeamClick(mx: number, my: number) {
    const cx = CW / 2,
      sy = 100,
      cols = 8,
      rows = 4,
      bw = 108,
      bh = 52,
      gap = 6;
    const totalW = cols * (bw + gap) - gap,
      startX = cx - totalW / 2;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const ti = r * cols + c;
        if (ti >= TEAMS.length) continue;
        const bx = startX + c * (bw + gap),
          by2 = sy + r * (bh + gap);
        if (mx > bx && mx < bx + bw && my > by2 && my < by2 + bh) {
          this.state.favoriteTeamIdx = ti;
          break;
        }
      }
    if (mx > cx - 110 && mx < cx + 110 && my > CH - 58 && my < CH - 18) {
      this.state.phase = "tutorial";
    }
  }

  // ─── PHASE: TUTORIAL ─────────────────────────────────
  private doTutorial(dt: number) {
    this.state.phaseTimer += dt;
    if (this.keysJP.has("Enter") || this.keysJP.has(" "))
      this.state.phase = "main_menu";
  }
  private checkTutorialClick(mx: number, my: number) {
    const cx = CW / 2;
    if (mx > cx - 130 && mx < cx + 130 && my > CH - 58 && my < CH - 18)
      this.state.phase = "main_menu";
  }

  // ─── PHASE: MAIN MENU ────────────────────────────────
  private checkMainMenuClick(mx: number, my: number) {
    // Defensive: any time the user lands back at the main menu, clear the
    // franchise-active flag so an aborted franchise game (ESC out of match_prep)
    // doesn't intercept a subsequent Exhibition game's game_over screen.
    this.state.franchiseActiveGame = false;
    const cx = CW / 2,
      cy = CH / 2;
    const buttons: [string, string][] = [
      ["play_now", "Play Now"],
      ["franchise", "Franchise Mode"],
      ["career", "Career Mode"],
      ["customization", "Customization"],
      ["legends", "Gridiron Legends"],
      ["playoff", "Playoff Mode"],
      ["practice", "Practice"],
      ["settings", "Settings"],
    ];
    for (let i = 0; i < 8; i++) {
      const col = i < 4 ? 0 : 1,
        row = i % 4;
      // Match render-side stagger: ignore clicks on buttons not yet on-screen
      const btnT = clamp((this.menuIntroT - 0.4 - row * 0.08) / 0.35, 0, 1);
      if (btnT < 0.6) continue;
      const bx = col === 0 ? cx - 380 : cx + 20,
        by = cy - 140 + row * 72;
      if (mx > bx && mx < bx + 360 && my > by && my < by + 64) {
        const id = buttons[i][0];
        if (id === "play_now") {
          const s = this.state;
          // Seed match_prep with the user's favorite team as HOME
          // and a default CPU opponent — both indices + objects kept in sync
          s.selectedTeam1 = s.favoriteTeamIdx;
          s.selectedTeam2 = (s.favoriteTeamIdx + 8) % TEAMS.length;
          s.homeTeam = TEAMS[s.selectedTeam1]!;
          s.awayTeam = TEAMS[s.selectedTeam2]!;
          s.controlledTeam = "home";
          s.phase = "match_prep";
          this.menuAnimT = 0;
        } else if (id === "franchise") {
          this.enterFranchiseMode();
          this.menuAnimT = 0;
        } else if (id === "settings") {
          this.prevModalPhase = "main_menu";
          this.state.phase = "settings_menu";
          this.menuAnimT = 0;
        } else if (id === "practice") {
          this.state.phase = "practice_setup";
          this.menuAnimT = 0;
        } else if (id === "career") {
          this._careerSlots = loadCareerSlots();
          this.state.phase = "career_hub";
          this.menuAnimT = 0;
        } else if (id === "customization") {
          // Phase 1 of the customization suite — opens the editor hub.
          // The hub currently exposes one fully-functional tile (Edit
          // Players, which reuses the existing player_customize screen);
          // remaining tiles surface "Coming Soon" affordances so the
          // user can see the planned layout without dead clicks.
          this.state.phase = "customization_hub";
          this.menuAnimT = 0;
        } else {
          this.state.comingSoonText = buttons[i][1];
          this.state.phase = "coming_soon";
          this.menuAnimT = 0;
        }
        return;
      }
    }
    if (mx > cx + 260 && mx < cx + 390 && my > cy + 200 && my < cy + 228) {
      this.state.phase = "landing";
      this.state.guestMode = false;
      return;
    }
  }

  // ─── PHASE: PLAY NOW SUB ─────────────────────────────
  private checkPlayNowSubClick(mx: number, my: number) {
    const cx = CW / 2,
      cy = CH / 2;
    for (let i = 0; i < 4; i++) {
      const by = cy - 140 + i * 82;
      if (mx > cx - 280 && mx < cx + 280 && my > by && my < by + 72) {
        // All 4 options route to team_select; preload favorite team for logged-in users
        if (!this.state.guestMode)
          this.state.selectedTeam1 = this.state.favoriteTeamIdx;
        this.state.phase = "team_select";
        return;
      }
    }
    if (mx > cx - 80 && mx < cx + 80 && my > cy + 202 && my < cy + 232) {
      this.state.phase = "main_menu";
      return;
    }
  }

  // ─── PHASE: TEAM SELECT ──────────────────────────────
  private doTeamSelect(_dt: number) {
    const s = this.state;
    if (this.keysJP.has("ArrowLeft"))
      s.menuCursor = Math.max(0, s.menuCursor - 1);
    if (this.keysJP.has("ArrowRight"))
      s.menuCursor = Math.min(1, s.menuCursor + 1);
    if (s.menuCursor === 0) {
      if (this.keysJP.has("ArrowUp"))
        s.selectedTeam1 = (s.selectedTeam1 - 1 + TEAMS.length) % TEAMS.length;
      if (this.keysJP.has("ArrowDown"))
        s.selectedTeam1 = (s.selectedTeam1 + 1) % TEAMS.length;
    } else {
      if (this.keysJP.has("ArrowUp"))
        s.selectedTeam2 = (s.selectedTeam2 - 1 + TEAMS.length) % TEAMS.length;
      if (this.keysJP.has("ArrowDown"))
        s.selectedTeam2 = (s.selectedTeam2 + 1) % TEAMS.length;
    }
    if (this.keysJP.has("Enter") || this.keysJP.has(" ")) {
      s.homeTeam = TEAMS[s.selectedTeam1];
      s.awayTeam = TEAMS[s.selectedTeam2];
      if (s.homeTeam.city === "Denver" || s.awayTeam.city === "Denver")
        s.settings.weather = "Thin Air";
      s.phase = "match_prep";
    }
    if (this.keysJP.has("Escape")) s.phase = "play_now_sub";
  }
  private checkTeamSelectClick(mx: number, my: number) {
    const s = this.state;
    const cx = CW / 2;
    // BACK
    if (mx > 14 && mx < 102 && my > 13 && my < 40) { s.phase = "play_now_sub"; return; }
    // HOME / AWAY tabs
    const tabW = 130, tabH = 28, tabY = 12;
    if (my > tabY && my < tabY + tabH) {
      if (mx > cx - tabW - 4 && mx < cx - 4)  { s.menuCursor = 0; return; }
      if (mx > cx + 4 && mx < cx + tabW + 4)  { s.menuCursor = 1; return; }
    }
    // CONTINUE button
    if (mx > cx - 140 && mx < cx + 140 && my > CH - 46 && my < CH - 10) {
      s.homeTeam = TEAMS[s.selectedTeam1]; s.awayTeam = TEAMS[s.selectedTeam2];
      if (s.homeTeam.city === "Denver" || s.awayTeam.city === "Denver") s.settings.weather = "Thin Air";
      s.phase = "match_prep"; return;
    }
    const col = s.menuCursor;
    // Jersey cycle row
    const COLS = 8, ROWS = 4, TW = 110, TH = 74;
    const ox = (CW - COLS * TW) / 2;
    const oy = 58;
    const fy = oy + ROWS * TH + 4;
    const jy = fy + 42;
    if (my > jy && my < jy + 28) {
      const cur = col === 0 ? s.homeJersey : s.awayJersey;
      const ji = JERSEY_TYPES.indexOf(cur);
      if (mx > cx - 160 && mx < cx - 110) { // ◀
        const nj = JERSEY_TYPES[(ji - 1 + JERSEY_TYPES.length) % JERSEY_TYPES.length];
        if (col === 0) s.homeJersey = nj; else s.awayJersey = nj; return;
      }
      if (mx > cx + 110 && mx < cx + 160) { // ▶
        const nj = JERSEY_TYPES[(ji + 1) % JERSEY_TYPES.length];
        if (col === 0) s.homeJersey = nj; else s.awayJersey = nj; return;
      }
    }
    // 8×4 grid tile click — select team for active tab
    for (let i = 0; i < Math.min(32, TEAMS.length); i++) {
      const gc = i % COLS, gr = Math.floor(i / COLS);
      const sx = ox + gc * TW, sy = oy + gr * TH;
      if (mx > sx + 2 && mx < sx + TW - 2 && my > sy + 2 && my < sy + TH - 2) {
        if (col === 0) s.selectedTeam1 = i; else s.selectedTeam2 = i; return;
      }
    }
  }

  // ─── PHASE: MATCH PREP ───────────────────────────────
  private doMatchPrep(dt: number) {
    // Animate team-panel fades (0→1 over 0.25 s when a team is cycled)
    if (this._mpFadeLTimer > 0) {
      this._mpFadeLTimer = Math.max(0, this._mpFadeLTimer - dt);
      this._mpFadeL = 1 - this._mpFadeLTimer / 0.25;
    }
    if (this._mpFadeRTimer > 0) {
      this._mpFadeRTimer = Math.max(0, this._mpFadeRTimer - dt);
      this._mpFadeR = 1 - this._mpFadeRTimer / 0.25;
    }
    if (this.keysJP.has("Enter") || this.keysJP.has(" ")) this.startGame();
    if (this.keysJP.has("Escape")) this.state.phase = "team_select";
  }
  private checkMatchPrepClick(mx: number, my: number) {
    const s = this.state;
    const LP_W = 340, RP_X = CW - 340;
    const C_X = LP_W, C_W = RP_X - C_X;
    const HDR = 52, FTR = 52;
    const settY = HDR + 94;  // 146 — matches rMatchPrep layout
    const jerseyOrder: JerseyType[] = ["Home","Away","Alt","Throwback","Rivalry","Rush"];

    // ── Header ──
    if (mx > 14 && mx < 102 && my > 12 && my < 40) {
      // Practice / Franchise / Play Now back navigation
      if (s.practiceMode) { s.phase = "practice_setup"; return; }
      s.phase = s.franchiseActiveGame ? "franchise_hub" : "main_menu"; return;
    }
    if (mx > CW - 120 && mx < CW - 14 && my > 12 && my < 40) {
      this.prevModalPhase = "match_prep"; s.phase = "settings_menu"; return;
    }

    // ── Footer ──
    if (mx > CW / 2 - 155 && mx < CW / 2 + 155 && my > CH - FTR + 6 && my < CH - 6) {
      this.startGame(); return;
    }
    if (mx > 14 && mx < 124 && my > CH - FTR + 8 && my < CH - 8) {
      this.prevModalPhase = "match_prep"; s.phase = "sliders"; return;
    }
    if (mx > CW - 124 && mx < CW - 14 && my > CH - FTR + 8 && my < CH - 8) {
      this.prevModalPhase = "match_prep"; s.phase = "player_customize"; return;
    }

    // ── Team cycle arrows (Play Now only — disabled in franchise) ──
    if (!s.franchiseActiveGame) {
      // Away arrows (left panel, centered at x=170)
      if (mx > 140 && mx < 200 && my > HDR + 4 && my < HDR + 36) {
        const idx = TEAMS.findIndex(t => t.abbr === s.awayTeam.abbr);
        const ni = (idx - 1 + TEAMS.length) % TEAMS.length;
        s.awayTeam = TEAMS[ni]!; s.selectedTeam2 = ni;
        if (s.awayTeam.abbr === "DEN") s.settings.weather = "Thin Air";
        this._mpFadeL = 0; this._mpFadeLTimer = 0.25; return;
      }
      if (mx > 140 && mx < 200 && my > CH - FTR - 38 && my < CH - FTR - 6) {
        const idx = TEAMS.findIndex(t => t.abbr === s.awayTeam.abbr);
        const ni = (idx + 1) % TEAMS.length;
        s.awayTeam = TEAMS[ni]!; s.selectedTeam2 = ni;
        if (s.awayTeam.abbr === "DEN") s.settings.weather = "Thin Air";
        this._mpFadeL = 0; this._mpFadeLTimer = 0.25; return;
      }
      // Home arrows (right panel, centered at x=790)
      if (mx > RP_X + 148 && mx < RP_X + 192 && my > HDR + 4 && my < HDR + 36) {
        const idx = TEAMS.findIndex(t => t.abbr === s.homeTeam.abbr);
        const ni = (idx - 1 + TEAMS.length) % TEAMS.length;
        s.homeTeam = TEAMS[ni]!; s.selectedTeam1 = ni;
        if (s.homeTeam.abbr === "DEN") s.settings.weather = "Thin Air";
        this._mpFadeR = 0; this._mpFadeRTimer = 0.25; return;
      }
      if (mx > RP_X + 148 && mx < RP_X + 192 && my > CH - FTR - 38 && my < CH - FTR - 6) {
        const idx = TEAMS.findIndex(t => t.abbr === s.homeTeam.abbr);
        const ni = (idx + 1) % TEAMS.length;
        s.homeTeam = TEAMS[ni]!; s.selectedTeam1 = ni;
        if (s.homeTeam.abbr === "DEN") s.settings.weather = "Thin Air";
        this._mpFadeR = 0; this._mpFadeRTimer = 0.25; return;
      }
    }

    // ── Center settings (only handle clicks in center column) ──
    if (mx < C_X || mx > RP_X) return;
    const x0 = C_X + 8;
    const bwW = Math.floor((C_W - 16 - 3 * 4) / 4);   // weather btn width
    const bwT = Math.floor((C_W - 16 - 2 * 4) / 3);   // time btn width
    const bwD = Math.floor((C_W - 16 - 4 * 4) / 5);   // difficulty btn width

    // WEATHER (buttons at settY+8 .. settY+34)
    if (my > settY + 8 && my < settY + 34) {
      const opts = ["Clear","Rain","Snow","Thin Air"] as const;
      for (let i = 0; i < opts.length; i++) {
        if (mx < x0 + i * (bwW + 4) + bwW) { s.settings.weather = opts[i]; break; }
      }
      return;
    }
    // TIME (settY+46+8 .. settY+46+34)
    if (my > settY + 54 && my < settY + 80) {
      const opts = ["Day","Afternoon","Night"] as const;
      for (let i = 0; i < opts.length; i++) {
        if (mx < x0 + i * (bwT + 4) + bwT) { s.settings.timeOfDay = opts[i]; break; }
      }
      return;
    }
    // DIFFICULTY (settY+92+8 .. settY+92+34)
    if (my > settY + 100 && my < settY + 126) {
      for (let i = 0; i < 5; i++) {
        if (mx < x0 + i * (bwD + 4) + bwD) { s.selectedDifficulty = i; break; }
      }
      return;
    }
    // YOU CONTROL (settY+138+8 .. settY+138+38)
    if (my > settY + 146 && my < settY + 180) {
      const cBtnW = Math.floor((C_W - 20) / 2);
      if (mx < C_X + 8 + cBtnW) s.controlledTeam = "home"; else s.controlledTeam = "away";
      return;
    }
    // JERSEY AWAY (settY+188+8 .. settY+188+30)
    if (my > settY + 196 && my < settY + 218) {
      const cur = jerseyOrder.indexOf(s.awayJersey);
      if (mx < C_X + 24) s.awayJersey = jerseyOrder[(cur - 1 + jerseyOrder.length) % jerseyOrder.length];
      else s.awayJersey = jerseyOrder[(cur + 1) % jerseyOrder.length];
      return;
    }
    // JERSEY HOME (settY+188+8+26 = settY+222)
    if (my > settY + 222 && my < settY + 244) {
      const cur = jerseyOrder.indexOf(s.homeJersey);
      if (mx < C_X + 24) s.homeJersey = jerseyOrder[(cur - 1 + jerseyOrder.length) % jerseyOrder.length];
      else s.homeJersey = jerseyOrder[(cur + 1) % jerseyOrder.length];
      return;
    }
  }

  // ─── SETTINGS MENU ───────────────────────────────────
  private rSettingsMenu() {
    const ctx = this.ctx, s = this.state, cx = CW / 2;
    const grd = ctx.createLinearGradient(0, 0, 0, CH);
    grd.addColorStop(0, "#060b14"); grd.addColorStop(1, "#0a1525");
    ctx.fillStyle = grd; ctx.fillRect(0, 0, CW, CH);
    // Header
    ctx.fillStyle = "rgba(255,255,255,0.06)"; ctx.fillRect(0, 0, CW, 52);
    ctx.fillStyle = "#FFE500"; ctx.font = 'bold 22px "Arial Black",sans-serif';
    ctx.textAlign = "center"; ctx.fillText("SETTINGS", cx, 34);
    ctx.fillStyle = "rgba(255,255,255,0.14)"; ctx.beginPath();
    ctx.roundRect(14, 12, 88, 28, 5); ctx.fill();
    ctx.fillStyle = "#aac8ff"; ctx.font = 'bold 12px Arial'; ctx.fillText("\u25c4 BACK", 58, 30);

    const LX = 60, PW = cx - 80, RX = cx + 20;

    // ── Left column: Audio & Gameplay ──
    ctx.fillStyle = "#e8d06a"; ctx.font = 'bold 11px "Arial Black"';
    ctx.textAlign = "left"; ctx.fillText("AUDIO", LX, 72);

    // Commentary Volume slider (track y=96..106)
    ctx.fillStyle = "rgba(255,255,255,0.50)"; ctx.font = "11px Arial";
    ctx.fillText("Commentary Volume", LX, 92);
    const vol = s.sliders.commentaryVolume / 100;
    ctx.fillStyle = "rgba(255,255,255,0.08)"; ctx.beginPath();
    ctx.roundRect(LX, 96, PW, 10, 5); ctx.fill();
    ctx.fillStyle = "#FFE500"; ctx.beginPath();
    ctx.roundRect(LX, 96, PW * vol, 10, 5); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(LX + PW * vol, 101, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.40)"; ctx.font = "10px Arial";
    ctx.textAlign = "right"; ctx.fillText(`${Math.round(s.sliders.commentaryVolume)}%`, LX + PW, 92);
    ctx.textAlign = "left";

    // Commentary Enabled toggle (y=120..152)
    {
      const ty = 120, tw = PW, act = s.sliders.commentaryEnabled;
      ctx.fillStyle = act ? "rgba(60,200,100,0.18)" : "rgba(255,255,255,0.06)";
      ctx.beginPath(); ctx.roundRect(LX, ty, tw, 32, 6); ctx.fill();
      ctx.strokeStyle = act ? "rgba(60,200,100,0.45)" : "rgba(255,255,255,0.10)";
      ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.80)"; ctx.font = 'bold 11px Arial'; ctx.textAlign = "left";
      ctx.fillText("Commentary Enabled", LX + 10, ty + 20);
      const ppw = 38, pph = 18, ppy = ty + 7, ppx = LX + tw - 48;
      ctx.fillStyle = act ? "#40c870" : "rgba(255,255,255,0.15)"; ctx.beginPath();
      ctx.roundRect(ppx, ppy, ppw, pph, 9); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath();
      ctx.arc(act ? ppx + ppw - 9 : ppx + 9, ppy + 9, 7, 0, Math.PI * 2); ctx.fill();
    }

    ctx.fillStyle = "#e8d06a"; ctx.font = 'bold 11px "Arial Black"'; ctx.textAlign = "left";
    ctx.fillText("GAMEPLAY", LX, 172);

    // Default Difficulty (buttons y=196..222)
    ctx.fillStyle = "rgba(255,255,255,0.50)"; ctx.font = "11px Arial";
    ctx.fillText("Default Difficulty", LX, 192);
    const diffs = ["Rookie","Pro","All-Star","Champion","Hall of Fame"];
    const dbw = Math.floor((PW - 4 * 4) / 5);
    diffs.forEach((d, i) => {
      const bx = LX + i * (dbw + 4), act = s.selectedDifficulty === i;
      ctx.fillStyle = act ? "#FFE500" : "rgba(255,255,255,0.07)"; ctx.beginPath();
      ctx.roundRect(bx, 196, dbw, 26, 4); ctx.fill();
      ctx.strokeStyle = act ? "#FFE500" : "rgba(255,255,255,0.10)"; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = act ? "#000" : "rgba(255,255,255,0.55)";
      ctx.font = act ? 'bold 9px Arial' : '9px Arial'; ctx.textAlign = "center";
      ctx.fillText(d, bx + dbw / 2, 213);
    });
    ctx.textAlign = "left";

    // Game Speed slider (track y=248..258)
    ctx.fillStyle = "rgba(255,255,255,0.50)"; ctx.font = "11px Arial";
    ctx.fillText("Game Speed", LX, 244);
    const spd = s.sliders.speedThreshold / 100;
    ctx.fillStyle = "rgba(255,255,255,0.08)"; ctx.beginPath();
    ctx.roundRect(LX, 248, PW, 10, 5); ctx.fill();
    ctx.fillStyle = "#7abcff"; ctx.beginPath();
    ctx.roundRect(LX, 248, PW * spd, 10, 5); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(LX + PW * spd, 253, 7, 0, Math.PI * 2); ctx.fill();
    const spdLbl = spd < 0.35 ? "Slow" : spd < 0.65 ? "Normal" : spd < 0.85 ? "Fast" : "Blazing";
    ctx.fillStyle = "rgba(255,255,255,0.40)"; ctx.font = "10px Arial";
    ctx.textAlign = "right"; ctx.fillText(spdLbl, LX + PW, 244); ctx.textAlign = "left";

    // ── Right column: Advanced sliders + Controls reference ──
    ctx.fillStyle = "#e8d06a"; ctx.font = 'bold 11px "Arial Black"';
    ctx.fillText("ADVANCED SLIDERS", RX, 72);

    // AI Pass Rush slider (track y=96..106)
    ctx.fillStyle = "rgba(255,255,255,0.50)"; ctx.font = "11px Arial";
    ctx.fillText("AI Pass Rush Intensity", RX, 92);
    const aipr = s.sliders.aiPassRush / 100;
    ctx.fillStyle = "rgba(255,255,255,0.08)"; ctx.beginPath();
    ctx.roundRect(RX, 96, PW, 10, 5); ctx.fill();
    ctx.fillStyle = "#f08060"; ctx.beginPath();
    ctx.roundRect(RX, 96, PW * aipr, 10, 5); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(RX + PW * aipr, 101, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.40)"; ctx.font = "10px Arial";
    ctx.textAlign = "right"; ctx.fillText(`${Math.round(s.sliders.aiPassRush)}%`, RX + PW, 92); ctx.textAlign = "left";

    // QB Accuracy slider (track y=132..142)
    ctx.fillStyle = "rgba(255,255,255,0.50)"; ctx.font = "11px Arial";
    ctx.fillText("QB Accuracy", RX, 128);
    const qba = s.sliders.qbAccuracy / 100;
    ctx.fillStyle = "rgba(255,255,255,0.08)"; ctx.beginPath();
    ctx.roundRect(RX, 132, PW, 10, 5); ctx.fill();
    ctx.fillStyle = "#80d0ff"; ctx.beginPath();
    ctx.roundRect(RX, 132, PW * qba, 10, 5); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(RX + PW * qba, 137, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.40)"; ctx.font = "10px Arial";
    ctx.textAlign = "right"; ctx.fillText(`${Math.round(s.sliders.qbAccuracy)}%`, RX + PW, 128); ctx.textAlign = "left";

    // Controls reference box (y=172..302)
    ctx.fillStyle = "#e8d06a"; ctx.font = 'bold 11px "Arial Black"';
    ctx.fillText("CONTROLS REFERENCE", RX, 172);
    ctx.fillStyle = "rgba(255,255,255,0.05)"; ctx.beginPath();
    ctx.roundRect(RX, 180, PW, 130, 8); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.08)"; ctx.lineWidth = 1; ctx.stroke();
    const hints = [
      "B key \u2014 Box Score overlay during game",
      "Tab \u2014 Switch controlled player",
      "Shift \u2014 Sprint mode",
      "Esc \u2014 Pause game",
      "Mouse LMB \u2014 Pass aiming arc",
    ];
    ctx.font = "11px Arial"; ctx.fillStyle = "rgba(255,255,255,0.55)";
    hints.forEach((h, i) => ctx.fillText("\u2022 " + h, RX + 12, 200 + i * 20));

    // ── Left column: On-Screen Keyboard mode (y=320..352) ──
    {
      const ty = 320, tw = PW, mode = s.sliders.onScreenKeyboard;
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.beginPath(); ctx.roundRect(LX, ty, tw, 32, 6); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.10)"; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.80)"; ctx.font = 'bold 11px Arial'; ctx.textAlign = "left";
      ctx.fillText("On-Screen Keyboard", LX + 10, ty + 14);
      ctx.font = "10px Arial"; ctx.fillStyle = "rgba(255,255,255,0.40)";
      ctx.fillText("Show retro keyboard during text entry", LX + 10, ty + 26);
      const bw = 64, bh = 22, bx = LX + tw - bw - 8, by = ty + 5;
      ctx.fillStyle = mode === 'on' ? "#40c870" : mode === 'off' ? "rgba(255,255,255,0.18)" : "#FFE500";
      ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 5); ctx.fill();
      ctx.fillStyle = mode === 'auto' ? "#000" : "#fff"; ctx.font = 'bold 11px "Arial Black"'; ctx.textAlign = "center";
      ctx.fillText(mode.toUpperCase(), bx + bw / 2, by + 16); ctx.textAlign = "left";
    }

    // ── Left column: Referee Gender cycle (y=360..392) ──
    {
      const ty = 360, tw = PW, gender = s.sliders.refereeGender ?? 'random';
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.beginPath(); ctx.roundRect(LX, ty, tw, 32, 6); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.10)"; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.80)"; ctx.font = 'bold 11px Arial'; ctx.textAlign = "left";
      ctx.fillText("Referees", LX + 10, ty + 14);
      ctx.font = "10px Arial"; ctx.fillStyle = "rgba(255,255,255,0.40)";
      ctx.fillText("On-field officials gender", LX + 10, ty + 26);
      const bw = 84, bh = 22, bx = LX + tw - bw - 8, by = ty + 5;
      const label = gender === 'random' ? 'RANDOM' : gender === 'male' ? 'MALE' : 'FEMALE';
      ctx.fillStyle = gender === 'female' ? "#e85a9e" : gender === 'male' ? "#3a8fff" : "#FFE500";
      ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 5); ctx.fill();
      ctx.fillStyle = gender === 'random' ? "#000" : "#fff"; ctx.font = 'bold 11px "Arial Black"'; ctx.textAlign = "center";
      ctx.fillText(label, bx + bw / 2, by + 16); ctx.textAlign = "left";
    }

    // ── Left column: Auto Trade toggle (y=400..432) ──
    {
      const ty = 400, tw = PW, act = s.sliders.autoTrade;
      ctx.fillStyle = act ? "rgba(40,160,80,0.18)" : "rgba(255,255,255,0.06)";
      ctx.beginPath(); ctx.roundRect(LX, ty, tw, 32, 6); ctx.fill();
      ctx.strokeStyle = act ? "rgba(40,160,80,0.50)" : "rgba(255,255,255,0.10)";
      ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.80)"; ctx.font = 'bold 11px Arial'; ctx.textAlign = "left";
      ctx.fillText("Auto Trade", LX + 10, ty + 14);
      ctx.font = "10px Arial"; ctx.fillStyle = "rgba(255,255,255,0.40)";
      ctx.fillText("CPU trade offers auto-resolve each week", LX + 10, ty + 26);
      const ppw = 38, pph = 18, ppy = ty + 7, ppx = LX + tw - 48;
      ctx.fillStyle = act ? "#28a050" : "rgba(255,255,255,0.15)"; ctx.beginPath();
      ctx.roundRect(ppx, ppy, ppw, pph, 9); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath();
      ctx.arc(act ? ppx + ppw - 9 : ppx + 9, ppy + 9, 7, 0, Math.PI * 2); ctx.fill();
    }

    // ── Left column: Hot Seat Mode toggle (y=280..312) ──
    {
      const ty = 280, tw = PW, act = s.sliders.hotSeatMode;
      ctx.fillStyle = act ? "rgba(220,60,40,0.18)" : "rgba(255,255,255,0.06)";
      ctx.beginPath(); ctx.roundRect(LX, ty, tw, 32, 6); ctx.fill();
      ctx.strokeStyle = act ? "rgba(220,60,40,0.50)" : "rgba(255,255,255,0.10)";
      ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.80)"; ctx.font = 'bold 11px Arial'; ctx.textAlign = "left";
      ctx.fillText("Hot Seat Mode", LX + 10, ty + 14);
      ctx.font = "10px Arial"; ctx.fillStyle = "rgba(255,255,255,0.40)";
      ctx.fillText("Fired if franchise record falls below .350", LX + 10, ty + 26);
      const ppw = 38, pph = 18, ppy = ty + 7, ppx = LX + tw - 48;
      ctx.fillStyle = act ? "#e03030" : "rgba(255,255,255,0.15)"; ctx.beginPath();
      ctx.roundRect(ppx, ppy, ppw, pph, 9); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath();
      ctx.arc(act ? ppx + ppw - 9 : ppx + 9, ppy + 9, 7, 0, Math.PI * 2); ctx.fill();
    }

    ctx.font = "11px Arial"; ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.textAlign = "center"; ctx.fillText("Click sliders to set value  \u00b7  Esc to close", cx, CH - 16);
    ctx.textAlign = "left";
  }

  private checkSettingsMenuClick(mx: number, my: number) {
    const s = this.state;
    const LX = 60, PW = CW / 2 - 80, RX = CW / 2 + 20;

    // BACK button — restore the exact phase the user was on (any menu phase)
    // and re-focus the text field that was active before Settings was opened.
    if (mx > 14 && mx < 102 && my > 12 && my < 40) {
      s.phase = (this.prevModalPhase as GamePhase) || "main_menu";
      if (this.prevActiveTextField) {
        s.activeTextField = this.prevActiveTextField;
        this.prevActiveTextField = '';
      }
      return;
    }
    // Commentary Volume (track y=96..106)
    if (my > 88 && my < 114 && mx >= LX && mx <= LX + PW) {
      s.sliders.commentaryVolume = Math.max(0, Math.min(100, Math.round(((mx - LX) / PW) * 100)));
      return;
    }
    // Commentary Enabled toggle (y=120..152)
    if (my > 120 && my < 152 && mx >= LX && mx <= LX + PW) {
      s.sliders.commentaryEnabled = !s.sliders.commentaryEnabled; return;
    }
    // Difficulty (buttons y=196..222)
    if (my > 196 && my < 222 && mx >= LX && mx < LX + PW) {
      const dbw = Math.floor((PW - 4 * 4) / 5);
      for (let i = 0; i < 5; i++) {
        if (mx < LX + i * (dbw + 4) + dbw) { s.selectedDifficulty = i; break; }
      }
      return;
    }
    // Game Speed (track y=248..258)
    if (my > 240 && my < 264 && mx >= LX && mx <= LX + PW) {
      s.sliders.speedThreshold = Math.max(0, Math.min(100, Math.round(((mx - LX) / PW) * 100)));
      return;
    }
    // AI Pass Rush (right, track y=96..106)
    if (my > 88 && my < 114 && mx >= RX && mx <= RX + PW) {
      s.sliders.aiPassRush = Math.max(0, Math.min(100, Math.round(((mx - RX) / PW) * 100)));
      return;
    }
    // QB Accuracy (right, track y=132..142)
    if (my > 124 && my < 148 && mx >= RX && mx <= RX + PW) {
      s.sliders.qbAccuracy = Math.max(0, Math.min(100, Math.round(((mx - RX) / PW) * 100)));
      return;
    }
    // Hot Seat Mode toggle (left, y=280..312)
    if (my > 280 && my < 312 && mx >= LX && mx <= LX + PW) {
      s.sliders.hotSeatMode = !s.sliders.hotSeatMode; return;
    }
    // On-Screen Keyboard cycle (left, y=320..352)
    if (my > 320 && my < 352 && mx >= LX && mx <= LX + PW) {
      const order: ('auto'|'on'|'off')[] = ['auto', 'on', 'off'];
      const i = order.indexOf(s.sliders.onScreenKeyboard);
      s.sliders.onScreenKeyboard = order[(i + 1) % 3]!;
      return;
    }
    // Referee Gender cycle (left, y=360..392) — cycles random → male → female
    if (my > 360 && my < 392 && mx >= LX && mx <= LX + PW) {
      const order: ('random'|'male'|'female')[] = ['random', 'male', 'female'];
      const cur = s.sliders.refereeGender ?? 'random';
      const i = order.indexOf(cur);
      s.sliders.refereeGender = order[(i + 1) % 3]!;
      // Re-spawn refs so the change is visible immediately during the next play
      this.refs = [];
      return;
    }
    // Auto Trade toggle (left, y=400..432)
    if (my > 400 && my < 432 && mx >= LX && mx <= LX + PW) {
      s.sliders.autoTrade = !s.sliders.autoTrade;
      return;
    }
  }

  // ─── PHASE: SLIDERS ──────────────────────────────────
  private checkSlidersClick(mx: number, my: number) {
    const cx = CW / 2,
      cy = CH / 2;
    // Back button
    if (mx > cx - 100 && mx < cx + 100 && my > CH - 60 && my < CH - 20) {
      this.state.phase = this.prevModalPhase;
      return;
    }
    // Commentary toggle (shifted up to cy+130)
    if (mx > cx - 60 && mx < cx + 60 && my > cy + 130 && my < cy + 162) {
      this.state.sliders.commentaryEnabled =
        !this.state.sliders.commentaryEnabled;
      return;
    }
    // Controls overlay toggle (at cy+178)
    if (mx > cx - 60 && mx < cx + 60 && my > cy + 178 && my < cy + 210) {
      this.toggleShowControls();
      return;
    }
    // Check slider bars
    for (const sl of this.SLIDERS) {
      const by = cy + sl.y,
        bx0 = cx - 190,
        bx1 = cx + 190;
      if (my > by + 8 && my < by + 32 && mx > bx0 - 10 && mx < bx1 + 10) {
        this.activeSlider = sl.key;
        this.applySliderValue(sl.key, mx);
        return;
      }
    }
  }

  // ─── PHASE: PLAYER CUSTOMIZE ─────────────────────────
  private checkCustomizeClick(mx: number, my: number) {
    const cx = CW / 2;
    const team = this.getCustomizeTeam();

    // BACK button
    if (mx > cx - 270 && mx < cx - 90 && my > CH - 58 && my < CH - 20) {
      this.state.phase = this.prevModalPhase;
      return;
    }
    // RESET TEAM button
    if (mx > cx + 90 && mx < cx + 270 && my > CH - 58 && my < CH - 20) {
      delete this.playerEdits[team.abbr];
      this.savePlayerEdits();
      return;
    }

    // POSITION TABS
    const tabs: PlayerRole[] = ["QB", "RB", "WR", "TE", "LB", "CB", "S"];
    const tw = 64, gap = 6;
    const totalW = tabs.length * tw + (tabs.length - 1) * gap;
    const x0 = cx - totalW / 2;
    for (let i = 0; i < tabs.length; i++) {
      const tx = x0 + i * (tw + gap);
      if (mx > tx && mx < tx + tw && my > 108 && my < 134) {
        this.customizePosTab = tabs[i];
        return;
      }
    }

    // PLAYER ROWS — style buttons
    const role = this.customizePosTab;
    const roster = team.roster?.[role] ?? [];
    const styles: (PlayerStyle | "Default")[] =
      ["Default", "Cannon Arm", "Scrambler", "Tank"];
    roster.slice(0, 5).forEach((rp, i) => {
      const ry = 158 + i * 56;
      styles.forEach((st, j) => {
        const bw = 86, bx = cx + 0 + j * (bw + 4);
        if (mx > bx && mx < bx + bw && my > ry + 8 && my < ry + 42) {
          if (st === "Default") {
            // Clear the per-player override at (team, role, num)
            const teamMap = this.playerEdits[team.abbr];
            const roleMap = teamMap?.[role];
            if (roleMap) {
              delete roleMap[rp.num];
              if (Object.keys(roleMap).length === 0) delete teamMap[role];
              if (teamMap && Object.keys(teamMap).length === 0)
                delete this.playerEdits[team.abbr];
            }
          } else {
            if (!this.playerEdits[team.abbr]) this.playerEdits[team.abbr] = {};
            if (!this.playerEdits[team.abbr][role]) this.playerEdits[team.abbr][role] = {};
            this.playerEdits[team.abbr][role][rp.num] = st;
          }
          this.savePlayerEdits();
        }
      });
    });
  }

  // ─── PHASE: COMMENTARY ───────────────────────────────
  private doCommentary(dt: number) {
    const s = this.state;
    s.phaseTimer += dt;
    s.commentaryStep = Math.min(Math.floor(s.phaseTimer / 1.4), 3);
    if (
      s.phaseTimer > 6.0 ||
      this.keysJP.has(" ") ||
      this.keysJP.has("Enter")
    ) {
      s.phase = "broadcast_intro";
      s.phaseTimer = 0;
      s.broadcastScene = 0;
    }
  }

  // ─── PHASE: HUDDLE ───────────────────────────────────
  private doHuddle(dt: number) {
    const s = this.state;
    s.phaseTimer += dt;
    const userOnOffense = s.possession === s.controlledTeam;
    if (userOnOffense) {
      if (this.keysJP.has(" ") || this.keysJP.has("Enter")) {
        s.phase = "pre_snap";
        s.phaseTimer = 0;
        return;
      }
      if (s.phaseTimer > 1.2) {
        s.phase = "pre_snap";
        s.phaseTimer = 0;
      }
    } else {
      if (s.phaseTimer > 0.5) {
        s.phase = "pre_snap";
        s.phaseTimer = 0;
      }
    }
  }

  // ─── PHASE: COIN TOSS ────────────────────────────────
  private doCoinToss(dt: number) {
    const s = this.state;
    // Phase A: waiting for user to call heads or tails — no timer advance
    if (!s.coinTossUserPick) return;

    s.phaseTimer += dt;

    // Phase B: coin flipping — resolve winner after 1.2 s
    if (s.phaseTimer > 1.2 && !s.coinTossWinner) {
      const result = Math.random() < 0.5 ? "heads" : "tails";
      const userWon = result === s.coinTossUserPick;
      s.coinTossWinner = userWon
        ? s.controlledTeam
        : s.controlledTeam === "home"
          ? "away"
          : "home";
      if (!userWon) {
        // CPU always elects to receive
        s.coinTossElect = "receive";
        s.possession = s.coinTossWinner;
        s.kickingTeam = s.coinTossWinner === "home" ? "away" : "home";
      }
    }

    // Phase D: election resolved — advance on Space/Enter or after 6 s
    if (
      s.coinTossWinner &&
      s.coinTossElect &&
      (s.phaseTimer > 6.0 ||
        this.keysJP.has(" ") ||
        this.keysJP.has("Enter"))
    ) {
      s.phase = "kickoff";
      s.phaseTimer = 0;
    }
  }

  // ─── PHASE: KICKOFF ──────────────────────────────────
  private doKickoff(dt: number) {
    this.state.phaseTimer += dt;
    if (
      this.state.phaseTimer > 3.5 ||
      this.keysJP.has(" ") ||
      this.keysJP.has("Enter")
    )
      this.endKickoff();
  }
  private endKickoff() {
    const s = this.state;
    // Vary the return starting position: short kick 25-35, deep kick 15-25
    const deepKick = Math.random() < 0.45;
    const returnYards = deepKick
      ? 15 + Math.floor(Math.random() * 11)   // 15–25 (touchback territory)
      : 25 + Math.floor(Math.random() * 11);   // 25–35 (normal return)
    s.fieldPosition = returnYards;
    s.down = 1;
    s.distance = 10;
    s.firstDownMarker = returnYards + 10;
    s.phase = "play_call";
    s.phaseTimer = 0;
    this.players = [];
  }

  // ─── PAUSE ───────────────────────────────────────────
  private togglePause() {
    const s = this.state;
    if (s.phase === "pause") s.phase = s.pausePrevPhase;
    else {
      s.pausePrevPhase = s.phase;
      s.phase = "pause";
    }
  }
  private checkPauseClick(mx: number, my: number) {
    const cx = CW / 2,
      cy = CH / 2;
    if (mx > cx - 100 && mx < cx + 100 && my > cy - 50 && my < cy - 12) {
      this.togglePause();
      return;
    }
    if (mx > cx - 100 && mx < cx + 100 && my > cy + 4 && my < cy + 42) {
      this.startGame();
      return;
    }
    if (mx > cx - 100 && mx < cx + 100 && my > cy + 54 && my < cy + 92) {
      this.initState();
      return;
    }
    // Controls toggle
    if (mx > cx - 100 && mx < cx + 100 && my > cy + 108 && my < cy + 146) {
      this.toggleShowControls();
      return;
    }
  }

  // ─── PHASE: PLAY CALL ────────────────────────────────
  private doPlayCall(_dt: number) {
    const s = this.state,
      userOnOffense = s.possession === s.controlledTeam;
    if (userOnOffense) {
      const g = this.playCallGeom();
      const tabPlays = this.playsForTab(s.playCallTab);
      const maxScroll = Math.max(0, tabPlays.length - g.VISIBLE);
      // Local index of currently selected play within the visible tab
      let localIdx = tabPlays.findIndex(p => p === s.selectedPlay);
      if (localIdx < 0) localIdx = s.playbookScrollOffset; // default to first visible

      // 1–9: jump to nth play in the visible window
      for (let i = 1; i <= 9; i++) {
        if (this.keysJP.has(String(i))) {
          const tIdx = s.playbookScrollOffset + (i - 1);
          if (tIdx < tabPlays.length) localIdx = tIdx;
        }
      }
      // ArrowUp / ArrowDown: navigate within tab, scrolling viewport if needed
      if (this.keysJP.has("ArrowUp") && localIdx > 0) {
        localIdx--;
        if (localIdx < s.playbookScrollOffset) s.playbookScrollOffset = localIdx;
      }
      if (this.keysJP.has("ArrowDown") && localIdx < tabPlays.length - 1) {
        localIdx++;
        if (localIdx >= s.playbookScrollOffset + g.VISIBLE)
          s.playbookScrollOffset = Math.min(maxScroll, s.playbookScrollOffset + 1);
      }
      // ArrowLeft / ArrowRight: cycle tabs
      if (this.keysJP.has("ArrowLeft") || this.keysJP.has("ArrowRight")) {
        const dir = this.keysJP.has("ArrowLeft") ? -1 : 1;
        const ci = g.tabIds.indexOf(s.playCallTab);
        s.playCallTab = g.tabIds[(ci + dir + g.tabIds.length) % g.tabIds.length]!;
        s.playbookScrollOffset = 0;
        localIdx = 0;
      }
      // Sync menuCursor + selectedPlay from tab-local index
      const selPlay = tabPlays[localIdx];
      if (selPlay) {
        s.selectedPlay = selPlay;
        s.menuCursor = PLAYS.indexOf(selPlay);
      }
      // Enter / Space: confirm selected play
      if (this.keysJP.has("Enter") || this.keysJP.has(" ")) {
        if (s.selectedPlay) {
          this.pushPlayToRecent(s.selectedPlay.id);
          this.setupPlay();
        }
      }
    } else {
      // 4th down — CPU decides to punt/FG or go for it (coach-aware)
      if (s.down === 4 && !s.selectedPlay) {
        const isDenver =
          s.homeTeam.city === "Denver" || s.awayTeam.city === "Denver";
        const fgRange = isDenver ? 50 : 57;
        const offTeam = s.possession === "home" ? s.homeTeam : s.awayTeam;
        const oCoach = ROSTER_DB_2026[offTeam.abbr]?.coaching;
        const aggr = oCoach?.fourthDownAggression ?? 70; // 0-100, default league-avg
        // Score / clock context — desperate teams go for it more, leading teams kick
        const ourScore = s.possession === "home" ? s.homeScore : s.awayScore;
        const oppScore = s.possession === "home" ? s.awayScore : s.homeScore;
        const diff = ourScore - oppScore;
        const lateGame = s.quarter >= 4;
        // 4th Down Decision Formula (spec):
        // Score = (WinProbGain×0.5) + (CoachAggression×0.2) + (FieldPosFactor×0.2) − (TurnoverRisk×0.3)
        // Score > ~0.5 → go for it
        const winProbGain = clamp(
          (s.fieldPosition / 100) *
          Math.max(0, 1 - s.distance / 15) *
          (lateGame && diff <= -7 ? 1.4 : 1.0),   // desperation multiplier
          0, 1
        );
        const fieldPosFactor = s.fieldPosition / 100;
        const turnoverRisk   = clamp(s.distance / 12, 0, 1);
        const situMod        = (lateGame && diff >= 7) ? -0.25 : 0; // protecting lead → kick
        const fourthScore =
          winProbGain * 0.5 +
          (aggr / 100) * 0.2 +
          fieldPosFactor * 0.2 -
          turnoverRisk * 0.3 +
          situMod;
        // Small noise keeps it unpredictable (±4%)
        const goChance = clamp(fourthScore + (Math.random() - 0.5) * 0.08, 0.03, 0.97);
        // Single roll. If we don't "go", deterministically pick FG vs punt:
        //   - FG if in FG range
        //   - else punt if not in opponent territory deep enough (< own 45 = fieldPos < 55)
        //   - else (fieldPos 55..fgRange-1, "no-man's land") go for it anyway —
        //     too far to FG, too close to punt usefully.
        const inFGRange = s.fieldPosition >= fgRange;
        const tooDeepToPunt = s.fieldPosition >= 55;
        const goRoll = Math.random();
        if (goRoll > goChance) {
          if (inFGRange) {
            this.doCPUFG();
            return;
          } else if (!tooDeepToPunt) {
            this.doCPUPunt();
            return;
          }
          // no-man's land → fall through and go for it
        }
        // else go for it — fall through to play selection
      }
      for (let i = 1; i <= DEF_PLAYS.length; i++)
        if (this.keysJP.has(String(i))) {
          s.menuCursor = i - 1;
          s.selectedDefPlay = DEF_PLAYS[i - 1];
        }
      if (this.keysJP.has("ArrowUp"))
        s.menuCursor = Math.max(0, s.menuCursor - 1);
      if (this.keysJP.has("ArrowDown"))
        s.menuCursor = Math.min(DEF_PLAYS.length - 1, s.menuCursor + 1);
      s.selectedDefPlay = DEF_PLAYS[s.menuCursor];
      if (!s.selectedPlay) s.selectedPlay = this.selectCPUPlay();
      if (this.keysJP.has("Enter") || this.keysJP.has(" ")) {
        if (s.selectedDefPlay) this.setupPlay();
      }
    }
  }
  // ─── Playbook tab helpers ─────────────────────────────
  private static PLAYBOOK_PREFS_KEY = 'gridiron_playbook_prefs_v1';

  private playsForTab(tab: PlayTab): Play[] {
    const s = this.state;
    if (tab === 'favorites') return PLAYS.filter(p => s.playbookFavorites.includes(p.id));
    if (tab === 'recent') {
      return s.playbookRecent
        .map(id => PLAYS.find(p => p.id === id))
        .filter((p): p is Play => p != null);
    }
    if (tab === 'run') return PLAYS.filter(p => p.category === 'run_inside' || p.category === 'run_outside');
    return PLAYS.filter(p => p.category === tab);
  }

  private loadPlaybookPrefs() {
    try {
      const raw = typeof localStorage !== 'undefined'
        ? localStorage.getItem(GameEngine.PLAYBOOK_PREFS_KEY) : null;
      if (!raw) return;
      const data = JSON.parse(raw);
      const validIds = new Set(PLAYS.map(p => p.id));
      if (Array.isArray(data.favorites)) {
        this.state.playbookFavorites = data.favorites.filter((id: string) => validIds.has(id as PlayId));
      }
      if (Array.isArray(data.recent)) {
        this.state.playbookRecent = data.recent
          .filter((id: string) => validIds.has(id as PlayId))
          .slice(0, 10);
      }
    } catch { /* ignore corrupt localStorage */ }
  }

  private savePlaybookPrefs() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(GameEngine.PLAYBOOK_PREFS_KEY, JSON.stringify({
          favorites: this.state.playbookFavorites,
          recent: this.state.playbookRecent,
        }));
      }
    } catch { /* ignore quota errors */ }
  }

  private togglePlayFavorite(id: PlayId) {
    const fav = this.state.playbookFavorites;
    const idx = fav.indexOf(id);
    if (idx >= 0) fav.splice(idx, 1);
    else fav.push(id);
    this.savePlaybookPrefs();
  }

  private pushPlayToRecent(id: PlayId) {
    const recent = this.state.playbookRecent;
    const idx = recent.indexOf(id);
    if (idx >= 0) recent.splice(idx, 1);
    recent.unshift(id);
    if (recent.length > 10) recent.length = 10;
    this.savePlaybookPrefs();
  }

  /** Geometry shared between rPlayCall and checkPlayCallClick. */
  private playCallGeom() {
    const cx = CW / 2, cy = CH / 2;
    const s = this.state;
    const userOnOffense = s.possession === s.controlledTeam;
    const panW = 580;
    const panH = userOnOffense && s.down === 4 ? 332 : 318;
    const panX = cx - panW / 2;
    const panY = cy - 142;
    const tabY = panY + 36, tabW = 65, tabH = 22, tabGap = 4;
    const tabIds: PlayTab[] = ['run', 'short_pass', 'medium_pass', 'deep_pass', 'screen', 'option', 'favorites', 'recent'];
    const tabsTotalW = tabIds.length * tabW + (tabIds.length - 1) * tabGap;
    const tabsX0 = cx - tabsTotalW / 2;
    const ROW_H = 46, VISIBLE = 4;
    const listX = panX + 12;
    const listY = tabY + tabH + 12;
    const listW = 248;
    const listH = VISIBLE * ROW_H;
    const diagX = listX + listW + 12;
    const diagW = panW - 24 - listW - 12;
    return {
      cx, cy, panX, panY, panW, panH,
      tabIds, tabY, tabW, tabH, tabGap, tabsX0,
      ROW_H, VISIBLE, listX, listY, listW, listH,
      diagX, diagY: listY, diagW, diagH: listH,
    };
  }

  private checkPlayCallClick(mx: number, my: number) {
    const s = this.state;
    const userOnOffense = s.possession === s.controlledTeam;
    const g = this.playCallGeom();

    if (userOnOffense) {
      // ── 4th-down kick buttons (above hint line) ──
      if (s.down === 4) {
        const btnY = g.listY + g.listH + 18;
        if (mx > g.cx - 220 && mx < g.cx - 30 && my > btnY && my < btnY + 32) {
          s.kickMeterType = "punt"; s.kickMeterPhase = 0;
          s.kickMeterAccuracy = 50; s.kickMeterPower = 0;
          this.kickMeterNeedle = 50; this.kickMeterFill = 0; this.kickMeterDir = 1;
          s.phase = "kick_meter"; s.phaseTimer = 0;
          this.players = []; return;
        }
        const isDenver = s.homeTeam.city === "Denver" || s.awayTeam.city === "Denver";
        if (s.fieldPosition >= (isDenver ? 50 : 57) &&
            mx > g.cx + 30 && mx < g.cx + 220 && my > btnY && my < btnY + 32) {
          s.kickMeterType = "fg"; s.kickMeterPhase = 0;
          s.kickMeterAccuracy = 50; s.kickMeterPower = 0;
          this.kickMeterNeedle = 50; this.kickMeterFill = 0; this.kickMeterDir = 1;
          s.phase = "kick_meter"; s.phaseTimer = 0;
          this.players = []; return;
        }
      }

      // ── Tab strip ──
      for (let i = 0; i < g.tabIds.length; i++) {
        const tx = g.tabsX0 + i * (g.tabW + g.tabGap);
        if (mx >= tx && mx <= tx + g.tabW && my >= g.tabY && my <= g.tabY + g.tabH) {
          s.playCallTab = g.tabIds[i]!;
          s.playbookScrollOffset = 0;
          return;
        }
      }

      const tabPlays = this.playsForTab(s.playCallTab);
      const maxScroll = Math.max(0, tabPlays.length - g.VISIBLE);

      // ── Scroll arrows ──
      if (maxScroll > 0) {
        const arrW = 22, arrH = 18;
        const arrX = g.listX + g.listW - arrW - 4;
        const upY = g.listY + 4;
        const downY = g.listY + g.listH - arrH - 4;
        if (mx >= arrX && mx <= arrX + arrW) {
          if (my >= upY && my <= upY + arrH) {
            if (s.playbookScrollOffset > 0) s.playbookScrollOffset--;
            return; // always consume — never fall through to row selection
          }
          if (my >= downY && my <= downY + arrH) {
            if (s.playbookScrollOffset < maxScroll) s.playbookScrollOffset++;
            return; // always consume
          }
          return; // clicked arrow column but between arrows — still consume
        }
      }

      // ── Play row click (with star toggle on left edge) ──
      const startIdx = s.playbookScrollOffset;
      const endIdx = Math.min(tabPlays.length, startIdx + g.VISIBLE);
      for (let i = startIdx; i < endIdx; i++) {
        const pl = tabPlays[i]!;
        const rowY = g.listY + (i - startIdx) * g.ROW_H;
        if (my >= rowY && my <= rowY + g.ROW_H - 4 && mx >= g.listX && mx <= g.listX + g.listW) {
          // Star hit-zone: leftmost ~24px
          if (mx <= g.listX + 24) {
            this.togglePlayFavorite(pl.id);
            return;
          }
          const idx = PLAYS.indexOf(pl);
          s.menuCursor = idx;
          s.selectedPlay = pl;
          this.pushPlayToRecent(pl.id);
          this.setupPlay();
          return;
        }
      }
    } else {
      // ── Defense: vertical list of 8 plays ──
      for (let i = 0; i < DEF_PLAYS.length; i++) {
        const by = g.panY + 54 + i * 32;
        if (my > by && my < by + 28 && mx > g.panX + 22 && mx < g.panX + g.panW - 22) {
          s.menuCursor = i;
          s.selectedDefPlay = DEF_PLAYS[i];
          if (!s.selectedPlay) s.selectedPlay = this.selectCPUPlay();
          this.setupPlay();
          return;
        }
      }
    }
  }

  // ─── PHASE: PRE-SNAP ─────────────────────────────────
  private doPreSnap(dt: number) {
    const s = this.state;
    s.phaseTimer += dt;
    // Tick the visible play clock down between snaps.
    s.playClock = Math.max(0, s.playClock - dt);
    const userOnOffense = s.possession === s.controlledTeam;
    if (userOnOffense) {
      // Manual snap (still supported for keyboard players)
      if (this.keysJP.has(" ") || this.keysJP.has("Enter")) {
        this.snapBall();
        return;
      }
      // Hold-to-aim: instantly snap into pass_mode if user is already aiming
      if (this.mouse.down) {
        this.snapBall();
        s.phase = "pass_mode";
        s.passAimTimer = 0;
        return;
      }
      // Mobile-friendly auto-snap: after picking a play in the playbook the
      // ball hikes itself ~0.6s later so a single tap = play started.
      if (s.phaseTimer > 0.6) {
        this.snapBall();
        return;
      }
      // Delay of game — the auto-snap should always beat the play clock,
      // but if a paused/stalled state somehow lets the clock hit 0, flag it.
      if (s.playClock <= 0 && !s.delayOfGameFlag) {
        s.delayOfGameFlag = true;
        s.penaltyFlag = true;
        this.throwFlagFromNearestRef();
        this.showCommentary("🟡 DELAY OF GAME — 5 yard penalty");
        s.distance += 5;
        s.playClock = 25;
      }
    } else {
      if (s.phaseTimer > 2.0) this.snapBall();
    }
  }
  private snapBall() {
    const play = this.state.selectedPlay!,
      QB = this.players.find((p) => p.role === "QB")!,
      RB = this.players.find((p) => p.role === "RB")!;
    const userOnOffense = this.state.possession === this.state.controlledTeam;
    if (play.isRun) {
      QB.isCarrier = false;
      QB.isUserControlled = false;
      RB.isCarrier = true;
      RB.routeActive = false;
      if (userOnOffense) RB.isUserControlled = true;
      this.ball.carrier = RB;
    }
    this.state.phase = "live";
    this.state.phaseTimer = 0;
  }

  // ─── PHASE: LIVE ─────────────────────────────────────
  private doLive(dt: number) {
    const s = this.state;
    s.phaseTimer += dt;
    const userOnOffense = s.possession === s.controlledTeam;
    const carrier = this.players.find((p) => p.isCarrier && !p.isTackled);
    if (carrier) {
      if (userOnOffense) {
        this.applyInput(carrier, dt);
        this.doCarrierMoves(carrier, dt);
      } else this.doOffenseAI(dt);
      this.ball.x = carrier.x;
      this.ball.y = carrier.y;
    }
    if (!userOnOffense) {
      const ud = this.players.find(
        (p) => p.isUserControlled && !p.isOffense && !p.isTackled,
      );
      if (ud) this.applyInput(ud, dt);
    }
    // Stamina recovery for user-controlled non-sprinting
    for (const p of this.players) {
      if (!p.isUserControlled || p.isTackled) continue;
      const sprinting =
        this.keys.has("Shift") ||
        this.keys.has("ShiftLeft") ||
        this.keys.has("ShiftRight");
      if (!sprinting) p.stamina = Math.min(100, p.stamina + 8 * dt);
    }
    this.doPhysics(dt);
    this.doAI(dt, false);
    this.doBlockers(dt);
    this.doRoutes(dt);
    this.doAnimations(dt);
    this.checkTackle();
    if (carrier && !carrier.isTackled) {
      if (carrier.x >= PF_X1) {
        this.onTouchdown();
        return;
      }
      if (carrier.x < PF_X0) {
        carrier.x = PF_X0;
        carrier.vx = 0;
      }
    }
  }

  // ─── OFFENSE AI ──────────────────────────────────────
  private doOffenseAI(dt: number) {
    const s = this.state,
      carrier = this.players.find((p) => p.isCarrier && !p.isTackled);
    if (!carrier) return;
    // ── SMFE Phase B — FORCED SCRAMBLE ──
    // doOffensePassAI sets _qbForceScramble when nobody is open AND the QB is mobile.
    // Override the normal pass-AI path: take off, find space, re-evaluate after a beat.
    if (this._qbForceScramble && carrier.role === "QB" && carrier.isCarrier) {
      const flee = carrier.maxSpeed * 0.92;
      // Bias forward + toward whichever sideline has more daylight (fewer defenders within 90px)
      const upDefs = this.players.filter(p => !p.isOffense && !p.isTackled && p.y < FH/2 && Math.abs(p.x - carrier.x) < 110).length;
      const dnDefs = this.players.filter(p => !p.isOffense && !p.isTackled && p.y >= FH/2 && Math.abs(p.x - carrier.x) < 110).length;
      const lateralBias = upDefs <= dnDefs ? -36 : 36;
      // Slight zig so QB doesn't run into a defender straight-line
      const zig = Math.sin(s.phaseTimer * 4.5) * 18;
      this.moveToward(carrier, carrier.x + 70, FH/2 + lateralBias + zig, flee, dt);
      if (!this._qbScramblingThisPlay) {
        this._qbScramblingThisPlay = true;
        s.qbTendency[s.possession].scrambles++;
      }
      // Re-evaluate after window: clear flag, let normal AI run (may decide to throw on the run)
      if (s.phaseTimer >= this._qbScrambleEndAt) this._qbForceScramble = false;
      return;
    }
    if (carrier.role === "QB" && s.selectedPlay && !s.selectedPlay.isRun) {
      const sx = PF_X0 + s.snapFieldPosition * YARD;
      // ─── Rating-driven QB AI ────────────────────────────────────────
      const awr = rate(carrier, "awr", 70);   // decision making / sees pressure
      const psr = rate(carrier, "psr", awr);  // pocket presence (falls back to awr)
      const spd = rate(carrier, "spd", 70);
      const arch = carrier.ratings?.arch;
      // Base scramble bias by archetype + tendencies
      let scrambleTend =
        arch === "Scrambler" ? 0.65 :
        arch === "Mobile Passer" ? 0.55 :
        arch === "Field General" ? 0.22 :
        arch === "Gunslinger" ? 0.18 :
        0.35;
      if (hasTend(carrier, "scramble_often")) scrambleTend += 0.15;
      if (hasTend(carrier, "escape_pressure")) scrambleTend += 0.10;
      if (hasTend(carrier, "pocket_passer")) scrambleTend -= 0.20;
      if (carrier.style === "Scrambler") scrambleTend += 0.10;
      scrambleTend += (spd - 70) / 200; // fast QBs scramble more
      scrambleTend = clamp(scrambleTend, 0.05, 0.92);
      // Coaching tempo / scheme → time before forcing a throw
      const coachOff = carrier.coachOff;
      let timeToThrow = 2.2;
      if (coachOff === "Air Raid" || coachOff === "West Coast") timeToThrow = 1.85;
      else if (coachOff === "Vertical Attack") timeToThrow = 3.05;
      else if (coachOff === "Run Heavy") timeToThrow = 2.55;
      if (carrier.coachTempo === "Fast") timeToThrow -= 0.20;
      else if (carrier.coachTempo === "Slow") timeToThrow += 0.25;
      // High awareness QB releases a touch quicker; low awareness holds the ball too long
      timeToThrow += (75 - awr) / 120;
      // Pressure radius: high-psr QBs sense pressure earlier (react at larger radius)
      const pressureR = 14 + (psr / 100) * 16; // 14..30 px
      // Score / clock situation
      const offIsHome = s.possession === "home";
      const ourScore = offIsHome ? s.homeScore : s.awayScore;
      const oppScore = offIsHome ? s.awayScore : s.homeScore;
      const scoreDiff = ourScore - oppScore;
      const lateGame = s.quarter >= 4;
      const desperate = lateGame && scoreDiff <= -7;
      const closingOut = lateGame && scoreDiff >= 8;
      // Don't sense pressure until QB has had a beat to drop back.
      const threats = s.phaseTimer >= 0.45
        ? this.players.filter(
            (p) => !p.isOffense && !p.isTackled && d2(p.x, p.y, carrier.x, carrier.y) < pressureR,
          )
        : [];
      if (threats.length > 0) {
        const t0 = threats.reduce(
          (b, t) => (d2(t.x, t.y, carrier.x, carrier.y) < d2(b.x, b.y, carrier.x, carrier.y) ? t : b),
          threats[0],
        );
        const RB = this.players.find((p) => p.role === "RB" && !p.isTackled);
        // Checkdown chance: inverse of scramble tendency, modified by situation
        let checkdownChance = (1 - scrambleTend) * 0.75;
        if (desperate) checkdownChance *= 0.35;       // trailing late: don't dink-and-dunk
        else if (closingOut) checkdownChance *= 1.30; // leading late: take the safe play
        if (s.down === 4) checkdownChance *= 0.50;    // rarely checkdown short on 4th
        if (s.distance >= 8) checkdownChance *= 0.85; // long yardage prefers a real throw
        // Field General / safe_decisions QBs lean checkdown more
        if (arch === "Field General" || hasTend(carrier, "safe_decisions") || hasTend(carrier, "check_down")) {
          checkdownChance += 0.18;
        }
        checkdownChance = clamp(checkdownChance, 0.05, 0.92);
        if (RB && Math.random() < checkdownChance) {
          const dx = RB.x - carrier.x, dy = RB.y - carrier.y;
          const dist_ = Math.sqrt(dx * dx + dy * dy) || 1;
          carrier.isCarrier = false;
          carrier.isUserControlled = false;
          this.ball.carrier = null;
          this.ball.inFlight = true;
          this.ball.x = carrier.x;
          this.ball.y = carrier.y;
          this.ball.z = 10;
          // Quick-release power scales with throw power (modest at this distance)
          const thp = rate(carrier, "thp", 70);
          const checkPower = PASS_SPD * (0.95 + (thp - 70) / 250);
          const tt = dist_ / checkPower;
          this.ball.vx = dx / tt;
          this.ball.vy = dy / tt;
          this.ball.vz = (GRAVITY * tt) / 2;
          this.ball.spin = 14;
          this.ball.spinDir = dx > 0 ? 1 : -1;
          // ── SMFE Phase B — lock pass envelope at fire time (CPU checkdown) ──
          s.activePassState = {
            intendedReceiverId: RB.id,
            qbId: carrier.id,
            targetX: RB.x,
            targetY: RB.y,
            releaseTime: s.phaseTimer,
            cause: 'pending',
          };
          s.phase = "ball_in_air";
          s.phaseTimer = 0;
          return;
        }
        // ── POISE QB (Field General → Burrow-style): step UP in pocket, don't flee ──
        if (arch === "Field General" || hasTend(carrier, "pocket_passer")) {
          const pocketStepX = carrier.x + 14;
          const pocketStepY = FH / 2 + (carrier.y - FH / 2) * 0.35;
          this.moveToward(carrier, pocketStepX, pocketStepY, carrier.maxSpeed * 0.26, dt);
          // Poise QBs throw late under pressure but very accurately — extended window
          if (s.phaseTimer > timeToThrow + 0.55 + rnd(0, 0.25)) this.doOffensePassAI();
          return;
        }
        // ── Standard scramble — flee the closest defender ──
        const fx = carrier.x - t0.x, fy = carrier.y - t0.y;
        const fd = Math.sqrt(fx * fx + fy * fy) || 1;
        const flightSpd = carrier.maxSpeed * (0.80 + scrambleTend * 0.20);
        // ELITE ADAPTIVE QB (Mahomes-style): unpredictable, chaotic scramble direction
        const eliteChaosY = arch === "Elite Adaptive" ? rnd(-45, 45) : 0;
        this.moveToward(
          carrier,
          carrier.x + (fx / fd) * 60,
          carrier.y + (fy / fd) * 40 + eliteChaosY,
          flightSpd,
          dt,
        );
        // Scrambler/Mobile Passer hold ball longest; Elite Adaptive extends plays furthest;
        // Gunslingers chuck it early under pressure.
        const scrambleHold =
          arch === "Scrambler" || arch === "Mobile Passer" ? 1.0 :
          arch === "Elite Adaptive" ? 1.5 + rnd(0, 0.6) :
          0.6;
        // Track scramble tendency once per play (gates spy assignment on subsequent plays)
        if (!this._qbScramblingThisPlay) {
          this._qbScramblingThisPlay = true;
          s.qbTendency[s.possession].scrambles++;
        }
        if (s.phaseTimer > timeToThrow + scrambleHold + rnd(0, 0.4)) this.doOffensePassAI();
        return;
      }
      this.moveToward(carrier, sx - 40, FH / 2, carrier.maxSpeed * 0.35, dt);
      if (s.phaseTimer > timeToThrow + rnd(0, 0.6)) this.doOffensePassAI();
    } else {
      // ── POST-CATCH / RUN AFTER CATCH ──────────────────────────────
      // Previous behavior dragged every carrier back toward FH/2 with a
      // constant 65-px juke — receivers caught a ball on the sideline
      // and immediately drifted into traffic. New rule: scan for any
      // defender that's actually a threat (ahead of the carrier within
      // ~180 px and roughly on his level). If none, hold the current
      // y and BEELINE for the end zone — daylight is daylight, take it.
      // If threats exist, juke (smaller amplitude than before) toward
      // the side with fewer pursuers. Result feels like real RAC: open
      // catches turn upfield and book it, contested ones cut.
      const threats = this.players.filter(d =>
        !d.isOffense && !d.isTackled &&
        d.x > carrier.x - 30 && d.x < carrier.x + 180 &&
        Math.abs(d.y - carrier.y) < 90,
      );
      if (threats.length === 0) {
        this.moveToward(
          carrier,
          PF_X1 + 60,
          carrier.y,
          carrier.maxSpeed * 0.95,
          dt,
        );
      } else {
        const above = threats.filter(d => d.y < carrier.y).length;
        const below = threats.length - above;
        const lateralBias = above <= below ? -55 : 55;
        const juke = Math.sin(s.phaseTimer * 2.6) * 22;
        this.moveToward(
          carrier,
          PF_X1 + 60,
          clamp(carrier.y + lateralBias + juke, 70, FH - 70),
          carrier.maxSpeed * 0.92,
          dt,
        );
      }
    }
  }
  private doOffensePassAI() {
    const s = this.state;
    const QB = this.players.find((p) => p.role === "QB" && p.isCarrier);
    if (!QB || QB.isTackled) return;
    // Eligible receivers: WRs + TE + RB
    const eligible = this.players.filter(
      (p) => p.isOffense && !p.isTackled &&
        (p.role === "WR" || p.role === "TE" || p.role === "RB"),
    );
    if (!eligible.length) return;
    // ─── Situational depth bias ───
    const arch = QB.ratings?.arch;
    const coachOff = QB.coachOff;
    const offIsHome = s.possession === "home";
    const ourScore = offIsHome ? s.homeScore : s.awayScore;
    const oppScore = offIsHome ? s.awayScore : s.homeScore;
    const scoreDiff = ourScore - oppScore;
    const lateGame = s.quarter >= 4;
    const desperate = lateGame && scoreDiff <= -7;
    const closingOut = lateGame && scoreDiff >= 8;
    // ── PRE-SNAP READ: blitz detection + safety depth ──────────────────────────
    const defId = s.selectedDefPlay?.id;
    const isBlitzPlay = defId === 'nickel_blitz' || defId === 'zone_blitz' || defId === 'engage_8';
    const safeties = this.players.filter((p) => !p.isOffense && p.role === 'S' && !p.isTackled);
    const safetiesDeep = safeties.length > 0 && safeties.every((sa) => Math.abs(sa.x - QB.x) > 145);
    // Score each receiver: depthFit + openness, weighted by situation
    const yardsToGo = s.distance;
    let preferredDepth: "short" | "mid" | "deep" = "mid";
    if (desperate || s.distance >= 12) preferredDepth = "deep";
    else if (closingOut || yardsToGo <= 4 || s.down === 1) preferredDepth = "short";
    if (coachOff === "Vertical Attack" || arch === "Gunslinger" || hasTend(QB, "aggressive_deep")) {
      if (preferredDepth === "mid") preferredDepth = "deep";
    } else if (coachOff === "West Coast" || coachOff === "Air Raid" || arch === "Field General" ||
               hasTend(QB, "quick_release") || hasTend(QB, "check_down")) {
      if (preferredDepth === "deep") preferredDepth = "mid";
    }
    // PRE-SNAP OVERRIDES: blitz hot-routes to shortest available; safeties deep → go over top
    if (isBlitzPlay) preferredDepth = "short";
    else if (safetiesDeep && preferredDepth === "mid") preferredDepth = "deep";
    const depthIdeal = preferredDepth === "short" ? 80 : preferredDepth === "mid" ? 180 : 320;
    // Receiver score: prefer closer-to-ideal depth + most separation from nearest defender
    const defs = this.players.filter((p) => !p.isOffense && !p.isTackled);
    const awr = rate(QB, "awr", 70);
    const scored = eligible.map((wr) => {
      const dx = wr.x - QB.x;
      const dy = wr.y - QB.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      // separation: distance to nearest defender
      let sep = 999;
      for (const d of defs) {
        const sd = d2(d.x, d.y, wr.x, wr.y);
        if (sd < sep) sep = sd;
      }
      const depthFit = -Math.abs(dist - depthIdeal); // closer to ideal = higher
      // High-awareness QBs weight openness more; gunslingers force it into windows
      const sepWeight = arch === "Gunslinger" ? 0.6 : 1.2 + (awr - 70) / 100;
      // Anti-spot-repetition: small penalty for hitting the same target
      // we just threw to. Not enough to override a genuinely better read,
      // but breaks ties so the AI spreads the ball around instead of
      // hammering the same WR play after play.
      const repeatPenalty = (this._cpuLastTargetId === wr.id) ? 22 : 0;
      const score = depthFit + sep * sepWeight - repeatPenalty;
      return { wr, dist, sep, score };
    });
    scored.sort((a, b) => b.score - a.score);
    // ── WIDE-OPEN OVERRIDE ──────────────────────────────────────────────
    // If any receiver has genuine daylight (sep > 55 px ≈ 5.5 yd cushion),
    // throw to the MOST open one regardless of depth preference. A real QB
    // doesn't force a covered route when a guy is uncovered downfield —
    // and the user explicitly called out "if a receiver is open, throw to
    // them". Sorted by raw sep so the most-open receiver always wins.
    const wideOpen = scored.filter(o => o.sep > 55);
    let bestPick: (typeof scored)[0];
    if (wideOpen.length > 0) {
      bestPick = wideOpen.reduce((a, b) => (a.sep > b.sep ? a : b));
    } else if (arch === 'Elite Adaptive' && scored.length > 1 && Math.random() < 0.30) {
      // Mahomes-style chaos read — only when nobody is truly open
      bestPick = scored[1]!;
    } else {
      bestPick = scored[0]!;
    }
    const target = bestPick.wr;
    this._cpuLastTargetId = target.id;

    // ── SMFE Phase B — NO-ONE-OPEN SCRAMBLE DECISION ──
    // Compute the actual (un-squared) separation of the chosen receiver from his nearest defender.
    // If even the BEST option is blanketed AND the QB is mobile (and we're not desperate-late),
    // abort the throw and force a scramble instead of forcing it into traffic.
    let bestActualSep = 999;
    for (const d of defs) {
      const dd = Math.hypot(d.x - target.x, d.y - target.y);
      if (dd < bestActualSep) bestActualSep = dd;
    }
    const qbSpd = rate(QB, "spd", 70);
    const qbMobile = qbSpd >= 78 ||
      arch === "Scrambler" || arch === "Mobile Passer" || arch === "Elite Adaptive";
    // Don't abort if pressured AND immobile (just chuck it), or if desperate (late+down 7+)
    const pressuredHere = defs.some((d) => d2(d.x, d.y, QB.x, QB.y) < 30);
    if (bestActualSep < 22 && qbMobile && !desperate && !pressuredHere) {
      this._qbForceScramble = true;
      this._qbScrambleEndAt = s.phaseTimer + 1.2;
      return;
    }

    // ── SMFE Phase B — LEAD THE RECEIVER ──
    // Aim where the receiver WILL be when the ball arrives, not where he is right now.
    // Without leading, every throw lands behind a moving WR — looks like the QB
    // throws to the same spot every time.
    const thpForLead = rate(QB, "thp", 70);
    const cannonForLead = QB.style === "Cannon Arm" ? 0.10 : 0;
    // Pre-compute throw speed estimate so we can predict ball flight time
    const cpuSpdMultEst = bestPick.dist > 230 ? 1.28 : bestPick.score < -60 ? 0.68 : 1.0;
    const throwSpdEst = PASS_SPD * (0.85 + (thpForLead - 70) / 180 + cannonForLead) * cpuSpdMultEst;
    const leadT = bestPick.dist / throwSpdEst;
    // 0.85× lead — high-AWR QBs lead more accurately, low-AWR QBs under-lead
    const leadFactor = 0.55 + (awr - 70) / 200; // ~0.40..0.95
    const aimX = target.x + target.vx * leadT * clamp(leadFactor, 0.30, 0.95);
    const aimY = target.y + target.vy * leadT * clamp(leadFactor, 0.30, 0.95);
    const dx = aimX - QB.x;
    const dy = aimY - QB.y;
    const dist_ = Math.sqrt(dx * dx + dy * dy) || bestPick.dist;
    // ── CPU auto-selects throw type based on situation ──
    s.throwType = dist_ > 230 || preferredDepth === 'deep' ? 'bullet'
               : bestPick.score < -60 ? 'lob'   // low score = contested/off-depth → lob
               : 'touch';
    const cpuArcMult = s.throwType === 'bullet' ? 0.44 : s.throwType === 'lob' ? 2.3 : 1.0;
    const cpuSpdMult = s.throwType === 'bullet' ? 1.28 : s.throwType === 'lob' ? 0.68 : 1.0;
    // ─── Throw power: scales with thp ───
    const thp = rate(QB, "thp", 70);
    const cannonBoost = QB.style === "Cannon Arm" ? 0.10 : 0;
    const throwSpd = PASS_SPD * (0.85 + (thp - 70) / 180 + cannonBoost) * cpuSpdMult;
    // ─── Accuracy: depth-scaled jitter, modified by pressure & awareness ───
    const tha = rate(QB, "tha", 70);
    const sliderInacc = (100 - s.sliders.qbAccuracy) * 0.6;
    let depthMult = 0.20;
    if (dist_ > 220) depthMult = 0.65;
    else if (dist_ > 100) depthMult = 0.40;
    let inaccuracy = (100 - tha) * depthMult + sliderInacc;
    // Pressure penalty: if defender within 30px, all QBs miss more (floor 1.10×
    // so elite-AWR QBs still take a real hit instead of getting a buff).
    const pressured = defs.some((d) => d2(d.x, d.y, QB.x, QB.y) < 30);
    if (pressured) inaccuracy *= Math.max(1.10, 1.15 + (80 - awr) / 100);
    // Field General / safe_decisions tightens up under pressure
    if (arch === "Field General" || hasTend(QB, "safe_decisions")) inaccuracy *= 0.85;
    inaccuracy = Math.max(2, inaccuracy);
    const jx = rnd(-inaccuracy, inaccuracy);
    const jy = rnd(-inaccuracy, inaccuracy);
    // ARM TALENT QB (Gunslinger → Josh Allen): off-platform throw when pressured
    // Adds a lateral spin-out component — spectacular but slightly wilder
    const offPlatformVx = (arch === 'Gunslinger' && pressured)
      ? rnd(-inaccuracy * 0.65, inaccuracy * 0.65) * (QB.facingRight ? -0.5 : 0.5)
      : 0;
    QB.isCarrier = false;
    QB.isUserControlled = false;
    this.ball.carrier = null;
    this.ball.inFlight = true;
    this.ball.x = QB.x;
    this.ball.y = QB.y;
    this.ball.z = 12;
    const t = dist_ / throwSpd;
    this.ball.vx = (dx + jx) / t + offPlatformVx;
    this.ball.vy = (dy + jy) / t;
    this.ball.vz = (GRAVITY * t) / 2 * cpuArcMult;
    this.ball.spin = s.throwType === 'bullet' ? 22 : s.throwType === 'lob' ? 10 : 18;
    this.ball.spinDir = dx > 0 ? 1 : -1;
    // Track QB tendency for mid-game defensive adaptations
    if (dist_ > 200) s.qbTendency[s.possession].deepThrows++;
    else if (target.role === 'RB') s.qbTendency[s.possession].checkdowns++;
    // ── SMFE Phase B — lock pass envelope at fire time ──
    s.activePassState = {
      intendedReceiverId: target.id,
      qbId: QB.id,
      targetX: aimX,
      targetY: aimY,
      releaseTime: s.phaseTimer,
      cause: 'pending',
    };
    s.phase = "ball_in_air";
    s.phaseTimer = 0;
    if (dist_ > 280) {
      this.camera.targetZoom = 0.8;
      this.showCommentary(getCommentary("big_pass"));
    }
  }

  // ─── PASS MODE ───────────────────────────────────────
  private doPassMode(dt: number) {
    const s = this.state;
    s.phaseTimer += dt;
    s.passAimTimer += dt; // tracks how long QB has been aiming (release timing quality)
    // Q key cycles throw type: Touch (balanced) → Bullet (flat, fast) → Lob (high arc, slow)
    if (this.keysJP.has('KeyQ') || this.keysJP.has('q')) {
      const types: Array<GameState['throwType']> = ['touch', 'bullet', 'lob'];
      const idx = types.indexOf(s.throwType);
      s.throwType = types[(idx + 1) % 3]!;
    }
    // E key cycles throw height: normal → high → low → normal
    // High ball: 40% taller arc → jump-ball / high-point opportunity
    // Low ball: 40% flatter arc → back-shoulder / diving catch
    if (this.keysJP.has('KeyE') || this.keysJP.has('e')) {
      const heights: Array<GameState['throwHeight']> = ['normal', 'high', 'low'];
      const idx = heights.indexOf(s.throwHeight);
      s.throwHeight = heights[(idx + 1) % 3]!;
    }
    if (s.possession !== s.controlledTeam) {
      s.phase = "live";
      return;
    }
    const QB = this.players.find((p) => p.role === "QB" && p.isCarrier);
    if (!QB) {
      s.phase = "live";
      return;
    }
    let qax = 0,
      qay = 0;
    if (this.keys.has("a") || this.keys.has("ArrowLeft")) qax -= 380;
    if (this.keys.has("d") || this.keys.has("ArrowRight")) qax += 380;
    if (this.keys.has("w") || this.keys.has("ArrowUp")) qay -= 380;
    if (this.keys.has("s") || this.keys.has("ArrowDown")) qay += 380;
    QB.vx = lerp(QB.vx, qax * 0.22, 0.25);
    QB.vy = lerp(QB.vy, qay * 0.22, 0.25);
    this.passTarget = this.s2w(this.mouse.x, this.mouse.y);
    this.doPhysics(dt);
    this.doAI(dt, false);
    this.doBlockers(dt);
    this.doRoutes(dt);
    this.doAnimations(dt);
    this.ball.x = QB.x;
    this.ball.y = QB.y;
    this.checkTackle();
    if (QB.isTackled) {
      this.passTarget = null;
      this.showCommentary(getCommentary("sack"));
    }
    this.camera.targetZoom = 1.0;
  }

  private throwBall() {
    const QB = this.players.find((p) => p.role === "QB" && p.isCarrier);
    if (!QB || QB.isTackled) return;
    const s = this.state;
    const rawTarget = this.passTarget ?? this.s2w(this.mouse.x, this.mouse.y);
    // ── SMART RECEIVER TARGETING ───────────────────────────────────────
    // The user aims with the mouse, but raw pixel-perfect aim feels broken
    // because receivers are MOVING — by the time the ball arrives they're
    // already past the click point. Snap to the nearest receiver within a
    // forgiveness radius and LEAD them with their velocity over flight time
    // (lead factor scales with QB AWR — high IQ QBs lead more accurately).
    // Falls back to raw cursor when no receiver is close (allows throwaways).
    const awr = rate(QB, "awr", 70);
    const tha = rate(QB, "tha", 70);
    // SNAP_RADIUS tightened from 90→56 (May 2026): users complained that
    // throws "go above the cursor" — a too-generous snap was yanking the
    // throw onto a receiver above the reticle even when the player was
    // aiming at empty space. 56px keeps assist for near-cursor receivers
    // (sprite is ~24px wide so this is ~one body-width radius) while
    // honoring true off-receiver aim like throwaways and back-shoulders.
    const SNAP_RADIUS = 56;
    const eligibleReceivers = this.players.filter(
      p => p.isOffense && !p.isTackled && !p.isCarrier &&
           (p.role === 'WR' || p.role === 'TE' || p.role === 'RB')
    );
    const snapTo = eligibleReceivers
      // d2() returns Euclidean distance directly — no sqrt needed.
      .map(r => ({ r, d: d2(r.x, r.y, rawTarget.x, rawTarget.y) }))
      .filter(o => o.d < SNAP_RADIUS)
      .sort((a, b) => a.d - b.d)[0]?.r;
    let target = rawTarget;
    if (snapTo) {
      // Estimate flight time at base pass speed, then lead receiver
      const dRaw = d2(QB.x, QB.y, snapTo.x, snapTo.y) || 1;
      const baseSpd0 = PASS_SPD * (0.85 + (rate(QB, "thp", 70) - 70) / 180);
      const tFlight = dRaw / baseSpd0;
      // Lead factor: 0.55 at AWR 60 → 0.95 at AWR 99 (more accurate leading)
      const leadFactor = clamp(0.45 + (awr - 60) / 80, 0.40, 1.0);
      target = {
        x: snapTo.x + snapTo.vx * tFlight * leadFactor,
        y: snapTo.y + snapTo.vy * tFlight * leadFactor,
      };
    }
    const dx = target.x - QB.x,
      dy = target.y - QB.y,
      dist_ = Math.sqrt(dx * dx + dy * dy) || 1;
    // ── THROW TYPE modifiers ──
    // Bullet: flat arc, 28% faster — best for quick slants and post routes.
    // Lob:    high arc, 32% slower — creates jump-ball opportunities vs zone.
    // Touch:  balanced default.
    const arcMult = s.throwType === 'bullet' ? 0.44 : s.throwType === 'lob' ? 2.3 : 1.0;
    const spdMult = s.throwType === 'bullet' ? 1.28 : s.throwType === 'lob' ? 0.68 : 1.0;
    // User throw: thp scales speed; Cannon Arm style stacks on top
    const thp = rate(QB, "thp", 70);
    const cannon = QB.style === "Cannon Arm" ? 0.10 : 0;
    const baseSpd = PASS_SPD * (0.85 + (thp - 70) / 180 + cannon) * spdMult;
    // ── RELEASE TIMING QUALITY ──
    // Perfect window: 0.35–1.5s of aiming → tightest cone.
    // Quick release (<0.35s): faster but wilder.
    // Holding too long (>2.5s): ball wobbles from pressure buildup.
    const aimTime = s.passAimTimer;
    let timingAccMult = 1.0;
    let releaseLabel = '';
    if      (aimTime < 0.22) { timingAccMult = 1.20; releaseLabel = 'QUICK RELEASE'; }
    else if (aimTime < 0.45) { timingAccMult = 0.80; releaseLabel = 'PERFECT RELEASE!'; }
    else if (aimTime < 1.5)  { timingAccMult = 1.0; }
    else if (aimTime < 2.8)  { timingAccMult = 1.12; releaseLabel = 'LATE THROW'; }
    else                     { timingAccMult = 1.35; releaseLabel = 'PRESSURE!'; }
    if (releaseLabel) { s.catchWindowText = releaseLabel; s.catchWindowTimer = 1.5; }
    s.passAimTimer = 0;
    // Accuracy jitter: tha rating + timing quality modifier.
    // Smart-targeted throws get a small accuracy bonus (15%) — locking on a
    // receiver tightens the cone vs raw cursor aim that requires precise wrist work.
    const targetingBonus = snapTo ? 0.85 : 1.0;
    const baseJitter = (100 - tha) * 0.22 * timingAccMult * targetingBonus;
    void awr;
    const jx = rnd(-baseJitter, baseJitter);
    const jy = rnd(-baseJitter, baseJitter);
    QB.isCarrier = false;
    this.ball.carrier = null;
    this.ball.inFlight = true;
    this.ball.x = QB.x;
    this.ball.y = QB.y;
    this.ball.z = 12;
    const t = dist_ / baseSpd;
    this.ball.vx = (dx + jx) / t;
    this.ball.vy = (dy + jy) / t;
    // ── THROW HEIGHT modifier (E key) ──
    const heightMult = s.throwHeight === 'high' ? 1.40 : s.throwHeight === 'low' ? 0.60 : 1.0;
    this.ball.vz = (GRAVITY * t) / 2 * arcMult * heightMult;
    this.ball.spin = s.throwType === 'bullet' ? 22 : s.throwType === 'lob' ? 10 : 18;
    this.ball.spinDir = dx > 0 ? 1 : -1;
    // ── BACK-SHOULDER detection ──
    // When the user deliberately aims behind the receiver (target.x < receiver.x for a route running right)
    // the throw becomes a back-shoulder fade — label it for the catch window overlay.
    const primaryTarget = this.passTarget; // capture before null
    const nearReceiver = primaryTarget
      ? this.players
          .filter(p => p.isOffense && !p.isTackled && (p.role === 'WR' || p.role === 'TE'))
          .sort((a, b) => d2(a.x, a.y, primaryTarget.x, primaryTarget.y)
                        - d2(b.x, b.y, primaryTarget.x, primaryTarget.y))[0]
      : null;
    if (nearReceiver && primaryTarget && primaryTarget.x < nearReceiver.x - 20 && nearReceiver.vx > 15) {
      s.catchWindowText = 'BACK SHOULDER!';
      s.catchWindowTimer = 1.8;
    }
    // ── SMFE Phase B — lock pass envelope at fire time (user QB) ──
    s.activePassState = {
      intendedReceiverId: nearReceiver?.id ?? null,
      qbId: QB.id,
      targetX: target.x,
      targetY: target.y,
      releaseTime: s.phaseTimer,
      cause: 'pending',
    };
    this.passTarget = null;
    s.phase = "ball_in_air";
    s.phaseTimer = 0;
    if (dist_ > 280) {
      this.camera.targetZoom = 0.8;
      this.showCommentary(getCommentary("big_pass"));
    }
  }

  // ─── BALL IN AIR ─────────────────────────────────────
  private doBallInAir(dt: number) {
    const s = this.state;
    s.phaseTimer += dt;
    const userOnOffense = s.possession === s.controlledTeam;
    this.doBallPhysics(dt);
    this.doAI(dt, true);
    this.doPhysics(dt);
    this.doRoutes(dt);
    this.doAnimations(dt);
    if (this.ball.landed) {
      // WRs are now tracking the ball, so find the nearest eligible receiver
      const receivers = this.players.filter(
        (p) => p.isOffense && !p.isTackled &&
          (p.role === "WR" || p.role === "TE" || p.role === "RB"),
      );
      let bestRec: ColoredPlayer | null = null;
      let bestDist = 999;
      for (const r of receivers) {
        const dd = d2(r.x, r.y, this.ball.x, this.ball.y);
        if (dd < bestDist) { bestDist = dd; bestRec = r; }
      }

      // Expanded radius (44) because receivers are now actively tracking the ball
      if (bestRec && bestDist < 44) {
        const cat = rate(bestRec, "cat", 70);
        const rte = rate(bestRec, "rte", 70);

        // ── Nearest defender to the receiver at catch point ──
        const defPlayers = this.players.filter((p) => !p.isOffense && !p.isTackled);
        let nearestDefDist = 999;
        let covRating = 70;
        let nearestDef: typeof defPlayers[0] | null = null;
        let defSpeed = 0;
        let defWeight = 1.0;
        for (const def of defPlayers) {
          const dd = d2(def.x, def.y, bestRec.x, bestRec.y);
          if (dd < nearestDefDist) {
            nearestDefDist = dd;
            nearestDef = def;
            // CBs/S use cov rating; LBs/DL use a lighter psr proxy
            covRating = (def.role === "CB" || def.role === "S")
              ? rate(def, "cov", 70)
              : rate(def, "psr", 62);
            // Momentum: defender approach speed & weight drive extra disruption
            defSpeed  = Math.sqrt(def.vx ** 2 + def.vy ** 2);
            defWeight = def.weight;
          }
        }

        // ── Classify catch type ──
        const isContested = nearestDefDist < 30;   // defender within press range
        const isDive      = bestDist > 28;          // ball arrived past the receiver
        const isPerfect   = !isContested && bestDist < 10; // ball arrived spot-on
        const isHighPoint = isContested && this.ball.z > 16; // aerial jump ball
        // SMFE Phase D — additional catch-type flavors:
        //   sideline: receiver near field edge (toe-tap territory)
        //   overShoulder: ball arriving from behind (vx aligned with WR motion, ball trailing)
        //   backShoulder: defender past WR but ball pulled back behind defender
        const isSideline = bestRec.y < 60 || bestRec.y > FH - 60;
        const wrMoveDir = bestRec.vx;
        const ballToWrDx = bestRec.x - this.ball.x;
        const isOverShoulder =
          !isContested && !isPerfect &&
          Math.abs(wrMoveDir) > 30 &&
          Math.sign(wrMoveDir) === Math.sign(ballToWrDx);
        // Back-shoulder = WR running downfield, defender past the WR in the
        // same direction, ball pulled back BEHIND the receiver (toward QB).
        // We require the ball-to-WR delta and WR motion to share a sign
        // (i.e. WR is ahead of where the ball is landing — ball trailing).
        const isBackShoulder =
          isContested && nearestDef !== null &&
          Math.abs(wrMoveDir) > 30 &&
          Math.sign(nearestDef.x - bestRec.x) === Math.sign(wrMoveDir) &&
          Math.sign(ballToWrDx) === Math.sign(wrMoveDir) &&
          Math.abs(ballToWrDx) > 8;

        let catchProb: number;
        let resultText = "Incomplete Pass";

        // SMFE Phase D — back-shoulder must be checked BEFORE generic
        // isContested, otherwise contested precedence swallows the special
        // case and the back-shoulder branch is dead code.
        if (isBackShoulder) {
          // Back-shoulder: receiver leverages defender, AWR + Route Tech help
          const awrBonus  = (rate(bestRec, "awr", 70) - 70) / 130;
          const archBonus = (bestRec.ratings?.arch === "Route Technician" ||
                             bestRec.ratings?.arch === "Possession") ? 0.10 : 0;
          const ccBonus   = hasTend(bestRec, "contested_catch") ? 0.08 : 0;
          catchProb = clamp(0.58 + (cat - 70) / 110 + awrBonus + archBonus + ccBonus, 0.20, 0.92);
          resultText = "Back-Shoulder Catch";
        } else if (isContested) {
          // Contested: receiver catch skill vs defender coverage rating
          const catchAdv  = (cat - 70) / 100;           // -0.30 … +0.30
          const coverAdv  = (covRating - 70) / 130;      // -0.23 … +0.23
          const jamPenalty = nearestDefDist < 16 ? -0.14 : 0;
          const ccBonus   = hasTend(bestRec, "contested_catch") ? 0.10 : 0;
          // Momentum penalty: fast-closing heavy defender disrupts the catch
          const momentumPenalty = clamp((defSpeed / 220) * (defWeight / 1.1) * 0.12, 0, 0.18);
          catchProb = clamp(
            0.52 + catchAdv - coverAdv + jamPenalty + ccBonus - momentumPenalty,
            0.06, 0.88,
          );
          resultText = "Pass Broken Up";
        } else if (isDive) {
          // Dive / off-target: harder catch, Possession / Route Technician archetypes help
          const archBonus = (bestRec.ratings?.arch === "Possession" ||
                             bestRec.ratings?.arch === "Route Technician") ? 0.10 : 0;
          const ccBonus   = hasTend(bestRec, "contested_catch") ? 0.08 : 0;
          catchProb = clamp(0.28 + (cat - 70) / 80 + (rte - 70) / 120 + archBonus + ccBonus, 0.06, 0.72);
          resultText = "Incomplete Pass";
        } else if (isOverShoulder) {
          // Over-shoulder grab: requires concentration; AWR + Deep Threat archetype help
          const awrBonus  = (rate(bestRec, "awr", 70) - 70) / 140;
          const archBonus = (bestRec.ratings?.arch === "Deep Threat" ||
                             bestRec.ratings?.arch === "Route Technician") ? 0.08 : 0;
          catchProb = clamp(0.62 + (cat - 70) / 110 + awrBonus + archBonus, 0.32, 0.94);
        } else {
          // Clean catch: rating-scaled reliability
          catchProb = clamp(0.84 + (cat - 70) / 100, 0.52, 0.98);
        }
        // SMFE Phase D — sideline penalty (toe-tap territory): -8% across the board
        if (isSideline) catchProb = clamp(catchProb - 0.08, 0.05, 0.97);

        // ── Momentum OVR modifier ──
        // Offensive team at high momentum gets a catch probability lift (up to +8%).
        // Defensive team at high momentum makes catches harder (down to -8%).
        // Net swing is ±8% over the full momentum delta range.
        {
          const offMom = s.possession === 'home' ? s.momentumHome : s.momentumAway;
          const defMom = s.possession === 'home' ? s.momentumAway : s.momentumHome;
          const momBonus = (offMom - defMom) / 100 * 0.08;
          catchProb = clamp(catchProb + momBonus, 0.04, 0.97);
        }

        if (Math.random() < catchProb) {
          bestRec.isCarrier = true;
          bestRec.isUserControlled = userOnOffense;
          this.ball.carrier = bestRec;
          this.ball.inFlight = false;
          this.ball.landed = false;
          // ── Catch window visual feedback ──
          // SMFE Phase D — VFX precedence MUST mirror probability precedence:
          //   back_shoulder → high_point → perfect → contested → dive → ...
          if (isBackShoulder) {
            s.catchWindowText = 'BACK-SHOULDER!';
            s.catchWindowTimer = 2.2;
            this.spawnParts(bestRec.x, bestRec.y, 12, "#ffaa44", "star");
            this.spawnParts(bestRec.x, bestRec.y, 6,  "#ffe066", "confetti");
            this.addMomentum(s.possession, 8);
          } else if (isPerfect) {
            s.catchWindowText = 'PERFECT CATCH!';
            s.catchWindowTimer = 2.4;
            this.spawnParts(bestRec.x, bestRec.y, 18, "#44ff88", "star");
            this.spawnParts(bestRec.x, bestRec.y, 10, "#ffe066", "confetti");
            this.addMomentum(s.possession, 12);
          } else if (isHighPoint) {
            s.catchWindowText = 'HIGH POINT CATCH!';
            s.catchWindowTimer = 2.2;
            this.spawnParts(bestRec.x, bestRec.y, 14, "#44aaff", "star");
            this.spawnParts(bestRec.x, bestRec.y, 8,  "#ffcc88", "hit");
            this.addMomentum(s.possession, 8);
          } else if (isContested) {
            s.catchWindowText = 'CONTESTED CATCH!';
            s.catchWindowTimer = 2.0;
            this.spawnParts(bestRec.x, bestRec.y, 10, "#ffcc88", "hit");
            this.spawnParts(bestRec.x, bestRec.y, 8,  "#ffe066", "star");
            this.addMomentum(s.possession, 6);
          } else if (isDive) {
            s.catchWindowText = 'DIVING GRAB!';
            s.catchWindowTimer = 2.0;
            this.spawnParts(bestRec.x, bestRec.y, 10, "#7ec850", "turf");
            this.spawnParts(bestRec.x, bestRec.y, 6,  "#ffe066", "star");
            this.addMomentum(s.possession, 6);
          } else if (isOverShoulder) {
            // SMFE Phase D — over-the-shoulder concentration grab
            s.catchWindowText = 'OVER THE SHOULDER!';
            s.catchWindowTimer = 2.2;
            this.spawnParts(bestRec.x, bestRec.y, 12, "#88ccff", "star");
            this.spawnParts(bestRec.x, bestRec.y, 6,  "#ffe066", "confetti");
            this.addMomentum(s.possession, 7);
          } else if (isSideline) {
            // SMFE Phase D — sideline / toe-tap catch
            s.catchWindowText = 'TOE-TAP CATCH!';
            s.catchWindowTimer = 2.2;
            this.spawnParts(bestRec.x, bestRec.y, 10, "#ffe066", "star");
            this.spawnParts(bestRec.x, bestRec.y, 6,  "#7ec850", "turf");
            this.addMomentum(s.possession, 7);
          } else {
            this.spawnParts(bestRec.x, bestRec.y, 8, "#ffe066", "star");
          }
          s.phase = "live";
        } else {
          // ── BALL TIP: contested drops have ~22% chance of tipping to a nearby defender ──
          if (isContested && Math.random() < 0.22) {
            const tipDef: typeof defPlayers[0] | null = nearestDef;
            // Only award tip-INT if defender is close enough to plausibly grab it
            if (tipDef && nearestDefDist < 52) {
              // Sparkle FX before the resolver fires the standard hit splash
              this.spawnParts(bestRec.x, bestRec.y, 8, "#ffe066", "star");
              this._resolveInterception({
                defender: tipDef,
                location: { x: bestRec.x, y: bestRec.y },
                userOnOffense,
                liveReturn: true,
                particles: { count: 14, color: "#ff8844" },
              });
              return;
            }
          }
          // SMFE Phase B — classify cause from how the ball arrived:
          //   contested (defender within 30px) → defender broke it up
          //   dive (ball arrived >28px past WR) → QB overthrew/missed his spot
          //   else → ball was on target, receiver dropped it
          const dropCause: PassCause = isContested ? 'broken_up'
                                     : isDive      ? 'overthrown'
                                                   : 'dropped';
          // SMFE Phase D — flag receiver as fail_state so renderer/anim can
          // play a brief frustration cue. _updateWRStates() resets next frame.
          bestRec.wrState = 'fail_state';
          this._resolveIncompletePass(resultText, dropCause);
        }
        return;
      }

      // No receiver within range — true overthrow (ball landed in open grass past everyone)
      this._resolveIncompletePass("Incomplete Pass", 'overthrown');
      return;
    }
    const defs = this.players.filter(
      (p) => !p.isOffense && (p.role === "CB" || p.role === "S"),
    );
    for (const def of defs) {
      if (
        d2(def.x, def.y, this.ball.x, this.ball.y) < 14 &&
        this.ball.z < 14 &&
        this.ball.vz < 0
      ) {
        this._resolveInterception({
          defender: def,
          location: { x: def.x, y: def.y },
          userOnOffense,
          liveReturn: false,
        });
        return;
      }
    }
    if (s.phaseTimer > 6.5) {
      // Generic incomplete — ball came down with nobody close enough to anyone
      this._resolveIncompletePass("Incomplete Pass", 'incomplete');
    }
  }

  // ─── TACKLE ANIM ─────────────────────────────────────
  private doTackleAnim(dt: number) {
    this.state.phaseTimer += dt;
    if (this.state.phaseTimer > 1.1) {
      const gain = Math.round(
        (this.ball.x - (PF_X0 + this.state.snapFieldPosition * YARD)) / YARD,
      );
      const carrier = this.players.find((p) => p.isCarrier);
      if (carrier?.role === "QB" && gain < 0)
        this.showCommentary(getCommentary("sack"));
      else if (gain >= 15) this.showCommentary(getCommentary("big_run"));
      this.endPlay(gain, "");
    }
  }

  // ─── PLAY RESOLVER (SMFE Phase A) ────────────────────
  // Single source of truth for pass-play outcomes. Every site that ends a pass
  // play (incomplete / drop / interception / fumble) MUST call one of these —
  // never call showCommentary + addStat + switchPossession + phase= in-line.
  // This eliminates the "stat credited twice / commentary mismatched / phase
  // desync" class of bugs by funneling all three side effects through one path.

  /** Pass falls incomplete (or is broken up). Just commentary + endPlay(0).
   *  SMFE Phase B: routes commentary by `cause` so a drop never says "overthrown" again.
   *  If `cause` omitted, falls back to `s.activePassState.cause` (set when ball lands)
   *  or generic 'incomplete'. */
  private _resolveIncompletePass(
    resultText: string = "Incomplete Pass",
    cause?: PassCause,
  ) {
    const s = this.state;
    // Effective cause: explicit arg → envelope cause → 'incomplete'
    const eff: PassCause = cause ?? s.activePassState?.cause ?? 'incomplete';
    // Update envelope so any downstream consumer (replay, stats) sees the final cause
    if (s.activePassState) s.activePassState.cause = eff;
    // Map cause → commentary key
    const key: CommentaryCtx =
      eff === 'overthrown'   ? 'overthrown' :
      eff === 'dropped'      ? 'dropped_pass' :
      eff === 'broken_up'    ? 'broken_up' :
      eff === 'batted'       ? 'batted' :
                               'incomplete';
    this.showCommentary(getCommentary(key));
    // Ref nearest the ball signals incomplete (arms swept low) for 1.5s
    this._signalRefs('incomplete', 1.5, this.ball.x, this.ball.y);
    this.endPlay(0, resultText);
  }

  /**
   * Defender intercepts the pass.
   *  - liveReturn=true: defender becomes carrier, play stays live (tip-INT runback)
   *  - liveReturn=false: switchPossession + phase=turnover (standard pick)
   * Always: credits passAtt + passInt to QB and ints to defender (single site),
   * mutates ball + carrier flags, fires particles + commentary.
   */
  private _resolveInterception(opts: {
    defender: Player;
    location: { x: number; y: number };
    userOnOffense: boolean;
    liveReturn: boolean;
    particles?: { count: number; color: string };
  }) {
    const { defender, location, userOnOffense, liveReturn } = opts;
    const s = this.state;
    // ── Stat credit (single site — was duplicated in 3 places) ──
    this.addStat(defender, "ints", 1);
    const qb = this.players.find((p) => p.role === "QB" && p.isOffense);
    if (qb) {
      this.addStat(qb, "passAtt", 1);
      this.addStat(qb, "passInt", 1);
    }
    // ── Possession transfer ──
    defender.isCarrier = true;
    defender.isOffense = true;
    defender.facingRight = false;
    defender.isUserControlled = !userOnOffense;
    this.ball.inFlight = false;
    this.ball.landed = false;
    this.ball.carrier = defender;
    // ── FX + commentary ──
    const p = opts.particles ?? { count: 14, color: "#ff4444" };
    this.spawnParts(location.x, location.y, p.count, p.color, "hit");
    this.showCommentary(getCommentary("interception"));
    // ── Phase routing ──
    if (liveReturn) {
      // Tip-INT: play continues live; possession flip happens at tackle/score
      s.phase = "live";
    } else {
      s.turnoverText = "⚡ INTERCEPTION!";
      this.switchPossession();
      s.resultText = "Intercepted!";
      s.phase = "turnover";
      s.phaseTimer = 0;
    }
  }

  /**
   * Carrier fumbles and defender recovers. Single site for fumble outcome.
   * Note: stat-credit hooks (forcedFumbles / fumblesRec) are TODO — current
   * engine doesn't track them yet. Possession flip + commentary + FX unified.
   */
  private _resolveFumble(opts: {
    carrier: Player;
    recoverer: Player;
    location: { x: number; y: number };
  }) {
    const { carrier, recoverer, location } = opts;
    const s = this.state;
    // ── Carrier loses the ball ──
    carrier.isTackled = true;
    carrier.vx = 0;
    carrier.vy = 0;
    carrier.isCarrier = false;
    // ── Defender recovers at contact point ──
    this.ball.x = location.x;
    this.ball.y = location.y;
    this.ball.inFlight = false;
    this.ball.landed = false;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.carrier = recoverer;
    // ── FX + commentary (was mislabeled as 'interception' before SMFE) ──
    this.spawnParts(location.x, location.y, 18, "#ff4444", "hit");
    this.spawnParts(location.x, location.y, 12, "#ffe066", "star");
    this.camera.shakeMag = 16;
    this.showCommentary(getCommentary("fumble"));
    // ── Possession + phase ──
    s.turnoverText = "💥 FUMBLE — RECOVERED!";
    s.resultText = "Forced fumble!";
    this.switchPossession();
    s.phase = "turnover";
    s.phaseTimer = 0;
  }

  // ─── END PLAY ────────────────────────────────────────
  private endPlay(gainYds: number, overrideText: string) {
    const s = this.state;
    // Reset block tracking for next play
    this.hadEngagedBlock = false;
    // SMFE Phase B — clear pass envelope + scramble flags for next play
    s.activePassState = null;
    // SMFE Phase C — clear play envelope (re-initialized at next setupPlay)
    s.activePlayState = null;
    this._qbForceScramble = false;
    this._qbScrambleEndAt = 0;
    // SMFE Trench System — clear stunt pairings (re-assigned next setupPlay)
    this._stuntPairs = [];
    s.lastGainYards = gainYds;
    // Stadium System: register field wear at the carrier's final position
    this._registerWorldWear();
    // Clear the CPU's defensive call so a fresh, situational pick fires next snap
    s.selectedDefPlay = null;
    s.fieldPosition = clamp(s.snapFieldPosition + gainYds, 0, 100);
    let txt = overrideText;
    if (!txt) {
      if (gainYds > 0) txt = `+${gainYds} yd${gainYds !== 1 ? "s" : ""}`;
      else if (gainYds < 0)
        txt = `${gainYds} yd${gainYds !== -1 ? "s" : ""} loss`;
      else txt = "No gain";
    }
    // Reset the play clock for the next snap
    s.playClock = 25;
    s.delayOfGameFlag = false;

    // ── Per-player stat accrual ─────────────────────────────────
    {
      const carrier = this.players.find((p) => p.isCarrier);
      if (carrier && carrier.isOffense) {
        const isPass = s.selectedPlay && !s.selectedPlay.isRun;
        const isTD = s.fieldPosition >= 100;
        const isSack = isPass && carrier.role === "QB"; // QB still has the ball at end of a pass play
        if (isSack) {
          // SACK — credit sack to closest defender; QB takes a passAtt below.
          // Do NOT credit a QB rush attempt for sacks.
          const sacker = this.players
            .filter((p) => !p.isOffense)
            .reduce<typeof carrier | null>(
              (best, d) =>
                !best || d2(d.x, d.y, carrier.x, carrier.y) < d2(best.x, best.y, carrier.x, carrier.y)
                  ? d
                  : best,
              null,
            );
          if (sacker) {
            this.addStat(sacker, "sacks", 1);
            this.addStat(sacker, "tackles", 1);
          }
        } else if (isPass && (carrier.role === "WR" || carrier.role === "TE" || carrier.role === "RB")) {
          // Completed pass to this carrier
          this.addStat(carrier, "rec", 1);
          this.addStat(carrier, "recYds", Math.max(0, gainYds));
          if (isTD) this.addStat(carrier, "recTD", 1);
          const qb = this.players.find((pl) => pl.role === "QB");
          if (qb) {
            this.addStat(qb, "passComp", 1);
            this.addStat(qb, "passYds", Math.max(0, gainYds));
            if (isTD) this.addStat(qb, "passTD", 1);
          }
        } else {
          // Rush — RB/WR/QB scramble on a designed run
          this.addStat(carrier, "rushAtt", 1);
          this.addStat(carrier, "rushYds", gainYds);
          if (isTD) this.addStat(carrier, "rushTD", 1);
        }
        // Tackle credit on any non-sack tackled carrier
        if (!isSack && carrier.isTackled) {
          // Tackle credit to closest defender
          const tk = this.players
            .filter((p) => !p.isOffense)
            .reduce<typeof carrier | null>(
              (best, d) =>
                !best || d2(d.x, d.y, carrier.x, carrier.y) < d2(best.x, best.y, carrier.x, carrier.y)
                  ? d
                  : best,
              null,
            );
          if (tk) this.addStat(tk, "tackles", 1);
        }
      }
      // Incomplete pass — credit pass attempt only
      if (overrideText === "Incomplete Pass") {
        const qb = this.players.find((pl) => pl.role === "QB");
        if (qb) this.addStat(qb, "passAtt", 1);
      } else if (s.selectedPlay && !s.selectedPlay.isRun) {
        const qb = this.players.find((pl) => pl.role === "QB");
        if (qb) this.addStat(qb, "passAtt", 1);
      }
    }

    // ── Risk-based injury system: InjuryChance = HitSeverity × Fatigue × Durability × PositionRisk ──
    {
      const c = this.players.find((p) => p.isCarrier && p.isTackled);
      if (c && c.role !== "QB") {
        // Position risk multiplier (heavy-contact positions are most vulnerable)
        const POS_RISK: Record<string, number> = { RB: 1.5, LB: 1.4, DL: 1.2, WR: 1.1, TE: 1.1 };
        const injDurability = rate(c, 'inj', 70);                          // higher = more durable
        const injBase = Math.max(0.15, 1 - injDurability / 100);           // 0.15 (elite) → 0.65 (fragile)
        const fatigueFactor = 1 + Math.max(0, (60 - c.stamina) / 60);     // spikes below 60 stamina
        const posRisk = POS_RISK[c.role] ?? 1.0;
        const hitSev = this._lastHitSeverity;                               // 0.2-1.0 from checkTackle
        const injChance = clamp(injBase * fatigueFactor * posRisk * hitSev * 0.10, 0, 0.22);
        if (Math.random() < injChance) {
          const team = c.isOffense ? s.possession : (s.possession === "home" ? "away" : "home");
          const teamName = team === "home" ? s.homeTeam.abbr : s.awayTeam.abbr;
          s.playerOutText = `🚑 ${teamName} ${c.role} #${c.number} ${c.name} has left the game`;
          s.playerOutTimer = 4.5;
          this.injuredOut.add(`${team}|${c.role}|${c.number}`);
        }
      }
    }
    // ── Drain per-play fatigue for all active players ──
    this._drainPostPlayFatigue();
    // Check for penalty flag
    const pen = this.checkPenalty(gainYds);
    if (pen) {
      txt = `🟡 ${pen}`;
      s.penaltyFlag = true;
      this.throwFlagFromNearestRef();
    } else s.penaltyFlag = false;

    // ── MOMENTUM accrual (signature plays fill the meter) ────────────
    {
      const carrier = this.players.find((p) => p.isCarrier);
      const carrierName = carrier?.name ?? "";
      const isSignature =
        /\b(J\. Dart|C\. Skattebo|C\. Ward)\b/.test(carrierName);
      let pts = 0;
      if (s.fieldPosition >= 100)         pts += 50; // touchdown
      else if (gainYds >= 20)             pts += 30;
      else if (gainYds >= 12)             pts += 18;
      else if (gainYds >= 6)              pts += 8;
      if (isSignature && gainYds >= 6)    pts += 20; // signature "celly" bonus
      if (gainYds < 0)                    pts -= 5;  // defense forced TFL
      if (pts !== 0) this.addMomentum(s.possession, pts);
      // Sacks / TFLs give defense momentum too
      if (gainYds < -2) {
        const def = s.possession === "home" ? "away" : "home";
        this.addMomentum(def, 14);
      }
    }

    if (s.fieldPosition >= 100) {
      this.onTouchdown();
      return;
    }
    if (s.fieldPosition <= 0) {
      if (s.possession === "home") s.awayScore += 2;
      else s.homeScore += 2;
      txt = "⚠ SAFETY — 2 pts!";
    }

    // Sequencing: track consecutive run gains for sideline hype
    const isRun = s.selectedPlay?.isRun ?? false;
    s.lastPlayIsRun = isRun;
    if (isRun && gainYds >= 5)
      s.consecutiveRunGains = (s.consecutiveRunGains ?? 0) + 1;
    else s.consecutiveRunGains = 0;
    // Smart CPU coaching — after 3 successful runs in a row, the CPU shifts
    // to a run-stop call on the NEXT snap and a banner warns the user.
    if (s.consecutiveRunGains >= 3) {
      s.cpuAdjustWarning = true;
      s.cpuAdjustTimer = 4.0;
    }

    // Sideline reaction
    if (gainYds >= 15 || s.fieldPosition >= 100) {
      s.sidelineReaction = "celebrate";
      s.sidelineTimer = 3;
    } else if (gainYds < 0) {
      s.sidelineReaction = "groan";
      s.sidelineTimer = 2;
    } else {
      s.sidelineReaction = "none";
      s.sidelineTimer = 0;
    }

    s.distance -= gainYds;
    if (s.distance <= 0) {
      s.down = 1;
      s.distance = 10;
      s.firstDownMarker = Math.min(100, s.fieldPosition + 10); this._signalRefs('first_down', 1.6);
      txt += "\u2014FIRST DOWN!";
      this.showCommentary(getCommentary("first_down"));
    } else {
      s.down++;
      if (s.down > 4) {
        s.turnoverText = "TURNOVER ON DOWNS";
        // Defense (current possessor BEFORE the swap) just got a 4th-down stop —
        // trigger the team-wide "Zombieland" celebration and a momentum spike.
        const stoppingTeam: "home" | "away" =
          s.possession === "home" ? "away" : "home";
        s.celebrationName = "Zombieland";
        s.celebrationTimer = 2.6;
        this.addMomentum(stoppingTeam, 35);
        this.switchPossession();
        s.resultText = txt;
        s.phase = "turnover";
        s.phaseTimer = 0;
        return;
      }
    }
    s.timeRemaining -= Math.max(5, rnd(5, 14));
    if (s.timeRemaining <= 0) {
      s.quarter++;
      s.timeRemaining = 180;
      if (s.quarter > 4) {
        s.phase = "game_over";
        return;
      }
      if (s.quarter === 3) {
        s.kickingTeam = s.kickingTeam === "home" ? "away" : "home";
        s.possession = s.kickingTeam === "home" ? "away" : "home";
        s.down = 1;
        s.distance = 10;
        s.phase = "kickoff";
        s.phaseTimer = 0;
        this.players = [];
        return;
      }
    }
    s.resultText = txt;
    // Sack / big TFL → run instant replay before the result screen
    const isPassPlay = !s.selectedPlay?.isRun;
    const isSack = isPassPlay && gainYds <= -1;
    const isBigTFL = !isPassPlay && gainYds <= -3;
    if ((isSack || isBigTFL) && !pen) {
      s.phase = "result";        // post-replay phase
      s.phaseTimer = 0;
      this.camera.targetZoom = 1.0;
      this.enterReplay("result", "SACK");
      return;
    }
    s.phase = "result";
    s.phaseTimer = 0;
    this.camera.targetZoom = 1.0;
  }

  private onTouchdown() {
    const s = this.state;
    // Capture pre-TD score for count-up animation, then add the 7
    this.tdScoreFromHome = s.homeScore;
    this.tdScoreFromAway = s.awayScore;
    if (s.possession === "home") s.homeScore += 7;
    else s.awayScore += 7;
    // All three refs raise both arms for the touchdown signal (held 2.5s)
    for (const r of this.refs) { r.transientSignal = 'touchdown'; r.signalT = 2.5; }
    this.tdScoreToHome = s.homeScore;
    this.tdScoreToAway = s.awayScore;
    s.fieldPosition = 100;
    this.spawnParts(this.ball.x, this.ball.y, 55, "#FFD700", "confetti");
    this.spawnParts(this.ball.x, this.ball.y, 25, "#fff", "star");
    // Stronger punch on the score moment (was 10) — feels televised
    this.camera.shakeMag = 18;
    this.showCommentary(getCommentary("touchdown"));
    // Determine signature celebration based on the actual ball carrier
    const carrier = this.players.find((p) => p.isCarrier);
    const cname = carrier?.name ?? "";
    if (cname.includes("J. Dart"))           s.celebrationName = "Rakai Dance";
    else if (cname.includes("C. Skattebo"))  s.celebrationName = "Backflip Surf";
    else                                      s.celebrationName = "Generic";
    s.celebrationTimer = 3.0;
    // Lock-camera target = scorer's position at the moment of the score.
    if (carrier) {
      this.tdScorerX = carrier.x;
      this.tdScorerY = carrier.y;
    } else {
      this.tdScorerX = this.ball.x;
      this.tdScorerY = this.ball.y;
    }
    // Pump the sideline + roar the crowd
    s.sidelineReaction = "celebrate";
    s.sidelineTimer = 3.0;
    this.playCrowdRoar(1.2);
    s.tdAnimTimer = 0;
    // Punchy zoom-in on the scorer (smaller value = more zoomed-in)
    this.camera.targetZoom = 0.7;
    // Run instant replay first, then transition to the touchdown celebration screen
    this.enterReplay("touchdown", "TOUCHDOWN");
  }
  private switchPossession() {
    const s = this.state;
    // Heat check belongs to the team that earned it. Clear it ONLY if the
    // team losing possession was the holder — otherwise (e.g. defense just
    // forced a 4th-down stop and earned heat check on the same play) the
    // new possessor's heat check survives the swap.
    if (s.heatCheckTeam === s.possession) {
      s.heatCheckTeam = null;
      s.heatCheckTimer = 0;
    }
    s.possession = s.possession === "home" ? "away" : "home";
    s.fieldPosition = clamp(100 - s.fieldPosition, 5, 95);
    s.down = 1;
    s.distance = 10;
    s.firstDownMarker = Math.min(100, s.fieldPosition + 10);
  }
  private doResult(dt: number) {
    this.state.phaseTimer += dt;
    if (this.state.phaseTimer > 2.2) {
      this.state.phase = "play_call";
      this.state.phaseTimer = 0;
      this.players = [];
    }
  }
  private doTouchdown(dt: number) {
    const s = this.state;
    s.phaseTimer += dt;
    s.tdAnimTimer += dt;
    // Camera lock on the scorer for the first 3 seconds of the celebration,
    // then ease back to centerfield for the kickoff transition.
    if (s.phaseTimer < 3.0) {
      const cam = this.camera;
      const hz = CW / 2 / cam.zoom;
      const tx = clamp(this.tdScorerX, hz + 30, FW - hz - 30);
      cam.x = lerp(cam.x, tx, 6 * dt);
      cam.y = lerp(cam.y, this.tdScorerY, 6 * dt);
      cam.targetZoom = 0.95;
    }
    if (Math.random() < 0.4) {
      const cols = [
        "#FFD700",
        "#FF4444",
        "#4444FF",
        "#44FF44",
        "#FF8800",
        "#FF44FF",
      ];
      this.spawnParts(
        rnd(200, 800),
        rnd(100, 300),
        2,
        cols[Math.floor(Math.random() * cols.length)],
        "confetti",
      );
    }
    if (s.phaseTimer > 3.5) {
      this.switchPossession();
      s.kickingTeam = s.possession === "home" ? "away" : "home";
      s.fieldPosition = 20;
      s.down = 1;
      s.distance = 10;
      s.firstDownMarker = 30;
      s.phase = "kickoff";
      s.phaseTimer = 0;
      this.players = [];
      this.camera.targetZoom = 1.0;
    }
  }
  private doTurnover(dt: number) {
    this.state.phaseTimer += dt;
    if (this.state.phaseTimer > 2.8) {
      this.state.phase = "play_call";
      this.state.phaseTimer = 0;
      this.players = [];
    }
  }

  // ─── PHYSICS ─────────────────────────────────────────
  private applyInput(p: ColoredPlayer, dt: number) {
    let ax = 0,
      ay = 0;
    if (this.keys.has("a") || this.keys.has("ArrowLeft")) ax -= ACCEL;
    if (this.keys.has("d") || this.keys.has("ArrowRight")) ax += ACCEL;
    if (this.keys.has("w") || this.keys.has("ArrowUp")) ay -= ACCEL;
    if (this.keys.has("s") || this.keys.has("ArrowDown")) ay += ACCEL;
    const isSprinting =
      (this.keys.has("Shift") ||
        this.keys.has("ShiftLeft") ||
        this.keys.has("ShiftRight")) &&
      p.stamina > 5;
    // Sprint boost — Scramblers get the bigger jump but both retuned
    // down (was 1.45 / 1.25) so sprint feels like a meaningful gear,
    // not a teleport. Keeps the Scrambler-vs-others gap proportional.
    const sprintBoost = p.style === "Scrambler" ? 1.28 : 1.16;
    // Power Boost (R) — hold-momentary burst on top of sprint, costs 25 stamina + 3s CD
    if ((this.keysJP.has('r') || this.keysJP.has('R')) && p.boostCooldown <= 0 && p.stamina > 30) {
      p.boostTimer = 0.7;
      p.boostCooldown = 3.0;
      p.stamina = Math.max(0, p.stamina - 25);
      this.spawnParts(p.x, p.y, 8, '#ff6644', 'hit');
      this.spawnParts(p.x, p.y, 4, '#ffffff', 'star');
    }
    // Power Boost — short burst on top of sprint. Was 1.45×, retuned
    // to 1.22× so it stacks readably with sprint instead of doubling
    // perceived speed.
    const boostMult = p.boostTimer > 0 ? 1.22 : 1.0;
    const effectiveMax = (isSprinting ? p.maxSpeed * sprintBoost : p.maxSpeed) * boostMult;
    // Hit-Stick attempt: defender controlled, presses Space when carrier within 38px
    if (!p.isOffense && (this.keysJP.has(' ') || this.keysJP.has('Space')) && p.hitStickTimer <= 0) {
      const carrier = this.players.find(c => c.isCarrier && !c.isTackled);
      if (carrier) {
        const dx = carrier.x - p.x, dy = carrier.y - p.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 38) {
          p.hitStickTimer = 0.22;
          // Lunge toward the carrier — commits the defender (risk if they miss)
          if (dist > 0.01) {
            p.vx += (dx / dist) * 90;
            p.vy += (dy / dist) * 90;
          }
        }
      }
    }
    if (isSprinting && (ax !== 0 || ay !== 0))
      p.stamina = Math.max(0, p.stamina - 18 * dt);
    else p.stamina = Math.min(100, p.stamina + 8 * dt);
    p.vx += ax * dt;
    p.vy += ay * dt;
    const spd = Math.sqrt(p.vx ** 2 + p.vy ** 2);
    if (spd > effectiveMax) {
      p.vx = (p.vx / spd) * effectiveMax;
      p.vy = (p.vy / spd) * effectiveMax;
    }
    if (ax > 0) p.facingRight = true;
    else if (ax < 0) p.facingRight = false;
  }

  private doPhysics(dt: number) {
    const fr = this.getFriction();
    for (const p of this.players) {
      // Tick all timers FIRST so cooldowns continue ticking even on tackled players
      if (p.jukeCooldown  > 0) p.jukeCooldown  = Math.max(0, p.jukeCooldown  - dt);
      if (p.hurdleTimer   > 0) p.hurdleTimer   = Math.max(0, p.hurdleTimer   - dt);
      if (p.stiffArmTimer > 0) p.stiffArmTimer = Math.max(0, p.stiffArmTimer - dt);
      if (p.boostTimer    > 0) p.boostTimer    = Math.max(0, p.boostTimer    - dt);
      if (p.boostCooldown > 0) p.boostCooldown = Math.max(0, p.boostCooldown - dt);
      if (p.hitStickTimer > 0) p.hitStickTimer = Math.max(0, p.hitStickTimer - dt);
      if (p.isTackled) continue;
      p.vx *= fr;
      p.vy *= fr;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.x = clamp(p.x, 8, FW - 8);
      p.y = clamp(p.y, 26, FH - 26);
    }
    // Tick down the last-tackle HUD chip
    if (this.state.lastTackleHudTimer > 0) {
      this.state.lastTackleHudTimer = Math.max(0, this.state.lastTackleHudTimer - dt);
      if (this.state.lastTackleHudTimer === 0) this.state.lastTackleType = undefined;
    }
    // Tick down the CPU adjustment warning banner
    if (this.state.cpuAdjustTimer > 0) {
      this.state.cpuAdjustTimer = Math.max(0, this.state.cpuAdjustTimer - dt);
      if (this.state.cpuAdjustTimer === 0) this.state.cpuAdjustWarning = false;
    }
  }

  // ─── BALL-CARRIER MOVES (J/L juke, Space hurdle, E stiff-arm) ──
  // Called from the live phase only when the user controls the carrier.
  private doCarrierMoves(carrier: ColoredPlayer, _dt: number) {
    // Juke L/R — instant 15px lateral burst with a 400ms cooldown
    if (carrier.jukeCooldown <= 0) {
      if (this.keysJP.has("j") || this.keysJP.has("J")) {
        carrier.y -= 15;
        carrier.vy -= 80;
        carrier.jukeCooldown = 0.4;
        this.spawnParts(carrier.x, carrier.y, 4, "#ffffff", "turf");
      } else if (this.keysJP.has("l") || this.keysJP.has("L")) {
        carrier.y += 15;
        carrier.vy += 80;
        carrier.jukeCooldown = 0.4;
        this.spawnParts(carrier.x, carrier.y, 4, "#ffffff", "turf");
      }
    }
    // Hurdle — 500ms of full tackle immunity (player flashes gold)
    if ((this.keysJP.has(" ") || this.keysJP.has("Space")) && carrier.hurdleTimer <= 0) {
      carrier.hurdleTimer = 0.5;
      this.spawnParts(carrier.x, carrier.y - 4, 6, "#ffe066", "star");
    }
    // Stiff-arm — knock-back pulse on any defender within 20px, briefly stuns them
    if (this.keysJP.has("e") || this.keysJP.has("E")) {
      let hit = false;
      for (const def of this.players) {
        if (def.isOffense || def.isTackled) continue;
        const dx = def.x - carrier.x, dy = def.y - carrier.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 20 && dist > 0.01) {
          const nx = dx / dist, ny = dy / dist;
          def.vx += nx * 220;
          def.vy += ny * 220;
          def.stiffArmTimer = 0.45;
          hit = true;
        }
      }
      if (hit) {
        this.spawnParts(carrier.x, carrier.y, 8, "#ff6b6b", "hit");
        this.camera.shakeMag = Math.max(this.camera.shakeMag, 3);
      }
    }
  }

  private doBallPhysics(dt: number) {
    if (!this.ball.inFlight) return;
    this.ball.x += this.ball.vx * dt;
    // Wind drift — subtle lateral push on passes. Grows on long throws.
    this.ball.vx += this.state.windX * 0.004 * dt;
    this.ball.y += this.ball.vy * dt;
    this.ball.vz -= GRAVITY * dt;
    this.ball.z += this.ball.vz * dt;
    this.ball.spin *= 0.975;
    if (this.ball.z <= 0) {
      this.ball.z = 0;
      if (Math.abs(this.ball.vz) > 60) {
        this.ball.vz *= -0.32;
        this.ball.vx *= 0.65;
        this.ball.vy *= 0.65;
        this.spawnParts(this.ball.x, this.ball.y, 4, "#7ec850", "turf");
      } else {
        this.ball.vz = 0;
        this.ball.inFlight = false;
        this.ball.landed = true;
      }
    }
    this.ball.shadow = this.ball.z;
  }

  // ─── AI ──────────────────────────────────────────────
  private doAI(dt: number, ballInAir: boolean) {
    // Playbook Lab: defense stands back so user can freely test routes and plays
    if (this.state.practiceLabMode) return;
    const ds = DIFF[this.state.difficulty];
    const carrier = this.players.find((p) => p.isCarrier && !p.isTackled);
    const defFormation = this.state.selectedDefPlay?.id ?? "man_coverage";
    const isRunPlay = this.state.selectedPlay?.isRun ?? false;
    const runDelay = isRunPlay && this.state.phaseTimer < 1.5;
    // aiPassRush slider affects rush speed (0.6-1.4x multiplier)
    const rushMult = 0.6 + (this.state.sliders.aiPassRush / 100) * 0.8;

    // ── CARRIER SWARM PURSUIT ──────────────────────────────────────────
    // When the ball is loose downfield (carrier past LOS), every off-screen
    // and idle defender hustles directly at the carrier. This sits OUTSIDE
    // formation logic so a 30-yard breakaway isn't tracked by only the deep
    // safety — the whole defense becomes pursuit. Important: applies even
    // when the user controls the offense (defenders don't get lazy because
    // a human is at the wheel). Skips user-controlled defender + tackled.
    if (carrier && !carrier.isTackled) {
      const losX = PF_X0 + this.state.snapFieldPosition * YARD;
      const carrierPastLOS = carrier.x - losX > 22;
      if (carrierPastLOS) {
        for (const d of this.players) {
          if (d.isOffense || d.isTackled || d.isUserControlled) continue;
          // NOTE: d2() in this file is Euclidean (misleading name) — use directly.
          const dist = d2(d.x, d.y, carrier.x, carrier.y);
          if (dist < 1 || dist > 320) continue;
          const dxC = (carrier.x - d.x) / dist;
          const dyC = (carrier.y - d.y) / dist;
          // Closer defenders chase harder; falloff is linear
          const urgency = clamp(1 - dist / 320, 0.15, 1.0);
          const accel = d.maxSpeed * ds.speed * 0.85 * urgency;
          d.vx += dxC * accel * dt;
          d.vy += dyC * accel * dt;
        }
      }
    }

    for (const p of this.players) {
      if (p.isUserControlled || p.isTackled || p.isOffense) continue;
      const spd = p.maxSpeed * ds.speed * rushMult;

      if (runDelay && (p.role === "DL" || p.role === "LB")) {
        p.vx *= 0.82;
        p.vy *= 0.82;
        continue;
      }

      // Run Contain — DEs widen out to bottle up the perimeter on outside runs
      if (defFormation === "run_contain") {
        if (p.role === "DL") {
          // Edge DLs (those farthest from the center y) fly to the sideline edge
          const isEdge = Math.abs(p.y - FH / 2) > 18;
          if (isEdge) {
            const wideY = p.y < FH / 2 ? 70 : FH - 70;
            this.moveToward(p, p.x + 18, wideY, spd * 0.95, dt);
            continue;
          } else if (carrier) {
            // Interior DLs collapse on the carrier
            const ip = this.intercept(p, carrier, spd * 0.95, ds.pursuit * 0.85);
            this.moveToward(p, ip.x, ip.y, spd * 0.95, dt);
            continue;
          }
        } else if (p.role === "LB" && carrier) {
          // LBs stay disciplined and shadow the carrier
          this.moveToward(p, carrier.x - 18, carrier.y, spd * 0.85, dt);
          continue;
        }
      }
      if (defFormation === "engage_8") {
        if (p.role === "DL" || p.role === "LB") {
          const tgt = carrier ?? this.players.find((q) => q.role === "QB");
          if (tgt) {
            const ip = this.intercept(p, tgt, spd * 1.2, ds.pursuit);
            this.moveToward(p, ip.x, ip.y, spd * 1.2, dt);
          }
        } else if (carrier)
          this.moveToward(p, carrier.x, carrier.y, spd * 0.8, dt);
        continue;
      }
      if (defFormation === "zone_blitz") {
        if (p.role === "DL") {
          const tgt = carrier ?? this.players.find((q) => q.role === "QB");
          if (tgt) {
            const ip = this.intercept(p, tgt, spd, ds.pursuit);
            this.moveToward(p, ip.x, ip.y, spd, dt);
          }
        } else if (p.role === "LB") {
          const QB = this.players.find((q) => q.role === "QB");
          if (QB) {
            const ip = this.intercept(p, QB, spd, ds.pursuit);
            this.moveToward(p, ip.x, ip.y, spd, dt);
          }
        } else if (p.role === "CB") {
          const zx = PF_X0 + this.state.fieldPosition * YARD + 100;
          this.moveToward(p, zx, p.y, spd * 0.55, dt);
        } else if (p.role === "S") {
          if (ballInAir) {
            const [lx, ly] = this.landingZone();
            this.moveToward(p, lx, ly, spd, dt);
          } else if (carrier)
            this.moveToward(p, carrier.x, carrier.y, spd * 0.9, dt);
        }
        continue;
      }
      if (defFormation === "cover_3") {
        if (p.role === "DL") {
          const tgt = carrier ?? this.players.find((q) => q.role === "QB");
          if (tgt) {
            const ip = this.intercept(p, tgt, spd, ds.pursuit);
            this.moveToward(p, ip.x, ip.y, spd, dt);
          }
        } else if (p.role === "LB") {
          if (carrier) {
            const ip = this.intercept(p, carrier, spd * 0.9, ds.pursuit);
            this.moveToward(p, ip.x, ip.y, spd * 0.9, dt);
          }
        } else {
          const deepX = PF_X0 + this.state.fieldPosition * YARD + 200;
          this.moveToward(p, deepX, p.y, spd * 0.5, dt);
        }
        continue;
      }
      // Quarter (4 DBs — prevent scheme, soft rush)
      if (defFormation === "quarter") {
        if (p.role === "DL") {
          const tgt = carrier ?? this.players.find((q) => q.role === "QB");
          if (tgt) {
            const ip = this.intercept(p, tgt, spd * 0.65, ds.pursuit);
            this.moveToward(p, ip.x, ip.y, spd * 0.65, dt);
          }
        } else if (p.role === "LB") {
          const zx = PF_X0 + this.state.fieldPosition * YARD + 90;
          this.moveToward(p, zx, p.y, spd * 0.6, dt);
        } else {
          if (ballInAir) {
            const [lx, ly] = this.landingZone();
            this.moveToward(p, lx, ly, spd, dt);
          } else {
            const deepX = PF_X0 + this.state.fieldPosition * YARD + 240;
            this.moveToward(p, deepX, p.y, spd * 0.5, dt);
          }
        }
        continue;
      }
      // Nickel Blitz (5 DBs, LBs blitz from wide outside angles)
      if (defFormation === "nickel_blitz") {
        if (p.role === "DL") {
          const tgt = carrier ?? this.players.find((q) => q.role === "QB");
          if (tgt) {
            const ip = this.intercept(p, tgt, spd * 1.1, ds.pursuit);
            this.moveToward(p, ip.x, ip.y, spd * 1.1, dt);
          }
        } else if (p.role === "LB") {
          const tgt = carrier ?? this.players.find((q) => q.role === "QB");
          if (tgt) {
            const wideOff = p.id % 2 === 0 ? -70 : 70;
            const ip = this.intercept(p, tgt, spd * 1.15, ds.pursuit);
            this.moveToward(p, ip.x, ip.y + wideOff, spd * 1.15, dt);
          }
        } else if (p.role === "CB") {
          const cid = p.coverTarget,
            cov = cid !== null ? this.players.find((q) => q.id === cid) : null;
          if (ballInAir) {
            const [lx, ly] = this.landingZone();
            this.moveToward(p, lx, ly, spd * 1.05, dt);
          } else if (cov) this.moveToward(p, cov.x + 12, cov.y, spd, dt);
          else if (carrier)
            this.moveToward(p, carrier.x, carrier.y, spd * 0.8, dt);
        } else {
          if (ballInAir) {
            const [lx, ly] = this.landingZone();
            this.moveToward(p, lx, ly, spd, dt);
          } else if (carrier) {
            const ip = this.intercept(p, carrier, spd, ds.pursuit);
            this.moveToward(p, ip.x, ip.y, spd, dt);
          }
        }
        continue;
      }
      // Goal Line (everyone crashes middle gaps hard)
      if (defFormation === "goal_line") {
        const tgt =
          carrier ??
          this.players.find((q) => q.role === "RB" && q.isOffense) ??
          this.players.find((q) => q.role === "QB");
        if (!tgt) continue;
        const gapOff =
          p.role === "DL"
            ? p.id % 2 === 0
              ? -14
              : 14
            : p.role === "LB"
              ? 0
              : p.id % 2 === 0
                ? -24
                : 24;
        const ip = this.intercept(p, tgt, spd * 1.2, ds.pursuit);
        this.moveToward(p, ip.x, ip.y + gapOff, spd * 1.2, dt);
        continue;
      }
      // Man coverage (default)
      if (p.role === "DL") {
        const tgt = carrier ?? this.players.find((q) => q.role === "QB");
        if (!tgt) continue;
        const ip = this.intercept(p, tgt, spd, ds.pursuit);
        let targetX = ip.x, targetY = ip.y;
        if (isRunPlay && !runDelay) {
          // Run defense: gap angle approach
          targetY += p.id % 2 === 0 ? -35 : 35;
        } else if (!isRunPlay) {
          // ── Pass Rush Move trajectories ──
          const t = this.state.phaseTimer;
          const rm = this.rushMoves.get(p.id) ?? 'bull';
          const sideDir = p.y < FH / 2 ? -1 : 1;
          // ── STUNT / TWIST EXECUTION ──
          // If this rusher has a stunt partner, after t≥0.4s they swap rush
          // lanes: the inside player loops outside while the outside player
          // crosses underneath. Creates believable T/E or E/T twists.
          if (p.stuntPartner != null && t > 0.4) {
            const partner = this.players.find(q => q.id === p.stuntPartner);
            if (partner && !partner.isTackled) {
              // Swap aim toward partner's original lane y
              targetY = partner.y;
              // Add a visible arc so the loop is readable (sin wave 0→0 over 0.4–1.0s)
              const arcT = clamp((t - 0.4) / 0.6, 0, 1);
              targetY += -sideDir * 18 * Math.sin(arcT * Math.PI);
            }
          } else if (rm === 'swim' && t > 0.30) {
            // Swim move: dip around blocker with a lateral wave
            targetY += sideDir * 34 * Math.sin(Math.max(0, t - 0.30) * 2.4);
          } else if (rm === 'rip') {
            // Rip: tight low-angle rush from outside shoulder
            targetY += sideDir * 24;
          } else if (rm === 'spin' && t > 0.55) {
            // Spin: burst lateral then reversal toward inside gap
            const spinDir = t < 0.90 ? -sideDir : sideDir;
            targetY += spinDir * 28;
          }
          // bull: straight line — no modifier
        }
        this.moveToward(p, targetX, targetY, spd, dt);
      } else if (p.role === "LB") {
        if (carrier) {
          const ip = this.intercept(p, carrier, spd * 0.9, ds.pursuit);
          const yOff = isRunPlay ? (p.id % 2 === 0 ? -28 : 28) : 0;
          this.moveToward(p, ip.x, ip.y + yOff, spd * 0.9, dt);
        } else {
          // No carrier yet (pass play, QB still in pocket): drop into zone
          const QB = this.players.find(q => q.role === "QB" && q.isOffense);
          const zoneX = QB ? QB.x + 55 : PF_X0 + this.state.fieldPosition * YARD + 80;
          const zoneY = p.y < FH / 2 ? FH * 0.34 : FH * 0.66;
          this.moveToward(p, zoneX, zoneY, spd * 0.52, dt);
        }
      } else if (p.role === "CB") {
        const cid = p.coverTarget,
          cov = cid !== null ? this.players.find((q) => q.id === cid) : null;
        if (ballInAir) {
          const [lx, ly] = this.landingZone();
          this.moveToward(p, lx, ly, spd, dt);
        } else if (cov) this.moveToward(p, cov.x + 22, cov.y, spd * 0.93, dt);
        else if (carrier)
          this.moveToward(p, carrier.x, carrier.y, spd * 0.7, dt);
      } else if (p.role === "S") {
        if (ballInAir) {
          const [lx, ly] = this.landingZone();
          this.moveToward(p, lx, ly, spd, dt);
        } else if (carrier) {
          const ip = this.intercept(p, carrier, spd * 0.88, ds.pursuit);
          this.moveToward(p, ip.x, ip.y, spd * 0.88, dt);
        } else {
          // No ball in air, no carrier: track deepest threat / play centerfield
          const deepThreat = this.players
            .filter(q => q.isOffense && !q.isTackled &&
              (q.role === "WR" || q.role === "TE") && q.routeActive)
            .sort((a, b) => b.x - a.x)[0];
          if (deepThreat) {
            this.moveToward(p, deepThreat.x - 28, deepThreat.y, spd * 0.68, dt);
          } else {
            // Centerfield: drift to deep coverage zone
            const deepX = PF_X0 + this.state.fieldPosition * YARD + 195;
            this.moveToward(p, deepX, FH / 2, spd * 0.42, dt);
          }
        }
      }
    }
  }

  private landingZone(): [number, number] {
    if (!this.ball.inFlight) return [this.ball.x, this.ball.y];
    const t = this.ball.vz > 0 ? (this.ball.vz * 2) / GRAVITY : 0.4;
    return [
      clamp(this.ball.x + this.ball.vx * t, PF_X0, PF_X1),
      clamp(this.ball.y + this.ball.vy * t, 30, FH - 30),
    ];
  }
  private intercept(
    p: ColoredPlayer,
    tgt: ColoredPlayer,
    spd: number,
    pursuit: number,
  ): Vec2 {
    const dist_ = d2(p.x, p.y, tgt.x, tgt.y),
      t = dist_ / (spd + 1);
    return { x: tgt.x + tgt.vx * t * pursuit, y: tgt.y + tgt.vy * t * pursuit };
  }
  private moveToward(
    p: ColoredPlayer,
    tx: number,
    ty: number,
    spd: number,
    dt: number,
  ) {
    const dx = tx - p.x,
      dy = ty - p.y;
    if (Math.sqrt(dx * dx + dy * dy) < 5) return;
    const [nx, ny] = norm(dx, dy);
    p.vx += nx * ACCEL * 1.6 * dt;
    p.vy += ny * ACCEL * 1.6 * dt;
    const s = Math.sqrt(p.vx ** 2 + p.vy ** 2);
    if (s > spd) {
      p.vx = (p.vx / s) * spd;
      p.vy = (p.vy / s) * spd;
    }
    p.facingRight = dx > 0;
  }

  // SMFE Trench System — Pass-rush advantage formula (spec):
  //   PassRushAdvantage = (Power + Finesse + Speed + Leverage)
  //                     - (Strength + Technique + Awareness + Footwork)
  // Positive = defender winning the rep; negative = blocker winning. Boost
  // adds +18 (acceleration bonus, NOT a collision-disable per spec). All
  // ratings come from the live `Player.ratings` snapshot via `rate()`,
  // defaulting to 70 when the rating is missing.
  private _passRushAdvantage(def: Player, ol: Player): number {
    const power    = rate(def, 'str', 70);
    const finesse  = rate(def, 'psr', 70);
    const speed    = rate(def, 'spd', 70);
    const leverage = rate(def, 'awr', 70);
    const strength  = rate(ol, 'str', 70);
    const technique = rate(ol, 'awr', 70);  // proxy: awareness drives technique
    const awareness = rate(ol, 'awr', 70);
    const footwork  = rate(ol, 'spd', 70);  // proxy: speed drives footwork
    // Normalize by 4 so the score stays in roughly the ±25 range (similar
    // magnitude to the old blockScore formula — keeps resistFactor calibrated).
    const raw = (power + finesse + speed + leverage)
              - (strength + technique + awareness + footwork);
    return raw / 4 + (def.boostTimer > 0 ? 18 : 0);
  }

  // Gap-based blocking: A/B/C gaps; climbs to second level (LBs) after 2s
  // Gap Locking: on RUN plays, blockers stay engaged for an extra 1.5s (4.0s vs 2.5s)
  // Pass Protection: LT/RT dynamically track closest rusher per side; RB chips unblocked blitzers
  private doBlockers(dt: number) {
    const olRoles = new Set(["C", "LG", "RG", "LT", "RT"]);
    const QB = this.players.find((p) => p.role === "QB");
    const carrier = this.players.find((p) => p.isCarrier && !p.isTackled);
    const blockTime = this.state.phaseTimer;
    const isRunPlay = this.state.selectedPlay?.isRun === true;
    // Engagement windows tightened per design: run plays = 2.5s lane window so
    // the RB has a real read+cut opportunity; pass plays = 1.5s so the pocket
    // collapses naturally. Holding longer is unnatural.
    const blockWindow = isRunPlay ? 2.5 : 1.5;
    const blockEffective = blockTime < blockWindow;
    const climbToSecondLevel = blockTime > 2.0;

    // ─── PASS PROTECTION: re-assign targets every frame ──────────
    if (!isRunPlay && QB && blockEffective) {
      // All active pass rushers within threat range, sorted by proximity to QB
      const rushers = this.players
        .filter(p =>
          !p.isOffense && !p.isTackled &&
          (p.role === 'DL' || p.role === 'LB') &&
          d2(p.x, p.y, QB.x, QB.y) < 280
        )
        .sort((a, b) => d2(a.x, a.y, QB.x, QB.y) - d2(b.x, b.y, QB.x, QB.y));

      const assigned = new Set<number>();

      // Tackles first: LT owns rushers above QB (lower y), RT owns rushers below QB (higher y)
      const LT = this.players.find(p => p.role === 'LT');
      const RT = this.players.find(p => p.role === 'RT');
      if (LT) {
        const thr = rushers.find(r => r.y < QB.y && !assigned.has(r.id))
                 ?? rushers.find(r => !assigned.has(r.id));
        if (thr) { LT.blockTarget = thr.id; assigned.add(thr.id); }
      }
      if (RT) {
        const thr = rushers.find(r => r.y >= QB.y && !assigned.has(r.id))
                 ?? rushers.find(r => !assigned.has(r.id));
        if (thr) { RT.blockTarget = thr.id; assigned.add(thr.id); }
      }

      // Interior OL (C, LG, RG): each picks up the closest unassigned rusher
      for (const ol of this.players.filter(p => p.role === 'C' || p.role === 'LG' || p.role === 'RG')) {
        const thr = rushers
          .filter(r => !assigned.has(r.id))
          .sort((a, b) => d2(ol.x, ol.y, a.x, a.y) - d2(ol.x, ol.y, b.x, b.y))[0];
        if (thr) { ol.blockTarget = thr.id; assigned.add(thr.id); }
      }

      // TE edge protection: picks the closest rusher threatening the edge of the pocket
      const TE = this.players.find(p => p.role === 'TE');
      if (TE) {
        const thr = rushers
          .filter(r => !assigned.has(r.id))
          .sort((a, b) => d2(TE.x, TE.y, a.x, a.y) - d2(TE.x, TE.y, b.x, b.y))[0];
        if (thr) { TE.blockTarget = thr.id; assigned.add(thr.id); }
      }

      // RB chip block: if not a carrier and not running a route, chip the closest unblocked rusher
      const RB = this.players.find(p => p.role === 'RB' && !p.isCarrier && !p.routeActive);
      if (RB) {
        const thr = rushers
          .filter(r => !assigned.has(r.id))
          .sort((a, b) => d2(RB.x, RB.y, a.x, a.y) - d2(RB.x, RB.y, b.x, b.y))[0];
        if (thr) { RB.blockTarget = thr.id; assigned.add(thr.id); }
        else RB.blockTarget = null;
      }
    }

    // ─── EXECUTE BLOCKING (apply physics toward targets) ─────────
    // On pass plays: OL + TE + RB-as-protector all move to their assigned targets
    // On run plays: OL only (gap-based, static assignments from setupPlay)
    const blockerFilter = (p: ColoredPlayer) => {
      if (olRoles.has(p.role)) return true;
      if (!isRunPlay && p.role === 'TE') return true;
      if (!isRunPlay && p.role === 'RB' && !p.isCarrier && !p.routeActive) return true;
      // ── RUN-PLAY DOWNFIELD BLOCKING ──
      // On run plays, every non-carrier skill player (WR/TE/non-carrier RB)
      // joins the convoy. After ~0.4s release window, they pick the nearest
      // unblocked defender ahead of the carrier and engage. Creates the
      // "second-level convoy" feel that makes long runs possible.
      if (isRunPlay && p.role === 'TE' && !p.isCarrier) return true;
      if (isRunPlay && p.role === 'WR' && !p.isCarrier) return true;
      if (isRunPlay && p.role === 'RB' && !p.isCarrier) return true;
      return false;
    };

    // ── RUN-PLAY DYNAMIC BLOCK TARGETING ──
    // OL keep their static blockTarget assignments; WR/TE/non-carrier RB get
    // a dynamic assignment each frame on run plays — pick nearest non-OL
    // defender in front of (or near) the carrier.
    if (isRunPlay && blockTime > 0.4) {
      const carrier = this.players.find(p => p.isCarrier && !p.isTackled);
      if (carrier) {
        const downfieldDefs = this.players.filter(d =>
          !d.isOffense && !d.isTackled &&
          (d.role === 'CB' || d.role === 'S' || d.role === 'LB' || d.role === 'DL')
        );
        // Track which defenders are already targeted by an OL/blocker this frame
        const taken = new Set<number>();
        for (const ol of this.players.filter(blockerFilter)) {
          if (olRoles.has(ol.role) && ol.blockTarget != null) taken.add(ol.blockTarget);
        }
        for (const skill of this.players) {
          if (skill.isCarrier || skill.isTackled || !skill.isOffense) continue;
          if (skill.role !== 'WR' && skill.role !== 'TE' && skill.role !== 'RB') continue;
          // Pick nearest available defender that's threatening the carrier's path
          const candidates = downfieldDefs
            .filter(d => !taken.has(d.id))
            // Prefer defenders ahead of or near the carrier (within 70px behind)
            .filter(d => d.x > carrier.x - 70)
            // d2() returns Euclidean distance directly — no sqrt needed.
            .map(d => ({ d, dist: d2(skill.x, skill.y, d.x, d.y) }))
            .sort((a, b) => a.dist - b.dist);
          if (candidates.length > 0 && candidates[0]!.dist < 220) {
            skill.blockTarget = candidates[0]!.d.id;
            taken.add(candidates[0]!.d.id);
            // Stop running the route — switch to blocking
            skill.routeActive = false;
          } else {
            skill.blockTarget = null;
          }
        }
      }
    }

    for (const ol of this.players.filter(blockerFilter)) {
      let targetId = ol.blockTarget;

      // Run play second-level climb: OL re-targets nearest LB after 2s
      if (isRunPlay && climbToSecondLevel && blockTime < blockWindow + 0.5) {
        const lbs = this.players.filter((p) => p.role === "LB" && !p.isTackled);
        if (lbs.length > 0) {
          const nearest = lbs.reduce((a, b) =>
            d2(ol.x, ol.y, a.x, a.y) < d2(ol.x, ol.y, b.x, b.y) ? a : b,
          );
          targetId = nearest.id;
        }
      }

      const def = this.players.find((p) => p.id === targetId);
      if (!def) {
        // No target: RB or TE without assignment drifts toward pocket depth
        if (!isRunPlay && QB && (ol.role === 'RB' || ol.role === 'TE')) {
          this.moveToward(ol, QB.x - 28, QB.y, 80, dt);
        }
        continue;
      }

      const dist_ = d2(ol.x, ol.y, def.x, def.y);
      const engageRange = ol.role === 'RB' ? 28 : 30;
      const approachRange = ol.role === 'RB' ? 90 : 58;
      const approachSpeed = ol.role === 'RB' ? 160 : 90;

      if (dist_ < engageRange && blockEffective) {
        // ── SMFE TRENCH SYSTEM ─────────────────────────────────────────────
        // Spec formula:
        //   PassRushAdvantage = (Power + Finesse + Speed + Leverage)
        //                     - (Strength + Technique + Awareness + Footwork)
        // We approximate the missing rating fields from what the player DB
        // actually carries: power=str, finesse=psr, leverage=awr (situational),
        // strength=str, technique≈awr, footwork≈spd.
        const adv = this._passRushAdvantage(def, ol);
        // Engagement state derived from rush move + advantage. Each state has
        // a distinct visible motion path the spec requires (no teleporting).
        const move = def.rushMove ?? this.rushMoves.get(def.id) ?? 'bull';
        const sideDir = def.y < FH / 2 ? -1 : 1;  // outside shoulder (top=−, bottom=+)
        let state: NonNullable<Player['rushState']>;
        if (adv > 14 && blockTime > 0.6)         state = 'disengage';     // defender breaks free
        else if (Math.abs(adv) <= 6)             state = 'stalemate';     // neither side wins
        else if (adv > 0 && move === 'bull')     state = 'drive';         // push OL backward
        else if (adv > 0 && (move === 'swim' || move === 'rip'))
                                                 state = 'edge_win';      // turn the corner
        else if (adv > 0 && move === 'spin')     state = 'inside_counter';// cross OL face
        else                                     state = 'mirror';        // OL holding firm

        // Velocity resistance — derived from advantage. `adv` is defender-positive
        // (positive = DL winning the rep), so we ADD adv to the base so a winning
        // rusher retains MORE of his velocity. Range: 0.15 (OL dominant, rusher
        // nearly stopped) → 0.78 (DL dominant, barely slowed). Matches old feel.
        let resistFactor = clamp(0.46 + adv / 80, 0.15, 0.78);
        if (def.boostTimer > 0) resistFactor = Math.max(resistFactor, 0.88);
        def.vx *= resistFactor;
        def.vy *= resistFactor;

        // ── VISIBLE FOOTBALL MOVEMENT ─────────────────────────────────────
        // Each engagement state injects a small velocity nudge so the rep
        // *looks* like the spec move (bull collapse, edge bend, inside cross,
        // disengage burst). No teleports — these are continuous accelerations.
        const nudge = 90 * dt; // px/s² applied across one frame
        if (state === 'drive') {
          // Bull rush — push OL backward (toward QB) while DL keeps marching.
          ol.vx -= nudge * 1.4;
          def.vx += nudge * 0.6;
        } else if (state === 'edge_win') {
          // Rip/swim — DL bends around the outside shoulder of the blocker.
          def.vy += sideDir * nudge * 1.6;
          def.vx += nudge * 0.8;
        } else if (state === 'inside_counter') {
          // Spin — DL crosses the blocker's face back toward the inside gap.
          def.vy -= sideDir * nudge * 1.5;
          def.vx += nudge * 0.7;
        } else if (state === 'disengage') {
          // Win — rusher accelerates clear of the block, OL recovers slowly.
          def.vx += nudge * 1.2;
          ol.vx  -= nudge * 0.4;
        } else if (state === 'stalemate') {
          // Neither gives ground — symmetric small damping handled by resistFactor.
        }
        // 'mirror' = OL holds his man, no extra force needed.

        ol.engaged = true;
        ol.engagedTimer = blockTime;
        // Blocker state mirrors the rep outcome for replay/debug labels.
        ol.blockerState = adv < -6 ? 'holding' : adv > 6 ? 'losing' : 'engaged';
        def.rushState = state;
        if (olRoles.has(ol.role)) this.hadEngagedBlock = true; // OL holding penalty only

        // Mirror state → blocker stays in front; otherwise blocker continues
        // toward the rusher's projected path (between def and ball-carrier/QB).
        const ref = carrier ?? QB;
        if (ref) {
          if (state === 'mirror' || state === 'stalemate') {
            // Blocker keeps body between defender and ref point — true mirror.
            const mx = def.x - 12, my = def.y;
            this.moveToward(ol, mx, my, 100, dt);
          } else {
            const mx = (def.x + ref.x) / 2, my = (def.y + ref.y) / 2;
            this.moveToward(ol, mx, my, 110, dt);
          }
        }
      } else if (dist_ < approachRange) {
        // Approaching: hustle toward the threat
        this.moveToward(ol, def.x, def.y, approachSpeed, dt);
        ol.engaged = false;
      } else if (!isRunPlay && QB) {
        // No nearby threat: hold pocket position between QB and nearest rusher
        const nearRusher = this.players
          .filter(p => !p.isOffense && !p.isTackled && (p.role === 'DL' || p.role === 'LB'))
          .sort((a, b) => d2(a.x, a.y, QB.x, QB.y) - d2(b.x, b.y, QB.x, QB.y))[0];
        if (nearRusher) {
          const px = (QB.x + nearRusher.x) / 2;
          const py = (QB.y + nearRusher.y) / 2;
          this.moveToward(ol, px, py, 55, dt);
        }
        ol.engaged = false;
      } else {
        ol.engaged = false;
      }
    }

    // ── HARD BODY COLLISION (OL ↔ DL/LB) ─────────────────────────────────
    // The engagement loop above only resists DL motion when blockTarget matches
    // and the block is "effective". If a defender slips assignment (or has no
    // assigned blocker), they used to walk THROUGH offensive linemen like
    // ghosts. This pass enforces simple positional separation: any OL center
    // overlapping a DL/LB center within 14px gets pushed apart by mass ratio.
    // Runs every frame regardless of block state — bodies cannot occupy the
    // same space.
    const olList = this.players.filter(p => olRoles.has(p.role) && !p.isTackled);
    const dlList = this.players.filter(p => !p.isOffense && !p.isTackled && (p.role === 'DL' || p.role === 'LB'));
    const COLLIDE_R = 14;     // body-overlap threshold (px)
    const COLLIDE_R2 = COLLIDE_R * COLLIDE_R;
    for (const ol of olList) {
      for (const dl of dlList) {
        const dxc = dl.x - ol.x;
        const dyc = dl.y - ol.y;
        const d2c = dxc * dxc + dyc * dyc;
        if (d2c < 0.01 || d2c >= COLLIDE_R2) continue;
        const dist = Math.sqrt(d2c);
        const overlap = COLLIDE_R - dist;
        const nx = dxc / dist;
        const ny = dyc / dist;
        // Mass ratio — heavier body pushes lighter further. Defender power-boost
        // counts as extra mass so a shedding DL still moves the OL back.
        const olMass = (ol.weight ?? 1.0) * 1.0;
        const dlMass = (dl.weight ?? 1.0) * (dl.boostTimer > 0 ? 1.4 : 1.0);
        const total = olMass + dlMass;
        const dlPush = (olMass / total) * overlap;
        const olPush = (dlMass / total) * overlap;
        // Position separation
        dl.x += nx * dlPush;
        dl.y += ny * dlPush;
        ol.x -= nx * olPush;
        ol.y -= ny * olPush;
        // Velocity damping along the collision normal — prevents tunnelling on
        // next frame and feels like real contact. Tangential motion preserved.
        const dlVn = dl.vx * nx + dl.vy * ny;
        if (dlVn > 0) {
          dl.vx -= dlVn * nx * 0.55;
          dl.vy -= dlVn * ny * 0.55;
        }
        const olVn = ol.vx * nx + ol.vy * ny;
        if (olVn < 0) {
          ol.vx -= olVn * nx * 0.35;
          ol.vy -= olVn * ny * 0.35;
        }
      }
    }
  }

  // SMFE Phase D — Wide Receiver state machine. Computed every frame for all
  // WR/TE/non-carrier RB. Drives ball-tracking movement override + sprite anim
  // cues + downstream catch classification. Never set wrState ad-hoc — all
  // transitions flow through this helper.
  private _updateWRStates() {
    const ballInAir = this.ball.inFlight;
    const phase = this.state.phase;
    const isPreSnap = phase === 'pre_snap' || phase === 'kickoff' || phase === 'play_call';
    let landX = 0, landY = 0;
    if (ballInAir) {
      const [lx, ly] = this.landingZone();
      landX = lx; landY = ly;
    }
    // Find the closest defender to landing zone (used for contest detection)
    const defenders = ballInAir
      ? this.players.filter(d => !d.isOffense && !d.isTackled)
      : [];
    const nearestDefToLanding = ballInAir
      ? defenders.reduce<{ d: ColoredPlayer | null; dist: number }>(
          (acc, d) => {
            const dd = d2(d.x, d.y, landX, landY);
            return dd < acc.dist ? { d, dist: dd } : acc;
          },
          { d: null, dist: 1e9 },
        )
      : { d: null, dist: 1e9 };
    const contestRadius = 35;
    // Identify the candidate WR (closest eligible *route-active* receiver to
    // the landing zone). Eligibility must match the ball-tracking block in
    // doRoutes(), which skips !routeActive players — otherwise a blocking
    // RB/TE could be picked here and the true target never gets state cues.
    let candidateId: number | null = null;
    if (ballInAir) {
      let best = 1e9;
      for (const p of this.players) {
        if (!p.isOffense || p.isTackled || p.isCarrier) continue;
        if (p.role !== 'WR' && p.role !== 'TE' && p.role !== 'RB') continue;
        if (!p.routeActive) continue;
        const dd = d2(p.x, p.y, landX, landY);
        if (dd < best) { best = dd; candidateId = p.id; }
      }
    }
    for (const p of this.players) {
      if (!p.isOffense || p.isTackled) continue;
      if (p.role !== 'WR' && p.role !== 'TE' && p.role !== 'RB') continue;
      if (p.isCarrier) { p.wrState = 'after_catch'; continue; }
      if (isPreSnap) { p.wrState = 'pre_snap'; continue; }
      if (!p.routeActive && p.blockTarget != null) { p.wrState = 'blocking'; continue; }
      if (ballInAir && p.id === candidateId) {
        const distToBall = d2(p.x, p.y, this.ball.x, this.ball.y);
        if (distToBall < 30 && this.ball.z < 22) {
          p.wrState = 'catch_attempt';
        } else if (nearestDefToLanding.dist < contestRadius) {
          p.wrState = 'contest_mode';
        } else {
          p.wrState = 'ball_tracking';
        }
      } else {
        // Explicit transition — never carry forward stale catch_attempt /
        // contest_mode / fail_state across frames once the airborne window
        // closes. fail_state is set by the drop site itself and decays here.
        p.wrState = 'route_running';
      }
    }
  }

  private doRoutes(dt: number) {
    const ballInAir = this.ball.inFlight;
    const [lx, ly] = ballInAir ? this.landingZone() : [0, 0];
    // SMFE Phase D — refresh WR state machine before route logic runs
    this._updateWRStates();

    // Defenders for separation engine + coverage read
    const nearDefs = this.players.filter(
      (q) => !q.isOffense && !q.isTackled &&
        (q.role === "CB" || q.role === "S" || q.role === "LB"),
    );

    // ── COVERAGE TYPE DETECTION ──────────────────────────────────────────────
    // Evaluated once per tick and shared across all WR/TE route decisions
    const offReceivers = this.players.filter(
      (p) => p.isOffense && !p.isTackled && (p.role === "WR" || p.role === "TE"),
    );
    const centerX = CW / 2;
    // Blitz: 4+ non-linemen defenders crowded near center field
    const isBlitz = nearDefs.filter((d) => Math.abs(d.x - centerX) < 70).length >= 4;
    // Man: most receivers have a dedicated shadow within 48px
    const manCount = offReceivers.filter(
      (wr) => nearDefs.some((d) => d2(d.x, d.y, wr.x, wr.y) < 48),
    ).length;
    const isMan = !isBlitz && manCount >= Math.max(1, offReceivers.length - 1);
    const coverageType: "man" | "zone" | "blitz" = isBlitz ? "blitz" : isMan ? "man" : "zone";

    // ── QB SCRAMBLE DETECTION ─────────────────────────────────────────────────
    const QB = this.players.find((q) => q.role === "QB" && q.isOffense && !q.isTackled);
    const qbScrambling = !ballInAir && QB?.isCarrier === true;

    for (const p of this.players) {
      if (!p.routeActive || p.isTackled) continue;

      // ── SPY DEFENDER: shadows QB instead of running defensive route ──
      if (p.isSpy && !p.isOffense && !ballInAir) {
        const offQB = this.players.find((q) => q.role === 'QB' && q.isOffense && !q.isTackled);
        if (offQB) {
          this.moveToward(p, offQB.x - 28, offQB.y, p.maxSpeed * 0.72, dt);
          continue;
        }
      }

      // ── BALL TRACKING: eligible receivers abandon route and chase landing zone ──
      if (ballInAir && p.isOffense &&
          (p.role === "WR" || p.role === "TE" || p.role === "RB")) {
        const cat = rate(p, "cat", 70);
        const spd = rate(p, "spd", 70);
        const staminaMult = 0.85 + (p.stamina / 100) * 0.15;
        const trackMult = clamp(0.82 + (cat - 70) / 200 + (spd - 70) / 300, 0.72, 1.0);

        // ── BACK-SHOULDER READ: if a safety lurks near landing zone, offset track point ──
        // WR reads the safety and adjusts to catch behind the coverage
        let trackX = lx, trackY = ly;
        const hasSafetyOverTop = nearDefs.some(
          (d) => d.role === "S" && d2(d.x, d.y, lx, ly) < 55,
        );
        if (hasSafetyOverTop && QB) {
          const throwDX = lx - QB.x;
          const throwDY = ly - QB.y;
          const throwLen = Math.sqrt(throwDX ** 2 + throwDY ** 2) || 1;
          trackX = lx - (throwDX / throwLen) * 20;
          trackY = ly - (throwDY / throwLen) * 10;
        }

        // SMFE Phase D — wrState-driven movement modifier:
        //   contest_mode → +12% urgency (fight for the ball)
        //   catch_attempt → ease toward exact ball position + sprite cue
        //   ball_tracking → standard converge
        let stateMult = 1.0;
        if (p.wrState === 'contest_mode') {
          stateMult = 1.12;
          (p as { spriteAnim?: string }).spriteAnim = 'run';
        } else if (p.wrState === 'catch_attempt') {
          // Lock onto exact ball position for the final approach
          trackX = this.ball.x;
          trackY = this.ball.y;
          stateMult = 1.05;
          (p as { spriteAnim?: string }).spriteAnim =
            this.ball.z > 14 ? 'catch' : (d2(p.x, p.y, this.ball.x, this.ball.y) > 18 ? 'dive' : 'catch');
        }
        this.moveToward(p, trackX, trackY, p.maxSpeed * trackMult * staminaMult * stateMult, dt);
        continue;
      }

      if (p.routeIndex >= p.routePoints.length) continue;
      const tgt = p.routePoints[p.routeIndex];
      const distToWpt = d2(p.x, p.y, tgt.x, tgt.y);

      if (distToWpt < 14) {
        p.routeIndex++;
        continue;
      }

      let adjustX = tgt.x;
      let adjustY = tgt.y;
      let routeSpd = p.maxSpeed;

      // ── WR / TE ROUTE INTELLIGENCE ───────────────────────────────────────────
      if (p.isOffense && (p.role === "WR" || p.role === "TE")) {

        // ── PRESS JAM: CB within 10px at line of scrimmage slows WR for 1.2s ──
        if (p.routeIndex <= 1 && (p.wrJamTimer ?? 0) === 0) {
          const nearCB = nearDefs.find(
            (d) => d.role === "CB" && d2(d.x, d.y, p.x, p.y) < 10,
          );
          if (nearCB) p.wrJamTimer = 1.2;
        }
        if ((p.wrJamTimer ?? 0) > 0) {
          p.wrJamTimer = Math.max(0, (p.wrJamTimer ?? 0) - dt);
          routeSpd *= 0.44; // pressed WR barely gets off the line
        }

        // ── QB SCRAMBLE ESCAPE VALVE ─────────────────────────────────────────
        // WRs past their first cut break off into escape valve drift
        if (qbScrambling && QB && p.routeIndex >= 1) {
          let escapeY = p.y;
          let nearestEscape = 999;
          for (const d of nearDefs) {
            const dd = d2(d.x, d.y, p.x, p.y);
            if (dd < nearestEscape) nearestEscape = dd;
          }
          if (nearestEscape < 55) escapeY = p.y > CH / 2 ? p.y - 40 : p.y + 40;
          adjustX = clamp(QB.x + 65, PF_X0, PF_X1);
          adjustY = clamp(escapeY, 40, FH - 40);
          routeSpd *= 0.85 + (p.stamina / 100) * 0.15;
          this.moveToward(p, adjustX, adjustY, routeSpd, dt);
          continue;
        }

        // ── BLITZ HOT ROUTE: snap to final waypoint for quick release ─────────
        if (coverageType === "blitz" && p.routeIndex < p.routePoints.length - 1) {
          p.routeIndex = p.routePoints.length - 1;
        }

        // ── COVERAGE-AWARE SEPARATION ENGINE ──────────────────────────────────
        let nearestDist = 999;
        let nearDefX = p.x, nearDefY = p.y;
        for (const def of nearDefs) {
          const dd = d2(def.x, def.y, p.x, p.y);
          if (dd < nearestDist) { nearestDist = dd; nearDefX = def.x; nearDefY = def.y; }
        }
        if (nearestDist < 58) {
          const [nx, ny] = norm(p.x - nearDefX, p.y - nearDefY);
          // Man → push harder for separation; zone → softer (find gap instead)
          const sepStrength = (1 - nearestDist / 58) * (coverageType === "man" ? 30 : 22);

          if (coverageType === "zone") {
            // Zone: sit in soft spot between two zone defenders
            let sep2 = 999, def2x = p.x, def2y = p.y;
            for (const def of nearDefs) {
              const dd = d2(def.x, def.y, p.x, p.y);
              if (dd > nearestDist + 5 && dd < sep2) { sep2 = dd; def2x = def.x; def2y = def.y; }
            }
            let gx = nx, gy = ny;
            if (sep2 < 80) {
              const [n2x, n2y] = norm(p.x - def2x, p.y - def2y);
              [gx, gy] = norm(nx + n2x, ny + n2y);
            }
            adjustX = clamp(tgt.x + gx * sepStrength, PF_X0, PF_X1);
            adjustY = clamp(tgt.y + gy * sepStrength, 32, FH - 32);
          } else {
            // Man / blitz: aggressive push directly away from shadow
            adjustX = clamp(tgt.x + nx * sepStrength, PF_X0, PF_X1);
            adjustY = clamp(tgt.y + ny * sepStrength, 32, FH - 32);
          }
        }

        // Route break deceleration: crisp cuts at waypoints
        if (distToWpt < 30) routeSpd *= 0.66;
        // Stamina affects route sharpness late in the play
        routeSpd *= 0.85 + (p.stamina / 100) * 0.15;
      }

      this.moveToward(p, adjustX, adjustY, routeSpd, dt);
    }
  }

  private checkTackle() {
    const carrier = this.players.find((p) => p.isCarrier && !p.isTackled);
    if (!carrier) return;
    const s = this.state;
    // Defensive coach style affects tackling effectiveness
    const defTeamSide: 'home' | 'away' = carrier.isOffense === (s.possession === 'home') ? 'away' : 'home';
    const dTeamObj = defTeamSide === 'home' ? s.homeTeam : s.awayTeam;
    const dCoachStyle = ROSTER_DB_2026[dTeamObj.abbr]?.coaching?.def ?? 'Zone Coverage';
    const styleBonus = dCoachStyle === 'Blitz Heavy' ? 0.06 : dCoachStyle === 'Zone Coverage' ? -0.03 : 0;
    // Defensive momentum bonus: high momentum → defenders tackle more reliably (up to +6%)
    const dMom = defTeamSide === 'home' ? s.momentumHome : s.momentumAway;
    const tackleMomBonus = dMom > 50 ? (dMom - 50) / 50 * 0.06 : 0;
    for (const def of this.players.filter(
      (p) => !p.isOffense && !p.isTackled,
    )) {
      if (d2(def.x, def.y, carrier.x, carrier.y) > 17) continue;
      const defSpd = Math.sqrt(def.vx ** 2 + def.vy ** 2);
      const wRatio = def.weight / carrier.weight;
      const tackle = wRatio * (0.55 + (defSpd / (carrier.maxSpeed + 1)) * 0.45);
      // Store hit severity for risk-based injury calculation this frame
      this._lastHitSeverity = clamp(defSpd / Math.max(carrier.maxSpeed, 1), 0.2, 1.0);
      // Tank momentum-based break: faster = higher break chance (up to 55% at full speed)
      if (carrier.style === "Tank") {
        const speedRatio = clamp(
          Math.sqrt(carrier.vx ** 2 + carrier.vy ** 2) / carrier.maxSpeed,
          0,
          1,
        );
        const breakChance = 0.3 + speedRatio * 0.25; // 30-55% based on momentum
        if (Math.random() < breakChance) {
          this.spawnParts(carrier.x, carrier.y, 6, "#ffe066", "hit");
          def.vx *= -0.3;
          def.vy *= -0.3;
          continue;
        }
      } else if (carrier.weight > def.weight + 0.35 && Math.random() < 0.08) {
        // Non-tank still has small chance if much heavier
        def.vx *= -0.2;
        def.vy *= -0.2;
        continue;
      }
      // Hurdle: ball carrier is briefly invulnerable to tackles
      if (carrier.hurdleTimer > 0) {
        // small visual nudge — the defender still bumps but doesn't bring the carrier down
        def.vx *= -0.15;
        def.vy *= -0.15;
        continue;
      }
      // Stiff-armed defenders are stunned and can't make a tackle
      if (def.stiffArmTimer > 0) continue;
      // Power-Boost makes the tackle threshold easier to clear (extra force)
      const boostBonus = def.boostTimer > 0 ? 0.10 : 0;
      // Hit-Stick: active timing window guarantees the tackle attempt clears the threshold
      const isHitStick = def.hitStickTimer > 0;
      if (tackle + boostBonus + tackleMomBonus + styleBonus > 0.38 || isHitStick) {
        // Classify the tackle type (wrap=default, hitstick/dive/shoulder = special)
        let tackleType: 'wrap' | 'hitstick' | 'dive' | 'shoulder' = 'wrap';
        if (isHitStick) tackleType = 'hitstick';
        else if (def.boostTimer > 0) tackleType = 'dive';
        else if (defSpd < 80) tackleType = 'shoulder';
        // Hit-Stick fumble chance (~22%) — clean turnover, defender recovers on the spot
        if (tackleType === 'hitstick' && Math.random() < 0.22) {
          this._resolveFumble({
            carrier,
            recoverer: def,
            location: { x: carrier.x, y: carrier.y },
          });
          this.state.lastTackleType = 'hitstick';
          this.state.lastTackleHudTimer = 2.4;
          def.hitStickTimer = 0;
          break;
        }
        carrier.isTackled = true;
        carrier.vx = 0;
        carrier.vy = 0;
        this.ball.x = carrier.x;
        this.ball.y = carrier.y;
        this.ball.carrier = carrier;
        // Hit-stick + dive shake harder than a wrap
        const shakeBase = tackleType === 'hitstick' ? 11 : tackleType === 'dive' ? 8 : 5;
        this.camera.shakeMag = shakeBase + Math.min(7, defSpd / 42);
        this.spawnParts(carrier.x, carrier.y, 14, "#7ec850", "turf");
        this.spawnParts(carrier.x, carrier.y, tackleType === 'hitstick' ? 14 : 8, "#ffcc88", "hit");
        this.state.lastTackleType = tackleType;
        this.state.lastTackleHudTimer = 2.0;
        // Clear hit-stick window so it can't double-fire
        def.hitStickTimer = 0;
        this.state.phase = "tackle_anim";
        this.state.phaseTimer = 0;
        break;
      }
    }
  }

  private doAnimations(dt: number) {
    for (const p of this.players) {
      p.animTimer += dt;
      if (p.animTimer > 0.1) {
        p.animTimer = 0;
        if (Math.sqrt(p.vx ** 2 + p.vy ** 2) > 18)
          p.animFrame = (p.animFrame + 1) % 4;
        else p.animFrame = 0;
      }
    }
  }

  // ─── PARTICLES ───────────────────────────────────────
  private spawnParts(
    x: number,
    y: number,
    n: number,
    color: string,
    type: Particle["type"],
  ) {
    for (let i = 0; i < n; i++) {
      const ang = rnd(0, Math.PI * 2),
        spd = rnd(55, 220);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: rnd(0.35, 0.85),
        maxLife: 0.85,
        color,
        size: rnd(2, 5),
        type,
        gravity: type === "turf" ? 320 : type === "confetti" ? 180 : 75,
      });
    }
  }
  private doParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.vx *= 0.95;
      p.vy *= 0.96;
    }
  }

  private showCommentary(text: string) {
    if (!this.state.sliders.commentaryEnabled) return;
    this.commentaryText = text;
    this.commentaryTimer = 3.5;
  }

  // ─── CAMERA ──────────────────────────────────────────
  private doCamera(dt: number) {
    const cam = this.camera,
      ph = this.state.phase;
    if (
      [
        "landing",
        "guest_warning",
        "favorite_team",
        "tutorial",
        "team_select",
        "match_prep",
        "sliders",
        "player_customize",
        "commentary",
        "intro",
        "coin_toss",
        "kickoff",
        "pause",
        "kick_meter",
        "franchise_hub",
        "franchise_standings",
        "franchise_schedule",
        "franchise_results",
        "franchise_playoffs",
        "franchise_champion",
        "franchise_stats",
        "franchise_freeagency",
        "franchise_draft_lobby",
        "franchise_draft",
        "franchise_draft_class_edit",
        "franchise_slot_select",
        "franchise_new_era",
        "franchise_new_role",
        "franchise_new_team",
        "franchise_staff_choice",
        "franchise_staff_preset",
        "franchise_staff_create",
        "franchise_staff_summary",
        "franchise_owner",
        "franchise_gm",
        "franchise_coach",
        "franchise_gameplan",
        "franchise_roster",
        "franchise_boxscores",
        "franchise_depthchart",
        "franchise_coaching_carousel",
        "franchise_trade",
        "customization_coach_editor",
        "customization_my_player",
        "customization_saves",
        "customization_roster_select",
      ].includes(ph)
    ) {
      cam.x = FW / 2;
      cam.y = FH / 2;
      cam.zoom = 1.0;
      cam.targetZoom = 1.0;
      cam.shakeX = 0;
      cam.shakeY = 0;
      cam.shakeMag = 0;
      return;
    }
    if (cam.shakeMag > 0.5) {
      cam.shakeX = rnd(-cam.shakeMag, cam.shakeMag);
      cam.shakeY = rnd(-cam.shakeMag, cam.shakeMag);
      cam.shakeMag *= cam.shakeFade;
    } else {
      cam.shakeX = 0;
      cam.shakeY = 0;
      cam.shakeMag = 0;
    }
    cam.zoom = lerp(cam.zoom, cam.targetZoom, 7 * dt);
    let tx = FW / 2;
    const carrier = this.players.find((p) => p.isCarrier && !p.isTackled);
    if (carrier) tx = carrier.x;
    else if (this.ball.inFlight) tx = this.ball.x;
    else {
      const QB = this.players.find((p) => p.role === "QB");
      if (QB) tx = QB.x;
    }
    const hz = CW / 2 / cam.zoom;
    tx = clamp(tx, hz + 30, FW - hz - 30);
    cam.x = lerp(cam.x, tx, 5.5 * dt);
    cam.y = lerp(cam.y, FH / 2, 5.5 * dt);
  }
  private w2s(wx: number, wy: number): Vec2 {
    const c = this.camera;
    return {
      x: (wx - c.x) * c.zoom + CW / 2 + c.shakeX,
      y: (wy - c.y) * c.zoom + CH / 2 + c.shakeY,
    };
  }
  private s2w(sx: number, sy: number): Vec2 {
    const c = this.camera;
    return {
      x: (sx - CW / 2 - c.shakeX) / c.zoom + c.x,
      y: (sy - CH / 2 - c.shakeY) / c.zoom + c.y,
    };
  }

  // ═══════════════════════════════════════════════════════
  //  RENDER — MAIN DISPATCH
  // ═══════════════════════════════════════════════════════
  render() {
    // Tick UI time from wall-clock (render() has no dt argument)
    const now = performance.now() / 1000;
    const dt = this._lastUiTs > 0 ? Math.min(0.1, now - this._lastUiTs) : 0;
    this._lastUiTs = now;
    this._uiTime += dt;
    // Detect phase transition for menu intro reset + screen wipe
    const ph = this.state.phase;
    if (ph !== this.lastRenderedPhase) {
      if (ph === 'main_menu') this.menuIntroT = 0;
      if (this._isMenuPhase(ph) && this._isMenuPhase(this.lastRenderedPhase as GamePhase)) {
        this.wipeT = 0;
      }
      this.lastRenderedPhase = ph;
    }
    this.menuIntroT += dt;
    if (this.wipeT >= 0) {
      this.wipeT += dt;
      if (this.wipeT > 0.45) this.wipeT = -1;
    }
    this._renderPhase();
    // Universal Settings gear button (drawn on top of all menu/UI screens)
    this._drawGlobalSettingsButton();
    // Screen wipe overlay (paints last, covers everything during transition)
    this._drawScreenWipe();
  }

  /** Menu phases eligible for the wipe transition between screens. */
  private _isMenuPhase(ph: GamePhase | ''): boolean {
    if (!ph) return false;
    const menus: GamePhase[] = [
      'main_menu', 'play_now_sub', 'team_select', 'match_prep',
      'favorite_team', 'tutorial', 'settings_menu', 'sliders',
      'player_customize', 'practice_setup', 'minigames_menu',
    ];
    return menus.includes(ph);
  }

  /** Left → right black wipe overlay during menu phase transitions. */
  private _drawScreenWipe(): void {
    if (this.wipeT < 0) return;
    const ctx = this.ctx;
    const dur = 0.45;
    const t = this.wipeT / dur;       // 0..1
    // Two-phase wipe: bar sweeps right (0..0.5) then off-screen right (0.5..1)
    const barW = CW * 0.6;
    const x = -barW + (CW + barW) * t;
    ctx.save();
    ctx.fillStyle = '#000';
    ctx.fillRect(x, 0, barW, CH);
    // Leading edge yellow stripe (broadcast accent)
    ctx.fillStyle = '#FFE500';
    ctx.fillRect(x + barW - 6, 0, 6, CH);
    ctx.restore();
  }

  /** Returns true for phases where the universal Settings gear is shown / clickable. */
  private _settingsAccessiblePhase(ph: GamePhase): boolean {
    const ok: GamePhase[] = [
      'main_menu', 'play_now_sub', 'team_select',
      'favorite_team', 'tutorial', 'guest_warning',
      'sliders', 'player_customize',
      'career_hub', 'career_slot_menu', 'career_create', 'career_home',
      'player_profile', 'practice_setup', 'practice_eval', 'minigames_menu',
      'coming_soon', 'customization_hub', 'customization_player_editor', 'customization_team_editor',
      'franchise_hub', 'franchise_standings', 'franchise_schedule',
      'franchise_results', 'franchise_playoffs', 'franchise_champion',
      'franchise_stats', 'franchise_freeagency',
      'franchise_draft_lobby', 'franchise_draft', 'franchise_draft_class_edit',
      'franchise_slot_select', 'franchise_new_era', 'franchise_new_role',
      'franchise_new_team', 'franchise_staff_choice', 'franchise_staff_preset',
      'franchise_staff_create', 'franchise_staff_summary', 'franchise_owner', 'franchise_gm',
      'franchise_coach', 'franchise_gameplan',
      'franchise_roster', 'franchise_boxscores', 'franchise_depthchart',
      'franchise_coaching_carousel',
      'franchise_trade', 'customization_coach_editor', 'customization_my_player',
      'customization_saves', 'customization_roster_select',
    ] as GamePhase[];
    return ok.includes(ph);
  }

  private _drawGlobalSettingsButton(): void {
    const ph = this.state.phase;
    if (!this._settingsAccessiblePhase(ph)) return;
    const ctx = this.ctx;
    const x = CW - 42, y = 8, w = 30, h = 28;
    // Background pill
    ctx.fillStyle = 'rgba(8,12,24,0.82)';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(255,229,0,0.55)'; ctx.lineWidth = 1.2; ctx.stroke();
    // Gear glyph
    ctx.fillStyle = '#FFE500';
    ctx.font = 'bold 18px Arial';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('\u2699', x + w / 2, y + h / 2 + 1);
    ctx.textBaseline = 'alphabetic';
  }

  /** Click intercept for the universal Settings gear. Returns true if consumed. */
  private _checkGlobalSettingsClick(mx: number, my: number): boolean {
    const ph = this.state.phase;
    if (!this._settingsAccessiblePhase(ph)) return false;
    if (mx >= CW - 42 && mx <= CW - 12 && my >= 8 && my <= 36) {
      this.prevModalPhase = ph;
      // Save and clear the focused text field so OSK/native kbd doesn't bleed
      // into Settings. Restored when BACK is clicked.
      this.prevActiveTextField = this.state.activeTextField;
      this.state.activeTextField = '';
      this.state.phase = 'settings_menu';
      return true;
    }
    return false;
  }

  private _renderPhase() {
    const ctx = this.ctx;
    ctx.fillStyle = "#0a0e18";
    ctx.fillRect(0, 0, CW, CH);
    const ph = this.state.phase;
    if (ph === "landing") {
      this.rLanding();
      return;
    }
    if (ph === "guest_warning") {
      this.rLanding();
      this.rGuestWarning();
      return;
    }
    if (ph === "favorite_team") {
      this.rFavoriteTeam();
      return;
    }
    if (ph === "tutorial") {
      this.rTutorial();
      return;
    }
    if (ph === "main_menu") {
      this.rMainMenu();
      return;
    }
    if (ph === "play_now_sub") {
      this.rMainMenu();
      this.rPlayNowSub();
      return;
    }
    if (ph === "coming_soon") {
      this.rMainMenu();
      this.rComingSoon();
      return;
    }
    if (ph === "customization_hub") {
      this.rCustomizationHub();
      return;
    }
    if (ph === "customization_player_editor") {
      this.rPlayerEditor();
      return;
    }
    if (ph === "team_select") {
      this.rTeamSelect();
      return;
    }
    if (ph === "match_prep") {
      this.rMatchPrep();
      return;
    }
    if (ph === "settings_menu") {
      this.rSettingsMenu();
      return;
    }
    if (ph === "sliders") {
      this.rSliders();
      return;
    }
    if (ph === "player_customize") {
      this.rPlayerCustomize();
      return;
    }
    if (ph === "commentary") {
      this.rCommentary();
      return;
    }
    if (ph === "coin_toss") {
      this.rCoinToss();
      return;
    }
    if (ph === "broadcast_intro") {
      this.rBroadcastIntro();
      return;
    }
    if (ph === "tunnel_entrance") {
      this.rTunnelEntrance();
      return;
    }
    if (ph === "intro") {
      this.rIntro();
      return;
    }

    ctx.save();
    ctx.translate(CW / 2 + this.camera.shakeX, CH / 2 + this.camera.shakeY);
    ctx.scale(this.camera.zoom, this.camera.zoom);
    ctx.translate(-this.camera.x, -this.camera.y);
    this.rField();
    this._renderWearOverlay();   // Stadium System: grass degradation tint
    this.rFirstDown();
    this.rWeather();
    this.rParticles();
    this.rPlayers();
    this.rRefs();   // zebra-striped officials drawn above players
    this.rBall();
    ctx.restore();
    // Stadium System: screen-space crowd bands + lighting overlay (above field, below HUD)
    this._renderCrowdBandsScreen();
    this._renderLightingOverlay();

    if (ph === "kickoff") {
      this.rHUD();
      this.rKickoff();
      return;
    }
    if (ph === "kick_meter") {
      this.rKickMeter();
      return;
    }
    this.rHUD();
    this.rWindIndicator();
    this.rCommentaryOverlay();
    this.rSidelineReactions();
    this.rPlayClock();
    this.rPlayerOutBanner();
    if (this.state.showStats) this.rStatsOverlay();
    if (ph === "play_call") this.rPlayCall();
    else if (ph === "huddle") this.rHuddle();
    else if (ph === "pre_snap") this.rPreSnap();
    else if (ph === "pass_mode") this.rPassMode();
    else if (ph === "result") this.rResult();
    else if (ph === "touchdown") this.rTouchdown();
    if (ph === "replay") this.rReplayOverlay();
    else if (ph === "turnover") this.rTurnover();
    else if (ph === "game_over") this.rGameOver();
    else if (ph === "franchise_hub") this.rFranchiseHub();
    else if (ph === "franchise_standings") this.rFranchiseStandings();
    else if (ph === "franchise_schedule") this.rFranchiseSchedule();
    else if (ph === "franchise_results") this.rFranchiseResults();
    else if (ph === "franchise_playoffs") this.rFranchisePlayoffs();
    else if (ph === "franchise_champion") this.rFranchiseChampion();
    else if (ph === "franchise_stats") this.rFranchiseStats();
    else if (ph === "player_profile") this.rPlayerProfile();
    else if (ph === "franchise_freeagency") this.rFranchiseFreeAgency();
    else if (ph === "franchise_draft_lobby") this.rFranchiseDraftLobby();
    else if (ph === "franchise_draft") this.rFranchiseDraft();
    else if (ph === "franchise_draft_class_edit") this.rFranchiseDraftEdit();
    else if (ph === "franchise_slot_select") this.rFranchiseSlotSelect();
    else if (ph === "franchise_new_era")     this.rFranchiseNewEra();
    else if (ph === "franchise_new_role")    this.rFranchiseNewRole();
    else if (ph === "franchise_staff_choice")this.rFranchiseStaffChoice();
    else if (ph === "franchise_staff_preset")this.rFranchiseStaffPreset();
    else if (ph === "franchise_staff_create")this.rFranchiseStaffCreate();
    else if (ph === "franchise_staff_summary")this.rFranchiseStaffSummary();
    else if (ph === "franchise_new_team")    this.rFranchiseNewTeam();
    else if (ph === "franchise_owner")       this.rFranchiseOwner();
    else if (ph === "franchise_gm")          this.rFranchiseGM();
    else if (ph === "franchise_coach")       this.rFranchiseCoach();
    else if (ph === "franchise_gameplan")    this.rFranchiseGameplan();
    else if (ph === "franchise_roster")      this.rFranchiseRoster();
    else if (ph === "franchise_boxscores")   this.rFranchiseBoxScores();
    else if (ph === "franchise_depthchart")  this.rFranchiseDepthChart();
    else if (ph === "franchise_coaching_carousel") this.rFranchiseCoachingCarousel();
    else if (ph === "franchise_trade") this.rFranchiseTrade();
    else if (ph === "practice_setup") this.rPracticeSetup();
    else if (ph === "practice_eval")  this.rPracticeEval();
    else if (ph === "minigames_menu") this.rMinigamesMenu();
    else if (ph === "customization_team_editor") this.rTeamEditor();
    else if (ph === "customization_coach_editor") this.rCoachEditor();
    else if (ph === "customization_my_player")    this.rMyPlayer();
    else if (ph === "customization_saves")         this.rCustomizationSaves();
    else if (ph === "customization_roster_select") this.rCustomizationRosterSelect();
    else if (ph === "career_hub")       this.rCareerHub();
    else if (ph === "career_slot_menu") this.rCareerSlotMenu();
    else if (ph === "career_create")    this.rCareerCreate();
    else if (ph === "career_home")      this.rCareerHome();
    else if (ph === "live" || ph === "ball_in_air") { this.rLiveHint(); this.rCatchWindow(); }
    else if (ph === "pause") this.rPause();
  }

  // ─── FIELD ───────────────────────────────────────────
  private rField() {
    const ctx = this.ctx,
      s = this.state;
    ctx.fillStyle = "#2d7a2d";
    ctx.fillRect(0, 0, FW, FH);
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#2d7a2d" : "#287228";
      ctx.fillRect(PF_X0 + i * 100, 22, 100, FH - 44);
    }
    ctx.fillStyle = "#235823";
    ctx.fillRect(0, 0, FW, 22);
    ctx.fillRect(0, FH - 22, FW, 22);
    const oTeam = s.possession === "home" ? s.homeTeam : s.awayTeam;
    const dTeam = s.possession === "home" ? s.awayTeam : s.homeTeam;
    ctx.fillStyle = oTeam.primary;
    ctx.fillRect(0, 0, EZW, FH);
    ctx.fillStyle = dTeam.primary;
    ctx.fillRect(PF_X1, 0, EZW, FH);
    ctx.save();
    ctx.font = 'bold 20px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillStyle = oTeam.secondary;
    ctx.save();
    ctx.translate(EZW / 2, FH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(oTeam.name.toUpperCase(), 0, 7);
    ctx.restore();
    ctx.fillStyle = dTeam.secondary;
    ctx.save();
    ctx.translate(PF_X1 + EZW / 2, FH / 2);
    ctx.rotate(Math.PI / 2);
    ctx.fillText(dTeam.name.toUpperCase(), 0, 7);
    ctx.restore();
    ctx.restore();
    // ── Practice field overlay: lighter turf + midfield logo + drill cones ──
    if (s.practiceMode) {
      // Brighter, open-air practice turf tint
      ctx.fillStyle = "rgba(180,255,160,0.10)";
      ctx.fillRect(PF_X0, 22, PF_X1 - PF_X0, FH - 44);
      // Team logo diamond at midfield
      const mx50 = PF_X0 + 50 * YARD, myF = FH / 2;
      ctx.save();
      ctx.translate(mx50, myF);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = s.homeTeam.primary + '30';
      ctx.fillRect(-28, -28, 56, 56);
      ctx.strokeStyle = s.homeTeam.secondary + '55';
      ctx.lineWidth = 2;
      ctx.strokeRect(-28, -28, 56, 56);
      ctx.restore();
      ctx.fillStyle = s.homeTeam.textColor + '44';
      ctx.font = 'bold 14px "Arial Black",sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(s.homeTeam.abbr, mx50, myF + 5);
      // PRACTICE watermark
      ctx.save();
      ctx.translate(mx50, myF - 44);
      ctx.fillStyle = "rgba(255,255,255,0.07)";
      ctx.font = 'bold 11px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText("PRACTICE FACILITY", mx50, myF - 44);
      ctx.restore();
      // Drill cones along the sideline — small orange triangles at 10-yard intervals
      for (let y = 10; y <= 90; y += 10) {
        const cx2 = PF_X0 + y * YARD;
        [24, FH - 24].forEach(cy => {
          ctx.fillStyle = "rgba(255,140,0,0.55)";
          ctx.beginPath();
          ctx.moveTo(cx2, cy - 4);
          ctx.lineTo(cx2 - 3, cy + 3);
          ctx.lineTo(cx2 + 3, cy + 3);
          ctx.closePath();
          ctx.fill();
        });
      }
      // Coaching staff dots on near sideline
      for (let i = 0; i < 6; i++) {
        const csx = PF_X0 + (20 + i * 18) * YARD;
        ctx.fillStyle = "rgba(255,255,255,0.20)";
        ctx.beginPath();
        ctx.arc(csx, FH - 10, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(PF_X0, 0);
    ctx.lineTo(PF_X0, FH);
    ctx.moveTo(PF_X1, 0);
    ctx.lineTo(PF_X1, FH);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 2;
    for (let y = 10; y <= 100; y += 10) {
      if (y === 0 || y === 100) continue;
      const lx = PF_X0 + y * YARD;
      ctx.beginPath();
      ctx.moveTo(lx, 22);
      ctx.lineTo(lx, FH - 22);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 1.5;
    for (let y = 5; y < 100; y += 5) {
      if (y % 10 === 0) continue;
      const lx = PF_X0 + y * YARD;
      ctx.beginPath();
      ctx.moveTo(lx - 4, FH / 2 - 60);
      ctx.lineTo(lx + 4, FH / 2 - 60);
      ctx.moveTo(lx - 4, FH / 2 + 60);
      ctx.lineTo(lx + 4, FH / 2 + 60);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.font = 'bold 13px "Courier New",monospace';
    ctx.textAlign = "center";
    [10, 20, 30, 40, 50, 40, 30, 20, 10].forEach((n, i) => {
      const lx = PF_X0 + (i + 1) * 100;
      ctx.fillText(String(n), lx, 38);
      ctx.fillText(String(n), lx, FH - 26);
    });
    // Directional chevrons next to the yard numbers — point toward each
    // team's own end zone (offense always attacks RIGHT, so on the left half
    // arrows point ←, on the right half arrows point →).
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 2;
    [10, 20, 30, 40, 40, 30, 20, 10].forEach((_n, i) => {
      // skip the 50 — no arrow at midfield
      const slot = i < 4 ? i + 1 : i + 2;       // 1..4 then 6..9
      const lx = PF_X0 + slot * 100;
      const dir = slot <= 4 ? -1 : 1;            // left half → left, right half → right
      const off = 14;                            // gap from the number
      const ax = lx + dir * off;
      [38, FH - 26].forEach((ay) => {
        ctx.beginPath();
        ctx.moveTo(ax, ay - 5);
        ctx.lineTo(ax + dir * 6, ay - 1);
        ctx.lineTo(ax, ay + 3);
        ctx.stroke();
      });
    });
    // Denser crowd in the stand strips — colored fans waving towels
    this.drawCrowd();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 3;
    ctx.strokeRect(PF_X0, 22, PF_X1 - PF_X0, FH - 44);
    if (s.settings.timeOfDay === "Night") {
      // Darker overlay — primetime sky
      ctx.fillStyle = "rgba(0,0,28,0.60)";
      ctx.fillRect(0, 0, FW, FH);
      // Stadium light banks at the four corners — bright glowing pylons
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const t = this.sidelineAnimT;
      const flicker = 0.9 + Math.sin(t * 2.7) * 0.05;
      const banks: Array<[number, number]> = [
        [PF_X0 + 40, 18], [PF_X1 - 40, 18],
        [PF_X0 + 40, FH - 18], [PF_X1 - 40, FH - 18],
      ];
      for (const [bx, by] of banks) {
        // Hot light core
        const grad = ctx.createRadialGradient(bx, by, 6, bx, by, 220);
        grad.addColorStop(0, `rgba(255,255,210,${0.55 * flicker})`);
        grad.addColorStop(0.35, "rgba(255,250,180,0.18)");
        grad.addColorStop(1, "rgba(255,250,180,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(bx, by, 220, 0, Math.PI * 2);
        ctx.fill();
        // Light pylon dot
        ctx.fillStyle = "rgba(255,255,220,0.95)";
        ctx.beginPath();
        ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Soft sweeping wash across the field — broadcast lighting
      ctx.fillStyle = "rgba(255,250,210,0.05)";
      for (let lx = 250; lx <= 1000; lx += 250) {
        ctx.beginPath();
        ctx.ellipse(lx, FH / 2, 240, FH / 2 - 8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (s.settings.timeOfDay === "Afternoon") {
      ctx.fillStyle = "rgba(255,180,80,0.07)";
      ctx.fillRect(0, 0, FW, FH);
    }
  }

  private rFirstDown() {
    const ctx = this.ctx,
      fx = PF_X0 + this.state.firstDownMarker * YARD;
    if (fx <= PF_X0 || fx >= PF_X1) return;
    ctx.strokeStyle = "#FFE500";
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(fx, 22);
    ctx.lineTo(fx, FH - 22);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  private rWeather() {
    const ctx = this.ctx,
      w = this.state.settings.weather,
      t = this.weatherTimer;
    if (w === "Rain") {
      ctx.strokeStyle = "rgba(150,180,255,0.25)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 35; i++) {
        const rx = (i * 137.5 + t * 320) % FW,
          ry = (i * 71.3 + t * 480) % FH;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 6, ry + 18);
        ctx.stroke();
      }
    } else if (w === "Snow") {
      ctx.fillStyle = "rgba(230,240,255,0.55)";
      for (let i = 0; i < 25; i++) {
        const sx = (i * 89.7 + t * 40) % FW,
          sy = (i * 53.1 + t * 70) % FH;
        ctx.beginPath();
        ctx.arc(sx, sy, rnd(1, 2.5), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // ─── PLAYERS ─────────────────────────────────────────
  private rPlayers() {
    const ctx = this.ctx;
    for (const p of this.players) {
      const px = p.x - PW / 2,
        py = p.y - PH / 2;
      // Ground shadow
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + PH / 2 + 2, PW / 2 + 1, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      // ── 16-bit pixel-art sprite ────────────────────────────────────────
      const palette = paletteForTeam(
        { primary: p.tc, secondary: p.ac, textColor: p.txc || '#ffffff' },
        defaultSkinForPlayer(p),
      );
      const { anim, frame } = deriveSpriteAnim(p);
      drawPlayerSprite(ctx, p.x, p.y - 1, {
        palette,
        body:   bodyKindForRole(p.role),
        anim,
        frame,
        facing: deriveFacing(p),
        number: p.number,
        scale:  1.0,
      });
      // Role label above head
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.font = '6px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText(p.role, p.x, py - 14);
      // Hurdle flash — gold tint while invulnerable
      if (p.hurdleTimer > 0 && !p.isTackled) {
        ctx.fillStyle = "rgba(255,224,102,0.55)";
        ctx.fillRect(p.x - 13, p.y - 13, 26, 26);
      }
      // SPY indicator — red label above assigned spy defender
      if (p.isSpy && !p.isTackled) {
        ctx.fillStyle = "rgba(255,60,60,0.9)";
        ctx.font = 'bold 6px "Courier New",monospace';
        ctx.textAlign = "center";
        ctx.fillText("SPY", p.x, py - 22);
      }
      if (p.isCarrier && !p.isTackled) {
        // Football tucked under the carrier's arm
        ctx.fillStyle = "#8B4513";
        ctx.beginPath();
        ctx.ellipse(
          p.facingRight ? p.x + PW / 2 + 3 : p.x - PW / 2 - 3,
          p.y,
          5,
          3.5,
          0.4,
          0,
          Math.PI * 2,
        );
        ctx.fill();
        // Gold star above the ball carrier — animated bob
        const bob = Math.sin(performance.now() * 0.008) * 1.5;
        const sxs = p.x, sys = py - 16 + bob;
        ctx.save();
        ctx.translate(sxs, sys);
        ctx.fillStyle = "#FFE500";
        ctx.strokeStyle = "#7a5a00";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let k = 0; k < 5; k++) {
          const a1 = -Math.PI / 2 + (k * 2 * Math.PI) / 5;
          const a2 = a1 + Math.PI / 5;
          if (k === 0) ctx.moveTo(Math.cos(a1) * 5, Math.sin(a1) * 5);
          else         ctx.lineTo(Math.cos(a1) * 5, Math.sin(a1) * 5);
          ctx.lineTo(Math.cos(a2) * 2, Math.sin(a2) * 2);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // White outline on user-controlled player (offense or defense)
      if (p.isUserControlled && !p.isTackled) {
        ctx.strokeStyle = p.isOffense ? "#ffffff" : "#00ddff";
        ctx.lineWidth = 2;
        ctx.strokeRect(px - 2, py - 2, PW + 4, PH + 4);
      }
      if (p.isTackled) {
        ctx.fillStyle = "rgba(255,80,80,0.35)";
        ctx.fillRect(px - 2, py - 2, PW + 4, PH + 4);
      }
      // Player name on hover-style display (above head)
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.font = '5.5px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText(p.name, p.x, py - 8);
      // Stamina bar
      if (p.isUserControlled && !p.isTackled) {
        const bw = PW + 4,
          bx2 = px - 2,
          by2 = py - 14;
        ctx.fillStyle = "#222";
        ctx.fillRect(bx2, by2, bw, 3);
        const ratio = p.stamina / 100;
        ctx.fillStyle =
          ratio > 0.5 ? "#44ff44" : ratio > 0.25 ? "#ffaa00" : "#ff4444";
        ctx.fillRect(bx2, by2, bw * ratio, 3);
      }
    }
  }

  private rBall() {
    const ctx = this.ctx;
    if (this.ball.carrier) return;
    const bx = this.ball.x,
      by = this.ball.y - this.ball.z * 0.38;
    if (this.ball.z > 2) {
      const sr = Math.max(2.5, 8 - this.ball.z * 0.04);
      ctx.fillStyle = `rgba(0,0,0,${Math.max(0.05, 0.3 - this.ball.z * 0.0025)})`;
      ctx.beginPath();
      ctx.ellipse(bx, this.ball.y, sr, sr * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(this.ball.spin * 0.13);
    ctx.fillStyle = "#8B4513";
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-3, -1.5);
    ctx.lineTo(3, -1.5);
    ctx.moveTo(-2.5, 0);
    ctx.lineTo(2.5, 0);
    ctx.moveTo(-3, 1.5);
    ctx.lineTo(3, 1.5);
    ctx.stroke();
    ctx.restore();
  }

  private rParticles() {
    const ctx = this.ctx;
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      if (p.type === "confetti") {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 5);
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.5);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // ─── HUD (ESPN/FOX TV STYLE) ─────────────────────────
  private rHUD() {
    const ctx = this.ctx,
      s = this.state;
    const home = s.homeTeam,
      away = s.awayTeam;
    const userOnOffense = s.possession === s.controlledTeam;

    // ── Last tackle type chip + Boost cooldown ring ────────────────────────
    if (s.lastTackleType && s.lastTackleHudTimer > 0) {
      const t = s.lastTackleHudTimer;
      const fade = clamp(t / 0.4, 0, 1);
      const labels: Record<string, { txt: string; color: string }> = {
        hitstick: { txt: 'HIT STICK!',  color: '#ff3344' },
        dive:     { txt: 'DIVE TACKLE', color: '#ff9933' },
        wrap:     { txt: 'WRAP UP',     color: '#88ddff' },
        shoulder: { txt: 'SHOULDER HIT', color: '#ffcc44' },
      };
      const lbl = labels[s.lastTackleType];
      if (lbl) {
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.fillStyle = 'rgba(0,0,0,0.78)';
        ctx.fillRect(CW / 2 - 70, 56, 140, 22);
        ctx.strokeStyle = lbl.color;
        ctx.lineWidth = 2;
        ctx.strokeRect(CW / 2 - 70, 56, 140, 22);
        ctx.fillStyle = lbl.color;
        ctx.font = 'bold 12px "Courier New",monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lbl.txt, CW / 2, 67);
        ctx.restore();
      }
    }
    // Boost cooldown ring on the user-controlled player (live phase only)
    if (s.phase === 'live' || s.phase === 'pass_mode' || s.phase === 'ball_in_air') {
      const up = this.players.find(pl => pl.isUserControlled && !pl.isTackled);
      if (up && (up.boostTimer > 0 || up.boostCooldown > 0)) {
        const cx = 14, cy = 64, w = 72;
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillRect(cx, cy, w, 14);
        const ratio = up.boostTimer > 0 ? 1 : 1 - up.boostCooldown / 3.0;
        ctx.fillStyle = up.boostTimer > 0 ? '#ff5533' : '#33aaff';
        ctx.fillRect(cx + 1, cy + 1, (w - 2) * ratio, 12);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx, cy, w, 14);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px "Courier New",monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(up.boostTimer > 0 ? 'BOOST!' : 'BOOST [R]', cx + w / 2, cy + 7);
        ctx.restore();
      }
    }

    // Scoreboard bar — full-width dark strip
    ctx.fillStyle = "rgba(8,10,20,0.95)";
    ctx.fillRect(0, 0, CW, 50);
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 1;
    ctx.strokeRect(0, 0, CW, 50);
    // Network bug (top-left logo area)
    ctx.fillStyle = "#cc2200";
    ctx.fillRect(0, 0, 5, 50);

    // Home block — authentic team color
    ctx.fillStyle = home.primary;
    ctx.fillRect(6, 4, 120, 42);
    ctx.fillStyle = home.secondary;
    ctx.fillRect(6, 40, 120, 6); // accent stripe
    ctx.fillStyle = home.textColor;
    ctx.font = 'bold 12px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText(home.abbr, 66, 19);
    ctx.font = 'bold 20px "Courier New",monospace';
    ctx.fillText(String(s.homeScore), 66, 40);
    if (s.controlledTeam === "home") {
      ctx.fillStyle = "#00ddff";
      ctx.font = 'bold 7px "Courier New",monospace';
      ctx.fillText("YOU", 66, 7);
    }
    if (s.possession === "home") {
      ctx.fillStyle = "#FFE500";
      ctx.font = "10px sans-serif";
      ctx.fillText("▶", 130, 27);
    }

    // Away block
    ctx.fillStyle = away.primary;
    ctx.fillRect(CW - 126, 4, 120, 42);
    ctx.fillStyle = away.secondary;
    ctx.fillRect(CW - 126, 40, 120, 6);
    ctx.fillStyle = away.textColor;
    ctx.font = 'bold 12px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText(away.abbr, CW - 66, 19);
    ctx.font = 'bold 20px "Courier New",monospace';
    ctx.fillText(String(s.awayScore), CW - 66, 40);
    if (s.controlledTeam === "away") {
      ctx.fillStyle = "#00ddff";
      ctx.font = 'bold 7px "Courier New",monospace';
      ctx.fillText("YOU", CW - 65, 6);
    }
    if (s.possession === "away") {
      ctx.fillStyle = "#FFE500";
      ctx.font = "8px sans-serif";
      ctx.fillText("◀", CW - 130, 28);
    }

    // Center clock + quarter
    ctx.fillStyle = "#fff";
    ctx.font = 'bold 11px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText(`Q${s.quarter}`, CW / 2, 16);
    const mm = Math.floor(s.timeRemaining / 60),
      ss2 = Math.floor(s.timeRemaining % 60);
    ctx.font = 'bold 19px "Courier New",monospace';
    ctx.fillText(`${mm}:${ss2.toString().padStart(2, "0")}`, CW / 2, 40);

    // ── MOMENTUM METER (right under each team block) ─────────────────
    this.drawMomentumBar(s.momentumHome, 6, 47, 118, s.heatCheckTeam === "home", home.secondary);
    this.drawMomentumBar(s.momentumAway, CW - 124, 47, 118, s.heatCheckTeam === "away", away.secondary);

    // Heat-Check banner across the top center when active
    if (s.heatCheckTeam) {
      const tm = s.heatCheckTeam === "home" ? home : away;
      const pulse = 0.6 + Math.sin(this.menuAnimT * 6) * 0.4;
      ctx.fillStyle = `rgba(255,140,0,${pulse * 0.85})`;
      ctx.fillRect(CW / 2 - 92, 50, 184, 14);
      ctx.strokeStyle = "#ffcc44";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(CW / 2 - 92, 50, 184, 14);
      ctx.fillStyle = "#fff";
      ctx.font = 'bold 9px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText(`🔥 HEAT CHECK — ${tm.abbr.toUpperCase()} +5% SPD / +CATCH`, CW / 2, 60);
    }

    // Difficulty badge
    ctx.fillStyle = "#444";
    ctx.font = '8px "Courier New",monospace';
    ctx.textAlign = "left";
    ctx.fillText(s.difficulty, 135, 14);
    // Weather badge
    const wicon =
      s.settings.weather === "Rain"
        ? "🌧"
        : s.settings.weather === "Snow"
          ? "❄"
          : s.settings.weather === "Thin Air"
            ? "🏔"
            : "☀";
    const ticon =
      s.settings.timeOfDay === "Night"
        ? "🌙"
        : s.settings.timeOfDay === "Afternoon"
          ? "🌅"
          : "";
    ctx.font = "10px sans-serif";
    ctx.fillText(wicon + ticon, 135, 30);

    // Down & Distance bar
    ctx.fillStyle = "rgba(6,8,18,0.92)";
    ctx.fillRect(0, 50, CW, 24);
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;
    ctx.strokeRect(0, 50, CW, 24);
    const inPlay = [
      "live",
      "pass_mode",
      "ball_in_air",
      "tackle_anim",
      "pre_snap",
      "result",
    ].includes(s.phase);
    if (inPlay) {
      const dn = ["1ST", "2ND", "3RD", "4TH"][s.down - 1] ?? `${s.down}TH`;
      const yl =
        s.fieldPosition <= 50
          ? `OWN ${Math.round(s.fieldPosition)}`
          : `OPP ${Math.round(100 - s.fieldPosition)}`;
      // Down colored indicator
      const dnColor =
        s.down === 1
          ? "#44ff44"
          : s.down === 2
            ? "#ffcc00"
            : s.down === 3
              ? "#ff8800"
              : "#ff4444";
      ctx.fillStyle = dnColor;
      ctx.font = 'bold 11px "Courier New",monospace';
      ctx.textAlign = "left";
      ctx.fillText(dn, 138, 65);
      ctx.fillStyle = "#ccc";
      ctx.font = 'bold 11px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText(`& ${s.distance}  ·  ${yl}`, CW / 2 - 10, 65);
    }
    if (
      !userOnOffense &&
      ["live", "pre_snap", "ball_in_air"].includes(s.phase)
    ) {
      ctx.fillStyle = "#00ddff";
      ctx.font = 'bold 8px "Courier New",monospace';
      ctx.textAlign = "left";
      ctx.fillText("DEF MLB #54", 138, 58);
      ctx.fillStyle = "#556";
      ctx.font = '7px "Courier New",monospace';
      ctx.fillText("[TAB] switch", 138, 68);
    }

    // Pause button below scoreboard
    ctx.fillStyle = "#151a28";
    ctx.fillRect(CW - 72, 52, 62, 20);
    ctx.strokeStyle = "#2a3a4e";
    ctx.lineWidth = 1;
    ctx.strokeRect(CW - 72, 52, 62, 20);
    ctx.fillStyle = "#556";
    ctx.font = 'bold 9px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("⏸ PAUSE [P]", CW - 41, 65);

    this.rMiniMap();

    // ── CPU coaching adjustment banner — pulses across top of HUD ──
    if (s.cpuAdjustWarning && s.cpuAdjustTimer > 0) {
      const pulse = 0.55 + 0.45 * Math.abs(Math.sin(performance.now() * 0.012));
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = "#cc2200";
      ctx.fillRect(CW / 2 - 175, 84, 350, 22);
      ctx.strokeStyle = "#ffe066";
      ctx.lineWidth = 2;
      ctx.strokeRect(CW / 2 - 175, 84, 350, 22);
      ctx.fillStyle = "#fff";
      ctx.font = 'bold 11px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText("⚠  DEFENSE ADJUSTING — RUN STOP CALLED", CW / 2, 99);
      ctx.restore();
    }
  }

  private rMiniMap() {
    const ctx = this.ctx,
      s = this.state;
    const mw = 180,
      mh = 9,
      mx2 = CW / 2 - mw / 2,
      my2 = 76;
    ctx.fillStyle = "#111";
    ctx.fillRect(mx2 - 2, my2 - 2, mw + 4, mh + 4);
    ctx.fillStyle = "#286628";
    ctx.fillRect(mx2, my2, mw, mh);
    const fdx = mx2 + (s.firstDownMarker / 100) * mw;
    ctx.fillStyle = "#FFE500";
    ctx.fillRect(fdx - 1, my2, 2, mh);
    const bpx = mx2 + (s.fieldPosition / 100) * mw;
    const pt = s.possession === "home" ? s.homeTeam : s.awayTeam;
    ctx.fillStyle = pt.secondary;
    ctx.fillRect(bpx - 3, my2, 6, mh);
  }

  // ─── COMMENTARY OVERLAY ──────────────────────────────
  private rCommentaryOverlay() {
    if (this.commentaryTimer <= 0 || !this.commentaryText) return;
    const ctx = this.ctx;
    const a =
      Math.min(1, this.commentaryTimer) *
      Math.min(1, (this.commentaryTimer / 3.5) * 4);
    ctx.globalAlpha = Math.max(0, a);
    // ESPN-style bottom ticker
    ctx.fillStyle = "rgba(0,0,0,0.82)";
    ctx.fillRect(0, CH - 40, CW, 40);
    ctx.fillStyle = "#cc2200";
    ctx.fillRect(0, CH - 40, 5, 40);
    ctx.fillStyle = "#ffe066";
    ctx.font = 'bold 13px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText(this.commentaryText, CW / 2, CH - 17);
    ctx.globalAlpha = 1;
  }

  // ─── PLAY CALL ───────────────────────────────────────
  private rPlayCall() {
    const ctx = this.ctx, s = this.state;
    const userOnOffense = s.possession === s.controlledTeam;
    const g = this.playCallGeom();
    ctx.fillStyle = "rgba(0,0,0,0.88)";
    ctx.fillRect(0, 72, CW, CH - 72);
    ctx.fillStyle = "#0d1322";
    ctx.fillRect(g.panX, g.panY, g.panW, g.panH);
    ctx.strokeStyle = "#2a3a5e"; ctx.lineWidth = 2;
    ctx.strokeRect(g.panX, g.panY, g.panW, g.panH);

    if (userOnOffense) {
      // ── Title ──
      ctx.fillStyle = "#fff";
      ctx.font = 'bold 14px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText("◀  OFFENSIVE PLAYBOOK  ▶", g.cx, g.panY + 22);

      // ── 8-tab strip ──
      const tabMeta: Record<PlayTab, { label: string; tint: string }> = {
        run:         { label: "RUN",     tint: "#4488ee" },
        short_pass:  { label: "SHORT",   tint: "#22aa66" },
        medium_pass: { label: "MEDIUM",  tint: "#ee9933" },
        deep_pass:   { label: "DEEP",    tint: "#ee4444" },
        screen:      { label: "SCREEN",  tint: "#aa66cc" },
        option:      { label: "OPTION",  tint: "#66ccaa" },
        favorites:   { label: "★",       tint: "#ffcc44" },
        recent:      { label: "↻",       tint: "#888aaa" },
      };
      g.tabIds.forEach((id, i) => {
        const tx = g.tabsX0 + i * (g.tabW + g.tabGap);
        const meta = tabMeta[id];
        const active = s.playCallTab === id;
        ctx.fillStyle = active ? meta.tint : "#131824";
        ctx.fillRect(tx, g.tabY, g.tabW, g.tabH);
        ctx.strokeStyle = active ? "#fff" : "#2a3a5e";
        ctx.lineWidth = active ? 2 : 1;
        ctx.strokeRect(tx, g.tabY, g.tabW, g.tabH);
        ctx.fillStyle = active ? "#fff" : "#99a";
        ctx.font = id === 'favorites' || id === 'recent' ? 'bold 14px Arial' : 'bold 11px "Courier New",monospace';
        ctx.textAlign = "center";
        ctx.fillText(meta.label, tx + g.tabW / 2, g.tabY + (id === 'favorites' || id === 'recent' ? 16 : 15));
      });

      // ── Play list ──
      const tabPlays = this.playsForTab(s.playCallTab);
      const maxScroll = Math.max(0, tabPlays.length - g.VISIBLE);
      if (s.playbookScrollOffset > maxScroll) s.playbookScrollOffset = maxScroll;

      ctx.fillStyle = "#0a0e1a";
      ctx.fillRect(g.listX, g.listY, g.listW, g.listH);

      if (tabPlays.length === 0) {
        ctx.fillStyle = "#556";
        ctx.font = '11px "Courier New",monospace';
        ctx.textAlign = "center";
        const msg = s.playCallTab === 'favorites'
          ? "No favorites yet — tap ★ on a play"
          : s.playCallTab === 'recent'
          ? "No recent plays yet"
          : "No plays in this category";
        ctx.fillText(msg, g.listX + g.listW / 2, g.listY + g.listH / 2 + 4);
      } else {
        const startIdx = s.playbookScrollOffset;
        const endIdx = Math.min(tabPlays.length, startIdx + g.VISIBLE);
        for (let i = startIdx; i < endIdx; i++) {
          const pl = tabPlays[i]!;
          const idx = PLAYS.indexOf(pl);
          const sel = s.menuCursor === idx;
          const rowY = g.listY + (i - startIdx) * g.ROW_H;
          ctx.fillStyle = sel ? "#1a3060" : "#131824";
          ctx.fillRect(g.listX, rowY, g.listW, g.ROW_H - 4);
          if (sel) {
            ctx.strokeStyle = "#4488ee"; ctx.lineWidth = 2;
            ctx.strokeRect(g.listX, rowY, g.listW, g.ROW_H - 4);
          }
          // ★ favorite indicator (clickable left zone)
          const isFav = s.playbookFavorites.includes(pl.id);
          ctx.fillStyle = isFav ? "#ffcc44" : "#3a3f55";
          ctx.font = 'bold 14px Arial';
          ctx.textAlign = "center";
          ctx.fillText("★", g.listX + 14, rowY + 26);
          // Name
          ctx.fillStyle = sel ? "#fff" : "#bbb";
          ctx.font = 'bold 12px "Courier New",monospace';
          ctx.textAlign = "left";
          ctx.fillText(`${pl.isRun ? "🏃" : "🏈"}  ${pl.name}`, g.listX + 28, rowY + 18);
          // Description
          ctx.fillStyle = "#778";
          ctx.font = '9px "Courier New",monospace';
          const desc = pl.description.length > 32 ? pl.description.slice(0, 30) + '…' : pl.description;
          ctx.fillText(desc, g.listX + 28, rowY + 32);
        }
      }

      // ── Scroll arrows + position indicator ──
      if (maxScroll > 0) {
        const arrW = 22, arrH = 18;
        const arrX = g.listX + g.listW - arrW - 4;
        const upY = g.listY + 4;
        const downY = g.listY + g.listH - arrH - 4;
        const upActive = s.playbookScrollOffset > 0;
        ctx.fillStyle = upActive ? "#2a3a5e" : "#1a1f2e";
        ctx.fillRect(arrX, upY, arrW, arrH);
        ctx.fillStyle = upActive ? "#fff" : "#445";
        ctx.font = 'bold 12px Arial'; ctx.textAlign = "center";
        ctx.fillText("▲", arrX + arrW / 2, upY + 13);
        const downActive = s.playbookScrollOffset < maxScroll;
        ctx.fillStyle = downActive ? "#2a3a5e" : "#1a1f2e";
        ctx.fillRect(arrX, downY, arrW, arrH);
        ctx.fillStyle = downActive ? "#fff" : "#445";
        ctx.fillText("▼", arrX + arrW / 2, downY + 13);
        ctx.fillStyle = "#667";
        ctx.font = 'bold 8px "Courier New",monospace';
        const total = tabPlays.length;
        const lo = s.playbookScrollOffset + 1;
        const hi = Math.min(s.playbookScrollOffset + g.VISIBLE, total);
        ctx.fillText(`${lo}-${hi}/${total}`, arrX + arrW / 2, g.listY + g.listH / 2 + 3);
      }

      // ── Mini diagram preview ──
      ctx.fillStyle = "#0a1814";
      ctx.fillRect(g.diagX, g.diagY, g.diagW, g.diagH);
      ctx.strokeStyle = "#1a3a2e"; ctx.lineWidth = 1;
      ctx.strokeRect(g.diagX, g.diagY, g.diagW, g.diagH);
      const cur = tabPlays.find(p => PLAYS.indexOf(p) === s.menuCursor) ?? tabPlays[0] ?? null;
      if (cur) {
        this.drawPlayDiagram(cur, g.diagX, g.diagY, g.diagW, g.diagH);
      } else {
        ctx.fillStyle = "#556";
        ctx.font = '11px "Courier New",monospace';
        ctx.textAlign = "center";
        ctx.fillText("Select a play", g.diagX + g.diagW / 2, g.diagY + g.diagH / 2);
      }

      // ── 4th down kick buttons ──
      if (s.down === 4) {
        const isDenver = s.homeTeam.city === "Denver" || s.awayTeam.city === "Denver";
        const inFGRange = s.fieldPosition >= (isDenver ? 50 : 57);
        const btnY = g.listY + g.listH + 18;
        ctx.fillStyle = "#1a1a2a";
        ctx.fillRect(g.cx - 220, btnY, 190, 32);
        ctx.strokeStyle = "#ffcc00"; ctx.lineWidth = 2;
        ctx.strokeRect(g.cx - 220, btnY, 190, 32);
        ctx.fillStyle = "#ffcc00";
        ctx.font = 'bold 12px "Courier New",monospace'; ctx.textAlign = "center";
        ctx.fillText("⬆ PUNT", g.cx - 125, btnY + 20);
        if (inFGRange) {
          ctx.fillStyle = "#1a2a1a";
          ctx.fillRect(g.cx + 30, btnY, 190, 32);
          ctx.strokeStyle = "#44ff88"; ctx.lineWidth = 2;
          ctx.strokeRect(g.cx + 30, btnY, 190, 32);
          ctx.fillStyle = "#44ff88";
          ctx.fillText(`🏉 FIELD GOAL (${isDenver ? "50+" : "57+"}yd)`, g.cx + 125, btnY + 20);
        }
      }

      // ── Hint ──
      ctx.fillStyle = "#4488ee";
      ctx.font = 'bold 10px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText(
        s.down === 4 ? "4TH DOWN — pick a play, Punt, or FG" : "TAP a play to call · ★ to favorite",
        g.cx, g.panY + g.panH - 12,
      );
    } else {
      // ── DEFENSE: keep flat 8-row list ──
      ctx.fillStyle = "#ee8844";
      ctx.font = 'bold 14px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText("🛡  DEFENSIVE FORMATION", g.cx, g.panY + 22);
      ctx.fillStyle = "#556";
      ctx.font = '9px "Courier New",monospace';
      ctx.fillText("[TAB] switch defender", g.cx, g.panY + 40);
      for (let i = 0; i < DEF_PLAYS.length; i++) {
        const dp = DEF_PLAYS[i]!;
        const by = g.panY + 54 + i * 32;
        const sel = s.menuCursor === i;
        ctx.fillStyle = sel ? "#1a2540" : "#131824";
        ctx.fillRect(g.panX + 22, by, g.panW - 44, 28);
        if (sel) {
          ctx.strokeStyle = "#ee8844"; ctx.lineWidth = 2;
          ctx.strokeRect(g.panX + 22, by, g.panW - 44, 28);
        }
        ctx.fillStyle = sel ? "#fff" : "#bbb";
        ctx.font = 'bold 11px "Courier New",monospace';
        ctx.textAlign = "left";
        ctx.fillText(`[${i + 1}] ${dp.name}`, g.panX + 36, by + 13);
        ctx.fillStyle = "#778";
        ctx.font = '9px "Courier New",monospace';
        ctx.fillText(dp.description, g.panX + 36, by + 24);
      }
      ctx.fillStyle = "#ee8844";
      ctx.font = 'bold 10px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText("[SPACE] to confirm", g.cx, g.panY + g.panH - 12);
    }
  }

  /** Draw a stylized mini route concept for a play, scoped to (x,y,w,h). */
  private drawPlayDiagram(play: Play, x: number, y: number, w: number, h: number) {
    const ctx = this.ctx;
    // Field background
    ctx.fillStyle = "#1a3a24";
    ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
    ctx.strokeStyle = "rgba(255,255,255,0.10)"; ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const ly = y + 4 + (h - 8) * i / 4;
      ctx.beginPath(); ctx.moveTo(x + 4, ly); ctx.lineTo(x + w - 4, ly); ctx.stroke();
    }
    // LOS
    const losY = y + h - 28;
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x + 4, losY); ctx.lineTo(x + w - 4, losY); ctx.stroke();
    // Player layout
    const cxd = x + w / 2;
    const qb = { x: cxd, y: losY + 12 };
    const rb = { x: cxd - 18, y: losY + 18 };
    const wr1 = { x: x + 14, y: losY };
    const wr2 = { x: x + w - 14, y: losY };
    const te = { x: cxd + 30, y: losY };
    const dot = (px: number, py: number, color: string, label?: string) => {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2); ctx.fill();
      if (label) {
        ctx.fillStyle = "#fff"; ctx.font = 'bold 7px Arial'; ctx.textAlign = "center";
        ctx.fillText(label, px, py - 6);
      }
    };
    dot(qb.x, qb.y, "#fff", "QB");
    dot(rb.x, rb.y, "#aacc77", "RB");
    dot(wr1.x, wr1.y, "#88ccff");
    dot(wr2.x, wr2.y, "#88ccff");
    dot(te.x, te.y, "#ffaa66");
    const arrow = (sx: number, sy: number, ex: number, ey: number, color: string) => {
      ctx.strokeStyle = color; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
      const ang = Math.atan2(ey - sy, ex - sx);
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - 6 * Math.cos(ang - 0.4), ey - 6 * Math.sin(ang - 0.4));
      ctx.lineTo(ex - 6 * Math.cos(ang + 0.4), ey - 6 * Math.sin(ang + 0.4));
      ctx.closePath();
      ctx.fillStyle = color; ctx.fill();
    };
    const cat = play.category;
    if (cat === 'run_inside') {
      arrow(rb.x, rb.y, cxd, y + 16, "#aacc77");
    } else if (cat === 'run_outside') {
      arrow(rb.x, rb.y, x + w - 18, losY - 12, "#aacc77");
    } else if (cat === 'short_pass') {
      arrow(wr1.x, wr1.y, wr1.x + 28, wr1.y - 22, "#88ccff");
      arrow(wr2.x, wr2.y, wr2.x - 28, wr2.y - 22, "#88ccff");
      arrow(te.x, te.y, te.x + 14, te.y - 18, "#ffaa66");
    } else if (cat === 'medium_pass') {
      arrow(wr1.x, wr1.y, wr2.x - 8, y + h / 2, "#88ccff");
      arrow(wr2.x, wr2.y, wr1.x + 8, y + h / 2 + 10, "#88ccff");
      arrow(te.x, te.y, te.x + 6, y + h / 2 - 6, "#ffaa66");
    } else if (cat === 'deep_pass') {
      arrow(wr1.x, wr1.y, wr1.x + 10, y + 14, "#88ccff");
      arrow(wr2.x, wr2.y, wr2.x - 10, y + 14, "#88ccff");
      arrow(te.x, te.y, te.x, y + 30, "#ffaa66");
    } else if (cat === 'screen') {
      arrow(qb.x, qb.y, wr1.x + 14, losY + 4, "#aacc77");
      arrow(wr1.x, wr1.y, wr1.x + 6, losY + 8, "#88ccff");
    } else if (cat === 'option') {
      arrow(qb.x, qb.y, rb.x - 4, rb.y - 4, "#aacc77");
      arrow(qb.x, qb.y, x + w - 22, losY - 6, "#fff");
      arrow(wr2.x, wr2.y, wr2.x - 12, wr2.y - 18, "#88ccff");
    }
    // Title banner at top
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(x + 4, y + 4, w - 8, 18);
    ctx.fillStyle = "#fff";
    ctx.font = 'bold 11px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText(play.name, x + w / 2, y + 17);
  }

  private rPreSnap() {
    const ctx = this.ctx,
      s = this.state,
      userOnOffense = s.possession === s.controlledTeam;
    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.fillRect(0, CH - 55, CW, 55);
    ctx.fillStyle = "#ffe066";
    ctx.font = 'bold 13px "Courier New",monospace';
    ctx.textAlign = "center";
    if (userOnOffense) {
      ctx.fillText(
        "AUTO-SNAP IN PROGRESS — HOLD [LEFT CLICK] TO AIM PASS",
        CW / 2,
        CH - 28,
      );
      const pl = s.selectedPlay;
      if (pl) {
        ctx.fillStyle = "#fff";
        ctx.font = '10px "Courier New",monospace';
        ctx.fillText(`▶ ${pl.name} · ${pl.description}`, CW / 2, CH - 10);
      }
    } else {
      ctx.fillText("CPU HIKING SOON — GET IN POSITION!", CW / 2, CH - 28);
      ctx.fillStyle = "#00ddff";
      ctx.font = '10px "Courier New",monospace';
      ctx.fillText("WASD: Move MLB #54  ·  SHIFT: Sprint", CW / 2, CH - 10);
    }
  }

  private rPassMode() {
    const QB = this.players.find((p) => p.role === "QB");
    const s = this.state;
    if (QB && this.passTarget) this.rTrajectory(QB, this.passTarget);
    const ctx = this.ctx;
    ctx.fillStyle = "rgba(0,0,0,0.78)";
    ctx.fillRect(0, CH - 56, CW, 56);

    // ── ROW 1: Throw type pills (Q key) ──
    const types: Array<GameState['throwType']> = ['bullet', 'touch', 'lob'];
    const typeLabels: Record<GameState['throwType'], string> = {
      bullet: '▶ BULLET', touch: '◎ TOUCH', lob: '↑ LOB',
    };
    const typeDescs: Record<GameState['throwType'], string> = {
      bullet: 'FAST · FLAT', touch: 'BALANCED', lob: 'HIGH · SLOW',
    };
    const typeColors: Record<GameState['throwType'], string> = {
      bullet: '#ff6644', touch: '#ffe066', lob: '#44aaff',
    };
    const pilW = 74, pilH = 18, pilGap = 5;
    const pilX0 = 14;
    const row1Y = CH - 52;
    types.forEach((tt, i) => {
      const active = tt === s.throwType;
      const px = pilX0 + i * (pilW + pilGap);
      ctx.fillStyle = active ? typeColors[tt] : 'rgba(255,255,255,0.09)';
      ctx.fillRect(px, row1Y, pilW, pilH);
      ctx.fillStyle = active ? '#000' : (typeColors[tt] + 'aa');
      ctx.font = `${active ? 'bold ' : ''}8px "Courier New",monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(typeLabels[tt], px + pilW / 2, row1Y + 12);
    });
    // [Q] hint + desc
    ctx.fillStyle = typeColors[s.throwType];
    ctx.font = 'bold 8px "Courier New",monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`[Q] ${typeDescs[s.throwType]}`, pilX0 + types.length * (pilW + pilGap) + 4, row1Y + 12);

    // ── ROW 2: Throw height pills (E key) ──
    const heights: Array<GameState['throwHeight']> = ['high', 'normal', 'low'];
    const heightLabels: Record<GameState['throwHeight'], string> = {
      high: '↑ HIGH', normal: '◎ NORMAL', low: '↓ LOW',
    };
    const heightDescs: Record<GameState['throwHeight'], string> = {
      high: 'JUMP BALL', normal: 'STANDARD', low: 'BACK SHOULDER',
    };
    const heightColors: Record<GameState['throwHeight'], string> = {
      high: '#cc88ff', normal: '#aaaaaa', low: '#55dd88',
    };
    const row2Y = CH - 30;
    heights.forEach((hh, i) => {
      const active = hh === s.throwHeight;
      const px = pilX0 + i * (pilW + pilGap);
      ctx.fillStyle = active ? heightColors[hh] : 'rgba(255,255,255,0.09)';
      ctx.fillRect(px, row2Y, pilW, pilH);
      ctx.fillStyle = active ? '#000' : (heightColors[hh] + 'aa');
      ctx.font = `${active ? 'bold ' : ''}8px "Courier New",monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(heightLabels[hh], px + pilW / 2, row2Y + 12);
    });
    // [E] hint + desc
    ctx.fillStyle = heightColors[s.throwHeight];
    ctx.font = 'bold 8px "Courier New",monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`[E] ${heightDescs[s.throwHeight]}`, pilX0 + heights.length * (pilW + pilGap) + 4, row2Y + 12);

    // Main throw hint — right-side centered
    const leftUsed = pilX0 + types.length * (pilW + pilGap) + 80;
    ctx.fillStyle = '#ff9933';
    ctx.font = 'bold 11px "Courier New",monospace';
    ctx.textAlign = 'center';
    ctx.fillText('AIM WITH MOUSE — RELEASE TO THROW', leftUsed + (CW - leftUsed) / 2, CH - 38);
  }
  private rTrajectory(QB: ColoredPlayer, target: Vec2) {
    const ctx = this.ctx,
      s = this.state,
      start = this.w2s(QB.x, QB.y),
      end = this.w2s(target.x, target.y);
    const dx = end.x - start.x,
      dy = end.y - start.y;
    // Arc height varies by throw type — visual preview matches physics
    const arcTypeMult = s.throwType === 'bullet' ? 0.44 : s.throwType === 'lob' ? 2.3 : 1.0;
    const arcH = Math.min(90, Math.sqrt(dx ** 2 + dy ** 2) * 0.28) * arcTypeMult;
    // Tint the trajectory line by throw type
    const arcColor = s.throwType === 'bullet' ? '#ff6644' : s.throwType === 'lob' ? '#44aaff' : '#ffe066';
    for (let i = 0; i <= 22; i++) {
      const t = i / 22;
      ctx.globalAlpha = (1 - t * 0.55) * 0.88;
      ctx.fillStyle = arcColor;
      ctx.beginPath();
      ctx.arc(
        start.x + dx * t,
        start.y + dy * t - arcH * Math.sin(t * Math.PI),
        3 - t * 1.2,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = arcColor + 'bb';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(end.x, end.y, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(end.x - 20, end.y);
    ctx.lineTo(end.x + 20, end.y);
    ctx.moveTo(end.x, end.y - 20);
    ctx.lineTo(end.x, end.y + 20);
    ctx.stroke();
  }

  private rLiveHint() {
    const ctx = this.ctx,
      s = this.state,
      userOnOffense = s.possession === s.controlledTeam;
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(0, CH - 30, CW, 30);
    ctx.fillStyle = "#888";
    ctx.font = '10px "Courier New",monospace';
    ctx.textAlign = "center";
    if (userOnOffense) {
      const c = this.players.find((p) => p.isCarrier);
      if (c?.role === "QB")
        ctx.fillText(
          "WASD: Move QB  ·  HOLD LMB: Aim pass  ·  SHIFT: Sprint",
          CW / 2,
          CH - 10,
        );
      else
        ctx.fillText(
          "WASD: Run  ·  SHIFT: Sprint  ·  [TANK] breaks tackles — build momentum!",
          CW / 2,
          CH - 10,
        );
    } else {
      ctx.fillStyle = "#00ddff";
      ctx.fillText(
        "WASD: Move MLB #54  ·  SHIFT: Sprint  ·  Chase the ball carrier!",
        CW / 2,
        CH - 10,
      );
    }
  }

  private rWindIndicator() {
    const s = this.state;
    if (Math.abs(s.windX) < 3) return;
    const ctx = this.ctx;
    const strength = Math.abs(s.windX);
    const blowRight = s.windX > 0;
    const label = strength >= 22 ? 'STRONG WIND' : strength >= 12 ? 'WIND' : 'BREEZE';
    const color = strength >= 22 ? '#ff6644' : strength >= 12 ? '#ffcc44' : '#aaddff';
    // Positioned top-right, just inside the HUD score area
    const wx = CW - 110, wy = 42;
    ctx.fillStyle = 'rgba(0,0,0,0.60)';
    ctx.fillRect(wx - 6, wy - 14, 104, 22);
    ctx.fillStyle = color;
    ctx.font = 'bold 8px "Courier New",monospace';
    ctx.textAlign = 'left';
    ctx.fillText(label, wx, wy - 2);
    // Wind arrow ticks — more ticks = stronger wind
    const nTicks = strength >= 22 ? 3 : strength >= 12 ? 2 : 1;
    const dir = blowRight ? 1 : -1;
    for (let i = 0; i < nTicks; i++) {
      const ax = blowRight ? wx + 2 + i * 18 : wx + 70 - i * 18;
      ctx.globalAlpha = 0.45 + (i / nTicks) * 0.55;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(ax, wy + 5);
      ctx.lineTo(ax + dir * 11, wy + 5);
      ctx.lineTo(ax + dir * 7, wy + 1);
      ctx.moveTo(ax + dir * 11, wy + 5);
      ctx.lineTo(ax + dir * 7, wy + 9);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  private rCatchWindow() {
    const s = this.state;
    if (s.catchWindowTimer <= 0 || !s.catchWindowText) return;
    const ctx = this.ctx;
    const alpha = Math.min(1, s.catchWindowTimer / 0.4);
    const text  = s.catchWindowText;
    // Color by catch type
    let color = "#ffffff";
    if (text === 'PERFECT CATCH!')    color = "#44ff88";
    else if (text === 'HIGH POINT CATCH!') color = "#44aaff";
    else if (text === 'CONTESTED CATCH!') color = "#ffcc44";
    else if (text === 'DIVING GRAB!')  color = "#aaffaa";
    // Pulsing scale for drama
    const pulse = 1.0 + Math.sin(s.catchWindowTimer * 14) * 0.04;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = "center";
    ctx.font = `bold ${Math.round(18 * pulse)}px "Courier New",monospace`;
    // Shadow for readability
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillText(text, CW / 2 + 2, CH - 52 + 2);
    ctx.fillStyle = color;
    ctx.fillText(text, CW / 2, CH - 52);
    ctx.restore();
  }

  private rResult() {
    const ctx = this.ctx,
      s = this.state,
      a = Math.min(1, s.phaseTimer * 3);
    ctx.fillStyle = `rgba(0,0,0,${a * 0.72})`;
    ctx.fillRect(0, 72, CW, CH - 72);
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.font = 'bold 30px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText(s.resultText, CW / 2, CH / 2 - 10);
    if (s.resultText.includes("FIRST DOWN")) {
      ctx.fillStyle = `rgba(255,228,80,${a})`;
      ctx.font = 'bold 18px "Courier New",monospace';
      ctx.fillText("⚡ FIRST DOWN!", CW / 2, CH / 2 + 30);
    }
    ctx.fillStyle = `rgba(150,150,150,${a * 0.7})`;
    ctx.font = '11px "Courier New",monospace';
    ctx.fillText("Click or wait for next play...", CW / 2, CH / 2 + 68);
  }

  private rTouchdown() {
    const ctx = this.ctx,
      s = this.state;
    const tm = s.possession === "home" ? s.homeTeam : s.awayTeam;
    // Team-color flash backdrop (intense at t=0, fades to dark)
    const flash = clamp(1 - s.tdAnimTimer / 0.45, 0, 1);
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(0, 0, CW, CH);
    if (flash > 0) {
      ctx.save();
      ctx.globalAlpha = flash * 0.55;
      ctx.fillStyle = tm.primary;
      ctx.fillRect(0, 0, CW, CH);
      ctx.restore();
    }
    const pulse = 1 + Math.sin(s.tdAnimTimer * 9) * 0.045;
    ctx.save();
    ctx.translate(CW / 2, CH / 2 - 60);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = "#FFD700";
    ctx.font = 'bold 48px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("TOUCHDOWN!", 0, 0);
    ctx.restore();
    ctx.fillStyle = tm.secondary;
    ctx.font = 'bold 18px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText(tm.name.toUpperCase(), CW / 2, CH / 2 - 18);
    // Score with count-up animation (0.6s ramp from pre-TD totals)
    const k = clamp(s.tdAnimTimer / 0.6, 0, 1);
    const ease = 1 - Math.pow(1 - k, 2);
    const dispHome = Math.round(this.tdScoreFromHome + (this.tdScoreToHome - this.tdScoreFromHome) * ease);
    const dispAway = Math.round(this.tdScoreFromAway + (this.tdScoreToAway - this.tdScoreFromAway) * ease);
    const counting = k < 1;
    ctx.fillStyle = counting ? "#FFE500" : "#ccc";
    ctx.font = counting
      ? 'bold 16px "Courier New",monospace'
      : '13px "Courier New",monospace';
    ctx.fillText(
      `${s.homeTeam.abbr} ${dispHome}  ·  ${s.awayTeam.abbr} ${dispAway}`,
      CW / 2,
      CH / 2 + 4,
    );
    // Animated signature celebration mid-screen
    this.drawCelebration(CW / 2, CH / 2 + 70, tm);
    // CRT scanlines + flicker overlay (sells the 90s broadcast feel)
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = "#000";
    for (let y = 0; y < CH; y += 3) ctx.fillRect(0, y, CW, 1);
    ctx.restore();
    if (Math.random() < 0.06) {
      ctx.save();
      ctx.globalAlpha = 0.08;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, CW, CH);
      ctx.restore();
    }
  }

  private rTurnover() {
    const ctx = this.ctx,
      s = this.state,
      a = Math.min(1, s.phaseTimer * 2.5);
    ctx.fillStyle = `rgba(0,0,0,${a * 0.78})`;
    ctx.fillRect(0, 72, CW, CH - 72);
    ctx.fillStyle = `rgba(255,80,80,${a})`;
    ctx.font = 'bold 28px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText(s.turnoverText, CW / 2, CH / 2 - 10);
    const nt = s.possession === "home" ? s.homeTeam : s.awayTeam;
    ctx.fillStyle = `rgba(200,200,200,${a})`;
    ctx.font = 'bold 15px "Courier New",monospace';
    ctx.fillText(`${nt.name.toUpperCase()} takes over`, CW / 2, CH / 2 + 30);
    ctx.fillStyle = `rgba(160,160,160,${a})`;
    ctx.font = '12px "Courier New",monospace';
    ctx.fillText(s.resultText, CW / 2, CH / 2 + 58);
    // 4th-down stop "Zombieland" celebration
    if (s.celebrationName === "Zombieland") {
      this.drawCelebration(CW / 2, CH / 2 + 100, nt);
    }
  }

  private rGameOver() {
    const ctx = this.ctx,
      s = this.state;
    ctx.fillStyle = "rgba(0,0,0,0.93)";
    ctx.fillRect(0, 0, CW, CH);
    ctx.fillStyle = "#FFE500";
    ctx.font = 'bold 44px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("FINAL SCORE", CW / 2, CH / 2 - 90);
    // Home team score row
    ctx.fillStyle = s.homeTeam.primary;
    ctx.fillRect(CW / 2 - 200, CH / 2 - 55, 400, 44);
    ctx.fillStyle = s.homeTeam.secondary;
    ctx.fillRect(CW / 2 - 200, CH / 2 - 55, 5, 44);
    ctx.fillStyle = s.homeTeam.textColor;
    ctx.font = 'bold 14px "Courier New",monospace';
    ctx.textAlign = "left";
    ctx.fillText(s.homeTeam.city.toUpperCase(), CW / 2 - 188, CH / 2 - 33);
    ctx.font = 'bold 11px "Courier New",monospace';
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.fillText("HOME", CW / 2 - 188, CH / 2 - 18);
    ctx.fillStyle = s.homeTeam.textColor;
    ctx.font = 'bold 26px "Courier New",monospace';
    ctx.textAlign = "right";
    ctx.fillText(String(s.homeScore), CW / 2 + 192, CH / 2 - 18);
    // Away team score row
    ctx.fillStyle = s.awayTeam.primary;
    ctx.fillRect(CW / 2 - 200, CH / 2 - 4, 400, 44);
    ctx.fillStyle = s.awayTeam.secondary;
    ctx.fillRect(CW / 2 - 200, CH / 2 - 4, 5, 44);
    ctx.fillStyle = s.awayTeam.textColor;
    ctx.font = 'bold 14px "Courier New",monospace';
    ctx.textAlign = "left";
    ctx.fillText(s.awayTeam.city.toUpperCase(), CW / 2 - 188, CH / 2 + 18);
    ctx.font = 'bold 11px "Courier New",monospace';
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.fillText("AWAY", CW / 2 - 188, CH / 2 + 33);
    ctx.fillStyle = s.awayTeam.textColor;
    ctx.font = 'bold 26px "Courier New",monospace';
    ctx.textAlign = "right";
    ctx.fillText(String(s.awayScore), CW / 2 + 192, CH / 2 + 33);
    ctx.textAlign = "center";
    const winner =
      s.homeScore > s.awayScore
        ? s.homeTeam
        : s.homeScore < s.awayScore
          ? s.awayTeam
          : null;
    if (winner) {
      ctx.fillStyle = "#FFE500";
      ctx.font = 'bold 20px "Courier New",monospace';
      ctx.fillText(`${winner.city.toUpperCase()} WINS!`, CW / 2, CH / 2 + 72);
    } else {
      ctx.fillStyle = "#aaa";
      ctx.font = 'bold 18px "Courier New",monospace';
      ctx.fillText("TIE GAME", CW / 2, CH / 2 + 60);
    }
    ctx.fillStyle = "#FFE500";
    ctx.fillRect(CW / 2 - 110, CH / 2 + 95, 220, 38);
    ctx.fillStyle = "#000";
    ctx.font = 'bold 14px "Courier New",monospace';
    ctx.fillText("PLAY AGAIN  [CLICK]", CW / 2, CH / 2 + 119);

    // ── POST-GAME STANDOUTS ──────────────────────────────────────────────
    const allStats = Object.values(s.gameStats);
    if (allStats.length > 0) {
      const topQB = allStats
        .filter(l => l.role === 'QB' && l.passAtt > 0)
        .sort((a, b) => b.passYds - a.passYds)[0];
      const topRusher = allStats
        .filter(l => l.rushAtt > 0)
        .sort((a, b) => b.rushYds - a.rushYds)[0];
      const topRec = allStats
        .filter(l => l.rec > 0)
        .sort((a, b) => b.recYds - a.recYds)[0];
      const topDef = allStats
        .filter(l => (l.tackles + l.sacks) > 0)
        .sort((a, b) => (b.tackles + b.sacks * 2) - (a.tackles + a.sacks * 2))[0];

      const SX = CW / 2, SY = CH / 2 + 148;
      const panelH = 12 + [topQB, topRusher, topRec, topDef].filter(Boolean).length * 14;
      ctx.fillStyle = 'rgba(0,0,0,0.72)';
      ctx.fillRect(SX - 220, SY - 4, 440, panelH + 4);
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 1;
      ctx.strokeRect(SX - 220, SY - 4, 440, panelH + 4);

      ctx.font = 'bold 8px "Courier New",monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFE500';
      ctx.fillText('GAME STANDOUTS', SX, SY + 7);

      const standRow = (icon: string, label: string, name: string, stat: string, y: number) => {
        ctx.textAlign = 'left';
        ctx.fillStyle = '#888';
        ctx.font = '8px "Courier New",monospace';
        ctx.fillText(`${icon} ${label}`, SX - 215, y);
        ctx.fillStyle = '#eee';
        ctx.fillText(name, SX - 150, y);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#FFE500';
        ctx.font = 'bold 8px "Courier New",monospace';
        ctx.fillText(stat, SX + 215, y);
        ctx.textAlign = 'center';
      };

      let ry = SY + 20;
      if (topQB)     { standRow('★', 'QB ', topQB.name,    `${topQB.passYds}YDS  ${topQB.passTD}TD  ${topQB.passInt}INT`, ry); ry += 14; }
      if (topRusher) { standRow('▶', 'RUN', topRusher.name, `${topRusher.rushYds}YDS  ${topRusher.rushTD}TD`, ry); ry += 14; }
      if (topRec)    { standRow('●', 'REC', topRec.name,    `${topRec.recYds}YDS  ${topRec.rec}REC  ${topRec.recTD}TD`, ry); ry += 14; }
      if (topDef)    { standRow('■', 'DEF', topDef.name,    `${topDef.tackles}TK  ${topDef.sacks}SK  ${topDef.ints}INT`, ry); }
    }
  }

  private rPause() {
    const ctx = this.ctx,
      s = this.state,
      cx = CW / 2,
      cy = CH / 2;
    ctx.fillStyle = "rgba(0,0,0,0.78)";
    ctx.fillRect(0, 0, CW, CH);
    // Extended panel to fit 4 buttons + controls toggle
    ctx.fillStyle = "#0d1322";
    ctx.fillRect(cx - 140, cy - 140, 280, 358);
    ctx.strokeStyle = "#2a3a60";
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 140, cy - 140, 280, 358);
    ctx.fillStyle = "#FFE500";
    ctx.font = 'bold 22px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("GAME PAUSED", cx, cy - 100);
    const mm2 = Math.floor(s.timeRemaining / 60),
      ss3 = Math.floor(s.timeRemaining % 60);
    ctx.fillStyle = "#889";
    ctx.font = '11px "Courier New",monospace';
    ctx.fillText(
      `Q${s.quarter}  ${mm2}:${ss3.toString().padStart(2, "0")}  ·  ${s.homeTeam.name} ${s.homeScore} – ${s.awayTeam.name} ${s.awayScore}`,
      cx,
      cy - 72,
    );
    const btn = (
      label: string,
      y: number,
      fg: string,
      bg: string,
      border: string,
    ) => {
      ctx.fillStyle = bg;
      ctx.fillRect(cx - 100, y, 200, 38);
      ctx.strokeStyle = border;
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 100, y, 200, 38);
      ctx.fillStyle = fg;
      ctx.font = 'bold 13px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText(label, cx, y + 24);
    };
    btn("▶  RESUME  [P / ESC]", cy - 50, "#fff", "#1a3060", "#4488ee");
    btn("↺  RESTART GAME", cy + 4, "#aaa", "#1a2535", "#3a5070");
    btn("✕  QUIT TO MENU", cy + 54, "#887", "#1a1520", "#504060");
    // Controls toggle button
    const ctrlOn = this.showControls;
    btn(
      `🕹  CONTROLS: ${ctrlOn ? "ON" : "OFF"}`,
      cy + 108,
      ctrlOn ? "#44ff88" : "#ff6666",
      ctrlOn ? "#0d2a18" : "#2a0d0d",
      ctrlOn ? "#33cc66" : "#cc3333",
    );
  }

  // ─── LANDING ─────────────────────────────────────────
  private rLanding() {
    const ctx = this.ctx,
      cx = CW / 2,
      cy = CH / 2;
    const grad = ctx.createLinearGradient(0, 0, 0, CH);
    grad.addColorStop(0, "#04080f");
    grad.addColorStop(1, "#0a1820");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CW, CH);
    ctx.fillStyle = "#0d2210";
    ctx.fillRect(0, CH * 0.55, CW, CH * 0.45);
    ctx.strokeStyle = "rgba(255,255,255,0.07)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 10; i++) {
      const lx = i * (CW / 10);
      ctx.beginPath();
      ctx.moveTo(lx, CH * 0.55);
      ctx.lineTo(lx, CH);
      ctx.stroke();
    }
    ctx.fillStyle = "#FFE500";
    ctx.font = 'bold 58px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("GRIDIRON", cx, cy - 62);
    ctx.fillStyle = "#fff";
    ctx.font = 'bold 58px "Courier New",monospace';
    ctx.fillText("BLITZ", cx, cy - 2);
    ctx.fillStyle = "#445";
    ctx.font = '11px "Courier New",monospace';
    ctx.fillText(
      "2D American Football · 32 Teams · Physics-Based Gameplay",
      cx,
      cy + 22,
    );

    // 3 buttons
    ctx.fillStyle = "#1d7fd4";
    ctx.fillRect(cx - 130, cy + 42, 260, 40);
    ctx.strokeStyle = "#4aabff";
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 130, cy + 42, 260, 40);
    ctx.fillStyle = "#fff";
    ctx.font = 'bold 12px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("▶  LOG IN WITH REPLIT", cx, cy + 67);

    ctx.fillStyle = "#1e4a7a";
    ctx.fillRect(cx - 130, cy + 90, 260, 40);
    ctx.strokeStyle = "#2a6aaa";
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 130, cy + 90, 260, 40);
    ctx.fillStyle = "#ccc";
    ctx.font = 'bold 12px "Courier New",monospace';
    ctx.fillText("CREATE ACCOUNT", cx, cy + 115);

    ctx.fillStyle = "#161e2e";
    ctx.fillRect(cx - 130, cy + 138, 260, 32);
    ctx.strokeStyle = "#2a3a4e";
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 130, cy + 138, 260, 32);
    ctx.fillStyle = "#778";
    ctx.font = '11px "Courier New",monospace';
    ctx.fillText("PLAY AS GUEST", cx, cy + 159);

    ctx.fillStyle = "#334";
    ctx.font = '9px "Courier New",monospace';
    ctx.fillText("[SPACE / ENTER] to start", cx, cy + 188);
  }

  // ─── GUEST WARNING OVERLAY ───────────────────────────
  private rGuestWarning() {
    const ctx = this.ctx,
      cx = CW / 2,
      cy = CH / 2;
    ctx.fillStyle = "rgba(0,0,0,0.82)";
    ctx.fillRect(0, 0, CW, CH);
    ctx.fillStyle = "#0d1322";
    ctx.fillRect(cx - 200, cy - 90, 400, 220);
    ctx.strokeStyle = "#cc4400";
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - 200, cy - 90, 400, 220);
    ctx.fillStyle = "#ff8800";
    ctx.font = 'bold 18px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("⚠  GUEST MODE", cx, cy - 60);
    ctx.fillStyle = "#bbb";
    ctx.font = '13px "Courier New",monospace';
    ctx.fillText("Progress will not be saved.", cx, cy - 30);
    ctx.fillStyle = "#889";
    ctx.font = '10px "Courier New",monospace';
    ctx.fillText(
      "Your scores and settings reset when you close the game.",
      cx,
      cy - 10,
    );
    ctx.fillStyle = "#1a6030";
    ctx.fillRect(cx - 120, cy + 20, 110, 38);
    ctx.strokeStyle = "#2a8040";
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 120, cy + 20, 110, 38);
    ctx.fillStyle = "#44ff88";
    ctx.font = 'bold 12px "Courier New",monospace';
    ctx.fillText("CONTINUE", cx - 65, cy + 44);
    ctx.fillStyle = "#3a1020";
    ctx.fillRect(cx + 10, cy + 20, 110, 38);
    ctx.strokeStyle = "#6a2030";
    ctx.lineWidth = 2;
    ctx.strokeRect(cx + 10, cy + 20, 110, 38);
    ctx.fillStyle = "#ff8888";
    ctx.font = 'bold 12px "Courier New",monospace';
    ctx.fillText("GO BACK", cx + 65, cy + 44);
  }

  // ─── FAVORITE TEAM ───────────────────────────────────
  private rFavoriteTeam() {
    const ctx = this.ctx,
      s = this.state,
      cx = CW / 2;
    const grad = ctx.createLinearGradient(0, 0, 0, CH);
    grad.addColorStop(0, "#060b14");
    grad.addColorStop(1, "#0c1628");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CW, CH);
    ctx.fillStyle = "#FFE500";
    ctx.font = 'bold 22px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("PICK YOUR FAVORITE TEAM", cx, 44);
    ctx.fillStyle = "#445";
    ctx.font = '10px "Courier New",monospace';
    ctx.fillText(
      "Shown in the scoreboard and used for quick-start games",
      cx,
      62,
    );
    const cols = 8,
      rows = 4,
      bw = 108,
      bh = 48,
      gap = 5;
    const totalW = cols * (bw + gap) - gap,
      startX = cx - totalW / 2;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const ti = r * cols + c;
        if (ti >= TEAMS.length) continue;
        const team = TEAMS[ti],
          bx = startX + c * (bw + gap),
          by = 96 + r * (bh + gap),
          sel = ti === s.favoriteTeamIdx;
        ctx.fillStyle = sel ? team.primary : "#111820";
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = sel ? team.secondary : "#1e2a38";
        ctx.lineWidth = sel ? 2 : 1;
        ctx.strokeRect(bx, by, bw, bh);
        if (sel) {
          ctx.fillStyle = team.secondary;
          ctx.fillRect(bx, by + bh - 4, bw, 4);
        }
        ctx.fillStyle = sel ? team.textColor || "#fff" : "#889";
        ctx.font = sel
          ? 'bold 9px "Courier New",monospace'
          : '8px "Courier New",monospace';
        ctx.textAlign = "center";
        ctx.fillText(team.name, bx + bw / 2, by + bh / 2 + 4);
      }
    const fav = TEAMS[s.favoriteTeamIdx];
    ctx.fillStyle = fav.primary;
    ctx.fillRect(cx - 120, CH - 58, 240, 38);
    ctx.strokeStyle = fav.secondary;
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 120, CH - 58, 240, 38);
    ctx.fillStyle = fav.textColor || "#fff";
    ctx.font = 'bold 13px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText(`CONFIRM: ${fav.name}  [ENTER]`, cx, CH - 34);
  }

  // ─── TUTORIAL ────────────────────────────────────────
  private rTutorial() {
    const ctx = this.ctx,
      cx = CW / 2,
      cy = CH / 2;
    const grad = ctx.createLinearGradient(0, 0, 0, CH);
    grad.addColorStop(0, "#060b14");
    grad.addColorStop(1, "#0c1628");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CW, CH);
    ctx.fillStyle = "#FFE500";
    ctx.font = 'bold 24px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("HOW TO PLAY", cx, 44);
    ctx.fillStyle = "#445";
    ctx.font = '10px "Courier New",monospace';
    ctx.fillText(
      "Master these 4 control schemes to dominate on the field",
      cx,
      62,
    );

    const panel = (
      px: number,
      py: number,
      pw: number,
      ph: number,
      title: string,
      lines: string[],
      color: string,
    ) => {
      ctx.fillStyle = "#0d1420";
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(px, py, pw, ph);
      ctx.fillStyle = color;
      ctx.fillRect(px, py, pw, 22);
      ctx.fillStyle = "#000";
      ctx.font = 'bold 11px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText(title, px + pw / 2, py + 16);
      lines.forEach((l, i) => {
        ctx.fillStyle = "#ccc";
        ctx.font = '10px "Courier New",monospace';
        ctx.textAlign = "left";
        ctx.fillText(l, px + 10, py + 36 + i * 18);
      });
    };

    panel(
      40,
      80,
      200,
      160,
      "WASD / MOVEMENT",
      [
        "W/A/S/D — Move player",
        "SHIFT — Sprint (drains",
        "  stamina)",
        "Space/Enter — Snap ball",
      ],
      "#4488ee",
    );
    panel(
      260,
      80,
      200,
      160,
      "ARROW KEYS",
      [
        "↑↓←→ — Also moves player",
        "Works same as WASD",
        "Good for left-handed",
        "players!",
      ],
      "#44aa44",
    );
    panel(
      480,
      80,
      200,
      160,
      "MOUSE / PASS",
      [
        "Hold LMB — Aim pass",
        "Release — Throw ball",
        "Trajectory shown on",
        "  screen as dots",
      ],
      "#ee8844",
    );
    panel(
      700,
      80,
      200,
      160,
      "GAMEPAD",
      [
        "Left stick — Move",
        "A button — Snap/Action",
        "Aim pass with right stick",
        "Full controller support",
      ],
      "#aa44aa",
    );

    // Key roles
    ctx.fillStyle = "#0d1420";
    ctx.fillRect(40, 255, 820, 130);
    ctx.strokeStyle = "#2a3a5e";
    ctx.lineWidth = 1;
    ctx.strokeRect(40, 255, 820, 130);
    ctx.fillStyle = "#FFE500";
    ctx.font = 'bold 11px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("YOUR ROLE EACH DRIVE", cx, 275);
    const roleRows = [
      [
        "OFFENSE",
        "QB (Cannon Arm)",
        "Higher throw speed. Lead receivers deep.",
        "Hold LMB to aim, release to fire.",
      ],
      [
        "OFFENSE",
        "RB (Tank)",
        "30-55% tackle break at full speed.",
        "Build momentum before contact.",
      ],
      [
        "DEFENSE",
        "MLB #54",
        "Cyan highlighted linebacker.",
        "WASD to chase and tackle the ball carrier.",
      ],
    ];
    roleRows.forEach((row, i) => {
      const ry = 292 + i * 28;
      const tagColor = row[0] === "OFFENSE" ? "#4488ee" : "#ee4444";
      ctx.fillStyle = tagColor;
      ctx.font = 'bold 9px "Courier New",monospace';
      ctx.textAlign = "left";
      ctx.fillText(row[0], 60, ry);
      ctx.fillStyle = "#ffe066";
      ctx.font = 'bold 11px "Courier New",monospace';
      ctx.fillText(row[1], 140, ry);
      ctx.fillStyle = "#ccc";
      ctx.font = '10px "Courier New",monospace';
      ctx.fillText(row[2], 320, ry);
      ctx.fillStyle = "#889";
      ctx.font = '9px "Courier New",monospace';
      ctx.fillText(row[3], 600, ry);
    });

    // Skip button
    ctx.fillStyle = "#FFE500";
    ctx.fillRect(cx - 130, CH - 58, 260, 38);
    ctx.strokeStyle = "#cc9900";
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 130, CH - 58, 260, 38);
    ctx.fillStyle = "#000";
    ctx.font = 'bold 14px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("SKIP TUTORIAL  [SPACE / ENTER]", cx, CH - 34);
  }

  // ─── TEAM SELECT ─────────────────────────────────────
  private rTeamSelect() {
    const ctx = this.ctx, s = this.state, cx = CW / 2;
    // Background (matches franchise screens)
    const grad = ctx.createLinearGradient(0, 0, 0, CH);
    grad.addColorStop(0, "#060b14"); grad.addColorStop(1, "#0d1a2e");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, CW, CH);

    // ── Header ──
    ctx.fillStyle = "rgba(255,255,255,0.06)"; ctx.fillRect(0, 0, CW, 52);
    ctx.fillStyle = "#FFE500"; ctx.font = 'bold 20px "Arial Black",sans-serif';
    ctx.textAlign = "center"; ctx.fillText("SELECT YOUR TEAMS", cx, 34);

    // BACK button
    ctx.fillStyle = "rgba(255,255,255,0.14)"; ctx.beginPath();
    ctx.roundRect(14, 13, 88, 27, 5); ctx.fill();
    ctx.fillStyle = "#aac8ff"; ctx.font = 'bold 12px Arial,sans-serif';
    ctx.textAlign = "center"; ctx.fillText("◀ BACK", 58, 31);

    // HOME / AWAY tabs
    const col = s.menuCursor;
    const tabW = 130, tabH = 28, tabY = 12;
    [[0, "HOME"], [1, "AWAY"]].forEach(([ci, lbl]) => {
      const tx = cx + (ci as number === 0 ? -tabW - 4 : 4);
      ctx.fillStyle = col === ci ? "#FFE500" : "rgba(255,255,255,0.10)";
      ctx.beginPath(); ctx.roundRect(tx, tabY, tabW, tabH, 5); ctx.fill();
      ctx.fillStyle = col === ci ? "#000" : "rgba(255,255,255,0.55)";
      ctx.font = 'bold 11px "Arial Black",sans-serif'; ctx.textAlign = "center";
      ctx.fillText(lbl as string, tx + tabW / 2, tabY + 19);
    });

    // ── 8×4 Team Grid (identical to franchise new team) ──
    const COLS = 8, ROWS = 4, TW = 110, TH = 74;
    const ox = (CW - COLS * TW) / 2;  // = 40
    const oy = 58;
    for (let i = 0; i < Math.min(32, TEAMS.length); i++) {
      const t = TEAMS[i]!;
      const gc = i % COLS, gr = Math.floor(i / COLS);
      const sx = ox + gc * TW, sy = oy + gr * TH;
      const isHome = i === s.selectedTeam1;
      const isAway = i === s.selectedTeam2;
      const isActive = col === 0 ? isHome : isAway;
      const isOther  = col === 0 ? isAway : isHome;

      // Active tile pulses its team color (1.0 ↔ 0.78 over ~1.5s)
      const pulse = isActive ? 0.89 + Math.sin(this._uiTime * 4.2) * 0.11 : 1;
      ctx.globalAlpha = (isActive ? 1.0 : isOther ? 0.75 : 0.55) * pulse;
      ctx.fillStyle = t.primary + (isActive ? "ff" : "cc");
      ctx.strokeStyle = isActive ? "#FFE500" : isOther ? "rgba(255,255,255,0.45)" : "rgba(255,255,255,0.18)";
      ctx.lineWidth = isActive ? (2.5 + Math.sin(this._uiTime * 4.2) * 0.7) : 1;
      ctx.beginPath(); ctx.roundRect(sx + 2, sy + 2, TW - 4, TH - 4, 5);
      ctx.fill(); ctx.stroke();
      ctx.globalAlpha = 1;
      // Active tile gets a subtle outer glow
      if (isActive) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const glowA = 0.18 + Math.sin(this._uiTime * 4.2) * 0.10;
        ctx.shadowColor = t.primary;
        ctx.shadowBlur = 14;
        ctx.fillStyle = `rgba(255,229,0,${glowA})`;
        ctx.beginPath(); ctx.roundRect(sx + 2, sy + 2, TW - 4, TH - 4, 5);
        ctx.fill();
        ctx.restore();
      }

      ctx.font = 'bold 14px "Arial Black",sans-serif';
      ctx.fillStyle = isActive ? "#FFE500" : (t.textColor ?? "#fff");
      ctx.textAlign = "center"; ctx.fillText(t.abbr, sx + TW / 2, sy + 27);
      ctx.font = "10px Arial"; ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.fillText(t.city, sx + TW / 2, sy + 43);
      ctx.fillText(t.name, sx + TW / 2, sy + 56);
      // HOME / AWAY badge on selected tiles
      if (isHome || isAway) {
        ctx.fillStyle = isHome ? "#4aafff" : "#ffaa22";
        ctx.font = "bold 8px Arial";
        ctx.fillText(isHome ? "HOME" : "AWAY", sx + TW / 2, sy + TH - 6);
      }
    }
    ctx.globalAlpha = 1;

    // ── Footer strip — selected matchup preview + CONTINUE ──
    const fy = oy + ROWS * TH + 4; // ~354
    const hTeam = TEAMS[s.selectedTeam1]!;
    const aTeam = TEAMS[s.selectedTeam2]!;

    // Matchup preview strip
    ctx.fillStyle = "rgba(255,255,255,0.05)"; ctx.fillRect(0, fy, CW, 36);
    ctx.font = 'bold 13px "Arial Black",sans-serif'; ctx.textAlign = "center";
    ctx.fillStyle = "#aac8ff"; ctx.fillText(aTeam.abbr, cx - 100, fy + 23);
    ctx.fillStyle = "rgba(255,255,255,0.4)"; ctx.font = "bold 11px Arial";
    ctx.fillText("AWAY", cx - 100, fy + 9);
    ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.font = "bold 18px Arial";
    ctx.fillText("@", cx, fy + 22);
    ctx.fillStyle = "#7affaa"; ctx.font = 'bold 13px "Arial Black",sans-serif';
    ctx.fillText(hTeam.abbr, cx + 100, fy + 23);
    ctx.fillStyle = "rgba(255,255,255,0.4)"; ctx.font = "bold 11px Arial";
    ctx.fillText("HOME", cx + 100, fy + 9);

    // Jersey cycle row
    const jy = fy + 42;
    const jt = col === 0 ? s.homeJersey : s.awayJersey;
    const jLabel = col === 0 ? `HOME JERSEY: ${jt}` : `AWAY JERSEY: ${jt}`;
    ctx.fillStyle = "rgba(255,255,255,0.07)"; ctx.fillRect(cx - 160, jy, 320, 28);
    ctx.fillStyle = "#FFE500"; ctx.font = 'bold 16px "Courier New",monospace';
    ctx.textAlign = "center"; ctx.fillText("◀", cx - 140, jy + 20);
    ctx.fillText("▶", cx + 140, jy + 20);
    ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.font = "bold 11px Arial";
    ctx.fillText(jLabel, cx, jy + 19);

    // CONTINUE button
    ctx.fillStyle = "#FFE500"; ctx.beginPath();
    ctx.roundRect(cx - 140, CH - 46, 280, 36, 8); ctx.fill();
    ctx.fillStyle = "#000"; ctx.font = 'bold 14px "Arial Black",sans-serif';
    ctx.textAlign = "center"; ctx.fillText("CONTINUE  ▶", cx, CH - 21);
    ctx.textAlign = "left";
  }

  // ─── MAIN MENU ───────────────────────────────────────
  private rMainMenu() {
    const ctx = this.ctx,
      s = this.state,
      cx = CW / 2,
      cy = CH / 2;
    // Stadium background gradient
    const grad = ctx.createLinearGradient(0, 0, 0, CH);
    grad.addColorStop(0, "#04080f");
    grad.addColorStop(0.55, "#0a1628");
    grad.addColorStop(1, "#03070d");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CW, CH);
    // Field silhouette with subtle horizontal scroll (yard lines drift left)
    ctx.fillStyle = "rgba(20,80,40,0.18)";
    ctx.fillRect(0, CH - 160, CW, 160);
    const scroll = (this._uiTime * 14) % (CW / 10);
    for (let i = -1; i < 12; i++) {
      ctx.fillStyle = "rgba(255,255,255,0.04)";
      ctx.fillRect(i * (CW / 10) - scroll, CH - 160, 2, 160);
    }
    // Soft accent glow
    const rg = ctx.createRadialGradient(cx, cy, 40, cx, cy, 460);
    rg.addColorStop(0, "rgba(80,140,220,0.10)");
    rg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, CW, CH);

    // Title drop-in (top → settle, with cubic ease + slight overshoot bounce)
    const titleT = clamp(this.menuIntroT / 0.55, 0, 1);
    const titleEase = 1 - Math.pow(1 - titleT, 3);
    const titleY = -30 + (40 + 30) * titleEase + (titleT < 1 ? 0 : Math.sin(this.menuIntroT * 8) * 0.5);
    ctx.save();
    ctx.globalAlpha = titleT;
    ctx.fillStyle = "rgba(255,229,0,0.92)";
    ctx.font = 'bold 22px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("GRIDIRON BLITZ", cx, titleY);
    ctx.fillStyle = "#5a7090";
    ctx.font = '10px "Courier New",monospace';
    ctx.fillText("SEASON 2026 · MAIN MENU", cx, titleY + 18);
    ctx.restore();

    // Container (glassmorphism)
    const W = 820,
      H = 440,
      x0 = cx - W / 2,
      y0 = cy - H / 2 + 10;
    ctx.fillStyle = "rgba(15,22,38,0.78)";
    ctx.fillRect(x0, y0, W, H);
    ctx.strokeStyle = "rgba(255,255,255,0.10)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x0 + 0.5, y0 + 0.5, W - 1, H - 1);
    // top inner highlight
    const top = ctx.createLinearGradient(0, y0, 0, y0 + 60);
    top.addColorStop(0, "rgba(255,255,255,0.06)");
    top.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = top;
    ctx.fillRect(x0, y0, W, 60);

    // Greeting bar
    const fav = TEAMS[s.favoriteTeamIdx];
    ctx.fillStyle = "#cce0ff";
    ctx.font = 'bold 14px "Courier New",monospace';
    ctx.textAlign = "left";
    ctx.fillText(
      s.guestMode ? `WELCOME, ${s.userName}` : `WELCOME BACK, ${s.userName}`,
      x0 + 24,
      y0 + 28,
    );
    ctx.fillStyle = "#7a8aa0";
    ctx.font = '10px "Courier New",monospace';
    ctx.fillText(
      s.guestMode
        ? "Playing as Guest · Progress will not save"
        : "Logged in via Replit",
      x0 + 24,
      y0 + 46,
    );
    // Favorite team chip
    if (!s.guestMode) {
      ctx.fillStyle = fav.primary;
      ctx.fillRect(x0 + W - 220, y0 + 18, 200, 32);
      ctx.fillStyle = fav.secondary;
      ctx.fillRect(x0 + W - 220, y0 + 18, 6, 32);
      ctx.fillStyle = fav.textColor || "#fff";
      ctx.font = 'bold 11px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText(`★ FAV: ${fav.name.toUpperCase()}`, x0 + W - 120, y0 + 38);
    }

    // 8 buttons in 2x4 grid
    const buttons: [string, string, string][] = [
      ["play_now", "Play Now", "Jump into a game"],
      ["franchise", "Franchise Mode", "Run your dynasty"],
      ["career", "Career Mode", "Live the player life"],
      ["customization", "Customization", "Edit teams & rosters"],
      ["legends", "Gridiron Legends", "Build your ultimate team"],
      ["playoff", "Playoff Mode", "Win the championship"],
      ["practice", "Practice", "Drills & playbook"],
      ["settings", "Settings", "Audio · controls · video"],
    ];
    for (let i = 0; i < 8; i++) {
      const col = i < 4 ? 0 : 1,
        row = i % 4;
      // Stagger slide-in: row 0 starts at t=0.4, each row +0.08s
      const btnT = clamp((this.menuIntroT - 0.4 - row * 0.08) / 0.35, 0, 1);
      const btnEase = 1 - Math.pow(1 - btnT, 3);
      // Left column slides in from left, right column from right
      const slideOffset = (col === 0 ? -300 : 300) * (1 - btnEase);
      const bx = (col === 0 ? cx - 380 : cx + 20) + slideOffset,
        by = cy - 140 + row * 72;
      if (btnT === 0) continue;       // not yet visible — skip render
      ctx.save();
      ctx.globalAlpha = btnT;
      const id = buttons[i][0],
        hov = this.hoveredMenuBtn === id,
        primary = id === "play_now";
      // Glass button
      ctx.fillStyle = hov
        ? primary
          ? "rgba(255,229,0,0.18)"
          : "rgba(60,100,180,0.32)"
        : "rgba(20,30,50,0.85)";
      ctx.fillRect(bx, by, 360, 64);
      ctx.strokeStyle = hov
        ? primary
          ? "rgba(255,229,0,0.85)"
          : "rgba(140,180,255,0.7)"
        : "rgba(255,255,255,0.14)";
      ctx.lineWidth = hov ? 2 : 1;
      ctx.strokeRect(bx + 0.5, by + 0.5, 359, 63);
      // Accent stripe
      ctx.fillStyle = primary ? "#FFE500" : hov ? "#6aa4ff" : "#3a4a66";
      ctx.fillRect(bx, by, 4, 64);
      // Label
      ctx.fillStyle = primary ? "#FFE500" : hov ? "#ffffff" : "#cce0ff";
      ctx.font = 'bold 16px "Courier New",monospace';
      ctx.textAlign = "left";
      ctx.fillText(buttons[i][1].toUpperCase(), bx + 22, by + 30);
      ctx.fillStyle = hov ? "#aabbd0" : "#6a7a90";
      ctx.font = '10px "Courier New",monospace';
      ctx.fillText(buttons[i][2], bx + 22, by + 50);
      if (primary) {
        ctx.fillStyle = "#FFE500";
        ctx.font = 'bold 10px "Courier New",monospace';
        ctx.textAlign = "right";
        ctx.fillText("▶", bx + 346, by + 38);
      }
      ctx.restore();
    }

    // Sign out / footer
    const soHov = this.hoveredMenuBtn === "signout";
    ctx.fillStyle = soHov ? "rgba(170,40,40,0.6)" : "rgba(40,20,28,0.7)";
    ctx.fillRect(cx + 260, cy + 200, 130, 28);
    ctx.strokeStyle = soHov ? "rgba(255,120,120,0.85)" : "rgba(160,80,90,0.4)";
    ctx.lineWidth = 1;
    ctx.strokeRect(cx + 260.5, cy + 200.5, 129, 27);
    ctx.fillStyle = soHov ? "#fff" : "#cc8899";
    ctx.font = 'bold 10px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText(
      s.guestMode ? "← BACK TO LOGIN" : "← SIGN OUT",
      cx + 325,
      cy + 218,
    );

    ctx.fillStyle = "#445566";
    ctx.font = '9px "Courier New",monospace';
    ctx.textAlign = "left";
    ctx.fillText("v3.0 · GRIDIRON BLITZ", x0 + 18, y0 + H - 12);
  }

  // ─── PLAY NOW SUB ────────────────────────────────────
  private rPlayNowSub() {
    const ctx = this.ctx,
      cx = CW / 2,
      cy = CH / 2;
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(0, 0, CW, CH);
    const W = 620,
      H = 460,
      x0 = cx - W / 2,
      y0 = cy - H / 2;
    ctx.fillStyle = "rgba(12,20,36,0.96)";
    ctx.fillRect(x0, y0, W, H);
    ctx.strokeStyle = "rgba(140,180,255,0.35)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x0 + 0.5, y0 + 0.5, W - 1, H - 1);
    ctx.fillStyle = "#FFE500";
    ctx.font = 'bold 18px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("PLAY NOW", cx, y0 + 30);
    ctx.fillStyle = "#7a8aa0";
    ctx.font = '10px "Courier New",monospace';
    ctx.fillText("CHOOSE A GAME MODE", cx, y0 + 48);

    const opts: [string, string, string][] = [
      ["exhibition", "EXHIBITION", "Standard play — quick game, your rules"],
      ["live", "PLAY NOW LIVE", "This week's real-world matchups"],
      ["eras", "PLAY NOW ERAS", "Classic matchups from football history"],
      [
        "moments",
        "CUSTOM GAME MOMENTS",
        "Iconic historical scenarios you can play",
      ],
    ];
    for (let i = 0; i < 4; i++) {
      const id = opts[i][0],
        hov = this.hoveredMenuBtn === id,
        by = cy - 140 + i * 82;
      ctx.fillStyle = hov ? "rgba(60,100,180,0.4)" : "rgba(20,30,50,0.85)";
      ctx.fillRect(cx - 280, by, 560, 72);
      ctx.strokeStyle = hov
        ? "rgba(140,180,255,0.85)"
        : "rgba(255,255,255,0.12)";
      ctx.lineWidth = hov ? 2 : 1;
      ctx.strokeRect(cx - 279.5, by + 0.5, 559, 71);
      ctx.fillStyle = hov ? "#FFE500" : "#3a4a66";
      ctx.fillRect(cx - 280, by, 5, 72);
      ctx.fillStyle = hov ? "#fff" : "#cce0ff";
      ctx.font = 'bold 16px "Courier New",monospace';
      ctx.textAlign = "left";
      ctx.fillText(opts[i][1], cx - 258, by + 32);
      ctx.fillStyle = hov ? "#aabbd0" : "#6a7a90";
      ctx.font = '11px "Courier New",monospace';
      ctx.fillText(opts[i][2], cx - 258, by + 54);
      ctx.fillStyle = hov ? "#FFE500" : "#445566";
      ctx.font = 'bold 14px "Courier New",monospace';
      ctx.textAlign = "right";
      ctx.fillText("▶", cx + 268, by + 42);
    }
    // Back button
    const bHov = this.hoveredMenuBtn === "back";
    ctx.fillStyle = bHov ? "rgba(80,100,140,0.6)" : "rgba(28,38,56,0.7)";
    ctx.fillRect(cx - 80, cy + 202, 160, 30);
    ctx.strokeStyle = bHov ? "rgba(180,200,240,0.7)" : "rgba(120,140,170,0.35)";
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - 79.5, cy + 202.5, 159, 29);
    ctx.fillStyle = bHov ? "#fff" : "#aabbd0";
    ctx.font = 'bold 11px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("← BACK", cx, cy + 221);
  }

  // ─── COMING SOON ─────────────────────────────────────
  private rComingSoon() {
    const ctx = this.ctx,
      s = this.state,
      cx = CW / 2,
      cy = CH / 2;
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(0, 0, CW, CH);
    const W = 520,
      H = 220,
      x0 = cx - W / 2,
      y0 = cy - H / 2;
    ctx.fillStyle = "rgba(15,22,38,0.97)";
    ctx.fillRect(x0, y0, W, H);
    ctx.strokeStyle = "rgba(255,229,0,0.6)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x0 + 0.5, y0 + 0.5, W - 1, H - 1);
    ctx.fillStyle = "#FFE500";
    ctx.font = 'bold 22px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText(s.comingSoonText.toUpperCase(), cx, y0 + 48);
    ctx.fillStyle = "#cce0ff";
    ctx.font = 'bold 14px "Courier New",monospace';
    ctx.fillText("COMING SOON", cx, y0 + 88);
    ctx.fillStyle = "#7a8aa0";
    ctx.font = '11px "Courier New",monospace';
    ctx.fillText("This game mode is in development.", cx, y0 + 118);
    ctx.fillText("Check back in a future update!", cx, y0 + 138);
    ctx.fillStyle = "rgba(255,229,0,0.85)";
    ctx.font = 'bold 11px "Courier New",monospace';
    const blink = Math.sin(this.menuAnimT * 4) * 0.4 + 0.6;
    ctx.globalAlpha = blink;
    ctx.fillText("[CLICK / SPACE / ESC] to return", cx, y0 + H - 22);
    ctx.globalAlpha = 1;
  }

  // ─── MATCH PREP ──────────────────────────────────────
  // ─── CONSOLE MATCHUP SCREEN ─────────────────────────

  /** 3 play names based on team's offensive + defensive coaching schemes */
  private _getTeamFeaturedPlays(abbr: string): string[] {
    const c = ROSTER_DB_2026[abbr]?.coaching;
    const offMap: Record<string, string[]> = {
      'Air Raid':       ['Spread 4-Wide', 'Quick Slant Mesh', 'All-Curl Route'],
      'West Coast':     ['West Coast Stretch', 'PA Rollout Pass', 'Shallow Cross'],
      'Vertical Attack':['Deep Post Route', 'Go Route Combo', 'Play Action Bomb'],
      'Run Heavy':      ['Power I Formation', 'Inside Zone Run', 'Outside Counter'],
      'RPO-focused':    ['Zone Read RPO', 'RPO Bubble Screen', 'Read Option Keeper'],
      'Balanced':       ['PA Counter', 'Split Zone Run', 'Four Verticals'],
    };
    const defMap: Record<string, string> = {
      'Blitz Heavy':   'Zone Blitz Package', 'Zone Coverage': 'Cover 3 Shell',
      'Man Coverage':  'Press Man Coverage', 'Hybrid':        'Hybrid Zone-Man',
    };
    const off = offMap[c?.off ?? ''] ?? offMap['Balanced'];
    return [off[0], off[1], defMap[c?.def ?? ''] ?? 'Cover 3 Shell'];
  }

  /** Average OVR of top-22 rated players on the team */
  private _teamOvr(abbr: string): number {
    const players = ROSTER_DB_2026[abbr]?.players ?? [];
    if (!players.length) return 76;
    const top = [...players].sort((a, b) => b.ovr - a.ovr).slice(0, 22);
    return Math.round(top.reduce((sum, p) => sum + p.ovr, 0) / top.length);
  }

  private rMatchPrep() {
    const ctx = this.ctx, s = this.state, cx = CW / 2;
    const LP_W = 340, RP_X = CW - 340;           // left (away) / right (home) panel bounds
    const C_X = LP_W, C_W = RP_X - C_X;          // center settings col: x=340 w=280
    const HDR = 52, FTR = 52;
    const AT = s.awayTeam, HT = s.homeTeam;
    const settY = HDR + 94;                       // y=146: where center settings begin

    // ── Base background ──
    ctx.fillStyle = "#040810"; ctx.fillRect(0, 0, CW, CH);

    // ── Away team panel (left, fade-in when team cycles) ──
    ctx.globalAlpha = this._mpFadeL;
    const aGrd = ctx.createLinearGradient(0, 0, LP_W, 0);
    aGrd.addColorStop(0, AT.primary + "dd"); aGrd.addColorStop(1, AT.primary + "18");
    ctx.fillStyle = aGrd; ctx.fillRect(0, 0, LP_W, CH);
    // Watermark abbr behind content
    ctx.font = '155px "Arial Black",sans-serif'; ctx.fillStyle = "rgba(0,0,0,0.13)";
    ctx.textAlign = "center"; ctx.fillText(AT.abbr, LP_W / 2, 320);
    // Big team abbreviation
    ctx.fillStyle = AT.textColor ?? "#fff";
    ctx.font = '70px "Arial Black",sans-serif'; ctx.fillText(AT.abbr, LP_W / 2, HDR + 120);
    // City & name
    ctx.font = "15px Arial"; ctx.fillStyle = "rgba(255,255,255,0.70)";
    ctx.fillText(AT.city, LP_W / 2, HDR + 144);
    ctx.font = 'bold 21px Arial'; ctx.fillStyle = AT.textColor ?? "#fff";
    ctx.fillText(AT.name, LP_W / 2, HDR + 170);
    // OVR pill
    const aOvr = this._teamOvr(AT.abbr);
    ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.beginPath();
    ctx.roundRect(LP_W / 2 - 44, HDR + 180, 88, 26, 13); ctx.fill();
    ctx.fillStyle = "#FFE500"; ctx.font = 'bold 13px Arial';
    ctx.fillText(`OVR ${aOvr}`, LP_W / 2, HDR + 197);
    // Coaching tag
    const aC = ROSTER_DB_2026[AT.abbr]?.coaching;
    if (aC) {
      ctx.fillStyle = "rgba(255,255,255,0.38)"; ctx.font = "10px Arial";
      ctx.fillText(`${aC.off} · ${aC.def}`, LP_W / 2, HDR + 218);
    }
    // Jersey swatch
    const aJcol = applyJersey(AT, s.awayJersey);
    ctx.fillStyle = aJcol.tc; ctx.beginPath();
    ctx.roundRect(LP_W / 2 - 40, HDR + 228, 80, 18, 4); ctx.fill();
    ctx.fillStyle = aJcol.ac; ctx.beginPath();
    ctx.roundRect(LP_W / 2 - 40, HDR + 228, 10, 18, 4); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.30)"; ctx.font = "9px Arial";
    ctx.fillText(s.awayJersey, LP_W / 2, HDR + 258);
    // Featured plays
    ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.font = 'bold 9px Arial'; ctx.textAlign = "left";
    ctx.fillText("FEATURED PLAYS", 14, HDR + 278);
    this._getTeamFeaturedPlays(AT.abbr).forEach((pl, i) => {
      ctx.fillStyle = "rgba(255,255,255,0.72)"; ctx.font = "11px Arial";
      ctx.fillText(`\u25b6 ${pl}`, 14, HDR + 296 + i * 22);
    });
    // Cycle arrows (Play Now only — hidden in franchise mode)
    if (!s.franchiseActiveGame) {
      ctx.fillStyle = "rgba(255,255,255,0.15)"; ctx.beginPath();
      ctx.roundRect(LP_W / 2 - 22, HDR + 4, 44, 30, 15); ctx.fill();
      ctx.fillStyle = "#FFE500"; ctx.font = 'bold 15px Arial'; ctx.textAlign = "center";
      ctx.fillText("\u25b2", LP_W / 2, HDR + 23);
      ctx.fillStyle = "rgba(255,255,255,0.15)"; ctx.beginPath();
      ctx.roundRect(LP_W / 2 - 22, CH - FTR - 36, 44, 30, 15); ctx.fill();
      ctx.fillStyle = "#FFE500"; ctx.fillText("\u25bc", LP_W / 2, CH - FTR - 13);
    }
    ctx.globalAlpha = 1;

    // ── Home team panel (right, fade-in when team cycles) ──
    ctx.globalAlpha = this._mpFadeR;
    const hGrd = ctx.createLinearGradient(CW, 0, RP_X, 0);
    hGrd.addColorStop(0, HT.primary + "dd"); hGrd.addColorStop(1, HT.primary + "18");
    ctx.fillStyle = hGrd; ctx.fillRect(RP_X, 0, 340, CH);
    ctx.font = '155px "Arial Black",sans-serif'; ctx.fillStyle = "rgba(0,0,0,0.13)";
    ctx.textAlign = "center"; ctx.fillText(HT.abbr, RP_X + 170, 320);
    ctx.fillStyle = HT.textColor ?? "#fff";
    ctx.font = '70px "Arial Black",sans-serif'; ctx.fillText(HT.abbr, RP_X + 170, HDR + 120);
    ctx.font = "15px Arial"; ctx.fillStyle = "rgba(255,255,255,0.70)";
    ctx.fillText(HT.city, RP_X + 170, HDR + 144);
    ctx.font = 'bold 21px Arial'; ctx.fillStyle = HT.textColor ?? "#fff";
    ctx.fillText(HT.name, RP_X + 170, HDR + 170);
    const hOvr = this._teamOvr(HT.abbr);
    ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.beginPath();
    ctx.roundRect(RP_X + 126, HDR + 180, 88, 26, 13); ctx.fill();
    ctx.fillStyle = "#FFE500"; ctx.font = 'bold 13px Arial';
    ctx.fillText(`OVR ${hOvr}`, RP_X + 170, HDR + 197);
    const hC = ROSTER_DB_2026[HT.abbr]?.coaching;
    if (hC) {
      ctx.fillStyle = "rgba(255,255,255,0.38)"; ctx.font = "10px Arial";
      ctx.fillText(`${hC.off} \u00b7 ${hC.def}`, RP_X + 170, HDR + 218);
    }
    const hJcol = applyJersey(HT, s.homeJersey);
    ctx.fillStyle = hJcol.tc; ctx.beginPath();
    ctx.roundRect(RP_X + 130, HDR + 228, 80, 18, 4); ctx.fill();
    ctx.fillStyle = hJcol.ac; ctx.beginPath();
    ctx.roundRect(RP_X + 130, HDR + 228, 10, 18, 4); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.30)"; ctx.font = "9px Arial";
    ctx.fillText(s.homeJersey, RP_X + 170, HDR + 258);
    ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.font = 'bold 9px Arial'; ctx.textAlign = "right";
    ctx.fillText("FEATURED PLAYS", CW - 14, HDR + 278);
    this._getTeamFeaturedPlays(HT.abbr).forEach((pl, i) => {
      ctx.fillStyle = "rgba(255,255,255,0.72)"; ctx.font = "11px Arial";
      ctx.fillText(`${pl} \u25c0`, CW - 14, HDR + 296 + i * 22);
    });
    // Stadium name
    ctx.fillStyle = "rgba(255,220,100,0.80)"; ctx.font = 'bold 11px Arial';
    ctx.fillText("\ud83c\udfd9\ufe0f " + this.getStadiumName(HT), CW - 14, HDR + 368);
    // Cycle arrows (Play Now only — hidden in franchise mode)
    if (!s.franchiseActiveGame) {
      ctx.fillStyle = "rgba(255,255,255,0.15)"; ctx.beginPath();
      ctx.roundRect(RP_X + 148, HDR + 4, 44, 30, 15); ctx.fill();
      ctx.fillStyle = "#FFE500"; ctx.font = 'bold 15px Arial'; ctx.textAlign = "center";
      ctx.fillText("\u25b2", RP_X + 170, HDR + 23);
      ctx.fillStyle = "rgba(255,255,255,0.15)"; ctx.beginPath();
      ctx.roundRect(RP_X + 148, CH - FTR - 36, 44, 30, 15); ctx.fill();
      ctx.fillStyle = "#FFE500"; ctx.fillText("\u25bc", RP_X + 170, CH - FTR - 13);
    }
    ctx.globalAlpha = 1;

    // ── Center settings column ──
    ctx.fillStyle = "rgba(255,255,255,0.04)"; ctx.fillRect(C_X, 0, C_W, CH);
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fillRect(C_X, 0, 1, CH); ctx.fillRect(RP_X - 1, 0, 1, CH);

    // VS badge
    ctx.fillStyle = "rgba(255,255,255,0.05)"; ctx.beginPath();
    ctx.roundRect(C_X + 6, HDR + 4, C_W - 12, 78, 8); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.08)"; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = "#FFE500"; ctx.font = 'bold 52px "Arial Black",sans-serif';
    ctx.textAlign = "center"; ctx.fillText("VS", C_X + C_W / 2, HDR + 60);

    // Helper: draw a labeled row of option buttons
    const btnRow = (opts: string[], sel: string, label: string, y0: number) => {
      const x0 = C_X + 8, w0 = C_W - 16;
      ctx.fillStyle = "rgba(255,255,255,0.40)"; ctx.font = 'bold 9px Arial'; ctx.textAlign = "left";
      ctx.fillText(label, x0, y0);
      const bh = 26, bw = Math.floor((w0 - (opts.length - 1) * 4) / opts.length);
      opts.forEach((opt, i) => {
        const bx = x0 + i * (bw + 4), act = sel === opt;
        ctx.fillStyle = act ? "#FFE500" : "rgba(255,255,255,0.06)";
        ctx.beginPath(); ctx.roundRect(bx, y0 + 8, bw, bh, 4); ctx.fill();
        ctx.strokeStyle = act ? "#FFE500" : "rgba(255,255,255,0.10)"; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = act ? "#000" : "rgba(255,255,255,0.55)";
        ctx.font = act ? 'bold 9px Arial' : '9px Arial'; ctx.textAlign = "center";
        ctx.fillText(opt, bx + bw / 2, y0 + 8 + bh / 2 + 3.5);
      });
    };

    // Settings rows (settY = 146)
    btnRow(["Clear","Rain","Snow","Thin Air"], s.settings.weather, "WEATHER", settY);
    btnRow(["Day","Afternoon","Night"], s.settings.timeOfDay, "TIME OF DAY", settY + 46);
    const diffs = ["Rookie","Pro","All-Star","Champion","Hall of Fame"];
    btnRow(diffs, diffs[s.selectedDifficulty], "DIFFICULTY", settY + 92);

    // You control (settY+138)
    const ctrlY = settY + 138;
    ctx.fillStyle = "rgba(255,255,255,0.40)"; ctx.font = 'bold 9px Arial'; ctx.textAlign = "left";
    ctx.fillText("YOU CONTROL", C_X + 8, ctrlY);
    const cBtnW = Math.floor((C_W - 20) / 2);
    (["home","away"] as const).forEach((t, i) => {
      const bx = C_X + 8 + i * (cBtnW + 4), act = s.controlledTeam === t;
      const tm = t === "home" ? HT : AT;
      ctx.fillStyle = act ? tm.primary : "rgba(255,255,255,0.06)"; ctx.beginPath();
      ctx.roundRect(bx, ctrlY + 8, cBtnW, 30, 5); ctx.fill();
      ctx.strokeStyle = act ? tm.secondary : "rgba(255,255,255,0.10)";
      ctx.lineWidth = act ? 1.5 : 1; ctx.stroke();
      ctx.fillStyle = act ? tm.textColor ?? "#fff" : "rgba(255,255,255,0.55)";
      ctx.font = act ? 'bold 10px Arial' : '10px Arial'; ctx.textAlign = "center";
      ctx.fillText(t === "home" ? `HOME (${tm.abbr})` : `AWAY (${tm.abbr})`, bx + cBtnW / 2, ctrlY + 27);
    });

    // Jerseys (settY+188)
    const jLabelY = settY + 188;
    ctx.fillStyle = "rgba(255,255,255,0.40)"; ctx.font = 'bold 9px Arial'; ctx.textAlign = "left";
    ctx.fillText("JERSEYS  \u25c0\u25b6 to cycle", C_X + 8, jLabelY);
    const jw = C_W - 16;
    ([{tm: AT, jt: s.awayJersey, lbl:"AWAY", dy:0},{tm: HT, jt: s.homeJersey, lbl:"HOME", dy:26}] as
     {tm:typeof AT, jt:JerseyType, lbl:string, dy:number}[]).forEach(({tm,jt,lbl,dy}) => {
      const jy = jLabelY + 8 + dy;
      const jcol = applyJersey(tm, jt);
      ctx.fillStyle = jcol.tc; ctx.beginPath();
      ctx.roundRect(C_X + 8, jy, jw, 22, 4); ctx.fill();
      ctx.fillStyle = jcol.ac; ctx.beginPath();
      ctx.roundRect(C_X + 8, jy, 10, 22, 4); ctx.fill();
      ctx.fillStyle = jcol.txc ?? "#fff"; ctx.font = 'bold 9px Arial'; ctx.textAlign = "center";
      ctx.fillText(`${lbl} \u00b7 ${jt}`, C_X + 8 + jw / 2, jy + 15);
      ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.font = "bold 13px Arial";
      ctx.fillText("\u25c4", C_X + 15, jy + 15);
      ctx.fillText("\u25ba", C_X + 4 + jw, jy + 15);
    });

    // ── Header (always full opacity — drawn last) ──
    ctx.globalAlpha = 1;
    ctx.fillStyle = "rgba(0,0,0,0.72)"; ctx.fillRect(0, 0, CW, HDR);
    ctx.fillStyle = "rgba(255,255,255,0.06)"; ctx.fillRect(0, HDR - 1, CW, 1);
    ctx.fillStyle = "rgba(255,255,255,0.14)"; ctx.beginPath();
    ctx.roundRect(14, 12, 88, 28, 5); ctx.fill();
    ctx.fillStyle = "#aac8ff"; ctx.font = 'bold 12px Arial'; ctx.textAlign = "center";
    ctx.fillText("\u25c4 BACK", 58, 30);
    ctx.fillStyle = "#FFE500"; ctx.font = 'bold 22px "Arial Black",sans-serif';
    ctx.fillText("MATCHUP", cx, 34);
    ctx.fillStyle = "rgba(255,255,255,0.14)"; ctx.beginPath();
    ctx.roundRect(CW - 120, 12, 106, 28, 5); ctx.fill();
    ctx.fillStyle = "#aac8ff"; ctx.font = 'bold 11px Arial';
    ctx.fillText("\u2699 SETTINGS", CW - 67, 30);

    // ── Footer ──
    ctx.fillStyle = "rgba(0,0,0,0.72)"; ctx.fillRect(0, CH - FTR, CW, FTR);
    ctx.fillStyle = "rgba(255,255,255,0.06)"; ctx.fillRect(0, CH - FTR, CW, 1);
    ctx.fillStyle = "rgba(255,255,255,0.10)"; ctx.beginPath();
    ctx.roundRect(14, CH - FTR + 8, 110, 36, 6); ctx.fill();
    ctx.fillStyle = "#7abcff"; ctx.font = 'bold 11px Arial'; ctx.textAlign = "center";
    ctx.fillText("\u2699 SLIDERS", 69, CH - FTR + 30);
    ctx.fillStyle = "#FFE500"; ctx.beginPath();
    ctx.roundRect(cx - 155, CH - FTR + 6, 310, 40, 8); ctx.fill();
    ctx.fillStyle = "#000"; ctx.font = 'bold 16px "Arial Black",sans-serif';
    ctx.fillText("KICK IT OFF!  [SPACE]", cx, CH - FTR + 30);
    ctx.fillStyle = "rgba(255,255,255,0.10)"; ctx.beginPath();
    ctx.roundRect(CW - 124, CH - FTR + 8, 110, 36, 6); ctx.fill();
    ctx.fillStyle = "#7abcff"; ctx.font = 'bold 11px Arial';
    ctx.fillText("\ud83d\udc64 PLAYERS", CW - 69, CH - FTR + 30);
    ctx.textAlign = "left";
  }

  // ─── SLIDERS SCREEN ──────────────────────────────────
  private rSliders() {
    const ctx = this.ctx,
      s = this.state,
      cx = CW / 2,
      cy = CH / 2;
    const grad = ctx.createLinearGradient(0, 0, 0, CH);
    grad.addColorStop(0, "#060b14");
    grad.addColorStop(1, "#0c1628");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CW, CH);
    ctx.fillStyle = "#FFE500";
    ctx.font = 'bold 24px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("⚙  GAMEPLAY SLIDERS", cx, 50);
    ctx.fillStyle = "#445";
    ctx.font = '10px "Courier New",monospace';
    ctx.fillText("Drag sliders left/right to adjust game feel", cx, 70);

    ctx.fillStyle = "#0d1322";
    ctx.fillRect(cx - 240, 85, 480, 380);
    ctx.strokeStyle = "#2a3a5e";
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 240, 85, 480, 380);

    for (const sl of this.SLIDERS) {
      const by = cy + sl.y,
        bx0 = cx - 190,
        bx1 = cx + 190,
        bw = 380;
      const val =
        (s.sliders as unknown as Record<string, number>)[sl.key] ?? 50;
      ctx.fillStyle = "#ccc";
      ctx.font = 'bold 11px "Courier New",monospace';
      ctx.textAlign = "left";
      ctx.fillText(sl.label, bx0, by + 2);
      ctx.fillStyle = "#556";
      ctx.font = '9px "Courier New",monospace';
      ctx.fillText(sl.desc, bx0, by + 16);
      // Track
      ctx.fillStyle = "#1a2535";
      ctx.fillRect(bx0, by + 20, bw, 12);
      ctx.strokeStyle = "#2a3a5e";
      ctx.lineWidth = 1;
      ctx.strokeRect(bx0, by + 20, bw, 12);
      // Fill
      const fillW = (val / 100) * bw;
      const fillColor = val < 33 ? "#ee4444" : val < 66 ? "#eeaa22" : "#44ee88";
      ctx.fillStyle = fillColor;
      ctx.fillRect(bx0, by + 20, fillW, 12);
      // Thumb
      ctx.fillStyle = "#fff";
      ctx.fillRect(bx0 + fillW - 4, by + 18, 8, 16);
      // Value
      ctx.fillStyle = "#ffe066";
      ctx.font = 'bold 10px "Courier New",monospace';
      ctx.textAlign = "right";
      ctx.fillText(String(val), bx1 + 20, by + 30);
      // Lo/Hi labels
      ctx.fillStyle = "#445";
      ctx.font = '8px "Courier New",monospace';
      ctx.textAlign = "left";
      ctx.fillText("LOW", bx0, by + 46);
      ctx.textAlign = "right";
      ctx.fillText("HIGH", bx1 + 20, by + 46);
    }

    // Commentary toggle
    const tBy = cy + 130,
      active = s.sliders.commentaryEnabled;
    ctx.fillStyle = "#ccc";
    ctx.font = 'bold 11px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("COMMENTARY", cx, tBy + 2);
    ctx.fillStyle = active ? "#1a4a20" : "#2a1a1a";
    ctx.fillRect(cx - 60, tBy + 8, 120, 30);
    ctx.strokeStyle = active ? "#44ff88" : "#ff4444";
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 60, tBy + 8, 120, 30);
    ctx.fillStyle = active ? "#44ff88" : "#ff6666";
    ctx.font = 'bold 12px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText(active ? "✓ ENABLED" : "✗ DISABLED", cx, tBy + 28);

    // Controls overlay toggle
    const cBy = cy + 178, ctrlOn = this.showControls;
    ctx.fillStyle = "#ccc";
    ctx.font = 'bold 11px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("🕹  ON-SCREEN CONTROLS", cx, cBy + 2);
    ctx.fillStyle = ctrlOn ? "#0d2a18" : "#2a0d0d";
    ctx.fillRect(cx - 60, cBy + 8, 120, 30);
    ctx.strokeStyle = ctrlOn ? "#33cc66" : "#cc3333";
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 60, cBy + 8, 120, 30);
    ctx.fillStyle = ctrlOn ? "#44ff88" : "#ff6666";
    ctx.font = 'bold 12px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText(ctrlOn ? "✓ SHOWN" : "✗ HIDDEN", cx, cBy + 28);

    // Back button
    ctx.fillStyle = "#1a3060";
    ctx.fillRect(cx - 100, CH - 58, 200, 38);
    ctx.strokeStyle = "#4488ee";
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 100, CH - 58, 200, 38);
    ctx.fillStyle = "#fff";
    ctx.font = 'bold 13px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("◀  BACK", cx, CH - 34);
  }

  // ─── PLAYER CUSTOMIZE ────────────────────────────────
  // ═══════════════════════════════════════════════════════════════════
  // PHASE: CUSTOMIZATION PLAYER EDITOR (Phase 2 — Madden/NBA style)
  // ═══════════════════════════════════════════════════════════════════
  // Three sub-views in one phase. All persistence flows through
  // playerOverrides.ts; the engine never holds a draft copy — every adjust
  // writes immediately so a tab-out doesn't lose work. OVR is recomputed
  // from position-relevant ratings on every edit (Madden formula).

  private _cpeAllPositions(): Position[] {
    return [
      'QB', 'RB', 'WR', 'TE',
      'LT', 'LG', 'C', 'RG', 'RT',
      'LE', 'DT', 'RE',
      'MLB', 'OLB',
      'CB', 'FS', 'SS',
      'K', 'P',
    ];
  }

  // Merged view of a single player — base entry from ROSTER_DB_2026 with
  // any saved override applied. Returns undefined if the team/player
  // doesn't exist.
  private _cpeGetPlayer(abbr: string, pos: Position, num: number): RatedPlayer | undefined {
    const team = ROSTER_DB_2026[abbr];
    if (!team) return undefined;
    const base = team.players.find(p => p.pos === pos && p.num === num);
    if (!base) return undefined;
    return applyRatingOverride(base, abbr);
  }

  // Roster filtered by current position, sorted by OVR desc. Override-aware
  // so a buffed scrub correctly bubbles up the depth chart preview.
  private _cpeRoster(abbr: string, pos: Position): RatedPlayer[] {
    const team = ROSTER_DB_2026[abbr];
    if (!team) return [];
    return team.players
      .filter(p => p.pos === pos)
      .map(p => applyRatingOverride(p, abbr))
      .sort((a, b) => b.ovr - a.ovr);
  }

  // Write a single rating change. Recomputes OVR from the post-patch state
  // so the user sees the new OVR immediately in the header + roster list.
  private _cpeSetRating(abbr: string, pos: Position, num: number, key: keyof RatingOverride, value: number): void {
    const cur = this._cpeGetPlayer(abbr, pos, num);
    if (!cur) return;
    const v = Math.max(40, Math.min(99, Math.round(value)));
    const patched = { ...cur, [key]: v } as RatedPlayer;
    const ovr = computeOvr(patched);
    setOverride(abbr, pos, num, { [key]: v, ovr } as RatingOverride);
  }

  // Same as above but for name/archetype (no OVR side-effect).
  private _cpeSetField<K extends keyof RatingOverride>(abbr: string, pos: Position, num: number, key: K, value: RatingOverride[K]): void {
    setOverride(abbr, pos, num, { [key]: value } as RatingOverride);
  }

  // ── Render: top-level dispatch ──────────────────────────────────────
  private rPlayerEditor(): void {
    const ctx = this.ctx;
    const grad = ctx.createLinearGradient(0, 0, 0, CH);
    grad.addColorStop(0, '#060b14');
    grad.addColorStop(1, '#0c1628');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CW, CH);

    if (this._cpeView === 'team') {
      this._rCpeTeamSelect();
    } else if (this._cpeView === 'roster') {
      this._rCpeRosterList();
    } else {
      this._rCpePlayerEdit();
    }
  }

  // ── View A: Team Select ─────────────────────────────────────────────
  // 32 teams in an 8x4 grid. Each chip shows abbr, name, team colors, and
  // a small yellow dot if the team has any saved overrides.
  private _rCpeTeamSelect(): void {
    const ctx = this.ctx, cx = CW / 2;

    ctx.fillStyle = '#FFE500';
    ctx.font = 'bold 24px "Courier New",monospace';
    ctx.textAlign = 'center';
    ctx.fillText('EDIT PLAYERS — SELECT TEAM', cx, 44);
    ctx.fillStyle = '#aab';
    ctx.font = '11px "Courier New",monospace';
    ctx.fillText('Pick any of the 32 franchises · yellow dot = modified roster', cx, 64);

    const cols = 8, rows = 4;
    const cellW = 108, cellH = 64, gap = 6;
    const gridW = cols * cellW + (cols - 1) * gap;
    const x0 = (CW - gridW) / 2;
    const y0 = 90;

    for (let i = 0; i < TEAMS.length && i < 32; i++) {
      const col = i % cols, row = Math.floor(i / cols);
      const tx = x0 + col * (cellW + gap);
      const ty = y0 + row * (cellH + gap);
      const team = TEAMS[i]!;
      const modified = teamHasOverrides(team.abbr);

      // Team color background
      ctx.fillStyle = team.primary;
      ctx.fillRect(tx, ty, cellW, cellH);
      ctx.fillStyle = team.secondary;
      ctx.fillRect(tx, ty + cellH - 5, cellW, 5);

      // Abbr
      ctx.fillStyle = team.textColor;
      ctx.font = 'bold 18px "Courier New",monospace';
      ctx.textAlign = 'center';
      ctx.fillText(team.abbr, tx + cellW / 2, ty + 26);
      // Short name
      ctx.font = '9px "Courier New",monospace';
      ctx.fillText(team.name.toUpperCase().slice(0, 14), tx + cellW / 2, ty + 44);

      // Modified indicator
      if (modified) {
        ctx.fillStyle = '#FFE500';
        ctx.beginPath();
        ctx.arc(tx + cellW - 8, ty + 8, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Border
      ctx.strokeStyle = 'rgba(255,229,0,0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(tx + 0.5, ty + 0.5, cellW - 1, cellH - 1);
    }

    // Back button (footer)
    this._drawCpeFooterButton(cx - 60, CH - 38, 120, 28, '◀  BACK', '#cc5544');
  }

  // ── View B: Roster List ─────────────────────────────────────────────
  // Left rail: 19 position pills (3 cols, 7 rows-ish). Right panel: scrollable
  // list of players at the selected position with #/name/OVR/arch.
  private _rCpeRosterList(): void {
    const ctx = this.ctx, cx = CW / 2;
    const abbr = this._cpeTeamAbbr;
    if (!abbr) { this._cpeView = 'team'; return; }
    const team = TEAMS.find(t => t.abbr === abbr);
    if (!team) { this._cpeView = 'team'; return; }

    // Header: team chip
    ctx.fillStyle = team.primary;
    ctx.fillRect(0, 0, CW, 50);
    ctx.fillStyle = team.secondary;
    ctx.fillRect(0, 50, CW, 4);
    ctx.fillStyle = team.textColor;
    ctx.font = 'bold 22px "Courier New",monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${team.city.toUpperCase()} ${team.name.toUpperCase()} — ROSTER`, cx, 32);

    // Sub-header
    ctx.fillStyle = '#aab';
    ctx.font = '10px "Courier New",monospace';
    ctx.fillText('Pick a position, then a player to edit', cx, 72);

    // ── Position rail (left, 4 cols × 5 rows) ─────────────────────────
    const positions = this._cpeAllPositions();
    const pCols = 4, pRowH = 30, pW = 50, pGap = 4;
    const railX = 16, railY = 90;
    positions.forEach((pos, i) => {
      const col = i % pCols, row = Math.floor(i / pCols);
      const px = railX + col * (pW + pGap);
      const py = railY + row * pRowH;
      const active = pos === this._cpePos;
      ctx.fillStyle = active ? '#FFE500' : '#141924';
      ctx.fillRect(px, py, pW, pRowH - 4);
      ctx.strokeStyle = active ? '#FFE500' : '#2a3040';
      ctx.lineWidth = active ? 2 : 1;
      ctx.strokeRect(px, py, pW, pRowH - 4);
      ctx.fillStyle = active ? '#000' : '#aab';
      ctx.font = 'bold 11px "Courier New",monospace';
      ctx.textAlign = 'center';
      ctx.fillText(pos, px + pW / 2, py + 17);
    });

    // ── Player list panel ─────────────────────────────────────────────
    const roster = this._cpeRoster(abbr, this._cpePos);
    const panelX = railX + pCols * (pW + pGap) + 14;
    const panelY = 90;
    const panelW = CW - panelX - 16;
    const panelH = CH - panelY - 56;

    ctx.fillStyle = '#0d1322';
    ctx.fillRect(panelX, panelY, panelW, panelH);
    ctx.strokeStyle = '#2a3a5e';
    ctx.lineWidth = 1;
    ctx.strokeRect(panelX, panelY, panelW, panelH);

    if (roster.length === 0) {
      ctx.fillStyle = '#667';
      ctx.font = 'italic 12px "Courier New",monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`No ${this._cpePos} entries on the ${team.name}.`,
        panelX + panelW / 2, panelY + panelH / 2);
    } else {
      const rowH = 36;
      const visible = Math.floor((panelH - 12) / rowH);
      const startIdx = Math.max(0, Math.min(this._cpeRosterScroll, Math.max(0, roster.length - visible)));
      this._cpeRosterScroll = startIdx;
      for (let i = 0; i < Math.min(visible, roster.length - startIdx); i++) {
        const rp = roster[startIdx + i];
        const ry = panelY + 6 + i * rowH;
        const edited = playerHasOverride(abbr, rp.pos, rp.num);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(255,255,255,0.05)';
        ctx.fillRect(panelX + 6, ry, panelW - 12, rowH - 4);

        // OVR badge (color-coded)
        const ovrColor = rp.ovr >= 90 ? '#22ee44' : rp.ovr >= 80 ? '#eecc22' : rp.ovr >= 70 ? '#aab' : '#778';
        ctx.fillStyle = ovrColor;
        ctx.fillRect(panelX + 12, ry + 4, 40, 24);
        ctx.fillStyle = '#000';
        ctx.font = 'bold 14px "Courier New",monospace';
        ctx.textAlign = 'center';
        ctx.fillText(String(rp.ovr), panelX + 32, ry + 21);

        // Jersey + name + arch
        ctx.fillStyle = team.secondary;
        ctx.font = 'bold 14px "Courier New",monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`#${rp.num}`, panelX + 60, ry + 21);
        ctx.fillStyle = '#fff';
        ctx.fillText(rp.name, panelX + 100, ry + 16);
        ctx.fillStyle = '#778';
        ctx.font = '10px "Courier New",monospace';
        ctx.fillText(String(rp.arch).replace(/_/g, ' '), panelX + 100, ry + 28);

        // EDITED chip
        if (edited) {
          ctx.fillStyle = 'rgba(255,229,0,0.20)';
          ctx.fillRect(panelX + panelW - 92, ry + 6, 76, 20);
          ctx.strokeStyle = '#FFE500';
          ctx.lineWidth = 1;
          ctx.strokeRect(panelX + panelW - 92, ry + 6, 76, 20);
          ctx.fillStyle = '#FFE500';
          ctx.font = 'bold 9px "Courier New",monospace';
          ctx.textAlign = 'center';
          ctx.fillText('EDITED', panelX + panelW - 54, ry + 19);
        }

        // EDIT arrow
        ctx.fillStyle = '#666';
        ctx.font = 'bold 14px "Courier New",monospace';
        ctx.textAlign = 'right';
        ctx.fillText('▶', panelX + panelW - 16, ry + 22);
      }

      // Scroll hint
      if (roster.length > visible) {
        ctx.fillStyle = '#556';
        ctx.font = '9px "Courier New",monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`${startIdx + 1}-${startIdx + visible} of ${roster.length} · scroll wheel or ▲▼`,
          panelX + panelW - 8, panelY + panelH - 6);
        // Up/down arrows
        ctx.fillStyle = startIdx > 0 ? '#FFE500' : '#445';
        ctx.font = 'bold 14px "Courier New",monospace';
        ctx.textAlign = 'center';
        ctx.fillText('▲', panelX + panelW - 16, panelY + panelH - 36);
        ctx.fillStyle = startIdx + visible < roster.length ? '#FFE500' : '#445';
        ctx.fillText('▼', panelX + panelW - 16, panelY + panelH - 20);
      }
    }

    // Footer: BACK + RESET TEAM
    this._drawCpeFooterButton(16, CH - 38, 130, 28, '◀  TEAMS', '#cc5544');
    this._drawCpeFooterButton(CW - 186, CH - 38, 170, 28, '↺ RESET TEAM', '#884444');
  }

  // ── View C: Player Edit ─────────────────────────────────────────────
  // Header: jersey, name (editable), pos, OVR (live).
  // Left: name field, archetype cycler.
  // Right: rating ± rows for all editable ratings at this position.
  // Footer: BACK / RESET PLAYER.
  private _rCpePlayerEdit(): void {
    const ctx = this.ctx, cx = CW / 2;
    const abbr = this._cpeTeamAbbr;
    const num = this._cpeEditingNum;
    if (!abbr || num == null) { this._cpeView = 'roster'; return; }
    const player = this._cpeGetPlayer(abbr, this._cpePos, num);
    if (!player) { this._cpeView = 'roster'; return; }
    const team = TEAMS.find(t => t.abbr === abbr);
    if (!team) return;

    // Header band (team color)
    ctx.fillStyle = team.primary;
    ctx.fillRect(0, 0, CW, 64);
    ctx.fillStyle = team.secondary;
    ctx.fillRect(0, 64, CW, 4);

    // OVR pill (left)
    const ovr = player.ovr;
    const ovrColor = ovr >= 90 ? '#22ee44' : ovr >= 80 ? '#eecc22' : ovr >= 70 ? '#aab' : '#778';
    ctx.fillStyle = ovrColor;
    ctx.fillRect(14, 12, 56, 40);
    ctx.fillStyle = '#000';
    ctx.font = 'bold 24px "Courier New",monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(ovr), 42, 38);
    ctx.font = 'bold 8px "Courier New",monospace';
    ctx.fillText('OVR', 42, 48);

    // Jersey + name + pos
    ctx.fillStyle = team.textColor;
    ctx.font = 'bold 28px "Courier New",monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`#${player.num}`, 80, 40);

    // Editable first + last name — two side-by-side input boxes wired to the
    // universal text-input bridge. Typing in either box writes through via
    // setActiveTextFieldText → setOverride so the player object is always live.
    const spIdx   = player.name.indexOf(' ');
    const dispFirst = spIdx > -1 ? player.name.slice(0, spIdx) : player.name;
    const dispLast  = spIdx > -1 ? player.name.slice(spIdx + 1) : '';
    const nameY = 12, nameH = 28;

    const drawNameBox = (
      bx: number, bw: number,
      label: string, value: string,
      fieldId: 'cpe_first' | 'cpe_last',
    ) => {
      const isFocused = this.state.activeTextField === fieldId;
      // Label above box
      ctx.fillStyle = 'rgba(255,229,0,0.75)';
      ctx.font = '8px "Courier New",monospace';
      ctx.textAlign = 'left';
      ctx.fillText(label, bx, nameY - 1);
      // Box background + border
      ctx.fillStyle = isFocused ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.30)';
      ctx.fillRect(bx, nameY + 2, bw, nameH);
      ctx.strokeStyle = isFocused ? '#FFE500' : 'rgba(255,255,255,0.35)';
      ctx.lineWidth = isFocused ? 2 : 1;
      ctx.strokeRect(bx, nameY + 2, bw, nameH);
      // Value text + cursor
      ctx.fillStyle = team.textColor;
      ctx.font = 'bold 15px "Courier New",monospace';
      ctx.fillText(value + (isFocused ? '|' : ''), bx + 8, nameY + 20);
    };

    drawNameBox(150, 168, 'FIRST NAME', dispFirst, 'cpe_first');
    drawNameBox(324, 178, 'LAST NAME',  dispLast,  'cpe_last');

    // Pos + team (top-right)
    ctx.fillStyle = team.textColor;
    ctx.font = 'bold 11px "Courier New",monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${player.pos} · ${team.city.toUpperCase()} ${team.name.toUpperCase()}`, 510, 30);

    // ── Left column: archetype cycler ──────────────────────────────
    const colLY = 90;
    ctx.fillStyle = '#FFE500';
    ctx.font = 'bold 13px "Courier New",monospace';
    ctx.textAlign = 'left';
    ctx.fillText('ARCHETYPE', 24, colLY);

    // Archetype cycler box
    const archBoxX = 24, archBoxY = colLY + 8, archBoxW = 240, archBoxH = 40;
    ctx.fillStyle = '#0d1322';
    ctx.fillRect(archBoxX, archBoxY, archBoxW, archBoxH);
    ctx.strokeStyle = '#2a3a5e';
    ctx.lineWidth = 1;
    ctx.strokeRect(archBoxX, archBoxY, archBoxW, archBoxH);
    // ◀ arrow
    ctx.fillStyle = '#FFE500';
    ctx.font = 'bold 18px "Courier New",monospace';
    ctx.textAlign = 'center';
    ctx.fillText('◀', archBoxX + 16, archBoxY + 26);
    // Label
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px "Courier New",monospace';
    ctx.fillText(String(player.arch).replace(/_/g, ' ').toUpperCase(),
      archBoxX + archBoxW / 2, archBoxY + 26);
    // ▶ arrow
    ctx.fillStyle = '#FFE500';
    ctx.font = 'bold 18px "Courier New",monospace';
    ctx.fillText('▶', archBoxX + archBoxW - 16, archBoxY + 26);

    // Tendencies (read-only chips for now — Phase 2 MVP)
    ctx.fillStyle = '#FFE500';
    ctx.font = 'bold 13px "Courier New",monospace';
    ctx.textAlign = 'left';
    ctx.fillText('TENDENCIES', 24, colLY + 80);
    ctx.fillStyle = '#778';
    ctx.font = '10px "Courier New",monospace';
    const tends = player.tend ?? [];
    if (tends.length === 0) {
      ctx.fillText('— none —', 24, colLY + 102);
    } else {
      let tx = 24, ty = colLY + 100;
      for (const t of tends) {
        const label = String(t).replace(/_/g, ' ');
        const w = ctx.measureText(label).width + 12;
        if (tx + w > archBoxW + 24) { tx = 24; ty += 22; }
        ctx.fillStyle = 'rgba(255,229,0,0.15)';
        ctx.fillRect(tx, ty - 12, w, 18);
        ctx.strokeStyle = 'rgba(255,229,0,0.4)';
        ctx.strokeRect(tx, ty - 12, w, 18);
        ctx.fillStyle = '#ffd76b';
        ctx.fillText(label, tx + 6, ty + 1);
        tx += w + 4;
      }
    }

    // Hint
    ctx.fillStyle = '#556';
    ctx.font = '9px "Courier New",monospace';
    ctx.fillText('Tendency editing coming in a later phase.', 24, colLY + 180);

    // ── Right column: rating ± grid ────────────────────────────────
    const ratings = editableRatings(player.pos);
    const gridX = 290;
    const gridY = colLY;
    const rowH = 30;

    ctx.fillStyle = '#FFE500';
    ctx.font = 'bold 13px "Courier New",monospace';
    ctx.textAlign = 'left';
    ctx.fillText('ATTRIBUTES', gridX, gridY);
    ctx.fillStyle = '#556';
    ctx.font = '9px "Courier New",monospace';
    ctx.fillText('±1 single click · hold Shift for ±5', gridX, gridY + 14);

    ratings.forEach((key, i) => {
      const y = gridY + 30 + i * rowH;
      const raw = (player as unknown as Record<string, unknown>)[key as string];
      const v = typeof raw === 'number' ? raw : 70;
      const label = RATING_LABELS[key as string] ?? String(key);

      // Row background
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(255,255,255,0.05)';
      ctx.fillRect(gridX, y, 640, rowH - 4);

      // Label
      ctx.fillStyle = '#aab';
      ctx.font = 'bold 11px "Courier New",monospace';
      ctx.textAlign = 'left';
      ctx.fillText(label.toUpperCase(), gridX + 8, y + 17);

      // Value bar
      const barX = gridX + 160, barY = y + 8, barW = 280, barH = 10;
      ctx.fillStyle = '#0a0e18';
      ctx.fillRect(barX, barY, barW, barH);
      const fillW = Math.round((v / 99) * barW);
      const barColor = v >= 90 ? '#22ee44' : v >= 80 ? '#eecc22' : v >= 70 ? '#88aacc' : v >= 60 ? '#aa8844' : '#cc4444';
      ctx.fillStyle = barColor;
      ctx.fillRect(barX, barY, fillW, barH);
      ctx.strokeStyle = '#2a3a5e';
      ctx.lineWidth = 1;
      ctx.strokeRect(barX, barY, barW, barH);

      // Numeric value
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 14px "Courier New",monospace';
      ctx.textAlign = 'right';
      ctx.fillText(String(v), gridX + 470, y + 19);

      // ± buttons (4: -5, -1, +1, +5)
      const btns = ['-5', '-1', '+1', '+5'];
      btns.forEach((b, j) => {
        const bx = gridX + 488 + j * 38;
        ctx.fillStyle = b.startsWith('-') ? '#5c2828' : '#285c28';
        ctx.fillRect(bx, y + 4, 34, 20);
        ctx.strokeStyle = b.startsWith('-') ? '#aa4444' : '#44aa44';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, y + 4, 34, 20);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 11px "Courier New",monospace';
        ctx.textAlign = 'center';
        ctx.fillText(b, bx + 17, y + 18);
      });
    });

    // Footer
    this._drawCpeFooterButton(16, CH - 38, 130, 28, '◀  ROSTER', '#cc5544');
    this._drawCpeFooterButton(CW - 186, CH - 38, 170, 28, '↺ RESET PLAYER', '#884444');
  }

  private _drawCpeFooterButton(x: number, y: number, w: number, h: number, label: string, color: string): void {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px "Courier New",monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2 + 1);
    ctx.textBaseline = 'alphabetic';
  }

  // ── Click router for the editor ─────────────────────────────────────
  private checkPlayerEditorClick(mx: number, my: number): void {
    if (this._cpeView === 'team') this._cpeTeamClick(mx, my);
    else if (this._cpeView === 'roster') this._cpeRosterClick(mx, my);
    else this._cpeEditClick(mx, my);
  }

  private _cpeTeamClick(mx: number, my: number): void {
    // Back footer
    const bx = CW / 2 - 60, by = CH - 38;
    if (mx > bx && mx < bx + 120 && my > by && my < by + 28) {
      this.state.phase = 'customization_hub';
      return;
    }
    // Team grid (mirror render geometry)
    const cols = 8, cellW = 108, cellH = 64, gap = 6;
    const gridW = cols * cellW + (cols - 1) * gap;
    const x0 = (CW - gridW) / 2, y0 = 90;
    for (let i = 0; i < TEAMS.length && i < 32; i++) {
      const col = i % cols, row = Math.floor(i / cols);
      const tx = x0 + col * (cellW + gap);
      const ty = y0 + row * (cellH + gap);
      if (mx > tx && mx < tx + cellW && my > ty && my < ty + cellH) {
        this._cpeTeamAbbr = TEAMS[i]!.abbr;
        this._cpePos = 'QB';
        this._cpeRosterScroll = 0;
        this._cpeView = 'roster';
        return;
      }
    }
  }

  private _cpeRosterClick(mx: number, my: number): void {
    // Back footer
    if (mx > 16 && mx < 146 && my > CH - 38 && my < CH - 10) {
      this._cpeView = 'team';
      return;
    }
    // Reset team
    if (mx > CW - 186 && mx < CW - 16 && my > CH - 38 && my < CH - 10) {
      if (this._cpeTeamAbbr) {
        clearTeamOverrides(this._cpeTeamAbbr);
      }
      return;
    }

    // Position rail (mirror render geometry)
    const positions = this._cpeAllPositions();
    const pCols = 4, pRowH = 30, pW = 50, pGap = 4;
    const railX = 16, railY = 90;
    for (let i = 0; i < positions.length; i++) {
      const col = i % pCols, row = Math.floor(i / pCols);
      const px = railX + col * (pW + pGap);
      const py = railY + row * pRowH;
      if (mx > px && mx < px + pW && my > py && my < py + pRowH - 4) {
        this._cpePos = positions[i];
        this._cpeRosterScroll = 0;
        return;
      }
    }

    // Player rows
    const abbr = this._cpeTeamAbbr;
    if (!abbr) return;
    const roster = this._cpeRoster(abbr, this._cpePos);
    const panelX = railX + pCols * (pW + pGap) + 14;
    const panelY = 90;
    const panelW = CW - panelX - 16;
    const panelH = CH - panelY - 56;
    const rowH = 36;
    const visible = Math.floor((panelH - 12) / rowH);
    const startIdx = this._cpeRosterScroll;

    // Scroll arrows
    if (roster.length > visible) {
      const arrowX = panelX + panelW - 24;
      // Up
      if (mx > arrowX && mx < arrowX + 16 && my > panelY + panelH - 44 && my < panelY + panelH - 28) {
        this._cpeRosterScroll = Math.max(0, startIdx - 1);
        return;
      }
      // Down
      if (mx > arrowX && mx < arrowX + 16 && my > panelY + panelH - 28 && my < panelY + panelH - 12) {
        this._cpeRosterScroll = Math.min(roster.length - visible, startIdx + 1);
        return;
      }
    }

    for (let i = 0; i < Math.min(visible, roster.length - startIdx); i++) {
      const rp = roster[startIdx + i];
      const ry = panelY + 6 + i * rowH;
      if (mx > panelX + 6 && mx < panelX + panelW - 6 && my > ry && my < ry + rowH - 4) {
        this._cpeEditingNum = rp.num;
        this._cpeView = 'edit';
        // Pre-fill the FIRST NAME field on entry so iOS/native keyboard pops.
        // setActiveTextFieldText also fires the write-through hook, but since
        // the value equals the existing name nothing changes in override storage.
        const sp = rp.name.indexOf(' ');
        const firstName = sp > -1 ? rp.name.slice(0, sp) : rp.name;
        this.state.activeTextField = 'cpe_first';
        this.setActiveTextFieldText(firstName);
        return;
      }
    }
  }

  private _cpeEditClick(mx: number, my: number): void {
    const abbr = this._cpeTeamAbbr;
    const num = this._cpeEditingNum;
    if (!abbr || num == null) return;
    const pos = this._cpePos;
    const player = this._cpeGetPlayer(abbr, pos, num);
    if (!player) return;

    // Back to roster
    if (mx > 16 && mx < 146 && my > CH - 38 && my < CH - 10) {
      this._cpeView = 'roster';
      this.state.activeTextField = '';
      return;
    }
    // Reset this player
    if (mx > CW - 186 && mx < CW - 16 && my > CH - 38 && my < CH - 10) {
      clearPlayerOverride(abbr, pos, num);
      this.state.activeTextField = '';
      return;
    }

    // First / Last name fields — focus whichever box the tap lands in.
    const nameY = 12, nameH = 28;
    const firstBoxX = 150, firstBoxW = 168;
    const lastBoxX  = 324, lastBoxW  = 178;
    if (my > nameY + 2 && my < nameY + 2 + nameH) {
      const sp = player.name.indexOf(' ');
      const firstName = sp > -1 ? player.name.slice(0, sp) : player.name;
      const lastName  = sp > -1 ? player.name.slice(sp + 1) : '';
      if (mx > firstBoxX && mx < firstBoxX + firstBoxW) {
        this.state.activeTextField = 'cpe_first';
        this.setActiveTextFieldText(firstName);
        return;
      }
      if (mx > lastBoxX && mx < lastBoxX + lastBoxW) {
        this.state.activeTextField = 'cpe_last';
        this.setActiveTextFieldText(lastName);
        return;
      }
    }

    // Archetype cycler (Phase 2 MVP: cycle through known archetypes for this player's base position group)
    const colLY = 90;
    const archBoxX = 24, archBoxY = colLY + 8, archBoxW = 240, archBoxH = 40;
    if (my > archBoxY && my < archBoxY + archBoxH) {
      const archList = this._cpeArchetypesFor(pos);
      if (archList.length > 0) {
        const curIdx = archList.indexOf(player.arch);
        // ◀ on left third
        if (mx > archBoxX && mx < archBoxX + 32) {
          const next = archList[(curIdx <= 0 ? archList.length - 1 : curIdx - 1)];
          this._cpeSetField(abbr, pos, num, 'arch', next);
          return;
        }
        // ▶ on right third
        if (mx > archBoxX + archBoxW - 32 && mx < archBoxX + archBoxW) {
          const next = archList[(curIdx + 1) % archList.length];
          this._cpeSetField(abbr, pos, num, 'arch', next);
          return;
        }
      }
    }

    // Rating ± buttons
    const ratings = editableRatings(pos);
    const gridX = 290, gridY = colLY, rowH = 30;
    for (let i = 0; i < ratings.length; i++) {
      const y = gridY + 30 + i * rowH;
      if (my < y + 4 || my > y + 24) continue;
      const key = ratings[i];
      const raw = (player as unknown as Record<string, unknown>)[key as string];
      const v = typeof raw === 'number' ? raw : 70;
      const deltas = [-5, -1, 1, 5];
      for (let j = 0; j < 4; j++) {
        const bx = gridX + 488 + j * 38;
        if (mx > bx && mx < bx + 34) {
          this._cpeSetRating(abbr, pos, num, key, v + deltas[j]);
          return;
        }
      }
    }
  }

  // Map a position to the archetype list it can validly hold. Pulls from the
  // Archetype union via known label tables — keeps the cycler safe (no
  // wandering into archetypes that wouldn't make sense for the position).
  private _cpeArchetypesFor(pos: Position): Archetype[] {
    if (pos === 'QB') return ['Scrambler', 'Field General', 'Gunslinger', 'Mobile Passer', 'Vetran', 'Elite Adaptive'];
    if (pos === 'RB') return ['Power', 'Elusive', 'Receiving'];
    if (pos === 'WR') return ['Deep Threat', 'Route Technician', 'Possession'];
    if (pos === 'TE') return ['Vertical', 'Blocking', 'Receiving'];
    if (pos === 'LT' || pos === 'RT' || pos === 'LG' || pos === 'RG' || pos === 'C') {
      return ['Pass Protector', 'Run Blocker', 'Athletic'];
    }
    if (pos === 'LE' || pos === 'RE' || pos === 'DT' || pos === 'MLB' || pos === 'OLB' ||
        pos === 'CB' || pos === 'FS' || pos === 'SS') {
      return ['Pass Rusher', 'Run Stopper', 'Ball Hawk', 'Hybrid'];
    }
    if (pos === 'K' || pos === 'P') return ['Power Leg', 'Accuracy', 'Directional'];
    return [];
  }

  // ─── PHASE: CUSTOMIZATION HUB ────────────────────────────────────
  // Phase 1 entry point for the full Madden-style editor suite. Renders
  // a 2x4 tile grid mirroring the Main Menu's visual language. Only the
  // "Edit Players" tile is wired this session — the other six are visible
  // but marked COMING SOON so the user can see the planned shape of the
  // suite without dead clicks. Each tile is hit-tested in
  // checkCustomizationHubClick; keep that geometry in sync with this one.
  private _customizationTiles(): { id: string; label: string; sub: string; ready: boolean }[] {
    return [
      { id: "edit_players", label: "Edit Players",       sub: "Names · numbers · ratings · styles", ready: true  },
      { id: "edit_teams",   label: "Edit Teams & Jerseys", sub: "Branding · uniforms · stadium · history", ready: true  },
      { id: "edit_coaches", label: "Edit Coaches",       sub: "Strategy · personality · appearance", ready: true  },
      { id: "my_player",    label: "My Player",           sub: "Create your player · appearance · info", ready: true  },
      { id: "league",       label: "League Setup",       sub: "Divisions · schedule · cap", ready: false },
      { id: "saves",        label: "Rosters & Save Files", sub: "Save, load & export rosters", ready: true  },
      { id: "share",        label: "Share / Import / Export", sub: "Trade files with friends", ready: true  },
      { id: "back",         label: "Back",               sub: "Return to Main Menu", ready: true  },
    ];
  }

  private rCustomizationHub() {
    const ctx = this.ctx, cx = CW / 2, cy = CH / 2;
    // Background — matches main menu's dark gradient + faint field stripes
    const grad = ctx.createLinearGradient(0, 0, 0, CH);
    grad.addColorStop(0, "#060b14");
    grad.addColorStop(1, "#0c1628");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CW, CH);
    // Yardline texture (very subtle, just enough to brand the screen as football)
    ctx.fillStyle = "rgba(40,90,40,0.10)";
    for (let i = 0; i < 10; i++) {
      const x = (CW / 10) * i;
      ctx.fillRect(x, CH * 0.45, 1, CH * 0.55);
    }

    // Title block
    ctx.fillStyle = "#FFE500";
    ctx.font = 'bold 30px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("CUSTOMIZATION", cx, 70);
    ctx.fillStyle = "#aab";
    ctx.font = '12px "Courier New",monospace';
    ctx.fillText("Roster · Team · Coach · League Editor", cx, 92);
    ctx.fillStyle = "#667";
    ctx.font = '10px "Courier New",monospace';
    ctx.fillText("Phase 1 — Player editor available · more sections coming soon", cx, 108);

    // 2x4 tile grid (matches Main Menu button geometry)
    const tiles = this._customizationTiles();
    for (let i = 0; i < tiles.length; i++) {
      const col = i < 4 ? 0 : 1, row = i % 4;
      const bx = col === 0 ? cx - 380 : cx + 20;
      const by = cy - 130 + row * 72;
      const w = 360, h = 64;
      const t = tiles[i];
      const isBack = t.id === "back";
      // Card background
      ctx.fillStyle = t.ready
        ? (isBack ? "rgba(140,40,40,0.20)" : "rgba(40,80,140,0.25)")
        : "rgba(30,36,52,0.55)";
      ctx.fillRect(bx, by, w, h);
      // Left accent bar — bright for ready tiles, dim for stubs
      ctx.fillStyle = t.ready ? (isBack ? "#cc5544" : "#FFE500") : "#3a4258";
      ctx.fillRect(bx, by, 4, h);
      // Border
      ctx.strokeStyle = t.ready ? (isBack ? "#cc5544" : "#FFE500") : "#2a3040";
      ctx.lineWidth = t.ready ? 2 : 1;
      ctx.strokeRect(bx, by, w, h);
      // Label
      ctx.fillStyle = t.ready ? "#fff" : "#778";
      ctx.font = 'bold 18px "Courier New",monospace';
      ctx.textAlign = "left";
      ctx.fillText(t.label, bx + 18, by + 28);
      // Subtitle
      ctx.fillStyle = t.ready ? "#aab" : "#556";
      ctx.font = '10px "Courier New",monospace';
      ctx.fillText(t.sub, bx + 18, by + 48);
      // COMING SOON badge for stubs
      if (!t.ready) {
        ctx.fillStyle = "rgba(120,90,30,0.55)";
        ctx.fillRect(bx + w - 110, by + 18, 96, 22);
        ctx.strokeStyle = "rgba(255,200,60,0.4)";
        ctx.lineWidth = 1;
        ctx.strokeRect(bx + w - 110, by + 18, 96, 22);
        ctx.fillStyle = "#ffd76b";
        ctx.font = 'bold 9px "Courier New",monospace';
        ctx.textAlign = "center";
        ctx.fillText("COMING SOON", bx + w - 62, by + 33);
      } else if (!isBack) {
        // READY badge on active tiles
        ctx.fillStyle = "rgba(40,140,80,0.40)";
        ctx.fillRect(bx + w - 70, by + 18, 56, 22);
        ctx.strokeStyle = "rgba(120,255,180,0.5)";
        ctx.lineWidth = 1;
        ctx.strokeRect(bx + w - 70, by + 18, 56, 22);
        ctx.fillStyle = "#9fffc4";
        ctx.font = 'bold 10px "Courier New",monospace';
        ctx.textAlign = "center";
        ctx.fillText("OPEN", bx + w - 42, by + 33);
      }
    }

    // Footer hint
    ctx.fillStyle = "#556";
    ctx.font = '10px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("ESC or Back · Returns to Main Menu", cx, CH - 18);
  }

  private checkCustomizationHubClick(mx: number, my: number) {
    const cx = CW / 2, cy = CH / 2;
    const tiles = this._customizationTiles();
    for (let i = 0; i < tiles.length; i++) {
      const col = i < 4 ? 0 : 1, row = i % 4;
      const bx = col === 0 ? cx - 380 : cx + 20;
      const by = cy - 130 + row * 72;
      const w = 360, h = 64;
      if (mx < bx || mx > bx + w || my < by || my > by + h) continue;
      const t = tiles[i];
      if (t.id === "back") {
        this.state.phase = "main_menu";
        this.menuAnimT = 0;
        return;
      }
      if (t.id === "edit_teams") {
        // Phase 3 — Team Branding Editor. Reads TEAMS directly, persists
        // overrides via teamOverrides.ts. applyAllTeamOverridesInPlace is
        // called at engine boot AND right after every save, so live games,
        // intros, and HUD pick up changes with zero call-site edits.
        this._cteView = "team";
        this._cteAbbr = null;
        return void (this.state.phase = "customization_team_editor");
      }
      if (t.id === "edit_coaches") {
        this._cceView = "team";
        this._cceAbbr = null;
        return void (this.state.phase = "customization_coach_editor");
      }
      if (t.id === "my_player") {
        this._cmpData = getMyPlayer();
        this._cmpHelmet = false;
        this._cmpCategory = 'face';
        this.state.activeTextField = '';
        return void (this.state.phase = "customization_my_player");
      }
      if (t.id === "saves" || t.id === "share") {
        this._rsvSlots = getRosterSlots();
        this._rsvEditIdx = -1;
        this._rsvMsg = '';
        this.state.activeTextField = '';
        return void (this.state.phase = "customization_saves");
      }
      if (t.id === "edit_players") {
        // Phase 2 editor — Madden/NBA style. Reads ROSTER_DB_2026 directly
        // (the franchise canon roster) and lets the user edit name, archetype,
        // and all numeric ratings per player. Overrides persist via
        // playerOverrides.ts and are merged into lookupRatings transparently
        // so gameplay sees the new values on the very next snap.
        this._cpeView = "team";
        this._cpeTeamAbbr = TEAMS[this.state.favoriteTeamIdx]?.abbr ?? null;
        this._cpePos = "QB";
        this._cpeEditingNum = null;
        this._cpeRosterScroll = 0;
        this.state.phase = "customization_player_editor";
        return;
      }
      // All other tiles are stubs — route through the existing Coming
      // Soon overlay so the user sees a consistent affordance. Setting
      // comingSoonText keeps the label specific to what they clicked.
      this.state.comingSoonText = t.label;
      this.state.phase = "coming_soon";
      return;
    }
  }

  // Helper: which team is the user editing? Use controlled team if set,
  // otherwise fall back to the favorite team or the first selected team.
  private getCustomizeTeam(): NFLTeam {
    const s = this.state;
    return s.controlledTeam === "away" ? s.awayTeam : s.homeTeam;
  }

  // ═══════════════════════════════════════════════════════════════════
  // PHASE 3: TEAM BRANDING EDITOR (customization_team_editor)
  // ═══════════════════════════════════════════════════════════════════
  // Two sub-views in one phase: team picker grid → single-team editor.
  // Reads TEAMS directly; writes through teamOverrides.ts on every adjust
  // AND mutates TEAMS in place so the new branding is visible everywhere
  // (intro, scoreboard, team-select, broadcast) on the very next render.

  // Geometry helpers ------------------------------------------------------

  private _cteEditTeam(): NFLTeam | null {
    if (!this._cteAbbr) return null;
    return TEAMS.find(t => t.abbr === this._cteAbbr) ?? null;
  }

  private _cteSetColor(slot: 'primary' | 'secondary' | 'textColor', hex: string): void {
    if (!this._cteAbbr) return;
    setTeamOverride(this._cteAbbr, { [slot]: hex });
    applyAllTeamOverridesInPlace(TEAMS);
  }

  private _cteBumpChannel(slot: 'primary' | 'secondary' | 'textColor', ch: 'r' | 'g' | 'b', delta: number): void {
    const team = this._cteEditTeam(); if (!team) return;
    const cur = team[slot];
    this._cteSetColor(slot, bumpColorChannel(cur, ch, delta));
  }

  // Render dispatch -------------------------------------------------------

  private rTeamEditor(): void {
    const ctx = this.ctx;
    const grad = ctx.createLinearGradient(0, 0, 0, CH);
    grad.addColorStop(0, '#060b14');
    grad.addColorStop(1, '#0c1628');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CW, CH);
    if (this._cteView === 'team') this._rCteTeamSelect();
    else this._rCteEdit();
  }

  // View A: 32-team picker grid ------------------------------------------

  private _rCteTeamSelect(): void {
    const ctx = this.ctx, cx = CW / 2;
    ctx.fillStyle = '#FFE500';
    ctx.font = 'bold 24px "Courier New",monospace';
    ctx.textAlign = 'center';
    ctx.fillText('EDIT TEAMS — SELECT FRANCHISE', cx, 44);
    ctx.fillStyle = '#aab';
    ctx.font = '11px "Courier New",monospace';
    ctx.fillText('Pick any of the 32 franchises · yellow dot = modified branding', cx, 64);

    const cols = 8, cellW = 108, cellH = 64, gap = 6;
    const gridW = cols * cellW + (cols - 1) * gap;
    const x0 = (CW - gridW) / 2;
    const y0 = 90;
    for (let i = 0; i < TEAMS.length && i < 32; i++) {
      const col = i % cols, row = Math.floor(i / cols);
      const tx = x0 + col * (cellW + gap);
      const ty = y0 + row * (cellH + gap);
      const team = TEAMS[i]!;
      const modified = teamCustomized(team.abbr);
      ctx.fillStyle = team.primary;
      ctx.fillRect(tx, ty, cellW, cellH);
      ctx.fillStyle = team.secondary;
      ctx.fillRect(tx, ty + cellH - 5, cellW, 5);
      ctx.fillStyle = team.textColor;
      ctx.font = 'bold 18px "Courier New",monospace';
      ctx.textAlign = 'center';
      ctx.fillText(team.abbr, tx + cellW / 2, ty + 26);
      ctx.font = '9px "Courier New",monospace';
      ctx.fillText(team.name.toUpperCase().slice(0, 14), tx + cellW / 2, ty + 44);
      if (modified) {
        ctx.fillStyle = '#FFE500';
        ctx.beginPath();
        ctx.arc(tx + cellW - 8, ty + 8, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      ctx.lineWidth = 1;
      ctx.strokeRect(tx + 0.5, ty + 0.5, cellW - 1, cellH - 1);
    }

    // Footer: BACK button
    ctx.fillStyle = 'rgba(140,40,40,0.30)';
    ctx.fillRect(cx - 80, CH - 46, 160, 32);
    ctx.strokeStyle = '#cc5544';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 80, CH - 46, 160, 32);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px "Courier New",monospace';
    ctx.textAlign = 'center';
    ctx.fillText('◄ BACK', cx, CH - 26);
  }

  // View B: single-team editor (tab-based: BRANDING | UNIFORMS | STADIUM) ----

  private _rCteEdit(): void {
    const ctx = this.ctx, cx = CW / 2;
    const team = this._cteEditTeam();
    if (!team) { this._cteView = 'team'; return; }
    const brandOv   = !!getTeamOverride(team.abbr);
    const jerseyOv  = jerseyCustomized(team.abbr);
    const stadiumOv = stadiumCustomized(team.abbr);
    const anyOv     = brandOv || jerseyOv || stadiumOv;

    // Header band uses primary as the chrome — live changes visible immediately.
    ctx.fillStyle = team.primary;
    ctx.fillRect(0, 0, CW, 60);
    ctx.fillStyle = team.secondary;
    ctx.fillRect(0, 56, CW, 4);
    ctx.fillStyle = team.textColor;
    ctx.font = 'bold 22px "Courier New",monospace';
    ctx.textAlign = 'left';
    ctx.fillText(team.abbr, 18, 38);
    ctx.font = '12px "Courier New",monospace';
    ctx.fillText(`${team.city} ${team.name}`, 70, 38);
    ctx.fillStyle = '#aab';
    ctx.font = '10px "Courier New",monospace';
    ctx.textAlign = 'right';
    ctx.fillText(anyOv ? 'MODIFIED · click RESET to revert' : 'No overrides yet', CW - 14, 38);

    // Tab strip (y=62–88)
    const TABS = [
      { id: 'branding' as const, label: 'BRANDING' },
      { id: 'uniforms' as const, label: 'UNIFORMS' },
      { id: 'stadium'  as const, label: 'STADIUM & HISTORY' },
    ];
    const tabW = Math.floor((CW - 40) / TABS.length);
    for (let i = 0; i < TABS.length; i++) {
      const t = TABS[i]!;
      const tx = 20 + i * tabW;
      const active = this._cteTab === t.id;
      const modified = (t.id === 'branding' && brandOv) || (t.id === 'uniforms' && jerseyOv) || (t.id === 'stadium' && stadiumOv);
      ctx.fillStyle = active ? 'rgba(255,229,0,0.12)' : 'rgba(20,28,44,0.55)';
      ctx.fillRect(tx, 62, tabW - 4, 26);
      ctx.strokeStyle = active ? '#FFE500' : '#3a4258';
      ctx.lineWidth = active ? 2 : 1;
      ctx.strokeRect(tx, 62, tabW - 4, 26);
      ctx.fillStyle = active ? '#FFE500' : '#778';
      ctx.font = 'bold 10px "Courier New",monospace';
      ctx.textAlign = 'center';
      ctx.fillText(t.label, tx + (tabW - 4) / 2, 80);
      if (modified) {
        ctx.fillStyle = '#FFE500';
        ctx.beginPath();
        ctx.arc(tx + tabW - 10, 70, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Dispatch to active tab
    if (this._cteTab === 'branding')  this._rCteBrandingTab(team);
    else if (this._cteTab === 'uniforms') this._rCteUniformsTab(team);
    else                               this._rCteStadiumTab(team);
  }

  // ── BRANDING TAB: name/city text fields + 3 color editors ──────────────

  private _rCteBrandingTab(team: NFLTeam): void {
    const ctx = this.ctx, cx = CW / 2;
    const ov = getTeamOverride(team.abbr);
    const af = this.state.activeTextField;

    const drawTextField = (
      x: number, y: number, label: string, value: string, fid: 'cte_name' | 'cte_city',
    ) => {
      ctx.fillStyle = '#9aa';
      ctx.font = '10px "Courier New",monospace';
      ctx.textAlign = 'left';
      ctx.fillText(label, x, y - 4);
      const active = af === fid;
      ctx.fillStyle = active ? 'rgba(255,229,0,0.10)' : 'rgba(20,28,44,0.85)';
      ctx.fillRect(x, y, 280, 30);
      ctx.strokeStyle = active ? '#FFE500' : '#3a4258';
      ctx.lineWidth = active ? 2 : 1;
      ctx.strokeRect(x, y, 280, 30);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 14px "Courier New",monospace';
      ctx.fillText(value, x + 8, y + 21);
      if (active) {
        const tw = ctx.measureText(value).width;
        if (Math.floor(this.menuAnimT * 2) % 2 === 0) {
          ctx.fillStyle = '#FFE500';
          ctx.fillRect(x + 8 + tw + 2, y + 7, 2, 16);
        }
      }
    };
    drawTextField(40, 104, 'TEAM NAME (e.g. "Buffalo B")', team.name, 'cte_name');
    drawTextField(40, 154, 'CITY (e.g. "Buffalo")', team.city, 'cte_city');

    ctx.fillStyle = '#667';
    ctx.font = '9px "Courier New",monospace';
    ctx.textAlign = 'left';
    ctx.fillText('ABBR is locked — used as the team key everywhere.', 40, 202);
    ctx.fillStyle = '#9aa';
    ctx.font = '11px "Courier New",monospace';
    ctx.fillText(`ABBR · ${team.abbr}`, 40, 218);

    const colors: { slot: 'primary' | 'secondary' | 'textColor'; label: string }[] = [
      { slot: 'primary',    label: 'PRIMARY' },
      { slot: 'secondary',  label: 'SECONDARY' },
      { slot: 'textColor',  label: 'NUMBER / TEXT' },
    ];
    for (let i = 0; i < colors.length; i++) {
      const c = colors[i]!;
      this._drawCteColorRow(360, 94 + i * 110, c.label, c.slot, team[c.slot]);
    }

    // Footer
    ctx.fillStyle = ov ? 'rgba(180,80,40,0.30)' : 'rgba(40,46,60,0.40)';
    ctx.fillRect(cx - 180, CH - 42, 160, 30);
    ctx.strokeStyle = ov ? '#d96a3a' : '#454c5c';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 180, CH - 42, 160, 30);
    ctx.fillStyle = ov ? '#ffd0b0' : '#778';
    ctx.font = 'bold 12px "Courier New",monospace';
    ctx.textAlign = 'center';
    ctx.fillText('↻ RESET BRANDING', cx - 100, CH - 22);

    ctx.fillStyle = 'rgba(140,40,40,0.30)';
    ctx.fillRect(cx + 20, CH - 42, 160, 30);
    ctx.strokeStyle = '#cc5544';
    ctx.strokeRect(cx + 20, CH - 42, 160, 30);
    ctx.fillStyle = '#fff';
    ctx.fillText('◄ BACK TO LIST', cx + 100, CH - 22);
  }

  // ── UNIFORMS TAB: jersey type selector + 3 color editors ───────────────

  private _rCteUniformsTab(team: NFLTeam): void {
    const ctx = this.ctx, cx = CW / 2;

    // Guard: rivalry tab only valid for the 8 designated teams
    if (this._jEdType === 'Rivalry' && !RIVALRY_TEAMS.has(team.abbr)) this._jEdType = 'Home';

    // Jersey type tab row
    const jerseyTypes: JerseyType[] = ['Home', 'Away', 'Alt', 'Throwback', 'Rush'];
    if (RIVALRY_TEAMS.has(team.abbr)) jerseyTypes.push('Rivalry');
    const tabsX0 = 30;
    const tabW = Math.floor((CW - 60) / jerseyTypes.length);
    for (let i = 0; i < jerseyTypes.length; i++) {
      const jt = jerseyTypes[i]!;
      const tx = tabsX0 + i * tabW;
      const active = this._jEdType === jt;
      const hasOv = !!getJerseyOverride(team.abbr, jt);
      ctx.fillStyle = active ? 'rgba(255,229,0,0.14)' : 'rgba(20,28,44,0.60)';
      ctx.fillRect(tx, 94, tabW - 4, 26);
      ctx.strokeStyle = active ? '#FFE500' : '#3a4258';
      ctx.lineWidth = active ? 2 : 1;
      ctx.strokeRect(tx, 94, tabW - 4, 26);
      ctx.fillStyle = active ? '#FFE500' : '#778';
      ctx.font = 'bold 10px "Courier New",monospace';
      ctx.textAlign = 'center';
      ctx.fillText(jt.toUpperCase(), tx + (tabW - 4) / 2, 112);
      if (hasOv) {
        ctx.fillStyle = '#FFE500';
        ctx.beginPath();
        ctx.arc(tx + tabW - 9, 100, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Live jersey preview swatch
    const cols = this._getJerseyColors(team);
    const pvX = 30, pvW = CW - 60, pvY = 128, pvH = 38;
    ctx.fillStyle = cols.jersey;
    ctx.fillRect(pvX, pvY, pvW, pvH);
    ctx.fillStyle = cols.accent;
    ctx.fillRect(pvX, pvY, 14, pvH);
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.fillRect(pvX + 14, pvY, pvW - 14, pvH);
    ctx.fillStyle = cols.text;
    ctx.font = 'bold 24px "Courier New",monospace';
    ctx.textAlign = 'center';
    ctx.fillText('21', cx, pvY + pvH - 6);
    ctx.fillStyle = 'rgba(255,255,255,0.30)';
    ctx.font = '9px "Courier New",monospace';
    ctx.fillText(this._jEdType.toUpperCase() + ' UNIFORM · live preview', cx, pvY + pvH + 12);

    // 3 color editors
    const rowY = [178, 268, 358];
    const rowLabels = ['JERSEY COLOR', 'ACCENT COLOR', 'TEXT / NUMBER'];
    const rowHexes  = [cols.jersey, cols.accent, cols.text];
    for (let i = 0; i < 3; i++) {
      this._drawCteColorRow(40, rowY[i]!, rowLabels[i]!, 'primary', rowHexes[i]!);
    }

    // Footer
    const hasOvCur = jerseyCustomized(team.abbr);
    ctx.fillStyle = hasOvCur ? 'rgba(180,80,40,0.30)' : 'rgba(40,46,60,0.40)';
    ctx.fillRect(cx - 180, CH - 42, 160, 30);
    ctx.strokeStyle = hasOvCur ? '#d96a3a' : '#454c5c';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 180, CH - 42, 160, 30);
    ctx.fillStyle = hasOvCur ? '#ffd0b0' : '#778';
    ctx.font = 'bold 12px "Courier New",monospace';
    ctx.textAlign = 'center';
    ctx.fillText('↻ RESET THIS JERSEY', cx - 100, CH - 22);

    ctx.fillStyle = 'rgba(140,40,40,0.30)';
    ctx.fillRect(cx + 20, CH - 42, 160, 30);
    ctx.strokeStyle = '#cc5544';
    ctx.strokeRect(cx + 20, CH - 42, 160, 30);
    ctx.fillStyle = '#fff';
    ctx.fillText('◄ BACK TO LIST', cx + 100, CH - 22);
  }

  // ── STADIUM & HISTORY TAB ──────────────────────────────────────────────

  private _rCteStadiumTab(team: NFLTeam): void {
    const ctx = this.ctx, cx = CW / 2;
    const ov  = getStadiumOverride(team.abbr);
    const def = TEAM_HISTORY_DEFAULTS[team.abbr];
    const af  = this.state.activeTextField;

    const stadName     = ov?.name          ?? this._cteDefaultStadiumName(team.abbr);
    const surface      = ov?.surface       ?? def?.surface      ?? 'grass';
    const roofType     = ov?.roofType      ?? def?.roofType     ?? 'open';
    const founded      = ov?.founded       ?? def?.founded      ?? 1960;
    const championships = ov?.championships ?? def?.championships ?? 0;
    const capacity     = ov?.capacity      ?? def?.capacity     ?? 65000;

    // Stadium name text field
    ctx.fillStyle = '#9aa';
    ctx.font = '10px "Courier New",monospace';
    ctx.textAlign = 'left';
    ctx.fillText('STADIUM NAME', 40, 102);
    const nameActive = af === 'cte_stadium_name';
    ctx.fillStyle = nameActive ? 'rgba(255,229,0,0.10)' : 'rgba(20,28,44,0.85)';
    ctx.fillRect(40, 108, 560, 30);
    ctx.strokeStyle = nameActive ? '#FFE500' : '#3a4258';
    ctx.lineWidth = nameActive ? 2 : 1;
    ctx.strokeRect(40, 108, 560, 30);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px "Courier New",monospace';
    ctx.fillText(stadName, 48, 129);
    if (nameActive) {
      const tw = ctx.measureText(stadName).width;
      if (Math.floor(this.menuAnimT * 2) % 2 === 0) {
        ctx.fillStyle = '#FFE500';
        ctx.fillRect(48 + tw + 2, 115, 2, 16);
      }
    }

    // Surface toggle (y=152–188)
    ctx.fillStyle = '#9aa';
    ctx.font = '10px "Courier New",monospace';
    ctx.textAlign = 'left';
    ctx.fillText('PLAYING SURFACE', 40, 152);
    const surfs: Array<'grass' | 'turf'> = ['grass', 'turf'];
    for (let i = 0; i < surfs.length; i++) {
      const s = surfs[i]!;
      const bx = 40 + i * 110;
      ctx.fillStyle = surface === s ? 'rgba(255,229,0,0.14)' : 'rgba(20,28,44,0.60)';
      ctx.fillRect(bx, 158, 104, 28);
      ctx.strokeStyle = surface === s ? '#FFE500' : '#3a4258';
      ctx.lineWidth = surface === s ? 2 : 1;
      ctx.strokeRect(bx, 158, 104, 28);
      ctx.fillStyle = surface === s ? '#FFE500' : '#778';
      ctx.font = 'bold 11px "Courier New",monospace';
      ctx.textAlign = 'center';
      ctx.fillText(s === 'grass' ? 'GRASS' : 'TURF', bx + 52, 177);
    }

    // Roof type toggle (y=200–236)
    ctx.fillStyle = '#9aa';
    ctx.font = '10px "Courier New",monospace';
    ctx.textAlign = 'left';
    ctx.fillText('ROOF TYPE', 40, 200);
    const roofs: Array<'open' | 'retractable' | 'closed'> = ['open', 'retractable', 'closed'];
    for (let i = 0; i < roofs.length; i++) {
      const r = roofs[i]!;
      const bx = 40 + i * 116;
      ctx.fillStyle = roofType === r ? 'rgba(255,229,0,0.14)' : 'rgba(20,28,44,0.60)';
      ctx.fillRect(bx, 206, 110, 28);
      ctx.strokeStyle = roofType === r ? '#FFE500' : '#3a4258';
      ctx.lineWidth = roofType === r ? 2 : 1;
      ctx.strokeRect(bx, 206, 110, 28);
      ctx.fillStyle = roofType === r ? '#FFE500' : '#778';
      ctx.font = 'bold 10px "Courier New",monospace';
      ctx.textAlign = 'center';
      const rLabel = r === 'open' ? 'OPEN AIR' : r === 'retractable' ? 'RETRACTABLE' : 'DOME';
      ctx.fillText(rLabel, bx + 55, 225);
    }

    // History bumpers (y=252–286)
    const drawBumper = (bx: number, by: number, label: string, value: number | string, isNum: boolean) => {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#9aa';
      ctx.font = '10px "Courier New",monospace';
      ctx.fillText(label, bx, by);
      if (isNum) {
        ctx.fillStyle = 'rgba(40,50,70,0.85)';
        ctx.fillRect(bx, by + 6, 28, 28);
        ctx.strokeStyle = '#3a4258'; ctx.lineWidth = 1;
        ctx.strokeRect(bx + 0.5, by + 6.5, 27, 27);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 15px "Courier New",monospace';
        ctx.textAlign = 'center';
        ctx.fillText('−', bx + 14, by + 25);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 14px "Courier New",monospace';
        ctx.fillText(String(value), bx + 68, by + 27);
        ctx.fillStyle = 'rgba(40,50,70,0.85)';
        ctx.fillRect(bx + 106, by + 6, 28, 28);
        ctx.strokeStyle = '#3a4258';
        ctx.strokeRect(bx + 106.5, by + 6.5, 27, 27);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 15px "Courier New",monospace';
        ctx.fillText('+', bx + 120, by + 25);
      } else {
        ctx.fillStyle = '#fff'; ctx.font = 'bold 14px "Courier New",monospace';
        ctx.textAlign = 'left';
        ctx.fillText(String(value), bx, by + 24);
      }
    };
    drawBumper(40,  250, 'FOUNDED',       founded,       true);
    drawBumper(220, 250, 'CHAMPIONSHIPS', championships, true);
    drawBumper(420, 250, 'CAPACITY (k)',  Math.round(capacity / 1000), true);

    // Visual preview strip
    const pvY = 302;
    ctx.fillStyle = surface === 'grass' ? '#2d6a3a' : '#7a9a62';
    ctx.fillRect(40, pvY, 200, 48);
    ctx.fillStyle = roofType === 'closed' ? '#2a2a44' : roofType === 'retractable' ? '#2a3850' : '#4a78aa';
    ctx.fillRect(248, pvY, 200, 48);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = 'bold 12px "Courier New",monospace';
    ctx.textAlign = 'center';
    ctx.fillText(surface === 'grass' ? 'GRASS' : 'TURF', 140, pvY + 20);
    ctx.fillText(roofType === 'closed' ? 'DOME' : roofType === 'retractable' ? 'RETRACTABLE' : 'OPEN AIR', 348, pvY + 20);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '9px "Courier New",monospace';
    ctx.fillText(`capacity ${(capacity / 1000).toFixed(0)}k`, 140, pvY + 38);
    ctx.fillText(roofType === 'closed' ? 'climate-controlled' : roofType === 'retractable' ? 'can close' : 'open sky', 348, pvY + 38);

    // Summary line
    ctx.fillStyle = '#556';
    ctx.font = '10px "Courier New",monospace';
    ctx.textAlign = 'left';
    const champStr = championships === 0 ? 'no championships' : `${championships} championship${championships !== 1 ? 's' : ''}`;
    ctx.fillText(`${team.city} ${team.name} · Est. ${founded} · ${champStr}`, 40, 370);

    // Footer
    ctx.fillStyle = ov ? 'rgba(180,80,40,0.30)' : 'rgba(40,46,60,0.40)';
    ctx.fillRect(cx - 180, CH - 42, 160, 30);
    ctx.strokeStyle = ov ? '#d96a3a' : '#454c5c';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 180, CH - 42, 160, 30);
    ctx.fillStyle = ov ? '#ffd0b0' : '#778';
    ctx.font = 'bold 12px "Courier New",monospace';
    ctx.textAlign = 'center';
    ctx.fillText('↻ RESET STADIUM', cx - 100, CH - 22);

    ctx.fillStyle = 'rgba(140,40,40,0.30)';
    ctx.fillRect(cx + 20, CH - 42, 160, 30);
    ctx.strokeStyle = '#cc5544';
    ctx.strokeRect(cx + 20, CH - 42, 160, 30);
    ctx.fillStyle = '#fff';
    ctx.fillText('◄ BACK TO LIST', cx + 100, CH - 22);
  }

  // Single color row with swatch, hex, R/G/B bumpers, and a palette strip.
  private _drawCteColorRow(
    x: number, y: number, label: string,
    slot: 'primary' | 'secondary' | 'textColor', hex: string,
  ): void {
    const ctx = this.ctx;
    // Label
    ctx.fillStyle = '#9aa';
    ctx.font = 'bold 11px "Courier New",monospace';
    ctx.textAlign = 'left';
    ctx.fillText(label, x, y);
    // Swatch
    ctx.fillStyle = hex;
    ctx.fillRect(x, y + 6, 48, 36);
    ctx.strokeStyle = '#3a4258';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 6.5, 47, 35);
    // Hex readout
    const rgb = cteHexToRgb(hex);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px "Courier New",monospace';
    ctx.fillText(hex.toUpperCase(), x + 56, y + 20);
    ctx.fillStyle = '#778';
    ctx.font = '9px "Courier New",monospace';
    ctx.fillText(`R${rgb.r} G${rgb.g} B${rgb.b}`, x + 56, y + 38);

    // R/G/B bumpers — three columns of − / +. Step of 16 per click.
    const channels: ('r' | 'g' | 'b')[] = ['r', 'g', 'b'];
    const channelHues: Record<string, string> = { r: '#e35f5f', g: '#5fcc7a', b: '#5f8de8' };
    for (let i = 0; i < 3; i++) {
      const ch = channels[i]!;
      const bx = x + 160 + i * 76;
      const by = y + 6;
      ctx.fillStyle = channelHues[ch]!;
      ctx.font = 'bold 11px "Courier New",monospace';
      ctx.textAlign = 'center';
      ctx.fillText(ch.toUpperCase(), bx + 32, by - 2);
      // − button
      ctx.fillStyle = 'rgba(40,50,70,0.85)';
      ctx.fillRect(bx, by, 30, 30);
      ctx.strokeStyle = '#3a4258';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 0.5, by + 0.5, 29, 29);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 16px "Courier New",monospace';
      ctx.fillText('−', bx + 15, by + 21);
      // + button
      ctx.fillStyle = 'rgba(40,50,70,0.85)';
      ctx.fillRect(bx + 34, by, 30, 30);
      ctx.strokeRect(bx + 34.5, by + 0.5, 29, 29);
      ctx.fillStyle = '#fff';
      ctx.fillText('+', bx + 49, by + 21);
    }

    // Palette strip below — 12 quick-pick swatches
    const palCellW = 24, palCellH = 18, palGap = 2;
    for (let i = 0; i < COLOR_PALETTE.length; i++) {
      const px = x + i * (palCellW + palGap);
      const py = y + 56;
      ctx.fillStyle = COLOR_PALETTE[i]!;
      ctx.fillRect(px, py, palCellW, palCellH);
      ctx.strokeStyle = (COLOR_PALETTE[i]!.toLowerCase() === hex.toLowerCase()) ? '#FFE500' : '#222';
      ctx.lineWidth = (COLOR_PALETTE[i]!.toLowerCase() === hex.toLowerCase()) ? 2 : 1;
      ctx.strokeRect(px + 0.5, py + 0.5, palCellW - 1, palCellH - 1);
    }
  }

  // Jersey color helpers --------------------------------------------------

  private _cteDefaultStadiumName(abbr: string): string {
    const map: Record<string, string> = {
      NYG: 'MetLife Stadium', NYJ: 'MetLife Stadium',
      GB: 'Lambeau Field', DAL: 'AT&T Stadium', DEN: 'Empower Field',
      KC: 'Arrowhead Stadium', SF: "Levi's Stadium", LAR: 'SoFi Stadium',
      LAC: 'SoFi Stadium', PHI: 'Lincoln Financial', NE: 'Gillette Stadium',
      CHI: 'Soldier Field', PIT: 'Acrisure Stadium', BUF: 'Highmark Stadium',
      MIA: 'Hard Rock Stadium', SEA: 'Lumen Field', BAL: 'M&T Bank Stadium',
      MIN: 'U.S. Bank Stadium', DET: 'Ford Field', LV: 'Allegiant Stadium',
      CIN: 'Paycor Stadium', CLE: 'Cleveland Browns Stadium', HOU: 'NRG Stadium',
      IND: 'Lucas Oil Stadium', JAX: 'EverBank Stadium', TEN: 'Nissan Stadium',
      ATL: 'Mercedes-Benz Stadium', CAR: 'Bank of America Stadium',
      NO: 'Caesars Superdome', TB: 'Raymond James Stadium',
      ARI: 'State Farm Stadium', WAS: 'Northwest Stadium',
    };
    const team = TEAMS.find(t => t.abbr === abbr);
    return map[abbr] ?? `${team?.city ?? abbr} Stadium`;
  }

  private _getJerseyColors(team: NFLTeam): JerseyColors {
    const ov = getJerseyOverride(team.abbr, this._jEdType);
    if (ov) return ov;
    switch (this._jEdType) {
      case 'Home':     return { jersey: team.primary, accent: team.secondary, text: team.textColor };
      case 'Away':     return { jersey: '#ffffff', accent: team.primary, text: team.primary };
      case 'Alt':      return { jersey: team.secondary, accent: team.primary, text: '#ffffff' };
      case 'Throwback': return { jersey: muteColor(team.primary, 0.55), accent: muteColor(team.secondary, 0.55), text: '#fff5e0' };
      case 'Rivalry':  return { jersey: '#0a0a0a', accent: team.primary, text: '#ffffff' };
      case 'Rush':     return { jersey: team.primary, accent: team.primary, text: team.textColor };
    }
  }

  private _setJerseyColor(team: NFLTeam, slot: 'jersey' | 'accent' | 'text', hex: string): void {
    const cur = this._getJerseyColors(team);
    cur[slot] = hex;
    setJerseyOverride(team.abbr, this._jEdType, cur);
  }

  private _bumpJerseyChannel(team: NFLTeam, slot: 'jersey' | 'accent' | 'text', ch: 'r' | 'g' | 'b', delta: number): void {
    const cur = this._getJerseyColors(team);
    this._setJerseyColor(team, slot, bumpColorChannel(cur[slot], ch, delta));
  }

  // Click router ---------------------------------------------------------

  private checkTeamEditorClick(mx: number, my: number): void {
    if (this._cteView === 'team') return this._checkCteTeamSelectClick(mx, my);
    return this._checkCteEditClick(mx, my);
  }

  private _checkCteTeamSelectClick(mx: number, my: number): void {
    const cx = CW / 2;
    // BACK button
    if (mx >= cx - 80 && mx <= cx + 80 && my >= CH - 46 && my <= CH - 14) {
      this.state.phase = 'customization_hub';
      return;
    }
    // 32-team grid hit test (mirrors render geometry)
    const cols = 8, cellW = 108, cellH = 64, gap = 6;
    const gridW = cols * cellW + (cols - 1) * gap;
    const x0 = (CW - gridW) / 2;
    const y0 = 90;
    for (let i = 0; i < TEAMS.length && i < 32; i++) {
      const col = i % cols, row = Math.floor(i / cols);
      const tx = x0 + col * (cellW + gap);
      const ty = y0 + row * (cellH + gap);
      if (mx >= tx && mx <= tx + cellW && my >= ty && my <= ty + cellH) {
        this._cteAbbr = TEAMS[i]!.abbr;
        this._cteView = 'edit';
        this.state.activeTextField = '';
        return;
      }
    }
  }

  private _checkCteEditClick(mx: number, my: number): void {
    const cx = CW / 2;
    const team = this._cteEditTeam();
    if (!team) { this._cteView = 'team'; return; }

    // Tab strip click (y=62–88)
    if (my >= 62 && my <= 88) {
      const tabW = Math.floor((CW - 40) / 3);
      const TABS: Array<'branding' | 'uniforms' | 'stadium'> = ['branding', 'uniforms', 'stadium'];
      for (let i = 0; i < TABS.length; i++) {
        const tx = 20 + i * tabW;
        if (mx >= tx && mx <= tx + tabW - 4) {
          this._cteTab = TABS[i]!;
          this.state.activeTextField = '';
          return;
        }
      }
    }

    // Shared BACK button (cx+20, CH-42, 160×30)
    if (mx >= cx + 20 && mx <= cx + 180 && my >= CH - 42 && my <= CH - 12) {
      this.state.activeTextField = '';
      this._cteView = 'team';
      return;
    }

    // Dispatch to active tab click handler
    if (this._cteTab === 'branding')  this._checkCteBrandingClick(mx, my, team);
    else if (this._cteTab === 'uniforms') this._checkCteUniformsClick(mx, my, team);
    else                               this._checkCteStadiumClick(mx, my, team);
  }

  private _checkCteBrandingClick(mx: number, my: number, team: NFLTeam): void {
    const cx = CW / 2;
    const ov = getTeamOverride(team.abbr);

    // Text field focus
    if (mx >= 40 && mx <= 320) {
      if (my >= 104 && my <= 134) { this.state.activeTextField = 'cte_name'; return; }
      if (my >= 154 && my <= 184) { this.state.activeTextField = 'cte_city'; return; }
    }

    // Color rows: 3 stacked at x=360, y=94 + i*110
    const slots: ('primary' | 'secondary' | 'textColor')[] = ['primary', 'secondary', 'textColor'];
    for (let i = 0; i < 3; i++) {
      const slot = slots[i]!;
      const y = 94 + i * 110;
      const channels: ('r' | 'g' | 'b')[] = ['r', 'g', 'b'];
      for (let c = 0; c < 3; c++) {
        const ch = channels[c]!;
        const bx = 360 + 160 + c * 76;
        const by = y + 6;
        if (my >= by && my <= by + 30) {
          if (mx >= bx && mx <= bx + 30) { this._cteBumpChannel(slot, ch, -16); this.state.activeTextField = ''; return; }
          if (mx >= bx + 34 && mx <= bx + 64) { this._cteBumpChannel(slot, ch, +16); this.state.activeTextField = ''; return; }
        }
      }
      const palY = y + 56;
      if (my >= palY && my <= palY + 18) {
        for (let p = 0; p < COLOR_PALETTE.length; p++) {
          const px = 360 + p * 26;
          if (mx >= px && mx <= px + 24) { this._cteSetColor(slot, COLOR_PALETTE[p]!); this.state.activeTextField = ''; return; }
        }
      }
    }

    // RESET button
    if (mx >= cx - 180 && mx <= cx - 20 && my >= CH - 42 && my <= CH - 12) {
      if (ov && this._cteAbbr) {
        clearTeamOverride(this._cteAbbr);
        if (typeof window !== 'undefined') window.location.reload();
      }
      return;
    }
  }

  private _checkCteUniformsClick(mx: number, my: number, team: NFLTeam): void {
    const cx = CW / 2;

    // Jersey type tabs (y=94–120)
    if (my >= 94 && my <= 120) {
      const jerseyTypes: JerseyType[] = ['Home', 'Away', 'Alt', 'Throwback', 'Rush'];
      if (RIVALRY_TEAMS.has(team.abbr)) jerseyTypes.push('Rivalry');
      const tabW = Math.floor((CW - 60) / jerseyTypes.length);
      for (let i = 0; i < jerseyTypes.length; i++) {
        const tx = 30 + i * tabW;
        if (mx >= tx && mx <= tx + tabW - 4) {
          this._jEdType = jerseyTypes[i]!;
          return;
        }
      }
    }

    // 3 color rows at x=40, y=178 / 268 / 358
    const rowY = [178, 268, 358];
    const rowSlots: Array<'jersey' | 'accent' | 'text'> = ['jersey', 'accent', 'text'];
    for (let i = 0; i < 3; i++) {
      const slot = rowSlots[i]!;
      const y = rowY[i]!;
      const channels: ('r' | 'g' | 'b')[] = ['r', 'g', 'b'];
      for (let c = 0; c < 3; c++) {
        const ch = channels[c]!;
        const bx = 40 + 160 + c * 76;
        const by = y + 6;
        if (my >= by && my <= by + 30) {
          if (mx >= bx && mx <= bx + 30) { this._bumpJerseyChannel(team, slot, ch, -16); return; }
          if (mx >= bx + 34 && mx <= bx + 64) { this._bumpJerseyChannel(team, slot, ch, +16); return; }
        }
      }
      const palY = y + 56;
      if (my >= palY && my <= palY + 18) {
        for (let p = 0; p < COLOR_PALETTE.length; p++) {
          const px = 40 + p * 26;
          if (mx >= px && mx <= px + 24) { this._setJerseyColor(team, slot, COLOR_PALETTE[p]!); return; }
        }
      }
    }

    // RESET button — clears the current jersey type override
    if (mx >= cx - 180 && mx <= cx - 20 && my >= CH - 42 && my <= CH - 12) {
      clearJerseyTypeOverride(team.abbr, this._jEdType);
      return;
    }
  }

  private _checkCteStadiumClick(mx: number, my: number, team: NFLTeam): void {
    const cx = CW / 2;
    const ov  = getStadiumOverride(team.abbr);
    const def = TEAM_HISTORY_DEFAULTS[team.abbr];

    // Stadium name text field (40,108,560,30)
    if (mx >= 40 && mx <= 600 && my >= 108 && my <= 138) {
      this.state.activeTextField = 'cte_stadium_name';
      return;
    }

    // Surface toggles (y=158, each 110px wide)
    if (my >= 158 && my <= 186) {
      const surfs: Array<'grass' | 'turf'> = ['grass', 'turf'];
      for (let i = 0; i < surfs.length; i++) {
        if (mx >= 40 + i * 110 && mx <= 40 + i * 110 + 104) {
          setStadiumOverride(team.abbr, { surface: surfs[i]! });
          return;
        }
      }
    }

    // Roof type toggles (y=206, each 116px wide)
    if (my >= 206 && my <= 234) {
      const roofs: Array<'open' | 'retractable' | 'closed'> = ['open', 'retractable', 'closed'];
      for (let i = 0; i < roofs.length; i++) {
        if (mx >= 40 + i * 116 && mx <= 40 + i * 116 + 110) {
          setStadiumOverride(team.abbr, { roofType: roofs[i]! });
          return;
        }
      }
    }

    // History bumpers at (40,250), (220,250), (420,250)
    const cur = {
      founded:       ov?.founded       ?? def?.founded       ?? 1960,
      championships: ov?.championships ?? def?.championships ?? 0,
      capacity:      ov?.capacity      ?? def?.capacity      ?? 65000,
    };
    const bumpers: Array<{ bx: number; key: keyof typeof cur; min: number; max: number; step: number }> = [
      { bx: 40,  key: 'founded',       min: 1860, max: 2026, step: 1 },
      { bx: 220, key: 'championships', min: 0,    max: 50,   step: 1 },
      { bx: 420, key: 'capacity',      min: 10000, max: 200000, step: 1000 },
    ];
    if (my >= 256 && my <= 284) {
      for (const b of bumpers) {
        // − button: bx, by+6, 28×28
        if (mx >= b.bx && mx <= b.bx + 28) {
          const newVal = Math.max(b.min, cur[b.key] - b.step);
          setStadiumOverride(team.abbr, { [b.key]: newVal });
          return;
        }
        // + button: bx+106, by+6, 28×28
        if (mx >= b.bx + 106 && mx <= b.bx + 134) {
          const newVal = Math.min(b.max, cur[b.key] + b.step);
          setStadiumOverride(team.abbr, { [b.key]: newVal });
          return;
        }
      }
    }

    // RESET button
    if (mx >= cx - 180 && mx <= cx - 20 && my >= CH - 42 && my <= CH - 12) {
      if (ov) clearStadiumOverride(team.abbr);
      this.state.activeTextField = '';
      return;
    }
  }

  private rPlayerCustomize() {
    const ctx = this.ctx,
      s = this.state,
      cx = CW / 2;
    const team = this.getCustomizeTeam();
    const tab = this.customizePosTab;
    const grad = ctx.createLinearGradient(0, 0, 0, CH);
    grad.addColorStop(0, "#060b14");
    grad.addColorStop(1, "#0c1628");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CW, CH);

    // Title with team name + colored chip
    ctx.fillStyle = "#FFE500";
    ctx.font = 'bold 22px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("👤  CUSTOMIZE ROSTER", cx, 40);
    // Team chip
    ctx.fillStyle = team.primary;
    ctx.fillRect(cx - 130, 52, 260, 28);
    ctx.fillStyle = team.secondary;
    ctx.fillRect(cx - 130, 76, 260, 4);
    ctx.fillStyle = team.textColor;
    ctx.font = 'bold 13px "Courier New",monospace';
    ctx.fillText(team.city.toUpperCase() + " " + team.name.toUpperCase(), cx, 71);
    ctx.fillStyle = "#556";
    ctx.font = '9px "Courier New",monospace';
    ctx.fillText("Click a player to cycle: Default → Cannon → Scrambler → Tank", cx, 95);

    // ── POSITION TABS (top row) ──────────────────────────
    const tabs: PlayerRole[] = ["QB", "RB", "WR", "TE", "LB", "CB", "S"];
    const tabColors: Record<string, string> = {
      QB: "#4488ee", RB: "#ee6644", WR: "#44ee88", TE: "#eeaa22",
      LB: "#ee4444", CB: "#aa44ee", S: "#44aaee",
    };
    const tw = 64, gap = 6;
    const totalW = tabs.length * tw + (tabs.length - 1) * gap;
    const x0 = cx - totalW / 2;
    tabs.forEach((r, i) => {
      const tx = x0 + i * (tw + gap);
      const active = r === tab;
      ctx.fillStyle = active ? tabColors[r] : "#141924";
      ctx.fillRect(tx, 108, tw, 26);
      ctx.strokeStyle = active ? tabColors[r] : "#2a3040";
      ctx.lineWidth = active ? 2 : 1;
      ctx.strokeRect(tx, 108, tw, 26);
      ctx.fillStyle = active ? "#000" : "#aab";
      ctx.font = 'bold 12px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText(r, tx + tw / 2, 125);
    });

    // ── PLAYER PANEL (rows of actual roster) ─────────────
    ctx.fillStyle = "#0d1322";
    ctx.fillRect(cx - 280, 142, 560, 308);
    ctx.strokeStyle = "#2a3a5e";
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 280, 142, 560, 308);

    const roster = team.roster?.[tab] ?? [];
    const styles: (PlayerStyle | "Default")[] = ["Default", "Cannon Arm", "Scrambler", "Tank"];
    const styleColors: Record<string, string> = {
      "Default":     "#445566",
      "Cannon Arm":  "#4488ee",
      "Scrambler":   "#44ee88",
      "Tank":        "#ee6644",
    };
    const teamEdits = this.playerEdits[team.abbr]?.[tab] ?? {};

    if (roster.length === 0) {
      ctx.fillStyle = "#667";
      ctx.font = 'italic 12px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText(
        `No 2026 roster entries yet for ${tab} on the ${team.name}.`,
        cx, 220,
      );
      ctx.fillText(
        "Defaults apply during gameplay.",
        cx, 240,
      );
    } else {
      roster.slice(0, 5).forEach((rp, i) => {
        const ry = 158 + i * 56;
        // Player row background
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.025)" : "rgba(255,255,255,0.05)";
        ctx.fillRect(cx - 270, ry, 540, 50);
        // Jersey + name (left)
        ctx.fillStyle = team.secondary;
        ctx.font = 'bold 22px "Courier New",monospace';
        ctx.textAlign = "left";
        ctx.fillText(`#${rp.num}`, cx - 260, ry + 32);
        ctx.fillStyle = "#fff";
        ctx.font = 'bold 14px "Courier New",monospace';
        ctx.fillText(rp.name, cx - 200, ry + 22);
        ctx.fillStyle = "#778";
        ctx.font = '9px "Courier New",monospace';
        const dflt = rp.style ?? "Default";
        ctx.fillText(`Roster default: ${dflt}`, cx - 200, ry + 38);
        // Style buttons (right)
        const cur = teamEdits[rp.num] ?? rp.style ?? "Default";
        styles.forEach((st, j) => {
          const bw = 86, bx = cx + 0 + j * (bw + 4);
          const active = (st === "Default" && !teamEdits[rp.num]) || st === cur;
          ctx.fillStyle = active ? styleColors[st] : "#141924";
          ctx.fillRect(bx, ry + 8, bw, 34);
          ctx.strokeStyle = active ? styleColors[st] : "#2a3040";
          ctx.lineWidth = active ? 2 : 1;
          ctx.strokeRect(bx, ry + 8, bw, 34);
          ctx.fillStyle = active ? "#000" : "#aab";
          ctx.font = active ? 'bold 10px "Courier New",monospace' : '10px "Courier New",monospace';
          ctx.textAlign = "center";
          ctx.fillText(st === "Default" ? "DEFAULT" : st.toUpperCase().split(" ")[0], bx + bw / 2, ry + 29);
        });
      });
    }

    // ── ACTION BUTTONS at bottom (RESET ALL + BACK) ─────────────────
    ctx.fillStyle = "#2a1822";
    ctx.fillRect(cx + 90, CH - 58, 180, 38);
    ctx.strokeStyle = "#aa4466";
    ctx.lineWidth = 2;
    ctx.strokeRect(cx + 90, CH - 58, 180, 38);
    ctx.fillStyle = "#ee88aa";
    ctx.font = 'bold 12px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("✖ RESET TEAM", cx + 180, CH - 34);

    // Back button (left side)
    ctx.fillStyle = "#1a3060";
    ctx.fillRect(cx - 270, CH - 58, 180, 38);
    ctx.strokeStyle = "#4488ee";
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 270, CH - 58, 180, 38);
    ctx.fillStyle = "#fff";
    ctx.font = 'bold 13px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("◀  BACK", cx - 180, CH - 34);

  }

  // ─── COMMENTARY SCREEN ───────────────────────────────
  private rCommentary() {
    const ctx = this.ctx,
      s = this.state;
    const grad = ctx.createLinearGradient(0, 0, 0, CH);
    grad.addColorStop(0, "#050810");
    grad.addColorStop(1, "#0a1520");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CW, CH);
    // Network bar (ESPN-style)
    ctx.fillStyle = "#1a2840";
    ctx.fillRect(0, 0, CW, 48);
    ctx.fillStyle = "#cc2200";
    ctx.fillRect(0, 0, 6, 48);
    ctx.fillStyle = "#FFE500";
    ctx.font = 'bold 13px "Courier New",monospace';
    ctx.textAlign = "left";
    ctx.fillText("GRIDIRON BLITZ LIVE", 20, 20);
    ctx.fillStyle = "#88aacc";
    ctx.font = '10px "Courier New",monospace';
    ctx.fillText("NETWORK BROADCAST", 20, 38);
    ctx.fillStyle = "#2a4060";
    ctx.beginPath();
    ctx.arc(CW / 2, 140, 50, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFE500";
    ctx.font = "40px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🎙", CW / 2, 158);
    const lines = [
      "WELCOME TO GRIDIRON BLITZ!",
      `${s.homeTeam.city.toUpperCase()}  vs  ${s.awayTeam.city.toUpperCase()}`,
      `${s.difficulty}  ·  ${s.settings.weather}  ·  ${s.settings.timeOfDay}`,
      "COIN TOSS COMING UP...",
    ];
    for (let i = 0; i <= s.commentaryStep && i < lines.length; i++) {
      const alpha =
        i < s.commentaryStep ? 0.5 : Math.min(1, (s.phaseTimer % 1.4) * 3);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = i === 0 ? "#FFE500" : i === 1 ? "#ffffff" : "#88aacc";
      ctx.font =
        i === 0
          ? 'bold 20px "Courier New",monospace'
          : i === 1
          ? 'bold 22px "Courier New",monospace'
          : '13px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText(lines[i]!, CW / 2, 220 + i * 52);
    }
    ctx.globalAlpha = 1;
    const h = s.homeTeam, a = s.awayTeam;
    const userIsHome = s.controlledTeam === "home";
    const userIsAway = s.controlledTeam === "away";
    // Bottom team bars
    ctx.fillStyle = h.primary;
    ctx.fillRect(0, CH - 64, CW / 2, 64);
    ctx.fillStyle = h.secondary;
    ctx.fillRect(0, CH - 64, CW / 2, 4);
    ctx.fillStyle = a.primary;
    ctx.fillRect(CW / 2, CH - 64, CW / 2, 64);
    ctx.fillStyle = a.secondary;
    ctx.fillRect(CW / 2, CH - 64, CW / 2, 4);
    // Home team text
    ctx.fillStyle = h.textColor;
    ctx.font = 'bold 18px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText(h.city.toUpperCase(), CW / 4, CH - 36);
    ctx.font = 'bold 11px "Courier New",monospace';
    ctx.fillStyle = h.secondary;
    ctx.fillText(userIsHome ? "▶ YOU  •  HOME" : "HOME", CW / 4, CH - 18);
    // Away team text
    ctx.fillStyle = a.textColor;
    ctx.font = 'bold 18px "Courier New",monospace';
    ctx.fillText(a.city.toUpperCase(), (3 * CW) / 4, CH - 36);
    ctx.font = 'bold 11px "Courier New",monospace';
    ctx.fillStyle = a.secondary;
    ctx.fillText(userIsAway ? "▶ YOU  •  AWAY" : "AWAY", (3 * CW) / 4, CH - 18);
    ctx.fillStyle = "rgba(255,255,255,0.30)";
    ctx.font = '9px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("[SPACE / CLICK to skip]", CW / 2, CH - 70);
  }

  // ─── COIN TOSS ───────────────────────────────────────
  private rCoinToss() {
    const ctx = this.ctx, s = this.state;
    const grad = ctx.createLinearGradient(0, 0, 0, CH);
    grad.addColorStop(0, "#080c14");
    grad.addColorStop(1, "#101828");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CW, CH);

    ctx.fillStyle = "#FFE500";
    ctx.font = 'bold 28px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("COIN TOSS", CW / 2, 60);

    const t = s.phaseTimer;
    const cx2 = CW / 2, cy2 = 190;

    // ── Phase A: waiting for user to pick H/T ──────────────────────────
    if (!s.coinTossUserPick) {
      // Static coin
      ctx.fillStyle = "#c8a020";
      ctx.beginPath();
      ctx.ellipse(cx2, cy2, 48, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fff8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(cx2, cy2, 48, 32, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = 'bold 20px "Courier New",monospace';
      ctx.fillText("?", cx2, cy2 + 7);

      ctx.fillStyle = "#cce0ff";
      ctx.font = '16px "Courier New",monospace';
      ctx.fillText("Call it! Pick your side:", cx2, 272);

      // HEADS button
      const bty = 285, bh = 44;
      ctx.fillStyle = "#1a3a6a";
      (ctx as any).roundRect ? ctx.beginPath() : ctx.beginPath();
      ctx.roundRect(cx2 - 180, bty, 155, bh, 8);
      ctx.fill();
      ctx.strokeStyle = "#4488cc";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#88ccff";
      ctx.font = 'bold 17px "Courier New",monospace';
      ctx.fillText("HEADS", cx2 - 102, bty + 28);

      // TAILS button
      ctx.fillStyle = "#1a3a6a";
      ctx.beginPath();
      ctx.roundRect(cx2 + 25, bty, 155, bh, 8);
      ctx.fill();
      ctx.strokeStyle = "#4488cc";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#88ccff";
      ctx.font = 'bold 17px "Courier New",monospace';
      ctx.fillText("TAILS", cx2 + 102, bty + 28);
      return;
    }

    // ── Phase B/C/D: coin flipping ──────────────────────────────────────
    const ry = s.coinTossWinner ? 32 : Math.abs(Math.sin(t * 8)) * 32 + 4;
    const coinColor = s.coinTossWinner
      ? s.coinTossWinner === "home" ? s.homeTeam.primary : s.awayTeam.primary
      : "#c8a020";
    ctx.fillStyle = coinColor;
    ctx.beginPath();
    ctx.ellipse(cx2, cy2, 48, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cx2, cy2, 48, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (!s.coinTossWinner || ry > 10) {
      ctx.fillStyle = "#fff";
      ctx.font = 'bold 18px "Courier New",monospace';
      ctx.fillText("?", cx2, cy2 + 7);
    }

    ctx.fillStyle = "#8899aa";
    ctx.font = '13px "Courier New",monospace';
    ctx.fillText(`You called: ${s.coinTossUserPick.toUpperCase()}`, cx2, 242);

    if (!s.coinTossWinner) return;

    const userWon = s.coinTossWinner === s.controlledTeam;
    const winner = s.coinTossWinner === "home" ? s.homeTeam : s.awayTeam;
    const a = Math.min(1, (t - 1.2) * 2);
    ctx.globalAlpha = a;

    ctx.fillStyle = userWon ? "#FFE500" : winner.secondary;
    ctx.font = 'bold 20px "Courier New",monospace';
    ctx.fillText(
      userWon ? "🏆 YOU WIN THE TOSS!" : `${winner.name.toUpperCase()} WINS THE TOSS!`,
      cx2, 275
    );

    if (userWon && !s.coinTossElect) {
      // ── Phase C: user picks receive or kick ───────────────────────────
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#cce0ff";
      ctx.font = '14px "Courier New",monospace';
      ctx.fillText("Your choice:", cx2, 308);

      const bty = 320, bh = 44;
      // RECEIVE
      ctx.fillStyle = "#1a4a2a";
      ctx.beginPath();
      ctx.roundRect(cx2 - 185, bty, 158, bh, 8);
      ctx.fill();
      ctx.strokeStyle = "#44cc88";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#88ffcc";
      ctx.font = 'bold 15px "Courier New",monospace';
      ctx.fillText("RECEIVE", cx2 - 107, bty + 28);

      // KICK
      ctx.fillStyle = "#4a1a1a";
      ctx.beginPath();
      ctx.roundRect(cx2 + 27, bty, 158, bh, 8);
      ctx.fill();
      ctx.strokeStyle = "#cc4444";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#ffcccc";
      ctx.font = 'bold 15px "Courier New",monospace';
      ctx.fillText("KICK", cx2 + 107, bty + 28);
    } else if (s.coinTossElect) {
      // ── Phase D: summary ─────────────────────────────────────────────
      const receiver = s.possession === "home" ? s.homeTeam : s.awayTeam;
      const kicker2 = s.kickingTeam === "home" ? s.homeTeam : s.awayTeam;
      ctx.fillStyle = "#cce0ff";
      ctx.font = '14px "Courier New",monospace';
      ctx.fillText(`${receiver.name} receives · ${kicker2.name} kicks`, cx2, 312);
      ctx.fillStyle = "#00ddff";
      ctx.font = 'bold 12px "Courier New",monospace';
      const ctrl = s.controlledTeam === "home" ? s.homeTeam : s.awayTeam;
      ctx.fillText(`YOU CONTROL: ${ctrl.name.toUpperCase()}`, cx2, 340);
      ctx.globalAlpha = 0.5 + Math.sin(t * 4) * 0.25;
      ctx.fillStyle = "#FFE500";
      ctx.font = '11px "Courier New",monospace';
      ctx.fillText("[SPACE / CLICK] to continue to KICKOFF", cx2, 395);
    } else {
      // ── CPU won — auto-elects receive ────────────────────────────────
      const receiver = s.possession === "home" ? s.homeTeam : s.awayTeam;
      const kicker2 = s.kickingTeam === "home" ? s.homeTeam : s.awayTeam;
      ctx.fillStyle = "#cce0ff";
      ctx.font = '14px "Courier New",monospace';
      ctx.fillText("They elect to RECEIVE", cx2, 308);
      ctx.fillStyle = "#aaa";
      ctx.font = '13px "Courier New",monospace';
      ctx.fillText(`${receiver.name} receives · ${kicker2.name} kicks`, cx2, 335);
      ctx.fillStyle = "#00ddff";
      ctx.font = 'bold 12px "Courier New",monospace';
      const ctrl = s.controlledTeam === "home" ? s.homeTeam : s.awayTeam;
      ctx.fillText(`YOU CONTROL: ${ctrl.name.toUpperCase()}`, cx2, 362);
      ctx.globalAlpha = 0.5 + Math.sin(t * 4) * 0.25;
      ctx.fillStyle = "#FFE500";
      ctx.font = '11px "Courier New",monospace';
      ctx.fillText("[SPACE / CLICK] to continue to KICKOFF", cx2, 415);
    }
    ctx.globalAlpha = 1;
  }

  // ─── PHASE: HUDDLE ───────────────────────────────────
  private rHuddle() {
    const ctx = this.ctx, s = this.state;
    const t = s.phaseTimer;
    const play = s.selectedPlay;

    // Bottom banner gradient
    const grad = ctx.createLinearGradient(0, CH - 130, 0, CH);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, "rgba(0,0,20,0.90)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, CH - 130, CW, 130);

    // Play name
    if (play) {
      ctx.fillStyle = "#FFE500";
      ctx.font = 'bold 22px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText(play.name.toUpperCase(), CW / 2, CH - 75);
      ctx.fillStyle = "#88aacc";
      ctx.font = '12px "Courier New",monospace';
      ctx.fillText(play.isRun ? "■ RUN PLAY" : "● PASS PLAY", CW / 2, CH - 55);
    }

    // Skip hint (fades in)
    const alpha = Math.min(1, t * 4);
    ctx.globalAlpha = alpha * (0.45 + Math.sin(t * 5) * 0.2);
    ctx.fillStyle = "#aabbdd";
    ctx.font = '11px "Courier New",monospace';
    ctx.fillText("[SPACE] to snap", CW / 2, CH - 22);
    ctx.globalAlpha = 1;

    // HUDDLE indicator top-left (blinks)
    if (Math.sin(t * 7) > 0) {
      ctx.fillStyle = "#FFE500";
      ctx.font = 'bold 13px "Courier New",monospace';
      ctx.textAlign = "left";
      ctx.fillText("● HUDDLE", 18, 38);
    }
    ctx.textAlign = "center";
  }

  // ─── KICK METER ──────────────────────────────────────
  private doKickMeter(dt: number) {
    const s = this.state;
    s.phaseTimer += dt;
    if (s.kickMeterPhase === 0) {
      // Phase 0: needle oscillates left-right (accuracy)
      this.kickMeterNeedle += this.kickMeterDir * 220 * dt;
      if (this.kickMeterNeedle >= 100) {
        this.kickMeterNeedle = 100;
        this.kickMeterDir = -1;
      }
      if (this.kickMeterNeedle <= 0) {
        this.kickMeterNeedle = 0;
        this.kickMeterDir = 1;
      }
    } else if (s.kickMeterPhase === 1) {
      // Phase 1: power bar fills up
      this.kickMeterFill = Math.min(100, this.kickMeterFill + 120 * dt);
    } else if (s.kickMeterPhase === 2) {
      // Phase 2: resolved — wait then process
      if (s.phaseTimer > 0.8) {
        if (s.kickMeterType === "punt")
          this.processPunt(s.kickMeterAccuracy, s.kickMeterPower);
        else this.processFG(s.kickMeterAccuracy, s.kickMeterPower);
      }
    }
  }

  private handleKickMeterTap() {
    const s = this.state;
    if (s.kickMeterPhase === 0) {
      // First tap: lock accuracy
      s.kickMeterAccuracy = this.kickMeterNeedle;
      s.kickMeterPhase = 1;
      this.kickMeterFill = 0;
    } else if (s.kickMeterPhase === 1) {
      // Second tap: lock power
      s.kickMeterPower = this.kickMeterFill;
      s.kickMeterPhase = 2;
      s.phaseTimer = 0;
    }
  }

  private processPunt(accuracy: number, power: number) {
    const s = this.state;
    // Accuracy penalty: ±20 yd swing from center
    const windEffect =
      s.settings.weather === "Snow"
        ? rnd(-8, 8)
        : s.settings.weather === "Rain"
          ? rnd(-5, 5)
          : 0;
    const accOffset = ((accuracy - 50) / 50) * 20 + windEffect; // -20..+20 yards off-center
    const distance = Math.round(25 + (power / 100) * 35 + accOffset); // 25–60 yds
    // Flip possession
    const punterTeam = s.possession;
    this.switchPossession();
    s.fieldPosition = clamp(s.fieldPosition + distance, 5, 95);
    s.down = 1;
    s.distance = 10;
    s.firstDownMarker = Math.min(100, s.fieldPosition + 10);
    const goodBad =
      Math.abs(accOffset) < 5
        ? "Perfect punt!"
        : Math.abs(accOffset) < 12
          ? "Good punt."
          : "Shanked!";
    s.resultText = `⬆ PUNT — ${distance} yds · ${goodBad}`;
    s.phase = "result";
    s.phaseTimer = 0;
    this.players = [];
    this.showCommentary(
      `${punterTeam === "home" ? s.homeTeam.name : s.awayTeam.name} punts ${distance} yards.`,
    );
  }

  private processFG(accuracy: number, power: number) {
    const s = this.state;
    const isDenver =
      s.homeTeam.city === "Denver" || s.awayTeam.city === "Denver";
    const isThinAir = s.settings.weather === "Thin Air";
    const altBonus = isDenver || isThinAir ? 10 : 0; // +10% kick distance at Mile High
    const ydLine = 100 - s.fieldPosition;
    const fgDist = ydLine + 17; // end zone + uprights
    const maxRange = Math.round(57 * (1 + altBonus / 100)); // base 57yd, +10% at altitude
    const windEffect =
      s.settings.weather === "Snow"
        ? rnd(-12, 0)
        : s.settings.weather === "Rain"
          ? rnd(-6, 0)
          : isThinAir
            ? rnd(0, 4)
            : 0;
    const centerScore = (accuracy - 50) / 50; // -1..+1
    const powerOk = power >= (fgDist / maxRange) * 80;
    const isGood = powerOk && Math.abs(centerScore) < 0.65 + windEffect / 100;
    if (isGood) {
      if (s.possession === "home") s.homeScore += 3;
      else s.awayScore += 3;
      this.spawnParts(CW / 2, CH / 2, 40, "#FFD700", "confetti");
      this.spawnParts(CW / 2, CH / 2, 20, "#44ff88", "star");
      this.camera.shakeMag = 8;
      s.resultText = `✅ FIELD GOAL — ${fgDist} yds — GOOD! +3 pts`;
      this.showCommentary("Field goal is GOOD!");
    } else {
      s.resultText = `❌ FIELD GOAL — ${fgDist} yds — NO GOOD!  ${!powerOk ? "Too short!" : "Off target!"}`;
      this.switchPossession();
      this.showCommentary("Field goal attempt — no good!");
    }
    this.switchPossession();
    s.kickingTeam = s.possession === "home" ? "away" : "home";
    s.fieldPosition = 20;
    s.down = 1;
    s.distance = 10;
    s.firstDownMarker = 30;
    s.phase = "kickoff";
    s.phaseTimer = 0;
    this.players = [];
  }

  private doCPUPunt() {
    const s = this.state;
    const punterTeam = s.possession;
    this.switchPossession();
    const distance = rnd(30, 50);
    s.fieldPosition = clamp(s.fieldPosition + distance, 5, 95);
    s.down = 1;
    s.distance = 10;
    s.firstDownMarker = Math.min(100, s.fieldPosition + 10);
    s.resultText = `⬆ CPU PUNTS — ${distance} yds`;
    s.phase = "result";
    s.phaseTimer = 0;
    this.players = [];
    this.showCommentary(
      `${punterTeam === "home" ? s.homeTeam.name : s.awayTeam.name} punts ${distance} yards.`,
    );
  }

  private doCPUFG() {
    const s = this.state;
    const isDenver =
      s.homeTeam.city === "Denver" || s.awayTeam.city === "Denver";
    const isThinAir = s.settings.weather === "Thin Air";
    const ydLine = 100 - s.fieldPosition;
    const maxRange = isDenver || isThinAir ? 63 : 57;
    const pctChance = 1 - (ydLine / maxRange) * 0.6; // higher chance close in
    const isGood = Math.random() < clamp(pctChance, 0.2, 0.95);
    if (isGood) {
      if (s.possession === "home") s.homeScore += 3;
      else s.awayScore += 3;
      s.resultText = "✅ CPU FIELD GOAL — GOOD! +3 pts";
      this.showCommentary("CPU field goal is GOOD!");
    } else {
      s.resultText = "❌ CPU FIELD GOAL — NO GOOD!";
      this.showCommentary("CPU field goal attempt — no good!");
    }
    this.switchPossession();
    s.kickingTeam = s.possession === "home" ? "away" : "home";
    s.fieldPosition = 20;
    s.down = 1;
    s.distance = 10;
    s.firstDownMarker = 30;
    s.phase = "kickoff";
    s.phaseTimer = 0;
    this.players = [];
  }

  // Smart CPU play selection — uses Down, Distance, Quarter, and OC style
  private selectCPUPlay(): (typeof PLAYS)[0] {
    const s = this.state;
    // Anti-repetition picker: prefer something we haven't called in the
    // last 3 plays, but fall back to the raw pool if the filter would
    // leave nothing playable. Records the chosen play before returning.
    const chooseUnique = (pool: typeof PLAYS): (typeof PLAYS)[0] => {
      const fresh = pool.filter(p => !this._cpuRecentPlays.includes(p.id));
      const eff = fresh.length >= Math.min(2, pool.length) ? fresh : pool;
      const pick = eff[Math.floor(Math.random() * eff.length)] ?? pool[0]!;
      this._cpuRecentPlays.push(pick.id);
      if (this._cpuRecentPlays.length > 3) this._cpuRecentPlays.shift();
      return pick;
    };
    const behind =
      s.possession === "home"
        ? s.homeScore - s.awayScore
        : s.awayScore - s.homeScore;
    const isFourthQ = s.quarter >= 4;
    const isLateGame = isFourthQ && s.timeRemaining < 120;
    const desperate = behind <= -7 && isLateGame;
    const needsScore = behind < 0 && isLateGame;
    const protectingLead = behind > 0 && isFourthQ; // run clock
    const goalLine = s.fieldPosition >= 85;
    const shortYardage = s.distance <= 2;
    const passes = PLAYS.filter((p) => !p.isRun);
    const runs = PLAYS.filter((p) => p.isRun);

    // OC style for the team in possession (drives pass/run mix + depth)
    const offTeam = s.possession === "home" ? s.homeTeam : s.awayTeam;
    const oCoach = ROSTER_DB_2026[offTeam.abbr]?.coaching;
    let ocStyle = oCoach?.off ?? "Balanced";
    // Staff Identity override: when the offensive team is the user's franchise
    // team, the user's custom philosophy supersedes the ROSTER_DB_2026 default.
    // Maps the StaffProfile philosophy enum onto the existing OffensiveStyle
    // union so the rest of the play-call logic doesn't need to change.
    const fr = s.franchise;
    if (fr?.staffProfile && offTeam.abbr === TEAMS[fr.userTeamIdx]?.abbr) {
      const philoMap: Record<string, typeof ocStyle> = {
        air_raid: "Air Raid",
        west_coast: "West Coast",
        pro_style: "Balanced",
        run_heavy: "Run Heavy",
        spread_option: "RPO-focused",
        innovative: "Vertical Attack",
      };
      ocStyle = philoMap[fr.staffProfile.philosophy.off] ?? ocStyle;
    }
    const deepPasses = passes.filter((p) => p.category === "deep_pass");
    const shortPasses = passes.filter((p) => p.category === "short_pass");
    const insideRuns = runs.filter((p) => p.category === "run_inside");
    const outsideRuns = runs.filter((p) => p.category === "run_outside");

    if (goalLine && shortYardage) {
      const powerRuns = ["hb_dive", "counter", "option", "power"];
      const pool = PLAYS.filter((p) => powerRuns.includes(p.id));
      return chooseUnique(pool.length ? pool : runs);
    }
    // Q4 desperation: Hail Mary on 4th & long deep / late
    if (
      desperate &&
      s.down === 4 &&
      (s.distance >= 12 || s.fieldPosition > 60)
    ) {
      return PLAYS.find((p) => p.id === "hail_mary") ?? passes[0];
    }
    // Q4 protecting lead: clock-killing runs (Run Heavy coaches lean even harder)
    if (protectingLead && s.down <= 2) {
      const clockRuns = PLAYS.filter((p) =>
        ["hb_dive", "stretch", "counter", "power", "inside_zone"].includes(p.id),
      );
      return chooseUnique(clockRuns.length ? clockRuns : runs);
    }
    // 3rd/4th & long → pass (style still biases short vs deep)
    if (s.down >= 3 && s.distance >= 7) {
      const longPool =
        ocStyle === "Vertical Attack" && deepPasses.length
          ? [...deepPasses, ...deepPasses, ...passes]
          : ocStyle === "West Coast" && shortPasses.length
            ? [...shortPasses, ...shortPasses, ...passes]
            : passes;
      return chooseUnique(longPool);
    }
    // Need score with time pressure → pass-heavy
    if (needsScore) {
      return chooseUnique([...passes, ...passes, ...runs]);
    }
    // ── Balanced early-down call, weighted by OC style ──
    // Build a pool by repeating buckets per style. Higher repeat = higher pick odds.
    let pool: typeof PLAYS = [];
    switch (ocStyle) {
      case "Air Raid":
        pool = [...shortPasses, ...shortPasses, ...shortPasses, ...deepPasses, ...deepPasses, ...passes, ...runs];
        break;
      case "Vertical Attack":
        pool = [...deepPasses, ...deepPasses, ...deepPasses, ...shortPasses, ...passes, ...runs, ...runs];
        break;
      case "West Coast":
        pool = [...shortPasses, ...shortPasses, ...shortPasses, ...runs, ...runs, ...passes];
        break;
      case "Run Heavy":
        pool = [...insideRuns, ...insideRuns, ...insideRuns, ...outsideRuns, ...outsideRuns, ...runs, ...passes];
        break;
      case "RPO-focused": {
        const rpo = PLAYS.filter((p) => p.id === "rpo");
        pool = [...rpo, ...rpo, ...shortPasses, ...runs, ...runs, ...passes];
        break;
      }
      case "Balanced":
      default:
        pool = [...runs, ...runs, ...passes, ...passes];
        break;
    }
    if (!pool.length) pool = [...runs, ...passes];
    return chooseUnique(pool);
  }

  // Switch user-controlled defender (Tab key) — picks defender CLOSEST TO BALL
  private switchDefender() {
    const defs = this.players.filter((p) => !p.isOffense && !p.isTackled);
    if (defs.length === 0) return;
    const cur = defs.find((p) => p.isUserControlled);
    if (cur) cur.isUserControlled = false;
    // Find defender closest to the ball
    const bx = this.ball.x,
      by = this.ball.y;
    let best = defs[0],
      bestD = Infinity;
    for (const d of defs) {
      if (d === cur) continue; // prefer NOT re-picking current
      const dd = (d.x - bx) * (d.x - bx) + (d.y - by) * (d.y - by);
      if (dd < bestD) {
        bestD = dd;
        best = d;
      }
    }
    best.isUserControlled = true;
    this.spawnParts(best.x, best.y, 5, "#00ddff", "hit");
  }

  // Penalty check: called at end of play
  // Trigger the nearest ref to throw a yellow flag — visual cue for penalties
  private throwFlagFromNearestRef() {
    const carrier = this.players.find((p) => p.isCarrier);
    const tx = carrier?.x ?? FW / 2;
    const ty = carrier?.y ?? FH / 2;
    if (this.refs.length === 0) this.spawnRefs();
    let best = this.refs[0], bestD = 1e9;
    for (const r of this.refs) {
      const d = (r.x - tx) ** 2 + (r.y - ty) ** 2;
      if (d < bestD) { bestD = d; best = r; }
    }
    if (best) {
      best.flagT = 1.4;
      best.flagX = best.x;
      best.flagY = best.y;
      best.flagAng = 0;
    }
  }

  private checkPenalty(gainYds: number): string | null {
    const s = this.state;
    // Holding: random low chance when OL was engaged and gain was big
    if (this.hadEngagedBlock && gainYds >= 15 && Math.random() < 0.06) {
      // Holding on offense: 10 yd penalty
      s.fieldPosition = clamp(s.fieldPosition - 10, 5, 95);
      s.distance += 10;
      return "HOLDING — Offense — 10 yds";
    }
    // Pass Interference: random chance when pass was batted/incomplete in certain range
    if (!s.selectedPlay?.isRun && gainYds < 0 && Math.random() < 0.05) {
      // DPI: spot of foul / automatic first down
      s.down = 1;
      s.distance = 10;
      s.firstDownMarker = Math.min(100, s.fieldPosition + 10); this._signalRefs('first_down', 1.6);
      return "PASS INTERFERENCE — Defense — Auto 1st Down";
    }
    return null;
  }

  // ─── KICK METER RENDER ───────────────────────────────
  private rKickMeter() {
    const ctx = this.ctx,
      s = this.state,
      cx = CW / 2,
      cy = CH / 2;
    ctx.fillStyle = "rgba(0,0,0,0.92)";
    ctx.fillRect(0, 0, CW, CH);
    const isType = s.kickMeterType === "punt" ? "PUNT" : "FIELD GOAL";
    const isDenver =
      s.homeTeam.city === "Denver" || s.awayTeam.city === "Denver";
    const isThinAir = s.settings.weather === "Thin Air";
    const altBoost = isDenver || isThinAir;
    const dist = Math.round(100 - s.fieldPosition) + 17;
    // Wind shake offset: applied only on FG with weather (Snow/Rain/Thin Air)
    const windActive =
      s.kickMeterType === "fg" &&
      (s.settings.weather === "Snow" ||
        s.settings.weather === "Rain" ||
        isThinAir);
    const shakeMag =
      s.settings.weather === "Snow"
        ? 5
        : s.settings.weather === "Rain"
          ? 3
          : isThinAir
            ? 2
            : 0;
    const shakeX = windActive
      ? Math.sin(this.sidelineAnimT * 14) * shakeMag +
        Math.cos(this.sidelineAnimT * 9.3) * shakeMag * 0.6
      : 0;
    const shakeY = windActive
      ? Math.cos(this.sidelineAnimT * 11) * shakeMag * 0.5
      : 0;
    ctx.fillStyle = "#FFE500";
    ctx.font = 'bold 24px "Courier New",monospace';
    ctx.textAlign = "center";
    const altLabel = isThinAir
      ? " (THIN AIR +10%)"
      : isDenver
        ? " (MILE HIGH +10%)"
        : "";
    ctx.fillText(
      `${isType}${s.kickMeterType === "fg" ? ` — ${dist} yds` : ""}${altBoost ? altLabel : ""}`,
      cx,
      cy - 120,
    );
    if (windActive) {
      ctx.fillStyle = "#88ccff";
      ctx.font = '10px "Courier New",monospace';
      ctx.fillText(
        `💨 ${s.settings.weather === "Snow" ? "BLIZZARD" : s.settings.weather === "Rain" ? "RAIN" : "CROSSWIND"} — meter is shaking`,
        cx,
        cy - 100,
      );
    }

    const METERW = 380,
      METERH = 44;
    const mx = cx - METERW / 2 + shakeX,
      my = cy - 50 + shakeY;
    // Accuracy meter (phase 0)
    ctx.fillStyle = "#1a1a2a";
    ctx.fillRect(mx, my, METERW, METERH);
    ctx.strokeStyle = "#334";
    ctx.lineWidth = 2;
    ctx.strokeRect(mx, my, METERW, METERH);
    // Green center zone
    const cz = METERW * 0.28;
    ctx.fillStyle = "rgba(0,200,80,0.22)";
    ctx.fillRect(cx - cz / 2, my, cz, METERH);
    ctx.fillStyle = "rgba(255,200,0,0.12)";
    ctx.fillRect(cx - cz * 1.1, my, cz * 0.35, METERH);
    ctx.fillRect(cx + cz / 2 + cz * 0.45, my, cz * 0.35, METERH);
    // Needle
    const nx = mx + (this.kickMeterNeedle / 100) * METERW;
    ctx.fillStyle = s.kickMeterPhase > 0 ? "rgba(255,255,255,0.3)" : "#fff";
    ctx.fillRect(nx - 3, my - 5, 6, METERH + 10);
    if (s.kickMeterPhase > 0) {
      ctx.fillStyle = "#44ff88";
      ctx.beginPath();
      ctx.arc(
        mx + (s.kickMeterAccuracy / 100) * METERW,
        my + METERH / 2,
        8,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.fillStyle = "#aaa";
    ctx.font = '11px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("◀  ACCURACY  ▶", cx, my - 12);

    // Power meter (phase 1+)
    if (s.kickMeterPhase >= 1) {
      const py = my + METERH + 22;
      ctx.fillStyle = "#1a1a2a";
      ctx.fillRect(mx, py, METERW, METERH);
      ctx.strokeStyle = "#334";
      ctx.lineWidth = 2;
      ctx.strokeRect(mx, py, METERW, METERH);
      const pct = s.kickMeterPhase >= 2 ? s.kickMeterPower : this.kickMeterFill;
      const pcol = pct > 85 ? "#ff4444" : pct > 60 ? "#ffcc00" : "#44aa44";
      ctx.fillStyle = pcol;
      ctx.fillRect(mx, py, (pct / 100) * METERW, METERH);
      ctx.fillStyle = "#fff";
      ctx.font = '11px "Courier New",monospace';
      ctx.fillText(`POWER: ${Math.round(pct)}%`, cx, py - 12);
    }

    // Instructions
    const instructions =
      s.kickMeterPhase === 0
        ? "[CLICK / SPACE] — Set Accuracy"
        : s.kickMeterPhase === 1
          ? "[CLICK / SPACE] — Set Power"
          : "Kicking...";
    ctx.fillStyle = s.kickMeterPhase < 2 ? "#FFE500" : "#aaa";
    ctx.font = 'bold 13px "Courier New",monospace';
    ctx.fillText(instructions, cx, cy + 90);

    // Yellow flag indicator if active
    if (s.penaltyFlag) {
      ctx.fillStyle = "#ffcc00";
      ctx.font = 'bold 14px "Courier New",monospace';
      ctx.fillText("🟡 PENALTY FLAG ON THE PLAY", cx, cy + 115);
    }
  }

  // ─── SIDELINE REACTIONS ──────────────────────────────
  // ─── BROADCAST PRESENTATION HELPERS ─────────────────────
  // Denser crowd along the upper & lower sidelines. Drawn in WORLD
  // coordinates so it scales with the camera zoom. Each dot is a fan
  // and a small "towel" line that waves on a sine.
  private drawCrowd() {
    const ctx = this.ctx;
    const t = this.sidelineAnimT;
    const fanCount = 60;
    const palette = [
      "#ffd24a", "#5cd8ff", "#ff7a7a", "#9affb0",
      "#c79bff", "#ffb04a", "#ffffff", "#7fc8ff",
    ];
    for (let i = 0; i < fanCount; i++) {
      const fx = 8 + (i / (fanCount - 1)) * (FW - 16);
      const wave = Math.sin(t * 5 + i * 0.7) * 3;
      const col = palette[i % palette.length];
      // Top stand
      ctx.fillStyle = col;
      ctx.fillRect(fx - 1.5, 8 + wave, 3, 4);
      ctx.strokeStyle = i % 2 === 0 ? "#fff" : "#ffe0a0";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(fx, 8 + wave);
      ctx.lineTo(fx + Math.sin(t * 7 + i) * 4, 2 + wave);
      ctx.stroke();
      // Bottom stand
      ctx.fillStyle = col;
      ctx.fillRect(fx - 1.5, FH - 14 - wave, 3, 4);
      ctx.beginPath();
      ctx.moveTo(fx, FH - 10 - wave);
      ctx.lineTo(fx + Math.sin(t * 7 + i + 1) * 4, FH - 4 - wave);
      ctx.stroke();
    }
  }

  // ─── STAT TRACKING HELPERS ──────────────────────────────
  private addStat(p: Player, key: keyof PlayerStatLine, val: number) {
    if (val === 0 && key !== "passAtt") return;
    const s = this.state;
    // Determine which TEAM this player belongs to (carrier may flip on INT)
    const teamSide: 'home' | 'away' =
      p.isOffense
        ? s.possession
        : s.possession === "home" ? "away" : "home";
    const k = `${teamSide}|${p.number}|${p.role}`;
    let line = s.gameStats[k];
    if (!line) {
      line = {
        team: teamSide, role: p.role, name: p.name, num: p.number,
        passAtt: 0, passComp: 0, passYds: 0, passTD: 0, passInt: 0,
        rushAtt: 0, rushYds: 0, rushTD: 0,
        rec: 0, recYds: 0, recTD: 0,
        tackles: 0, sacks: 0, ints: 0,
      };
      s.gameStats[k] = line;
    }
    (line as unknown as Record<string, number>)[key as string] =
      ((line as unknown as Record<string, number>)[key as string] ?? 0) + val;
  }

  // ─── PRIMETIME BROADCAST INTRO ─────────────────────────
  // 4-scene state machine before the existing tunnel intro.
  // Scene 0: stadium exterior · 1: title card · 2: matchup card · 3: spotlights
  // ─────────────────────────────────────────────────────────────────────────
  //  STADIUM SYSTEM — init / wear / lighting / crowd helpers
  //  Pure orchestration: all logic lives in src/game/world/*.
  // ─────────────────────────────────────────────────────────────────────────

  /** Set up stadium, atmosphere, attendance, field wear at the start of a game. */
  private _initWorldForGame(): void {
    const s = this.state;
    const stad = getProStadiumByAbbr(s.homeTeam.abbr);
    s.stadium = stad;
    // Roof state default — open, but auto-close retractable in bad weather
    if (stad.roofType === 'retractable') {
      s.roofState = (s.settings.weather === 'Rain' || s.settings.weather === 'Snow') ? 'closed' : 'open';
    } else {
      s.roofState = stad.roofType === 'closed' ? 'closed' : 'open';
    }
    // Closed roof = no wind (indoor)
    if (s.roofState === 'closed') s.windX = 0;
    // Atmosphere
    const fr = s.franchise;
    const homeRecord01 = fr ? this._homeWinRate01(fr, s.homeTeam.abbr) : 0.5;
    const isPlayoffs = !!(fr && (fr as { phase?: string }).phase?.toString().includes('playoff'));
    const isPrimetime = (s.settings.timeOfDay === 'Night');
    const wxWorld: WeatherCond = s.settings.weather as WeatherCond; // engine Weather is a subset
    const rivalry = this._isRival(s.homeTeam.abbr, s.awayTeam.abbr) ? 0.7 : 0;
    s.atmosphere = resolveGameDayAtmosphere({
      base: stad.atmosphere, rivalry, bigGame: isPlayoffs,
      weather: wxWorld, homeRecord01, primetime: isPrimetime,
    });
    s.attendance = computeAttendance({
      stadium: stad, homeWinRate01: homeRecord01, rivalry,
      weather: wxWorld, bigGame: isPlayoffs, primetime: isPrimetime,
    });
    // Practice mode → empty stadium, no atmosphere boost
    if (s.practiceMode) {
      s.attendance = 0.05;
      s.atmosphere = { ...s.atmosphere, noiseLevel: 10, intensity: 8, homeBoost: 0 };
    }
    // Field wear: fresh grid + bake natural high-traffic patterns
    s.fieldWear = createWearGrid(stad.surface);
    applyNaturalWearPattern(s.fieldWear, 0.08);
    s.crowdSeed = (Math.random() * 0xffffffff) | 0;
  }

  /** Divisional rivalry lookup (used for atmosphere boost). */
  private _isRival(a: string, b: string): boolean {
    const RIVALS: Record<string, string[]> = {
      BUF: ['MIA','NEP','NYJ'], MIA: ['BUF','NEP','NYJ'], NEP: ['BUF','MIA','NYJ'], NYJ: ['BUF','MIA','NEP'],
      BAL: ['CIN','CLE','PIT'], CIN: ['BAL','CLE','PIT'], CLE: ['BAL','CIN','PIT'], PIT: ['BAL','CIN','CLE'],
      HOU: ['IND','JAX','TEN'], IND: ['HOU','JAX','TEN'], JAX: ['HOU','IND','TEN'], TEN: ['HOU','IND','JAX'],
      DEN: ['KCC','LVR','LAC'], KCC: ['DEN','LVR','LAC'], LVR: ['DEN','KCC','LAC'], LAC: ['DEN','KCC','LVR'],
      DAL: ['NYG','PHI','WAS'], NYG: ['DAL','PHI','WAS'], PHI: ['DAL','NYG','WAS'], WAS: ['DAL','NYG','PHI'],
      CHI: ['DET','GB','MIN'],  DET: ['CHI','GB','MIN'],  GB:  ['CHI','DET','MIN'], MIN: ['CHI','DET','GB'],
      ATL: ['CAR','NO','TB'],   CAR: ['ATL','NO','TB'],   NO:  ['ATL','CAR','TB'],  TB:  ['ATL','CAR','NO'],
      ARI: ['LAR','SF','SEA'],  LAR: ['ARI','SF','SEA'],  SF:  ['ARI','LAR','SEA'], SEA: ['ARI','LAR','SF'],
    };
    return (RIVALS[a] ?? []).includes(b);
  }

  /** Pull a 0..1 win rate for a team out of franchise standings (defensively typed). */
  private _homeWinRate01(fr: unknown, abbr: string): number {
    try {
      const stand = (fr as { standings?: Array<{ abbr: string; w: number; l: number; t?: number }> })?.standings ?? [];
      const row = stand.find(r => r.abbr === abbr);
      if (!row) return 0.5;
      const g = (row.w ?? 0) + (row.l ?? 0) + (row.t ?? 0);
      if (g <= 0) return 0.5;
      return ((row.w ?? 0) + (row.t ?? 0) * 0.5) / g;
    } catch { return 0.5; }
  }

  /** Drop a wear splat at the end-of-play carrier position. Called from endPlay. */
  private _registerWorldWear(): void {
    const s = this.state;
    if (!s.fieldWear) return;
    const carrier = this.players.find(p => p.isCarrier) ?? null;
    const tx = carrier?.x ?? this.ball.x;
    const ty = carrier?.y ?? this.ball.y;
    const fx = (tx - PF_X0) / (PF_X1 - PF_X0);
    const fy = (ty - 22) / (FH - 44);
    if (fx < 0 || fx > 1 || fy < 0 || fy > 1) return;
    const isPass = !!(s.selectedPlay && !s.selectedPlay.isRun);
    const isSack = isPass && carrier?.role === 'QB';
    const kind: 'run' | 'pass' | 'sack' | 'tackle' =
      isSack ? 'sack' : isPass ? 'pass' : 'run';
    registerPlayWear(s.fieldWear, fx, fy, kind, s.settings.weather as WeatherCond);
  }

  /** Tint each wear cell over the field — drawn between rField and rPlayers (camera-space). */
  private _renderWearOverlay(): void {
    const s = this.state, ctx = this.ctx;
    const fw = s.fieldWear;
    if (!fw) return;
    const x0 = PF_X0, y0 = 22, x1 = PF_X1, y1 = FH - 22;
    const cellW = (x1 - x0) / fw.cols;
    const cellH = (y1 - y0) / fw.rows;
    const isTurf = fw.surface === 'turf';
    for (let y = 0; y < fw.rows; y++) {
      for (let x = 0; x < fw.cols; x++) {
        const w = fw.cells[y * fw.cols + x] ?? 0;
        if (w < 0.05) continue;
        const a = Math.min(0.55, w * 0.7);
        if (isTurf) {
          ctx.fillStyle = `rgba(35,55,28,${a.toFixed(3)})`;
        } else if (w < 0.35) {
          ctx.fillStyle = `rgba(140,110,60,${a.toFixed(3)})`;
        } else if (w < 0.7) {
          ctx.fillStyle = `rgba(120,85,45,${a.toFixed(3)})`;
        } else {
          ctx.fillStyle = `rgba(95,65,35,${a.toFixed(3)})`;
        }
        ctx.fillRect(x0 + x * cellW, y0 + y * cellH, cellW + 0.5, cellH + 0.5);
      }
    }
  }

  /** Final lighting tint — drawn AFTER ctx.restore so it composites over the whole scene. */
  private _renderLightingOverlay(): void {
    const s = this.state, ctx = this.ctx;
    if (!s.stadium) return;
    // Recompute lighting each frame so weather/roof toggles update live
    const tod = timeOfDayFromSetting(s.settings.timeOfDay);
    const wx: WeatherCond = s.settings.weather as WeatherCond;
    s.lighting = computeLighting(tod, s.roofState, wx, s.stadium);
    const L = s.lighting;
    ctx.save();
    if (L.ambient < 1.0) {
      ctx.fillStyle = `rgba(0,0,0,${((1 - L.ambient) * 0.55).toFixed(3)})`;
      ctx.fillRect(0, 0, CW, CH);
    }
    ctx.fillStyle = L.tint;
    ctx.fillRect(0, 0, CW, CH);
    ctx.restore();
  }

  /** Stylized crowd bands above + below the field (screen-space, retro pixel speckle). */
  private _renderCrowdBandsScreen(): void {
    const s = this.state, ctx = this.ctx;
    if (!s.stadium || !s.atmosphere) return;
    renderCrowdBands(
      ctx,
      { x: 0, y: 0, w: CW, h: CH },
      s.attendance,
      s.atmosphere,
      s.homeTeam.primary,
      s.awayTeam.primary,
      s.roofState,
      performance.now() / 1000,
      s.crowdSeed,
    );
  }

  private getStadiumName(team: NFLTeam): string {
    const ov = getStadiumOverride(team.abbr);
    if (ov?.name) return ov.name;
    return this._cteDefaultStadiumName(team.abbr);
  }

  private doBroadcastIntro(dt: number) {
    const s = this.state;
    s.phaseTimer += dt;
    // Auto-advance scenes (skip on click also handled in onMouseDown)
    const sceneDur = [3.5, 3.0, 3.5, 4.5, 3.0];
    if (s.phaseTimer > sceneDur[s.broadcastScene]) {
      if (s.broadcastScene >= 4) {
        this._startTunnelEntrance();
      } else {
        s.broadcastScene += 1;
        s.phaseTimer = 0;
      }
    }
    // Skip-all on key
    if (this.keysJP.has(" ") || this.keysJP.has("Enter")) {
      this._startTunnelEntrance();
    }
  }

  private rBroadcastIntro() {
    const ctx = this.ctx, s = this.state;
    const t = s.phaseTimer;
    // Letterbox: cinematic black bars top + bottom
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, CW, CH);

    // Common: red broadcast bug + "PRIMETIME" tag
    const drawNetworkBug = () => {
      ctx.fillStyle = "rgba(204,34,0,0.95)";
      ctx.fillRect(20, 20, 6, 28);
      ctx.fillStyle = "#fff";
      ctx.font = 'bold 11px "Courier New",monospace';
      ctx.textAlign = "left";
      ctx.fillText("● PRIMETIME BROADCAST", 34, 38);
    };

    if (s.broadcastScene === 0) {
      // ── STADIUM EXTERIOR (responds to user-selected time of day + weather) ──
      const tod = s.settings.timeOfDay;
      const isNight = tod === "Night";
      const isAfternoon = tod === "Afternoon";
      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, CH * 0.7);
      if (isNight) {
        sky.addColorStop(0, "#020414"); sky.addColorStop(1, "#0a1430");
      } else if (isAfternoon) {
        sky.addColorStop(0, "#ff8a4a"); sky.addColorStop(1, "#ffd29a");
      } else { // Day
        sky.addColorStop(0, "#5fb3e8"); sky.addColorStop(1, "#bfe2f4");
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, CW, CH * 0.75);
      // Stars only at night
      if (isNight) {
        for (let i = 0; i < 70; i++) {
          const sx = (i * 137.31) % CW;
          const sy = ((i * 73.7) % (CH * 0.65));
          const tw = 0.5 + Math.sin(t * 3 + i) * 0.4;
          ctx.fillStyle = `rgba(255,255,255,${0.4 + tw * 0.4})`;
          ctx.fillRect(sx, sy, 1.5, 1.5);
        }
      } else if (isAfternoon) {
        // Sun disc on the horizon
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const sg = ctx.createRadialGradient(CW * 0.78, CH * 0.42, 8, CW * 0.78, CH * 0.42, 90);
        sg.addColorStop(0, "rgba(255,240,180,0.95)");
        sg.addColorStop(1, "rgba(255,200,120,0)");
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(CW * 0.78, CH * 0.42, 90, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else {
        // Day: scattered cumulus clouds
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        for (let i = 0; i < 6; i++) {
          const cx = (i * 173 + (t * 6) % 200) % CW;
          const cy = 60 + (i * 31) % 80;
          ctx.beginPath();
          ctx.ellipse(cx, cy, 36, 14, 0, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath();
          ctx.ellipse(cx + 22, cy - 6, 24, 12, 0, 0, Math.PI * 2); ctx.fill();
        }
      }
      // Distant city silhouette
      ctx.fillStyle = "#06091a";
      for (let i = 0; i < 20; i++) {
        const bx = i * (CW / 20);
        const bh = 30 + ((i * 47) % 60);
        ctx.fillRect(bx, CH * 0.55 - bh, CW / 20 + 2, bh);
      }
      // Stadium bowl
      const bowlY = CH * 0.55;
      ctx.fillStyle = "#1a1f2e";
      ctx.beginPath();
      ctx.ellipse(CW / 2, bowlY + 60, 380, 70, 0, 0, Math.PI * 2);
      ctx.fill();
      // Stadium upper deck
      ctx.fillStyle = "#252b40";
      ctx.beginPath();
      ctx.ellipse(CW / 2, bowlY + 30, 360, 50, 0, Math.PI, 2 * Math.PI);
      ctx.fill();
      // Glowing field interior (visible top of bowl)
      ctx.fillStyle = "rgba(255,250,200,0.18)";
      ctx.beginPath();
      ctx.ellipse(CW / 2, bowlY + 30, 320, 40, 0, Math.PI, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = "#1a4a1a";
      ctx.beginPath();
      ctx.ellipse(CW / 2, bowlY + 35, 280, 28, 0, Math.PI, 2 * Math.PI);
      ctx.fill();
      // Light pylons (4) — strong glow at night, dim/off in day
      const pylons = [CW / 2 - 350, CW / 2 - 120, CW / 2 + 120, CW / 2 + 350];
      const pylonGlow = isNight ? 0.85 : isAfternoon ? 0.45 : 0.18;
      pylons.forEach((px) => {
        ctx.fillStyle = "#0a0c14";
        ctx.fillRect(px - 3, bowlY - 80, 6, 80);
        if (pylonGlow > 0.05) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          const g = ctx.createRadialGradient(px, bowlY - 80, 4, px, bowlY - 80, 90);
          g.addColorStop(0, `rgba(255,255,210,${pylonGlow})`);
          g.addColorStop(1, "rgba(255,255,210,0)");
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(px, bowlY - 80, 90, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      });
      // Weather overlay particles
      const w = s.settings.weather;
      if (w === "Rain") {
        ctx.strokeStyle = "rgba(180,200,230,0.55)";
        ctx.lineWidth = 1;
        for (let i = 0; i < 80; i++) {
          const rx = (i * 113.7 + (t * 380) % CW) % CW;
          const ry = (i * 47.3 + (t * 720) % CH) % CH;
          ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 3, ry + 10); ctx.stroke();
        }
      } else if (w === "Snow") {
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        for (let i = 0; i < 60; i++) {
          const sx = (i * 91.7 + Math.sin(t + i) * 18 + (t * 24) % CW) % CW;
          const sy = (i * 53.1 + (t * 80) % CH) % CH;
          ctx.beginPath(); ctx.arc(sx, sy, 1.5, 0, Math.PI * 2); ctx.fill();
        }
      }
      // Stadium name text
      const fade = clamp(t / 0.6, 0, 1) * clamp((3.5 - t) / 0.6, 0, 1);
      ctx.globalAlpha = fade;
      ctx.fillStyle = "#FFE500";
      ctx.font = 'bold 36px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText(this.getStadiumName(s.homeTeam).toUpperCase(), CW / 2, CH - 90);
      ctx.fillStyle = "#fff";
      ctx.font = 'bold 16px "Courier New",monospace';
      ctx.fillText(`${s.homeTeam.city.toUpperCase()}  •  PRIMETIME`, CW / 2, CH - 64);
      ctx.globalAlpha = 1;
      drawNetworkBug();
    } else if (s.broadcastScene === 1) {
      // ── TITLE CARD ──
      const sky = ctx.createLinearGradient(0, 0, 0, CH);
      sky.addColorStop(0, "#020414");
      sky.addColorStop(1, "#1a0820");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, CW, CH);
      // Pulsing diagonal stripes
      ctx.save();
      ctx.globalAlpha = 0.08;
      ctx.fillStyle = "#FFE500";
      for (let i = -10; i < 30; i++) {
        const x = i * 50 + (t * 40) % 50;
        ctx.beginPath();
        ctx.moveTo(x, 0); ctx.lineTo(x + 20, 0);
        ctx.lineTo(x - 30, CH); ctx.lineTo(x - 50, CH);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      // Title slides in from right
      const slideX = clamp(1 - t / 0.6, 0, 1) * 200;
      ctx.save();
      ctx.translate(slideX, 0);
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fillRect(40, CH / 2 - 90, CW - 80, 180);
      ctx.strokeStyle = "#cc2200";
      ctx.lineWidth = 4;
      ctx.strokeRect(40, CH / 2 - 90, CW - 80, 180);
      ctx.fillStyle = "#cc2200";
      ctx.fillRect(40, CH / 2 - 90, CW - 80, 30);
      ctx.fillStyle = "#fff";
      ctx.font = 'bold 18px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText("● PRIMETIME BROADCAST · WEEK 1", CW / 2, CH / 2 - 70);
      ctx.fillStyle = "#FFE500";
      ctx.font = 'bold 44px "Courier New",monospace';
      ctx.fillText("TONIGHT'S PRIMETIME", CW / 2, CH / 2 - 12);
      ctx.fillText("MATCHUP", CW / 2, CH / 2 + 38);
      ctx.fillStyle = "#fff";
      ctx.font = 'bold 18px "Courier New",monospace';
      ctx.fillText(this.getStadiumName(s.homeTeam).toUpperCase(), CW / 2, CH / 2 + 75);
      ctx.restore();
      drawNetworkBug();
    } else if (s.broadcastScene === 2) {
      // ── MATCHUP CARD: AWAY vs HOME ──
      ctx.fillStyle = "#020414";
      ctx.fillRect(0, 0, CW, CH);
      // Diagonal split
      const split = CW / 2;
      ctx.fillStyle = s.awayTeam.primary;
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(split + 60, 0);
      ctx.lineTo(split - 60, CH); ctx.lineTo(0, CH); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = s.homeTeam.primary;
      ctx.beginPath();
      ctx.moveTo(split + 60, 0); ctx.lineTo(CW, 0);
      ctx.lineTo(CW, CH); ctx.lineTo(split - 60, CH); ctx.closePath();
      ctx.fill();
      // Diagonal line accent
      ctx.strokeStyle = "#FFE500";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(split + 60, 0); ctx.lineTo(split - 60, CH);
      ctx.stroke();
      // Team names
      ctx.fillStyle = s.awayTeam.textColor;
      ctx.font = 'bold 30px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText(s.awayTeam.city.toUpperCase(), CW / 4, CH / 2 - 24);
      ctx.font = 'bold 56px "Courier New",monospace';
      ctx.fillText(s.awayTeam.abbr, CW / 4, CH / 2 + 28);
      ctx.font = 'bold 20px "Courier New",monospace';
      ctx.fillText(s.awayTeam.name.toUpperCase(), CW / 4, CH / 2 + 60);
      ctx.fillStyle = s.homeTeam.textColor;
      ctx.font = 'bold 30px "Courier New",monospace';
      ctx.fillText(s.homeTeam.city.toUpperCase(), 3 * CW / 4, CH / 2 - 24);
      ctx.font = 'bold 56px "Courier New",monospace';
      ctx.fillText(s.homeTeam.abbr, 3 * CW / 4, CH / 2 + 28);
      ctx.font = 'bold 20px "Courier New",monospace';
      ctx.fillText(s.homeTeam.name.toUpperCase(), 3 * CW / 4, CH / 2 + 60);
      // VS center, pulsing
      const pulse = 1 + Math.sin(t * 5) * 0.08;
      ctx.save();
      ctx.translate(CW / 2, CH / 2);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = "rgba(0,0,0,0.85)";
      ctx.beginPath(); ctx.arc(0, 0, 50, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#FFE500";
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, 50, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#FFE500";
      ctx.font = 'bold 28px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText("VS", 0, 10);
      ctx.restore();
      // AWAY / HOME tag
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.fillRect(CW / 4 - 40, 30, 80, 22);
      ctx.fillRect(3 * CW / 4 - 40, 30, 80, 22);
      ctx.fillStyle = "#fff";
      ctx.font = 'bold 12px "Courier New",monospace';
      ctx.fillText("AWAY", CW / 4, 46);
      ctx.fillText("HOME", 3 * CW / 4, 46);
      drawNetworkBug();
    } else if (s.broadcastScene === 3) {
      // ── PLAYER SPOTLIGHTS (scene 3) ──
      ctx.fillStyle = "#03050f";
      ctx.fillRect(0, 0, CW, CH);
      // Header
      ctx.fillStyle = "#cc2200";
      ctx.fillRect(0, 0, CW, 50);
      ctx.fillStyle = "#fff";
      ctx.font = 'bold 22px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText("PLAYERS TO WATCH", CW / 2, 32);
      // Build spotlight list — pull QB + RB + WR from each team's roster
      const spots: Array<{ team: NFLTeam; pl: { num: number; name: string }; role: string }> = [];
      const pickFrom = (team: NFLTeam, role: PlayerRole) => {
        const r = team.roster?.[role]?.[0];
        return r ? { num: r.num, name: r.name } : null;
      };
      [s.awayTeam, s.homeTeam].forEach((tm) => {
        const qb = pickFrom(tm, "QB"); if (qb) spots.push({ team: tm, pl: qb, role: "QB" });
        const rb = pickFrom(tm, "RB"); if (rb) spots.push({ team: tm, pl: rb, role: "RB" });
        const wr = pickFrom(tm, "WR"); if (wr) spots.push({ team: tm, pl: wr, role: "WR" });
      });
      // Lay out cards in 2 rows × 3 cols
      const cardW = 320, cardH = 180, gapX = 30, gapY = 25;
      const startX = (CW - (3 * cardW + 2 * gapX)) / 2;
      const startY = 80;
      spots.slice(0, 6).forEach((sp, i) => {
        const col = i % 3, row = Math.floor(i / 3);
        const cx = startX + col * (cardW + gapX);
        const cy = startY + row * (cardH + gapY);
        // Card slide-in stagger
        const reveal = clamp((t - i * 0.15) / 0.4, 0, 1);
        ctx.globalAlpha = reveal;
        const offsetY = (1 - reveal) * 30;
        // Card bg
        ctx.fillStyle = "rgba(20,24,40,0.95)";
        ctx.fillRect(cx, cy + offsetY, cardW, cardH);
        ctx.strokeStyle = sp.team.primary;
        ctx.lineWidth = 3;
        ctx.strokeRect(cx, cy + offsetY, cardW, cardH);
        // Top color band
        ctx.fillStyle = sp.team.primary;
        ctx.fillRect(cx, cy + offsetY, cardW, 38);
        ctx.fillStyle = sp.team.textColor;
        ctx.font = 'bold 13px "Courier New",monospace';
        ctx.textAlign = "left";
        ctx.fillText(`${sp.team.city.toUpperCase()} ${sp.team.name.toUpperCase()}`, cx + 14, cy + offsetY + 24);
        // Jersey number circle
        ctx.fillStyle = "rgba(0,0,0,0.55)";
        ctx.beginPath(); ctx.arc(cx + cardW - 32, cy + offsetY + 80, 30, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = sp.team.primary;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx + cardW - 32, cy + offsetY + 80, 30, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.font = 'bold 26px "Courier New",monospace';
        ctx.textAlign = "center";
        ctx.fillText(`#${sp.pl.num}`, cx + cardW - 32, cy + offsetY + 88);
        // Player name + position
        ctx.fillStyle = "#FFE500";
        ctx.font = 'bold 22px "Courier New",monospace';
        ctx.textAlign = "left";
        ctx.fillText(sp.pl.name, cx + 14, cy + offsetY + 70);
        ctx.fillStyle = "#aab";
        ctx.font = 'bold 14px "Courier New",monospace';
        ctx.fillText(`${sp.role}  •  2026 SEASON`, cx + 14, cy + offsetY + 92);
        // Mock season stats (deterministic per jersey# so the same player
        // shows the same line every game)
        const seed = sp.pl.num * 17 + sp.role.charCodeAt(0);
        const r = (mod: number) => Math.abs((seed * 9301 + 49297) % mod);
        let stats: string[] = [];
        if (sp.role === "QB") {
          stats = [
            `PASS YDS: ${2400 + r(1800)}`,
            `PASS TD: ${14 + r(20)}`,
            `INT: ${4 + r(10)}`,
          ];
        } else if (sp.role === "RB") {
          stats = [
            `RUSH YDS: ${600 + r(900)}`,
            `RUSH TD: ${4 + r(12)}`,
            `Y/A: ${(3.8 + (r(20) / 10)).toFixed(1)}`,
          ];
        } else {
          stats = [
            `REC: ${30 + r(60)}`,
            `REC YDS: ${400 + r(800)}`,
            `REC TD: ${3 + r(10)}`,
          ];
        }
        ctx.fillStyle = "#cfd6e6";
        ctx.font = '13px "Courier New",monospace';
        ctx.textAlign = "left";
        stats.forEach((line, j) => {
          ctx.fillText(line, cx + 14, cy + offsetY + 118 + j * 18);
        });
        ctx.globalAlpha = 1;
      });
      drawNetworkBug();
    } else if (s.broadcastScene === 4) {
      // ── SCOREBOARD POP (retro CRT slide-in) ──
      // Backdrop: dim stadium silhouette behind, so it feels like an overlay
      ctx.fillStyle = "#020610";
      ctx.fillRect(0, 0, CW, CH);
      // Faint field hint
      ctx.fillStyle = "#0e2818";
      ctx.fillRect(0, CH - 180, CW, 180);
      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      ctx.lineWidth = 1;
      for (let yy = CH - 170; yy < CH - 20; yy += 18) {
        ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(CW, yy); ctx.stroke();
      }
      // Slide-in animation (top → settle), with overshoot bounce
      const slideT = clamp(t / 0.5, 0, 1);
      const ease = 1 - Math.pow(1 - slideT, 3);
      const sbW = 620, sbH = 200;
      const sbX = (CW - sbW) / 2;
      const targetY = (CH - sbH) / 2;
      const sbY = -sbH + (targetY + sbH) * ease;
      // CRT scanline flicker — stronger early, settles
      const flicker = t < 0.6 ? 0.7 + Math.sin(t * 60) * 0.3 : 0.95 + Math.sin(t * 8) * 0.05;
      ctx.save();
      ctx.globalAlpha = flicker;
      // Outer bezel
      ctx.fillStyle = "#000";
      ctx.fillRect(sbX - 6, sbY - 6, sbW + 12, sbH + 12);
      ctx.fillStyle = "#1a1f2e";
      ctx.fillRect(sbX, sbY, sbW, sbH);
      // Top header bar
      ctx.fillStyle = "#cc2200";
      ctx.fillRect(sbX, sbY, sbW, 32);
      ctx.fillStyle = "#fff";
      ctx.font = 'bold 14px "Courier New",monospace';
      ctx.textAlign = "left";
      ctx.fillText("● PRIMETIME BROADCAST", sbX + 12, sbY + 21);
      ctx.textAlign = "right";
      ctx.fillText("PRE-GAME", sbX + sbW - 12, sbY + 21);
      // Two team color blocks
      const blockW = 240, blockH = sbH - 32;
      // Away
      ctx.fillStyle = s.awayTeam.primary;
      ctx.fillRect(sbX, sbY + 32, blockW, blockH);
      ctx.fillStyle = s.awayTeam.textColor;
      ctx.font = 'bold 12px "Courier New",monospace';
      ctx.textAlign = "left";
      ctx.fillText("AWAY", sbX + 14, sbY + 56);
      ctx.font = 'bold 64px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText(s.awayTeam.abbr, sbX + blockW / 2, sbY + 122);
      ctx.font = 'bold 14px "Courier New",monospace';
      ctx.fillText(s.awayTeam.city.toUpperCase(), sbX + blockW / 2, sbY + 152);
      // Home
      const homeX = sbX + sbW - blockW;
      ctx.fillStyle = s.homeTeam.primary;
      ctx.fillRect(homeX, sbY + 32, blockW, blockH);
      ctx.fillStyle = s.homeTeam.textColor;
      ctx.font = 'bold 12px "Courier New",monospace';
      ctx.textAlign = "right";
      ctx.fillText("HOME", homeX + blockW - 14, sbY + 56);
      ctx.font = 'bold 64px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText(s.homeTeam.abbr, homeX + blockW / 2, sbY + 122);
      ctx.font = 'bold 14px "Courier New",monospace';
      ctx.fillText(s.homeTeam.city.toUpperCase(), homeX + blockW / 2, sbY + 152);
      // Center score panel
      const centerX = sbX + blockW;
      const centerW = sbW - blockW * 2;
      ctx.fillStyle = "#03050f";
      ctx.fillRect(centerX, sbY + 32, centerW, blockH);
      // 0 - 0
      ctx.fillStyle = "#FFE500";
      ctx.font = 'bold 56px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText("0", centerX + centerW / 2 - 36, sbY + 100);
      ctx.fillText("0", centerX + centerW / 2 + 36, sbY + 100);
      ctx.fillStyle = "#fff";
      ctx.font = 'bold 28px "Courier New",monospace';
      ctx.fillText("-", centerX + centerW / 2, sbY + 96);
      // Clock + quarter
      ctx.fillStyle = "#cfd6e6";
      ctx.font = 'bold 16px "Courier New",monospace';
      ctx.fillText("Q1   15:00", centerX + centerW / 2, sbY + 134);
      // Weather + time-of-day pill (so the overlay reflects user settings)
      ctx.fillStyle = "rgba(255,229,0,0.85)";
      ctx.fillRect(centerX + 8, sbY + 152, centerW - 16, 22);
      ctx.fillStyle = "#000";
      ctx.font = 'bold 11px "Courier New",monospace';
      ctx.fillText(`${s.settings.weather.toUpperCase()}  ·  ${s.settings.timeOfDay.toUpperCase()}`, centerX + centerW / 2, sbY + 168);
      ctx.restore();
      // "GAME ON" pulse near the end
      if (t > 2.0) {
        const pulse = 1 + Math.sin(t * 8) * 0.06;
        ctx.save();
        ctx.translate(CW / 2, CH - 80);
        ctx.scale(pulse, pulse);
        ctx.fillStyle = "rgba(0,0,0,0.7)";
        ctx.fillRect(-110, -22, 220, 40);
        ctx.strokeStyle = "#FFE500";
        ctx.lineWidth = 3;
        ctx.strokeRect(-110, -22, 220, 40);
        ctx.fillStyle = "#FFE500";
        ctx.font = 'bold 24px "Courier New",monospace';
        ctx.textAlign = "center";
        ctx.fillText("GAME ON", 0, 8);
        ctx.restore();
      }
      drawNetworkBug();
    }
    // Letterbox bars (always on top)
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, CW, 18);
    ctx.fillRect(0, CH - 18, CW, 18);
    // Skip prompt + scene dot indicator
    const sk = 0.6 + Math.sin(t * 6) * 0.3;
    ctx.fillStyle = `rgba(255,255,255,${sk})`;
    ctx.font = '11px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("CLICK or SPACE to advance · ENTER to skip intro", CW / 2, CH - 4);
    // Scene dots top-right
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i === s.broadcastScene ? "#FFE500" : "rgba(255,255,255,0.3)";
      ctx.beginPath();
      ctx.arc(CW - 110 + i * 18, 34, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ─── PLAY CLOCK HUD ─────────────────────────────────────
  // Positioned inside the Down & Distance bar at the right end so it never
  // overlaps the centered "& 10 · OWN 25" text. Compact pill (54x20) sits
  // between the down/distance line and the pause button.
  private rPlayClock() {
    const ctx = this.ctx, s = this.state;
    if (!["pre_snap", "live", "pass_mode"].includes(s.phase)) return;
    const pc = Math.ceil(s.playClock);
    const hot = pc <= 5;
    const w = 54, h = 20;
    const x = CW - 138;            // left edge of pill (right of center group, left of pause)
    const y = 52;                  // inside the down/distance bar (y=50..74)
    ctx.fillStyle = hot ? "rgba(180,30,30,0.92)" : "rgba(8,10,20,0.88)";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = hot ? "#ff3030" : "rgba(255,255,255,0.30)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, w, h);
    // Inline label + countdown — fits in the 54x20 pill
    ctx.fillStyle = "#aab";
    ctx.font = 'bold 7px "Courier New",monospace';
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("PLAY CLK", x + 4, y + h / 2);
    ctx.fillStyle = hot ? "#fff" : "#FFE500";
    ctx.font = 'bold 14px "Courier New",monospace';
    ctx.textAlign = "right";
    ctx.fillText(String(pc), x + w - 4, y + h / 2 + 1);
    ctx.textBaseline = "alphabetic"; // restore default
  }

  // ─── PLAYER-OUT INJURY BANNER ───────────────────────────
  private rPlayerOutBanner() {
    const ctx = this.ctx, s = this.state;
    if (s.playerOutTimer <= 0 || !s.playerOutText) return;
    const a = clamp(s.playerOutTimer / 4.5, 0, 1);
    ctx.globalAlpha = a;
    const y = CH - 110;
    ctx.fillStyle = "rgba(180,30,30,0.95)";
    ctx.fillRect(0, y, CW, 36);
    ctx.fillStyle = "#fff";
    ctx.font = 'bold 16px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText(s.playerOutText, CW / 2, y + 24);
    ctx.globalAlpha = 1;
  }

  // ─── BROADCAST SCOREBOOK OVERLAY (B key) ────────────────
  private rStatsOverlay() {
    const ctx = this.ctx, s = this.state;
    ctx.fillStyle = "rgba(0,0,0,0.85)";
    ctx.fillRect(0, 0, CW, CH);
    // Header
    ctx.fillStyle = "#cc2200";
    ctx.fillRect(0, 0, CW, 44);
    ctx.fillStyle = "#fff";
    ctx.font = 'bold 18px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("● BROADCAST SCOREBOOK · PRESS B TO CLOSE", CW / 2, 28);

    // Score header
    ctx.fillStyle = s.awayTeam.primary;
    ctx.fillRect(20, 56, 200, 50);
    ctx.fillStyle = s.awayTeam.textColor;
    ctx.font = 'bold 12px "Courier New",monospace';
    ctx.fillText(s.awayTeam.abbr, 120, 74);
    ctx.font = 'bold 26px "Courier New",monospace';
    ctx.fillText(String(s.awayScore), 120, 100);
    ctx.fillStyle = s.homeTeam.primary;
    ctx.fillRect(CW - 220, 56, 200, 50);
    ctx.fillStyle = s.homeTeam.textColor;
    ctx.font = 'bold 12px "Courier New",monospace';
    ctx.fillText(s.homeTeam.abbr, CW - 120, 74);
    ctx.font = 'bold 26px "Courier New",monospace';
    ctx.fillText(String(s.homeScore), CW - 120, 100);
    // Quarter / time center
    ctx.fillStyle = "#fff";
    ctx.font = 'bold 14px "Courier New",monospace';
    ctx.fillText(`Q${s.quarter}  ·  ${Math.floor(s.timeRemaining / 60)}:${String(Math.floor(s.timeRemaining % 60)).padStart(2, "0")}`, CW / 2, 90);

    // Helper to render a team column at x
    const lines = Object.values(s.gameStats);
    const renderTeam = (tx: number, side: 'home' | 'away', team: NFLTeam) => {
      let y = 130;
      ctx.fillStyle = team.primary;
      ctx.fillRect(tx, y, 540, 22);
      ctx.fillStyle = team.textColor;
      ctx.font = 'bold 13px "Courier New",monospace';
      ctx.textAlign = "left";
      ctx.fillText(`${team.city.toUpperCase()} ${team.name.toUpperCase()}`, tx + 8, y + 16);
      y += 30;

      const teamLines = lines.filter((l) => l.team === side);

      const section = (title: string, filter: (l: PlayerStatLine) => boolean,
                       cols: { label: string; get: (l: PlayerStatLine) => string }[]) => {
        const rows = teamLines.filter(filter);
        if (rows.length === 0) {
          ctx.fillStyle = "#666";
          ctx.font = 'bold 11px "Courier New",monospace';
          ctx.textAlign = "left";
          ctx.fillText(`${title} — no stats yet`, tx + 4, y + 12);
          y += 22;
          return;
        }
        ctx.fillStyle = "#FFE500";
        ctx.font = 'bold 11px "Courier New",monospace';
        ctx.textAlign = "left";
        ctx.fillText(title, tx + 4, y + 10);
        y += 14;
        // Column headers
        ctx.fillStyle = "#aab";
        ctx.font = 'bold 9px "Courier New",monospace';
        ctx.fillText("PLAYER", tx + 4, y + 10);
        cols.forEach((c, i) => {
          ctx.textAlign = "right";
          ctx.fillText(c.label, tx + 240 + i * 60, y + 10);
        });
        ctx.textAlign = "left";
        y += 14;
        rows.forEach((l) => {
          ctx.fillStyle = "#cfd6e6";
          ctx.font = '10px "Courier New",monospace';
          ctx.textAlign = "left";
          ctx.fillText(`#${l.num} ${l.name} (${l.role})`, tx + 4, y + 10);
          cols.forEach((c, i) => {
            ctx.textAlign = "right";
            ctx.fillText(c.get(l), tx + 240 + i * 60, y + 10);
          });
          ctx.textAlign = "left";
          y += 13;
        });
        y += 6;
      };

      section("PASSING", (l) => l.passAtt > 0, [
        { label: "C/A", get: (l) => `${l.passComp}/${l.passAtt}` },
        { label: "YDS", get: (l) => String(l.passYds) },
        { label: "TD", get: (l) => String(l.passTD) },
        { label: "INT", get: (l) => String(l.passInt) },
      ]);
      section("RUSHING", (l) => l.rushAtt > 0, [
        { label: "ATT", get: (l) => String(l.rushAtt) },
        { label: "YDS", get: (l) => String(l.rushYds) },
        { label: "TD", get: (l) => String(l.rushTD) },
      ]);
      section("RECEIVING", (l) => l.rec > 0, [
        { label: "REC", get: (l) => String(l.rec) },
        { label: "YDS", get: (l) => String(l.recYds) },
        { label: "TD", get: (l) => String(l.recTD) },
      ]);
      section("DEFENSE", (l) => l.tackles > 0 || l.sacks > 0 || l.ints > 0, [
        { label: "TKL", get: (l) => String(l.tackles) },
        { label: "SCK", get: (l) => String(l.sacks) },
        { label: "INT", get: (l) => String(l.ints) },
      ]);
    };
    renderTeam(20, "away", s.awayTeam);
    renderTeam(CW / 2 + 10, "home", s.homeTeam);
  }

  // ─── INTRO PHASE ────────────────────────────────────────
  private doIntro(dt: number) {
    const s = this.state;
    s.phaseTimer += dt;
    this.introT += dt;
    // Smoke particles billow out of each tunnel for the first ~2.5s
    if (this.introT < 2.5 && Math.random() < 0.85) {
      // Smoke is rendered in SCREEN space inside rIntro (after the field
      // transform is restored), so spawn at the screen-space tunnel anchors:
      // home tunnel at x=120, away tunnel at x=CW-120, both at y=CH/2.
      [
        { x: 120,      vx: rnd(20, 60) },
        { x: CW - 120, vx: rnd(-60, -20) },
      ].forEach((src) => {
        this.introSmoke.push({
          x: src.x + rnd(-15, 15),
          y: CH / 2 + rnd(-30, 30),
          vx: src.vx,
          vy: rnd(-25, 5),
          life: 1.0,
          size: rnd(8, 18),
        });
      });
    }
    this.introSmoke = this.introSmoke.filter((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy -= 8 * dt;
      p.life -= dt * 0.6;
      p.size += 12 * dt;
      return p.life > 0;
    });
    // Skip on ANY key or click
    const skip =
      this.keysJP.size > 0 ||
      (this.mouse.down && !this._introMouseConsumed);
    if (this.mouse.down && !this._introMouseConsumed)
      this._introMouseConsumed = true;
    if (!this.mouse.down) this._introMouseConsumed = false;
    if (s.phaseTimer > 4.5 || skip) {
      s.phase = "coin_toss";
      s.phaseTimer = 0;
      s.coinTossWinner = null;
      s.coinTossUserPick = null;
      s.coinTossElect = null;
      this.introSmoke = [];
    }
  }
  private _introMouseConsumed = false;

  // ─── PHASE: TUNNEL ENTRANCE (cinematic pregame walkout) ─────────
  private _startTunnelEntrance() {
    const s = this.state;
    s.phase = "tunnel_entrance";
    s.phaseTimer = 0;
    // Pull starting QB from home roster for the star-player overlay card
    const qb = s.homeTeam.roster?.["QB"]?.[0];
    const star = qb ? { name: qb.name, num: qb.num, posLabel: "Quarterback" } : null;
    this.tunnelScene = initTunnelScene(s.homeTeam, star);
    // Single roar at the END of the cinematic (in _endTunnelEntrance) — keeps
    // the moment punchy and avoids overlapping with the existing intro roar.
  }
  private _endTunnelEntrance() {
    const s = this.state;
    s.phase = "intro";
    s.phaseTimer = 0;
    this.introT = 0;
    this.introSmoke = [];
    this.tunnelScene = null;
    this.playCrowdRoar(1.0);
  }
  private doTunnelEntrance(dt: number) {
    const s = this.state;
    s.phaseTimer += dt;
    if (!this.tunnelScene) { this._startTunnelEntrance(); return; }
    const done = updateTunnelScene(this.tunnelScene, dt, CW);
    // Skip on key (mouse handled in onMouseDown router)
    const skipKey = this.keysJP.has(" ") || this.keysJP.has("Enter") ||
                    this.keysJP.has("Escape");
    if (done || skipKey) {
      this._endTunnelEntrance();
    }
  }
  private rTunnelEntrance() {
    if (!this.tunnelScene) return;
    renderTunnelScene(this.ctx, CW, CH, this.tunnelScene);
  }

  private rIntro() {
    const ctx = this.ctx,
      s = this.state;
    const t = this.introT;
    // Background field render (no camera transform — keep it centered + zoomed-out)
    ctx.save();
    ctx.translate(CW / 2, CH / 2);
    const sc = 0.78;
    ctx.scale(sc, sc);
    ctx.translate(-FW / 2, -FH / 2);
    this.rField();
    ctx.restore();
    // Tunnel doors at the EZ edges
    const drawTunnel = (sx: number, label: string, col: string) => {
      ctx.fillStyle = "rgba(0,0,0,0.85)";
      ctx.fillRect(sx - 36, CH / 2 - 60, 72, 120);
      ctx.strokeStyle = col;
      ctx.lineWidth = 4;
      ctx.strokeRect(sx - 36, CH / 2 - 60, 72, 120);
      ctx.fillStyle = col;
      ctx.font = 'bold 11px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText(label, sx, CH / 2 + 80);
    };
    drawTunnel(120, s.homeTeam.abbr, s.homeTeam.primary);
    drawTunnel(CW - 120, s.awayTeam.abbr, s.awayTeam.primary);

    // Players running OUT of each tunnel toward midfield
    const runT = clamp((t - 0.3) / 3.2, 0, 1);
    const drawRunners = (startX: number, dir: 1 | -1, team: typeof s.homeTeam) => {
      for (let i = 0; i < 11; i++) {
        const stagger = i * 0.05;
        const u = clamp(runT - stagger, 0, 1);
        const px = startX + dir * u * (CW / 2 - 160 - i * 6);
        const bob = Math.sin(t * 14 + i) * 3;
        const py = CH / 2 + (i - 5) * 9 + bob;
        ctx.fillStyle = team.primary;
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = team.secondary;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        // Number on jersey
        ctx.fillStyle = team.secondary;
        ctx.font = "bold 8px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(String(i + 10), px, py + 3);
      }
    };
    drawRunners(120, 1, s.homeTeam);
    drawRunners(CW - 120, -1, s.awayTeam);

    // Smoke particles
    this.introSmoke.forEach((p) => {
      ctx.fillStyle = `rgba(220,220,230,${Math.max(0, p.life * 0.55)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });

    // Title card
    const titleAlpha = clamp(1 - Math.abs(t - 1.5) / 1.0, 0, 1);
    ctx.globalAlpha = titleAlpha;
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(0, 60, CW, 110);
    ctx.fillStyle = "#FFE500";
    ctx.font = 'bold 38px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("WELCOME TO THE GRIDIRON", CW / 2, 105);
    ctx.fillStyle = "#fff";
    ctx.font = 'bold 22px "Courier New",monospace';
    ctx.fillText(
      `${s.homeTeam.city.toUpperCase()} ${s.homeTeam.name.toUpperCase()}  vs  ${s.awayTeam.city.toUpperCase()} ${s.awayTeam.name.toUpperCase()}`,
      CW / 2,
      144,
    );
    ctx.globalAlpha = 1;

    // Skip prompt (pulsing)
    const sk = 0.6 + Math.sin(t * 6) * 0.3;
    ctx.fillStyle = `rgba(255,255,255,${sk})`;
    ctx.font = '14px "Courier New",monospace';
    ctx.fillText("Press ANY KEY or CLICK to skip intro", CW / 2, CH - 28);
  }

  // ─── REPLAY SYSTEM ──────────────────────────────────────
  private captureReplaySnapshot() {
    const px: number[] = new Array(this.players.length);
    const py: number[] = new Array(this.players.length);
    let carrierIdx = -1;
    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[i];
      px[i] = p.x;
      py[i] = p.y;
      if (p.isCarrier) carrierIdx = i;
    }
    this.replayBuffer.push({
      px,
      py,
      carrierIdx,
      bx: this.ball.x,
      by: this.ball.y,
      bz: this.ball.z,
      ballInFlight: this.ball.inFlight,
    });
    if (this.replayBuffer.length > GameEngine.REPLAY_BUFFER_MAX)
      this.replayBuffer.shift();
  }

  private enterReplay(postPhase: GamePhase, label: 'TOUCHDOWN' | 'SACK') {
    // Skip replay entirely if we never captured frames (very short play)
    if (this.replayBuffer.length < 6) {
      this.state.phase = postPhase;
      this.state.phaseTimer = 0;
      this.replayBuffer = [];
      return;
    }
    this.replayPostPhase = postPhase;
    this.replayLabel = label;
    this.replayElapsed = 0;
    // Save current player positions so we can restore them when replay ends
    this.replaySavedPx = this.players.map((p) => p.x);
    this.replaySavedPy = this.players.map((p) => p.y);
    this.state.phase = "replay";
    this.state.phaseTimer = 0;
    this.camera.targetZoom = 0.9;
  }

  private exitReplay() {
    // Restore live player positions so the post-replay phase renders correctly
    for (let i = 0; i < this.players.length; i++) {
      if (this.replaySavedPx[i] !== undefined) {
        this.players[i].x = this.replaySavedPx[i];
        this.players[i].y = this.replaySavedPy[i];
      }
    }
    this.state.phase = this.replayPostPhase;
    this.state.phaseTimer = 0;
    this.replayBuffer = [];
    this.replayElapsed = 0;
  }

  private doReplay(dt: number) {
    const s = this.state;
    s.phaseTimer += dt;
    // Slow-mo: 0.7× playback speed
    this.replayElapsed += dt * 0.7;
    const idx = Math.floor(this.replayElapsed / GameEngine.REPLAY_CAPTURE_DT);
    // Skip on Space, Enter, or click
    const skip =
      this.keysJP.has(" ") ||
      this.keysJP.has("Enter") ||
      (this.mouse.down && !this._replayMouseConsumed);
    if (this.mouse.down && !this._replayMouseConsumed)
      this._replayMouseConsumed = true;
    if (!this.mouse.down) this._replayMouseConsumed = false;

    if (skip || idx >= this.replayBuffer.length || s.phaseTimer > 5.5) {
      this.exitReplay();
      return;
    }
    // Apply snapshot positions to live players for rendering
    const f = this.replayBuffer[idx];
    for (let i = 0; i < this.players.length && i < f.px.length; i++) {
      this.players[i].x = f.px[i];
      this.players[i].y = f.py[i];
      this.players[i].isCarrier = i === f.carrierIdx;
    }
    this.ball.x = f.bx;
    this.ball.y = f.by;
    this.ball.z = f.bz;
    this.ball.inFlight = f.ballInFlight;
    // Camera follows the carrier (or ball if in flight)
    const cam = this.camera;
    let tx = FW / 2;
    if (f.carrierIdx >= 0 && this.players[f.carrierIdx])
      tx = this.players[f.carrierIdx].x;
    else if (f.ballInFlight) tx = f.bx;
    const hz = CW / 2 / cam.zoom;
    tx = clamp(tx, hz + 30, FW - hz - 30);
    cam.x = lerp(cam.x, tx, 6 * dt);
    cam.y = lerp(cam.y, FH / 2, 6 * dt);
  }
  private _replayMouseConsumed = false;

  private rReplayOverlay() {
    const ctx = this.ctx;
    // Letterbox bars (broadcast feel)
    ctx.fillStyle = "rgba(0,0,0,0.85)";
    ctx.fillRect(0, 0, CW, 44);
    ctx.fillRect(0, CH - 44, CW, 44);
    // Pulsing red dot + REPLAY watermark in top-left
    const pulse = 0.6 + Math.sin(this.state.phaseTimer * 6) * 0.4;
    ctx.fillStyle = `rgba(255,40,40,${pulse})`;
    ctx.beginPath();
    ctx.arc(28, 22, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = 'bold 22px "Courier New",monospace';
    ctx.textAlign = "left";
    ctx.fillText("REPLAY", 46, 30);
    // Label (TOUCHDOWN / SACK) in top-right
    ctx.fillStyle = "#FFE500";
    ctx.font = 'bold 22px "Courier New",monospace';
    ctx.textAlign = "right";
    ctx.fillText(this.replayLabel, CW - 16, 30);
    // 0.7x indicator
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.font = 'bold 12px "Courier New",monospace';
    ctx.textAlign = "left";
    ctx.fillText("◄◄ 0.7×  SLOW-MO", 46, CH - 16);
    // Skip prompt
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.textAlign = "right";
    ctx.fillText("SPACE / CLICK to skip", CW - 16, CH - 16);
  }

  // ─── AUDIO: CROWD ROAR ──────────────────────────────────
  // Filtered noise burst — louder during intro and TD celebrations.
  private playCrowdRoar(intensity = 1) {
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctx) return;
      if (!this.audioCtx) this.audioCtx = new Ctx();
      const c = this.audioCtx;
      if (c.state === "suspended") c.resume().catch(() => {});
      const dur = 1.4 * intensity;
      const sampleCount = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, sampleCount, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        // Pink-ish noise with a slow envelope
        data[i] = (Math.random() * 2 - 1) * 0.5;
      }
      const src = c.createBufferSource();
      src.buffer = buf;
      const gain = c.createGain();
      const filter = c.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 480;
      filter.Q.value = 0.6;
      // Master volume scales with the user's commentaryVolume slider as a proxy.
      // The slider is a 0–100 percentage, so normalize and clamp the final
      // gain to a safe ceiling to avoid clipping/distortion.
      const rawVol = this.state.sliders?.commentaryVolume ?? 70;
      const userVol = clamp(rawVol / 100, 0, 1);
      const peak = clamp(0.06 * intensity * userVol, 0.0001, 0.12);
      gain.gain.setValueAtTime(0.0001, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(peak, c.currentTime + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
      src.connect(filter).connect(gain).connect(c.destination);
      src.start();
      src.stop(c.currentTime + dur);
    } catch {}
  }

  private rSidelineReactions() {
    const s = this.state;
    if (s.sidelineReaction === "none" || s.sidelineTimer <= 0) return;
    const ctx = this.ctx;
    const a = Math.min(1, s.sidelineTimer);
    ctx.globalAlpha = a * 0.85;
    if (s.sidelineReaction === "celebrate") {
      // Animated celebration along sideline
      const posTeam = s.possession === "home" ? s.homeTeam : s.awayTeam;
      ctx.fillStyle = posTeam.primary;
      const n = 8,
        t = this.sidelineAnimT;
      for (let i = 0; i < n; i++) {
        const bx = 60 + (i * (CW - 120)) / (n - 1);
        const by = CH - 28 + Math.sin(t * 6 + i * 0.9) * 12;
        ctx.beginPath();
        ctx.arc(bx, by, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = "11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(
          ["🙌", "🎉", "⬆", "🔥", "⭐", "💪", "🏈", "🥳"][i],
          bx,
          by + 4,
        );
        ctx.fillStyle = posTeam.primary;
      }
      ctx.fillStyle = "#FFE500";
      ctx.font = 'bold 12px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText("SIDELINE ERUPTS!", CW / 2, CH - 45);
    } else if (s.sidelineReaction === "groan") {
      ctx.fillStyle = "rgba(60,0,0,0.6)";
      ctx.fillRect(0, CH - 36, CW, 36);
      ctx.fillStyle = "#ff8888";
      ctx.font = 'bold 11px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText("😞 Sideline groans...", CW / 2, CH - 18);
    }
    ctx.globalAlpha = 1;
  }

  // ─── KICKOFF ─────────────────────────────────────────
  private rKickoff() {
    const ctx = this.ctx,
      s = this.state,
      t = s.phaseTimer;
    ctx.fillStyle = "rgba(0,0,0,0.82)";
    ctx.fillRect(0, 0, CW, CH);
    const pulse = 1 + Math.sin(t * 5) * 0.03;
    ctx.save();
    ctx.translate(CW / 2, 160);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = "#FFE500";
    ctx.font = 'bold 60px "Courier New",monospace';
    ctx.textAlign = "center";
    ctx.fillText("KICKOFF!", 0, 0);
    ctx.restore();
    const ballT = Math.min(1, Math.max(0, (t - 0.3) / 1.8));
    if (ballT > 0) {
      const bx = 80 + ballT * (CW - 160),
        by = CH / 2 - Math.sin(ballT * Math.PI) * 160;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(ballT * Math.PI * 3);
      ctx.fillStyle = "#8B4513";
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-4, -2);
      ctx.lineTo(4, -2);
      ctx.moveTo(-3, 0.5);
      ctx.lineTo(3, 0.5);
      ctx.moveTo(-4, 2.5);
      ctx.lineTo(4, 2.5);
      ctx.stroke();
      ctx.restore();
      for (let i = 1; i <= 5; i++) {
        const trail = Math.max(0, ballT - i * 0.04);
        ctx.globalAlpha = 0.1 * (6 - i);
        ctx.fillStyle = "#ffcc44";
        ctx.beginPath();
        ctx.arc(
          80 + trail * (CW - 160),
          CH / 2 - Math.sin(trail * Math.PI) * 160,
          5 - i * 0.7,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    const kicker = s.kickingTeam === "home" ? s.homeTeam : s.awayTeam;
    const receiver2 = s.possession === "home" ? s.homeTeam : s.awayTeam;
    ctx.fillStyle = kicker.secondary;
    ctx.font = '14px "Courier New",monospace';
    ctx.textAlign = "left";
    ctx.fillText(`⚡ ${kicker.name} KICKING`, 60, CH - 100);
    ctx.fillStyle = receiver2.secondary;
    ctx.textAlign = "right";
    ctx.fillText(`${receiver2.name} RECEIVING ▶`, CW - 60, CH - 100);
    ctx.fillStyle = "#FFE500";
    ctx.font = 'bold 14px "Courier New",monospace';
    ctx.textAlign = "center";
    if (t > 2.2)
      ctx.fillText(
        "TOUCHBACK — Ball at the 20  [SPACE to continue]",
        CW / 2,
        CH - 60,
      );
    else ctx.fillText("Ball is in the air!", CW / 2, CH - 60);
    ctx.fillStyle = "#446";
    ctx.font = '11px "Courier New",monospace';
    ctx.fillText(
      `Q${s.quarter}  ·  ${s.homeTeam.name} ${s.homeScore} — ${s.awayTeam.name} ${s.awayScore}`,
      CW / 2,
      CH - 14,
    );
  }

  // ═══════════════════════════════════════════════════════
  //  HELPERS — momentum, refs, celebrations, persistence
  // ═══════════════════════════════════════════════════════

  /**
   * Drain per-play fatigue for every player on the current snap.
   * Stored in `_playerFatigue` (persists across plays within a game).
   * Heavier-contact roles drain faster; carriers/tackled players drain extra.
   * Called once at the end of every play result.
   */
  private _drainPostPlayFatigue() {
    const DRAIN: Partial<Record<string, number>> = {
      QB: 5, RB: 18, WR: 12, TE: 10,
      C: 8, LG: 8, RG: 8, LT: 8, RT: 8,
      LB: 15, DL: 12, CB: 10, S: 8,
    };
    const s = this.state;
    for (const p of this.players) {
      // Determine which side this player is on
      const teamSide: 'home' | 'away' =
        p.isOffense === (s.possession === 'home') ? 'home' : 'away';
      const key = `${teamSide}|${p.role}|${p.number}`;
      const baseDrain = DRAIN[p.role] ?? 8;
      // Ball carrier and tackled players took the biggest physical hit
      const extra = (p.isCarrier || p.isTackled) ? 5 : 0;
      const cur = this._playerFatigue.get(key) ?? 100;
      this._playerFatigue.set(key, Math.max(22, cur - baseDrain - extra));
    }
  }

  /** Add momentum to one team. When the meter fills, trigger Heat Check. */
  private addMomentum(team: 'home' | 'away', pts: number) {
    const s = this.state;
    if (team === 'home') {
      s.momentumHome = clamp(s.momentumHome + pts, 0, 100);
      if (s.momentumHome >= 100 && s.heatCheckTeam !== 'home') {
        s.momentumHome = 0;
        s.heatCheckTeam = 'home';
        s.heatCheckTimer = 30;     // safety cap; cleared by switchPossession
      }
    } else {
      s.momentumAway = clamp(s.momentumAway + pts, 0, 100);
      if (s.momentumAway >= 100 && s.heatCheckTeam !== 'away') {
        s.momentumAway = 0;
        s.heatCheckTeam = 'away';
        s.heatCheckTimer = 30;
      }
    }
  }

  /** Compact horizontal momentum bar with an orange "Heat Check" glow. */
  private drawMomentumBar(val: number, x: number, y: number, w: number, hot: boolean, accent: string) {
    const ctx = this.ctx;
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(x, y, w, 6);
    const fillW = (val / 100) * w;
    if (hot) {
      // Pulsing orange glow when Heat Check active
      const pulse = 0.7 + Math.sin(this.menuAnimT * 8) * 0.3;
      ctx.fillStyle = `rgba(255,${140 + Math.floor(pulse * 60)},0,1)`;
      ctx.fillRect(x, y, w, 6);
    } else {
      ctx.fillStyle = val < 33 ? "#445" : val < 66 ? "#aaa" : accent;
      ctx.fillRect(x, y, fillW, 6);
    }
    ctx.strokeStyle = "rgba(255,255,255,0.15)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, 6);
  }

  /** Lazy-spawn three referees and update them. No-op outside gameplay. */
  private updateRefs(dt: number) {
    const ph = this.state.phase;
    const inGameplay =
      ph === 'pre_snap' || ph === 'live' || ph === 'pass_mode' ||
      ph === 'ball_in_air' || ph === 'tackle_anim' || ph === 'result';
    if (!inGameplay) {
      // Decay flags so they don't linger between plays
      for (const r of this.refs) if (r.flagT > 0) r.flagT = Math.max(0, r.flagT - dt);
      return;
    }
    if (this.refs.length === 0) this.spawnRefs();
    const carrier = this.players.find((p) => p.isCarrier && !p.isTackled);
    for (const r of this.refs) {
      // Drift toward target with light wobble
      let dx = r.tx - r.x, dy = r.ty - r.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 18) {
        // Pick a new target near current spot to keep refs roaming
        r.tx = clamp(r.x + (Math.random() - 0.5) * 240, PF_X0 + 40, PF_X1 - 40);
        r.ty = clamp(r.y + (Math.random() - 0.5) * 160, 40, FH - 40);
      } else {
        r.vx += (dx / d) * 60 * dt;
        r.vy += (dy / d) * 60 * dt;
      }
      // Dodge ball carrier — push away if too close
      if (carrier) {
        const cdx = r.x - carrier.x, cdy = r.y - carrier.y;
        const cd  = Math.hypot(cdx, cdy);
        if (cd < 60 && cd > 0.1) {
          const push = (60 - cd) * 4;
          r.vx += (cdx / cd) * push * dt;
          r.vy += (cdy / cd) * push * dt;
        }
      }
      // Damping + cap
      r.vx *= 0.92; r.vy *= 0.92;
      const sp = Math.hypot(r.vx, r.vy), cap = 70;
      if (sp > cap) { r.vx = (r.vx / sp) * cap; r.vy = (r.vy / sp) * cap; }
      r.x += r.vx * dt; r.y += r.vy * dt;
      r.x = clamp(r.x, PF_X0 + 30, PF_X1 - 30);
      r.y = clamp(r.y, 30, FH - 30);
      // Flag arc animation
      if (r.flagT > 0) {
        r.flagT = Math.max(0, r.flagT - dt);
        const t = 1 - (r.flagT / 1.4);          // 0→1
        const arc = Math.sin(t * Math.PI) * 28; // up-and-down
        r.flagX = r.x + (t * 36 - 18);          // small horizontal toss
        r.flagY = r.y - arc - 4;
        r.flagAng += dt * 8;
      }
      // Animation clock + signal-state resolution.
      // Priority: flag (penalty) > transient signals (TD / 1st down / incomplete) > velocity-based idle/walk/run.
      r.animT += dt;
      if (r.signalT > 0) {
        r.signalT = Math.max(0, r.signalT - dt);
        if (r.signalT === 0) r.transientSignal = null;
      }
      const refSp = Math.hypot(r.vx, r.vy);
      if (r.flagT > 0) {
        r.signal = 'flag';                                          // penalty always wins display
      } else if (r.transientSignal && r.signalT > 0) {
        r.signal = r.transientSignal;                               // TD / 1st down / incomplete — survives flag end
      } else if (refSp > 50) {
        r.signal = 'run';
      } else if (refSp > 12) {
        r.signal = 'walk';
      } else {
        r.signal = 'idle';
      }
    }
  }

  /**
   * Set a transient ref signal (touchdown / first_down / incomplete / blow_whistle)
   * on the closest official to (x, y) — falls back to refs[0] if no coords given.
   * Held for `duration` seconds, then naturally decays back to idle/walk/run.
   * Penalty flags (`r.flagT > 0`) override display priority during the hold.
   */
  private _signalRefs(signal: RefereeSignal, duration: number, x?: number, y?: number) {
    if (this.refs.length === 0) return;
    let target = this.refs[0]!;
    if (x !== undefined && y !== undefined) {
      let bestD = Infinity;
      for (const r of this.refs) {
        const d = (r.x - x) ** 2 + (r.y - y) ** 2;
        if (d < bestD) { bestD = d; target = r; }
      }
    }
    target.transientSignal = signal;
    target.signalT = duration;
  }

  private spawnRefs() {
    // Three officials: one near LOS, one mid-field, one downfield/back-judge.
    // Gender per ref obeys the slider: 'male' / 'female' force one type, 'random'
    // picks per-ref so users see a mix.
    preloadRefereeSprites();
    const pref = this.state.sliders.refereeGender;
    const pickGender = (i: number): RefereeGender => {
      if (pref === 'male') return 'male';
      if (pref === 'female') return 'female';
      // random: deterministic by index + Math.random so a game has a stable mix
      return Math.random() < 0.5 ? 'male' : 'female';
    };
    const seed = (i: number, x: number, y: number, tx: number, ty: number) => ({
      x, y, tx, ty, vx: 0, vy: 0,
      flagT: 0, flagX: 0, flagY: 0, flagAng: 0,
      gender: pickGender(i),
      animT: Math.random() * 0.8,   // desync idle cycle so refs don't breathe in lockstep
      signal: 'idle' as RefereeSignal,
      transientSignal: null as RefereeSignal | null,
      signalT: 0,
    });
    this.refs = [
      seed(0, PF_X0 + 250, 80,      PF_X0 + 320, 100),
      seed(1, PF_X0 + 600, FH - 80, PF_X0 + 540, FH - 100),
      seed(2, PF_X0 + 880, FH / 2,  PF_X0 + 920, FH / 2 + 30),
    ];
  }

  /** Render referees as 8-bit sprites (male/female), with procedural fallback while assets load.
   *  Sprite is bottom-anchored at the ref's (x, y) so feet sit on the ground plane.
   *  Shadow is drawn first under the feet, then the sprite on top. A subtle vertical bob
   *  makes idle/walk poses feel alive instead of glued to the ground. */
  private rRefs() {
    const ctx = this.ctx;
    if (this.refs.length === 0) return;
    const prevSmoothing = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;          // crisp pixel-art scaling
    for (const r of this.refs) {
      // Subtle breathing bob — gentler when stationary, slightly more when walking.
      // Locked at 0 for run / flag / transient signal poses so the action reads cleanly.
      let bob = 0;
      if (r.signal === 'idle')      bob = Math.sin(r.animT * 2.2) * 0.6;
      else if (r.signal === 'walk') bob = Math.sin(r.animT * 6.0) * 0.8;

      ctx.save();
      ctx.translate(r.x, r.y);
      // Soft elliptical shadow on the ground — sits flush at the feet, slightly wider
      // than the sprite for a planted look. Independent of bob so feet don't lift off it.
      ctx.fillStyle = "rgba(0,0,0,0.42)";
      ctx.beginPath();
      ctx.ellipse(0, 1, 9, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();

      const img = getRefereeFrame(r.gender, r.signal, r.animT);
      if (img) {
        // Bottom-anchor: bottom edge of sprite sits at y=0 (ground plane).
        // Subtle bob lifts the figure a hair without unplanting the shadow.
        ctx.drawImage(img, -REF_RENDER_W / 2, -REF_RENDER_H + bob, REF_RENDER_W, REF_RENDER_H);
      } else {
        // Procedural fallback (pre-load): zebra stripes + cap, also bottom-anchored.
        // Origin = feet; head goes UP from there.
        const yOff = bob;
        ctx.fillStyle = "#222";                 // pants
        ctx.fillRect(-5, -10 + yOff, 10, 8);
        for (let i = 0; i < 4; i++) {           // striped torso
          ctx.fillStyle = i % 2 === 0 ? "#fff" : "#111";
          ctx.fillRect(-7, -22 + i * 3 + yOff, 14, 3);
        }
        ctx.fillStyle = "#e0b48a";              // head
        ctx.beginPath();
        ctx.arc(0, -26 + yOff, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#111";                 // cap
        ctx.fillRect(-4, -30 + yOff, 8, 2);
        ctx.fillRect(-5, -28 + yOff, 10, 1);
      }
      ctx.restore();

      // Flag arc (yellow flag thrown into the air) — drawn per-ref above the body
      if (r.flagT > 0) {
        ctx.save();
        ctx.translate(r.flagX, r.flagY);
        ctx.rotate(r.flagAng);
        ctx.fillStyle = "#ffdd00";
        ctx.fillRect(-4, -4, 8, 8);
        ctx.strokeStyle = "#aa8800";
        ctx.lineWidth = 1;
        ctx.strokeRect(-4, -4, 8, 8);
        ctx.restore();
        // "FLAG!" text above ref
        ctx.fillStyle = "#ffdd00";
        ctx.font = 'bold 9px "Courier New",monospace';
        ctx.textAlign = "center";
        ctx.fillText("🟡 FLAG!", r.x, r.y - 24);
      }
    }
    // Restore smoothing once after ALL refs render — keeping it off inside the loop
    // ensures every ref's pixel-art sprite stays crisp (not just the first one).
    ctx.imageSmoothingEnabled = prevSmoothing;
  }

  /** Render the named celebration animation (Rakai / Backflip / Zombieland / Generic). */
  private drawCelebration(cx: number, cy: number, team: NFLTeam) {
    const ctx = this.ctx;
    const s = this.state;
    if (!s.celebrationName || s.celebrationTimer <= 0) return;
    const t = 3.0 - s.celebrationTimer;   // elapsed seconds
    const a = Math.min(1, s.celebrationTimer / 0.4);

    ctx.save();
    ctx.globalAlpha = a;

    if (s.celebrationName === "Rakai Dance") {
      // Jaxson Dart's "Rakai Dance" — figure rocking side-to-side, arms up
      const sway = Math.sin(t * 8) * 14;
      ctx.translate(cx + sway, cy);
      // Body
      ctx.fillStyle = team.primary;
      ctx.fillRect(-10, -6, 20, 30);
      ctx.fillStyle = team.secondary;
      ctx.fillRect(-10, 24, 20, 4);
      // Head + helmet
      ctx.fillStyle = team.primary;
      ctx.beginPath();
      ctx.arc(0, -14, 9, 0, Math.PI * 2);
      ctx.fill();
      // Arms up & swaying
      ctx.strokeStyle = team.secondary;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.lineTo(-22 + sway * 0.6, -22 + Math.sin(t * 8 + 1) * 6);
      ctx.moveTo(8, 0);
      ctx.lineTo(22 + sway * 0.6, -22 - Math.sin(t * 8 + 1) * 6);
      ctx.stroke();
      // "RAKAI DANCE!" text
      ctx.fillStyle = "#FFD700";
      ctx.font = 'bold 18px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText("RAKAI DANCE 🕺", 0, 60);
      ctx.fillStyle = "#fff";
      ctx.font = 'bold 11px "Courier New",monospace';
      ctx.fillText("J. DART signature", 0, 76);
    } else if (s.celebrationName === "Backflip Surf") {
      // Cam Skattebo's "Backflip Surf" — figure rotating + landing in surf pose
      const phase = Math.min(1, t / 1.2);   // backflip in first 1.2s
      ctx.translate(cx, cy);
      ctx.rotate(phase * Math.PI * 2);
      ctx.fillStyle = team.primary;
      ctx.fillRect(-10, -10, 20, 20);
      ctx.fillStyle = team.secondary;
      ctx.beginPath();
      ctx.arc(0, -16, 8, 0, Math.PI * 2);
      ctx.fill();
      // Arms out (surf pose after flip)
      ctx.strokeStyle = team.secondary;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(-26, -2 + Math.sin(t * 9) * 4);
      ctx.moveTo(10, 0);
      ctx.lineTo(26, -2 - Math.sin(t * 9) * 4);
      ctx.stroke();
      ctx.rotate(-phase * Math.PI * 2);
      ctx.fillStyle = "#FFD700";
      ctx.font = 'bold 18px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText("BACKFLIP SURF 🏄", 0, 60);
      ctx.fillStyle = "#fff";
      ctx.font = 'bold 11px "Courier New",monospace';
      ctx.fillText("C. SKATTEBO signature", 0, 76);
    } else if (s.celebrationName === "Zombieland") {
      // Team-wide "Zombieland" — row of 5 figures shuffling forward, arms outstretched
      ctx.translate(cx, cy);
      const n = 5;
      for (let i = 0; i < n; i++) {
        const offX = (i - (n - 1) / 2) * 38;
        const shuffle = Math.sin(t * 5 + i * 0.6) * 4;
        const armBob  = Math.sin(t * 4 + i * 0.4) * 3;
        ctx.save();
        ctx.translate(offX, shuffle);
        // Body
        ctx.fillStyle = team.primary;
        ctx.fillRect(-7, -4, 14, 22);
        ctx.fillStyle = team.secondary;
        ctx.fillRect(-7, 18, 14, 3);
        // Head (slumped)
        ctx.fillStyle = team.primary;
        ctx.beginPath();
        ctx.arc(0, -10 + armBob * 0.3, 6, 0, Math.PI * 2);
        ctx.fill();
        // Arms straight out (zombie pose)
        ctx.strokeStyle = "#222";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-6, 2);
        ctx.lineTo(-20, 2 + armBob);
        ctx.moveTo(6, 2);
        ctx.lineTo(20, 2 - armBob);
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = "#88ff44";
      ctx.font = 'bold 18px "Courier New",monospace';
      ctx.textAlign = "center";
      ctx.fillText("🧟 ZOMBIELAND 🧟", 0, 50);
      ctx.fillStyle = "#fff";
      ctx.font = 'bold 11px "Courier New",monospace';
      ctx.fillText("4TH-DOWN STOP — DEFENSE LIVES", 0, 66);
    } else if (s.celebrationName === "Generic") {
      // Simple jumping figure
      const jump = Math.abs(Math.sin(t * 6)) * 12;
      ctx.translate(cx, cy - jump);
      ctx.fillStyle = team.primary;
      ctx.fillRect(-9, -4, 18, 26);
      ctx.fillStyle = team.primary;
      ctx.beginPath();
      ctx.arc(0, -12, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = team.secondary;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-8, 2);
      ctx.lineTo(-18, -16);
      ctx.moveTo(8, 2);
      ctx.lineTo(18, -16);
      ctx.stroke();
    }

    ctx.restore();
  }

  /** Load per-team / per-jersey style overrides from localStorage. */
  private loadPlayerEdits() {
    try {
      const raw = typeof localStorage !== 'undefined'
        ? localStorage.getItem(GameEngine.PLAYER_EDITS_KEY) : null;
      if (raw) this.playerEdits = JSON.parse(raw);
    } catch { /* ignore */ }
  }

  /** Persist per-player edits — survives reloads. */
  private savePlayerEdits() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(GameEngine.PLAYER_EDITS_KEY, JSON.stringify(this.playerEdits));
      }
    } catch { /* ignore */ }
  }

  // ═════════════════════════════════════════════════════════════════════════
  //  FRANCHISE MODE
  //  ─ Hub: header + this-week opponent + actions + recent feed
  //  ─ Modals: standings (8 divisions), schedule (user team), results, playoffs
  //  ─ Game integration: PLAY routes through team_select preset, and game_over
  //    is intercepted to fold the result back into the franchise save.
  // ═════════════════════════════════════════════════════════════════════════

  private enterFranchiseMode() {
    this.state.phase = "franchise_slot_select";
    this._slotData = null;
    this._slotLoading = true;
    const deviceId = getDeviceId();
    loadSlots(deviceId).then(slots => {
      this._slotData = slots;
      this._slotLoading = false;
    }).catch(() => {
      this._slotData = Array.from({ length: 6 }, (_, i) => ({
        slotNum: i, displayName: 'Empty', teamAbbr: '', eraId: 'modern' as EraId,
        role: 'coach', season: 2026, week: 1, saveData: null,
      }));
      this._slotLoading = false;
    });
  }

  private loadSlotIntoState(slot: SaveSlotInfo) {
    let fr = slot.saveData;
    if (!fr) return;
    if (!fr.draftClass) {
      fr.draftClass = generateDraftClass(fr.season + 1);
      fr.draftClass.scoutPoints = Math.min(60, Math.max(0, (fr.week - 1)) * 5);
    }
    this.state.franchise = fr;
    this.state.phase = "franchise_hub";
  }

  private async persistCurrentSlot() {
    const fr = this.state.franchise;
    if (!fr || fr.slotNum == null) return;
    const deviceId = getDeviceId();
    const t = TEAMS[fr.userTeamIdx];
    await saveSlot(deviceId, fr.slotNum, fr,
      t?.abbr ?? '??',
      (fr.eraId ?? 'modern') as EraId,
      fr.role ?? 'coach',
      fr.displayName ?? `${t?.city ?? '??'} ${fr.season}`);
  }

  /** Layout: weeks 1-17 use schedule; weeks 18-21 use playoffs.
   *  Returns the user's matchup for the current week, or null if user is out. */
  private getUserCurrentMatchup(): Matchup | null {
    const fr = this.state.franchise;
    if (!fr) return null;
    const pool = fr.week >= 18 ? fr.playoffs : fr.schedule;
    return pool.find(m => m.week === fr.week &&
      (m.homeIdx === fr.userTeamIdx || m.awayIdx === fr.userTeamIdx)) ?? null;
  }

  /** Advance to the next playoff round if the current one is complete.
   *  Returns true if a new round was built (or season ended). */
  private advancePlayoffsIfReady(): boolean {
    const fr = this.state.franchise;
    if (!fr) return false;
    const week = fr.week;
    if (week < 18) return false;
    const games = fr.playoffs.filter(m => m.week === week);
    if (games.length === 0 || games.some(m => !m.played)) return false;
    // Build next round
    if (week === 18) {
      fr.playoffs.push(...buildDivisionalRound(fr));
      fr.week = 19;
    } else if (week === 19) {
      fr.playoffs.push(...buildConferenceRound(fr));
      fr.week = 20;
    } else if (week === 20) {
      fr.playoffs.push(...buildSuperBowl(fr));
      fr.week = 21;
    } else if (week === 21) {
      const sb = fr.playoffs.find(m => m.round === 'SB' && m.played);
      if (sb && sb.homeScore !== null && sb.awayScore !== null) {
        const winner = sb.homeScore >= sb.awayScore ? sb.homeIdx : sb.awayIdx;
        const loser  = sb.homeScore >= sb.awayScore ? sb.awayIdx : sb.homeIdx;
        fr.champion = winner;
        fr.runnerUp = loser;
        franchisePushFeed(fr, `🏆 ${TEAMS[winner]!.city} ${TEAMS[winner]!.name} win The Big Game!`);
        // Staff Identity: evaluate Hot Seat at season end. lockerRoomControl
        // shifts the firing threshold; mode toggle in Settings gates the feature.
        evaluateHotSeat(fr, this.state.sliders.hotSeatMode);
        this.state.phase = "franchise_champion";
      }
    }
    saveFranchise(fr);
    return true;
  }

  /** Sim every other game in the current week (skipping the user's game).
   *  Returns the matchups that were simmed. */
  private simRestOfWeek(): Matchup[] {
    const fr = this.state.franchise;
    if (!fr) return [];
    if (fr.week >= 18) return simPlayoffWeek(fr, fr.week, fr.userTeamIdx);
    return simWeek(fr, fr.week, fr.userTeamIdx);
  }

  /** Sim ALL games in current week (including user's). Used for "Sim Week". */
  private simEntireWeek(): Matchup[] {
    const fr = this.state.franchise;
    if (!fr) return [];
    if (fr.week >= 18) return simPlayoffWeek(fr, fr.week, null);
    return simWeek(fr, fr.week, null);
  }

  /** Set up + launch the user's game from their franchise matchup.
   *  Reuses the existing match_prep flow so the user can pick weather/etc. */
  private startFranchiseGame() {
    const fr = this.state.franchise;
    if (!fr) return;
    const m = this.getUserCurrentMatchup();
    if (!m) return;
    this.simRestOfWeek();
    saveFranchise(fr);
    const s = this.state;
    s.homeTeam = TEAMS[m.homeIdx]!;
    s.awayTeam = TEAMS[m.awayIdx]!;
    s.selectedTeam1 = m.homeIdx;
    s.selectedTeam2 = m.awayIdx;
    s.controlledTeam = m.homeIdx === fr.userTeamIdx ? "home" : "away";
    s.franchiseActiveGame = true;
    // Apply weekly focus boost to sliders
    const focus: WeeklyFocus = (fr.weeklyFocus ?? 'balanced') as WeeklyFocus;
    if (focus === 'power_run')  s.sliders.speedThreshold = Math.min(1.0, s.sliders.speedThreshold + 0.06);
    if (focus === 'pass_rush')  s.sliders.aiPassRush = Math.min(1.4, s.sliders.aiPassRush + 0.12);
    if (focus === 'run_stop')   s.sliders.aiPassRush = Math.min(1.4, s.sliders.aiPassRush + 0.08);
    if (focus === 'tempo')      s.sliders.speedThreshold = Math.min(1.0, s.sliders.speedThreshold + 0.04);
    if (focus === 'cover_2')    s.sliders.aiPassRush = Math.min(1.4, s.sliders.aiPassRush + 0.06);
    s.phase = "match_prep";
  }

  /** Called from game_over click. Folds the final score into the franchise
   *  save, advances the week, and returns the user to the franchise hub. */
  private finishFranchiseGame() {
    const s = this.state;
    const fr = s.franchise;
    if (!fr) { this.initState(); return; }
    const userIsHome = s.controlledTeam === "home";
    const userScore = userIsHome ? s.homeScore : s.awayScore;
    const oppScore  = userIsHome ? s.awayScore : s.homeScore;
    const isPlayoff = fr.week >= 18;
    if (isPlayoff) {
      // Playoff result — playoffs cannot tie. If the user's score ties, bump
      // the higher-rated team by a FG (matches simPlayoffWeek behavior).
      let uS = userScore, oS = oppScore;
      if (uS === oS) {
        const oppIdx0 = userIsHome ? this.state.awayTeam : this.state.homeTeam;
        const userIdx0 = userIsHome ? this.state.homeTeam : this.state.awayTeam;
        // Find indices for rating comparison
        const userTeamIdx = TEAMS.indexOf(userIdx0);
        const oppTeamIdx  = TEAMS.indexOf(oppIdx0);
        const userR = teamRating(userTeamIdx, fr), oppR = teamRating(oppTeamIdx, fr);
        if (userR >= oppR) uS += 3; else oS += 3;
      }
      const m = fr.playoffs.find(mm =>
        mm.week === fr.week && !mm.played &&
        (mm.homeIdx === fr.userTeamIdx || mm.awayIdx === fr.userTeamIdx),
      );
      if (m) {
        if (userIsHome) { m.homeScore = uS; m.awayScore = oS; }
        else            { m.homeScore = oS; m.awayScore = uS; }
        m.played = true;
        // User-played playoff games credit stats too.
        creditGameStats(fr, m);
        // Defensive: ensure rest of round is simmed before advancing (in case
        // the user somehow entered the game without startFranchiseGame's
        // pre-sim, e.g. via a direct-restore code path in the future).
        simPlayoffWeek(fr, fr.week, null);
        const won = uS > oS;
        const oppIdx = userIsHome ? m.awayIdx : m.homeIdx;
        franchisePushFeed(fr,
          `${won ? 'W' : 'L'} ${uS}-${oS} ${won ? 'over' : 'to'} ${TEAMS[oppIdx]!.city} (${franchisePhaseLabel(fr.week)})`);
      }
    } else {
      const m = recordUserResult(fr, fr.week, fr.userTeamIdx, userIsHome, userScore, oppScore);
      if (m) {
        const won = userScore > oppScore;
        const tied = userScore === oppScore;
        const oppIdx = userIsHome ? m.awayIdx : m.homeIdx;
        franchisePushFeed(fr,
          `${tied ? 'T' : won ? 'W' : 'L'} ${userScore}-${oppScore} ${won ? 'over' : tied ? 'with' : 'to'} ${TEAMS[oppIdx]!.city} (Wk ${fr.week})`);
      }
    }
    // Advance week
    if (fr.week < 17) {
      fr.week += 1;
      awardWeeklyScoutPoints(fr, 5);
    } else if (fr.week === 17) {
      fr.playoffs = buildWildCardRound(fr);
      fr.week = 18;
      awardWeeklyScoutPoints(fr, 5);
      franchisePushFeed(fr, `Regular season complete — Playoffs begin.`);
    } else {
      this.advancePlayoffsIfReady();
    }
    saveFranchise(fr);
    s.franchiseActiveGame = false;
    s.phase = s.phase === "franchise_champion" ? "franchise_champion" : "franchise_hub";
    void this.persistCurrentSlot();
  }

  // ── HUB CLICK HANDLER ──────────────────────────────────────────────────
  private checkFranchiseHubClick(mx: number, my: number) {
    const fr = this.state.franchise;
    if (!fr) { this.state.phase = "main_menu"; return; }
    const cx = CW / 2;

    // Champion screen short-circuit (handled by champion modal click)
    if (this.state.phase === "franchise_champion") return;

    // Action button column — must match rFranchiseHub geometry exactly
    const BX = 500, BW = CW - 500 - 10, BH = 32, BGAP = 6, B0Y = 62;
    const labels = this.getHubButtons();
    for (let i = 0; i < labels.length; i++) {
      const by = B0Y + i * (BH + BGAP);
      if (mx > BX && mx < BX + BW && my > by && my < by + BH) {
        this.handleHubAction(labels[i]!.id);
        return;
      }
    }
    // QUIT button (top-right header)
    if (mx > CW - 98 && mx < CW - 10 && my > 12 && my < 44) {
      this.state.phase = "main_menu";
      return;
    }
  }

  private getHubButtons(): { id: string; label: string }[] {
    const fr = this.state.franchise!;
    const out: { id: string; label: string }[] = [];
    const matchup = this.getUserCurrentMatchup();
    if (matchup && fr.week <= 21) {
      out.push({ id: 'play', label: '▶  PLAY THIS WEEK' });
    }
    out.push({ id: 'sim', label: matchup ? '⏩  SIM WEEK (auto)' : '⏩  SIM WEEK' });
    out.push({ id: 'standings', label: '📊  STANDINGS' });
    out.push({ id: 'schedule',  label: '🗓  SCHEDULE' });
    out.push({ id: 'stats',     label: '🏆  STATS  /  MVP RACE' });
    out.push({ id: 'freeagency',label: '✍  FREE AGENCY' });
    if (fr.draftClass && !fr.draftClass.completed) {
      const onClock = teamOnClock(fr.draftClass);
      const lbl = fr.champion !== null
        ? '🎓  ENTER ROOKIE DRAFT'
        : (onClock !== null && fr.draftClass.pickIdx > 0 ? '🎓  RESUME DRAFT' : '🎓  SCOUT PROSPECTS');
      out.push({ id: 'draft', label: lbl });
    }
    // Role-specific shortcuts
    const role = fr.role ?? 'coach';
    if (role === 'owner') out.push({ id: 'owner', label: '🏟  OWNER OFFICE' });
    if (role === 'gm') out.push({ id: 'gm', label: '📋  GM OPERATIONS' });
    if (role === 'coach' || role === 'march_to_october') out.push({ id: 'coach', label: '📣  COACH CENTER' });
    if (role !== 'march_to_october') {
      out.push({ id: 'gameplan', label: `🎯  WEEKLY GAMEPLAN${fr.weeklyFocus && fr.weeklyFocus !== 'balanced' ? ' ✓' : ''}` });
    }
    out.push({ id: 'trades',     label: '🔄  TRADES' });
    out.push({ id: 'roster',     label: '👥  ROSTER' });
    out.push({ id: 'depthchart', label: '📋  DEPTH CHART' });
    out.push({ id: 'wheel',       label: '🛞  TEAM WHEEL' });
    out.push({ id: 'roster_file', label: `💾  ROSTER FILE (${getActiveSlotLabel()})` });
    out.push({ id: 'boxscores',  label: '📊  BOX SCORES' });
    out.push({ id: 'results',    label: '📰  LAST RESULTS' });
    if (fr.week >= 18) out.push({ id: 'playoffs', label: '🏈  PLAYOFF BRACKET' });
    if (fr.champion !== null && fr.draftClass && !fr.draftClass.completed) {
      out.push({ id: 'coaching', label: '🎙  COACHING CAROUSEL' });
    }
    out.push({ id: 'reset', label: '🗑  CHANGE FRANCHISE' });
    return out;
  }

  private handleHubAction(id: string) {
    const fr = this.state.franchise;
    if (!fr) return;
    if (id === 'play')      { this.startFranchiseGame(); return; }
    if (id === 'sim') {
      const played = this.simEntireWeek();
      this.state.franchiseSimResults = played;
      // Advance week
      if (fr.week < 17) { fr.week += 1; awardWeeklyScoutPoints(fr, 5); }
      else if (fr.week === 17) {
        fr.playoffs = buildWildCardRound(fr);
        fr.week = 18;
        awardWeeklyScoutPoints(fr, 5);
        franchisePushFeed(fr, `Regular season complete — Playoffs begin.`);
      } else {
        this.advancePlayoffsIfReady();
      }
      // Auto-trade: generate 1-2 CPU offers each week + auto-resolve if enabled
      this._generateCpuTradeOffers(fr);
      if (this.state.sliders.autoTrade) this._autoResolveCpuTrades(fr);
      saveFranchise(fr);
      void this.persistCurrentSlot();
      this.state.phase = "franchise_results";
      return;
    }
    if (id === 'standings') { this.state.phase = "franchise_standings"; return; }
    if (id === 'schedule')  { this.state.phase = "franchise_schedule";  return; }
    if (id === 'stats')     { this.state.phase = "franchise_stats";     return; }
    if (id === 'freeagency'){ this.state.phase = "franchise_freeagency";return; }
    if (id === 'roster')     { this._frTeamViewIdx = fr.userTeamIdx; this.state.phase = "franchise_roster";    return; }
    if (id === 'depthchart') { this._frTeamViewIdx = fr.userTeamIdx; this.state.phase = "franchise_depthchart"; return; }
    if (id === 'wheel')      { this._frTeamWheelOpen = true; return; }
    if (id === 'boxscores')  { this.state.phase = "franchise_boxscores"; return; }
    if (id === 'coaching')   { this.state.phase = "franchise_coaching_carousel"; return; }
    if (id === 'draft') {
      // If post-SB and no order yet, build it now
      if (fr.draftClass && fr.champion !== null && fr.draftClass.draftOrder.length === 0) {
        fr.draftClass.draftOrder = computeDraftOrder(fr);
        saveFranchise(fr);
      }
      // Gate draft behind coaching carousel if not yet visited
      if (fr.champion !== null && !fr.coachingCarouselDone) {
        this.state.phase = "franchise_coaching_carousel"; return;
      }
      // Pre-SB → lobby (scouting only). Post-SB with order built → live draft hub
      this.state.phase = (fr.champion !== null && fr.draftClass && fr.draftClass.draftOrder.length > 0)
        ? "franchise_draft" : "franchise_draft_lobby";
      return;
    }
    if (id === 'trades') {
      this._ftStep = 0; this._ftTargetIdx = -1;
      this._ftOffering = []; this._ftWanting = []; this._ftResult = null;
      this.state.phase = "franchise_trade"; return;
    }
    if (id === 'roster_file') {
      this._rsvSlots = getRosterSlots();
      this._rsvEditIdx = -1;
      this._rsvMsg = '';
      this.state.activeTextField = '';
      this.state.phase = 'customization_roster_select';
      return;
    }
    if (id === 'results')   { this.state.phase = "franchise_results";   return; }
    if (id === 'playoffs')  { this.state.phase = "franchise_playoffs";  return; }
    if (id === 'reset') {
      // Go back to slot select so user can choose a slot to overwrite
      this.state.phase = "franchise_slot_select";
      this._slotData = null;
      this._slotLoading = true;
      const deviceId = getDeviceId();
      loadSlots(deviceId).then(slots => { this._slotData = slots; this._slotLoading = false; })
        .catch(() => { this._slotData = []; this._slotLoading = false; });
      return;
    }
    if (id === 'owner')     { this.state.phase = "franchise_owner"; return; }
    if (id === 'gm')        { this.state.phase = "franchise_gm"; return; }
    if (id === 'coach')     { this.state.phase = "franchise_coach"; return; }
    if (id === 'gameplan')  { this.state.phase = "franchise_gameplan"; return; }
  }

  /** Modal click handler: any click → back to hub. (Champion screen too.) */
  private checkFranchiseModalClick(_mx: number, _my: number) {
    const fr = this.state.franchise;
    if (this.state.phase === "franchise_champion") {
      // After SB → enter the rookie draft if there's still one to run.
      if (fr && fr.draftClass && !fr.draftClass.completed) {
        // Compute draft order now that we have final standings + playoff results
        if (fr.draftClass.draftOrder.length === 0) {
          fr.draftClass.draftOrder = computeDraftOrder(fr);
          saveFranchise(fr);
        }
        this.state.phase = "franchise_draft_lobby";
        return;
      }
      this.state.phase = "main_menu";
      return;
    }
    this.state.phase = "franchise_hub";
  }

  // ── HUB RENDER ─────────────────────────────────────────────────────────
  /** Apply any completed trades from fr.completedTrades to ROSTER_DB_2026 in-place.
   *  Idempotent: already-moved players are skipped (idx === -1). */
  private applyCompletedTrades(fr: import('./franchise').FranchiseState) {
    for (const t of (fr.completedTrades ?? [])) {
      const fromDb = ROSTER_DB_2026[t.fromAbbr];
      const toDb   = ROSTER_DB_2026[t.toAbbr];
      if (!fromDb || !toDb) continue;
      const idx = fromDb.players.findIndex(p => p.num === t.playerNum && p.pos === t.playerPos && p.name === t.playerName);
      if (idx === -1) continue; // already moved
      const [player] = fromDb.players.splice(idx, 1);
      if (player) toDb.players.push(player);
    }
  }

  /** Generate 0-2 random CPU trade proposals per sim week. */
  private _generateCpuTradeOffers(fr: import('./franchise').FranchiseState) {
    if ((fr.tradeOffers?.length ?? 0) >= 4) return; // cap at 4 active offers
    const count = Math.random() < 0.4 ? 1 : Math.random() < 0.7 ? 1 : 0;
    for (let i = 0; i < count; i++) {
      const fromIdx = Math.floor(Math.random() * TEAMS.length);
      if (fromIdx === fr.userTeamIdx) continue;
      const fromAbbr = TEAMS[fromIdx]?.abbr ?? '';
      const fromRoster = ROSTER_DB_2026[fromAbbr]?.players ?? [];
      const userAbbr   = TEAMS[fr.userTeamIdx]?.abbr ?? '';
      const userRoster = ROSTER_DB_2026[userAbbr]?.players ?? [];
      if (!fromRoster.length || !userRoster.length) continue;
      const offerPlayer  = fromRoster[Math.floor(Math.random() * Math.min(fromRoster.length, 15))]!;
      const wantPlayer   = userRoster[Math.floor(Math.random() * Math.min(userRoster.length, 15))]!;
      const valueDelta   = offerPlayer.ovr - wantPlayer.ovr;
      if (!fr.tradeOffers) fr.tradeOffers = [];
      fr.tradeOffers.push({
        id: `cpu_${Date.now()}_${i}`,
        fromTeamIdx: fromIdx,
        offering:   [{ name: offerPlayer.name, pos: offerPlayer.pos, ovr: offerPlayer.ovr }],
        requesting: [{ name: wantPlayer.name,  pos: wantPlayer.pos,  ovr: wantPlayer.ovr }],
        valueDelta,
        expires: fr.week + 2,
      });
    }
    // Expire old offers
    fr.tradeOffers = (fr.tradeOffers ?? []).filter(o => o.expires >= fr.week);
  }

  /** Auto-resolve pending CPU trade offers when autoTrade is ON. */
  private _autoResolveCpuTrades(fr: import('./franchise').FranchiseState) {
    const offers = fr.tradeOffers ?? [];
    for (const offer of offers) {
      if (offer.valueDelta >= 0 && Math.random() < 0.75) {
        // Accept — apply trade
        const fromAbbr = TEAMS[offer.fromTeamIdx]?.abbr ?? '';
        const userAbbr = TEAMS[fr.userTeamIdx]?.abbr ?? '';
        for (const item of offer.offering) {
          const db = ROSTER_DB_2026[fromAbbr];
          const idx = db?.players.findIndex(p => p.name === item.name && p.pos === item.pos) ?? -1;
          if (idx !== -1 && db) {
            const [p] = db.players.splice(idx, 1);
            if (p) {
              ROSTER_DB_2026[userAbbr]?.players.push(p);
              if (!fr.completedTrades) fr.completedTrades = [];
              fr.completedTrades.push({ fromAbbr, toAbbr: userAbbr, playerNum: p.num, playerPos: p.pos, playerName: p.name, playerOvr: p.ovr });
            }
          }
        }
        for (const item of offer.requesting) {
          const db = ROSTER_DB_2026[userAbbr];
          const idx = db?.players.findIndex(p => p.name === item.name && p.pos === item.pos) ?? -1;
          if (idx !== -1 && db) {
            const [p] = db.players.splice(idx, 1);
            if (p) {
              ROSTER_DB_2026[fromAbbr]?.players.push(p);
              if (!fr.completedTrades) fr.completedTrades = [];
              fr.completedTrades.push({ fromAbbr: userAbbr, toAbbr: fromAbbr, playerNum: p.num, playerPos: p.pos, playerName: p.name, playerOvr: p.ovr });
            }
          }
        }
        franchisePushFeed(fr, `AUTO-TRADE: Accepted deal with ${TEAMS[offer.fromTeamIdx]?.abbr}.`);
      }
    }
    fr.tradeOffers = []; // clear all after auto-resolve
  }

  private rFranchiseHub() {
    const ctx = this.ctx;
    const fr = this.state.franchise;
    // Apply any completed trades so roster/depth chart reflect them
    if (fr) this.applyCompletedTrades(fr);

    // ── Background ──
    const bg = ctx.createLinearGradient(0, 0, 0, CH);
    bg.addColorStop(0, "#07111f");
    bg.addColorStop(1, "#0d1e34");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CW, CH);

    // ── Header bar ──
    ctx.fillStyle = "#111e30";
    ctx.fillRect(0, 0, CW, 56);
    ctx.fillStyle = "#d4af37";
    ctx.fillRect(0, 0, CW, 3); // gold top accent line
    ctx.fillStyle = "#d4af37";
    ctx.font = "bold 18px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("FRANCHISE MODE", 16, 35);

    if (!fr) {
      ctx.fillStyle = "#fff";
      ctx.fillText("(no save)", 210, 35);
      return;
    }

    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.font = "13px sans-serif";
    ctx.fillText(`${fr.season} Season  ·  ${franchisePhaseLabel(fr.week)}`, 210, 35);
    this.rFranchiseEraBanner();

    // QUIT button
    ctx.fillStyle = "#1e0f0f";
    ctx.beginPath(); ctx.roundRect(CW - 98, 12, 88, 32, 4); ctx.fill();
    ctx.strokeStyle = "#cc3333"; ctx.lineWidth = 1;
    ctx.strokeRect(CW - 97.5, 12.5, 87, 31);
    ctx.fillStyle = "#ff7070";
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("✕  QUIT", CW - 54, 33);

    // ── LEFT COLUMN (x=14 .. 486) ──
    const LP = 14, LW = 472;

    // Team identity card
    const team = TEAMS[fr.userTeamIdx]!;
    const rec  = franchiseUserRecord(fr);
    ctx.fillStyle = team.primary;
    ctx.beginPath(); ctx.roundRect(LP, 64, LW, 82, 6); ctx.fill();
    // left accent stripe
    ctx.fillStyle = team.secondary;
    ctx.beginPath(); ctx.roundRect(LP, 64, 6, 82, [6, 0, 0, 6]); ctx.fill();
    // Team name
    ctx.fillStyle = team.textColor;
    ctx.font = "bold 22px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(team.city.toUpperCase(), LP + 20, 96);
    ctx.font = "bold 13px sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    // Staff Identity: when a custom/inherited staff profile exists, surface
    // the staff member's name + role on the team identity card. Falls back
    // to the original "(ROLE) · YOUR TEAM" line for old saves / march mode.
    const sp = fr.staffProfile;
    if (sp) {
      const roleShort: Record<string, string> = {
        hc: 'HEAD COACH', oc: 'OFF. COORDINATOR', dc: 'DEF. COORDINATOR',
        gm: 'GENERAL MANAGER', owner: 'OWNER',
      };
      ctx.fillText(`${staffDisplayName(sp).toUpperCase()}  ·  ${roleShort[sp.role] ?? 'STAFF'}`, LP + 20, 114);
    } else {
      ctx.fillText((fr.role ?? "COACH").toUpperCase() + "  ·  YOUR TEAM", LP + 20, 114);
    }
    // Record (large, right-aligned)
    ctx.fillStyle = team.textColor;
    ctx.font = "bold 30px sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(rec, LP + LW - 14, 105);

    // Matchup card
    const matchup = this.getUserCurrentMatchup();
    ctx.fillStyle = "#131f32";
    ctx.beginPath(); ctx.roundRect(LP, 154, LW, 98, 6); ctx.fill();
    ctx.strokeStyle = "rgba(212,175,55,0.25)"; ctx.lineWidth = 1;
    ctx.strokeRect(LP + 0.5, 154.5, LW - 1, 97);
    ctx.fillStyle = "#d4af37";
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(franchisePhaseLabel(fr.week).toUpperCase() + "  ·  NEXT MATCHUP", LP + 14, 172);
    if (matchup) {
      const userIsHome = matchup.homeIdx === fr.userTeamIdx;
      const oppIdx = userIsHome ? matchup.awayIdx : matchup.homeIdx;
      const opp = TEAMS[oppIdx]!;
      // Opponent color swatch
      ctx.fillStyle = opp.primary;
      ctx.beginPath(); ctx.roundRect(LP + 14, 178, 4, 44, 2); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 20px sans-serif";
      ctx.fillText(`${userIsHome ? 'vs' : '@'}  ${opp.city}`, LP + 26, 201);
      ctx.font = "12px sans-serif";
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.fillText(userIsHome ? "Home  ·  " + opp.abbr : "Away  ·  " + opp.abbr, LP + 26, 219);
      // Opponent record
      const all = computeStandings(fr);
      const oppRec = all.find(sr => sr.teamIdx === oppIdx);
      if (oppRec) {
        const rStr = oppRec.ties > 0
          ? `${oppRec.wins}-${oppRec.losses}-${oppRec.ties}`
          : `${oppRec.wins}-${oppRec.losses}`;
        ctx.textAlign = "right";
        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.font = "11px sans-serif";
        ctx.fillText(`Opp: ${rStr}`, LP + LW - 14, 219);
      }
    } else if (fr.champion !== null) {
      ctx.fillStyle = "#ffd700";
      ctx.font = "bold 16px sans-serif";
      ctx.fillText("Season Complete!", LP + 14, 205);
      ctx.fillStyle = "#fff";
      ctx.font = "12px sans-serif";
      ctx.fillText(`🏆  ${TEAMS[fr.champion]!.city} are champions`, LP + 14, 226);
    } else {
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.font = "13px sans-serif";
      ctx.fillText("Out of playoffs — sim remaining games.", LP + 14, 205);
    }

    // Defending champion strip
    const champAbbr = fr.defendingChampAbbr;
    const champTeam = TEAMS.find(t => t.abbr === champAbbr);
    if (champTeam) {
      ctx.fillStyle = "#100e08";
      ctx.beginPath(); ctx.roundRect(LP, 260, LW, 46, 6); ctx.fill();
      ctx.fillStyle = champTeam.primary;
      ctx.beginPath(); ctx.roundRect(LP, 260, 5, 46, [6, 0, 0, 6]); ctx.fill();
      ctx.fillStyle = "#d4af37";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`👑  DEFENDING CHAMPION  ·  ${fr.season - 1}`, LP + 16, 279);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 15px sans-serif";
      ctx.fillText(champTeam.city, LP + 16, 298);
    }

    // News ticker
    const items = fr.feed.slice(0, 3);
    const tickY = CH - 50;
    ctx.fillStyle = "#0b1624";
    ctx.beginPath(); ctx.roundRect(LP, tickY, LW, 42, 4); ctx.fill();
    ctx.fillStyle = "#d4af37";
    ctx.font = "bold 9px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("RECENT NEWS", LP + 12, tickY + 14);
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.font = "10px sans-serif";
    if (items.length > 0) {
      for (let ni = 0; ni < Math.min(items.length, 2); ni++) {
        let txt = items[ni]!;
        while (txt.length > 3 && ctx.measureText(txt).width > LW - 28) txt = txt.slice(0, -1);
        if (txt !== items[ni]) txt += "…";
        ctx.fillText(txt, LP + 12, tickY + 26 + ni * 13);
      }
    } else {
      ctx.fillStyle = "rgba(255,255,255,0.3)";
      ctx.font = "10px italic sans-serif";
      ctx.fillText("No news yet.", LP + 12, tickY + 28);
    }

    // ── RIGHT COLUMN — Action buttons ──
    const buttons = this.getHubButtons();
    const BX = 500, BW = CW - 500 - 10, BH = 32, BGAP = 6, B0Y = 62;
    for (let i = 0; i < buttons.length; i++) {
      const by = B0Y + i * (BH + BGAP);
      const btn = buttons[i]!;
      const isPlay = btn.id === 'play';
      const isSim  = btn.id === 'sim';

      // Button fill
      if (isPlay) {
        ctx.fillStyle = "#c8951a";
      } else if (isSim) {
        ctx.fillStyle = "#1a3a5c";
      } else {
        ctx.fillStyle = "#0f1e30";
      }
      ctx.beginPath(); ctx.roundRect(BX, by, BW, BH, 5); ctx.fill();

      // Border
      ctx.strokeStyle = isPlay ? "#ffd700" : "rgba(212,175,55,0.2)";
      ctx.lineWidth = isPlay ? 1.5 : 1;
      ctx.strokeRect(BX + 0.5, by + 0.5, BW - 1, BH - 1);

      // Label
      ctx.fillStyle = isPlay ? "#fff" : "rgba(255,255,255,0.85)";
      ctx.font = isPlay ? 'bold 13px sans-serif' : '12px sans-serif';
      ctx.textAlign = "left";
      ctx.fillText(btn.label, BX + 14, by + BH / 2 + 5);
    }
  }

  // ── STATS / MVP RACE / LEAGUE LEADERS ──────────────────────────────────
  private rFranchiseStats() {
    const ctx = this.ctx;
    const fr = this.state.franchise;
    if (!fr) return;
    ctx.fillStyle = "#0a1628";
    ctx.fillRect(0, 0, CW, CH);
    ctx.fillStyle = "#d4af37";
    ctx.font = "bold 22px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("STATS  •  MVP RACE  •  LEAGUE LEADERS", CW / 2, 32);
    // BACK button (top-left)
    ctx.fillStyle = "#1a2840";
    ctx.beginPath(); ctx.roundRect(14, 12, 82, 26, 4); ctx.fill();
    ctx.strokeStyle = "rgba(212,175,55,0.4)"; ctx.lineWidth = 1;
    ctx.strokeRect(14.5, 12.5, 81, 25);
    ctx.fillStyle = "#aac8ff"; ctx.font = 'bold 12px Arial'; ctx.textAlign = "left";
    ctx.fillText("◄ BACK", 26, 30);
    ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.font = "10px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("Click a player name to view their profile", CW / 2, 50);

    // MVP RACE column
    const drawList = (title: string, x: number, y: number, w: number, rows: LeaderRow[], unit: string) => {
      ctx.fillStyle = "#16243a";
      ctx.fillRect(x, y, w, 24);
      ctx.fillStyle = "#d4af37";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(title, x + 10, y + 17);
      ctx.font = "11px sans-serif";
      ctx.fillStyle = "#fff";
      const visible = rows.slice(0, 8);
      for (let i = 0; i < visible.length; i++) {
        const r = visible[i]!;
        const ry = y + 24 + i * 17 + 12;
        ctx.fillStyle = i === 0 ? "#ffd700" : "#fff";
        ctx.textAlign = "left";
        ctx.fillText(`${i + 1}. ${r.name}  (${r.abbr})`, x + 8, ry);
        ctx.textAlign = "right";
        ctx.fillText(`${r.value} ${unit}`, x + w - 8, ry);
      }
      if (visible.length === 0) {
        ctx.fillStyle = "rgba(255,255,255,0.4)";
        ctx.textAlign = "center";
        ctx.font = "11px italic sans-serif";
        ctx.fillText("(no data yet — sim some weeks)", x + w / 2, y + 64);
      }
    };

    const colW = 220, gap = 16;
    const totalW = colW * 4 + gap * 3;
    const startX = (CW - totalW) / 2;
    const top = 62;
    drawList("🏆  MVP RACE",      startX,                          top, colW, mvpRace(fr, 6),                            "pts");
    drawList("PASSING YDS",       startX + (colW + gap),           top, colW, leadersByCategory(fr, 'passYds', 6),       "yds");
    drawList("RUSHING YDS",       startX + (colW + gap) * 2,       top, colW, leadersByCategory(fr, 'rushYds', 6),       "yds");
    drawList("RECEIVING YDS",     startX + (colW + gap) * 3,       top, colW, leadersByCategory(fr, 'recYds', 6),        "yds");

    const top2 = 290;
    drawList("PASS TD",           startX,                          top2, colW, leadersByCategory(fr, 'passTD', 6),       "TD");
    drawList("RUSH TD",           startX + (colW + gap),           top2, colW, leadersByCategory(fr, 'rushTD', 6),       "TD");
    drawList("SACKS",             startX + (colW + gap) * 2,       top2, colW, leadersByCategory(fr, 'sacks', 6),        "sk");
    drawList("INTERCEPTIONS",     startX + (colW + gap) * 3,       top2, colW, leadersByCategory(fr, 'ints', 6),         "INT");

    // ── AWARDS & LEGACY ────────────────────────────────────────────────────
    const awdY = 466;
    ctx.fillStyle = "rgba(255,215,0,0.12)"; ctx.fillRect(0, awdY - 4, CW, 76);
    ctx.strokeStyle = "rgba(255,215,0,0.18)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, awdY - 4); ctx.lineTo(CW, awdY - 4); ctx.stroke();

    // Section label
    ctx.fillStyle = "#d4af37"; ctx.font = 'bold 11px "Arial Black",sans-serif';
    ctx.textAlign = "left"; ctx.fillText("SEASON AWARDS", startX, awdY + 11);

    // Coach of the Year — team with highest win%
    const standings = computeStandings(fr);
    const sorted = [...standings].sort((a, b) => winPct(b) - winPct(a));
    const coyTeam = sorted[0] ? TEAMS[sorted[0].teamIdx] : null;
    const coyPct  = sorted[0] ? winPct(sorted[0]) : 0;
    const coyWins = sorted[0] ? sorted[0].wins : 0;
    const coyLoss = sorted[0] ? sorted[0].losses : 0;

    // Rookie of the Year — top rusher or receiver from current season stats
    const rushers = leadersByCategory(fr, 'rushYds', 1);
    const recvrs  = leadersByCategory(fr, 'recYds', 1);
    const royRush = rushers[0];
    const royRecv = recvrs[0];
    // pick best combined stat
    const royEntry = (royRush?.value ?? 0) + 200 > (royRecv?.value ?? 0)
      ? royRush : royRecv;

    // Legacy score: lead rusher + lead receiver combined yardage × 0.01
    const passLeader = leadersByCategory(fr, 'passYds', 1)[0];
    const legacyTop = passLeader ?? royEntry;

    const awd: [string, string, string][] = [
      ["🏈  COACH OF THE YEAR",
        coyTeam ? `${coyTeam.city} ${coyTeam.name} HC` : "—",
        coyTeam ? `${coyWins}-${coyLoss}  (${(coyPct * 100).toFixed(0)}%)` : ""],
      ["⭐  ROOKIE OF THE YEAR",
        royEntry ? `${royEntry.name}  (${royEntry.abbr})` : "—",
        royEntry ? `${royEntry.value} ${royEntry.value === (royRush?.value ?? 0) && royEntry === royRush ? "rush yds" : "rec yds"}` : ""],
      ["🌟  LEGACY SCORE LEAD",
        legacyTop ? `${legacyTop.name}  (${legacyTop.abbr})` : "—",
        legacyTop ? `${(legacyTop.value * 0.12 + 50).toFixed(0)} pts` : ""],
    ];

    const awdColW = Math.floor(CW / 3) - 10;
    awd.forEach(([title, name, val], i) => {
      const ax = startX + i * (awdColW + 14);
      ctx.fillStyle = "rgba(255,255,255,0.04)"; ctx.beginPath();
      ctx.roundRect(ax, awdY + 18, awdColW, 50, 6); ctx.fill();
      ctx.strokeStyle = "rgba(255,215,0,0.20)"; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = "#e8c840"; ctx.font = 'bold 9px "Arial Black"'; ctx.textAlign = "left";
      ctx.fillText(title, ax + 8, awdY + 33);
      ctx.fillStyle = "#fff"; ctx.font = "bold 11px Arial";
      ctx.fillText(name, ax + 8, awdY + 49);
      ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.font = "10px Arial";
      ctx.fillText(val, ax + 8, awdY + 62);
    });

    // ── TEAM HISTORY ──────────────────────────────────────────────────────
    if (fr.history.length > 0) {
      const hY = awdY + 74;
      ctx.fillStyle = "#0c1a2e"; ctx.fillRect(startX, hY, totalW, 20);
      ctx.fillStyle = "#d4af37"; ctx.font = 'bold 10px "Arial Black"'; ctx.textAlign = "left";
      ctx.fillText("FRANCHISE HISTORY", startX + 6, hY + 14);
      const maxH = Math.min(fr.history.length, 3);
      for (let hi = 0; hi < maxH; hi++) {
        const rec = fr.history[fr.history.length - 1 - hi]!;
        const champ = TEAMS[rec.champion];
        const hy2 = hY + 20 + hi * 14;
        ctx.fillStyle = hi === 0 ? "#d4af37" : "rgba(255,255,255,0.60)";
        ctx.font = "10px Arial";
        const champStr = champ ? `${champ.abbr} won` : "—";
        ctx.fillText(`Season ${rec.season}:  ${champStr}  •  Your record: ${rec.userRecord}${rec.userWonChampionship ? "  🏆" : ""}`, startX + 6, hy2 + 11);
      }
    }
  }

  // ── FREE AGENCY ────────────────────────────────────────────────────────
  /** Visible row count + scroll state for FA list. */
  private faScroll = 0;
  private rFranchiseFreeAgency() {
    const ctx = this.ctx;
    const fr = this.state.franchise;
    if (!fr) return;
    ctx.fillStyle = "#0a1628";
    ctx.fillRect(0, 0, CW, CH);
    // Header
    ctx.fillStyle = "#1a2e4a";
    ctx.fillRect(0, 0, CW, 56);
    ctx.fillStyle = "#d4af37";
    ctx.font = "bold 22px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("FREE AGENCY", 18, 36);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 13px sans-serif";
    const team = TEAMS[fr.userTeamIdx]!;
    ctx.fillText(`Signing for: ${team.city} ${team.name}`, 220, 36);

    // Back button
    ctx.fillStyle = "#3a1a1a";
    ctx.fillRect(CW - 100, 14, 84, 28);
    ctx.fillStyle = "#ff8a8a";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("◀ BACK", CW - 58, 33);

    // Column headers
    const cols = [
      { label: "POS",    x: 30  },
      { label: "PLAYER", x: 80  },
      { label: "OVR",    x: 360 },
      { label: "ARCH",   x: 410 },
      { label: "ASK",    x: 600 },
      { label: "ACTION", x: 730 },
    ];
    ctx.fillStyle = "#d4af37";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "left";
    for (const c of cols) ctx.fillText(c.label, c.x, 78);
    ctx.fillStyle = "#1f3658";
    ctx.fillRect(20, 84, CW - 40, 1);

    // Rows (scrollable)
    const rowH = 28;
    const visibleRows = 14;
    const startIdx = Math.max(0, Math.min(this.faScroll, Math.max(0, fr.freeAgents.length - visibleRows)));
    this.faScroll = startIdx;
    const endIdx = Math.min(fr.freeAgents.length, startIdx + visibleRows);

    for (let i = startIdx; i < endIdx; i++) {
      const fa = fr.freeAgents[i]!;
      const y = 90 + (i - startIdx) * rowH;
      // Zebra
      if ((i - startIdx) % 2 === 0) {
        ctx.fillStyle = "rgba(255,255,255,0.03)";
        ctx.fillRect(20, y, CW - 40, rowH);
      }
      const dim = fa.signed ? "rgba(255,255,255,0.35)" : "#fff";
      ctx.fillStyle = dim;
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(fa.player.pos, cols[0]!.x, y + 19);
      ctx.font = "13px sans-serif";
      ctx.fillText(fa.player.name, cols[1]!.x, y + 19);
      // OVR colored by tier
      const ovr = fa.player.ovr;
      ctx.fillStyle = fa.signed ? "rgba(255,255,255,0.35)"
        : ovr >= 88 ? "#ffd700" : ovr >= 82 ? "#7af68a" : ovr >= 75 ? "#fff" : "#bbb";
      ctx.font = "bold 13px sans-serif";
      ctx.fillText(String(ovr), cols[2]!.x, y + 19);
      ctx.fillStyle = dim;
      ctx.font = "11px sans-serif";
      ctx.fillText(fa.player.arch ?? '—', cols[3]!.x, y + 19);
      ctx.font = "bold 12px sans-serif";
      ctx.fillText(`$${fa.salaryM}M`, cols[4]!.x, y + 19);
      // SIGN button or SIGNED label
      const bx = cols[5]!.x, by = y + 4, bw = 110, bh = 22;
      if (fa.signed) {
        ctx.fillStyle = "#1a3a1a";
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = "#7af68a";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "center";
        const owner = fa.signedTeamIdx !== undefined ? TEAMS[fa.signedTeamIdx]?.abbr ?? '' : '';
        ctx.fillText(`✓ SIGNED ${owner}`, bx + bw / 2, by + 15);
      } else {
        ctx.fillStyle = "#1f5838";
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = "#7af68a";
        ctx.lineWidth = 1;
        ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
        ctx.fillStyle = "#fff";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("SIGN", bx + bw / 2, by + 15);
      }
    }

    // Scroll hint + scrollbar
    if (fr.freeAgents.length > visibleRows) {
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.font = "10px sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(`Showing ${startIdx + 1}-${endIdx} of ${fr.freeAgents.length}  •  Scroll wheel`, CW - 30, CH - 14);
      // Up/Down buttons
      ctx.fillStyle = "#1f3658";
      ctx.fillRect(CW - 60, 90, 40, 28);
      ctx.fillRect(CW - 60, CH - 60, 40, 28);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 14px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("▲", CW - 40, 109);
      ctx.fillText("▼", CW - 40, CH - 41);
    }

    // Signed roster mini-panel (bottom-left)
    const signed = fr.signings[team.abbr] ?? [];
    if (signed.length > 0) {
      ctx.fillStyle = "#0d1a2c";
      ctx.fillRect(20, CH - 80, 460, 60);
      ctx.fillStyle = "#7af68a";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`✅ YOUR SIGNINGS (${signed.length})`, 32, CH - 60);
      ctx.fillStyle = "#fff";
      ctx.font = "11px sans-serif";
      const summary = signed.map(p => `${p.pos} ${p.name} (${p.ovr})`).slice(0, 4).join("  •  ");
      ctx.fillText(summary, 32, CH - 40);
    }
  }

  private checkFreeAgencyClick(mx: number, my: number) {
    const fr = this.state.franchise;
    if (!fr) { this.state.phase = "main_menu"; return; }
    // Back
    if (mx > CW - 100 && mx < CW - 16 && my > 14 && my < 42) {
      this.state.phase = "franchise_hub";
      return;
    }
    // Scroll buttons
    const visibleRows = 14;
    if (fr.freeAgents.length > visibleRows) {
      if (mx > CW - 60 && mx < CW - 20) {
        if (my > 90 && my < 118)         { this.faScroll = Math.max(0, this.faScroll - 5); return; }
        if (my > CH - 60 && my < CH - 32){ this.faScroll = Math.min(fr.freeAgents.length - visibleRows, this.faScroll + 5); return; }
      }
    }
    // SIGN buttons
    const rowH = 28;
    const startIdx = this.faScroll;
    const endIdx = Math.min(fr.freeAgents.length, startIdx + visibleRows);
    for (let i = startIdx; i < endIdx; i++) {
      const y = 90 + (i - startIdx) * rowH;
      const bx = 730, by = y + 4, bw = 110, bh = 22;
      if (mx > bx && mx < bx + bw && my > by && my < by + bh) {
        const fa = fr.freeAgents[i]!;
        if (!fa.signed) {
          if (signFreeAgent(fr, i, fr.userTeamIdx)) {
            saveFranchise(fr);
          }
        }
        return;
      }
    }
  }

  // ── STANDINGS RENDER (8 divisions in 2×4 grid) ─────────────────────────
  private rFranchiseStandings() {
    const ctx = this.ctx;
    const fr = this.state.franchise!;
    ctx.fillStyle = "#0a1628";
    ctx.fillRect(0, 0, CW, CH);
    ctx.fillStyle = "#d4af37";
    ctx.font = "bold 18px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`STANDINGS — ${franchisePhaseLabel(fr.week)}`, CW / 2, 28);
    const all = computeStandings(fr);
    const colW = (CW - 40) / 4, colH = (CH - 60) / 2;
    const divNames = ['AFC East','AFC North','AFC South','AFC West',
                      'NFC East','NFC North','NFC South','NFC West'];
    for (let d = 0; d < 8; d++) {
      const col = d % 4, row = Math.floor(d / 4);
      const x = 20 + col * colW, y = 50 + row * colH;
      ctx.fillStyle = "#16243a";
      ctx.fillRect(x, y, colW - 6, colH - 6);
      ctx.fillStyle = "#d4af37";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(divNames[d]!, x + 8, y + 16);
      const teams = sortByStandings(all.filter(s =>
        Math.floor(s.teamIdx / 4) === d));
      ctx.font = "11px monospace";
      for (let i = 0; i < teams.length; i++) {
        const s = teams[i]!;
        const t = TEAMS[s.teamIdx]!;
        const isUser = s.teamIdx === fr.userTeamIdx;
        ctx.fillStyle = isUser ? "#ffd700" : "#fff";
        const recStr = s.ties > 0 ? `${s.wins}-${s.losses}-${s.ties}` : `${s.wins}-${s.losses}`;
        ctx.fillText(`${(t.abbr+'  ').slice(0,4)} ${recStr.padStart(6)}  PD ${(s.pf-s.pa>=0?'+':'')+(s.pf-s.pa)}`,
          x + 8, y + 36 + i * 16);
      }
    }
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.font = "12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Click anywhere to return", CW / 2, CH - 8);
  }
  

  // ── SCHEDULE RENDER (user team's slate) ────────────────────────────────
  private rFranchiseSchedule() {
    const ctx = this.ctx;
    const fr = this.state.franchise!;
    ctx.fillStyle = "#0a1628";
    ctx.fillRect(0, 0, CW, CH);
    ctx.fillStyle = "#d4af37";
    ctx.font = "bold 18px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`SCHEDULE — ${TEAMS[fr.userTeamIdx]!.city} ${TEAMS[fr.userTeamIdx]!.name}`, CW / 2, 28);
    const games = fr.schedule.filter(m =>
      m.homeIdx === fr.userTeamIdx || m.awayIdx === fr.userTeamIdx)
      .sort((a, b) => a.week - b.week);
    ctx.font = "13px monospace";
    ctx.textAlign = "left";
    for (let i = 0; i < games.length; i++) {
      const m = games[i]!;
      const userHome = m.homeIdx === fr.userTeamIdx;
      const oppIdx = userHome ? m.awayIdx : m.homeIdx;
      const opp = TEAMS[oppIdx]!;
      const col = i < 9 ? 0 : 1;
      const row = i % 9;
      const x = 30 + col * (CW / 2 - 20);
      const y = 64 + row * 24;
      let line = `Wk ${String(m.week).padStart(2)}  ${userHome ? 'vs' : '@ '} ${opp.abbr.padEnd(4)} ${opp.name.slice(0, 10).padEnd(10)}`;
      if (m.played && m.homeScore !== null && m.awayScore !== null) {
        const us = userHome ? m.homeScore : m.awayScore;
        const op = userHome ? m.awayScore : m.homeScore;
        const won = us > op, tied = us === op;
        ctx.fillStyle = won ? "#7fff7f" : tied ? "#ffd700" : "#ff7f7f";
        line += ` ${won ? 'W' : tied ? 'T' : 'L'} ${us}-${op}`;
      } else {
        ctx.fillStyle = m.week === fr.week ? "#ffd700" : "rgba(255,255,255,0.85)";
        line += `  —`;
      }
      ctx.fillText(line, x, y);
    }
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.font = "12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Click anywhere to return", CW / 2, CH - 12);
  }

  // ── RESULTS RENDER (last simmed week) ──────────────────────────────────
  private rFranchiseResults() {
    const ctx = this.ctx;
    const fr = this.state.franchise!;
    ctx.fillStyle = "#0a1628";
    ctx.fillRect(0, 0, CW, CH);
    // BACK button
    ctx.fillStyle = "#1a2840"; ctx.beginPath(); ctx.roundRect(14, 12, 82, 26, 4); ctx.fill();
    ctx.strokeStyle = "rgba(212,175,55,0.4)"; ctx.lineWidth = 1; ctx.strokeRect(14.5, 12.5, 81, 25);
    ctx.fillStyle = "#aac8ff"; ctx.font = 'bold 12px Arial'; ctx.textAlign = "left";
    ctx.fillText("◄ BACK", 26, 30);
    ctx.fillStyle = "#d4af37";
    ctx.font = "bold 18px sans-serif";
    ctx.textAlign = "center";
    const weekLabel = fr.week <= 17 ? `WEEK ${fr.week - 1} RESULTS` : `PLAYOFF RESULTS`;
    ctx.fillText(weekLabel, CW / 2, 30);
    const results = this.state.franchiseSimResults;
    if (!results.length) {
      ctx.fillStyle = "#fff";
      ctx.font = "14px sans-serif";
      ctx.fillText("No recent simulated results.", CW / 2, CH / 2);
      return;
    }
    ctx.font = "13px monospace";
    ctx.textAlign = "left";
    for (let i = 0; i < results.length; i++) {
      const m = results[i]!;
      const home = TEAMS[m.homeIdx]!, away = TEAMS[m.awayIdx]!;
      const col = i < 8 ? 0 : 1;
      const row = i % 8;
      const x = 30 + col * (CW / 2 - 20);
      const y = 56 + row * 30;
      const userIn = m.homeIdx === fr.userTeamIdx || m.awayIdx === fr.userTeamIdx;
      // Highlight row
      if (userIn) {
        ctx.fillStyle = "rgba(255,215,0,0.10)";
        ctx.fillRect(x - 4, y - 16, CW / 2 - 32, 24);
      }
      ctx.fillStyle = userIn ? "#ffd700" : "#fff";
      const awayScore = m.awayScore ?? 0, homeScore = m.homeScore ?? 0;
      const winner = awayScore > homeScore ? 'away' : 'home';
      const line = `${away.abbr.padEnd(4)} ${String(awayScore).padStart(2)}  @  ${home.abbr.padEnd(4)} ${String(homeScore).padStart(2)}`;
      ctx.fillText(line, x, y);
      // Win/Loss dot
      const userTeam = fr.userTeamIdx;
      if (userIn) {
        const userWin = (m.homeIdx === userTeam && winner === 'home') || (m.awayIdx === userTeam && winner === 'away');
        ctx.fillStyle = userWin ? "#40e060" : "#f06060";
        ctx.beginPath(); ctx.arc(x - 10, y - 6, 4, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  private checkFranchiseResultsClick(mx: number, my: number) {
    this.state.phase = "franchise_hub";
  }

  // ── PLAYOFF BRACKET RENDER ─────────────────────────────────────────────
  private rFranchisePlayoffs() {
    const ctx = this.ctx;
    const fr = this.state.franchise!;
    ctx.fillStyle = "#0a1628";
    ctx.fillRect(0, 0, CW, CH);
    ctx.fillStyle = "#d4af37";
    ctx.font = "bold 18px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PLAYOFF BRACKET", CW / 2, 28);
    const rounds: { label: string; round: 'WC'|'DIV'|'CONF'|'SB' }[] = [
      { label: 'Wild Card',  round: 'WC' },
      { label: 'Divisional', round: 'DIV' },
      { label: 'Conf Champ', round: 'CONF' },
      { label: 'The Big Game', round: 'SB' },
    ];
    const colW = (CW - 40) / 4;
    for (let c = 0; c < rounds.length; c++) {
      const x = 20 + c * colW;
      ctx.fillStyle = "#d4af37";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(rounds[c]!.label, x + colW / 2, 56);
      const games = fr.playoffs.filter(m => m.round === rounds[c]!.round);
      ctx.font = "11px monospace";
      ctx.textAlign = "left";
      for (let i = 0; i < games.length; i++) {
        const m = games[i]!;
        const home = TEAMS[m.homeIdx]!, away = TEAMS[m.awayIdx]!;
        const y = 80 + i * 60;
        ctx.fillStyle = "#16243a";
        ctx.fillRect(x + 6, y, colW - 18, 50);
        const userIn = m.homeIdx === fr.userTeamIdx || m.awayIdx === fr.userTeamIdx;
        ctx.fillStyle = userIn ? "#ffd700" : "#fff";
        const aLine = `${away.abbr}${m.played ? '  ' + m.awayScore : ''}`;
        const hLine = `${home.abbr}${m.played ? '  ' + m.homeScore : ''}`;
        ctx.fillText(aLine, x + 14, y + 20);
        ctx.fillText(hLine, x + 14, y + 40);
      }
    }
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.font = "12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Click anywhere to return", CW / 2, CH - 12);
  }

  // ── CHAMPION RENDER ────────────────────────────────────────────────────
  private rFranchiseChampion() {
    const ctx = this.ctx;
    const fr = this.state.franchise!;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, CW, CH);
    if (fr.champion === null) return;
    const t = TEAMS[fr.champion]!;
    ctx.fillStyle = t.primary;
    ctx.fillRect(0, CH / 2 - 80, CW, 160);
    ctx.fillStyle = t.secondary;
    ctx.fillRect(0, CH / 2 - 80, CW, 6);
    ctx.fillRect(0, CH / 2 + 74, CW, 6);
    ctx.fillStyle = "#ffd700";
    ctx.font = "bold 26px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🏆 BIG GAME CHAMPIONS 🏆", CW / 2, CH / 2 - 30);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 38px sans-serif";
    ctx.fillText(`${t.city} ${t.name}`, CW / 2, CH / 2 + 18);
    if (fr.champion === fr.userTeamIdx) {
      ctx.fillStyle = "#ffd700";
      ctx.font = "bold 18px sans-serif";
      ctx.fillText("YOUR TEAM HAS WON IT ALL!", CW / 2, CH / 2 + 56);
    }
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.font = "12px sans-serif";
    ctx.fillText("Click to return to main menu", CW / 2, CH - 18);
  }

  // ═══════════════════════════════════════════════════════════════════════
  //  ROOKIE DRAFT UI
  // ═══════════════════════════════════════════════════════════════════════

  // ── Slot-select / new franchise flow state (transient) ─────────────────
  private _slotData: SaveSlotInfo[] | null = null;
  private _slotLoading = false;
  private _pendingSlotNum = 0;
  private _pendingEraId: EraId = 'modern';
  private _pendingRole: FranchiseRole = 'coach';
  // Staff-wizard transient state (cleared on entry, persisted to franchise on commit)
  private _staffWizStep: number = 0;
  private _staffDraft: import('./staffProfile').StaffProfile | null = null;

  // Transient draft state (not persisted)
  private draftScroll = 0;
  private draftSelectedProspectId: string | null = null;
  /** Counts down after each pick for the "ON STAGE" animation. */
  private draftStageTimer = 0;
  /** Last pick info for the on-stage celebration overlay. */
  private draftLastPick: { prospect: Prospect; teamIdx: number } | null = null;
  /** Auto-advance throttle for CPU picks (seconds between picks). */
  private draftCpuTimer = 0;
  private draftEditCursor = 0;

  /** Per-frame: drives CPU auto-picks and on-stage animation timing. */
  private tickDraft(dt: number) {
    const fr = this.state.franchise;
    if (!fr || !fr.draftClass) return;
    const dc = fr.draftClass;
    if (this.draftStageTimer > 0) this.draftStageTimer = Math.max(0, this.draftStageTimer - dt);
    if (dc.completed) return;
    if (this.draftStageTimer > 0) return;        // wait for animation to finish
    const onClock = teamOnClock(dc);
    if (onClock === null) return;
    if (onClock === fr.userTeamIdx) return;       // user picks manually
    this.draftCpuTimer += dt;
    // CPU picks every ~0.9s once stage clears
    if (this.draftCpuTimer >= 0.9) {
      this.draftCpuTimer = 0;
      const p = cpuPickProspect(onClock, dc, fr);
      if (p) {
        makePick(fr, dc, p, onClock);
        this.draftLastPick = { prospect: p, teamIdx: onClock };
        this.draftStageTimer = 1.4;
        if (dc.completed) {
          franchisePushFeed(fr, `🎓 The ${dc.year} rookie draft is in the books.`);
          saveFranchise(fr);
        }
      }
    }
  }

  // ── DRAFT LOBBY (pre-SB scouting + custom-class entry) ─────────────────
  private rFranchiseDraftLobby() {
    const ctx = this.ctx;
    const fr = this.state.franchise;
    if (!fr || !fr.draftClass) return;
    const dc = fr.draftClass;
    ctx.fillStyle = "#0a1628";
    ctx.fillRect(0, 0, CW, CH);
    // Header
    ctx.fillStyle = "#1a2e4a";
    ctx.fillRect(0, 0, CW, 56);
    ctx.fillStyle = "#d4af37";
    ctx.font = "bold 22px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`${dc.year} ROOKIE DRAFT  •  SCOUTING`, 18, 36);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 14px sans-serif";
    ctx.fillText(`Scout points: ${dc.scoutPoints}`, 460, 36);
    // Back
    ctx.fillStyle = "#3a1a1a"; ctx.fillRect(CW - 100, 14, 84, 28);
    ctx.fillStyle = "#ff8a8a"; ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("◀ BACK", CW - 58, 33);
    // Edit class button
    ctx.fillStyle = "#332244"; ctx.fillRect(CW - 240, 14, 130, 28);
    ctx.strokeStyle = "#cc99ff"; ctx.lineWidth = 1;
    ctx.strokeRect(CW - 239.5, 14.5, 129, 27);
    ctx.fillStyle = "#cc99ff"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("✎ EDIT CUSTOM CLASS", CW - 175, 33);

    // Big board column headers
    const headerY = 78;
    ctx.fillStyle = "#d4af37";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("RNK",      30,  headerY);
    ctx.fillText("PROSPECT", 75,  headerY);
    ctx.fillText("POS",      280, headerY);
    ctx.fillText("AGE",      320, headerY);
    ctx.fillText("OVR (est)",355, headerY);
    ctx.fillText("ARCH",     430, headerY);
    ctx.fillText("COLLEGE",  540, headerY);
    ctx.fillText("SCOUT %",  680, headerY);
    ctx.fillText("ACTION",   770, headerY);
    ctx.fillStyle = "#1f3658";
    ctx.fillRect(20, headerY + 5, CW - 40, 1);

    // List (sorted by scoutedOvr desc, undrafted only)
    const list = dc.prospects
      .filter(p => p.pickedBy === undefined)
      .sort((a, b) => b.scoutedOvr - a.scoutedOvr);
    const rowH = 24, visible = 16;
    const start = Math.max(0, Math.min(this.draftScroll, Math.max(0, list.length - visible)));
    this.draftScroll = start;
    const end = Math.min(list.length, start + visible);
    for (let i = start; i < end; i++) {
      const p = list[i]!;
      const y = headerY + 14 + (i - start) * rowH;
      // Selected row bg
      const isSel = this.draftSelectedProspectId === p.id;
      if (isSel) { ctx.fillStyle = "rgba(212,175,55,0.18)"; ctx.fillRect(20, y, CW - 40, rowH); }
      else if ((i - start) % 2 === 0) { ctx.fillStyle = "rgba(255,255,255,0.03)"; ctx.fillRect(20, y, CW - 40, rowH); }
      ctx.fillStyle = "#fff";
      ctx.font = "11px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`${i + 1}`, 30, y + 16);
      ctx.font = "bold 12px sans-serif";
      ctx.fillText(p.name, 75, y + 16);
      ctx.font = "11px sans-serif";
      ctx.fillText(p.pos, 280, y + 16);
      ctx.fillText(String(p.age), 320, y + 16);
      // OVR colored by tier
      ctx.fillStyle = p.scoutedOvr >= 88 ? "#ffd700" : p.scoutedOvr >= 82 ? "#7af68a" : p.scoutedOvr >= 75 ? "#fff" : "#bbb";
      ctx.font = "bold 12px sans-serif";
      // Show range when scoutGrade low (e.g. "78±8"); narrows as we scout
      const wobble = Math.max(0, Math.round(8 - p.scoutGrade / 12.5));
      const ovrTxt = wobble > 0 ? `${p.scoutedOvr}±${wobble}` : `${p.scoutedOvr}`;
      ctx.fillText(ovrTxt, 355, y + 16);
      ctx.fillStyle = "#fff";
      ctx.font = "10px sans-serif";
      ctx.fillText(p.arch, 430, y + 16);
      ctx.fillText(p.college, 540, y + 16);
      // Scout grade bar
      ctx.fillStyle = "#1f3658"; ctx.fillRect(680, y + 6, 70, 12);
      ctx.fillStyle = p.scoutGrade >= 75 ? "#7af68a" : p.scoutGrade >= 35 ? "#d4af37" : "#888";
      ctx.fillRect(680, y + 6, 70 * (p.scoutGrade / 100), 12);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${Math.round(p.scoutGrade)}%`, 715, y + 16);
      // SCOUT button
      const bx = 770, by = y + 3, bw = 80, bh = 18;
      const canScout = dc.scoutPoints >= 5 && p.scoutGrade < 100;
      ctx.fillStyle = canScout ? "#1f5838" : "#222";
      ctx.fillRect(bx, by, bw, bh);
      if (canScout) { ctx.strokeStyle = "#7af68a"; ctx.lineWidth = 1; ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1); }
      ctx.fillStyle = canScout ? "#fff" : "#666";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(p.scoutGrade >= 100 ? "MAXED" : "SCOUT (-5)", bx + bw / 2, by + 13);
    }

    // Scroll buttons
    if (list.length > visible) {
      ctx.fillStyle = "#1f3658"; ctx.fillRect(CW - 60, headerY + 14, 30, 24); ctx.fillRect(CW - 60, CH - 60, 30, 24);
      ctx.fillStyle = "#fff"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("▲", CW - 45, headerY + 30);
      ctx.fillText("▼", CW - 45, CH - 44);
    }

    // Footer hint
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.font = "11px sans-serif";
    ctx.textAlign = "center";
    if (fr.champion === null) {
      ctx.fillText("Scout prospects during the season — earn 5 points per week. Draft starts after The Big Game.", CW / 2, CH - 14);
    } else {
      // Big START DRAFT button
      const bx = CW / 2 - 110, by = CH - 56, bw = 220, bh = 42;
      ctx.fillStyle = "#1f5838"; ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = "#7af68a"; ctx.lineWidth = 2; ctx.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
      ctx.fillStyle = "#fff"; ctx.font = "bold 16px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("▶  START DRAFT", CW / 2, by + 27);
    }
  }

  private checkDraftLobbyClick(mx: number, my: number) {
    const fr = this.state.franchise;
    if (!fr || !fr.draftClass) { this.state.phase = "franchise_hub"; return; }
    const dc = fr.draftClass;
    // Back
    if (mx > CW - 100 && mx < CW - 16 && my > 14 && my < 42) { this.state.phase = "franchise_hub"; return; }
    // Edit class
    if (mx > CW - 240 && mx < CW - 110 && my > 14 && my < 42) { this.state.phase = "franchise_draft_class_edit"; return; }
    // Start draft (post-SB)
    if (fr.champion !== null) {
      const bx = CW / 2 - 110, by = CH - 56, bw = 220, bh = 42;
      if (mx > bx && mx < bx + bw && my > by && my < by + bh) {
        if (dc.draftOrder.length === 0) dc.draftOrder = computeDraftOrder(fr);
        this.state.phase = "franchise_draft";
        saveFranchise(fr);
        return;
      }
    }
    const list = dc.prospects.filter(p => p.pickedBy === undefined).sort((a, b) => b.scoutedOvr - a.scoutedOvr);
    const visible = 16, headerY = 78, rowH = 24;
    // Scroll
    if (list.length > visible) {
      if (mx > CW - 60 && mx < CW - 30) {
        if (my > headerY + 14 && my < headerY + 38) { this.draftScroll = Math.max(0, this.draftScroll - 5); return; }
        if (my > CH - 60 && my < CH - 36)            { this.draftScroll = Math.min(list.length - visible, this.draftScroll + 5); return; }
      }
    }
    // Row click → SCOUT
    const start = this.draftScroll;
    const end = Math.min(list.length, start + visible);
    for (let i = start; i < end; i++) {
      const y = headerY + 14 + (i - start) * rowH;
      if (my > y && my < y + rowH) {
        this.draftSelectedProspectId = list[i]!.id;
        const bx = 770, by = y + 3, bw = 80, bh = 18;
        if (mx > bx && mx < bx + bw && my > by && my < by + bh) {
          if (scoutProspect(dc, list[i]!.id, 5)) saveFranchise(fr);
        }
        return;
      }
    }
  }

  // ── DRAFT (live board with on-stage celebration) ───────────────────────
  private rFranchiseDraft() {
    const ctx = this.ctx;
    const fr = this.state.franchise;
    if (!fr || !fr.draftClass) return;
    const dc = fr.draftClass;
    ctx.fillStyle = "#06101e";
    ctx.fillRect(0, 0, CW, CH);

    // Header bar w/ pick clock
    ctx.fillStyle = "#1a2e4a";
    ctx.fillRect(0, 0, CW, 70);
    ctx.fillStyle = "#d4af37";
    ctx.font = "bold 22px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`${dc.year} BLF DRAFT`, 18, 32);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 14px sans-serif";
    ctx.fillText(`ROUND ${currentRound(dc)}  •  PICK ${pickInRound(dc)}  /  OVERALL #${dc.pickIdx + 1} of 224`, 18, 56);

    // On the clock
    const onClock = teamOnClock(dc);
    if (onClock !== null && !dc.completed) {
      const t = TEAMS[onClock]!;
      const isUser = onClock === fr.userTeamIdx;
      ctx.fillStyle = t.primary;
      ctx.fillRect(CW - 360, 8, 344, 54);
      ctx.fillStyle = t.secondary;
      ctx.fillRect(CW - 360, 8, 6, 54);
      ctx.fillStyle = "#fff";
      ctx.font = "11px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("ON THE CLOCK", CW - 348, 24);
      ctx.font = "bold 18px sans-serif";
      ctx.fillText(`${t.city} ${t.name}`, CW - 348, 46);
      if (isUser) {
        ctx.fillStyle = "#ffd700"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "right";
        ctx.fillText("⏰ YOU'RE UP", CW - 24, 58);
      }
    }

    // Quit button (top-right corner small)
    ctx.fillStyle = "#3a1a1a"; ctx.fillRect(CW - 70, 78, 56, 22);
    ctx.fillStyle = "#ff8a8a"; ctx.font = "bold 10px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("EXIT", CW - 42, 93);

    // ── Available board (left 2/3) ──
    const list = dc.prospects.filter(p => p.pickedBy === undefined).sort((a, b) => b.scoutedOvr - a.scoutedOvr);
    const rowH = 22, visible = 16;
    const start = Math.max(0, Math.min(this.draftScroll, Math.max(0, list.length - visible)));
    this.draftScroll = start;
    const end = Math.min(list.length, start + visible);
    const boardX = 12, boardY = 110, boardW = 580;
    ctx.fillStyle = "#0d1a2c"; ctx.fillRect(boardX, boardY - 24, boardW, 22);
    ctx.fillStyle = "#d4af37"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "left";
    ctx.fillText("BIG BOARD  (best available)", boardX + 8, boardY - 8);
    for (let i = start; i < end; i++) {
      const p = list[i]!;
      const y = boardY + (i - start) * rowH;
      if ((i - start) % 2 === 0) { ctx.fillStyle = "rgba(255,255,255,0.04)"; ctx.fillRect(boardX, y, boardW, rowH); }
      ctx.fillStyle = "#fff"; ctx.font = "10px sans-serif"; ctx.textAlign = "left";
      ctx.fillText(`${i + 1}`, boardX + 8, y + 15);
      ctx.font = "bold 12px sans-serif";
      ctx.fillText(p.name, boardX + 35, y + 15);
      ctx.font = "10px sans-serif";
      ctx.fillText(p.pos, boardX + 200, y + 15);
      ctx.fillStyle = p.scoutedOvr >= 88 ? "#ffd700" : p.scoutedOvr >= 82 ? "#7af68a" : "#fff";
      ctx.font = "bold 11px sans-serif";
      ctx.fillText(String(p.scoutedOvr), boardX + 240, y + 15);
      ctx.fillStyle = "#bbb"; ctx.font = "10px sans-serif";
      ctx.fillText(p.arch, boardX + 280, y + 15);
      ctx.fillText(p.college, boardX + 380, y + 15);
      // Draft button — only if user is on the clock
      if (onClock === fr.userTeamIdx && this.draftStageTimer === 0 && !dc.completed) {
        const bx = boardX + boardW - 80, by = y + 2, bw = 70, bh = 18;
        ctx.fillStyle = "#1f5838"; ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = "#7af68a"; ctx.lineWidth = 1; ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
        ctx.fillStyle = "#fff"; ctx.font = "bold 10px sans-serif"; ctx.textAlign = "center";
        ctx.fillText("DRAFT", bx + bw / 2, by + 13);
      }
    }
    // Scroll
    if (list.length > visible) {
      ctx.fillStyle = "#1f3658"; ctx.fillRect(boardX + boardW - 22, boardY, 18, 22); ctx.fillRect(boardX + boardW - 22, boardY + (visible - 1) * rowH, 18, 22);
      ctx.fillStyle = "#fff"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("▲", boardX + boardW - 13, boardY + 15);
      ctx.fillText("▼", boardX + boardW - 13, boardY + (visible - 1) * rowH + 15);
    }

    // ── Recent picks panel (right 1/3) ──
    const rx = 605, ry = boardY - 24, rw = CW - rx - 12;
    ctx.fillStyle = "#0d1a2c"; ctx.fillRect(rx, ry, rw, 22);
    ctx.fillStyle = "#d4af37"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "left";
    ctx.fillText("RECENT PICKS", rx + 8, ry + 14);
    const made = dc.prospects.filter(p => p.pickedBy !== undefined).sort((a, b) => (b.pickNum ?? 0) - (a.pickNum ?? 0));
    const rrows = 14;
    for (let i = 0; i < Math.min(rrows, made.length); i++) {
      const p = made[i]!;
      const y = ry + 26 + i * 22;
      const tm = TEAMS[p.pickedBy!]!;
      ctx.fillStyle = tm.primary; ctx.fillRect(rx, y, 4, 20);
      ctx.fillStyle = "#fff"; ctx.font = "10px sans-serif"; ctx.textAlign = "left";
      ctx.fillText(`#${p.pickNum}  ${tm.abbr}`, rx + 10, y + 13);
      ctx.font = "bold 11px sans-serif";
      ctx.fillText(p.name, rx + 90, y + 13);
      ctx.font = "10px sans-serif"; ctx.fillStyle = "#bbb";
      ctx.fillText(p.pos, rx + rw - 30, y + 13);
    }

    // Completion banner
    if (dc.completed) {
      ctx.fillStyle = "rgba(0,0,0,0.7)"; ctx.fillRect(0, 0, CW, CH);
      ctx.fillStyle = "#ffd700"; ctx.font = "bold 32px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("DRAFT COMPLETE", CW / 2, CH / 2 - 20);
      ctx.fillStyle = "#fff"; ctx.font = "16px sans-serif";
      ctx.fillText("Click EXIT to return to the hub.", CW / 2, CH / 2 + 16);
    }

    // ── On-stage celebration overlay ──
    if (this.draftStageTimer > 0 && this.draftLastPick) {
      const lp = this.draftLastPick;
      const t = TEAMS[lp.teamIdx]!;
      // Full-screen translucent overlay
      ctx.fillStyle = "rgba(6,16,30,0.78)"; ctx.fillRect(0, 0, CW, CH);
      // Stage backdrop with team color gradient
      const sx = CW / 2 - 320, sy = CH / 2 - 110, sw = 640, sh = 220;
      const grd = ctx.createLinearGradient(sx, sy, sx, sy + sh);
      grd.addColorStop(0, t.primary);
      grd.addColorStop(1, "#0a0a0a");
      ctx.fillStyle = grd; ctx.fillRect(sx, sy, sw, sh);
      ctx.strokeStyle = "#ffd700"; ctx.lineWidth = 3;
      ctx.strokeRect(sx + 1.5, sy + 1.5, sw - 3, sh - 3);
      // Spotlight pulse
      const pulse = 0.5 + 0.5 * Math.sin((1.4 - this.draftStageTimer) * 8);
      ctx.fillStyle = `rgba(255,255,180,${0.10 + 0.10 * pulse})`;
      ctx.beginPath();
      ctx.ellipse(CW / 2, sy + sh, sw * 0.55, sh * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      // Walking-in figure (animates left → podium center across the 1.4s)
      const tIn = Math.max(0, Math.min(1, 1 - this.draftStageTimer / 1.4));
      const figX = sx + 60 + tIn * (sw / 2 - 60);
      const figY = sy + sh - 60;
      // Body
      ctx.fillStyle = t.primary; ctx.fillRect(figX - 12, figY, 24, 36);
      ctx.strokeStyle = t.secondary; ctx.lineWidth = 2; ctx.strokeRect(figX - 12, figY, 24, 36);
      // Head
      ctx.fillStyle = "#f5d0a9"; ctx.beginPath(); ctx.arc(figX, figY - 8, 9, 0, Math.PI * 2); ctx.fill();
      // Jersey number
      ctx.fillStyle = "#fff"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center";
      ctx.fillText(String(lp.prospect.pickNum ?? '?'), figX, figY + 22);

      // Headline text
      ctx.fillStyle = "#ffd700"; ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center";
      ctx.fillText(`WITH THE #${lp.prospect.pickNum} PICK OF THE ${dc.year} DRAFT`, CW / 2, sy + 28);
      ctx.fillStyle = "#fff"; ctx.font = "bold 16px sans-serif";
      ctx.fillText(`THE ${t.city.toUpperCase()} ${t.name.toUpperCase()} SELECT...`, CW / 2, sy + 52);
      ctx.font = "bold 30px sans-serif"; ctx.fillStyle = "#fff";
      ctx.fillText(lp.prospect.name.toUpperCase(), CW / 2, sy + 96);
      ctx.font = "bold 14px sans-serif"; ctx.fillStyle = "#ffd700";
      ctx.fillText(`${lp.prospect.pos}  •  ${lp.prospect.college}  •  OVR ${lp.prospect.trueOvr}`, CW / 2, sy + 120);
      // Reaction text rotates by tier
      const reactions = lp.prospect.trueOvr >= 88
        ? ['ROOM ERUPTS! BIG-BOARD STEAL!', 'THE CROWD GOES WILD!', 'A FRANCHISE CORNERSTONE!']
        : lp.prospect.trueOvr >= 80
        ? ['SOLID SELECTION!', 'GOOD VALUE HERE!', 'FRONT OFFICE LOVES IT!']
        : ['INTRIGUING UPSIDE PICK', 'A DEVELOPMENTAL PROSPECT', 'COULD PAY OFF DOWN THE ROAD'];
      const reactIdx = Math.abs((lp.prospect.pickNum ?? 0)) % reactions.length;
      ctx.fillStyle = "#fff"; ctx.font = "italic 13px sans-serif";
      ctx.fillText(reactions[reactIdx]!, CW / 2, sy + sh - 14);
    }
  }

  private checkDraftClick(mx: number, my: number) {
    const fr = this.state.franchise;
    if (!fr || !fr.draftClass) { this.state.phase = "franchise_hub"; return; }
    const dc = fr.draftClass;
    // Exit
    if (mx > CW - 70 && mx < CW - 14 && my > 78 && my < 100) { this.state.phase = "franchise_hub"; saveFranchise(fr); return; }
    // Block input during animation
    if (this.draftStageTimer > 0) return;
    if (dc.completed) return;
    const onClock = teamOnClock(dc);
    if (onClock === null) return;
    const list = dc.prospects.filter(p => p.pickedBy === undefined).sort((a, b) => b.scoutedOvr - a.scoutedOvr);
    const visible = 16, rowH = 22, boardX = 12, boardY = 110, boardW = 580;
    // Scroll buttons
    if (list.length > visible && mx > boardX + boardW - 22 && mx < boardX + boardW - 4) {
      if (my > boardY && my < boardY + 22) { this.draftScroll = Math.max(0, this.draftScroll - 5); return; }
      if (my > boardY + (visible - 1) * rowH && my < boardY + visible * rowH) { this.draftScroll = Math.min(list.length - visible, this.draftScroll + 5); return; }
    }
    // DRAFT button (only when user is on clock)
    if (onClock !== fr.userTeamIdx) return;
    const start = this.draftScroll;
    const end = Math.min(list.length, start + visible);
    for (let i = start; i < end; i++) {
      const y = boardY + (i - start) * rowH;
      const bx = boardX + boardW - 80, by = y + 2, bw = 70, bh = 18;
      if (mx > bx && mx < bx + bw && my > by && my < by + bh) {
        const p = list[i]!;
        makePick(fr, dc, p, fr.userTeamIdx);
        this.draftLastPick = { prospect: p, teamIdx: fr.userTeamIdx };
        this.draftStageTimer = 1.6;
        franchisePushFeed(fr, `Drafted ${p.pos} ${p.name} (${p.college}) — pick #${p.pickNum}`);
        if (dc.completed) franchisePushFeed(fr, `🎓 The ${dc.year} rookie draft is in the books.`);
        saveFranchise(fr);
        return;
      }
    }
  }

  // ── DRAFT CLASS EDITOR (custom prospect tweaks) ────────────────────────
  private rFranchiseDraftEdit() {
    const ctx = this.ctx;
    const fr = this.state.franchise;
    if (!fr || !fr.draftClass) return;
    const dc = fr.draftClass;
    ctx.fillStyle = "#0a1628"; ctx.fillRect(0, 0, CW, CH);
    ctx.fillStyle = "#1a2e4a"; ctx.fillRect(0, 0, CW, 56);
    ctx.fillStyle = "#cc99ff"; ctx.font = "bold 20px sans-serif"; ctx.textAlign = "left";
    ctx.fillText("CUSTOM DRAFT CLASS EDITOR", 18, 36);
    ctx.fillStyle = "#fff"; ctx.font = "11px sans-serif";
    ctx.fillText("Edit name, position, or true OVR. Saved automatically.", 360, 36);
    // Back
    ctx.fillStyle = "#3a1a1a"; ctx.fillRect(CW - 100, 14, 84, 28);
    ctx.fillStyle = "#ff8a8a"; ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("◀ BACK", CW - 58, 33);

    // Headers
    ctx.fillStyle = "#d4af37"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "left";
    ctx.fillText("RNK",   30,  78);
    ctx.fillText("NAME",  75,  78);
    ctx.fillText("POS",   320, 78);
    ctx.fillText("OVR",   430, 78);
    ctx.fillText("ARCH",  560, 78);

    // Show first 16 by trueOvr desc, only undrafted
    const list = dc.prospects.filter(p => p.pickedBy === undefined).sort((a, b) => b.trueOvr - a.trueOvr);
    const rowH = 26, visible = 16;
    this.draftEditCursor = Math.max(0, Math.min(this.draftEditCursor, Math.max(0, list.length - visible)));
    const start = this.draftEditCursor;
    const end = Math.min(list.length, start + visible);
    for (let i = start; i < end; i++) {
      const p = list[i]!;
      const y = 88 + (i - start) * rowH;
      if ((i - start) % 2 === 0) { ctx.fillStyle = "rgba(255,255,255,0.03)"; ctx.fillRect(20, y, CW - 40, rowH); }
      ctx.fillStyle = "#fff"; ctx.font = "11px sans-serif"; ctx.textAlign = "left";
      ctx.fillText(`${i + 1}`, 30, y + 17);
      ctx.font = "bold 12px sans-serif";
      ctx.fillText(p.name, 75, y + 17);
      // POS cycle button
      ctx.fillStyle = "#1f3658"; ctx.fillRect(310, y + 4, 80, 18);
      ctx.fillStyle = "#fff"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center";
      ctx.fillText(`◀ ${p.pos} ▶`, 350, y + 17);
      // OVR -/+ buttons
      ctx.fillStyle = "#3a1a1a"; ctx.fillRect(420, y + 4, 18, 18);
      ctx.fillStyle = "#fff"; ctx.fillText("−", 429, y + 17);
      ctx.fillStyle = p.trueOvr >= 88 ? "#ffd700" : p.trueOvr >= 80 ? "#7af68a" : "#fff";
      ctx.font = "bold 14px sans-serif";
      ctx.fillText(String(p.trueOvr), 460, y + 18);
      ctx.fillStyle = "#1a3a1a"; ctx.fillRect(485, y + 4, 18, 18);
      ctx.fillStyle = "#fff"; ctx.font = "bold 11px sans-serif"; ctx.fillText("+", 494, y + 17);
      // Arch (display only — randomize button)
      ctx.fillStyle = "#332244"; ctx.fillRect(545, y + 4, 110, 18);
      ctx.strokeStyle = "#cc99ff"; ctx.lineWidth = 1; ctx.strokeRect(545.5, y + 4.5, 109, 17);
      ctx.fillStyle = "#cc99ff"; ctx.font = "bold 10px sans-serif"; ctx.textAlign = "center";
      ctx.fillText(`↻ ${p.arch}`, 600, y + 16);
      // Regenerate name button
      ctx.fillStyle = "#222"; ctx.fillRect(700, y + 4, 80, 18);
      ctx.fillStyle = "#aaa"; ctx.font = "bold 10px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("🎲 NAME", 740, y + 16);
    }

    // Scroll
    if (list.length > visible) {
      ctx.fillStyle = "#1f3658"; ctx.fillRect(CW - 60, 88, 30, 24); ctx.fillRect(CW - 60, CH - 60, 30, 24);
      ctx.fillStyle = "#fff"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("▲", CW - 45, 104);
      ctx.fillText("▼", CW - 45, CH - 44);
    }

    // Footer
    ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.font = "11px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("Cycle pos with arrows • adjust OVR with −/+ • randomize arch / name with the right buttons", CW / 2, CH - 14);
  }

  private checkDraftEditClick(mx: number, my: number) {
    const fr = this.state.franchise;
    if (!fr || !fr.draftClass) { this.state.phase = "franchise_hub"; return; }
    const dc = fr.draftClass;
    if (mx > CW - 100 && mx < CW - 16 && my > 14 && my < 42) { this.state.phase = "franchise_draft_lobby"; saveFranchise(fr); return; }
    const list = dc.prospects.filter(p => p.pickedBy === undefined).sort((a, b) => b.trueOvr - a.trueOvr);
    const visible = 16, rowH = 26;
    if (list.length > visible && mx > CW - 60 && mx < CW - 30) {
      if (my > 88 && my < 112)         { this.draftEditCursor = Math.max(0, this.draftEditCursor - 5); return; }
      if (my > CH - 60 && my < CH - 36){ this.draftEditCursor = Math.min(list.length - visible, this.draftEditCursor + 5); return; }
    }
    const POS_CYCLE: Position[] = ['QB','RB','WR','TE','LT','LG','C','RG','RT','LE','DT','RE','MLB','OLB','CB','FS','SS','K','P'];
    const start = this.draftEditCursor;
    const end = Math.min(list.length, start + visible);
    for (let i = start; i < end; i++) {
      const p = list[i]!;
      const y = 88 + (i - start) * rowH;
      // POS cycle (left half = back, right half = forward)
      if (mx > 310 && mx < 390 && my > y + 4 && my < y + 22) {
        const idx = POS_CYCLE.indexOf(p.pos);
        const dir = mx < 350 ? -1 : +1;
        const next = POS_CYCLE[(idx + dir + POS_CYCLE.length) % POS_CYCLE.length]!;
        p.pos = next;
        saveFranchise(fr); return;
      }
      // OVR -
      if (mx > 420 && mx < 438 && my > y + 4 && my < y + 22) {
        p.trueOvr = Math.max(50, p.trueOvr - 1);
        p.scoutedOvr = p.trueOvr;
        saveFranchise(fr); return;
      }
      // OVR +
      if (mx > 485 && mx < 503 && my > y + 4 && my < y + 22) {
        p.trueOvr = Math.min(99, p.trueOvr + 1);
        p.scoutedOvr = p.trueOvr;
        saveFranchise(fr); return;
      }
      // Randomize arch
      if (mx > 545 && mx < 655 && my > y + 4 && my < y + 22) {
        const archs: Archetype[] = ['Scrambler','Field General','Gunslinger','Mobile Passer','Power','Elusive','Receiving',
          'Deep Threat','Route Technician','Possession','Vertical','Blocking','Pass Protector','Run Blocker','Athletic',
          'Pass Rusher','Run Stopper','Ball Hawk','Hybrid','Power Leg','Accuracy','Directional'];
        p.arch = archs[Math.floor(Math.random() * archs.length)]!;
        saveFranchise(fr); return;
      }
      // Regenerate name (cycle pool)
      if (mx > 700 && mx < 780 && my > y + 4 && my < y + 22) {
        const FIRSTS = ['Tyrese','Marcus','Devin','Jalen','Cam','Drake','Trey','Khalil','Brock','Jaxon','Quinn'];
        const LASTS = ['Carter','Williams','Robinson','Henderson','Worthy','Bowers','Penix','Harrison','Daniels'];
        p.name = `${FIRSTS[Math.floor(Math.random() * FIRSTS.length)]} ${LASTS[Math.floor(Math.random() * LASTS.length)]}`;
        saveFranchise(fr); return;
      }
    }
  }

  // ═══════════════════════════════════════════════════════════════════════
  //  ADVANCED FRANCHISE — SLOT SELECT / ERA / ROLE / NEW TEAM  UI
  // ═══════════════════════════════════════════════════════════════════════

  private _drawFranchiseBg(title: string, subtitle = '') {
    const c = this.ctx; const W = CW; const H = CH;
    const grd = c.createLinearGradient(0,0,0,H);
    grd.addColorStop(0,'#05080f'); grd.addColorStop(1,'#0a1525');
    c.fillStyle = grd; c.fillRect(0,0,W,H);
    // grid lines
    c.strokeStyle='rgba(255,255,255,0.04)'; c.lineWidth=1;
    for(let x=0;x<W;x+=80){c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.stroke();}
    for(let y=0;y<H;y+=60){c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();}
    // header bar
    c.fillStyle='rgba(255,255,255,0.06)'; c.fillRect(0,0,W,52);
    c.font='bold 20px "Arial Black",sans-serif'; c.fillStyle='#e8d06a';
    c.textAlign='center'; c.fillText(title, W/2, 34);
    if (subtitle) {
      c.font='13px Arial,sans-serif'; c.fillStyle='rgba(255,255,255,0.55)';
      c.fillText(subtitle, W/2, 48);
    }
    // back button
    c.font='bold 13px Arial,sans-serif'; c.textAlign='left';
    c.fillStyle='rgba(255,255,255,0.18)'; c.beginPath();
    c.roundRect(14,14,80,26,5); c.fill();
    c.fillStyle='#fff'; c.fillText('← BACK', 24, 31);
  }

  private _backHit(mx:number,my:number){return mx>14&&mx<94&&my>14&&my<40;}

  // ── SLOT SELECT ──────────────────────────────────────────────────────────

  private rFranchiseSlotSelect() {
    const c = this.ctx; const W=CW; const H=CH;
    this._drawFranchiseBg('FRANCHISE SAVES','Choose a save slot to load or start a new franchise');
    const slots = this._slotData;
    if (this._slotLoading || !slots) {
      c.font='20px Arial,sans-serif'; c.fillStyle='rgba(255,255,255,0.6)';
      c.textAlign='center'; c.fillText('Loading saves…', W/2, H/2); return;
    }
    const cols=3; const rows=2;
    const cw=350; const ch=140; const gx=(W-cols*cw)/2/cols; const gy=20;
    const ox=(W-cols*(cw+gx*2))/2+gx;
    for(let i=0;i<6;i++){
      const col=i%cols; const row=Math.floor(i/cols);
      const sx=ox+col*(cw+gx*2); const sy=64+row*(ch+gy);
      const slot=slots[i];
      const empty=!slot?.saveData;
      // card bg
      c.fillStyle=empty?'rgba(255,255,255,0.05)':'rgba(30,60,100,0.55)';
      c.strokeStyle=empty?'rgba(255,255,255,0.12)':'rgba(100,160,255,0.40)';
      c.lineWidth=1.5; c.beginPath(); c.roundRect(sx,sy,cw,ch,8); c.fill(); c.stroke();
      c.textAlign='left';
      if(empty){
        c.font='bold 14px Arial,sans-serif'; c.fillStyle='rgba(255,255,255,0.35)';
        c.fillText(`SLOT ${i+1}  —  EMPTY`,sx+14,sy+28);
        // + NEW button
        c.fillStyle='rgba(100,200,120,0.18)'; c.beginPath(); c.roundRect(sx+cw-120,sy+ch-38,110,28,5); c.fill();
        c.strokeStyle='rgba(100,200,120,0.5)'; c.lineWidth=1; c.stroke();
        c.font='bold 12px Arial,sans-serif'; c.fillStyle='#7ef0a0'; c.textAlign='center';
        c.fillText('+ NEW FRANCHISE',sx+cw-65,sy+ch-18);
      } else {
        const era=getEra((slot!.eraId??'modern') as EraId);
        c.font='bold 15px "Arial Black",sans-serif'; c.fillStyle='#ffffff';
        c.textAlign='left'; c.fillText(`SLOT ${i+1}  ·  ${slot!.teamAbbr}`,sx+14,sy+24);
        c.font='13px Arial,sans-serif'; c.fillStyle='rgba(255,255,255,0.7)';
        c.fillText(`${era.label}  ·  ${slot!.role?.toUpperCase()??'COACH'}`,sx+14,sy+44);
        c.fillText(`Season ${slot!.season}  ·  Week ${slot!.week}`,sx+14,sy+62);
        if(slot!.displayName && slot!.displayName!=='Empty'){
          c.font='italic 12px Arial'; c.fillStyle='rgba(255,255,255,0.45)';
          c.fillText(`"${slot!.displayName}"`,sx+14,sy+80);
        }
        // LOAD button
        c.fillStyle='rgba(60,130,220,0.30)'; c.beginPath(); c.roundRect(sx+14,sy+ch-36,100,26,5); c.fill();
        c.strokeStyle='rgba(100,160,255,0.5)'; c.lineWidth=1; c.stroke();
        c.font='bold 12px Arial'; c.fillStyle='#7abcff'; c.textAlign='center';
        c.fillText('▶ LOAD',sx+64,sy+ch-17);
        // DELETE button
        c.fillStyle='rgba(200,60,60,0.20)'; c.beginPath(); c.roundRect(sx+126,sy+ch-36,100,26,5); c.fill();
        c.strokeStyle='rgba(200,80,80,0.4)'; c.lineWidth=1; c.stroke();
        c.fillStyle='#f08080';
        c.fillText('✕ DELETE',sx+176,sy+ch-17);
      }
    }
    c.textAlign='left';
  }

  private checkSlotSelectClick(mx:number,my:number){
    if(this._backHit(mx,my)){this.state.phase='main_menu';return;}
    const slots=this._slotData; if(!slots)return;
    const cols=3; const cw=280; const ch=150; const gx=15; const gy=16;
    const ox=(CW-cols*(cw+gx*2))/2+gx;
    for(let i=0;i<6;i++){
      const col=i%cols; const row=Math.floor(i/cols);
      const sx=ox+col*(cw+gx*2); const sy=64+row*(ch+gy);
      if(mx<sx||mx>sx+cw||my<sy||my>sy+ch)continue;
      const slot=slots[i];
      const empty=!slot?.saveData;
      if(empty){
        // + NEW FRANCHISE button hit
        if(mx>sx+cw-120&&my>sy+ch-38){
          this._pendingSlotNum=i; this.state.phase='franchise_new_era'; return;
        }
      } else {
        // LOAD button
        if(mx>sx+14&&mx<sx+114&&my>sy+ch-36&&my<sy+ch-10){
          this.loadSlotIntoState(slot!); return;
        }
        // DELETE button
        if(mx>sx+126&&mx<sx+226&&my>sy+ch-36&&my<sy+ch-10){
          void deleteSlot(getDeviceId(),i);
          this._slotData=[...slots]; this._slotData[i]={slotNum:i,displayName:'Empty',teamAbbr:'',eraId:'modern',role:'coach',season:2026,week:1,saveData:null};
          return;
        }
        // click anywhere else on card = LOAD
        this.loadSlotIntoState(slot!); return;
      }
    }
  }

  // ── ERA PICKER ───────────────────────────────────────────────────────────

  private rFranchiseNewEra() {
    const c=this.ctx; const W=CW;
    this._drawFranchiseBg('SELECT AN ERA','Each era brings different rules, team names, and gameplay modifiers');
    const cols=3; const cw=270; const ch=140; const gx=12; const gy=14;
    const ox=(W-cols*(cw+gx*2))/2+gx;
    ERAS.forEach((era,i)=>{
      const col=i%cols; const row=Math.floor(i/cols);
      const sx=ox+col*(cw+gx*2); const sy=64+row*(ch+gy);
      const sel=era.id===this._pendingEraId;
      c.fillStyle=sel?era.color+'cc':'rgba(255,255,255,0.06)';
      c.strokeStyle=sel?era.color:'rgba(255,255,255,0.15)';
      c.lineWidth=sel?2.5:1; c.beginPath(); c.roundRect(sx,sy,cw,ch,8); c.fill(); c.stroke();
      c.textAlign='left';
      c.font='bold 20px "Arial Black",sans-serif'; c.fillStyle='#ffffff';
      c.fillText(era.label,sx+14,sy+30);
      c.font='12px Arial'; c.fillStyle='rgba(255,255,255,0.65)';
      c.fillText(era.years,sx+14,sy+48);
      // wrap description
      const words=era.description.split(' '); let line=''; let ly=sy+68;
      c.font='12px Arial'; c.fillStyle='rgba(255,255,255,0.80)';
      for(const w of words){
        const test=line?line+' '+w:w;
        if(c.measureText(test).width>cw-28){c.fillText(line,sx+14,ly);line=w;ly+=16;}
        else line=test;
      }
      if(line)c.fillText(line,sx+14,ly);
      if(sel){c.font='bold 11px Arial';c.fillStyle='#fff';c.textAlign='right';c.fillText('✓ SELECTED',sx+cw-10,sy+20);}
    });
    // CONTINUE button
    const bx=W/2-100; const by=440;
    c.fillStyle='rgba(100,200,120,0.25)'; c.beginPath(); c.roundRect(bx,by,200,30,6); c.fill();
    c.strokeStyle='rgba(100,200,120,0.6)'; c.lineWidth=1.5; c.stroke();
    c.font='bold 14px "Arial Black"'; c.fillStyle='#7ef0a0'; c.textAlign='center';
    c.fillText('CONTINUE →',W/2,by+20);
    c.textAlign='left';
  }

  private checkNewEraClick(mx:number,my:number){
    if(this._backHit(mx,my)){this.state.phase='franchise_slot_select';return;}
    // Continue button
    if(mx>500&&mx<700&&my>440&&my<470){this.state.phase='franchise_new_role';return;}
    const cols=3; const cw=270; const ch=140; const gx=12; const gy=14;
    const ox=(CW-cols*(cw+gx*2))/2+gx;
    ERAS.forEach((era,i)=>{
      const col=i%cols; const row=Math.floor(i/cols);
      const sx=ox+col*(cw+gx*2); const sy=64+row*(ch+gy);
      if(mx>sx&&mx<sx+cw&&my>sy&&my<sy+ch){ this._pendingEraId=era.id; }
    });
  }

  // ── ROLE PICKER ──────────────────────────────────────────────────────────

  private rFranchiseNewRole() {
    const c=this.ctx; const W=CW;
    this._drawFranchiseBg('SELECT YOUR ROLE','How do you want to run your franchise?');
    const roles: {id:FranchiseRole;label:string;icon:string;desc:string;color:string}[]=[
      {id:'owner',label:'OWNER',icon:'🏟',desc:'Control the full organization. Manage finances, stadium upgrades, and ownership decisions that shape the entire franchise.',color:'#8B6914'},
      {id:'gm',label:'GENERAL MANAGER',icon:'📋',desc:'Build the roster through trades, scouting, and free agency. Focus on talent acquisition and roster construction.',color:'#2a5a9a'},
      {id:'coach',label:'HEAD COACH',icon:'📣',desc:'The classic experience. Call plays, set the gameplan, manage training camp, and lead your team to the championship.',color:'#1a6b3a'},
      {id:'march_to_october',label:'MARCH TO OCTOBER',icon:'⚡',desc:'Streamlined mode. Sim the full season and jump straight to your biggest games. Perfect for quick championship runs.',color:'#6b1a5a'},
    ];
    const cw=430; const ch=150; const gx=16; const gy=14;
    const ox=(W-2*(cw+gx))/2;
    roles.forEach((r,i)=>{
      const col=i%2; const row=Math.floor(i/2);
      const sx=ox+col*(cw+gx*2); const sy=72+row*(ch+gy);
      const sel=r.id===this._pendingRole;
      c.fillStyle=sel?r.color+'bb':'rgba(255,255,255,0.05)';
      c.strokeStyle=sel?r.color:'rgba(255,255,255,0.15)';
      c.lineWidth=sel?2.5:1; c.beginPath(); c.roundRect(sx,sy,cw,ch,8); c.fill(); c.stroke();
      c.textAlign='left';
      c.font='28px Arial'; c.fillStyle='#fff';
      c.fillText(r.icon,sx+16,sy+46);
      c.font='bold 17px "Arial Black",sans-serif'; c.fillStyle='#ffffff';
      c.fillText(r.label,sx+56,sy+32);
      const words=r.desc.split(' '); let line=''; let ly=sy+56;
      c.font='12px Arial'; c.fillStyle='rgba(255,255,255,0.80)';
      for(const w of words){
        const test=line?line+' '+w:w;
        if(c.measureText(test).width>cw-72){c.fillText(line,sx+56,ly);line=w;ly+=16;}
        else line=test;
      }
      if(line)c.fillText(line,sx+56,ly);
      if(sel){c.font='bold 11px Arial';c.fillStyle='#fff';c.textAlign='right';c.fillText('✓',sx+cw-10,sy+20);}
    });
    // CONTINUE
    const by=442;
    c.fillStyle='rgba(100,200,120,0.25)'; c.beginPath(); c.roundRect(W/2-100,by,200,30,6); c.fill();
    c.strokeStyle='rgba(100,200,120,0.6)'; c.lineWidth=1.5; c.stroke();
    c.font='bold 14px "Arial Black"'; c.fillStyle='#7ef0a0'; c.textAlign='center';
    c.fillText('CONTINUE →',W/2,by+20); c.textAlign='left';
  }

  private checkNewRoleClick(mx:number,my:number){
    if(this._backHit(mx,my)){this.state.phase='franchise_new_era';return;}
    if(mx>CW/2-100&&mx<CW/2+100&&my>442&&my<472){
      // March mode skips the staff wizard entirely
      if(this._pendingRole==='march_to_october'){this.state.phase='franchise_new_team';return;}
      this._staffDraft=null; this._staffWizStep=0;
      this.state.phase='franchise_staff_choice'; return;
    }
    const roles:FranchiseRole[]=['owner','gm','coach','march_to_october'];
    const cw=430; const gx=16; const ch=150; const gy=14;
    const ox=(CW-2*(cw+gx))/2;
    roles.forEach((r,i)=>{
      const col=i%2; const row=Math.floor(i/2);
      const sx=ox+col*(cw+gx*2); const sy=72+row*(ch+gy);
      if(mx>sx&&mx<sx+cw&&my>sy&&my<sy+ch) this._pendingRole=r;
    });
  }

  // ── TEAM PICKER (new franchise) ──────────────────────────────────────────

  private rFranchiseNewTeam() {
    const c=this.ctx; const W=CW; const H=CH;
    this._drawFranchiseBg('SELECT YOUR TEAM','Choose the franchise you want to build');
    const cols=8; const rows=4; const cw=110; const ch=74;
    const ox=(W-cols*cw)/2; const oy=62;
    for(let i=0;i<Math.min(32,TEAMS.length);i++){
      const t=TEAMS[i]!;
      const era=getEra(this._pendingEraId);
      const ov=era.teamOverrides[t.abbr];
      const dispCity=ov?.city??t.city; const dispName=ov?.name??t.name;
      const col=i%cols; const row=Math.floor(i/cols);
      const sx=ox+col*cw; const sy=oy+row*ch;
      c.fillStyle=t.primary+'cc';
      c.strokeStyle='rgba(255,255,255,0.18)'; c.lineWidth=1;
      c.beginPath(); c.roundRect(sx+2,sy+2,cw-4,ch-4,5); c.fill(); c.stroke();
      c.font='bold 14px "Arial Black",sans-serif'; c.fillStyle=t.textColor??'#fff';
      c.textAlign='center'; c.fillText(t.abbr,sx+cw/2,sy+28);
      c.font='10px Arial'; c.fillStyle='rgba(255,255,255,0.75)';
      c.fillText(dispCity,sx+cw/2,sy+44); c.fillText(dispName,sx+cw/2,sy+57);
    }
    c.textAlign='left';
  }

  private checkNewTeamClick(mx:number,my:number){
    if(this._backHit(mx,my)){this.state.phase='franchise_new_role';return;}
    const cols=8; const cw=110; const ch=74;
    const ox=(CW-cols*cw)/2; const oy=62;
    for(let i=0;i<Math.min(32,TEAMS.length);i++){
      const col=i%cols; const row=Math.floor(i/cols);
      const sx=ox+col*cw; const sy=oy+row*ch;
      if(mx>sx+2&&mx<sx+cw-2&&my>sy+2&&my<sy+ch-2){
        // Create new franchise
        const fr=createFranchise(i);
        fr.eraId=this._pendingEraId;
        fr.role=this._pendingRole;
        fr.slotNum=this._pendingSlotNum;
        fr.weeklyFocus='balanced';
        if(fr.role==='owner'){ fr.budget=200; fr.stadiumRating=50; }
        // Eagerly init draft class
        fr.draftClass=generateDraftClass(fr.season+1);
        fr.draftClass.scoutPoints=0;
        const t=TEAMS[i]!; const era=getEra(this._pendingEraId);
        const ov=era.teamOverrides[t.abbr];
        fr.displayName=`${ov?.city??t.city} ${fr.season}`;
        // Attach the staff identity profile if the user built/inherited one
        if(this._staffDraft){
          // For inherited profiles, fill name from the team's coaching staff
          if(!this._staffDraft.isCustom && !this._staffDraft.name){
            const coaching = ROSTER_DB_2026[t.abbr]?.coaching;
            const inheritedName =
              this._staffDraft.role==='hc'? (coaching?.hc ?? `${t.city} HC`) :
              this._staffDraft.role==='oc'? (coaching?.ocName ?? `${t.city} OC`) :
              this._staffDraft.role==='dc'? (coaching?.dcName ?? `${t.city} DC`) :
              this._staffDraft.role==='gm'? `${t.city} GM` :
              `${t.city} Owner`;
            this._staffDraft.name = inheritedName;
            // Also split into first/last so the v3A name fields stay populated for later edits
            const parts = inheritedName.split(/\s+/);
            if (parts.length >= 2) {
              this._staffDraft.firstName = parts[0]!;
              this._staffDraft.lastName  = parts.slice(1).join(' ');
            } else {
              this._staffDraft.displayName = inheritedName;
            }
          }
          fr.staffProfile = this._staffDraft;
        }
        saveFranchise(fr);
        this.state.franchise=fr;
        void this.persistCurrentSlot();
        this._staffDraft=null;
        this.state.phase='franchise_hub';
        return;
      }
    }
  }

  // ── OWNER OFFICE ─────────────────────────────────────────────────────────

  private rFranchiseOwner() {
    const c=this.ctx; const W=CW; const H=CH; const fr=this.state.franchise;
    if(!fr)return;
    const era=getEra((fr.eraId??'modern') as EraId);
    this._drawFranchiseBg(`OWNER OFFICE  ·  ${TEAMS[fr.userTeamIdx]?.abbr}`,`${era.label} Era`);
    // Left panel: Finance
    const lx=40; const ly=66; const lw=500; const lh=380;
    c.fillStyle='rgba(255,255,255,0.04)'; c.strokeStyle='rgba(255,255,255,0.12)';
    c.lineWidth=1; c.beginPath(); c.roundRect(lx,ly,lw,lh,8); c.fill(); c.stroke();
    c.font='bold 15px "Arial Black"'; c.fillStyle='#e8d06a'; c.textAlign='left';
    c.fillText('💰 FINANCES',lx+16,ly+26);
    const budget=fr.budget??200;
    c.font='13px Arial'; c.fillStyle='rgba(255,255,255,0.8)';
    c.fillText(`Available Budget:  $${budget}M`,lx+16,ly+55);
    c.fillText(`Salary Cap Remaining:  $${Math.max(0,248-Math.round(budget*0.6))}M`,lx+16,ly+75);
    // Bar
    c.fillStyle='rgba(255,255,255,0.1)'; c.beginPath(); c.roundRect(lx+16,ly+90,lw-32,18,4); c.fill();
    c.fillStyle='#e8d06a'; c.beginPath(); c.roundRect(lx+16,ly+90,Math.max(8,(budget/300)*(lw-32)),18,4); c.fill();
    c.font='11px Arial'; c.fillStyle='rgba(255,255,255,0.5)';
    c.fillText(`$${budget}M / $300M`,lx+16,ly+122);
    // Revenue actions
    const acts=[
      {label:'🎟 Increase Ticket Prices (+$15M, -5 fan rating)', cost:-15, id:'tickets'},
      {label:'📺 Sign TV Deal (+$30M, 1-time)', cost:-30, id:'tvdeal'},
      {label:'🏋 Player Bonuses (-$20M, +3 all ratings next season)', cost:20, id:'bonuses'},
    ];
    acts.forEach((a,idx)=>{
      const ay=ly+148+idx*52;
      c.fillStyle='rgba(255,255,255,0.07)'; c.beginPath(); c.roundRect(lx+16,ay,lw-32,40,5); c.fill();
      c.strokeStyle='rgba(255,255,255,0.12)'; c.stroke();
      c.font='12px Arial'; c.fillStyle='rgba(255,255,255,0.85)'; c.fillText(a.label,lx+28,ay+16);
      c.fillStyle='rgba(100,200,120,0.22)'; c.beginPath(); c.roundRect(lx+lw-96,ay+8,74,24,4); c.fill();
      c.font='bold 11px Arial'; c.fillStyle='#7ef0a0'; c.textAlign='right';
      c.fillText('EXECUTE',lx+lw-28,ay+25); c.textAlign='left';
    });
    // Right panel: Stadium
    const rx=lx+lw+24; const ry=ly; const rw=W-rx-40;
    c.fillStyle='rgba(255,255,255,0.04)'; c.strokeStyle='rgba(255,255,255,0.12)';
    c.lineWidth=1; c.beginPath(); c.roundRect(rx,ry,rw,lh,8); c.fill(); c.stroke();
    c.font='bold 15px "Arial Black"'; c.fillStyle='#e8d06a'; c.textAlign='left';
    c.fillText('🏟 STADIUM',rx+16,ry+26);
    const sRating=fr.stadiumRating??50;
    c.font='13px Arial'; c.fillStyle='rgba(255,255,255,0.8)';
    c.fillText(`Stadium Rating: ${sRating}/100`,rx+16,ry+55);
    c.fillStyle='rgba(255,255,255,0.1)'; c.beginPath(); c.roundRect(rx+16,ry+66,rw-32,14,4); c.fill();
    const sColor=sRating>=80?'#7ef0a0':sRating>=50?'#e8d06a':'#f08080';
    c.fillStyle=sColor; c.beginPath(); c.roundRect(rx+16,ry+66,(sRating/100)*(rw-32),14,4); c.fill();
    const homeMod=(sRating/100)*4+1; // +1 to +5 home advantage pts
    c.font='11px Arial'; c.fillStyle='rgba(255,255,255,0.5)';
    c.fillText(`Home Advantage: +${homeMod.toFixed(1)} sim pts`,rx+16,ry+96);
    // Upgrade tiers
    const tiers=[
      {label:'New End-Zone Displays',cost:30,boost:10,id:'displays'},
      {label:'Luxury Field Turf',cost:20,boost:5,id:'turf'},
      {label:'Expanded Seating (+$25M/yr)',cost:50,boost:15,id:'seats'},
    ];
    tiers.forEach((t,idx)=>{
      const ay=ry+112+idx*58;
      c.fillStyle='rgba(255,255,255,0.06)'; c.beginPath(); c.roundRect(rx+16,ay,rw-32,46,5); c.fill();
      c.strokeStyle='rgba(255,255,255,0.10)'; c.stroke();
      c.font='12px Arial'; c.fillStyle='rgba(255,255,255,0.85)'; c.fillText(t.label,rx+28,ay+16);
      c.font='11px Arial'; c.fillStyle='rgba(255,255,255,0.5)';
      c.fillText(`Cost: $${t.cost}M  ·  +${t.boost} Stadium Rating`,rx+28,ay+32);
      const canAfford=budget>=t.cost;
      c.fillStyle=canAfford?'rgba(100,200,120,0.22)':'rgba(120,120,120,0.15)';
      c.beginPath(); c.roundRect(rx+rw-96,ay+10,74,26,4); c.fill();
      c.font='bold 11px Arial'; c.fillStyle=canAfford?'#7ef0a0':'#888'; c.textAlign='right';
      c.fillText(canAfford?'UPGRADE':'NEED $',rx+rw-22,ay+28); c.textAlign='left';
    });
    // Back to hub
    c.fillStyle='rgba(255,255,255,0.10)'; c.beginPath(); c.roundRect(lx,440,100,28,5); c.fill();
    c.font='bold 12px Arial'; c.fillStyle='#fff'; c.textAlign='center'; c.fillText('← HUB',lx+50,458);
    c.textAlign='left';
  }

  private checkOwnerClick(mx:number,my:number){
    if(this._backHit(mx,my)||( mx>40&&mx<140&&my>440&&my<468)){this.state.phase='franchise_hub';return;}
    const fr=this.state.franchise; if(!fr)return;
    const budget=fr.budget??200; const lx=40; const ly=66; const lw=500;
    // Finance actions
    const acts=[{cost:-15,id:'tickets'},{cost:-30,id:'tvdeal'},{cost:20,id:'bonuses'}];
    acts.forEach((a,idx)=>{
      const ay=ly+148+idx*52;
      if(mx>lx+lw-96&&mx<lx+lw-22&&my>ay+8&&my<ay+32){
        if(a.id==='tvdeal'||a.id==='tickets') fr.budget=(fr.budget??200)+Math.abs(a.cost);
        else fr.budget=Math.max(0,(fr.budget??200)-a.cost);
        saveFranchise(fr); void this.persistCurrentSlot();
      }
    });
    // Stadium upgrades
    const rx=lx+lw+24; const rw=CW-rx-40;
    const tiers=[{cost:30,boost:10},{cost:20,boost:5},{cost:50,boost:15}];
    tiers.forEach((t,idx)=>{
      const ay=ly+112+idx*58;
      if(mx>rx+rw-96&&mx<rx+rw-22&&my>ay+10&&my<ay+36){
        if((fr.budget??200)>=t.cost){
          fr.budget=(fr.budget??200)-t.cost;
          fr.stadiumRating=Math.min(100,(fr.stadiumRating??50)+t.boost);
          saveFranchise(fr); void this.persistCurrentSlot();
        }
      }
    });
  }

  // ── GM OPERATIONS ────────────────────────────────────────────────────────

  private rFranchiseGM() {
    const c=this.ctx; const W=CW; const fr=this.state.franchise;
    if(!fr)return;
    const t=TEAMS[fr.userTeamIdx]!;
    this._drawFranchiseBg(`GM OPERATIONS  ·  ${t.abbr}`,`Season ${fr.season}  ·  Week ${fr.week}`);
    // Left: Roster rating overview
    const lx=40; const ly=66; const lw=500;
    c.fillStyle='rgba(255,255,255,0.04)'; c.strokeStyle='rgba(255,255,255,0.12)';
    c.lineWidth=1; c.beginPath(); c.roundRect(lx,ly,lw,380,8); c.fill(); c.stroke();
    c.font='bold 15px "Arial Black"'; c.fillStyle='#e8d06a'; c.textAlign='left';
    c.fillText('📊 ROSTER OVERVIEW',lx+16,ly+26);
    const posList:Array<[string,string]>=[['QB','Quarterback'],['RB','Running Back'],['WR','Wide Receiver'],
      ['TE','Tight End'],['LT','Left Tackle'],['MLB','Linebacker'],['CB','Cornerback'],['S','Safety']];
    posList.forEach(([pos,label],idx)=>{
      const ry2=ly+52+idx*36;
      // Get top OVR at position from roster db
      const rdb=ROSTER_DB_2026[t.abbr];
      const best=rdb?.players.filter(p=>p.pos===pos||p.pos.startsWith(pos)).sort((a,b)=>b.ovr-a.ovr)[0];
      const ovr=best?.ovr??70;
      const barW=Math.round(((ovr-60)/40)*200);
      c.font='12px Arial'; c.fillStyle='rgba(255,255,255,0.75)'; c.fillText(label,lx+16,ry2+13);
      c.fillStyle='rgba(255,255,255,0.1)'; c.beginPath(); c.roundRect(lx+180,ry2,200,14,3); c.fill();
      const col=ovr>=85?'#7ef0a0':ovr>=75?'#e8d06a':'#f08080';
      c.fillStyle=col; c.beginPath(); c.roundRect(lx+180,ry2,barW,14,3); c.fill();
      c.font='bold 11px Arial'; c.fillStyle=col; c.textAlign='right';
      c.fillText(`${ovr}`,lx+395,ry2+12); c.textAlign='left';
    });
    // Right: Trade offers
    const rx=lx+lw+24; const rw=CW-rx-40;
    c.fillStyle='rgba(255,255,255,0.04)'; c.strokeStyle='rgba(255,255,255,0.12)';
    c.lineWidth=1; c.beginPath(); c.roundRect(rx,ly,rw,380,8); c.fill(); c.stroke();
    c.font='bold 15px "Arial Black"'; c.fillStyle='#e8d06a'; c.textAlign='left';
    c.fillText('📨 TRADE OFFERS',rx+16,ly+26);
    const trades=fr.tradeOffers?.filter(o=>o.expires>=fr.week)??[];
    if(trades.length===0){
      c.font='13px Arial'; c.fillStyle='rgba(255,255,255,0.4)';
      c.fillText('No active trade offers.',rx+16,ly+60);
      c.fillText('CPU teams will propose deals as the season progresses.',rx+16,ly+78);
    } else {
      trades.slice(0,4).forEach((trade,idx)=>{
        const ty2=ly+50+idx*76;
        const fromT=TEAMS[trade.fromTeamIdx];
        c.fillStyle='rgba(255,255,255,0.06)'; c.beginPath(); c.roundRect(rx+12,ty2,rw-24,66,5); c.fill();
        c.strokeStyle='rgba(255,255,255,0.12)'; c.stroke();
        c.font='bold 12px Arial'; c.fillStyle='#fff';
        c.fillText(`From: ${fromT?.abbr}  ·  Expires Wk ${trade.expires}`,rx+22,ty2+16);
        c.font='11px Arial'; c.fillStyle='rgba(100,220,120,0.9)';
        c.fillText(`THEY OFFER: ${trade.offering.map(p=>`${p.name} (${p.pos} ${p.ovr})`).join(', ')}`,rx+22,ty2+32);
        c.fillStyle='rgba(220,100,100,0.9)';
        c.fillText(`THEY WANT: ${trade.requesting.map(p=>`${p.name} (${p.pos} ${p.ovr})`).join(', ')}`,rx+22,ty2+47);
        const good=trade.valueDelta>=0;
        c.fillStyle=good?'rgba(100,200,120,0.22)':'rgba(200,100,100,0.22)';
        c.beginPath(); c.roundRect(rx+rw-108,ty2+8,46,22,4); c.fill();
        c.font='bold 10px Arial'; c.fillStyle=good?'#7ef0a0':'#f08080'; c.textAlign='right';
        c.fillText('ACCEPT',rx+rw-66,ty2+23); c.textAlign='left';
        c.fillStyle='rgba(180,180,180,0.15)'; c.beginPath(); c.roundRect(rx+rw-58,ty2+8,46,22,4); c.fill();
        c.font='bold 10px Arial'; c.fillStyle='#bbb'; c.textAlign='right';
        c.fillText('DECLINE',rx+rw-16,ty2+23); c.textAlign='left';
      });
    }
    // back
    c.fillStyle='rgba(255,255,255,0.10)'; c.beginPath(); c.roundRect(40,442,100,28,5); c.fill();
    c.font='bold 12px Arial'; c.fillStyle='#fff'; c.textAlign='center'; c.fillText('← HUB',90,460);
    c.textAlign='left';
  }

  private checkGMClick(mx:number,my:number){
    if(this._backHit(mx,my)||(mx>40&&mx<140&&my>442&&my<470)){this.state.phase='franchise_hub';return;}
    const fr=this.state.franchise; if(!fr)return;
    const lw=500; const lx=40; const ly=66; const rx=lx+lw+24; const rw=CW-rx-40;
    const trades=fr.tradeOffers?.filter(o=>o.expires>=fr.week)??[];
    trades.slice(0,4).forEach((trade,idx)=>{
      const ty2=ly+50+idx*76;
      // ACCEPT
      if(mx>rx+rw-108&&mx<rx+rw-66&&my>ty2+8&&my<ty2+30){
        fr.tradeOffers=fr.tradeOffers?.filter(t=>t.id!==trade.id);
        saveFranchise(fr); void this.persistCurrentSlot();
      }
      // DECLINE
      if(mx>rx+rw-58&&mx<rx+rw-16&&my>ty2+8&&my<ty2+30){
        fr.tradeOffers=fr.tradeOffers?.filter(t=>t.id!==trade.id);
        saveFranchise(fr);
      }
    });
  }

  // ── COACH CENTER ─────────────────────────────────────────────────────────

  private rFranchiseCoach() {
    const c=this.ctx; const W=CW; const fr=this.state.franchise;
    if(!fr)return;
    const t=TEAMS[fr.userTeamIdx]!;
    this._drawFranchiseBg(`COACH CENTER  ·  ${t.abbr}`,`Season ${fr.season}  ·  Week ${fr.week}`);
    const lx=40; const ly=66; const lw=520;
    c.fillStyle='rgba(255,255,255,0.04)'; c.strokeStyle='rgba(255,255,255,0.12)';
    c.lineWidth=1; c.beginPath(); c.roundRect(lx,ly,lw,380,8); c.fill(); c.stroke();
    c.font='bold 15px "Arial Black"'; c.fillStyle='#e8d06a'; c.textAlign='left';
    c.fillText('🏋 TRAINING CAMP',lx+16,ly+26);
    c.font='12px Arial'; c.fillStyle='rgba(255,255,255,0.6)';
    c.fillText('Focus this week\'s practice on one position group.',lx+16,ly+48);
    c.fillText('+3 OVR applied to that group for 1 week.',lx+16,ly+64);
    const groups=[
      {label:'QB  —  Quarterbacks',id:'QB',icon:'🎯'},
      {label:'RB  —  Running Backs',id:'RB',icon:'💨'},
      {label:'WR  —  Wide Receivers',id:'WR',icon:'🏃'},
      {label:'OL  —  Offensive Line',id:'OL',icon:'🛡'},
      {label:'DL  —  Defensive Line',id:'DL',icon:'💪'},
      {label:'LB  —  Linebackers',id:'LB',icon:'⚡'},
      {label:'DB  —  Defensive Backs',id:'DB',icon:'🔒'},
    ];
    groups.forEach((g,idx)=>{
      const gy2=ly+82+idx*40;
      const sel=fr.trainingBoost===g.id;
      c.fillStyle=sel?'rgba(100,200,120,0.22)':'rgba(255,255,255,0.06)';
      c.strokeStyle=sel?'rgba(100,200,120,0.6)':'rgba(255,255,255,0.12)';
      c.lineWidth=sel?1.5:1; c.beginPath(); c.roundRect(lx+16,gy2,lw-32,32,5); c.fill(); c.stroke();
      c.font='13px Arial'; c.fillStyle='#fff'; c.fillText(`${g.icon}  ${g.label}`,lx+28,gy2+20);
      if(sel){c.font='bold 11px Arial';c.fillStyle='#7ef0a0';c.textAlign='right';
        c.fillText('✓ SELECTED',lx+lw-20,gy2+20);c.textAlign='left';}
    });
    // Right: coaching staff panel
    const rx=lx+lw+24; const rw=CW-rx-40;
    c.fillStyle='rgba(255,255,255,0.04)'; c.strokeStyle='rgba(255,255,255,0.12)';
    c.lineWidth=1; c.beginPath(); c.roundRect(rx,ly,rw,380,8); c.fill(); c.stroke();
    c.font='bold 15px "Arial Black"'; c.fillStyle='#e8d06a'; c.textAlign='left';
    c.fillText('👔 COACHING STAFF',rx+16,ly+26);
    const rdb=ROSTER_DB_2026[t.abbr];
    const staff=rdb?.coaching;
    if(staff){
      const fields:[string,string][]=[
        ['Head Coach',staff.hc],['Offense',staff.off],['Defense',staff.def],
        ['4th Down Aggr.',`${staff.fourthDownAggression}/100`],
        ['Tempo',staff.tempo],
      ];
      if(staff.ocName) fields.push(['OC',staff.ocName]);
      if(staff.dcName) fields.push(['DC',staff.dcName]);
      fields.forEach(([k,v],idx)=>{
        const fy=ly+52+idx*36;
        c.font='11px Arial'; c.fillStyle='rgba(255,255,255,0.5)'; c.fillText(k,rx+16,fy);
        c.font='bold 12px Arial'; c.fillStyle='rgba(255,255,255,0.9)'; c.fillText(v,rx+130,fy);
      });
    }
    // Gameplan shortcut
    c.fillStyle='rgba(100,160,255,0.20)'; c.beginPath(); c.roundRect(rx+16,ly+310,rw-32,46,6); c.fill();
    c.strokeStyle='rgba(100,160,255,0.5)'; c.lineWidth=1.5; c.stroke();
    c.font='bold 14px Arial'; c.fillStyle='#7abcff'; c.textAlign='center';
    c.fillText('🎯  SET WEEKLY GAMEPLAN',rx+rw/2,ly+340); c.textAlign='left';
    // back
    c.fillStyle='rgba(255,255,255,0.10)'; c.beginPath(); c.roundRect(40,442,100,28,5); c.fill();
    c.font='bold 12px Arial'; c.fillStyle='#fff'; c.textAlign='center'; c.fillText('← HUB',90,460);
    c.textAlign='left';
  }

  private checkCoachClick(mx:number,my:number){
    if(this._backHit(mx,my)||(mx>40&&mx<140&&my>442&&my<470)){this.state.phase='franchise_hub';return;}
    const fr=this.state.franchise; if(!fr)return;
    const lx=40; const ly=66; const lw=520;
    const groups=['QB','RB','WR','OL','DL','LB','DB'];
    groups.forEach((id,idx)=>{
      const gy2=ly+82+idx*40;
      if(mx>lx+16&&mx<lx+lw-16&&my>gy2&&my<gy2+32){
        fr.trainingBoost=(fr.trainingBoost===id)?undefined:id;
        saveFranchise(fr);
      }
    });
    // Gameplan shortcut
    const rx=lx+lw+24; const rw=CW-rx-40;
    if(mx>rx+16&&mx<rx+rw-16&&my>ly+310&&my<ly+356){
      this.state.phase='franchise_gameplan'; return;
    }
  }

  // ── WEEKLY GAMEPLAN ──────────────────────────────────────────────────────

  private rFranchiseGameplan() {
    const c=this.ctx; const W=CW; const fr=this.state.franchise;
    if(!fr)return;
    this._drawFranchiseBg('WEEKLY GAMEPLAN','Choose your team\'s focus this week — applied when you play your game');
    const options: {id:WeeklyFocus;label:string;icon:string;effect:string;desc:string}[]=[
      {id:'balanced',label:'BALANCED',icon:'⚖',effect:'No modifier',desc:'Standard game plan. No specific focus — your base team attributes apply.'},
      {id:'power_run',label:'POWER RUN',icon:'🏃',effect:'+6% Speed Threshold',desc:'Extra emphasis on run blocking and burst. Your ball carriers get more field to work with this week.'},
      {id:'pass_rush',label:'PASS RUSH',icon:'💨',effect:'+12% AI Pass Rush',desc:'Heavy DL blitz packages. Your front four will have elevated pressure on the opponent QB.'},
      {id:'run_stop',label:'RUN STOP',icon:'🛡',effect:'+8% AI Run Defense',desc:'Stack the box and key on ball carriers. Stops the run but may leave gaps in pass coverage.'},
      {id:'cover_2',label:'COVER 2',icon:'🔒',effect:'+6% Coverage / INT',desc:'Zone discipline focus. Defenders read and react faster, generating more turnover opportunities.'},
      {id:'tempo',label:'TEMPO',icon:'⚡',effect:'+4% Pace / Spread',desc:'No-huddle hurry-up schemes. Faster play clock resets and quicker athlete movement keep defenses off-balance.'},
    ];
    const cols=3; const cw=270; const ch=130; const gx=12; const gy=14;
    const ox=(W-cols*(cw+gx*2))/2+gx;
    const cur=fr.weeklyFocus??'balanced';
    options.forEach((opt,i)=>{
      const col=i%cols; const row=Math.floor(i/cols);
      const sx=ox+col*(cw+gx*2); const sy=66+row*(ch+gy);
      const sel=opt.id===cur;
      c.fillStyle=sel?'rgba(100,200,120,0.22)':'rgba(255,255,255,0.05)';
      c.strokeStyle=sel?'rgba(100,200,120,0.7)':'rgba(255,255,255,0.15)';
      c.lineWidth=sel?2:1; c.beginPath(); c.roundRect(sx,sy,cw,ch,8); c.fill(); c.stroke();
      c.textAlign='left';
      c.font='24px Arial'; c.fillStyle='#fff'; c.fillText(opt.icon,sx+14,sy+38);
      c.font='bold 14px "Arial Black"'; c.fillStyle='#fff'; c.fillText(opt.label,sx+50,sy+26);
      c.font='bold 11px Arial'; c.fillStyle=sel?'#7ef0a0':'rgba(200,220,255,0.7)';
      c.fillText(opt.effect,sx+50,sy+42);
      const words=opt.desc.split(' '); let line=''; let ly=sy+64;
      c.font='11px Arial'; c.fillStyle='rgba(255,255,255,0.70)';
      for(const w of words){
        const test=line?line+' '+w:w;
        if(c.measureText(test).width>cw-24){c.fillText(line,sx+14,ly);line=w;ly+=15;}else line=test;
      }
      if(line)c.fillText(line,sx+14,ly);
      if(sel){c.font='bold 10px Arial';c.fillStyle='#7ef0a0';c.textAlign='right';
        c.fillText('✓ ACTIVE',sx+cw-8,sy+18);c.textAlign='left';}
    });
    // SAVE GAMEPLAN
    const bx=W/2-110; const by=440;
    c.fillStyle='rgba(100,200,120,0.25)'; c.beginPath(); c.roundRect(bx,by,220,30,6); c.fill();
    c.strokeStyle='rgba(100,200,120,0.6)'; c.lineWidth=1.5; c.stroke();
    c.font='bold 14px "Arial Black"'; c.fillStyle='#7ef0a0'; c.textAlign='center';
    c.fillText('✓ SAVE GAMEPLAN',W/2,by+20); c.textAlign='left';
  }

  private checkGameplanClick(mx:number,my:number){
    if(this._backHit(mx,my)){this.state.phase='franchise_hub';return;}
    const fr=this.state.franchise; if(!fr)return;
    // Save button
    if(mx>490&&mx<710&&my>440&&my<470){
      saveFranchise(fr); void this.persistCurrentSlot();
      this.state.phase='franchise_hub'; return;
    }
    const focuses:WeeklyFocus[]=['balanced','power_run','pass_rush','run_stop','cover_2','tempo'];
    const cols=3; const cw=270; const ch=130; const gx=12; const gy=14;
    const ox=(CW-cols*(cw+gx*2))/2+gx;
    focuses.forEach((id,i)=>{
      const col=i%cols; const row=Math.floor(i/cols);
      const sx=ox+col*(cw+gx*2); const sy=66+row*(ch+gy);
      if(mx>sx&&mx<sx+cw&&my>sy&&my<sy+ch){ fr.weeklyFocus=id; }
    });
  }

  // ── HUB ERA/ROLE BANNER (drawn on top of existing hub) ──────────────────

  /** Draws the era + role context banner into the hub header area. */
  private rFranchiseEraBanner() {
    const c=this.ctx; const fr=this.state.franchise; if(!fr)return;
    const era=getEra((fr.eraId??'modern') as EraId);
    const roleLabel:Record<string,string>={
      owner:'🏟 OWNER',gm:'📋 GM',coach:'📣 COACH',march_to_october:'⚡ MARCH TO OCTOBER',
    };
    const rl=roleLabel[fr.role??'coach']??'📣 COACH';
    const pill=`${era.shortLabel} ERA  ·  ${rl}`;
    c.font='bold 11px Arial';
    const pw=c.measureText(pill).width+24;
    c.fillStyle=era.color+'88'; c.beginPath(); c.roundRect(CW-pw-14,4,pw,22,5); c.fill();
    c.strokeStyle=era.color; c.lineWidth=1; c.stroke();
    c.fillStyle='#fff'; c.textAlign='right';
    c.fillText(pill,CW-14-6,18); c.textAlign='left';
  }

  // ── ROSTER STATS ─────────────────────────────────────────────────────────

  private rFranchiseRoster() {
    const ctx = this.ctx, fr = this.state.franchise;
    if (!fr) return;
    const teamIdx = this._frTeamViewIdx ?? fr.userTeamIdx;
    const abbr = TEAMS[teamIdx]?.abbr ?? '';
    this._drawFranchiseBg('ROSTER STATS', abbr);

    // ── BACK button
    ctx.fillStyle = '#1a2840'; ctx.beginPath(); ctx.roundRect(14, 12, 82, 26, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(212,175,55,0.4)'; ctx.lineWidth = 1; ctx.strokeRect(14.5, 12.5, 81, 25);
    ctx.fillStyle = '#aac8ff'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'left';
    ctx.fillText('◄ BACK', 26, 30);

    // ── Team selector row (y=56)
    const selY = 56;
    const team = TEAMS[teamIdx];
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(0, selY - 2, CW, 22);
    ctx.fillStyle = '#aac8ff'; ctx.font = 'bold 18px Arial'; ctx.textAlign = 'center';
    ctx.fillText('◄', 26, selY + 15);
    ctx.fillText('►', CW - 26, selY + 15);
    ctx.fillStyle = '#0c1320'; ctx.beginPath(); ctx.roundRect(52, 54, 116, 24, 4); ctx.fill();
    ctx.strokeStyle = '#d4af37'; ctx.strokeRect(52.5, 54.5, 115, 23);
    ctx.fillStyle = '#d4af37'; ctx.font = 'bold 10px Arial'; ctx.fillText('TEAM WHEEL', 110, 70);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px Arial';
    ctx.fillText(`${team?.city ?? ''} ${team?.name ?? ''}  (${abbr})`, CW / 2, selY + 15);

    const roster = ROSTER_DB_2026[abbr];
    if (!roster) {
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.font = '14px Arial';
      ctx.fillText('No roster data.', CW / 2, CH / 2); ctx.textAlign = 'left'; return;
    }
    const POS_ORDER = ['QB','RB','WR','TE','OL','DL','LB','CB','S','K','P'];
    const sorted = [...roster.players].sort((a, b) => {
      const ai = POS_ORDER.indexOf(a.pos) === -1 ? 99 : POS_ORDER.indexOf(a.pos);
      const bi = POS_ORDER.indexOf(b.pos) === -1 ? 99 : POS_ORDER.indexOf(b.pos);
      return ai !== bi ? ai - bi : b.ovr - a.ovr;
    });

    // Header row
    const hx = 20, hy = 82, rh = 21;
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(hx, hy, CW - 40, rh);
    ctx.font = 'bold 10px Arial'; ctx.fillStyle = '#FFE500'; ctx.textAlign = 'left';
    ctx.fillText('#',    hx + 4,  hy + 14);
    ctx.fillText('POS',  hx + 26, hy + 14);
    ctx.fillText('NAME', hx + 62, hy + 14);
    ctx.textAlign = 'center';
    ctx.fillText('OVR',  hx + 240, hy + 14);
    ctx.fillText('SPD',  hx + 278, hy + 14);
    ctx.fillText('AWR',  hx + 316, hy + 14);
    ctx.fillText('ARCH', hx + 380, hy + 14);
    ctx.fillText('YDS',  hx + 460, hy + 14);
    ctx.fillText('TDs',  hx + 510, hy + 14);
    ctx.textAlign = 'left';

    const maxRows = Math.floor((CH - hy - rh - 4) / rh);
    sorted.slice(0, maxRows).forEach((p, i) => {
      const ry = hy + rh + i * rh;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'transparent';
      ctx.fillRect(hx, ry, CW - 40, rh);
      const ovrColor = p.ovr >= 90 ? '#7ef0a0' : p.ovr >= 75 ? '#FFE500' : p.ovr >= 60 ? '#fff' : '#f08080';
      ctx.fillStyle = 'rgba(255,255,255,0.70)'; ctx.font = '10px Arial'; ctx.textAlign = 'left';
      ctx.fillText(String(p.num), hx + 4, ry + 14);
      ctx.fillStyle = '#aac8ff';
      ctx.fillText(p.pos, hx + 26, ry + 14);
      ctx.fillStyle = '#e8f4ff';
      ctx.fillText(p.name, hx + 62, ry + 14);
      ctx.textAlign = 'center';
      ctx.fillStyle = ovrColor;
      ctx.fillText(String(p.ovr), hx + 240, ry + 14);
      ctx.fillStyle = 'rgba(255,255,255,0.60)';
      ctx.fillText(String(p.spd ?? 70), hx + 278, ry + 14);
      ctx.fillText(String(p.awr ?? 70), hx + 316, ry + 14);
      ctx.fillStyle = '#e8d06a';
      ctx.fillText(p.arch ?? '—', hx + 380, ry + 14);
      const key = `${abbr}|${p.num}|${p.pos}`;
      const st = fr.seasonStats?.[key];
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      if (st) {
        const yds = (st.passYds ?? 0) + (st.rushYds ?? 0) + (st.recYds ?? 0);
        const tds = (st.passTD ?? 0) + (st.rushTD ?? 0) + (st.recTD ?? 0);
        ctx.fillText(yds > 0 ? String(yds) : '—', hx + 460, ry + 14);
        ctx.fillText(tds > 0 ? String(tds) : '—', hx + 510, ry + 14);
      } else {
        ctx.fillText('—', hx + 460, ry + 14);
        ctx.fillText('—', hx + 510, ry + 14);
      }
      ctx.textAlign = 'left';
    });
  }

  // ── ROSTER VIEW CLICK HANDLER ─────────────────────────────────────────────
  private checkFranchiseRosterViewClick(mx: number, my: number): void {
    const fr = this.state.franchise; if (!fr) { this.state.phase = 'franchise_hub'; return; }
    const teamIdx = this._frTeamViewIdx ?? fr.userTeamIdx;
    // BACK
    if (mx > 14 && mx < 96 && my > 12 && my < 38) { this.state.phase = 'franchise_hub'; return; }
    // Team selector arrows (y=54..78)
    if (my > 54 && my < 78) {
      const n = TEAMS.length;
      if (mx < 50) { this._frTeamViewIdx = (teamIdx - 1 + n) % n; return; }
      if (mx > CW - 50) { this._frTeamViewIdx = (teamIdx + 1) % n; return; }
    }
    // Player row click → profile
    const abbr = TEAMS[teamIdx]?.abbr ?? '';
    const roster = ROSTER_DB_2026[abbr]; if (!roster) return;
    const POS_ORDER = ['QB','RB','WR','TE','OL','DL','LB','CB','S','K','P'];
    const sorted = [...roster.players].sort((a, b) => {
      const ai = POS_ORDER.indexOf(a.pos) === -1 ? 99 : POS_ORDER.indexOf(a.pos);
      const bi = POS_ORDER.indexOf(b.pos) === -1 ? 99 : POS_ORDER.indexOf(b.pos);
      return ai !== bi ? ai - bi : b.ovr - a.ovr;
    });
    const hx = 20, hy = 82, rh = 21;
    const maxRows = Math.floor((CH - hy - rh - 4) / rh);
    const rows = sorted.slice(0, maxRows);
    for (let i = 0; i < rows.length; i++) {
      const ry = hy + rh + i * rh;
      if (my > ry && my < ry + rh && mx > hx && mx < CW - 20) {
        const p = rows[i]!;
        this.state.profilePlayer = { name: p.name, abbr, pos: p.pos, num: p.num, age: (p as any).age ?? 27, ovr: p.ovr };
        this._profileReturnPhase = 'franchise_roster';
        this.state.phase = 'player_profile';
        return;
      }
    }
  }

  // ── DEPTH CHART CLICK HANDLER ─────────────────────────────────────────────
  private checkFranchiseDepthChartClick(mx: number, my: number) {
    const fr = this.state.franchise;
    if (!fr) { this.state.phase = 'franchise_hub'; return; }
    const teamIdx = this._frTeamViewIdx ?? fr.userTeamIdx;
    // BACK button
    if (mx > 14 && mx < 96 && my > 12 && my < 38) { this.state.phase = 'franchise_hub'; return; }
    // Team selector arrows (y=54..78)
    if (my > 54 && my < 78) {
      const n = TEAMS.length;
      if (mx < 50) { this._frTeamViewIdx = (teamIdx - 1 + n) % n; return; }
      if (mx > CW - 50) { this._frTeamViewIdx = (teamIdx + 1) % n; return; }
      return;
    }
    // Player card click — scan depth chart layout
    const abbr = TEAMS[teamIdx]?.abbr ?? '';
    const rosterDB = ROSTER_DB_2026[abbr]; if (!rosterDB) return;
    const groups = [
      { positions: [{ pos:"QB",depth:3},{ pos:"RB",depth:4},{ pos:"WR",depth:5},{ pos:"TE",depth:3},{ pos:"OL",depth:5}]},
      { positions: [{ pos:"DL",depth:5},{ pos:"LB",depth:4},{ pos:"CB",depth:4},{ pos:"S",depth:3}]},
      { positions: [{ pos:"K",depth:2},{ pos:"P",depth:2}]},
    ];
    const leftX = 48, colWidth = 460;
    let y = 94; // matches rFranchiseDepthChart start y
    for (const group of groups) {
      y += 32; // group title
      for (const slot of group.positions) {
        const players = this.getPlayersByPos(rosterDB.players, slot.pos)
          .sort((a,b) => b.ovr - a.ovr).slice(0, slot.depth);
        // check each player card hitbox
        players.forEach((p, i) => {
          const x = leftX + 88 + i * 172;
          if (mx > x - 8 && mx < x - 8 + 160 && my > y - 4 && my < y + 20) {
            this.state.profilePlayer = { name: p.name, abbr, pos: p.pos, num: p.num, age: (p as any).age ?? 27, ovr: p.ovr };
            this._profileReturnPhase = 'franchise_depthchart';
            this.state.phase = 'player_profile';
          }
        });
        y += 34;
      }
      y += 22;
    }
  }

  // ====================== DEPTH CHART HELPERS ======================

  private getPlayersByPos(players: RatedPlayer[], posGroup: string): RatedPlayer[] {
    return players.filter(p => {
      if (posGroup === 'DL') return ['LE', 'RE', 'DT'].includes(p.pos);
      if (posGroup === 'LB') return ['MLB', 'OLB'].includes(p.pos);
      if (posGroup === 'S')  return ['FS', 'SS'].includes(p.pos);
      if (posGroup === 'OL') return ['LT','LG','C','RG','RT'].includes(p.pos);
      return p.pos === posGroup;
    });
  }

  private drawPlayerStatusIndicator(p: RatedPlayer, x: number, y: number, fr: FranchiseState) {
    const abbr = TEAMS[fr.userTeamIdx]?.abbr ?? '';
    const key = `${abbr}|${p.num}|${p.pos}`;

    // Injury Indicator
    const isInjured = fr.injuries?.some(i => i.playerKey === key) ?? false;
    if (isInjured) {
      this.ctx.fillStyle = '#FF3333';
      this.ctx.font = 'bold 12px Arial';
      this.ctx.fillText('◆', x, y);
      return;
    }

    // Fatigue Indicator
    const fatigue = fr.fatigue?.[key] ?? 50;
    if (fatigue > 70) {
      this.ctx.fillStyle = fatigue > 85 ? '#FF8800' : '#FFCC44';
      this.ctx.font = 'bold 11px Arial';
      this.ctx.fillText(fatigue > 85 ? '▼' : '▽', x, y);
    }
  }

  // ── DEPTH CHART ────────────────────────────────────────────────────────────
  private rFranchiseDepthChart() {
    const ctx = this.ctx;
    const fr = this.state.franchise;
    if (!fr) return;

    const teamIdx = this._frTeamViewIdx ?? fr.userTeamIdx;
    const abbr = TEAMS[teamIdx]?.abbr ?? '';
    const rosterDB = ROSTER_DB_2026[abbr];
    if (!rosterDB) return;

    this._drawFranchiseBg('DEPTH CHART', abbr);

    // ── BACK button
    ctx.fillStyle = '#1a2840'; ctx.beginPath(); ctx.roundRect(14, 12, 82, 26, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(212,175,55,0.4)'; ctx.lineWidth = 1; ctx.strokeRect(14.5, 12.5, 81, 25);
    ctx.fillStyle = '#aac8ff'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'left';
    ctx.fillText('◄ BACK', 26, 30);

    // ── Team selector row (y=56)
    const selY = 56, team = TEAMS[teamIdx];
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(0, selY - 2, CW, 22);
    ctx.fillStyle = '#aac8ff'; ctx.font = 'bold 18px Arial'; ctx.textAlign = 'center';
    ctx.fillText('◄', 26, selY + 15);
    ctx.fillText('►', CW - 26, selY + 15);
    ctx.fillStyle = '#0c1320'; ctx.beginPath(); ctx.roundRect(52, 54, 116, 24, 4); ctx.fill();
    ctx.strokeStyle = '#d4af37'; ctx.strokeRect(52.5, 54.5, 115, 23);
    ctx.fillStyle = '#d4af37'; ctx.font = 'bold 10px Arial'; ctx.fillText('TEAM WHEEL', 110, 70);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px Arial';
    ctx.fillText(`${team?.city ?? ''} ${team?.name ?? ''}  (${abbr})`, CW / 2, selY + 15);

    const groups = [
      { title: "OFFENSE", color: "#00FFAA", positions: [
        { pos: "QB", depth: 3 }, { pos: "RB", depth: 4 },
        { pos: "WR", depth: 5 }, { pos: "TE", depth: 3 },
        { pos: "OL", depth: 5 }
      ]},
      { title: "DEFENSE", color: "#FF6666", positions: [
        { pos: "DL", depth: 5 }, { pos: "LB", depth: 4 },
        { pos: "CB", depth: 4 }, { pos: "S",  depth: 3 }
      ]},
      { title: "SPECIAL TEAMS", color: "#66CCFF", positions: [
        { pos: "K", depth: 2 }, { pos: "P", depth: 2 }
      ]}
    ];

    let y = 94;
    const leftX = 48;
    const colWidth = 460;

    ctx.textAlign = 'left';

    for (const group of groups) {
      // Group Title
      ctx.fillStyle = group.color;
      ctx.font = 'bold 19px "Arial Black"';
      ctx.fillText(group.title, leftX, y);
      y += 32;

      for (const slot of group.positions) {
        const players = this.getPlayersByPos(rosterDB.players, slot.pos)
          .sort((a, b) => b.ovr - a.ovr)
          .slice(0, slot.depth);

        // Position Header
        ctx.fillStyle = 'rgba(255,255,255,0.09)';
        ctx.fillRect(leftX - 12, y - 6, colWidth + 24, 26);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 15px Arial';
        ctx.fillText(slot.pos, leftX, y + 17);

        // Render Players
        players.forEach((p, i) => {
          const x = leftX + 88 + i * 172;
          const isStarter = i === 0;

          // Row Background
          ctx.fillStyle = isStarter ? 'rgba(0, 255, 140, 0.25)' : 'rgba(255,255,255,0.08)';
          ctx.fillRect(x - 8, y - 4, 160, 24);

          if (isStarter) {
            ctx.fillStyle = '#00FF88';
            ctx.font = 'bold 11px Arial';
            ctx.fillText('★', x - 3, y + 14);
          }

          ctx.fillStyle = '#EEEEEE';
          ctx.font = '11px Arial';
          ctx.fillText(`#${p.num} ${p.name}`, x + 18, y + 14);

          // OVR
          const ovrColor = p.ovr >= 88 ? '#00FFAA' : p.ovr >= 76 ? '#FFDD33' : '#CCCCCC';
          ctx.fillStyle = ovrColor;
          ctx.font = 'bold 13px Arial';
          ctx.textAlign = 'right';
          ctx.fillText(p.ovr.toString(), x + 145, y + 15);
          ctx.textAlign = 'left';

          // Status (Injury / Fatigue)
          this.drawPlayerStatusIndicator(p, x + 152, y + 13, fr);
        });

        // Empty Slots
        for (let i = players.length; i < slot.depth; i++) {
          const x = leftX + 88 + i * 172;
          ctx.fillStyle = 'rgba(180,180,180,0.4)';
          ctx.font = 'italic 10px Arial';
          ctx.fillText('— OPEN —', x + 20, y + 14);
        }

        y += 34;
      }
      y += 22; // Gap between groups
    }

  }

  // ══════════════════════════════════════════════════════════════════════════
  // FRANCHISE TRADE SCREEN
  // Step 0: pick opponent team (32-team grid, user team greyed)
  // Step 1: side-by-side roster panels — OFFERING (user) | WANTING (target)
  //         PROPOSE → evaluates value delta → Accept/Reject
  // ══════════════════════════════════════════════════════════════════════════

  private rFranchiseTrade() {
    const ctx = this.ctx, fr = this.state.franchise;
    if (!fr) return;
    const userIdx = fr.userTeamIdx;
    const userAbbr = TEAMS[userIdx]?.abbr ?? '';

    ctx.fillStyle = '#07111f'; ctx.fillRect(0, 0, CW, CH);
    ctx.fillStyle = '#d4af37'; ctx.fillRect(0, 0, CW, 3);

    // BACK button
    ctx.fillStyle = '#1a2840'; ctx.beginPath(); ctx.roundRect(14, 12, 82, 26, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(212,175,55,0.4)'; ctx.lineWidth = 1; ctx.strokeRect(14.5, 12.5, 81, 25);
    ctx.fillStyle = '#aac8ff'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'left';
    ctx.fillText('◄ BACK', 26, 30);

    if (this._ftStep === 0) {
      // ── Step 0: team picker grid
      ctx.fillStyle = '#d4af37'; ctx.font = 'bold 17px Arial'; ctx.textAlign = 'center';
      ctx.fillText('TRADES — PICK A TEAM', CW / 2, 30);
      const cols = 8, rows = 4, tw = 108, th = 40, gapX = 6, gapY = 6;
      const gridW = cols * tw + (cols - 1) * gapX;
      const gx0 = (CW - gridW) / 2, gy0 = 58;
      TEAMS.forEach((team, i) => {
        const col = i % cols, row = Math.floor(i / cols);
        const bx = gx0 + col * (tw + gapX), by = gy0 + row * (th + gapY);
        const isUser = i === userIdx;
        ctx.fillStyle = isUser ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.10)';
        ctx.beginPath(); ctx.roundRect(bx, by, tw, th, 4); ctx.fill();
        ctx.strokeStyle = isUser ? 'rgba(255,255,255,0.08)' : (team.primary ?? '#555');
        ctx.lineWidth = 1; ctx.strokeRect(bx + 0.5, by + 0.5, tw - 1, th - 1);
        ctx.fillStyle = isUser ? 'rgba(255,255,255,0.25)' : '#fff';
        ctx.font = 'bold 13px Arial'; ctx.textAlign = 'center';
        ctx.fillText(team.abbr, bx + tw / 2, by + 16);
        ctx.font = '9px Arial'; ctx.fillStyle = isUser ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.6)';
        ctx.fillText(isUser ? 'YOUR TEAM' : (team.city ?? ''), bx + tw / 2, by + 30);
      });

    } else {
      // ── Step 1: build offer
      const targetAbbr = TEAMS[this._ftTargetIdx]?.abbr ?? '';
      const targetTeam = TEAMS[this._ftTargetIdx];
      const userRoster = ROSTER_DB_2026[userAbbr]?.players ?? [];
      const targetRoster = ROSTER_DB_2026[targetAbbr]?.players ?? [];
      const POS_O = ['QB','RB','WR','TE','OL','DL','LB','CB','S','K','P'];
      const sortRoster = (r: typeof userRoster) => [...r].sort((a, b) => {
        const ai = POS_O.indexOf(a.pos) === -1 ? 99 : POS_O.indexOf(a.pos);
        const bi = POS_O.indexOf(b.pos) === -1 ? 99 : POS_O.indexOf(b.pos);
        return ai !== bi ? ai - bi : b.ovr - a.ovr;
      });
      const uSorted = sortRoster(userRoster);
      const tSorted = sortRoster(targetRoster);

      ctx.fillStyle = '#d4af37'; ctx.font = 'bold 14px Arial'; ctx.textAlign = 'center';
      ctx.fillText(`TRADE WITH  ${targetTeam?.city ?? ''} ${targetTeam?.name ?? ''} (${targetAbbr})`, CW / 2, 30);

      const midX = CW / 2, panelW = 440, rh = 19, hdrY = 50, rowsStart = 68;
      const maxRows = Math.floor((CH - rowsStart - 50) / rh);

      // Panel headers
      ctx.fillStyle = 'rgba(40,160,80,0.20)'; ctx.fillRect(midX - panelW - 4, hdrY, panelW, 18);
      ctx.fillStyle = '#40e080'; ctx.font = 'bold 10px Arial'; ctx.textAlign = 'center';
      ctx.fillText(`YOUR OFFER  (${TEAMS[userIdx]?.abbr})`, midX - panelW / 2 - 4, hdrY + 13);

      ctx.fillStyle = 'rgba(255,80,80,0.20)'; ctx.fillRect(midX + 4, hdrY, panelW, 18);
      ctx.fillStyle = '#f08080'; ctx.font = 'bold 10px Arial';
      ctx.fillText(`YOU WANT  (${targetAbbr})`, midX + panelW / 2 + 4, hdrY + 13);

      // Draw roster panel rows
      const drawPanel = (roster: typeof userRoster, selected: number[], offsetX: number, dir: 'left'|'right') => {
        roster.slice(0, maxRows).forEach((p, i) => {
          const rx = dir === 'left' ? midX - panelW - 4 : midX + 4;
          const ry = rowsStart + i * rh;
          const isSel = selected.includes(i);
          ctx.fillStyle = isSel ? (dir === 'left' ? 'rgba(40,160,80,0.30)' : 'rgba(255,80,80,0.30)') :
                          i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'transparent';
          ctx.fillRect(rx, ry, panelW, rh);
          const ovrColor = p.ovr >= 90 ? '#7ef0a0' : p.ovr >= 75 ? '#FFE500' : '#fff';
          ctx.font = '9px Arial'; ctx.fillStyle = '#aac8ff'; ctx.textAlign = 'left';
          ctx.fillText(p.pos, rx + 4, ry + 13);
          ctx.fillStyle = isSel ? '#fff' : 'rgba(255,255,255,0.80)';
          ctx.fillText(p.name, rx + 30, ry + 13);
          ctx.fillStyle = ovrColor; ctx.textAlign = 'right';
          ctx.fillText(String(p.ovr), rx + panelW - 6, ry + 13);
          if (isSel) {
            ctx.fillStyle = dir === 'left' ? '#40e080' : '#f08080';
            ctx.fillText('✓', rx + (dir === 'left' ? panelW - 20 : panelW - 20), ry + 13);
          }
        });
        void offsetX;
      };
      drawPanel(uSorted, this._ftOffering, 0, 'left');
      drawPanel(tSorted, this._ftWanting,  0, 'right');

      // Value summary
      const offerVal  = this._ftOffering.reduce((s, i) => s + (uSorted[i]?.ovr ?? 0), 0);
      const wantVal   = this._ftWanting.reduce((s,  i) => s + (tSorted[i]?.ovr ?? 0), 0);
      const delta = offerVal - wantVal;
      const sumY = CH - 36;
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, sumY - 6, CW, 42);
      ctx.fillStyle = delta >= 0 ? '#40e080' : '#f08080'; ctx.font = 'bold 11px Arial'; ctx.textAlign = 'center';
      ctx.fillText(`VALUE: YOU OFFER ${offerVal}  |  YOU WANT ${wantVal}  →  ${delta >= 0 ? '+' + delta + ' (Favorable)' : delta + ' (Unfavorable)'}`, CW / 2, sumY + 8);

      // PROPOSE button
      const canPropose = this._ftOffering.length > 0 && this._ftWanting.length > 0;
      const propW = 120, propH = 24, propX = CW / 2 - propW / 2, propY = sumY + 14;
      ctx.fillStyle = canPropose ? '#d4af37' : 'rgba(255,255,255,0.15)';
      ctx.beginPath(); ctx.roundRect(propX, propY, propW, propH, 5); ctx.fill();
      ctx.fillStyle = canPropose ? '#000' : 'rgba(255,255,255,0.3)'; ctx.font = 'bold 11px Arial'; ctx.textAlign = 'center';
      ctx.fillText('PROPOSE TRADE', propX + propW / 2, propY + 16);

      // Result overlay
      if (this._ftResult) {
        ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fillRect(0, 0, CW, CH);
        const accepted = this._ftResult === 'accepted';
        ctx.fillStyle = accepted ? '#40e080' : '#f06060';
        ctx.font = 'bold 28px Arial'; ctx.textAlign = 'center';
        ctx.fillText(accepted ? '✅ TRADE ACCEPTED!' : '❌ TRADE REJECTED', CW / 2, CH / 2 - 10);
        ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.font = '13px Arial';
        ctx.fillText(accepted ? 'Players have been swapped.' : 'The team declined your offer.', CW / 2, CH / 2 + 20);
      }
    }
  }

  private checkFranchiseTradeClick(mx: number, my: number) {
    const fr = this.state.franchise; if (!fr) return;
    const userIdx = fr.userTeamIdx;

    // BACK
    if (mx > 14 && mx < 96 && my > 12 && my < 38) {
      if (this._ftStep === 1) { this._ftStep = 0; this._ftTargetIdx = -1; this._ftOffering = []; this._ftWanting = []; this._ftResult = null; }
      else { this.state.phase = 'franchise_hub'; }
      return;
    }

    if (this._ftResult) return; // waiting for timer to dismiss

    if (this._ftStep === 0) {
      // Team picker grid
      const cols = 8, tw = 108, th = 40, gapX = 6, gapY = 6;
      const gridW = cols * tw + (cols - 1) * gapX;
      const gx0 = (CW - gridW) / 2, gy0 = 58;
      for (let i = 0; i < TEAMS.length; i++) {
        if (i === userIdx) continue;
        const col = i % cols, row = Math.floor(i / cols);
        const bx = gx0 + col * (tw + gapX), by = gy0 + row * (th + gapY);
        if (mx > bx && mx < bx + tw && my > by && my < by + th) {
          this._ftTargetIdx = i;
          this._ftStep = 1;
          this._ftOffering = []; this._ftWanting = [];
          return;
        }
      }
    } else {
      // Step 1: toggle selections + propose
      const userAbbr = TEAMS[userIdx]?.abbr ?? '';
      const targetAbbr = TEAMS[this._ftTargetIdx]?.abbr ?? '';
      const uR = ROSTER_DB_2026[userAbbr]?.players ?? [];
      const tR = ROSTER_DB_2026[targetAbbr]?.players ?? [];
      const POS_O = ['QB','RB','WR','TE','OL','DL','LB','CB','S','K','P'];
      const sortRoster = (r: typeof uR) => [...r].sort((a, b) => {
        const ai = POS_O.indexOf(a.pos) === -1 ? 99 : POS_O.indexOf(a.pos);
        const bi = POS_O.indexOf(b.pos) === -1 ? 99 : POS_O.indexOf(b.pos);
        return ai !== bi ? ai - bi : b.ovr - a.ovr;
      });
      const uSorted = sortRoster(uR), tSorted = sortRoster(tR);
      const midX = CW / 2, panelW = 440, rh = 19, rowsStart = 68;
      const maxRows = Math.floor((CH - rowsStart - 50) / rh);
      const sumY = CH - 36;

      // PROPOSE button (propY = sumY + 14)
      const propW = 120, propH = 24, propX = midX - propW / 2, propY = sumY + 14;
      if (mx > propX && mx < propX + propW && my > propY && my < propY + propH) {
        if (this._ftOffering.length === 0 || this._ftWanting.length === 0) return;
        const offerVal = this._ftOffering.reduce((s, i) => s + (uSorted[i]?.ovr ?? 0), 0);
        const wantVal  = this._ftWanting.reduce((s,  i) => s + (tSorted[i]?.ovr ?? 0), 0);
        const delta = offerVal - wantVal;
        const accepted = delta >= -5 && Math.random() < 0.75 + delta * 0.005;
        if (accepted) {
          // Apply trade — swap players in ROSTER_DB_2026
          const fromDB = ROSTER_DB_2026[userAbbr]!, toDB = ROSTER_DB_2026[targetAbbr]!;
          const offeredPlayers: typeof uR = [];
          for (const idx of [...this._ftOffering].sort((a,b) => b - a)) {
            const p = uSorted[idx]; if (!p) continue;
            const ri = fromDB.players.findIndex(x => x.num === p.num && x.pos === p.pos && x.name === p.name);
            if (ri !== -1) { const [removed] = fromDB.players.splice(ri, 1); if (removed) offeredPlayers.push(removed); }
          }
          const wantedPlayers: typeof uR = [];
          for (const idx of [...this._ftWanting].sort((a,b) => b - a)) {
            const p = tSorted[idx]; if (!p) continue;
            const ri = toDB.players.findIndex(x => x.num === p.num && x.pos === p.pos && x.name === p.name);
            if (ri !== -1) { const [removed] = toDB.players.splice(ri, 1); if (removed) wantedPlayers.push(removed); }
          }
          for (const p of offeredPlayers) { toDB.players.push(p); if (!fr.completedTrades) fr.completedTrades = []; fr.completedTrades.push({ fromAbbr: userAbbr, toAbbr: targetAbbr, playerNum: p.num, playerPos: p.pos, playerName: p.name, playerOvr: p.ovr }); }
          for (const p of wantedPlayers) { fromDB.players.push(p); if (!fr.completedTrades) fr.completedTrades = []; fr.completedTrades.push({ fromAbbr: targetAbbr, toAbbr: userAbbr, playerNum: p.num, playerPos: p.pos, playerName: p.name, playerOvr: p.ovr }); }
          saveFranchise(fr); void this.persistCurrentSlot();
        }
        this._ftResult = accepted ? 'accepted' : 'rejected';
        this._ftResultTimer = 2.5;
        return;
      }

      // Left panel clicks (user offering)
      if (mx > midX - panelW - 4 && mx < midX - 4 && my > rowsStart && my < rowsStart + maxRows * rh) {
        const i = Math.floor((my - rowsStart) / rh);
        if (i >= 0 && i < Math.min(uSorted.length, maxRows)) {
          const idx = this._ftOffering.indexOf(i);
          if (idx !== -1) this._ftOffering.splice(idx, 1); else this._ftOffering.push(i);
        }
        return;
      }
      // Right panel clicks (user wanting)
      if (mx > midX + 4 && mx < midX + panelW + 4 && my > rowsStart && my < rowsStart + maxRows * rh) {
        const i = Math.floor((my - rowsStart) / rh);
        if (i >= 0 && i < Math.min(tSorted.length, maxRows)) {
          const idx = this._ftWanting.indexOf(i);
          if (idx !== -1) this._ftWanting.splice(idx, 1); else this._ftWanting.push(i);
        }
        return;
      }
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // COACH EDITOR (customization_coach_editor)
  // Step 0: 32-team picker grid
  // Step 1: edit Off/Def style, Tempo, 4th Down Aggression  → persist to coachOverrides
  // ══════════════════════════════════════════════════════════════════════════

  private rCoachEditor() {
    const ctx = this.ctx;
    ctx.fillStyle = '#07111f'; ctx.fillRect(0, 0, CW, CH);
    ctx.fillStyle = '#d4af37'; ctx.fillRect(0, 0, CW, 3);

    // BACK button
    ctx.fillStyle = '#1a2840'; ctx.beginPath(); ctx.roundRect(14, 12, 82, 26, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(212,175,55,0.4)'; ctx.lineWidth = 1; ctx.strokeRect(14.5, 12.5, 81, 25);
    ctx.fillStyle = '#aac8ff'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'left';
    ctx.fillText('◄ BACK', 26, 30);

    if (this._cceView === 'team') {
      ctx.fillStyle = '#d4af37'; ctx.font = 'bold 17px Arial'; ctx.textAlign = 'center';
      ctx.fillText('EDIT COACHES — PICK A TEAM', CW / 2, 30);
      const cols = 8, tw = 108, th = 40, gapX = 6, gapY = 6;
      const gridW = cols * tw + (cols - 1) * gapX;
      const gx0 = (CW - gridW) / 2, gy0 = 58;
      TEAMS.forEach((team, i) => {
        const col = i % cols, row = Math.floor(i / cols);
        const bx = gx0 + col * (tw + gapX), by = gy0 + row * (th + gapY);
        const isCustom = coachCustomized(team.abbr);
        ctx.fillStyle = isCustom ? 'rgba(212,175,55,0.15)' : 'rgba(255,255,255,0.08)';
        ctx.beginPath(); ctx.roundRect(bx, by, tw, th, 4); ctx.fill();
        ctx.strokeStyle = isCustom ? '#d4af37' : (team.primary ?? '#555');
        ctx.lineWidth = 1; ctx.strokeRect(bx + 0.5, by + 0.5, tw - 1, th - 1);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 13px Arial'; ctx.textAlign = 'center';
        ctx.fillText(team.abbr, bx + tw / 2, by + 16);
        ctx.font = '9px Arial'; ctx.fillStyle = isCustom ? '#d4af37' : 'rgba(255,255,255,0.6)';
        ctx.fillText(isCustom ? '★ CUSTOM' : (team.city ?? ''), bx + tw / 2, by + 30);
      });

    } else {
      // ── Edit view
      const abbr = this._cceAbbr ?? '';
      const db = ROSTER_DB_2026[abbr];
      if (!db) return;
      const co = db.coaching;
      const ov = getCoachOverride(abbr);

      const teamObj = TEAMS.find(t => t.abbr === abbr);
      ctx.fillStyle = '#d4af37'; ctx.font = 'bold 16px Arial'; ctx.textAlign = 'center';
      ctx.fillText(`EDIT COACHES — ${teamObj?.city ?? ''} ${teamObj?.name ?? ''} (${abbr})`, CW / 2, 30);

      // ── STRATEGY SECTION ──────────────────────────────────────────────
      ctx.fillStyle = 'rgba(255,229,0,0.5)'; ctx.font = 'bold 9px Arial'; ctx.textAlign = 'left';
      ctx.fillText('STRATEGY', 62, 50);

      const LX = 60, labelW = 160;
      const drawRow = (label: string, y: number, options: string[], current: string) => {
        ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.font = '11px Arial'; ctx.textAlign = 'right';
        ctx.fillText(label, LX + labelW, y + 14);
        const bw = 104, bh = 22, gap = 6;
        options.forEach((opt, i) => {
          const bx = LX + labelW + 12 + i * (bw + gap), by = y;
          const active = current === opt;
          ctx.fillStyle = active ? '#d4af37' : 'rgba(255,255,255,0.10)';
          ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 4); ctx.fill();
          ctx.fillStyle = active ? '#000' : 'rgba(255,255,255,0.65)';
          ctx.font = active ? 'bold 9px Arial' : '9px Arial';
          ctx.textAlign = 'center';
          ctx.fillText(opt.toUpperCase(), bx + bw / 2, by + 14);
        });
      };

      const OFF_STYLES: import('./roster2026').OffensiveStyle[] = ['Air Raid','West Coast','Balanced','Run Heavy','Vertical Attack','RPO-focused'];
      const DEF_STYLES: import('./roster2026').DefensiveStyle[] = ['Blitz Heavy','Zone Coverage','Man Coverage','Hybrid'];
      const TEMPOS: import('./roster2026').Tempo[] = ['Slow','Average','Fast'];

      drawRow('Offensive Style', 57,  OFF_STYLES, ov.off ?? co.off ?? 'Balanced');
      drawRow('Defensive Style', 88, DEF_STYLES, ov.def ?? co.def ?? 'Zone Coverage');
      drawRow('Tempo',           119, TEMPOS,     ov.tempo ?? co.tempo ?? 'Average');

      // 4th Down Aggression slider
      const fd4 = ov.fourthDownAggression ?? co.fourthDownAggression ?? 50;
      const slY = 152, slX = LX + labelW + 12, slW = 400, slH = 8;
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.font = '11px Arial'; ctx.textAlign = 'right';
      ctx.fillText('4th Down Aggression', LX + labelW, slY + 12);
      ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.beginPath(); ctx.roundRect(slX, slY, slW, slH, 4); ctx.fill();
      ctx.fillStyle = '#d4af37'; ctx.beginPath(); ctx.roundRect(slX, slY, slW * (fd4 / 100), slH, 4); ctx.fill();
      const kx4 = slX + slW * (fd4 / 100);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(kx4, slY + slH / 2, 8, 0, Math.PI * 2); ctx.fill();
      const label4th = fd4 < 34 ? 'Conservative' : fd4 < 67 ? 'Moderate' : 'Aggressive';
      ctx.fillStyle = '#e8d06a'; ctx.font = '10px Arial'; ctx.textAlign = 'left';
      ctx.fillText(`${fd4}  (${label4th})`, kx4 + 14, slY + 12);

      // ── IDENTITY SECTION ──────────────────────────────────────────────
      ctx.fillStyle = 'rgba(212,175,55,0.30)'; ctx.fillRect(40, 186, CW - 80, 1);
      ctx.fillStyle = 'rgba(255,229,0,0.5)'; ctx.font = 'bold 9px Arial'; ctx.textAlign = 'left';
      ctx.fillText('COACH IDENTITY', 62, 199);

      // Live pixel-art portrait preview
      const ap = staffAppearanceWithDefaults(this._cceAppear);
      drawStaffPortrait(ctx, 40, 204, 80, 100, ap);
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.font = '8px Arial'; ctx.textAlign = 'center';
      ctx.fillText('LIVE PREVIEW', 80, 200);

      // Appearance cycler rows (8 rows × 28px, starting y=204)
      const CY0 = 204, CY_GAP = 28, CLABX = 276, CBOXX = 280, CBOXW = 190, CBOXH = 24;
      const HSN = ['Crew','Spikes','Side Part','Slick','Long','Buzz','Receding','Afro','Mohawk','Cornrows','Bold'];
      const cyclerRows: [string, string][] = [
        ['Skin Tone',   `Tone ${ap.skinTone + 1}`],
        ['Hair Style',  HSN[ap.hairIdx] ?? `Style ${ap.hairIdx + 1}`],
        ['Hair Color',  STAFF_HAIR_COLOR_LABEL[ap.hairColor ?? 'brown']],
        ['Facial Hair', FACIAL_HAIR_LABEL[ap.facialHair]],
        ['Accessory',   ACCESSORY_LABEL[ap.accessory ?? 'none']],
        ['Eye Color',   STAFF_EYE_COLOR_LABEL[ap.eyeColor ?? 'brown']],
        ['Eyebrow',     EYEBROW_LABEL[ap.eyebrowStyle ?? 'natural']],
        ['Clothing',    CLOTHING_LABEL[ap.clothing]],
      ];
      cyclerRows.forEach(([label, value], i) => {
        const ry = CY0 + i * CY_GAP;
        ctx.fillStyle = 'rgba(255,255,255,0.40)'; ctx.font = '9px Arial'; ctx.textAlign = 'right';
        ctx.fillText(label.toUpperCase(), CLABX, ry + 16);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.beginPath(); ctx.roundRect(CBOXX, ry, CBOXW, CBOXH, 4); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#aac8ff'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'center';
        ctx.fillText('◄', CBOXX + 12, ry + 16);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 9px Arial';
        ctx.fillText(value.toUpperCase().slice(0, 20), CBOXX + CBOXW / 2, ry + 16);
        ctx.fillStyle = '#aac8ff'; ctx.font = 'bold 12px Arial';
        ctx.fillText('▶', CBOXX + CBOXW - 12, ry + 16);
      });

      // HC Name text field (y=432 — after 8 rows: 204 + 8*28 = 428)
      const nfY = 432, nfX = CW / 2 - 180, nfW = 240, nfH = 26;
      const nameFocused = this.state.activeTextField === 'cce_name';
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.font = '10px Arial'; ctx.textAlign = 'right';
      ctx.fillText('HC NAME', nfX - 8, nfY + 17);
      ctx.fillStyle = nameFocused ? 'rgba(212,175,55,0.18)' : 'rgba(255,255,255,0.07)';
      ctx.beginPath(); ctx.roundRect(nfX, nfY, nfW, nfH, 4); ctx.fill();
      ctx.strokeStyle = nameFocused ? '#d4af37' : 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.2; ctx.stroke();
      const nameVal = this._readTextField('cce_name');
      ctx.fillStyle = nameVal ? '#fff' : 'rgba(255,255,255,0.28)'; ctx.font = '13px Arial'; ctx.textAlign = 'left';
      ctx.fillText(nameVal || 'Enter name…', nfX + 8, nfY + 18);
      if (nameFocused) {
        ctx.fillStyle = '#FFE500';
        ctx.fillRect(nfX + 8 + ctx.measureText(nameVal).width, nfY + 5, 1.5, 16);
      }

      // Age text field
      const afX = nfX + nfW + 20, afW = 70;
      const ageFocused = this.state.activeTextField === 'cce_age';
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.font = '10px Arial'; ctx.textAlign = 'right';
      ctx.fillText('AGE', afX - 8, nfY + 17);
      ctx.fillStyle = ageFocused ? 'rgba(212,175,55,0.18)' : 'rgba(255,255,255,0.07)';
      ctx.beginPath(); ctx.roundRect(afX, nfY, afW, nfH, 4); ctx.fill();
      ctx.strokeStyle = ageFocused ? '#d4af37' : 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.2; ctx.stroke();
      const ageVal = this._readTextField('cce_age');
      ctx.fillStyle = ageVal ? '#fff' : 'rgba(255,255,255,0.28)'; ctx.font = '13px Arial'; ctx.textAlign = 'center';
      ctx.fillText(ageVal || '—', afX + afW / 2, nfY + 18);
      if (ageFocused) {
        ctx.fillStyle = '#FFE500';
        ctx.fillRect(afX + afW / 2 + ctx.measureText(ageVal).width / 2 + 2, nfY + 5, 1.5, 16);
      }

      // RESET button
      const rw = 110, rh2 = 24, rx = CW / 2 - rw - 8, ry = 466;
      ctx.fillStyle = 'rgba(255,80,80,0.25)'; ctx.beginPath(); ctx.roundRect(rx, ry, rw, rh2, 4); ctx.fill();
      ctx.strokeStyle = 'rgba(255,80,80,0.5)'; ctx.lineWidth = 1; ctx.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh2 - 1);
      ctx.fillStyle = '#f08080'; ctx.font = 'bold 10px Arial'; ctx.textAlign = 'center';
      ctx.fillText('RESET TO DEFAULT', rx + rw / 2, ry + 16);

      // SAVE & BACK button
      const sw = 110, sX = CW / 2 + 8, sY = 466;
      ctx.fillStyle = 'rgba(40,160,80,0.30)'; ctx.beginPath(); ctx.roundRect(sX, sY, sw, 24, 4); ctx.fill();
      ctx.strokeStyle = 'rgba(40,160,80,0.6)'; ctx.strokeRect(sX + 0.5, sY + 0.5, sw - 1, 23);
      ctx.fillStyle = '#40e080'; ctx.font = 'bold 10px Arial';
      ctx.fillText('SAVE & BACK', sX + sw / 2, sY + 16);
    }
  }

  private checkCoachEditorClick(mx: number, my: number) {
    // BACK
    if (mx > 14 && mx < 96 && my > 12 && my < 38) {
      if (this._cceView === 'edit') {
        this._cceView = 'team'; this._cceAbbr = null;
        this.state.activeTextField = '';
      } else {
        this.state.phase = 'customization_hub';
      }
      return;
    }

    if (this._cceView === 'team') {
      const cols = 8, tw = 108, th = 40, gapX = 6, gapY = 6;
      const gridW = cols * tw + (cols - 1) * gapX;
      const gx0 = (CW - gridW) / 2, gy0 = 58;
      for (let i = 0; i < TEAMS.length; i++) {
        const col = i % cols, row = Math.floor(i / cols);
        const bx = gx0 + col * (tw + gapX), by = gy0 + row * (th + gapY);
        if (mx > bx && mx < bx + tw && my > by && my < by + th) {
          this._cceAbbr = TEAMS[i]?.abbr ?? null;
          this._cceView = 'edit';
          this.state.activeTextField = '';
          this._cceAppear = getCoachOverride(this._cceAbbr ?? '').appearance ?? defaultStaffAppearance();
          return;
        }
      }
    } else {
      const abbr = this._cceAbbr ?? '';
      const db = ROSTER_DB_2026[abbr]; if (!db) return;
      const co = db.coaching;
      const ov = getCoachOverride(abbr);

      const LX = 60, labelW = 160;
      const bw = 104, bh = 22, gap = 6;
      const hitRow = (y: number, options: string[], current: string, applyFn: (val: string) => void) => {
        options.forEach((opt, i) => {
          const bx = LX + labelW + 12 + i * (bw + gap), by = y;
          if (mx > bx && mx < bx + bw && my > by && my < by + bh && opt !== current) {
            applyFn(opt);
          }
        });
      };

      const OFF_STYLES: import('./roster2026').OffensiveStyle[] = ['Air Raid','West Coast','Balanced','Run Heavy','Vertical Attack','RPO-focused'];
      const DEF_STYLES: import('./roster2026').DefensiveStyle[] = ['Blitz Heavy','Zone Coverage','Man Coverage','Hybrid'];
      const TEMPOS: import('./roster2026').Tempo[] = ['Slow','Average','Fast'];

      hitRow(57, OFF_STYLES, ov.off ?? co.off ?? 'Balanced', (v) => { setCoachOverride(abbr, { off: v as import('./roster2026').OffensiveStyle }); db.coaching.off = v as import('./roster2026').OffensiveStyle; });
      hitRow(88, DEF_STYLES, ov.def ?? co.def ?? 'Zone Coverage', (v) => { setCoachOverride(abbr, { def: v as import('./roster2026').DefensiveStyle }); db.coaching.def = v as import('./roster2026').DefensiveStyle; });
      hitRow(119, TEMPOS,    ov.tempo ?? co.tempo ?? 'Average', (v) => { setCoachOverride(abbr, { tempo: v as import('./roster2026').Tempo }); db.coaching.tempo = v as import('./roster2026').Tempo; });

      // 4th Down slider drag
      const slX = LX + labelW + 12, slW = 400;
      if (my > 144 && my < 170 && mx > slX && mx < slX + slW) {
        const val = Math.round(Math.max(0, Math.min(100, (mx - slX) / slW * 100)));
        setCoachOverride(abbr, { fourthDownAggression: val });
        db.coaching.fourthDownAggression = val;
        return;
      }

      // Appearance cycler rows (8 rows, y0=204, gap=28, box x=280 w=190)
      const CY0c = 204, CY_GAPc = 28, CBOXXc = 280, CBOXWc = 190, CBOXHc = 24;
      for (let i = 0; i < 8; i++) {
        const ry = CY0c + i * CY_GAPc;
        if (my >= ry && my <= ry + CBOXHc) {
          const isNext = mx >= CBOXXc + CBOXWc - 24 && mx <= CBOXXc + CBOXWc;
          const isPrev = mx >= CBOXXc && mx <= CBOXXc + 24;
          if (!isNext && !isPrev) break;
          const dir = isNext ? 1 : -1;
          const a = this._cceAppear;
          switch (i) {
            case 0: a.skinTone = (a.skinTone + dir + 8) % 8; break;
            case 1: a.hairIdx = (a.hairIdx + dir + 11) % 11; break;
            case 2: a.hairColor = staffCycle(STAFF_HAIR_COLORS, (a.hairColor ?? 'brown') as StaffHairColor, dir as 1 | -1); break;
            case 3: a.facialHair = staffCycle(FACIAL_HAIRS, a.facialHair, dir as 1 | -1); break;
            case 4: a.accessory = staffCycle(ACCESSORIES, (a.accessory ?? 'none') as StaffAccessory, dir as 1 | -1); break;
            case 5: a.eyeColor = staffCycle(STAFF_EYE_COLORS, (a.eyeColor ?? 'brown') as StaffEyeColor, dir as 1 | -1); break;
            case 6: a.eyebrowStyle = staffCycle(EYEBROW_STYLES, (a.eyebrowStyle ?? 'natural') as StaffEyebrowStyle, dir as 1 | -1); break;
            case 7: a.clothing = staffCycle(CLOTHING_STYLES, a.clothing, dir as 1 | -1); break;
          }
          this._cceAppear = { ...a };
          setCoachOverride(abbr, { appearance: { ...this._cceAppear } });
          return;
        }
      }

      // HC Name field (y=432)
      const nfY = 432, nfX = CW / 2 - 180, nfW = 240, nfH = 26;
      if (mx > nfX && mx < nfX + nfW && my > nfY && my < nfY + nfH) {
        this.state.activeTextField = 'cce_name';
        return;
      }

      // Age field
      const afX = nfX + nfW + 20, afW = 70;
      if (mx > afX && mx < afX + afW && my > nfY && my < nfY + nfH) {
        this.state.activeTextField = 'cce_age';
        return;
      }

      // RESET button (y=466)
      const rw = 110, rh2 = 24, rx = CW / 2 - rw - 8, ry = 466;
      if (mx > rx && mx < rx + rw && my > ry && my < ry + rh2) {
        clearCoachOverride(abbr);
        this._cceAppear = defaultStaffAppearance();
        this.state.activeTextField = '';
        return;
      }

      // SAVE & BACK (y=466)
      const sw = 110, sX = CW / 2 + 8, sY = 466;
      if (mx > sX && mx < sX + sw && my > sY && my < sY + 24) {
        this._cceView = 'team'; this._cceAbbr = null;
        this.state.activeTextField = '';
        return;
      }

      // Click outside text fields → blur
      if (this.state.activeTextField === 'cce_name' || this.state.activeTextField === 'cce_age') {
        const inName = mx > nfX && mx < nfX + nfW && my > nfY && my < nfY + nfH;
        const inAge  = mx > afX && mx < afX + afW && my > nfY && my < nfY + nfH;
        if (!inName && !inAge) this.state.activeTextField = '';
      }
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // MY PLAYER EDITOR (customization_my_player)
  // ══════════════════════════════════════════════════════════════════════════

  private rMyPlayer(): void {
    const { ctx } = this;
    if (!ctx) return;

    // ── LAYOUT ────────────────────────────────────────────────────────────
    const SBX = 6,  SBW = 184;              // left sidebar
    const CNX = 196, CNW = 412;              // center selector panel
    const RPX = 614, RPW = 342;              // right preview panel
    const CNY0 = 68;                         // center content top Y
    const BTN_Y = 498, BTN_H = 28;          // bottom button row

    const ap = staffAppearanceWithDefaults(this._cmpData.appearance);

    // ── BACKGROUND ───────────────────────────────────────────────────────
    const bg = ctx.createLinearGradient(0, 0, 0, CH);
    bg.addColorStop(0, '#07101e'); bg.addColorStop(1, '#0b1828');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, CW, CH);
    ctx.fillStyle = 'rgba(30,80,30,0.05)';
    for (let i = 0; i < 14; i++) ctx.fillRect(Math.floor(CW / 14) * i, 0, 1, CH);

    // panel tints
    ctx.fillStyle = 'rgba(0,0,0,0.40)'; ctx.fillRect(SBX, 0, SBW, CH);
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(CNX, 0, CNW, CH);
    ctx.fillStyle = 'rgba(0,0,0,0.40)'; ctx.fillRect(RPX, 0, RPW, CH);
    // dividers
    ctx.fillStyle = 'rgba(212,175,55,0.20)';
    ctx.fillRect(SBX + SBW, 0, 1, CH); ctx.fillRect(CNX + CNW, 0, 1, CH);

    // ── HEADER ───────────────────────────────────────────────────────────
    ctx.fillStyle = 'rgba(212,175,55,0.10)'; ctx.fillRect(0, 0, CW, 40);
    ctx.fillStyle = 'rgba(212,175,55,0.35)'; ctx.fillRect(0, 39, CW, 1);
    ctx.fillStyle = '#FFE500'; ctx.font = 'bold 15px "Courier New",monospace'; ctx.textAlign = 'center';
    ctx.fillText('GRIDIRON BLITZ  \u2014  CREATE MY PLAYER', CW / 2, 25);

    // ── LEFT SIDEBAR: category tabs ───────────────────────────────────────
    const CATS = [
      { id: 'face',       label: 'FACE PRESET' },
      { id: 'hair',       label: 'HAIR STYLE'  },
      { id: 'facialHair', label: 'FACIAL HAIR' },
      { id: 'skinTone',   label: 'SKIN TONE'   },
      { id: 'eyeColor',   label: 'EYE COLOR'   },
      { id: 'accessory',  label: 'ACCESSORY'   },
    ] as const;
    const TAB_X = SBX + 4, TAB_W = SBW - 8;
    const TAB_Y0 = 48, TAB_H = 34, TAB_GAP = 4;

    CATS.forEach((cat, i) => {
      const ty = TAB_Y0 + i * (TAB_H + TAB_GAP);
      const sel = this._cmpCategory === cat.id;
      ctx.fillStyle = sel ? 'rgba(212,175,55,0.22)' : 'rgba(255,255,255,0.04)';
      ctx.beginPath(); ctx.roundRect(TAB_X, ty, TAB_W, TAB_H, 3); ctx.fill();
      ctx.strokeStyle = sel ? '#d4af37' : 'rgba(255,255,255,0.08)';
      ctx.lineWidth = sel ? 1.5 : 1; ctx.stroke();
      if (sel) {
        ctx.fillStyle = '#d4af37';
        ctx.fillRect(TAB_X, ty + 4, 3, TAB_H - 8);
      }
      ctx.fillStyle = sel ? '#FFE500' : 'rgba(255,255,255,0.55)';
      ctx.font = sel ? 'bold 9px Arial' : '9px Arial'; ctx.textAlign = 'center';
      ctx.fillText(cat.label, TAB_X + TAB_W / 2, ty + TAB_H / 2 + 4);
    });

    // Randomize button
    const RND_Y = TAB_Y0 + CATS.length * (TAB_H + TAB_GAP) + 5;
    ctx.fillStyle = 'rgba(90,50,200,0.20)';
    ctx.beginPath(); ctx.roundRect(TAB_X, RND_Y, TAB_W, 26, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(140,80,255,0.40)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#b090ff'; ctx.font = 'bold 9px Arial'; ctx.textAlign = 'center';
    ctx.fillText('RANDOMIZE', TAB_X + TAB_W / 2, RND_Y + 17);

    // Player info section
    const DIV_Y = RND_Y + 34;
    ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(TAB_X, DIV_Y, TAB_W, 1);
    ctx.fillStyle = 'rgba(255,229,0,0.40)'; ctx.font = 'bold 8px Arial'; ctx.textAlign = 'center';
    ctx.fillText('PLAYER INFO', TAB_X + TAB_W / 2, DIV_Y + 12);

    const INFO_Y0 = DIV_Y + 17, INFO_GAP = 22;
    const HSN_SB = ['Crew','Spikes','Side Part','Slick','Long','Buzz','Receding','Afro','Mohawk','Cornrows','Bold'];
    const infoItems: Array<{ label: string; value: string; id: TextFieldId | 'pos' | 'hand' }> = [
      { label: 'FIRST',  value: this._cmpData.firstName || '\u2014',  id: 'cmp_first'  },
      { label: 'LAST',   value: this._cmpData.lastName  || '\u2014',  id: 'cmp_last'   },
      { label: 'POS',    value: this._cmpData.position,               id: 'pos'        },
      { label: 'JERSEY', value: `#${this._cmpData.jerseyNum}`,        id: 'cmp_jersey' },
      { label: 'HAND',   value: this._cmpData.hand === 'R' ? 'Right' : 'Left', id: 'hand' },
    ];
    infoItems.forEach(({ label, value, id }, i) => {
      const iy = INFO_Y0 + i * INFO_GAP;
      const focused = this.state.activeTextField === id;
      ctx.fillStyle = focused ? 'rgba(212,175,55,0.14)' : 'rgba(255,255,255,0.04)';
      ctx.fillRect(TAB_X, iy, TAB_W, INFO_GAP - 2);
      ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.font = '7px Arial'; ctx.textAlign = 'left';
      ctx.fillText(label, TAB_X + 4, iy + 13);
      if (id === 'pos' || id === 'hand') {
        ctx.fillStyle = '#9ab8f0'; ctx.font = 'bold 10px Arial';
        ctx.fillText('\u25c4', TAB_X + 4, iy + 14);
        ctx.textAlign = 'right';
        ctx.fillText('\u25ba', TAB_X + TAB_W - 4, iy + 14);
      }
      const tv = (id === 'cmp_first' || id === 'cmp_last' || id === 'cmp_jersey')
        ? (this._readTextField(id as TextFieldId) || value)
        : value;
      ctx.fillStyle = focused ? '#FFE500' : '#dde8ff'; ctx.font = '9px Arial'; ctx.textAlign = 'center';
      ctx.fillText(tv, TAB_X + TAB_W / 2, iy + 14);
      if (focused && (id === 'cmp_first' || id === 'cmp_last' || id === 'cmp_jersey')) {
        const tw = ctx.measureText(this._readTextField(id as TextFieldId)).width;
        ctx.fillStyle = '#FFE500';
        ctx.fillRect(TAB_X + TAB_W / 2 + tw / 2 + 1, iy + 3, 1.5, 11);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(TAB_X, iy + INFO_GAP - 2, TAB_W, 1);
    });

    // ── CENTER PANEL: visual selectors ────────────────────────────────────
    const FACE_PRESETS = ['Default','Sharp','Strong Jaw','Round','Veteran','Athletic','Fierce','Classic'];
    const HSN = ['Crew','Spikes','Side Part','Slick','Long','Buzz','Receding','Afro','Mohawk','Cornrows','Bold'];
    void HSN_SB;

    // Section header
    const catLabels: Record<string, string> = {
      face:'FACE PRESET', hair:'HAIR STYLE', facialHair:'FACIAL HAIR',
      skinTone:'SKIN TONE', eyeColor:'EYE COLOR', accessory:'ACCESSORY',
    };
    ctx.fillStyle = '#d4af37'; ctx.font = 'bold 10px Arial'; ctx.textAlign = 'left';
    ctx.fillText(catLabels[this._cmpCategory] ?? '', CNX + 8, 54);
    ctx.fillStyle = 'rgba(212,175,55,0.28)'; ctx.fillRect(CNX + 4, 57, CNW - 8, 1);

    const drawThumbBorder = (tx: number, ty: number, tw: number, th: number, sel: boolean): void => {
      if (sel) {
        ctx.strokeStyle = '#FFE500'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.roundRect(tx - 2, ty - 2, tw + 4, th + 4, 3); ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1;
        ctx.strokeRect(tx, ty, tw, th);
      }
    };
    const thumbLabel = (text: string, tx: number, ty: number, tw: number, th: number, sel: boolean): void => {
      ctx.fillStyle = sel ? '#FFE500' : 'rgba(255,255,255,0.42)';
      ctx.font = sel ? 'bold 8px Arial' : '8px Arial'; ctx.textAlign = 'center';
      ctx.fillText(text, tx + tw / 2, ty + th + 12);
    };

    switch (this._cmpCategory) {
      case 'face': {
        // 8 face presets: 4 per row, 2 rows
        const TW = 84, TH = 90, TSTRIDE = 109, GAP_Y = 24;
        for (let fi = 0; fi < 8; fi++) {
          const col = fi % 4, row = Math.floor(fi / 4);
          const tx = CNX + col * TSTRIDE, ty = CNY0 + row * (TH + GAP_Y);
          const sel = ap.faceIdx === fi;
          drawStaffPortrait(ctx, tx, ty, TW, TH, { ...ap, faceIdx: fi });
          drawThumbBorder(tx, ty, TW, TH, sel);
          thumbLabel(FACE_PRESETS[fi] ?? '', tx, ty, TW, TH, sel);
        }
        // Eyebrow sub-cycler
        const EBCY = CNY0 + 2 * (TH + GAP_Y) + 20;
        ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(CNX + 4, EBCY - 6, CNW - 8, 1);
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.font = '8px Arial'; ctx.textAlign = 'left';
        ctx.fillText('EYEBROW STYLE', CNX + 8, EBCY + 8);
        const ebLabel = EYEBROW_LABEL[ap.eyebrowStyle ?? 'natural'];
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.beginPath(); ctx.roundRect(CNX + 4, EBCY + 12, CNW - 8, 22, 3); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#9ab8f0'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'center';
        ctx.fillText('\u25c4', CNX + 20, EBCY + 27);
        ctx.fillStyle = '#eef'; ctx.font = 'bold 9px Arial';
        ctx.fillText(ebLabel.toUpperCase(), CNX + CNW / 2, EBCY + 27);
        ctx.fillStyle = '#9ab8f0'; ctx.font = 'bold 12px Arial';
        ctx.fillText('\u25ba', CNX + CNW - 12, EBCY + 27);
        break;
      }
      case 'hair': {
        // Carousel: 5 slots centered on current hairIdx
        const TW = 60, TH = 76, TSTRIDE = 70, IX0 = CNX + 40;
        for (let slot = 0; slot < 5; slot++) {
          const hi = ((ap.hairIdx + slot - 2) % 11 + 11) % 11;
          const tx = IX0 + slot * TSTRIDE, ty = CNY0;
          const sel = slot === 2;
          drawStaffPortrait(ctx, tx, ty, TW, TH, { ...ap, hairIdx: hi });
          drawThumbBorder(tx, ty, TW, TH, sel);
          thumbLabel(HSN[hi] ?? '', tx, ty, TW, TH, sel);
        }
        // Arrows
        ctx.fillStyle = '#9ab8f0'; ctx.font = 'bold 18px Arial'; ctx.textAlign = 'center';
        ctx.fillText('\u25c4', CNX + 20, CNY0 + TH / 2 + 6);
        ctx.fillText('\u25ba', CNX + CNW - 14, CNY0 + TH / 2 + 6);
        // Pagination dots
        const dotY = CNY0 + TH + 22;
        for (let d = 0; d < 11; d++) {
          const dx = CNX + CNW / 2 + (d - 5) * 11;
          ctx.fillStyle = d === ap.hairIdx ? '#FFE500' : 'rgba(255,255,255,0.25)';
          ctx.beginPath(); ctx.arc(dx, dotY, d === ap.hairIdx ? 3.5 : 2, 0, Math.PI * 2); ctx.fill();
        }
        // Hair Color sub-cycler (hidden for Bold/Shaved idx 10)
        const HCCY = CNY0 + TH + 42;
        ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(CNX + 4, HCCY - 4, CNW - 8, 1);
        if (ap.hairIdx === 10) {
          ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.font = '8px Arial'; ctx.textAlign = 'center';
          ctx.fillText('SHAVED HEAD  \u00b7  No Hair Color', CNX + CNW / 2, HCCY + 22);
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.font = '8px Arial'; ctx.textAlign = 'left';
          ctx.fillText('HAIR COLOR', CNX + 8, HCCY + 8);
          const hcLabel = STAFF_HAIR_COLOR_LABEL[ap.hairColor ?? 'brown'];
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          ctx.beginPath(); ctx.roundRect(CNX + 4, HCCY + 12, CNW - 8, 22, 3); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1; ctx.stroke();
          ctx.fillStyle = '#9ab8f0'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'center';
          ctx.fillText('\u25c4', CNX + 20, HCCY + 27);
          ctx.fillStyle = '#eef'; ctx.font = 'bold 9px Arial';
          ctx.fillText(hcLabel.toUpperCase(), CNX + CNW / 2, HCCY + 27);
          ctx.fillStyle = '#9ab8f0'; ctx.font = 'bold 12px Arial';
          ctx.fillText('\u25ba', CNX + CNW - 12, HCCY + 27);
        }
        break;
      }
      case 'facialHair': {
        const FACIAL_LIST: FacialHair[] = ['none', 'goatee', 'beard', 'mustache', 'stubble'];
        const FACIAL_LABELS = ['None', 'Goatee', 'Beard', 'Mustache', 'Stubble'];
        const TW = 68, TH = 84, TSTRIDE = 81, FX0 = CNX + 10;
        FACIAL_LIST.forEach((fh, i) => {
          const tx = FX0 + i * TSTRIDE, ty = CNY0;
          const sel = ap.facialHair === fh;
          drawStaffPortrait(ctx, tx, ty, TW, TH, { ...ap, facialHair: fh });
          drawThumbBorder(tx, ty, TW, TH, sel);
          thumbLabel(FACIAL_LABELS[i] ?? '', tx, ty, TW, TH, sel);
        });
        break;
      }
      case 'skinTone': {
        const SKIN_HEX = ['#f5ddb9','#e8b984','#d49b6f','#b47a4a','#8a5430','#6b3e1e','#4a2810','#2e1808'];
        const TW = 80, TH = 58, TSTRIDE = 110, SFX0 = CNX + 1;
        for (let si = 0; si < 8; si++) {
          const col = si % 4, row = Math.floor(si / 4);
          const tx = SFX0 + col * TSTRIDE, ty = CNY0 + row * (TH + 34);
          const sel = ap.skinTone === si;
          ctx.fillStyle = SKIN_HEX[si] ?? '#888';
          ctx.beginPath(); ctx.roundRect(tx, ty, TW, TH, 4); ctx.fill();
          if (sel) {
            ctx.strokeStyle = '#FFE500'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.roundRect(tx - 2, ty - 2, TW + 4, TH + 4, 5); ctx.stroke();
            ctx.fillStyle = 'rgba(0,0,0,0.55)';
            ctx.beginPath(); ctx.arc(tx + TW / 2, ty + TH / 2, 12, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#FFE500'; ctx.font = 'bold 13px Arial'; ctx.textAlign = 'center';
            ctx.fillText('\u2713', tx + TW / 2, ty + TH / 2 + 5);
          } else {
            ctx.strokeStyle = 'rgba(255,255,255,0.20)'; ctx.lineWidth = 1;
            ctx.strokeRect(tx, ty, TW, TH);
          }
          ctx.fillStyle = sel ? '#FFE500' : 'rgba(255,255,255,0.40)';
          ctx.font = sel ? 'bold 8px Arial' : '8px Arial'; ctx.textAlign = 'center';
          ctx.fillText(`Tone ${si + 1}`, tx + TW / 2, ty + TH + 14);
        }
        break;
      }
      case 'eyeColor': {
        const EYE_LIST: StaffEyeColor[] = ['brown', 'blue', 'green', 'hazel', 'gray', 'amber'];
        const EYE_HEX: Record<StaffEyeColor, string> = {
          brown:'#5a3010', blue:'#2a68c8', green:'#286838',
          hazel:'#8a6828', gray:'#7a8898', amber:'#c88020',
        };
        const EYE_LABELS: Record<StaffEyeColor, string> = {
          brown:'Brown', blue:'Blue', green:'Green', hazel:'Hazel', gray:'Gray', amber:'Amber',
        };
        const TW = 58, TH = 74, TSTRIDE = 70, EFX0 = CNX + 3;
        EYE_LIST.forEach((ec, i) => {
          const tx = EFX0 + i * TSTRIDE, ty = CNY0;
          const sel = (ap.eyeColor ?? 'brown') === ec;
          ctx.fillStyle = sel ? 'rgba(212,175,55,0.18)' : 'rgba(255,255,255,0.05)';
          ctx.beginPath(); ctx.roundRect(tx, ty, TW, TH, 4); ctx.fill();
          ctx.strokeStyle = sel ? '#FFE500' : 'rgba(255,255,255,0.12)';
          ctx.lineWidth = sel ? 2 : 1; ctx.stroke();
          // Eye
          const cx = tx + TW / 2, cy = ty + TH * 0.43;
          ctx.fillStyle = '#f0e8d8';
          ctx.beginPath(); ctx.ellipse(cx, cy, 17, 11, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1; ctx.stroke();
          ctx.fillStyle = EYE_HEX[ec];
          ctx.beginPath(); ctx.arc(cx, cy, 7.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#000';
          ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.70)';
          ctx.beginPath(); ctx.arc(cx + 2, cy - 2, 1.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = sel ? '#FFE500' : 'rgba(255,255,255,0.45)';
          ctx.font = sel ? 'bold 8px Arial' : '8px Arial'; ctx.textAlign = 'center';
          ctx.fillText(EYE_LABELS[ec], tx + TW / 2, ty + TH - 5);
        });
        break;
      }
      case 'accessory': {
        const ACC_LIST: StaffAccessory[] = ['none', 'glasses', 'sunglasses', 'visor', 'cap', 'headset'];
        const ACC_LABELS = ['None', 'Glasses', 'Sunglasses', 'Visor', 'Cap', 'Headset'];
        const TW = 58, TH = 74, TSTRIDE = 70, AFX0 = CNX + 3;
        ACC_LIST.forEach((acc, i) => {
          const tx = AFX0 + i * TSTRIDE, ty = CNY0;
          const sel = (ap.accessory ?? 'none') === acc;
          drawStaffPortrait(ctx, tx, ty, TW, TH, { ...ap, accessory: acc });
          drawThumbBorder(tx, ty, TW, TH, sel);
          thumbLabel(ACC_LABELS[i] ?? '', tx, ty, TW, TH, sel);
        });
        break;
      }
    }

    // ── RIGHT PANEL: live portrait + player card ──────────────────────────
    const RPV_X = RPX + 14, RPV_Y = 52, RPV_W = 152, RPV_H = 192;

    // Frame
    ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.fillRect(RPV_X - 4, RPV_Y - 20, RPV_W + 8, RPV_H + 30);
    // "FACE VISIBLE" badge at top of frame
    ctx.fillStyle = 'rgba(40,160,70,0.30)';
    ctx.beginPath(); ctx.roundRect(RPV_X - 4, RPV_Y - 20, RPV_W + 8, 14, [4, 4, 0, 0]); ctx.fill();
    ctx.fillStyle = '#50e890'; ctx.font = 'bold 8px Arial'; ctx.textAlign = 'center';
    ctx.fillText('FACE VISIBLE', RPV_X + RPV_W / 2, RPV_Y - 8);
    ctx.strokeStyle = 'rgba(212,175,55,0.50)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(RPV_X - 4, RPV_Y - 20, RPV_W + 8, RPV_H + 30, 4); ctx.stroke();

    // Portrait (always helmet-off so face is clear)
    drawPlayerPortrait(ctx, RPV_X, RPV_Y, RPV_W, RPV_H, ap, false);

    // Player card
    const CARD_Y = RPV_Y + RPV_H + 14;
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(RPV_X - 4, CARD_Y, RPV_W + 8, 62);
    ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 1;
    ctx.strokeRect(RPV_X - 4, CARD_Y, RPV_W + 8, 62);
    const fname = this._cmpData.firstName, lname = this._cmpData.lastName;
    const fullName = (fname || lname) ? `${fname} ${lname}`.trim() : '\u2014 UNNAMED \u2014';
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Arial'; ctx.textAlign = 'center';
    ctx.fillText(fullName.toUpperCase().slice(0, 16), RPV_X + RPV_W / 2, CARD_Y + 16);
    ctx.fillStyle = '#FFE500'; ctx.font = '9px Arial';
    ctx.fillText(`${this._cmpData.position}  \u00b7  #${this._cmpData.jerseyNum}  \u00b7  ${this._cmpData.hand === 'R' ? 'Right' : 'Left'} Hand`, RPV_X + RPV_W / 2, CARD_Y + 31);
    const HSN_r = ['Crew','Spikes','Side Part','Slick','Long','Buzz','Receding','Afro','Mohawk','Cornrows','Bold'];
    ctx.fillStyle = 'rgba(255,255,255,0.30)'; ctx.font = '8px Arial';
    ctx.fillText(`${HSN_r[ap.hairIdx] ?? 'Crew'}  \u00b7  Tone ${ap.skinTone + 1}`, RPV_X + RPV_W / 2, CARD_Y + 46);

    // Helmet preview toggle
    const HELM_Y = CARD_Y + 68;
    ctx.fillStyle = this._cmpHelmet ? 'rgba(80,120,180,0.22)' : 'rgba(255,255,255,0.05)';
    ctx.beginPath(); ctx.roundRect(RPV_X - 4, HELM_Y, RPV_W + 8, 22, 3); ctx.fill();
    ctx.strokeStyle = this._cmpHelmet ? 'rgba(80,160,220,0.5)' : 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = this._cmpHelmet ? '#80c8f0' : 'rgba(255,255,255,0.38)'; ctx.font = 'bold 8px Arial';
    ctx.fillText(this._cmpHelmet ? 'REMOVE HELMET' : 'PREVIEW WITH HELMET', RPV_X + RPV_W / 2, HELM_Y + 15);

    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.font = '7px Arial';
    ctx.fillText('Appearance does not affect ratings', RPV_X + RPV_W / 2, 488);

    // ── BOTTOM BUTTONS ────────────────────────────────────────────────────
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.beginPath(); ctx.roundRect(14, BTN_Y, 90, BTN_H, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.font = 'bold 10px Arial'; ctx.textAlign = 'center';
    ctx.fillText('\u25c4 BACK', 14 + 45, BTN_Y + 18);

    ctx.fillStyle = 'rgba(212,175,55,0.25)';
    ctx.beginPath(); ctx.roundRect(380, BTN_Y, 160, BTN_H, 4); ctx.fill();
    ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#FFE500'; ctx.font = 'bold 11px Arial';
    ctx.fillText('SAVE PLAYER', 460, BTN_Y + 18);

    ctx.fillStyle = 'rgba(255,80,80,0.12)';
    ctx.beginPath(); ctx.roundRect(556, BTN_Y, 80, BTN_H, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(255,80,80,0.30)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#f08888'; ctx.font = 'bold 9px Arial';
    ctx.fillText('RESET', 596, BTN_Y + 18);
  }

  private checkMyPlayerClick(mx: number, my: number): void {
    const ap = this._cmpData.appearance;

    // ── LAYOUT CONSTANTS (must match rMyPlayer exactly) ──────────────────
    const SBX = 6, SBW = 184;
    const CNX = 196, CNW = 412;
    const RPX = 614;
    const CNY0 = 68;
    const BTN_Y = 498, BTN_H = 28;
    const TAB_X = SBX + 4, TAB_W = SBW - 8;
    const TAB_Y0 = 48, TAB_H = 34, TAB_GAP = 4;
    const RND_Y = TAB_Y0 + 6 * (TAB_H + TAB_GAP) + 5;
    const DIV_Y = RND_Y + 34;
    const INFO_Y0 = DIV_Y + 17, INFO_GAP = 22;

    // ── Category tabs (left sidebar) ─────────────────────────────────────
    const CATS = ['face', 'hair', 'facialHair', 'skinTone', 'eyeColor', 'accessory'] as const;
    for (let i = 0; i < CATS.length; i++) {
      const ty = TAB_Y0 + i * (TAB_H + TAB_GAP);
      if (mx >= TAB_X && mx <= TAB_X + TAB_W && my >= ty && my <= ty + TAB_H) {
        this._cmpCategory = CATS[i]!;
        this.state.activeTextField = '';
        return;
      }
    }

    // ── Randomize button ─────────────────────────────────────────────────
    if (mx >= TAB_X && mx <= TAB_X + TAB_W && my >= RND_Y && my <= RND_Y + 26) {
      ap.faceIdx      = Math.floor(Math.random() * 8);
      ap.skinTone     = Math.floor(Math.random() * 8);
      ap.hairIdx      = Math.floor(Math.random() * 11);
      ap.hairColor    = STAFF_HAIR_COLORS[Math.floor(Math.random() * STAFF_HAIR_COLORS.length)]!;
      ap.facialHair   = FACIAL_HAIRS[Math.floor(Math.random() * FACIAL_HAIRS.length)]!;
      ap.eyeColor     = STAFF_EYE_COLORS[Math.floor(Math.random() * STAFF_EYE_COLORS.length)]!;
      ap.eyebrowStyle = EYEBROW_STYLES[Math.floor(Math.random() * EYEBROW_STYLES.length)]!;
      ap.accessory    = ACCESSORIES[Math.floor(Math.random() * ACCESSORIES.length)]!;
      this._cmpData   = { ...this._cmpData, appearance: { ...ap } };
      return;
    }

    // ── Player info rows (left sidebar) ──────────────────────────────────
    const infoIds: Array<TextFieldId | 'pos' | 'hand'> = [
      'cmp_first', 'cmp_last', 'pos', 'cmp_jersey', 'hand',
    ];
    for (let i = 0; i < infoIds.length; i++) {
      const iy = INFO_Y0 + i * INFO_GAP;
      if (mx >= TAB_X && mx <= TAB_X + TAB_W && my >= iy && my <= iy + INFO_GAP - 2) {
        const id = infoIds[i]!;
        if (id === 'pos') {
          const isNext = mx >= TAB_X + TAB_W - 22;
          const isPrev = mx <= TAB_X + 22;
          if (!isNext && !isPrev) return;
          const posArr = MY_PLAYER_POSITIONS as readonly MyPlayerPosition[];
          const ci = posArr.indexOf(this._cmpData.position);
          this._cmpData = { ...this._cmpData, position: posArr[(ci + (isNext ? 1 : -1) + posArr.length) % posArr.length]! };
          return;
        }
        if (id === 'hand') {
          this._cmpData = { ...this._cmpData, hand: this._cmpData.hand === 'R' ? 'L' : 'R' };
          return;
        }
        this.state.activeTextField = id;
        return;
      }
    }

    // ── Center panel selection clicks ─────────────────────────────────────
    if (mx >= CNX && mx <= CNX + CNW) {
      switch (this._cmpCategory) {
        case 'face': {
          // 8 face preset thumbnails (4×2 grid)
          const TW = 84, TH = 90, TSTRIDE = 109, GAP_Y = 24;
          for (let fi = 0; fi < 8; fi++) {
            const col = fi % 4, row = Math.floor(fi / 4);
            const tx = CNX + col * TSTRIDE, ty = CNY0 + row * (TH + GAP_Y);
            if (mx >= tx && mx <= tx + TW && my >= ty && my <= ty + TH) {
              ap.faceIdx = fi;
              this._cmpData = { ...this._cmpData, appearance: { ...ap } }; return;
            }
          }
          // Eyebrow sub-cycler
          const EBCY = CNY0 + 2 * (TH + GAP_Y) + 20;
          if (my >= EBCY + 12 && my <= EBCY + 34) {
            const isNext = mx >= CNX + CNW - 30;
            const isPrev = mx <= CNX + 30;
            if (isNext || isPrev) {
              ap.eyebrowStyle = staffCycle(EYEBROW_STYLES, (ap.eyebrowStyle ?? 'natural') as StaffEyebrowStyle, (isNext ? 1 : -1) as 1 | -1);
              this._cmpData = { ...this._cmpData, appearance: { ...ap } }; return;
            }
          }
          break;
        }
        case 'hair': {
          const TW = 60, TH = 76, TSTRIDE = 70, IX0 = CNX + 40;
          // Prev/next arrows
          if (my >= CNY0 && my <= CNY0 + TH) {
            if (mx <= CNX + 38) {
              ap.hairIdx = (ap.hairIdx - 1 + 11) % 11;
              this._cmpData = { ...this._cmpData, appearance: { ...ap } }; return;
            }
            if (mx >= CNX + CNW - 28) {
              ap.hairIdx = (ap.hairIdx + 1) % 11;
              this._cmpData = { ...this._cmpData, appearance: { ...ap } }; return;
            }
            // Carousel thumbnail clicks
            for (let slot = 0; slot < 5; slot++) {
              const tx = IX0 + slot * TSTRIDE;
              if (mx >= tx && mx <= tx + TW) {
                ap.hairIdx = ((ap.hairIdx + slot - 2) % 11 + 11) % 11;
                this._cmpData = { ...this._cmpData, appearance: { ...ap } }; return;
              }
            }
          }
          // Hair color sub-cycler (disabled for Bold/Shaved idx 10)
          if (ap.hairIdx !== 10) {
            const HCCY = CNY0 + TH + 42;
            if (my >= HCCY + 12 && my <= HCCY + 34) {
              const isNext = mx >= CNX + CNW - 30;
              const isPrev = mx <= CNX + 30;
              if (isNext || isPrev) {
                ap.hairColor = staffCycle(STAFF_HAIR_COLORS, (ap.hairColor ?? 'brown') as StaffHairColor, (isNext ? 1 : -1) as 1 | -1);
                this._cmpData = { ...this._cmpData, appearance: { ...ap } }; return;
              }
            }
          }
          break;
        }
        case 'facialHair': {
          const FACIAL_LIST: FacialHair[] = ['none', 'goatee', 'beard', 'mustache', 'stubble'];
          const TW = 68, TH = 84, TSTRIDE = 81, FX0 = CNX + 10;
          for (let i = 0; i < FACIAL_LIST.length; i++) {
            const tx = FX0 + i * TSTRIDE;
            if (mx >= tx && mx <= tx + TW && my >= CNY0 && my <= CNY0 + TH) {
              ap.facialHair = FACIAL_LIST[i]!;
              this._cmpData = { ...this._cmpData, appearance: { ...ap } }; return;
            }
          }
          break;
        }
        case 'skinTone': {
          const TW = 80, TH = 58, TSTRIDE = 110, SFX0 = CNX + 1;
          for (let si = 0; si < 8; si++) {
            const col = si % 4, row = Math.floor(si / 4);
            const tx = SFX0 + col * TSTRIDE, ty = CNY0 + row * (TH + 34);
            if (mx >= tx && mx <= tx + TW && my >= ty && my <= ty + TH) {
              ap.skinTone = si;
              this._cmpData = { ...this._cmpData, appearance: { ...ap } }; return;
            }
          }
          break;
        }
        case 'eyeColor': {
          const EYE_LIST: StaffEyeColor[] = ['brown', 'blue', 'green', 'hazel', 'gray', 'amber'];
          const TW = 58, TH = 74, TSTRIDE = 70, EFX0 = CNX + 3;
          for (let i = 0; i < EYE_LIST.length; i++) {
            const tx = EFX0 + i * TSTRIDE;
            if (mx >= tx && mx <= tx + TW && my >= CNY0 && my <= CNY0 + TH) {
              ap.eyeColor = EYE_LIST[i]!;
              this._cmpData = { ...this._cmpData, appearance: { ...ap } }; return;
            }
          }
          break;
        }
        case 'accessory': {
          const ACC_LIST: StaffAccessory[] = ['none', 'glasses', 'sunglasses', 'visor', 'cap', 'headset'];
          const TW = 58, TH = 74, TSTRIDE = 70, AFX0 = CNX + 3;
          for (let i = 0; i < ACC_LIST.length; i++) {
            const tx = AFX0 + i * TSTRIDE;
            if (mx >= tx && mx <= tx + TW && my >= CNY0 && my <= CNY0 + TH) {
              ap.accessory = ACC_LIST[i]!;
              this._cmpData = { ...this._cmpData, appearance: { ...ap } }; return;
            }
          }
          break;
        }
      }
    }

    // ── Right panel: helmet preview toggle ────────────────────────────────
    const RPV_X = RPX + 14, RPV_Y = 52, RPV_W = 152, RPV_H = 192;
    const HELM_Y = RPV_Y + RPV_H + 14 + 68;
    if (mx >= RPV_X - 4 && mx <= RPV_X + RPV_W + 4 && my >= HELM_Y && my <= HELM_Y + 22) {
      this._cmpHelmet = !this._cmpHelmet;
      return;
    }

    // ── Bottom buttons ────────────────────────────────────────────────────
    if (mx >= 14 && mx <= 104 && my >= BTN_Y && my <= BTN_Y + BTN_H) {
      this.state.phase = 'customization_hub';
      this.state.activeTextField = '';
      return;
    }
    if (mx >= 380 && mx <= 540 && my >= BTN_Y && my <= BTN_Y + BTN_H) {
      saveMyPlayer({ ...this._cmpData });
      this.state.phase = 'customization_hub';
      this.state.activeTextField = '';
      return;
    }
    if (mx >= 556 && mx <= 636 && my >= BTN_Y && my <= BTN_Y + BTN_H) {
      resetMyPlayer();
      this._cmpData = getMyPlayer();
      this._cmpHelmet = false;
      this._cmpCategory = 'face';
      this.state.activeTextField = '';
      return;
    }

    // Blur text field on outside click
    const af = this.state.activeTextField;
    if (af === 'cmp_first' || af === 'cmp_last' || af === 'cmp_jersey') {
      this.state.activeTextField = '';
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // CUSTOMIZATION SAVES — manage 5 roster snapshot slots
  // ══════════════════════════════════════════════════════════════════════════

  private _drawSaveBg(title: string) {
    const ctx = this.ctx;
    ctx.fillStyle = '#07111f'; ctx.fillRect(0, 0, CW, CH);
    ctx.fillStyle = '#d4af37'; ctx.fillRect(0, 0, CW, 3);
    ctx.fillStyle = '#1a2840'; ctx.fillRect(0, 3, CW, 48);
    // BACK button
    ctx.fillStyle = 'rgba(170,200,255,0.12)'; ctx.beginPath(); ctx.roundRect(14, 12, 72, 26, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(212,175,55,0.35)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#aac8ff'; ctx.font = 'bold 11px Arial'; ctx.textAlign = 'left';
    ctx.fillText('◄ BACK', 26, 30);
    // Title
    ctx.fillStyle = '#d4af37'; ctx.font = 'bold 16px Arial'; ctx.textAlign = 'center';
    ctx.fillText(title, CW / 2, 33);
    // Active roster label
    const activeLabel = getActiveSlotLabel();
    ctx.fillStyle = 'rgba(255,229,0,0.55)'; ctx.font = '9px Arial';
    ctx.fillText(`Active: ${activeLabel}`, CW - 10, 33);
    ctx.textAlign = 'left';
  }

  private rCustomizationSaves() {
    const ctx = this.ctx;
    this._drawSaveBg('ROSTER SAVES');
    if (this._rsvMsgTimer > 0) this._rsvMsgTimer -= 1 / 60;

    const slots = this._rsvSlots.length === MAX_SLOTS ? this._rsvSlots : getRosterSlots();
    const CARD_H = 70, CARD_GAP = 8, CARD_X = 40, CARD_W = CW - 80, CARD_Y0 = 60;
    const activeIdx = getActiveSlotIdx();

    for (let i = 0; i < MAX_SLOTS; i++) {
      const slot = slots[i];
      const cy = CARD_Y0 + i * (CARD_H + CARD_GAP);
      const isActive = activeIdx === i;
      // Card bg
      ctx.fillStyle = isActive ? 'rgba(212,175,55,0.12)' : 'rgba(255,255,255,0.04)';
      ctx.beginPath(); ctx.roundRect(CARD_X, cy, CARD_W, CARD_H, 6); ctx.fill();
      ctx.strokeStyle = isActive ? '#d4af37' : 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1; ctx.stroke();

      // Slot label
      ctx.fillStyle = isActive ? '#d4af37' : 'rgba(255,255,255,0.5)';
      ctx.font = 'bold 10px Arial'; ctx.textAlign = 'left';
      ctx.fillText(`SLOT ${i + 1}`, CARD_X + 12, cy + 18);
      if (isActive) { ctx.fillStyle = '#FFE500'; ctx.font = '8px Arial'; ctx.fillText('◀ ACTIVE', CARD_X + 64, cy + 18); }

      if (this._rsvEditIdx === i) {
        // Name-entry mode
        const focused = this.state.activeTextField === 'rsv_name';
        ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.font = '10px Arial'; ctx.textAlign = 'left';
        ctx.fillText('Name this slot:', CARD_X + 12, cy + 42);
        const fx = CARD_X + 120, fw = 200, fh = 22;
        ctx.fillStyle = focused ? 'rgba(212,175,55,0.2)' : 'rgba(255,255,255,0.08)';
        ctx.beginPath(); ctx.roundRect(fx, cy + 28, fw, fh, 4); ctx.fill();
        ctx.strokeStyle = focused ? '#d4af37' : 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = this._rsvEditName ? '#fff' : 'rgba(255,255,255,0.3)';
        ctx.font = '12px Arial'; ctx.textAlign = 'left';
        ctx.fillText(this._rsvEditName || 'Enter name…', fx + 6, cy + 43);
        if (focused) { ctx.fillStyle = '#FFE500'; ctx.fillRect(fx + 6 + ctx.measureText(this._rsvEditName).width, cy + 31, 1.5, 14); }
        // Confirm / Cancel
        const confirmX = CARD_X + 340, cancelX = CARD_X + 448;
        const bY = cy + 27;
        ctx.fillStyle = 'rgba(40,160,80,0.3)'; ctx.beginPath(); ctx.roundRect(confirmX, bY, 96, 24, 4); ctx.fill();
        ctx.strokeStyle = 'rgba(40,200,80,0.5)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#40e080'; ctx.font = 'bold 10px Arial'; ctx.textAlign = 'center';
        ctx.fillText('CONFIRM', confirmX + 48, bY + 16);
        ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.roundRect(cancelX, bY, 68, 24, 4); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#aaa'; ctx.font = 'bold 10px Arial';
        ctx.fillText('CANCEL', cancelX + 34, bY + 16);
      } else if (slot) {
        // Slot name + date
        ctx.fillStyle = '#e8e8e8'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'left';
        ctx.fillText(slot.name, CARD_X + 12, cy + 36);
        const d = new Date(slot.savedAt);
        const dStr = `${d.toLocaleDateString()} ${d.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}`;
        ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.font = '9px Arial';
        ctx.fillText(dStr, CARD_X + 12, cy + 50);
        // Action buttons
        const btns = [
          { label: 'LOAD', x: CARD_X + CARD_W - 268, col: '#4a9eff' },
          { label: 'SAVE HERE', x: CARD_X + CARD_W - 198, col: '#d4af37' },
          { label: 'EXPORT', x: CARD_X + CARD_W - 118, col: '#80d0ff' },
          { label: 'DELETE', x: CARD_X + CARD_W - 50,  col: '#ff7070' },
        ];
        btns.forEach(btn => {
          const bw = btn.label === 'SAVE HERE' ? 72 : btn.label === 'EXPORT' ? 60 : 40;
          const bx = btn.x - bw, bY = cy + 22, bH = 24;
          ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.roundRect(bx, bY, bw, bH, 4); ctx.fill();
          ctx.strokeStyle = btn.col + '66'; ctx.lineWidth = 1; ctx.stroke();
          ctx.fillStyle = btn.col; ctx.font = 'bold 8px Arial'; ctx.textAlign = 'center';
          ctx.fillText(btn.label, bx + bw / 2, bY + 15);
        });
      } else {
        // Empty slot
        ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.font = '11px Arial'; ctx.textAlign = 'left';
        ctx.fillText('Empty', CARD_X + 12, cy + 36);
        // Save Here button
        const bx = CARD_X + CARD_W - 122, bY = cy + 22, bw = 80, bH = 24;
        ctx.fillStyle = 'rgba(212,175,55,0.15)'; ctx.beginPath(); ctx.roundRect(bx, bY, bw, bH, 4); ctx.fill();
        ctx.strokeStyle = 'rgba(212,175,55,0.4)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#d4af37'; ctx.font = 'bold 8px Arial'; ctx.textAlign = 'center';
        ctx.fillText('SAVE HERE', bx + bw / 2, bY + 15);
      }
    }

    // Bottom bar: Import + Export Current
    const botY = CARD_Y0 + MAX_SLOTS * (CARD_H + CARD_GAP) + 6;
    const importX = CW / 2 - 210, exportX = CW / 2 + 10, botBW = 190, botBH = 30;
    ctx.fillStyle = 'rgba(64,100,220,0.25)'; ctx.beginPath(); ctx.roundRect(importX, botY, botBW, botBH, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(100,140,255,0.5)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#aac8ff'; ctx.font = 'bold 11px Arial'; ctx.textAlign = 'center';
    ctx.fillText('📂  IMPORT FROM FILE', importX + botBW / 2, botY + 20);
    ctx.fillStyle = 'rgba(64,180,100,0.25)'; ctx.beginPath(); ctx.roundRect(exportX, botY, botBW, botBH, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(80,200,120,0.5)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#80e0a0'; ctx.font = 'bold 11px Arial'; ctx.textAlign = 'center';
    ctx.fillText('💾  EXPORT CURRENT', exportX + botBW / 2, botY + 20);

    // Status message
    if (this._rsvMsgTimer > 0) {
      ctx.fillStyle = `rgba(64,220,100,${Math.min(1, this._rsvMsgTimer)})`;
      ctx.font = 'bold 11px Arial'; ctx.textAlign = 'center';
      ctx.fillText(this._rsvMsg, CW / 2, botY + botBH + 18);
    }
  }

  private checkRosterSavesClick(mx: number, my: number) {
    // BACK
    if (mx > 14 && mx < 86 && my > 12 && my < 38) {
      this._rsvEditIdx = -1;
      this.state.activeTextField = '';
      this.state.phase = 'customization_hub';
      return;
    }

    const slots = this._rsvSlots.length === MAX_SLOTS ? this._rsvSlots : getRosterSlots();
    const CARD_H = 70, CARD_GAP = 8, CARD_X = 40, CARD_W = CW - 80, CARD_Y0 = 60;
    const OVR_CBS = {
      invalidatePlayers: invalidatePlayerCache,
      invalidateCoaches: invalidateCoachCache,
      invalidateTeams: invalidateTeamCache,
    };

    for (let i = 0; i < MAX_SLOTS; i++) {
      const slot = slots[i];
      const cy = CARD_Y0 + i * (CARD_H + CARD_GAP);
      if (my < cy || my > cy + CARD_H) continue;

      if (this._rsvEditIdx === i) {
        // In naming mode — check Confirm / Cancel
        const confirmX = CARD_X + 340, cancelX = CARD_X + 448, bY = cy + 27;
        if (mx > confirmX && mx < confirmX + 96 && my > bY && my < bY + 24) {
          const name = this._rsvEditName.trim() || `Roster ${i + 1}`;
          saveCurrentToSlot(i, name);
          this._rsvSlots = getRosterSlots();
          setActiveSlotIdx(i);
          this._rsvEditIdx = -1;
          this.state.activeTextField = '';
          this._rsvMsg = `Saved to Slot ${i + 1}!`;
          this._rsvMsgTimer = 2.5;
          return;
        }
        if (mx > cancelX && mx < cancelX + 68 && my > bY && my < bY + 24) {
          this._rsvEditIdx = -1;
          this.state.activeTextField = '';
          return;
        }
        // Name input field
        const fx = CARD_X + 120, fw = 200;
        if (mx > fx && mx < fx + fw && my > cy + 28 && my < cy + 50) {
          this.state.activeTextField = 'rsv_name';
        }
        return;
      }

      if (slot) {
        // Action button hit-tests (same layout as render)
        const btns: { label: string; x: number }[] = [
          { label: 'LOAD', x: CARD_X + CARD_W - 268 },
          { label: 'SAVE HERE', x: CARD_X + CARD_W - 198 },
          { label: 'EXPORT', x: CARD_X + CARD_W - 118 },
          { label: 'DELETE', x: CARD_X + CARD_W - 50 },
        ];
        for (const btn of btns) {
          const bw = btn.label === 'SAVE HERE' ? 72 : btn.label === 'EXPORT' ? 60 : 40;
          const bx = btn.x - bw, bY = cy + 22, bH = 24;
          if (mx > bx && mx < bx + bw && my > bY && my < bY + bH) {
            if (btn.label === 'LOAD') {
              const ok = applySlot(i, OVR_CBS);
              if (ok) {
                applyAllTeamOverridesInPlace(TEAMS);
                applyAllCoachOverridesInPlace();
                this._rsvSlots = getRosterSlots();
                this._rsvMsg = `Slot ${i + 1} loaded!`;
                this._rsvMsgTimer = 2.5;
              }
            } else if (btn.label === 'SAVE HERE') {
              this._rsvEditIdx = i;
              this._rsvEditName = slot.name;
              this.state.activeTextField = 'rsv_name';
            } else if (btn.label === 'EXPORT') {
              const json = exportSlotAsJSON(i);
              if (json) { this._pendingExport = json; }
            } else if (btn.label === 'DELETE') {
              deleteRosterSlot(i);
              this._rsvSlots = getRosterSlots();
              this._rsvMsg = `Slot ${i + 1} deleted.`;
              this._rsvMsgTimer = 2;
            }
            return;
          }
        }
      } else {
        // Empty — "SAVE HERE" button
        const bx = CARD_X + CARD_W - 122, bY = cy + 22, bw = 80, bH = 24;
        if (mx > bx && mx < bx + bw && my > bY && my < bY + bH) {
          this._rsvEditIdx = i;
          this._rsvEditName = '';
          this.state.activeTextField = 'rsv_name';
          return;
        }
      }
    }

    // Bottom bar
    const botY = CARD_Y0 + MAX_SLOTS * (CARD_H + CARD_GAP) + 6;
    const importX = CW / 2 - 210, exportX = CW / 2 + 10, botBW = 190, botBH = 30;
    if (mx > importX && mx < importX + botBW && my > botY && my < botY + botBH) {
      // Signal Game.tsx to open the file picker
      this._pendingExport = '__IMPORT_REQUEST__';
      return;
    }
    if (mx > exportX && mx < exportX + botBW && my > botY && my < botY + botBH) {
      this._pendingExport = exportCurrentAsJSON('My Roster');
      this._rsvMsg = 'Exporting…';
      this._rsvMsgTimer = 2;
      return;
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // ROSTER SELECT — choose base game or a saved slot for franchise/career
  // ══════════════════════════════════════════════════════════════════════════

  private rCustomizationRosterSelect() {
    const ctx = this.ctx;
    this._drawSaveBg('ROSTER SELECT');
    ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.font = '11px Arial'; ctx.textAlign = 'center';
    ctx.fillText('Choose which roster to use in Franchise & Career Mode', CW / 2, 52);

    const slots = this._rsvSlots.length === MAX_SLOTS ? this._rsvSlots : getRosterSlots();
    const activeIdx = getActiveSlotIdx();
    const ROWS = MAX_SLOTS + 1; // +1 for "Base Game" at index 0
    const ROW_H = 58, ROW_GAP = 8, ROW_X = 120, ROW_W = CW - 240, ROW_Y0 = 68;

    for (let i = 0; i < ROWS; i++) {
      const isBase = i === 0;
      const slotIdx = i - 1;
      const slot = isBase ? null : slots[slotIdx];
      const isActive = isBase ? activeIdx === null : activeIdx === slotIdx;
      const isEmpty = !isBase && !slot;

      const ry = ROW_Y0 + i * (ROW_H + ROW_GAP);
      ctx.fillStyle = isActive ? 'rgba(212,175,55,0.18)' : isEmpty ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.05)';
      ctx.beginPath(); ctx.roundRect(ROW_X, ry, ROW_W, ROW_H, 8); ctx.fill();
      ctx.strokeStyle = isActive ? '#d4af37' : isEmpty ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.15)';
      ctx.lineWidth = isActive ? 1.5 : 1; ctx.stroke();

      if (isActive) {
        ctx.fillStyle = '#FFE500'; ctx.font = 'bold 10px Arial'; ctx.textAlign = 'right';
        ctx.fillText('✔ ACTIVE', ROW_X + ROW_W - 12, ry + ROW_H / 2 + 4);
      }

      ctx.textAlign = 'left';
      if (isBase) {
        ctx.fillStyle = isActive ? '#d4af37' : '#e8e8e8';
        ctx.font = 'bold 14px Arial'; ctx.fillText('🎮  Base Game Roster', ROW_X + 20, ry + 22);
        ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.font = '10px Arial';
        ctx.fillText('Default ratings — no custom overrides applied', ROW_X + 20, ry + 40);
      } else if (slot) {
        ctx.fillStyle = isActive ? '#d4af37' : '#e8e8e8';
        ctx.font = 'bold 13px Arial'; ctx.fillText(`${slotIdx + 1}.  ${slot.name}`, ROW_X + 20, ry + 22);
        const d = new Date(slot.savedAt);
        ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.font = '9px Arial';
        ctx.fillText(`Saved ${d.toLocaleDateString()}`, ROW_X + 20, ry + 40);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        ctx.font = '11px Arial'; ctx.fillText(`${slotIdx + 1}.  Empty slot`, ROW_X + 20, ry + ROW_H / 2 + 4);
      }
    }

    ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.font = '9px Arial'; ctx.textAlign = 'center';
    ctx.fillText('Loading a roster applies its custom player / coach / team changes to all game modes.', CW / 2, ROW_Y0 + ROWS * (ROW_H + ROW_GAP) + 14);
  }

  private checkRosterSelectClick(mx: number, my: number) {
    // BACK
    if (mx > 14 && mx < 86 && my > 12 && my < 38) {
      this.state.phase = 'customization_saves';
      return;
    }

    const slots = this._rsvSlots.length === MAX_SLOTS ? this._rsvSlots : getRosterSlots();
    const ROWS = MAX_SLOTS + 1;
    const ROW_H = 58, ROW_GAP = 8, ROW_X = 120, ROW_W = CW - 240, ROW_Y0 = 68;
    const OVR_CBS = {
      invalidatePlayers: invalidatePlayerCache,
      invalidateCoaches: invalidateCoachCache,
      invalidateTeams: invalidateTeamCache,
    };

    for (let i = 0; i < ROWS; i++) {
      const ry = ROW_Y0 + i * (ROW_H + ROW_GAP);
      if (mx < ROW_X || mx > ROW_X + ROW_W || my < ry || my > ry + ROW_H) continue;

      if (i === 0) {
        // Base game roster
        resetToBaseRoster(OVR_CBS);
        applyAllTeamOverridesInPlace(TEAMS);
        applyAllCoachOverridesInPlace();
        this._rsvSlots = getRosterSlots();
        this.state.phase = 'customization_saves';
      } else {
        const slotIdx = i - 1;
        const slot = slots[slotIdx];
        if (!slot) return; // empty slot — no action
        applySlot(slotIdx, OVR_CBS);
        applyAllTeamOverridesInPlace(TEAMS);
        applyAllCoachOverridesInPlace();
        this._rsvSlots = getRosterSlots();
        this.state.phase = 'customization_saves';
      }
      return;
    }
  }

  // ── Public export / import bridge (polled by Game.tsx each frame) ─────────

  /** Non-null when the engine wants Game.tsx to trigger a file download or open a file picker. */
  public getPendingExport(): string | null { return this._pendingExport; }
  /** Call from Game.tsx after handling the pending export action. */
  public clearPendingExport(): void { this._pendingExport = null; }
  /** Called from Game.tsx when the user picks a JSON file to import. */
  public receiveImportedJSON(json: string): void {
    const OVR_CBS = {
      invalidatePlayers: invalidatePlayerCache,
      invalidateCoaches: invalidateCoachCache,
      invalidateTeams: invalidateTeamCache,
    };
    const idx = importFromJSON(json, OVR_CBS);
    if (idx >= 0) {
      applyAllTeamOverridesInPlace(TEAMS);
      applyAllCoachOverridesInPlace();
      this._rsvSlots = getRosterSlots();
      this._rsvMsg = `Imported to Slot ${idx + 1}!`;
      this._rsvMsgTimer = 3;
    } else {
      this._rsvMsg = 'Import failed — invalid file format.';
      this._rsvMsgTimer = 3;
    }
    this.state.phase = 'customization_saves';
  }

  // ── BOX SCORES ─────────────────────────────────────────────────────────────

  private rFranchiseBoxScores() {
    const ctx = this.ctx, fr = this.state.franchise;
    if (!fr) return;
    this._drawFranchiseBg('BOX SCORES', `Week 1 – ${fr.week <= 17 ? `Week ${fr.week}` : 'Playoffs'}`);
    const abbr = TEAMS[fr.userTeamIdx]?.abbr ?? '';
    // Collect all played games from schedule + playoffs
    const played = [
      ...fr.schedule.filter(m => m.played),
      ...fr.playoffs.filter(m => m.played),
    ];
    if (played.length === 0) {
      ctx.fillStyle = '#aaa'; ctx.font = '14px Arial'; ctx.textAlign = 'center';
      ctx.fillText('No games played yet.', CW/2, CH/2);
      ctx.textAlign = 'left';
      return;
    }
    // Two-column layout of score cards
    const colW = (CW - 50) / 2, cardH = 46, gapY = 6;
    const maxCards = Math.floor((CH - 72) / (cardH + gapY));
    played.slice(-maxCards * 2).forEach((m, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const cx2 = 20 + col * (colW + 10);
      const cy2 = 68 + row * (cardH + gapY);
      const hAbbr = TEAMS[m.homeIdx]?.abbr ?? '?';
      const aAbbr = TEAMS[m.awayIdx]?.abbr ?? '?';
      const userInGame = hAbbr === abbr || aAbbr === abbr;
      const hWon = (m.homeScore ?? 0) > (m.awayScore ?? 0);
      ctx.fillStyle = userInGame ? 'rgba(255,220,50,0.10)' : 'rgba(255,255,255,0.04)';
      ctx.strokeStyle = userInGame ? 'rgba(255,220,50,0.35)' : 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(cx2, cy2, colW, cardH, 6); ctx.fill(); ctx.stroke();
      // AWAY row
      ctx.font = 'bold 12px "Arial Black"';
      ctx.fillStyle = !hWon ? '#7ef0a0' : 'rgba(255,255,255,0.7)';
      ctx.textAlign = 'left'; ctx.fillText(aAbbr, cx2 + 10, cy2 + 18);
      ctx.textAlign = 'right'; ctx.fillText(String(m.awayScore ?? 0), cx2 + colW - 10, cy2 + 18);
      // HOME row
      ctx.fillStyle = hWon ? '#7ef0a0' : 'rgba(255,255,255,0.7)';
      ctx.textAlign = 'left'; ctx.fillText(hAbbr, cx2 + 10, cy2 + 36);
      ctx.textAlign = 'right'; ctx.fillText(String(m.homeScore ?? 0), cx2 + colW - 10, cy2 + 36);
      // Week label
      ctx.font = '9px Arial'; ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.textAlign = 'center';
      const wk = m.week <= 17 ? `Wk ${m.week}` : m.week === 18 ? 'WC' : m.week === 19 ? 'DIV' : m.week === 20 ? 'CONF' : 'SB';
      ctx.fillText(wk, cx2 + colW / 2, cy2 + 43);
      ctx.textAlign = 'left';
    });
    ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.font = '11px Arial'; ctx.textAlign = 'center';
    ctx.fillText('Click anywhere to go back', CW/2, CH - 10);
    ctx.textAlign = 'left';
  }

  private checkFranchiseBoxScoresClick(_mx: number, _my: number) {
    this.state.phase = 'franchise_hub';
  }

  // ── COACHING CAROUSEL ─────────────────────────────────────────────────────

  private rFranchiseCoachingCarousel() {
    const ctx = this.ctx, fr = this.state.franchise;
    if (!fr) return;
    const abbr = TEAMS[fr.userTeamIdx]?.abbr ?? '';
    this._drawFranchiseBg('COACHING CAROUSEL', `${abbr} — Pre-Draft Staff Review`);
    const baseCoach = ROSTER_DB_2026[abbr]?.coaching;
    const current: Record<string, string> = {
      hc: fr.userCoaching?.hc ?? baseCoach?.hc ?? 'TBD',
      off: fr.userCoaching?.off ?? baseCoach?.off ?? 'Balanced',
      def: fr.userCoaching?.def ?? baseCoach?.def ?? 'Hybrid',
    };
    // Candidate pools
    const HC_CANDIDATES = [
      'Ben Johnson','Eric Bieniemy','Dan Quinn','Robert Saleh','Todd Bowles',
      'Steve Spagnuolo','Wink Martindale','Raheem Morris','Jim Harbaugh','Andy Reid',
    ];
    const OFF_STYLES: string[] = ['Air Raid','West Coast','Balanced','Run Heavy','Vertical Attack','RPO-focused'];
    const DEF_STYLES: string[] = ['Blitz Heavy','Zone Coverage','Man Coverage','Hybrid'];

    const panelW = 280, panelH = 380, gap = 20;
    const totalW = 3 * panelW + 2 * gap;
    const px = (CW - totalW) / 2;
    const py = 62;

    [['HC', 'Head Coach', current.hc, HC_CANDIDATES],
     ['OFF', 'Offensive Scheme', current.off, OFF_STYLES],
     ['DEF', 'Defensive Scheme', current.def, DEF_STYLES],
    ].forEach(([tag, title, selected, pool], pi) => {
      const bx = px + pi * (panelW + gap);
      ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      ctx.lineWidth = 1; ctx.beginPath(); ctx.roundRect(bx, py, panelW, panelH, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFE500'; ctx.font = 'bold 11px "Arial Black"'; ctx.textAlign = 'center';
      ctx.fillText(String(tag), bx + panelW / 2, py + 18);
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.font = '10px Arial';
      ctx.fillText(String(title), bx + panelW / 2, py + 32);
      // Current selection badge
      ctx.fillStyle = 'rgba(255,220,50,0.18)'; ctx.beginPath();
      ctx.roundRect(bx + 10, py + 40, panelW - 20, 28, 5); ctx.fill();
      ctx.fillStyle = '#FFE500'; ctx.font = 'bold 11px Arial';
      ctx.fillText(String(selected), bx + panelW / 2, py + 58);
      // Candidate list
      const cands = pool as string[];
      cands.slice(0, 10).forEach((c, ci) => {
        const ry = py + 76 + ci * 28;
        const isSel = c === selected;
        ctx.fillStyle = isSel ? 'rgba(255,220,50,0.20)' : 'rgba(255,255,255,0.04)';
        ctx.strokeStyle = isSel ? 'rgba(255,220,50,0.5)' : 'transparent';
        ctx.lineWidth = 1; ctx.beginPath(); ctx.roundRect(bx + 10, ry, panelW - 20, 24, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = isSel ? '#FFE500' : 'rgba(255,255,255,0.75)';
        ctx.font = isSel ? 'bold 10px Arial' : '10px Arial';
        ctx.fillText(c, bx + panelW / 2, ry + 16);
      });
      ctx.textAlign = 'left';
    });

    // CONFIRM button
    ctx.fillStyle = '#FFE500'; ctx.beginPath();
    ctx.roundRect(CW / 2 - 150, CH - 54, 300, 40, 8); ctx.fill();
    ctx.fillStyle = '#000'; ctx.font = 'bold 14px "Arial Black"'; ctx.textAlign = 'center';
    ctx.fillText('✅  CONFIRM STAFF — ENTER DRAFT', CW / 2, CH - 27);
    ctx.textAlign = 'left';
    // Skip link
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.font = '11px Arial'; ctx.textAlign = 'center';
    ctx.fillText('Click any candidate to hire them · Confirm to lock in and proceed', CW / 2, CH - 8);
    ctx.textAlign = 'left';
  }

  private checkFranchiseCoachingCarouselClick(mx: number, my: number) {
    const fr = this.state.franchise;
    if (!fr) return;
    const abbr = TEAMS[fr.userTeamIdx]?.abbr ?? '';
    const baseCoach = ROSTER_DB_2026[abbr]?.coaching;
    const current = {
      hc:  fr.userCoaching?.hc  ?? baseCoach?.hc  ?? 'TBD',
      off: fr.userCoaching?.off ?? baseCoach?.off  ?? 'Balanced',
      def: fr.userCoaching?.def ?? baseCoach?.def  ?? 'Hybrid',
    };
    const HC_CANDIDATES = [
      'Ben Johnson','Eric Bieniemy','Dan Quinn','Robert Saleh','Todd Bowles',
      'Steve Spagnuolo','Wink Martindale','Raheem Morris','Jim Harbaugh','Andy Reid',
    ];
    const OFF_STYLES = ['Air Raid','West Coast','Balanced','Run Heavy','Vertical Attack','RPO-focused'] as const;
    const DEF_STYLES = ['Blitz Heavy','Zone Coverage','Man Coverage','Hybrid'] as const;
    const panelW = 280, panelH = 380, gap = 20;
    const totalW = 3 * panelW + 2 * gap;
    const px = (CW - totalW) / 2;
    const py = 62;
    // CONFIRM button
    if (mx > CW / 2 - 150 && mx < CW / 2 + 150 && my > CH - 54 && my < CH - 14) {
      fr.coachingCarouselDone = true;
      saveFranchise(fr);
      void this.persistCurrentSlot();
      if (fr.draftClass && fr.draftClass.draftOrder.length > 0) {
        this.state.phase = 'franchise_draft';
      } else {
        this.state.phase = 'franchise_draft_lobby';
      }
      return;
    }
    // Panel clicks
    const panels = [
      { tag: 'hc',  pool: HC_CANDIDATES },
      { tag: 'off', pool: OFF_STYLES as unknown as string[] },
      { tag: 'def', pool: DEF_STYLES as unknown as string[] },
    ];
    panels.forEach(({ tag, pool }, pi) => {
      const bx = px + pi * (panelW + gap);
      pool.slice(0, 10).forEach((c, ci) => {
        const ry = py + 76 + ci * 28;
        if (mx > bx + 10 && mx < bx + panelW - 10 && my > ry && my < ry + 24) {
          fr.userCoaching = { ...(fr.userCoaching ?? {}), [tag]: c };
          // Also update base coaching staff in roster for AI use
          const roster = ROSTER_DB_2026[abbr];
          if (roster) {
            if (tag === 'hc') roster.coaching.hc = c;
            if (tag === 'off') roster.coaching.off = c as typeof roster.coaching.off;
            if (tag === 'def') roster.coaching.def = c as typeof roster.coaching.def;
          }
          saveFranchise(fr);
        }
      });
    });
    // Back hit
    if (this._backHit(mx, my)) { this.state.phase = 'franchise_hub'; }
    void current;
  }

  // ─── PRACTICE MODE ────────────────────────────────────────────────────────
  private rPracticeSetup() {
    const ctx = this.ctx, s = this.state, cx = CW / 2;
    const grd = ctx.createLinearGradient(0, 0, 0, CH);
    grd.addColorStop(0, "#04110a"); grd.addColorStop(1, "#071a0e");
    ctx.fillStyle = grd; ctx.fillRect(0, 0, CW, CH);

    // Header
    ctx.fillStyle = "rgba(255,255,255,0.06)"; ctx.fillRect(0, 0, CW, 52);
    ctx.fillStyle = "#40e060"; ctx.font = 'bold 22px "Arial Black",sans-serif';
    ctx.textAlign = "center"; ctx.fillText("PRACTICE HUB", cx, 34);
    ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.font = "11px Arial";
    ctx.fillText("Sharpen your skills — no Franchise impact", cx, 48);
    ctx.fillStyle = "rgba(255,255,255,0.12)"; ctx.beginPath();
    ctx.roundRect(14, 12, 88, 28, 5); ctx.fill();
    ctx.fillStyle = "#aac8ff"; ctx.font = 'bold 12px Arial'; ctx.textAlign = "left";
    ctx.fillText("\u25c4 BACK", 30, 30);

    // Divider
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    ctx.fillRect(372, 58, 1, CH - 68);

    // ── Left: Team pickers ─────────────────────────────────────────────────
    const LX = 18, LW = 350;
    const drawTeamCard = (label: string, teamIdx: number, cardY: number) => {
      const tm = TEAMS[teamIdx]!;
      ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.font = 'bold 10px "Arial Black"';
      ctx.textAlign = "left"; ctx.fillText(label, LX, cardY);
      ctx.fillStyle = tm.primary;
      ctx.beginPath(); ctx.roundRect(LX, cardY + 6, LW, 82, 8); ctx.fill();
      ctx.fillStyle = tm.secondary;
      ctx.beginPath(); ctx.roundRect(LX, cardY + 6, 6, 82, [8, 0, 0, 8]); ctx.fill();
      ctx.fillStyle = tm.textColor;
      ctx.font = 'bold 34px "Arial Black",sans-serif'; ctx.textAlign = "center";
      ctx.fillText(tm.abbr, LX + LW / 2, cardY + 58);
      ctx.font = "bold 11px Arial";
      ctx.fillText(tm.city, LX + LW / 2, cardY + 78);
      const ay = cardY + 30;
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.beginPath(); ctx.roundRect(LX + 8, ay, 26, 30, 5); ctx.fill();
      ctx.beginPath(); ctx.roundRect(LX + LW - 34, ay, 26, 30, 5); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = "bold 14px Arial"; ctx.textAlign = "center";
      ctx.fillText("◄", LX + 21, ay + 20);
      ctx.fillText("►", LX + LW - 21, ay + 20);
    };
    drawTeamCard("YOUR TEAM", s.selectedTeam1, 60);
    drawTeamCard("OPPONENT",  s.selectedTeam2, 162);

    // Minigames button (left panel, below team cards)
    const mgY = 264;
    ctx.fillStyle = "rgba(255,200,50,0.08)"; ctx.beginPath();
    ctx.roundRect(LX, mgY, LW, 36, 8); ctx.fill();
    ctx.strokeStyle = "rgba(255,200,50,0.30)"; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = "#ffc840"; ctx.font = 'bold 13px "Arial Black"'; ctx.textAlign = "center";
    ctx.fillText("MINIGAMES", LX + LW / 2, mgY + 24);
    ctx.fillStyle = "rgba(255,200,50,0.55)"; ctx.font = "10px Arial";
    ctx.fillText("QB · WR · RB · Defense · Special Teams", LX + LW / 2, mgY + 40);

    // ── Right: Drill picker (2-col × 3-row grid) ───────────────────────────
    const RX = 382, RW = CW - RX - 14;
    const colW = (RW - 10) / 2, cardH = 62, DY = 70;
    ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.font = 'bold 10px "Arial Black"';
    ctx.textAlign = "left"; ctx.fillText("DRILL TYPE", RX, 58);

    const drills: { id: typeof s.practiceDrill; label: string; desc: string; tag?: string }[] = [
      { id: "scrimmage",     label: "Full Scrimmage",  desc: "Normal game from kickoff" },
      { id: "2min",          label: "2-Minute Drill",  desc: "Down 3, own 25, 2:00 left" },
      { id: "redzone",       label: "Red Zone",        desc: "1st & 10 from opp. 15-yard line" },
      { id: "situational",   label: "Situational",     desc: "Choose your scenario", tag: "NEW" },
      { id: "lab",           label: "Playbook Lab",    desc: "No defense — run routes freely", tag: "NEW" },
      { id: "special_teams", label: "Special Teams",   desc: "Kickoff, punts, field goals" },
    ];

    drills.forEach((d, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const dx = RX + col * (colW + 10);
      const dy = DY + row * (cardH + 8);
      const sel = s.practiceDrill === d.id;
      ctx.fillStyle = sel ? "rgba(64,224,96,0.12)" : "rgba(255,255,255,0.04)";
      ctx.beginPath(); ctx.roundRect(dx, dy, colW, cardH, 8); ctx.fill();
      ctx.strokeStyle = sel ? "#40e060" : "rgba(255,255,255,0.08)";
      ctx.lineWidth = sel ? 2 : 1; ctx.stroke();
      ctx.fillStyle = sel ? "#40e060" : "#e0e8ff"; ctx.font = 'bold 12px "Arial Black"';
      ctx.textAlign = "left"; ctx.fillText(d.label, dx + 12, dy + 24);
      ctx.fillStyle = "rgba(255,255,255,0.38)"; ctx.font = "10px Arial";
      ctx.fillText(d.desc, dx + 12, dy + 42);
      if (sel) {
        ctx.fillStyle = "#40e060"; ctx.textAlign = "right";
        ctx.fillText("✓", dx + colW - 10, dy + 24);
      }
      if (d.tag) {
        ctx.fillStyle = "rgba(255,160,50,0.18)";
        ctx.beginPath(); ctx.roundRect(dx + colW - 42, dy + 8, 32, 16, 4); ctx.fill();
        ctx.fillStyle = "#ffaa33"; ctx.font = 'bold 9px "Arial Black"'; ctx.textAlign = "center";
        ctx.fillText(d.tag, dx + colW - 26, dy + 20);
      }
    });

    // ── Situational sub-picker (visible when situational drill selected) ────
    if (s.practiceDrill === "situational") {
      const sY = DY + 3 * (cardH + 8) + 6;
      ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.font = 'bold 9px "Arial Black"';
      ctx.textAlign = "left"; ctx.fillText("SELECT SCENARIO:", RX, sY);
      const situations: { id: typeof s.practiceSituation; label: string }[] = [
        { id: "third_long",   label: "3rd & Long" },
        { id: "redzone",      label: "Red Zone" },
        { id: "goal_line",    label: "Goal Line" },
        { id: "2min_warning", label: "2-Min Warning" },
      ];
      const pillW = (RW - 18) / 4;
      situations.forEach((sit, i) => {
        const px = RX + i * (pillW + 6);
        const py = sY + 10;
        const selSit = s.practiceSituation === sit.id;
        ctx.fillStyle = selSit ? "rgba(64,224,96,0.18)" : "rgba(255,255,255,0.05)";
        ctx.beginPath(); ctx.roundRect(px, py, pillW, 28, 6); ctx.fill();
        ctx.strokeStyle = selSit ? "#40e060" : "rgba(255,255,255,0.12)";
        ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = selSit ? "#40e060" : "#b0c4de";
        ctx.font = 'bold 10px "Arial Black"'; ctx.textAlign = "center";
        ctx.fillText(sit.label, px + pillW / 2, py + 18);
      });
    }

    // ── Playbook Lab: start position picker ──────────────────────────────
    if (s.practiceDrill === 'lab') {
      const posY = DY + 3 * (cardH + 8) + 6;
      ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.font = 'bold 9px "Arial Black"';
      ctx.textAlign = "left"; ctx.fillText("LAB START SPOT:", RX, posY);
      const spots: { label: string; fp: number }[] = [
        { label: 'OWN 20',   fp: 20 },
        { label: 'OWN 40',   fp: 40 },
        { label: 'MIDFIELD', fp: 50 },
        { label: 'OPP 25',   fp: 75 },
        { label: 'GOAL LINE',fp: 97 },
      ];
      const sW = (RW - (spots.length - 1) * 5) / spots.length;
      spots.forEach((sp, i) => {
        const sx = RX + i * (sW + 5), sy = posY + 8;
        const sel = s.practiceFieldPos === sp.fp;
        ctx.fillStyle = sel ? 'rgba(64,224,96,0.18)' : 'rgba(255,255,255,0.05)';
        ctx.beginPath(); ctx.roundRect(sx, sy, sW, 26, 5); ctx.fill();
        ctx.strokeStyle = sel ? '#40e060' : 'rgba(255,255,255,0.10)';
        ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = sel ? '#40e060' : '#b0c4de';
        ctx.font = `bold 8px "Courier New",monospace`; ctx.textAlign = 'center';
        ctx.fillText(sp.label, sx + sW / 2, sy + 17);
      });
    }

    // ── Start button ──────────────────────────────────────────────────────
    const btnY = CH - 54, btnW = 280;
    ctx.fillStyle = "#40e060"; ctx.beginPath();
    ctx.roundRect(cx - btnW / 2, btnY, btnW, 40, 8); ctx.fill();
    ctx.fillStyle = "#000"; ctx.font = 'bold 15px "Arial Black"';
    ctx.textAlign = "center"; ctx.fillText("START PRACTICE", cx, btnY + 26);
    ctx.fillStyle = "rgba(255,255,255,0.22)"; ctx.font = "11px Arial";
    ctx.fillText("Practice never counts toward your Franchise record.", cx, CH - 8);
  }

  private checkPracticeSetupClick(mx: number, my: number) {
    const s = this.state, cx = CW / 2;
    const LX = 18, LW = 350;
    const RX = 382, RW = CW - RX - 14;
    const colW = (RW - 10) / 2, cardH = 62, DY = 70;

    // Back button
    if (mx > 14 && mx < 102 && my > 12 && my < 40) { s.phase = "main_menu"; return; }

    // Your team arrows (card at y=60, arrows at cardY+30=90)
    const ay1 = 60 + 30;
    if (my > ay1 && my < ay1 + 30) {
      if (mx > LX + 8 && mx < LX + 34) {
        s.selectedTeam1 = (s.selectedTeam1 - 1 + TEAMS.length) % TEAMS.length; return;
      }
      if (mx > LX + LW - 34 && mx < LX + LW - 8) {
        s.selectedTeam1 = (s.selectedTeam1 + 1) % TEAMS.length; return;
      }
    }

    // Opponent arrows (card at y=162, arrows at cardY+30=192)
    const ay2 = 162 + 30;
    if (my > ay2 && my < ay2 + 30) {
      if (mx > LX + 8 && mx < LX + 34) {
        s.selectedTeam2 = (s.selectedTeam2 - 1 + TEAMS.length) % TEAMS.length; return;
      }
      if (mx > LX + LW - 34 && mx < LX + LW - 8) {
        s.selectedTeam2 = (s.selectedTeam2 + 1) % TEAMS.length; return;
      }
    }

    // Minigames button (y=264, h=36)
    if (mx > LX && mx < LX + LW && my > 264 && my < 300) {
      s.phase = "minigames_menu"; return;
    }

    // Drill cards (2 cols × 3 rows)
    const drillIds: (typeof s.practiceDrill)[] = [
      "scrimmage", "2min", "redzone", "situational", "lab", "special_teams",
    ];
    for (let i = 0; i < drillIds.length; i++) {
      const col = i % 2, row = Math.floor(i / 2);
      const dx = RX + col * (colW + 10);
      const dy = DY + row * (cardH + 8);
      if (mx > dx && mx < dx + colW && my > dy && my < dy + cardH) {
        s.practiceDrill = drillIds[i]!; return;
      }
    }

    // Situational sub-picker pills
    if (s.practiceDrill === "situational") {
      const sY = DY + 3 * (cardH + 8) + 16; // pill row y
      const pillW = (RW - 18) / 4;
      const situations: (typeof s.practiceSituation)[] = [
        "third_long", "redzone", "goal_line", "2min_warning",
      ];
      for (let i = 0; i < situations.length; i++) {
        const px = RX + i * (pillW + 6);
        if (mx > px && mx < px + pillW && my > sY && my < sY + 28) {
          s.practiceSituation = situations[i]!; return;
        }
      }
    }

    // Playbook Lab: start position picker
    if (s.practiceDrill === 'lab') {
      const posY = DY + 3 * (cardH + 8) + 6;
      const spots = [20, 40, 50, 75, 97];
      const sW = (RW - (spots.length - 1) * 5) / spots.length;
      for (let i = 0; i < spots.length; i++) {
        const sx = RX + i * (sW + 5), sy = posY + 8;
        if (mx > sx && mx < sx + sW && my > sy && my < sy + 26) {
          s.practiceFieldPos = spots[i]!; return;
        }
      }
    }

    // Start button
    const btnY = CH - 54, btnW = 280;
    if (mx > cx - btnW / 2 && mx < cx + btnW / 2 && my > btnY && my < btnY + 40) {
      s.practiceMode = true;
      s.controlledTeam = "home";
      if (s.practiceDrill === "scrimmage" || s.practiceDrill === "special_teams") {
        this.startGame(); // full broadcast intro + kickoff
      } else {
        this.startPracticeDrillDirect(); // skip to play_call immediately
      }
    }
  }

  // ── Direct practice drill start: bypasses broadcast intro, jumps to play_call ──
  private startPracticeDrillDirect() {
    const s = this.state;
    s.homeTeam  = TEAMS[s.selectedTeam1]!;
    s.awayTeam  = TEAMS[s.selectedTeam2]!;
    s.homeScore = 0; s.awayScore = 0;
    s.quarter   = 1; s.timeRemaining = 900;
    s.possession = s.controlledTeam;
    s.fieldPosition = 20;
    s.down = 1; s.distance = 10;
    s.coinTossWinner = null;
    s.kickingTeam = "away";
    s.phaseTimer  = 0;
    s.selectedPlay    = null;
    s.selectedDefPlay = null;
    s.practiceLabMode = false;
    s.gameStats = {};
    this.particles = [];
    this.commentaryText  = "";
    this.commentaryTimer = 0;
    this.camera.x = FW / 2;
    this.camera.y = FH / 2;
    this.camera.zoom = 1.0;
    this.camera.targetZoom = 1.0;
    const isHome = s.controlledTeam === "home";

    switch (s.practiceDrill) {
      case "2min":
        s.quarter = 4; s.timeRemaining = 120; s.fieldPosition = 25;
        s.homeScore = isHome ? 0 : 3; s.awayScore = isHome ? 3 : 0;
        break;
      case "redzone":
        s.quarter = 3; s.timeRemaining = 180; s.fieldPosition = 85;
        break;
      case "lab":
        s.practiceLabMode = true;
        s.fieldPosition = s.practiceFieldPos; // user-selected start spot
        break;
      case "situational":
        s.quarter = 4;
        switch (s.practiceSituation) {
          case "third_long":
            s.fieldPosition = 35; s.down = 3; s.distance = 14; s.timeRemaining = 120; break;
          case "redzone":
            s.fieldPosition = 85; s.timeRemaining = 120; break;
          case "goal_line":
            s.fieldPosition = 97; s.distance = 3; s.timeRemaining = 60; break;
          case "2min_warning":
            s.fieldPosition = 25; s.timeRemaining = 120;
            s.homeScore = isHome ? 0 : 7; s.awayScore = isHome ? 7 : 0; break;
        }
        break;
    }

    s.firstDownMarker = Math.min(s.fieldPosition + s.distance, 100);
    // Stadium System: practice drills bypass startGame, so init the world directly
    this._initWorldForGame();
    s.phase = "play_call";
  }

  // ── Minigames menu render ─────────────────────────────────────────────────
  private rMinigamesMenu() {
    const ctx = this.ctx, s = this.state, cx = CW / 2;
    const grd = ctx.createLinearGradient(0, 0, 0, CH);
    grd.addColorStop(0, "#0a0a18"); grd.addColorStop(1, "#0f0f25");
    ctx.fillStyle = grd; ctx.fillRect(0, 0, CW, CH);

    // Header
    ctx.fillStyle = "rgba(255,255,255,0.06)"; ctx.fillRect(0, 0, CW, 52);
    ctx.fillStyle = "#ffc840"; ctx.font = 'bold 22px "Arial Black",sans-serif';
    ctx.textAlign = "center"; ctx.fillText("MINIGAMES", cx, 34);
    ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.font = "11px Arial";
    ctx.fillText("Position drills · Skill challenges · No franchise impact", cx, 48);
    ctx.fillStyle = "rgba(255,255,255,0.12)"; ctx.beginPath();
    ctx.roundRect(14, 12, 88, 28, 5); ctx.fill();
    ctx.fillStyle = "#aac8ff"; ctx.font = 'bold 12px Arial'; ctx.textAlign = "left";
    ctx.fillText("\u25c4 BACK", 30, 30);

    // ── Category tabs ──
    type MGTab = GameState['minigamesTab'];
    const tabs: { id: MGTab; label: string; icon: string; color: string }[] = [
      { id: 'qb',  label: 'QB DRILLS',  icon: '🎯', color: '#4488ff' },
      { id: 'wr',  label: 'WR DRILLS',  icon: '🏈', color: '#44cc88' },
      { id: 'rb',  label: 'RB DRILLS',  icon: '💨', color: '#ff9933' },
      { id: 'def', label: 'DEFENSE',    icon: '🛡',  color: '#cc44ff' },
      { id: 'st',  label: 'SPEC TEAMS', icon: '🦶',  color: '#ff4466' },
    ];
    const tabW = 172, tabH = 34, tabGap = 6;
    const tabsTotal = tabs.length * tabW + (tabs.length - 1) * tabGap;
    const tabX0 = cx - tabsTotal / 2;
    const tabY = 60;
    tabs.forEach((t, i) => {
      const tx = tabX0 + i * (tabW + tabGap);
      const active = t.id === s.minigamesTab;
      ctx.fillStyle = active ? t.color + '28' : 'rgba(255,255,255,0.04)';
      ctx.beginPath(); ctx.roundRect(tx, tabY, tabW, tabH, 6); ctx.fill();
      ctx.strokeStyle = active ? t.color : 'rgba(255,255,255,0.08)';
      ctx.lineWidth = active ? 2 : 1; ctx.stroke();
      ctx.fillStyle = active ? t.color : 'rgba(255,255,255,0.35)';
      ctx.font = `${active ? 'bold ' : ''}11px "Arial Black",sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(`${t.icon} ${t.label}`, tx + tabW / 2, tabY + 22);
    });

    // ── Drill data per category ──
    type DrillEntry = { id: string; label: string; desc: string; avail: boolean };
    const drillsByTab: Record<MGTab, DrillEntry[]> = {
      qb: [
        { id: '2min_challenge',   label: '2-Min Challenge',      desc: 'Drive 75 yds before the clock hits zero',   avail: true  },
        { id: 'qb_accuracy',      label: 'QB Accuracy',          desc: 'Hit moving targets at every depth',          avail: false },
        { id: 'pocket_presence',  label: 'Pocket Presence',      desc: 'Avoid pass rush, find the open receiver',    avail: false },
        { id: 'deep_ball',        label: 'Deep Ball Timing',     desc: 'Arc and release window on go routes',        avail: false },
        { id: 'coverage_read',    label: 'Coverage Recognition', desc: 'Identify defensive shells pre-snap',         avail: false },
        { id: 'rz_decisions',     label: 'Red Zone IQ',          desc: 'Quick reads in tight scoring windows',       avail: false },
      ],
      wr: [
        { id: 'catch_lab',        label: 'Catch Lab',            desc: 'Adjust to placement, secure the ball',       avail: false },
        { id: 'route_tree',       label: 'Route Tree Mastery',   desc: 'Run every major route with precision',       avail: false },
        { id: 'release_battle',   label: 'Release Battle',       desc: 'Beat press coverage at the line',            avail: false },
        { id: 'sideline_toes',    label: 'Sideline Awareness',   desc: 'Tap toes and maintain possession in-bounds', avail: false },
        { id: 'jump_ball',        label: 'Contested Catch Arena', desc: 'Win 50/50 jump balls against DBs',          avail: false },
      ],
      rb: [
        { id: 'vision_drill',     label: 'Vision Drill',         desc: 'Read blocks and find the correct gap',       avail: false },
        { id: 'open_field',       label: 'Open Field Moves',     desc: 'Time jukes, spins, and stiff arms',          avail: false },
        { id: 'pass_pro',         label: 'Pass Protection',      desc: 'Identify and block blitz packages',          avail: false },
        { id: 'goal_line_power',  label: 'Goal Line Power',      desc: 'Finish through contact from the 1-yard line',avail: false },
      ],
      def: [
        { id: 'coverage_lab',     label: 'Coverage Lab',         desc: 'Match routes in man and zone coverage',      avail: false },
        { id: 'int_drill',        label: 'Interception Drill',   desc: 'Read the QB and jump throwing lanes',        avail: false },
        { id: 'tackle_angles',    label: 'Tackling Angles',      desc: 'Take efficient pursuit paths to the ball',   avail: false },
        { id: 'pass_rush_duel',   label: 'Pass Rush Duel',       desc: 'Use moves to beat blockers off the edge',    avail: false },
        { id: 'run_fit',          label: 'Run Fit Trainer',      desc: 'Fill gaps and shed blocks in run defense',   avail: false },
      ],
      st: [
        { id: 'fg_accuracy',      label: 'Field Goal Accuracy',  desc: 'Aim and time kicks in variable wind',        avail: false },
        { id: 'punt_placement',   label: 'Punt Placement',       desc: 'Land punts inside target zones',             avail: false },
        { id: 'kick_return',      label: 'Kick Return Challenge', desc: 'Navigate lanes and break open-field tackles',avail: false },
        { id: 'punt_return',      label: 'Punt Return Reaction', desc: 'Catch and return with proper timing',        avail: false },
        { id: 'onside',           label: 'Onside Recovery',      desc: 'Compete for loose-ball control',             avail: false },
      ],
    };
    const activeDrills = drillsByTab[s.minigamesTab];
    const tabColor = tabs.find(t => t.id === s.minigamesTab)!.color;

    // Drill cards — 3 per row, 2 rows max
    const cardW = (CW - 28 - 16) / 3, cardH = 68, cardGap = 8;
    const gridY = tabY + tabH + 14;
    activeDrills.forEach((d, i) => {
      const col = i % 3, row = Math.floor(i / 3);
      const gx = 14 + col * (cardW + cardGap);
      const gy = gridY + row * (cardH + cardGap);
      ctx.fillStyle = d.avail ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.03)';
      ctx.beginPath(); ctx.roundRect(gx, gy, cardW, cardH, 8); ctx.fill();
      ctx.strokeStyle = d.avail ? tabColor + '55' : 'rgba(255,255,255,0.07)';
      ctx.lineWidth = d.avail ? 1.5 : 1; ctx.stroke();
      // Left accent stripe
      ctx.fillStyle = d.avail ? tabColor : '#333344';
      ctx.beginPath(); ctx.roundRect(gx, gy, 4, cardH, [8, 0, 0, 8]); ctx.fill();
      // Label
      ctx.fillStyle = d.avail ? '#ffffff' : '#555566';
      ctx.font = `bold 12px "Arial Black",sans-serif`; ctx.textAlign = 'left';
      ctx.fillText(d.label, gx + 14, gy + 24);
      // Desc
      ctx.fillStyle = 'rgba(255,255,255,0.32)'; ctx.font = '9px Arial';
      ctx.fillText(d.desc, gx + 14, gy + 42);
      // Badge
      if (d.avail) {
        ctx.fillStyle = tabColor;
        ctx.beginPath(); ctx.roundRect(gx + cardW - 68, gy + cardH - 30, 60, 20, 4); ctx.fill();
        ctx.fillStyle = '#000'; ctx.font = 'bold 9px "Arial Black"'; ctx.textAlign = 'center';
        ctx.fillText('\u25b6 PLAY', gx + cardW - 38, gy + cardH - 16);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.07)';
        ctx.beginPath(); ctx.roundRect(gx + cardW - 90, gy + cardH - 30, 82, 20, 4); ctx.fill();
        ctx.fillStyle = '#444455'; ctx.font = 'bold 8px "Arial Black"'; ctx.textAlign = 'center';
        ctx.fillText('COMING SOON', gx + cardW - 49, gy + cardH - 16);
      }
    });
  }

  // ── Minigames menu click handler ──────────────────────────────────────────
  private checkMinigamesMenuClick(mx: number, my: number) {
    const s = this.state, cx = CW / 2;
    // Back to Practice Hub
    if (mx > 14 && mx < 102 && my > 12 && my < 40) { s.phase = "practice_setup"; return; }

    // Category tab row
    type MGTab = GameState['minigamesTab'];
    const tabs: MGTab[] = ['qb', 'wr', 'rb', 'def', 'st'];
    const tabW = 172, tabH = 34, tabGap = 6;
    const tabsTotal = tabs.length * tabW + (tabs.length - 1) * tabGap;
    const tabX0 = cx - tabsTotal / 2;
    const tabY = 60;
    for (let i = 0; i < tabs.length; i++) {
      const tx = tabX0 + i * (tabW + tabGap);
      if (mx > tx && mx < tx + tabW && my > tabY && my < tabY + tabH) {
        s.minigamesTab = tabs[i]!; return;
      }
    }

    // Drill cards grid (3 per row)
    const cardW = (CW - 28 - 16) / 3, cardH = 68, cardGap = 8;
    const gridY = tabY + tabH + 14;
    // Only "2min_challenge" on the QB tab is currently playable
    const qbDrills = ['2min_challenge', 'qb_accuracy', 'pocket_presence', 'deep_ball', 'coverage_read', 'rz_decisions'];
    if (s.minigamesTab === 'qb') {
      for (let i = 0; i < qbDrills.length; i++) {
        const col = i % 3, row = Math.floor(i / 3);
        const gx = 14 + col * (cardW + cardGap);
        const gy = gridY + row * (cardH + cardGap);
        if (mx > gx && mx < gx + cardW && my > gy && my < gy + cardH) {
          if (qbDrills[i] === '2min_challenge') {
            s.practiceMode = true;
            s.controlledTeam = "home";
            s.practiceDrill = "2min";
            this.startPracticeDrillDirect();
          }
          return;
        }
      }
    }
  }

  // ── Franchise stats dedicated click handler ────────────────────────────
  private checkFranchiseStatsClick(mx: number, my: number) {
    // BACK button
    if (mx > 14 && mx < 96 && my > 12 && my < 38) {
      this.state.phase = "franchise_hub";
      return;
    }
    const fr = this.state.franchise;
    if (!fr) return;
    const colW = 220, gap = 16;
    const totalW = colW * 4 + gap * 3;
    const startX = (CW - totalW) / 2;
    const checkCol = (colIdx: number, top: number, rows: LeaderRow[]) => {
      const cx0 = startX + colIdx * (colW + gap);
      for (let i = 0; i < Math.min(rows.length, 8); i++) {
        const ry = top + 24 + i * 17 + 12;
        if (mx > cx0 && mx < cx0 + colW && my > ry - 11 && my < ry + 6) {
          const r = rows[i]!;
          const db = ROSTER_DB_2026[r.abbr];
          const player = db?.players.find(p => p.num === r.num && p.pos === r.pos);
          this.state.profilePlayer = {
            name: r.name, abbr: r.abbr, pos: r.pos, num: r.num, age: player?.age ?? 30,
            ovr: player?.ovr ?? 70,
          };
          this.state.phase = "player_profile";
          return true;
        }
      }
      return false;
    };
    const top = 62, top2 = 290;
    // Must set return phase BEFORE checkCol calls (checkCol may change state.phase)
    this._profileReturnPhase = 'franchise_stats';
    if (checkCol(0, top,  mvpRace(fr, 6)))                       return;
    if (checkCol(1, top,  leadersByCategory(fr, 'passYds', 6)))  return;
    if (checkCol(2, top,  leadersByCategory(fr, 'rushYds', 6)))  return;
    if (checkCol(3, top,  leadersByCategory(fr, 'recYds', 6)))   return;
    if (checkCol(0, top2, leadersByCategory(fr, 'passTD', 6)))   return;
    if (checkCol(1, top2, leadersByCategory(fr, 'rushTD', 6)))   return;
    if (checkCol(2, top2, leadersByCategory(fr, 'sacks', 6)))    return;
    if (checkCol(3, top2, leadersByCategory(fr, 'ints', 6)))     return;
  }

  // ── Player profile screen ─────────────────────────────────────────────
  private rPlayerProfile() {
    const ctx = this.ctx;
    const p = this.state.profilePlayer;
    const fr = this.state.franchise;
    if (!p) { this.state.phase = "franchise_stats"; return; }

    const teamData = TEAMS.find(t => t.abbr === p.abbr);
    const primary   = teamData?.primary   ?? "#1a2840";
    const secondary = teamData?.secondary ?? "#d4af37";
    const textColor = teamData?.textColor ?? "#ffffff";

    // Background
    const bg = ctx.createLinearGradient(0, 0, 0, CH);
    bg.addColorStop(0, "#060c18"); bg.addColorStop(1, "#0d1a2c");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, CW, CH);

    // Team color header band
    ctx.fillStyle = primary; ctx.fillRect(0, 0, CW, 84);
    ctx.fillStyle = secondary; ctx.fillRect(0, 80, CW, 4);

    // BACK button
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath(); ctx.roundRect(14, 14, 80, 26, 4); ctx.fill();
    ctx.fillStyle = textColor; ctx.font = 'bold 12px Arial'; ctx.textAlign = "left";
    ctx.fillText("◄ BACK", 26, 32);

    // Jersey number badge (top-right)
    ctx.fillStyle = secondary;
    ctx.beginPath(); ctx.roundRect(CW - 108, 10, 90, 62, 8); ctx.fill();
    ctx.fillStyle = primary; ctx.font = 'bold 36px "Arial Black"'; ctx.textAlign = "center";
    ctx.fillText(`#${p.num}`, CW - 63, 60);

    // Name + position
    ctx.fillStyle = textColor;
    ctx.font = 'bold 24px "Arial Black"'; ctx.textAlign = "left";
    ctx.fillText(p.name, 20, 46);
    ctx.fillStyle = "rgba(255,255,255,0.72)"; ctx.font = "bold 12px Arial";
    ctx.fillText(`${p.pos}  ·  ${teamData?.city ?? p.abbr}`, 20, 68);

    // OVR badge
    const ovrColor = p.ovr >= 90 ? "#ffd700" : p.ovr >= 80 ? "#40e060" : p.ovr >= 70 ? "#88aaff" : "#aaa";
    ctx.fillStyle = "rgba(0,0,0,0.50)";
    ctx.beginPath(); ctx.roundRect(20, 96, 110, 52, 8); ctx.fill();
    ctx.fillStyle = ovrColor; ctx.font = 'bold 30px "Arial Black"'; ctx.textAlign = "center";
    ctx.fillText(String(p.ovr), 75, 132);
    ctx.fillStyle = "rgba(255,255,255,0.50)"; ctx.font = "bold 9px Arial";
    ctx.fillText("OVERALL", 75, 142);

    // Season stats (if franchise data available)
    const statKey = `${p.abbr}|${p.num}|${p.pos}`;
    const seasonStat = fr?.seasonStats?.[statKey];
    const cols: [string, string][] = [];
    if (seasonStat) {
      if (p.pos === "QB") {
        cols.push(["PASS YDS", String(seasonStat.passYds ?? 0)]);
        cols.push(["PASS TD",  String(seasonStat.passTD  ?? 0)]);
        cols.push(["INT",      String(seasonStat.passInt ?? 0)]);
        cols.push(["RUSH YDS", String(seasonStat.rushYds ?? 0)]);
      } else if (p.pos === "RB") {
        cols.push(["RUSH YDS", String(seasonStat.rushYds ?? 0)]);
        cols.push(["RUSH TD",  String(seasonStat.rushTD  ?? 0)]);
        cols.push(["REC",      String(seasonStat.rec     ?? 0)]);
        cols.push(["REC YDS",  String(seasonStat.recYds  ?? 0)]);
      } else if (p.pos === "WR" || p.pos === "TE") {
        cols.push(["REC",      String(seasonStat.rec     ?? 0)]);
        cols.push(["REC YDS",  String(seasonStat.recYds  ?? 0)]);
        cols.push(["REC TD",   String(seasonStat.recTD   ?? 0)]);
        cols.push(["RUSH YDS", String(seasonStat.rushYds ?? 0)]);
      } else {
        cols.push(["TACKLES",  String(seasonStat.tackles ?? 0)]);
        cols.push(["SACKS",    String(seasonStat.sacks   ?? 0)]);
        cols.push(["INT",      String(seasonStat.ints    ?? 0)]);
      }
    }

    const statX0 = 146, statW = 152, statH = 60, statY = 100;
    cols.forEach(([label, val], i) => {
      const sx = statX0 + i * (statW + 8);
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.beginPath(); ctx.roundRect(sx, statY, statW, statH, 6); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.09)"; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = 'bold 24px "Arial Black"'; ctx.textAlign = "center";
      ctx.fillText(val, sx + statW / 2, statY + 38);
      ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.font = "9px Arial";
      ctx.fillText(label, sx + statW / 2, statY + 55);
    });
    if (!seasonStat) {
      ctx.fillStyle = "rgba(255,255,255,0.28)"; ctx.font = "12px italic Arial";
      ctx.textAlign = "center";
      ctx.fillText("No season stats yet — sim or play some games.", CW / 2, statY + 38);
    }

    // Ratings from ROSTER_DB_2026
    const dbPlayer = ROSTER_DB_2026[p.abbr]?.players.find(pl => pl.num === p.num && pl.pos === p.pos);
    const ratingY = 176;
    ctx.fillStyle = secondary; ctx.font = 'bold 10px "Arial Black"'; ctx.textAlign = "left";
    ctx.fillText("RATINGS", 20, ratingY);
    const ratingPairs: [string, number][] = ([
      ["SPD", dbPlayer?.spd], ["AWR", dbPlayer?.awr],
      ["THP", dbPlayer?.thp], ["THA", dbPlayer?.tha],
      ["PSR", dbPlayer?.psr], ["RTE", dbPlayer?.rte],
      ["CAT", dbPlayer?.cat], ["COV", dbPlayer?.cov],
    ] as [string, number | undefined][]).filter(([,v]) => v !== undefined) as [string, number][];

    const rw = 108, rh = 52;
    ratingPairs.forEach(([lbl, val], i) => {
      const rx = 20 + i * (rw + 6);
      if (rx + rw > CW - 10) return;
      const bc = val >= 90 ? "#ffd700" : val >= 80 ? "#40e060" : val >= 70 ? "#88aaff" : "#888";
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      ctx.beginPath(); ctx.roundRect(rx, ratingY + 8, rw, rh, 5); ctx.fill();
      ctx.fillStyle = bc; ctx.fillRect(rx, ratingY + 8 + rh - 3, Math.round(val * rw / 99), 3);
      ctx.fillStyle = "#fff"; ctx.font = "bold 20px Arial"; ctx.textAlign = "center";
      ctx.fillText(String(val), rx + rw / 2, ratingY + 8 + rh - 10);
      ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.font = "9px Arial";
      ctx.fillText(lbl, rx + rw / 2, ratingY + 8 + rh + 10);
    });

    // Archetype / tendencies
    if (dbPlayer?.arch || dbPlayer?.tend?.length) {
      const ay = ratingY + 8 + rh + 18;
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      ctx.beginPath(); ctx.roundRect(20, ay, CW - 40, 38, 6); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.08)"; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = secondary; ctx.font = 'bold 10px "Arial Black"'; ctx.textAlign = "left";
      ctx.fillText("ARCH: " + (dbPlayer.arch ?? "—"), 32, ay + 16);
      if (dbPlayer.tend?.length) {
        ctx.fillStyle = "rgba(255,255,255,0.50)"; ctx.font = "10px Arial";
        ctx.fillText("TEND: " + dbPlayer.tend.join(" · "), 32, ay + 30);
      }
    }
  }

  private checkPlayerProfileClick(mx: number, my: number) {
    if (mx > 14 && mx < 94 && my > 14 && my < 40) {
      this.state.phase = this._profileReturnPhase || "franchise_stats";
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // CAREER MODE — Phase 1: Hub · Slot Menu · Create · Home
  // ══════════════════════════════════════════════════════════════════════════

  private _careerSlots: (CareerSaveSlot | null)[] = Array(CAREER_SLOT_COUNT).fill(null);
  private _careerActiveSlotIdx = 0;

  // ── Keyboard text-capture for player name entry ──────────────────────────
  private doCareerCreate(_dt: number) {
    const s = this.state;
    if (this.keysJP.has("Escape")) {
      if (s.activeTextField) { s.activeTextField = ''; this.keysJP.delete("Escape"); return; }
      if (s.careerCreateStep === 0) s.phase = "career_slot_menu";
      else s.careerCreateStep--;
      return;
    }
    if (s.careerCreateStep !== 0) return;

    // Auto-focus first field if none focused (so PC users can type immediately)
    if (!s.activeTextField) s.activeTextField = 'first';

    // Tab / Enter cycles fields. Enter on the last field submits if valid.
    if (this.keysJP.has("Tab") || this.keysJP.has("Enter")) {
      const order: TextFieldId[] = ['first', 'last', 'nick', 'pron'];
      const i = Math.max(0, order.indexOf(s.activeTextField));
      const isEnter = this.keysJP.has("Enter");
      const onLast = i === order.length - 1;
      const canNext = s.careerCreateFirstName.trim().length >= 1 && s.careerCreateLastName.trim().length >= 1;
      this.keysJP.delete("Tab"); this.keysJP.delete("Enter");
      if (isEnter && onLast && canNext) {
        s.activeTextField = ''; s.careerCreateStep = 1;
      } else {
        s.activeTextField = order[(i + 1) % order.length]!;
      }
      return;
    }

    // NOTE: Character + Backspace input is handled exclusively by the hidden
    // HTML <input> in Game.tsx (its native onInput fires setActiveTextFieldText).
    // Processing keysJP here as well caused double-character bugs (e.g. "A" → "AA").
    // We only handle navigation keys (Tab/Enter/Escape) above.
  }

  // ── On-screen retro keyboard ──────────────────────────────────────────────
  private _oskShift = false;
  private _oskRows(): { label: string; key: string; w?: number; accent?: boolean }[][] {
    const L = (c: string) => ({ label: this._oskShift ? c : c.toLowerCase(), key: c });
    return [
      [..."QWERTYUIOP"].map(L),
      [..."ASDFGHJKL"].map(L),
      [
        { label: this._oskShift ? "⇧" : "⇧", key: "SHIFT", accent: this._oskShift },
        ...[..."ZXCVBNM"].map(L),
        { label: "⌫", key: "BACK", accent: true },
      ],
      [
        { label: "'",     key: "'" },
        { label: ".",     key: "." },
        { label: "SPACE", key: " ", w: 6 },
        { label: "-",     key: "-" },
        { label: "DONE",  key: "DONE", w: 2, accent: true },
      ],
    ];
  }
  private _drawOSK(): void {
    // Hard guard — even if a caller forgets to gate on shouldShowOnScreenKeyboard(),
    // this method will refuse to render when the setting is OFF or when AUTO has
    // detected a hardware keyboard. Single source of truth = shouldShowOnScreenKeyboard().
    if (!this.shouldShowOnScreenKeyboard()) return;
    const ctx = this.ctx;
    ctx.fillStyle = "rgba(8,12,24,0.94)"; ctx.fillRect(0, 318, CW, CH - 318);
    ctx.strokeStyle = "rgba(212,175,55,0.45)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 318.5); ctx.lineTo(CW, 318.5); ctx.stroke();
    ctx.fillStyle = "#FFE500"; ctx.font = 'bold 10px "Arial Black"'; ctx.textAlign = "center";
    ctx.fillText("ON-SCREEN KEYBOARD  ·  Tap keys to type  ·  DONE to hide", CW / 2, 332);

    const rows = this._oskRows();
    const keyW = 38, keyH = 36, gap = 4;
    let ky = 344;
    for (const row of rows) {
      const totalUnits = row.reduce((acc, k) => acc + (k.w ?? 1), 0);
      const rowW = totalUnits * keyW + (row.length - 1) * gap;
      let kx = (CW - rowW) / 2;
      for (const k of row) {
        const w = (k.w ?? 1) * keyW + ((k.w ?? 1) - 1) * gap;
        ctx.fillStyle = k.accent ? "rgba(255,229,0,0.18)" : "rgba(255,255,255,0.08)";
        ctx.beginPath(); ctx.roundRect(kx, ky, w, keyH, 5); ctx.fill();
        ctx.strokeStyle = k.accent ? "#FFE500" : "rgba(255,255,255,0.18)";
        ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = k.accent ? "#FFE500" : "#fff";
        ctx.font = k.label.length > 2 ? 'bold 10px "Arial Black"' : 'bold 14px Arial';
        ctx.textAlign = "center";
        ctx.fillText(k.label, kx + w / 2, ky + keyH / 2 + 5);
        kx += w + gap;
      }
      ky += keyH + gap;
    }
  }
  /** Returns true if click landed inside OSK panel (consumes click). */
  private _hitOSK(mx: number, my: number): boolean {
    // Same hard guard as render — if OSK isn't visible, it can't consume clicks.
    if (!this.shouldShowOnScreenKeyboard()) return false;
    if (my < 318) return false;
    const rows = this._oskRows();
    const keyW = 38, keyH = 36, gap = 4;
    let ky = 344;
    for (const row of rows) {
      const totalUnits = row.reduce((acc, k) => acc + (k.w ?? 1), 0);
      const rowW = totalUnits * keyW + (row.length - 1) * gap;
      let kx = (CW - rowW) / 2;
      for (const k of row) {
        const w = (k.w ?? 1) * keyW + ((k.w ?? 1) - 1) * gap;
        if (mx >= kx && mx <= kx + w && my >= ky && my <= ky + keyH) {
          this._handleOSKKey(k.key); return true;
        }
        kx += w + gap;
      }
      ky += keyH + gap;
    }
    return true;
  }
  private _handleOSKKey(key: string): void {
    const s = this.state;
    if (key === 'DONE')  { s.activeTextField = ''; return; }
    if (key === 'SHIFT') { this._oskShift = !this._oskShift; return; }
    const id = s.activeTextField; if (!id) return;
    if (key === 'BACK') {
      const cur = this._readTextField(id);
      this._writeTextField(id, cur.slice(0, -1));
      this._syncCareerName(); return;
    }
    const cur = this._readTextField(id);
    const max = this._fieldMaxLen(id);
    if (cur.length >= max) return;
    let ch = key;
    if (key.length === 1 && /[A-Z]/.test(key)) {
      ch = this._oskShift ? key : key.toLowerCase();
    }
    // Honor the per-field sanitizer for OSK input too (e.g. allow ',' on Hometown)
    if (this._sanitizeFieldText(id, ch) !== ch) return;
    this._writeTextField(id, cur + ch);
    this._syncCareerName();
    this._oskShift = false;
  }

  // ── Reusable canvas text-input + name preview widgets ─────────────────────
  private _drawTextInput(x: number, y: number, w: number, h: number, id: TextFieldId, label: string, placeholder: string, optional: boolean): void {
    const ctx = this.ctx, s = this.state;
    const focused = s.activeTextField === id;
    const val = this._readTextField(id);
    ctx.fillStyle = focused ? "#FFE500" : "rgba(255,255,255,0.45)";
    ctx.font = 'bold 9px "Arial Black"'; ctx.textAlign = "left";
    ctx.fillText(label + (optional ? "  (OPT)" : ""), x, y - 3);
    ctx.fillStyle = focused ? "rgba(255,229,0,0.10)" : "rgba(255,255,255,0.06)";
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 5); ctx.fill();
    ctx.strokeStyle = focused ? "#FFE500" : "rgba(212,175,55,0.40)";
    ctx.lineWidth = focused ? 1.8 : 1.2; ctx.stroke();
    ctx.font = "bold 13px Arial"; ctx.textAlign = "left";
    ctx.fillStyle = val ? "#fff" : "rgba(255,255,255,0.30)";
    let txt = val || placeholder;
    while (txt.length > 4 && ctx.measureText(txt).width > w - 18) txt = txt.slice(1);
    if (val && txt !== val) txt = '…' + txt.slice(1);
    ctx.fillText(txt, x + 8, y + h / 2 + 5);
    if (focused && Math.floor(Date.now() / 520) % 2 === 0) {
      const tw = ctx.measureText(val ? txt : '').width;
      ctx.fillStyle = "#FFE500";
      ctx.fillRect(x + 8 + Math.min(tw, w - 16), y + 6, 2, h - 12);
    }
    if (focused) {
      const max = this._fieldMaxLen(id);
      ctx.font = "8px Arial"; ctx.fillStyle = "rgba(255,255,255,0.40)";
      ctx.textAlign = "right";
      ctx.fillText(`${val.length}/${max}`, x + w - 4, y + h + 9);
    }
  }
  private _drawNamePreview(x: number, y: number, w: number, h: number): void {
    const ctx = this.ctx, s = this.state;
    ctx.fillStyle = "rgba(255,255,255,0.04)";
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.fill();
    ctx.strokeStyle = "rgba(255,229,0,0.22)"; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = "#FFE500"; ctx.font = 'bold 9px "Arial Black"'; ctx.textAlign = "left";
    ctx.fillText("LIVE PREVIEW", x + 8, y + 12);

    const first = s.careerCreateFirstName.trim();
    const last  = s.careerCreateLastName.trim();
    const nick  = s.careerCreateNickname.trim();
    const pron  = s.careerCreatePronunciation.trim();
    const fullName   = (first + " " + last).trim() || '—';
    const jerseyName = ((last || first).toUpperCase().slice(0, 12)) || '—';
    const cmntName   = pron || (last ? `${(first[0] ?? '')}. ${last}` : (first || '—'));
    const handleRaw  = (first + last).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14);
    const handle     = '@' + (handleRaw || 'player');

    const rows: [string, string][] = [
      ['FULL',    fullName + (nick ? `  "${nick}"` : '')],
      ['JERSEY',  jerseyName],
      ['VOICE',   cmntName],
      ['SOCIAL',  handle],
    ];
    let ly = y + 28;
    rows.forEach(([k, v]) => {
      ctx.font = "9px Arial"; ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.textAlign = "left";
      ctx.fillText(k, x + 8, ly);
      ctx.font = 'bold 11px Arial'; ctx.fillStyle = "#fff";
      let dv = v; while (ctx.measureText(dv).width > w - 60) dv = dv.slice(0, -1);
      if (dv !== v) dv = dv.slice(0, -1) + '…';
      ctx.fillText(dv, x + 56, ly);
      ly += 16;
    });
  }

  // ── RENDER: Career Hub (6 save slots) ────────────────────────────────────
  private rCareerHub() {
    const ctx = this.ctx, cx = CW / 2;
    // Background
    const bg = ctx.createLinearGradient(0, 0, 0, CH);
    bg.addColorStop(0, "#080d1c"); bg.addColorStop(1, "#0c1428");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, CW, CH);

    // Header band
    ctx.fillStyle = "rgba(255,255,255,0.04)"; ctx.fillRect(0, 0, CW, 52);
    ctx.strokeStyle = "rgba(212,175,55,0.30)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 52); ctx.lineTo(CW, 52); ctx.stroke();

    ctx.fillStyle = "#d4af37";
    ctx.font = 'bold 22px "Arial Black",sans-serif';
    ctx.textAlign = "center"; ctx.fillText("CAREER MODE", cx, 34);
    ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.font = "11px Arial";
    ctx.fillText("Build your legacy from the ground up — 6 independent save files", cx, 48);

    // BACK button
    ctx.fillStyle = "rgba(255,255,255,0.09)";
    ctx.beginPath(); ctx.roundRect(14, 12, 88, 28, 5); ctx.fill();
    ctx.fillStyle = "#aac8ff"; ctx.font = 'bold 12px Arial'; ctx.textAlign = "left";
    ctx.fillText("◄ BACK", 28, 31);

    // 6 slot cards: 3 columns × 2 rows
    const slotW = 290, slotH = 130, gX = 15, gY = 12;
    const gridW = 3 * slotW + 2 * gX;
    const startX = (CW - gridW) / 2;
    const startY = 62;

    for (let i = 0; i < CAREER_SLOT_COUNT; i++) {
      const col = i % 3, row = Math.floor(i / 3);
      const sx = startX + col * (slotW + gX);
      const sy = startY + row * (slotH + gY);
      const slot = this._careerSlots[i] ?? null;

      // Card background
      ctx.fillStyle = slot ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.025)";
      ctx.beginPath(); ctx.roundRect(sx, sy, slotW, slotH, 8); ctx.fill();
      ctx.strokeStyle = slot ? "rgba(212,175,55,0.22)" : "rgba(255,255,255,0.07)";
      ctx.lineWidth = 1; ctx.stroke();

      if (!slot) {
        // ── Empty slot ──
        ctx.fillStyle = "rgba(255,255,255,0.16)";
        ctx.font = 'bold 11px "Arial Black"'; ctx.textAlign = "center";
        ctx.fillText(`SAVE SLOT ${i + 1}`, sx + slotW / 2, sy + 42);

        ctx.fillStyle = "rgba(64,224,96,0.14)";
        ctx.beginPath(); ctx.roundRect(sx + slotW / 2 - 72, sy + 52, 144, 34, 6); ctx.fill();
        ctx.strokeStyle = "rgba(64,224,96,0.38)"; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = "#40e060"; ctx.font = 'bold 12px "Arial Black"';
        ctx.fillText("+ NEW CAREER", sx + slotW / 2, sy + 76);
      } else {
        // ── Occupied slot ──
        const tm = TEAMS.find(t => t.abbr === slot.teamAbbr);
        if (tm) {
          ctx.fillStyle = tm.primary;
          ctx.beginPath(); ctx.roundRect(sx, sy, 8, slotH, [8, 0, 0, 8]); ctx.fill();
        }
        // OVR badge
        const ovrClr = slot.ovr >= 90 ? "#ffd700" : slot.ovr >= 80 ? "#40e060" : "#88aaff";
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.beginPath(); ctx.roundRect(sx + slotW - 54, sy + 8, 46, 38, 6); ctx.fill();
        ctx.fillStyle = ovrClr; ctx.font = 'bold 22px "Arial Black"'; ctx.textAlign = "center";
        ctx.fillText(String(slot.ovr), sx + slotW - 31, sy + 33);
        ctx.fillStyle = "rgba(255,255,255,0.40)"; ctx.font = "8px Arial";
        ctx.fillText("OVR", sx + slotW - 31, sy + 43);

        // Player name
        ctx.fillStyle = "#fff"; ctx.font = 'bold 16px "Arial Black"'; ctx.textAlign = "left";
        ctx.fillText(slot.playerName, sx + 18, sy + 28);

        // Pos · Arch
        ctx.fillStyle = "rgba(255,255,255,0.52)"; ctx.font = "11px Arial";
        ctx.fillText(`${slot.position}  ·  ${slot.archetype}`, sx + 18, sy + 46);

        // Level badge
        const lvlClr = slot.level === 'Big League Football' ? "#4488ff" : slot.level === 'College' ? "#ffaa22" : "#88cc44";
        ctx.fillStyle = lvlClr; ctx.font = 'bold 9px "Arial Black"';
        ctx.fillText(slot.level.toUpperCase(), sx + 18, sy + 63);

        // Team · Season
        ctx.fillStyle = "rgba(255,255,255,0.68)"; ctx.font = "11px Arial";
        ctx.fillText(`${slot.teamCity}  ·  ${slot.season} Season`, sx + 18, sy + 80);

        // Last played
        ctx.fillStyle = "rgba(255,255,255,0.32)"; ctx.font = "10px Arial";
        ctx.fillText(`Last played: ${formatCareerDate(slot.lastPlayed)}`, sx + 18, sy + 97);

        // Tap hint
        ctx.fillStyle = "rgba(212,175,55,0.55)"; ctx.font = "9px Arial";
        ctx.textAlign = "right";
        ctx.fillText("TAP TO MANAGE ▶", sx + slotW - 10, sy + slotH - 8);
      }
    }

    ctx.fillStyle = "rgba(255,255,255,0.22)"; ctx.font = "10px Arial"; ctx.textAlign = "center";
    ctx.fillText("Progress carries across sessions — your career always waits for you", cx, CH - 8);
  }

  // ── RENDER: Career Slot Menu (modal overlay) ─────────────────────────────
  private rCareerSlotMenu() {
    const ctx = this.ctx, cx = CW / 2;
    // Draw hub as base layer
    this.rCareerHub();

    const idx = this._careerActiveSlotIdx;
    const slot = this._careerSlots[idx] ?? null;

    // Dark overlay
    ctx.fillStyle = "rgba(0,0,0,0.74)"; ctx.fillRect(0, 0, CW, CH);

    // Modal dimensions
    const mW = 400, mH = slot ? 296 : 210;
    const mX = cx - mW / 2, mY = CH / 2 - mH / 2;

    ctx.fillStyle = "#111c2e";
    ctx.beginPath(); ctx.roundRect(mX, mY, mW, mH, 12); ctx.fill();
    ctx.strokeStyle = "rgba(212,175,55,0.40)"; ctx.lineWidth = 1.5; ctx.stroke();

    // Modal header
    ctx.fillStyle = "#d4af37"; ctx.font = 'bold 13px "Arial Black"'; ctx.textAlign = "center";
    ctx.fillText(`SAVE SLOT ${idx + 1}`, cx, mY + 30);

    if (slot) {
      const tm = TEAMS.find(t => t.abbr === slot.teamAbbr);
      if (tm) {
        ctx.fillStyle = tm.primary; ctx.fillRect(mX, mY + 38, mW, 3);
      }
      ctx.fillStyle = "#fff"; ctx.font = 'bold 17px "Arial Black"'; ctx.textAlign = "center";
      ctx.fillText(slot.playerName, cx, mY + 66);
      ctx.fillStyle = "rgba(255,255,255,0.52)"; ctx.font = "12px Arial";
      ctx.fillText(`${slot.position}  ·  ${slot.archetype}  ·  OVR ${slot.ovr}`, cx, mY + 84);
      ctx.fillStyle = "rgba(255,255,255,0.38)"; ctx.font = "11px Arial";
      ctx.fillText(`${slot.teamCity}  ·  ${slot.season} Season`, cx, mY + 100);

      const btns = [
        { label: "▶  CONTINUE CAREER", bg: "#1a4099", fg: "#fff" },
        { label: "✕  DELETE SAVE",     bg: "#7a1a18", fg: "#ffaaaa" },
        { label: "CANCEL",             bg: "rgba(255,255,255,0.07)", fg: "rgba(255,255,255,0.65)" },
      ];
      btns.forEach((b, i) => {
        const by = mY + 118 + i * 54;
        ctx.fillStyle = b.bg; ctx.beginPath();
        ctx.roundRect(mX + 28, by, mW - 56, 42, 8); ctx.fill();
        ctx.fillStyle = b.fg; ctx.font = 'bold 13px "Arial Black"'; ctx.textAlign = "center";
        ctx.fillText(b.label, cx, by + 27);
      });
    } else {
      ctx.fillStyle = "rgba(255,255,255,0.32)"; ctx.font = "12px Arial"; ctx.textAlign = "center";
      ctx.fillText("Empty save slot — start a new journey", cx, mY + 58);

      const btns = [
        { label: "+ CREATE NEW CAREER", bg: "#1a4a28", fg: "#40e060", border: "rgba(64,224,96,0.35)" },
        { label: "CANCEL",              bg: "rgba(255,255,255,0.07)", fg: "rgba(255,255,255,0.65)", border: "transparent" },
      ];
      btns.forEach((b, i) => {
        const by = mY + 80 + i * 58;
        ctx.fillStyle = b.bg; ctx.beginPath();
        ctx.roundRect(mX + 28, by, mW - 56, 42, 8); ctx.fill();
        ctx.strokeStyle = b.border; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = b.fg; ctx.font = 'bold 13px "Arial Black"'; ctx.textAlign = "center";
        ctx.fillText(b.label, cx, by + 27);
      });
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // CAREER CREATE WIZARD — Phase 2 Multi-Step Player Builder (3 steps)
  // ═══════════════════════════════════════════════════════════════════════════

  private _rWizardHeader(title: string, sub: string) {
    const ctx = this.ctx, cx = CW / 2;
    const bg = ctx.createLinearGradient(0, 0, 0, CH);
    bg.addColorStop(0, "#080d1c"); bg.addColorStop(1, "#0c1428");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, CW, CH);
    ctx.fillStyle = "rgba(255,255,255,0.04)"; ctx.fillRect(0, 0, CW, 52);
    ctx.strokeStyle = "rgba(212,175,55,0.30)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 52); ctx.lineTo(CW, 52); ctx.stroke();
    ctx.fillStyle = "#d4af37"; ctx.font = 'bold 20px "Arial Black"';
    ctx.textAlign = "center"; ctx.fillText(title, cx, 31);
    ctx.fillStyle = "rgba(255,255,255,0.40)"; ctx.font = "10px Arial";
    ctx.fillText(sub, cx, 47);
    ctx.fillStyle = "rgba(255,255,255,0.09)";
    ctx.beginPath(); ctx.roundRect(14, 12, 80, 28, 5); ctx.fill();
    ctx.fillStyle = "#aac8ff"; ctx.font = 'bold 12px Arial'; ctx.textAlign = "left";
    ctx.fillText("◄ BACK", 26, 31);
  }

  private _rWizardDots(step: number, total: number = 6) {
    const ctx = this.ctx;
    const sp = total <= 6 ? 16 : 12;
    const rB = total <= 6 ? 5 : 4, rS = total <= 6 ? 3.5 : 3;
    const sx = (CW - 68) - ((total - 1) * sp) / 2;
    for (let i = 0; i < total; i++) {
      ctx.fillStyle = i === step ? "#d4af37" : i < step ? "rgba(212,175,55,0.55)" : "rgba(255,255,255,0.22)";
      ctx.beginPath(); ctx.arc(sx + i * sp, 28, i === step ? rB : rS, 0, Math.PI * 2); ctx.fill();
    }
  }

  private rCareerCreate() {
    const step = this.state.careerCreateStep;
    const s = this.state;
    if (step === 0) this._rCareerCreateStep0();
    else if (step === 1) this._rCareerCreateStep1();
    else if (step === 2) this._rCareerCreateStepDNA();
    else if (step === 3) this._rCareerCreateStepAppearance();
    else if (step === 4) {
      if (s.careerEditingExisting) this._rCareerCreateStep3();
      else this._rCareerCreateStepRoster();                        // STEP 5: Roster Choice
    }
    else if (step === 5) {
      if (s.careerEditingExisting) this._rCareerCreateStep4();     // editing → biography
      else this._rCareerCreateStepStartLocation();                 // STEP 6: Start Location
    }
    else if (step === 6) this._rCareerCreateStepStarRating();      // STEP 7: Star Rating (HS/College)
    else if (step === 7) this._rCareerCreateStepTeams();           // STEP 8: Level-based Team Select
    else this._rCareerCreateStep4();                               // STEP 9: Biography
  }

  // ── STEP 0: Name + Position (universal text input) ───────────────────────
  private _rCareerCreateStep0() {
    const ctx = this.ctx, s = this.state, cx = CW / 2;
    this._rWizardHeader("BUILD YOUR PLAYER", "STEP 1 OF 9  ·  NAME & POSITION");
    this._rWizardDots(0, 9);

    // ── Name input fields (2x2 grid, left half) ──
    const FIELDS: { id: TextFieldId; label: string; placeholder: string; opt: boolean }[] = [
      { id: 'first', label: 'FIRST NAME',    placeholder: 'e.g. Jordan',  opt: false },
      { id: 'last',  label: 'LAST NAME',     placeholder: 'e.g. Vega',    opt: false },
      { id: 'nick',  label: 'NICKNAME',      placeholder: 'optional',     opt: true  },
      { id: 'pron',  label: 'PRONUNCIATION', placeholder: 'how to say it',opt: true  },
    ];
    const fieldW = 224, fieldH = 28, gapX = 8, gapY = 14;
    const fX0 = 18, fY0 = 60;
    FIELDS.forEach((f, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const x = fX0 + col * (fieldW + gapX);
      const y = fY0 + row * (fieldH + 12 + gapY);
      this._drawTextInput(x, y, fieldW, fieldH, f.id, f.label, f.placeholder, f.opt);
    });
    // Live preview panel (right half)
    const ppX = fX0 + 2 * (fieldW + gapX) + 12;
    const ppY = fY0, ppW = CW - 18 - ppX, ppH = 2 * (fieldH + 12) + gapY;
    this._drawNamePreview(ppX, ppY, ppW, ppH);

    // Position section label
    ctx.fillStyle = "rgba(255,255,255,0.38)"; ctx.font = 'bold 10px "Arial Black"';
    ctx.textAlign = "left"; ctx.fillText("POSITION", 18, 142);

    // Group tabs
    const GRP: ('offense' | 'defense' | 'special')[] = ['offense', 'defense', 'special'];
    const GRP_LBL = ['OFFENSE', 'DEFENSE', 'SPECIAL TEAMS'];
    const tabW = 136, tabH = 26, tabGap = 8;
    const tabsW = GRP.length * tabW + (GRP.length - 1) * tabGap;
    const tabX0 = cx - tabsW / 2, tabY = 148;
    GRP.forEach((g, i) => {
      const tx = tabX0 + i * (tabW + tabGap);
      const sel = s.careerCreatePosGroup === g;
      ctx.fillStyle = sel ? "#d4af37" : "rgba(255,255,255,0.06)";
      ctx.beginPath(); ctx.roundRect(tx, tabY, tabW, tabH, [6, 6, 0, 0]); ctx.fill();
      ctx.strokeStyle = sel ? "#d4af37" : "rgba(255,255,255,0.10)";
      ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = sel ? "#000" : "rgba(255,255,255,0.62)";
      ctx.font = 'bold 10px "Arial Black"'; ctx.textAlign = "center";
      ctx.fillText(GRP_LBL[i]!, tx + tabW / 2, tabY + 17);
    });
    ctx.fillStyle = "#d4af37"; ctx.fillRect(tabX0, tabY + tabH, tabsW, 2);

    // Position grid
    const GP: Record<string, string[]> = {
      offense: ['QB', 'RB', 'WR', 'TE', 'OT', 'G', 'C'],
      defense: ['DT', 'DE', 'EDGE', 'OLB', 'MLB', 'CB', 'FS', 'SS'],
      special: ['K', 'P'],
    };
    const posList = GP[s.careerCreatePosGroup] ?? [];
    const PBW = 100, PBH = 32, PBgap = 8, COLS = 4;
    let pgY = tabY + tabH + 8;
    for (let r = 0; r < posList.length; r += COLS) {
      const row = posList.slice(r, r + COLS);
      const rowW = row.length * PBW + (row.length - 1) * PBgap;
      const rowX = cx - rowW / 2;
      row.forEach((pos, j) => {
        const px = rowX + j * (PBW + PBgap);
        const sel = s.careerCreatePos === pos;
        ctx.fillStyle = sel ? "#d4af37" : "rgba(255,255,255,0.06)";
        ctx.beginPath(); ctx.roundRect(px, pgY, PBW, PBH, 6); ctx.fill();
        ctx.strokeStyle = sel ? "#d4af37" : "rgba(255,255,255,0.11)";
        ctx.lineWidth = sel ? 1.5 : 1; ctx.stroke();
        ctx.fillStyle = sel ? "#000" : "#ddd";
        ctx.font = 'bold 11px "Arial Black"'; ctx.textAlign = "center";
        ctx.fillText(pos, px + PBW / 2, pgY + PBH / 2 + 4);
      });
      pgY += PBH + 8;
    }

    // Two-way toggle (not for special teams)
    if (s.careerCreatePosGroup !== 'special') {
      const twY = pgY + 6;
      const twOn = s.careerCreateTwoWay;
      ctx.fillStyle = twOn ? "rgba(20,60,30,0.7)" : "rgba(20,20,40,0.55)";
      ctx.beginPath(); ctx.roundRect(cx - 220, twY, 440, 32, 6); ctx.fill();
      ctx.strokeStyle = twOn ? "#44ff88" : "rgba(255,255,255,0.15)";
      ctx.lineWidth = 1.2; ctx.stroke();
      const swX = cx - 220 + 10, swW = 36, swH = 20;
      ctx.fillStyle = twOn ? "#33cc66" : "rgba(100,100,140,0.6)";
      ctx.beginPath(); ctx.roundRect(swX, twY + 6, swW, swH, 10); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath();
      ctx.arc(twOn ? swX + 26 : swX + 10, twY + 16, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = twOn ? "#44ff88" : "rgba(255,255,255,0.52)";
      ctx.font = 'bold 10px "Arial Black"'; ctx.textAlign = "left";
      ctx.fillText("TWO-WAY PLAYER", cx - 220 + 56, twY + 21);
      ctx.fillStyle = "rgba(255,255,255,0.32)"; ctx.font = "9px Arial";
      ctx.fillText("· Play both sides (Travis Hunter-style) · Dual stats & extra attention", cx - 220 + 178, twY + 21);

      if (twOn) {
        const oppGroup = s.careerCreatePosGroup === 'offense' ? 'defense' : 'offense';
        const oppPosList = GP[oppGroup] ?? [];
        const sp2Y = twY + 38;
        ctx.fillStyle = "rgba(255,255,255,0.28)"; ctx.font = '9px "Arial Black"'; ctx.textAlign = "left";
        ctx.fillText(`2ND POSITION  (${oppGroup.toUpperCase()})`, cx - 220, sp2Y);
        const SPBW = 72, SPBH = 26, SPgap = 6;
        const spRowW = oppPosList.length * SPBW + (oppPosList.length - 1) * SPgap;
        const spRowX = cx - spRowW / 2;
        oppPosList.forEach((pos, j) => {
          const px = spRowX + j * (SPBW + SPgap), py = sp2Y + 12;
          const sel = s.careerCreatePos2 === pos;
          ctx.fillStyle = sel ? "rgba(68,255,136,0.20)" : "rgba(255,255,255,0.05)";
          ctx.beginPath(); ctx.roundRect(px, py, SPBW, SPBH, 4); ctx.fill();
          ctx.strokeStyle = sel ? "#44ff88" : "rgba(255,255,255,0.09)";
          ctx.lineWidth = sel ? 1.5 : 1; ctx.stroke();
          ctx.fillStyle = sel ? "#44ff88" : "#bbb";
          ctx.font = 'bold 9px "Arial Black"'; ctx.textAlign = "center";
          ctx.fillText(pos, px + SPBW / 2, py + SPBH / 2 + 3);
        });
      }
    }

    // NEXT button
    const canNext = s.careerCreateFirstName.trim().length >= 1 && s.careerCreateLastName.trim().length >= 1;
    const nextW = 224, nextH = 36, nextX = CW - 18 - nextW, nextY = CH - 14 - nextH;
    ctx.fillStyle = canNext ? "#1e8c42" : "rgba(30,140,66,0.22)";
    ctx.beginPath(); ctx.roundRect(nextX, nextY, nextW, nextH, 8); ctx.fill();
    if (canNext) { ctx.strokeStyle = "#40e060"; ctx.lineWidth = 1.5; ctx.stroke(); }
    ctx.fillStyle = canNext ? "#fff" : "rgba(255,255,255,0.28)";
    ctx.font = 'bold 12px "Arial Black"'; ctx.textAlign = "center";
    ctx.fillText("NEXT: PHYSIQUE & ARCH  ▶", nextX + nextW / 2, nextY + 24);
    if (!canNext) {
      ctx.fillStyle = "rgba(255,165,0,0.75)"; ctx.font = "9px Arial";
      ctx.fillText("Enter first + last name", nextX + nextW / 2, nextY - 6);
    }

    // ── On-screen retro keyboard overlay (drawn last) ──
    if (s.activeTextField && this.shouldShowOnScreenKeyboard()) {
      this._drawOSK();
    }
  }

  // ── STEP 1: Physique + Archetype ──────────────────────────────────────────
  private _rCareerCreateStep1() {
    const ctx = this.ctx, s = this.state;
    this._rWizardHeader("BUILD YOUR PLAYER", "STEP 2 OF 9  ·  PHYSIQUE & ARCHETYPE");
    this._rWizardDots(1, 9);

    const pos = s.careerCreatePos;
    const limits = POSITION_BODY_LIMITS[pos] ?? POSITION_BODY_LIMITS['QB']!;

    // ── LEFT PANEL: sliders + attribute effects ────────────────────────────
    const LPX = 18, LPW = 330;

    // Height
    ctx.fillStyle = "rgba(255,255,255,0.4)"; ctx.font = 'bold 10px "Arial Black"';
    ctx.textAlign = "left"; ctx.fillText("HEIGHT", LPX, 72);
    ctx.fillStyle = "#fff"; ctx.font = "bold 18px Arial";
    ctx.fillText(formatHeight(s.careerCreateHeight), LPX, 91);
    ctx.fillStyle = "rgba(255,255,255,0.32)"; ctx.font = "9px Arial";
    ctx.fillText(`${formatHeight(limits.minH)} – ${formatHeight(limits.maxH)}`, LPX + 88, 91);
    const hPct = (s.careerCreateHeight - limits.minH) / Math.max(1, limits.maxH - limits.minH);
    const HBX = LPX, HBY = 98, HBW = LPW - 10;
    ctx.fillStyle = "rgba(255,255,255,0.10)"; ctx.fillRect(HBX, HBY, HBW, 14);
    ctx.fillStyle = "#d4af37"; ctx.fillRect(HBX, HBY, Math.round(HBW * hPct), 14);
    ctx.fillStyle = "#fff"; ctx.beginPath();
    ctx.arc(HBX + Math.round(HBW * hPct), HBY + 7, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#d4af37"; ctx.lineWidth = 2; ctx.stroke();

    // Weight
    ctx.fillStyle = "rgba(255,255,255,0.4)"; ctx.font = 'bold 10px "Arial Black"';
    ctx.textAlign = "left"; ctx.fillText("WEIGHT", LPX, 142);
    ctx.fillStyle = "#fff"; ctx.font = "bold 18px Arial";
    ctx.fillText(`${s.careerCreateWeight} lbs`, LPX, 161);
    ctx.fillStyle = "rgba(255,255,255,0.32)"; ctx.font = "9px Arial";
    ctx.fillText(`${limits.minW} – ${limits.maxW} lbs`, LPX + 88, 161);
    const wPct = (s.careerCreateWeight - limits.minW) / Math.max(1, limits.maxW - limits.minW);
    const WBX = LPX, WBY = 168, WBW = LPW - 10;
    ctx.fillStyle = "rgba(255,255,255,0.10)"; ctx.fillRect(WBX, WBY, WBW, 14);
    ctx.fillStyle = "#88aaff"; ctx.fillRect(WBX, WBY, Math.round(WBW * wPct), 14);
    ctx.fillStyle = "#fff"; ctx.beginPath();
    ctx.arc(WBX + Math.round(WBW * wPct), WBY + 7, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#88aaff"; ctx.lineWidth = 2; ctx.stroke();

    // Body type label
    ctx.fillStyle = "rgba(255,255,255,0.38)"; ctx.font = 'bold 10px "Arial Black"';
    ctx.textAlign = "left"; ctx.fillText("BUILD TYPE", LPX, 208);
    ctx.fillStyle = "#d4af37"; ctx.font = "bold 13px Arial";
    ctx.fillText(bodyTypeLabel(pos, s.careerCreateHeight, s.careerCreateWeight), LPX, 224);

    // Attribute effects (body-adjusted)
    ctx.fillStyle = "rgba(255,255,255,0.38)"; ctx.font = 'bold 10px "Arial Black"';
    ctx.fillText("ATTRIBUTE EFFECTS", LPX, 248);
    const baseA = baseAttrForPos(pos);
    const adjA  = bodyAttrAdjust(pos, s.careerCreateHeight, s.careerCreateWeight, baseA);
    const keyR  = keyRatingsForPos(pos).slice(0, 6);
    const barW0 = LPW - 10;
    let effectY = 258;
    keyR.forEach(({ key, label }) => {
      const bv = (baseA[key] as number) ?? 70;
      const av = (adjA[key]  as number) ?? 70;
      const delta = av - bv;
      ctx.fillStyle = "rgba(255,255,255,0.06)"; ctx.fillRect(LPX, effectY, barW0, 13);
      const barClr = av >= 80 ? "#40e060" : av >= 70 ? "#88aaff" : "#9988cc";
      ctx.fillStyle = barClr; ctx.fillRect(LPX, effectY, Math.round(barW0 * av / 99), 13);
      ctx.fillStyle = "#aaa"; ctx.font = "bold 9px Arial"; ctx.textAlign = "left";
      ctx.fillText(label, LPX + 2, effectY + 10);
      ctx.fillStyle = "#fff"; ctx.textAlign = "right";
      ctx.fillText(String(av), LPX + barW0 - 2, effectY + 10);
      if (delta !== 0) {
        ctx.fillStyle = delta > 0 ? "#40e060" : "#ff7766";
        ctx.fillText(`${delta > 0 ? '+' : ''}${delta}`, LPX + barW0 + 32, effectY + 10);
      }
      effectY += 17;
    });

    // ── RIGHT PANEL: Archetype cards ──────────────────────────────────────
    const RPX = 376, RPW = CW - RPX - 18;
    ctx.fillStyle = "rgba(255,255,255,0.4)"; ctx.font = 'bold 10px "Arial Black"';
    ctx.textAlign = "left"; ctx.fillText("ARCHETYPE", RPX, 72);
    const archs = CAREER_ARCHETYPES[pos] ?? ['Balanced'];
    const nA = archs.length, cardGap = 10;
    const cardW = Math.floor((RPW - (nA - 1) * cardGap) / nA);
    const cardH = 120, cardY0 = 82;
    archs.forEach((arch, i) => {
      const cx2 = RPX + i * (cardW + cardGap);
      const sel = s.careerCreateArch === arch;
      ctx.fillStyle = sel ? "rgba(64,224,96,0.16)" : "rgba(255,255,255,0.05)";
      ctx.beginPath(); ctx.roundRect(cx2, cardY0, cardW, cardH, 8); ctx.fill();
      ctx.strokeStyle = sel ? "#40e060" : "rgba(255,255,255,0.09)";
      ctx.lineWidth = sel ? 2 : 1; ctx.stroke();
      ctx.fillStyle = sel ? "#40e060" : "#ddd";
      ctx.font = `bold ${nA <= 2 ? 12 : 10}px "Arial Black"`;
      ctx.textAlign = "center";
      const midX = cx2 + cardW / 2;
      const words = arch.split(' ');
      if (words.length > 2 && nA >= 3) {
        ctx.fillText(words.slice(0, 2).join(' '), midX, cardY0 + 22);
        ctx.fillText(words.slice(2).join(' '), midX, cardY0 + 36);
      } else {
        ctx.fillText(arch, midX, cardY0 + 26);
      }
      const desc = archetypeDesc(arch);
      const sd = desc.length > 30 ? desc.slice(0, 30) + '…' : desc;
      ctx.fillStyle = "rgba(255,255,255,0.38)"; ctx.font = "8px Arial";
      ctx.fillText(sd, midX, cardY0 + 58);
      if (sel) { ctx.fillStyle = "#40e060"; ctx.font = "18px Arial"; ctx.fillText("✓", midX, cardY0 + 92); }
    });

    // Selected archetype description panel
    const descY = cardY0 + cardH + 12;
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.beginPath(); ctx.roundRect(RPX, descY, RPW, 54, 6); ctx.fill();
    ctx.strokeStyle = "rgba(64,224,96,0.20)"; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = "#40e060"; ctx.font = 'bold 10px "Arial Black"'; ctx.textAlign = "left";
    ctx.fillText(s.careerCreateArch.toUpperCase(), RPX + 10, descY + 17);
    ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.font = "10px Arial";
    ctx.fillText(archetypeDesc(s.careerCreateArch), RPX + 10, descY + 35);

    // Two-way archetype note
    if (s.careerCreateTwoWay && s.careerCreatePos2) {
      ctx.fillStyle = "rgba(68,255,136,0.08)";
      ctx.beginPath(); ctx.roundRect(RPX, descY + 62, RPW, 36, 4); ctx.fill();
      ctx.strokeStyle = "rgba(68,255,136,0.25)"; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = "#44ff88"; ctx.font = 'bold 9px "Arial Black"'; ctx.textAlign = "left";
      ctx.fillText(`⚡ TWO-WAY: ${s.careerCreatePos2} · ${s.careerCreateArch2}`, RPX + 8, descY + 75);
      ctx.fillStyle = "rgba(255,255,255,0.40)"; ctx.font = "9px Arial";
      ctx.fillText("Separate skill tree + dual statistics", RPX + 8, descY + 89);
    }

    // Back + Next buttons
    const btnH2 = 40, btnY2 = CH - 18 - btnH2;
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    ctx.beginPath(); ctx.roundRect(18, btnY2, 160, btnH2, 8); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.font = 'bold 12px "Arial Black"';
    ctx.textAlign = "center"; ctx.fillText("◄ BACK", 98, btnY2 + 26);
    ctx.fillStyle = "#1a4099";
    ctx.beginPath(); ctx.roundRect(CW - 218, btnY2, 200, btnH2, 8); ctx.fill();
    ctx.strokeStyle = "#4488ee"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = 'bold 12px "Arial Black"';
    ctx.fillText("NEXT: GRIDIRON DNA  ▶", CW - 118, btnY2 + 26);
  }

  // ═════════════════════════════════════════════════════════════════════════
  //  STEP 2 — GRIDIRON DNA BUILDER™  (presets · custom)
  // ═════════════════════════════════════════════════════════════════════════
  private _rCareerCreateStepDNA() {
    const ctx = this.ctx, s = this.state;
    this._rWizardHeader("BUILD YOUR PLAYER", "STEP 3 OF 9  ·  GRIDIRON DNA");
    this._rWizardDots(2, 9);

    if (!s.careerDNADraft) {
      const presets = presetsForPosition(s.careerCreatePos);
      s.careerDNADraft = presets.length > 0 ? dnaFromPreset(presets[0]!.id) : defaultDNA(s.careerCreatePos);
      s.careerDNAPresetIdx = 0;
    }
    const dna = s.careerDNADraft;

    // Tabs
    const tabW = 120, tabH = 30, tabY = 56;
    const drawTab = (x: number, label: string, active: boolean) => {
      ctx.fillStyle = active ? "#d4af37" : "rgba(255,255,255,0.07)";
      ctx.beginPath(); ctx.roundRect(x, tabY, tabW, tabH, 6); ctx.fill();
      ctx.strokeStyle = active ? "#fff" : "rgba(255,255,255,0.18)";
      ctx.lineWidth = active ? 2 : 1; ctx.stroke();
      ctx.fillStyle = active ? "#0a1428" : "#cdd"; ctx.font = 'bold 11px "Arial Black"';
      ctx.textAlign = "center"; ctx.fillText(label, x + tabW / 2, tabY + 19);
    };
    drawTab(18, "PRESETS", s.careerDNATab === 'presets');
    drawTab(18 + tabW + 8, "CUSTOM", s.careerDNATab === 'custom');

    // Floor reminder pill (right side of tabs)
    ctx.fillStyle = "rgba(64,224,96,0.14)";
    ctx.beginPath(); ctx.roundRect(CW - 320, tabY + 2, 302, 26, 5); ctx.fill();
    ctx.strokeStyle = "rgba(64,224,96,0.55)"; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = "#40e060"; ctx.font = 'bold 10px "Arial Black"'; ctx.textAlign = "left";
    ctx.fillText("◆ STARTS AT 65 OVR · GROWTH EARNED IN GAME ·", CW - 312, tabY + 19);

    if (s.careerDNATab === 'presets') {
      this._rDNAPresetsTab(dna);
    } else {
      this._rDNACustomTab(dna);
    }

    // Footer BACK + NEXT
    const fY = CH - 50;
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    ctx.beginPath(); ctx.roundRect(18, fY, 160, 38, 6); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.font = 'bold 12px "Arial Black"';
    ctx.textAlign = "center"; ctx.fillText("◄ BACK", 98, fY + 25);
    ctx.fillStyle = "#1a4099";
    ctx.beginPath(); ctx.roundRect(CW - 218, fY, 200, 38, 6); ctx.fill();
    ctx.strokeStyle = "#4488ee"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = 'bold 12px "Arial Black"';
    ctx.fillText("NEXT: PICK TEAM  ▶", CW - 118, fY + 25);
  }

  // ── PRESETS tab ───────────────────────────────────────────────────────────
  private _rDNAPresetsTab(dna: GridironDNA) {
    const ctx = this.ctx, s = this.state;
    const presets = presetsForPosition(s.careerCreatePos);
    if (presets.length === 0) {
      ctx.fillStyle = "rgba(255,255,255,0.4)"; ctx.font = "12px Arial"; ctx.textAlign = "center";
      ctx.fillText("No presets for this position — use CUSTOM tab.", CW / 2, 220);
      return;
    }

    // Left column: preset cards
    const lpX = 18, lpY = 96, lpW = 320, cardH = 56, gap = 6;
    presets.forEach((p, i) => {
      const y = lpY + i * (cardH + gap);
      const sel = s.careerDNAPresetIdx === i;
      ctx.fillStyle = sel ? "rgba(64,224,96,0.18)" : "rgba(255,255,255,0.05)";
      ctx.beginPath(); ctx.roundRect(lpX, y, lpW, cardH, 6); ctx.fill();
      ctx.strokeStyle = sel ? "#40e060" : "rgba(255,255,255,0.10)";
      ctx.lineWidth = sel ? 2 : 1; ctx.stroke();
      ctx.fillStyle = sel ? "#40e060" : "#fff"; ctx.font = 'bold 13px "Arial Black"';
      ctx.textAlign = "left"; ctx.fillText(p.name, lpX + 12, y + 20);
      ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.font = "9px Arial";
      ctx.fillText(p.inspiredBy, lpX + 12, y + 36);
      ctx.fillStyle = "rgba(212,175,55,0.85)"; ctx.font = "bold 9px Arial";
      ctx.fillText(`DEV: ${p.build.development.toUpperCase()}`, lpX + 12, y + 50);
    });

    // Right panel: selected preset details
    const rpX = lpX + lpW + 16, rpY = 96, rpW = CW - rpX - 18, rpH = 360;
    ctx.fillStyle = "rgba(20,30,55,0.45)";
    ctx.beginPath(); ctx.roundRect(rpX, rpY, rpW, rpH, 8); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.10)"; ctx.lineWidth = 1; ctx.stroke();

    const p = presets[s.careerDNAPresetIdx] ?? presets[0]!;
    ctx.fillStyle = "#d4af37"; ctx.font = 'bold 18px "Arial Black"'; ctx.textAlign = "left";
    ctx.fillText(p.name.toUpperCase(), rpX + 14, rpY + 26);
    ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.font = 'italic 10px Arial';
    ctx.fillText(p.inspiredBy, rpX + 14, rpY + 44);

    ctx.fillStyle = "#cde"; ctx.font = "11px Arial";
    this._wrapText(p.playStyle, rpX + 14, rpY + 66, rpW - 28, 14);
    ctx.fillStyle = "rgba(255,255,255,0.48)"; ctx.font = "10px Arial";
    this._wrapText(p.blurb, rpX + 14, rpY + 100, rpW - 28, 13);

    // Pillar quick-look (rows of tier bars)
    const py = rpY + 144;
    const pillars: { label: string; tier: number }[] = [
      { label: 'SPEED',     tier: p.build.physical.speedTier },
      { label: 'STRENGTH',  tier: p.build.physical.strengthTier },
      { label: 'AGILITY',   tier: p.build.physical.agilityTier },
      { label: 'AWARENESS', tier: p.build.mental.awareness },
      { label: 'COMPOSURE', tier: p.build.mental.composure },
      { label: 'CLUTCH',    tier: p.build.mental.clutch },
    ];
    pillars.forEach((q, i) => {
      const yy = py + i * 18;
      ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.font = 'bold 9px "Arial Black"';
      ctx.textAlign = "left"; ctx.fillText(q.label, rpX + 14, yy + 10);
      const barX = rpX + 110, barW = rpW - 130;
      for (let k = 0; k < 5; k++) {
        const filled = (6 - q.tier) > k;
        ctx.fillStyle = filled ? (q.tier === 1 ? "#40e060" : q.tier === 2 ? "#88ee88" : q.tier === 3 ? "#88aaff" : "#9988cc") : "rgba(255,255,255,0.10)";
        ctx.fillRect(barX + k * (barW / 5) + 2, yy, (barW / 5) - 4, 12);
      }
      ctx.fillStyle = "#fff"; ctx.font = "9px Arial"; ctx.textAlign = "right";
      ctx.fillText(tierLabel(q.tier as 1|2|3|4|5), rpX + rpW - 14, yy + 10);
    });

    // Tendencies
    const tY = py + 6 * 18 + 8;
    ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.font = 'bold 9px "Arial Black"';
    ctx.textAlign = "left"; ctx.fillText("SIGNATURE TENDENCIES", rpX + 14, tY);
    let tx = rpX + 14;
    p.build.tendencies.forEach(t => {
      const lbl = TENDENCY_LABELS[t] ?? t;
      const w = ctx.measureText(lbl).width + 16;
      ctx.fillStyle = "rgba(212,175,55,0.18)";
      ctx.beginPath(); ctx.roundRect(tx, tY + 6, w, 18, 4); ctx.fill();
      ctx.strokeStyle = "rgba(212,175,55,0.55)"; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = "#d4af37"; ctx.font = 'bold 9px Arial'; ctx.textAlign = "left";
      ctx.fillText(lbl, tx + 8, tY + 19);
      tx += w + 6;
    });

    // Dev trait + animation pack pill (bottom row)
    const bY = rpY + rpH - 30;
    ctx.fillStyle = "rgba(255,90,160,0.18)";
    ctx.beginPath(); ctx.roundRect(rpX + 14, bY, 144, 22, 5); ctx.fill();
    ctx.strokeStyle = "rgba(255,90,160,0.55)"; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = "#ff5aa0"; ctx.font = 'bold 10px "Arial Black"'; ctx.textAlign = "center";
    ctx.fillText(`◆ ${p.build.development.toUpperCase()} (×${DEV_XP_MULT[p.build.development].toFixed(2)} XP)`, rpX + 86, bY + 15);

    void dna;
  }

  // ── CUSTOM tab — pillar editors ───────────────────────────────────────────
  private _rDNACustomTab(dna: GridironDNA) {
    const ctx = this.ctx, s = this.state;

    // 5 pillar panels in 2 columns
    const ctls = this._buildDNACustomCtls(dna);
    const colW = (CW - 36 - 16) / 2;
    const rowH = 22;
    let curCol = 0, curY = 96;
    const colStartY = 96;
    const colMaxY = CH - 100;

    for (const grp of ctls) {
      const x = 18 + curCol * (colW + 16);
      // Group header
      ctx.fillStyle = "rgba(212,175,55,0.10)";
      ctx.beginPath(); ctx.roundRect(x, curY, colW, 22, 4); ctx.fill();
      ctx.fillStyle = "#d4af37"; ctx.font = 'bold 11px "Arial Black"'; ctx.textAlign = "left";
      ctx.fillText(grp.title, x + 10, curY + 16);
      curY += 26;
      for (const row of grp.rows) {
        this._drawAppRow(x, curY, colW, row.label, row.value);
        curY += rowH;
      }
      curY += 10;
      if (curY > colMaxY && curCol === 0) {
        curCol = 1;
        curY = colStartY;
      }
    }

    // OVR floor reminder strip (bottom)
    const fy = CH - 90;
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.beginPath(); ctx.roundRect(18, fy, CW - 36, 32, 5); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.font = "10px Arial"; ctx.textAlign = "left";
    ctx.fillText("All built players start at 65 OVR — your DNA picks shape WHERE the points land. Develop further through practice, games, achievements.", 28, fy + 20);
  }

  /** Build the pillar editor groups for the CUSTOM tab. Each row's `cycle()`
   *  mutates the DNA draft directly. Hit-testing reuses `_hitAppRow`. */
  private _buildDNACustomCtls(dna: GridironDNA): Array<{ title: string; rows: { label: string; value: string; cycle: (dir: number) => void }[] }> {
    const s = this.state;
    const cycT = (cur: number, dir: number) => Math.max(1, Math.min(5, cur + dir)) as 1|2|3|4|5;
    const FRAMES: GridironDNA['physical']['frame'][] = ['Lean', 'Athletic', 'Muscular', 'Powerful', 'Heavy'];
    const cycFrame = (dir: number) => {
      const i = FRAMES.indexOf(dna.physical.frame);
      dna.physical.frame = FRAMES[(i + dir + FRAMES.length) % FRAMES.length]!;
      dna.isCustom = true; dna.preset = null; dna.inspiredBy = 'Custom build';
    };
    const setCustom = () => { dna.isCustom = true; dna.preset = null; dna.inspiredBy = 'Custom build'; };
    const cycPos = (cur: 1|2|3|4|5, dir: number, set: (v: 1|2|3|4|5) => void) => {
      set(cycT(cur, dir)); setCustom();
    };
    const cycDev = (dir: number) => {
      const i = DEV_TRAITS.indexOf(dna.development);
      dna.development = DEV_TRAITS[(i + dir + DEV_TRAITS.length) % DEV_TRAITS.length]!;
      setCustom();
    };

    const techRows: { label: string; value: string; cycle: (dir: number) => void }[] = [];
    const tt = dna.technical;
    const techField = (key: keyof typeof tt, label: string) => {
      const v = tt[key];
      if (v === undefined) return;
      techRows.push({
        label, value: tierLabel(v),
        cycle: (dir: number) => { tt[key] = cycT(v, dir); setCustom(); },
      });
    };
    techField('throwing',     'Throwing');
    techField('catching',     'Catching');
    techField('routeRunning', 'Route Run');
    techField('ballCarrying', 'Ball Carry');
    techField('blocking',     'Blocking');
    techField('tackling',     'Tackling');
    techField('coverage',     'Coverage');
    techField('passRush',     'Pass Rush');
    techField('kicking',      'Kicking');

    // Tendencies — show all eligible as toggle rows
    const pool = tendenciesForPosition(s.careerCreatePos);
    const tendRows = pool.map(tnd => ({
      label: TENDENCY_LABELS[tnd] ?? tnd,
      value: dna.tendencies.includes(tnd) ? '✓ ON' : '— off',
      cycle: () => {
        const i = dna.tendencies.indexOf(tnd);
        if (i >= 0) dna.tendencies.splice(i, 1);
        else if (dna.tendencies.length < 3) dna.tendencies.push(tnd);
        setCustom();
      },
    }));

    return [
      {
        title: 'PHYSICAL',
        rows: [
          { label: 'Frame',    value: dna.physical.frame,                              cycle: cycFrame },
          { label: 'Speed',    value: tierLabel(dna.physical.speedTier),    cycle: d => cycPos(dna.physical.speedTier,    d, v => dna.physical.speedTier    = v) },
          { label: 'Strength', value: tierLabel(dna.physical.strengthTier), cycle: d => cycPos(dna.physical.strengthTier, d, v => dna.physical.strengthTier = v) },
          { label: 'Agility',  value: tierLabel(dna.physical.agilityTier),  cycle: d => cycPos(dna.physical.agilityTier,  d, v => dna.physical.agilityTier  = v) },
          { label: 'Stamina',  value: tierLabel(dna.physical.staminaTier),  cycle: d => cycPos(dna.physical.staminaTier,  d, v => dna.physical.staminaTier  = v) },
        ],
      },
      {
        title: 'MENTAL',
        rows: [
          { label: 'Awareness',  value: tierLabel(dna.mental.awareness),  cycle: d => cycPos(dna.mental.awareness,  d, v => dna.mental.awareness  = v) },
          { label: 'Composure',  value: tierLabel(dna.mental.composure),  cycle: d => cycPos(dna.mental.composure,  d, v => dna.mental.composure  = v) },
          { label: 'Leadership', value: tierLabel(dna.mental.leadership), cycle: d => cycPos(dna.mental.leadership, d, v => dna.mental.leadership = v) },
          { label: 'Football IQ',value: tierLabel(dna.mental.footballIQ), cycle: d => cycPos(dna.mental.footballIQ, d, v => dna.mental.footballIQ = v) },
          { label: 'Clutch',     value: tierLabel(dna.mental.clutch),     cycle: d => cycPos(dna.mental.clutch,     d, v => dna.mental.clutch     = v) },
        ],
      },
      ...(techRows.length > 0 ? [{ title: 'TECHNICAL', rows: techRows }] : []),
      {
        title: `TENDENCIES (${dna.tendencies.length}/3)`,
        rows: tendRows,
      },
      {
        title: 'DEVELOPMENT',
        rows: [{
          label: 'Dev Trait',
          value: `${dna.development}  (×${DEV_XP_MULT[dna.development].toFixed(2)} XP)`,
          cycle: cycDev,
        }],
      },
    ];
  }

  // ── CLICK: Step DNA ───────────────────────────────────────────────────────
  private _checkCareerCreateStepDNA(mx: number, my: number) {
    const s = this.state;

    // Header BACK
    if (mx > 14 && mx < 94 && my > 12 && my < 40) { s.careerCreateStep = 1; return; }

    // Tabs
    const tabW = 120, tabH = 30, tabY = 56;
    if (my >= tabY && my <= tabY + tabH) {
      if (mx >= 18 && mx < 18 + tabW)              { s.careerDNATab = 'presets'; return; }
      if (mx >= 18 + tabW + 8 && mx < 18 + 2 * tabW + 8) { s.careerDNATab = 'custom';  return; }
    }

    if (s.careerDNATab === 'presets') {
      // Preset list left column
      const presets = presetsForPosition(s.careerCreatePos);
      const lpX = 18, lpY = 96, lpW = 320, cardH = 56, gap = 6;
      for (let i = 0; i < presets.length; i++) {
        const y = lpY + i * (cardH + gap);
        if (mx >= lpX && mx <= lpX + lpW && my >= y && my <= y + cardH) {
          s.careerDNAPresetIdx = i;
          s.careerDNADraft = dnaFromPreset(presets[i]!.id);
          return;
        }
      }
    } else {
      // CUSTOM rows
      if (!s.careerDNADraft) s.careerDNADraft = defaultDNA(s.careerCreatePos);
      const ctls = this._buildDNACustomCtls(s.careerDNADraft);
      const colW = (CW - 36 - 16) / 2;
      const rowH = 22;
      let curCol = 0, curY = 96;
      const colStartY = 96, colMaxY = CH - 100;
      for (const grp of ctls) {
        const x = 18 + curCol * (colW + 16);
        curY += 26;     // header eaten
        for (const row of grp.rows) {
          const hit = this._hitAppRow(mx, my, x, curY, colW);
          if (hit === 'left')  { row.cycle(-1); return; }
          if (hit === 'right') { row.cycle( 1); return; }
          curY += rowH;
        }
        curY += 10;
        if (curY > colMaxY && curCol === 0) { curCol = 1; curY = colStartY; }
      }
    }

    // Footer BACK + NEXT
    const fY = CH - 50;
    if (mx > 18 && mx < 178 && my > fY && my < fY + 38) { s.careerCreateStep = 1; return; }
    if (mx > CW - 218 && mx < CW - 18 && my > fY && my < fY + 38) {
      // Pre-fill appearance editor with career player info before entering step 3
      this._cmpData = {
        ...this._cmpData,
        firstName: s.careerCreateFirstName.trim() || s.careerCreateName.split(' ')[0] || '',
        lastName:  s.careerCreateLastName.trim()  || s.careerCreateName.split(' ').slice(1).join(' ') || '',
      };
      if (!this._cmpData.appearance) {
        this._cmpData = { ...this._cmpData, appearance: defaultStaffAppearance() };
      }
      this._cmpCategory = 'face';
      this._cmpHelmet   = false;
      s.careerCreateStep = 3;     // → Appearance (new 3-panel editor)
    }
  }

  /** Tiny word-wrap helper for DNA blurbs (canvas fillText). */
  private _wrapText(text: string, x: number, y: number, maxW: number, lineH: number) {
    const ctx = this.ctx;
    const words = text.split(/\s+/);
    let line = '';
    let yy = y;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, yy);
        line = w;
        yy += lineH;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, yy);
  }

  // ── NEW STEP 3: Appearance (3-panel, same UI as customization_my_player) ──
  private _rCareerCreateStepAppearance(): void {
    const { ctx } = this;
    if (!ctx) return;
    const s = this.state;

    const SBX = 6,  SBW = 184;
    const CNX = 196, CNW = 412;
    const RPX = 614, RPW = 342;
    const CNY0 = 68;
    const BTN_Y = 498, BTN_H = 28;

    if (!this._cmpData.appearance) {
      this._cmpData = { ...this._cmpData, appearance: defaultStaffAppearance() };
    }
    const ap = staffAppearanceWithDefaults(this._cmpData.appearance);

    // Background
    const bg = ctx.createLinearGradient(0, 0, 0, CH);
    bg.addColorStop(0, '#07101e'); bg.addColorStop(1, '#0b1828');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, CW, CH);
    ctx.fillStyle = 'rgba(30,80,30,0.05)';
    for (let i = 0; i < 14; i++) ctx.fillRect(Math.floor(CW / 14) * i, 0, 1, CH);
    ctx.fillStyle = 'rgba(0,0,0,0.40)'; ctx.fillRect(SBX, 0, SBW, CH);
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(CNX, 0, CNW, CH);
    ctx.fillStyle = 'rgba(0,0,0,0.40)'; ctx.fillRect(RPX, 0, RPW, CH);
    ctx.fillStyle = 'rgba(212,175,55,0.20)';
    ctx.fillRect(SBX + SBW, 0, 1, CH); ctx.fillRect(CNX + CNW, 0, 1, CH);

    // Career wizard header
    this._rWizardHeader('BUILD YOUR PLAYER', 'STEP 4 OF 9  \u00b7  APPEARANCE');
    this._rWizardDots(3, 9);

    // LEFT SIDEBAR — category tabs
    const CATS = [
      { id: 'face',       label: 'FACE PRESET' },
      { id: 'hair',       label: 'HAIR STYLE'  },
      { id: 'facialHair', label: 'FACIAL HAIR' },
      { id: 'skinTone',   label: 'SKIN TONE'   },
      { id: 'eyeColor',   label: 'EYE COLOR'   },
      { id: 'accessory',  label: 'ACCESSORY'   },
    ] as const;
    const TAB_X = SBX + 4, TAB_W = SBW - 8;
    const TAB_Y0 = 48, TAB_H = 34, TAB_GAP = 4;
    CATS.forEach((cat, i) => {
      const ty = TAB_Y0 + i * (TAB_H + TAB_GAP);
      const sel = this._cmpCategory === cat.id;
      ctx.fillStyle = sel ? 'rgba(212,175,55,0.22)' : 'rgba(255,255,255,0.04)';
      ctx.beginPath(); ctx.roundRect(TAB_X, ty, TAB_W, TAB_H, 3); ctx.fill();
      ctx.strokeStyle = sel ? '#d4af37' : 'rgba(255,255,255,0.08)';
      ctx.lineWidth = sel ? 1.5 : 1; ctx.stroke();
      if (sel) { ctx.fillStyle = '#d4af37'; ctx.fillRect(TAB_X, ty + 4, 3, TAB_H - 8); }
      ctx.fillStyle = sel ? '#FFE500' : 'rgba(255,255,255,0.55)';
      ctx.font = sel ? 'bold 9px Arial' : '9px Arial'; ctx.textAlign = 'center';
      ctx.fillText(cat.label, TAB_X + TAB_W / 2, ty + TAB_H / 2 + 4);
    });
    // Randomize button
    const RND_Y = TAB_Y0 + CATS.length * (TAB_H + TAB_GAP) + 5;
    ctx.fillStyle = 'rgba(90,50,200,0.20)';
    ctx.beginPath(); ctx.roundRect(TAB_X, RND_Y, TAB_W, 26, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(140,80,255,0.40)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#b090ff'; ctx.font = 'bold 9px Arial'; ctx.textAlign = 'center';
    ctx.fillText('RANDOMIZE', TAB_X + TAB_W / 2, RND_Y + 17);
    // Career player info (readonly)
    const DIV_Y = RND_Y + 34;
    ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(TAB_X, DIV_Y, TAB_W, 1);
    ctx.fillStyle = 'rgba(255,229,0,0.40)'; ctx.font = 'bold 8px Arial'; ctx.textAlign = 'center';
    ctx.fillText('YOUR PLAYER', TAB_X + TAB_W / 2, DIV_Y + 12);
    const HSN_sb2 = ['Crew','Spikes','Side Part','Slick','Long','Buzz','Receding','Afro','Mohawk','Cornrows','Bold'];
    const infoRows2 = [
      { label: 'NAME', value: (s.careerCreateName || '\u2014').slice(0, 14) },
      { label: 'POS',  value: s.careerCreatePos  || '\u2014' },
      { label: 'HAIR', value: HSN_sb2[ap.hairIdx] ?? 'Crew' },
      { label: 'TONE', value: `Tone ${ap.skinTone + 1}` },
    ];
    infoRows2.forEach(({ label, value }, i) => {
      const iy = DIV_Y + 17 + i * 22;
      ctx.fillStyle = 'rgba(255,255,255,0.04)'; ctx.fillRect(TAB_X, iy, TAB_W, 20);
      ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.font = '7px Arial'; ctx.textAlign = 'left';
      ctx.fillText(label, TAB_X + 4, iy + 13);
      ctx.fillStyle = '#dde8ff'; ctx.font = '9px Arial'; ctx.textAlign = 'center';
      ctx.fillText(value, TAB_X + TAB_W / 2, iy + 13);
      ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(TAB_X, iy + 20, TAB_W, 1);
    });

    // CENTER PANEL
    const FACE_PRESETS2 = ['Default','Sharp','Strong Jaw','Round','Veteran','Athletic','Fierce','Classic'];
    const HSN2 = ['Crew','Spikes','Side Part','Slick','Long','Buzz','Receding','Afro','Mohawk','Cornrows','Bold'];
    const catLabels2: Record<string, string> = {
      face:'FACE PRESET', hair:'HAIR STYLE', facialHair:'FACIAL HAIR',
      skinTone:'SKIN TONE', eyeColor:'EYE COLOR', accessory:'ACCESSORY',
    };
    ctx.fillStyle = '#d4af37'; ctx.font = 'bold 10px Arial'; ctx.textAlign = 'left';
    ctx.fillText(catLabels2[this._cmpCategory] ?? '', CNX + 8, 54);
    ctx.fillStyle = 'rgba(212,175,55,0.28)'; ctx.fillRect(CNX + 4, 57, CNW - 8, 1);

    const _dtb = (tx: number, ty: number, tw: number, th: number, sel: boolean) => {
      if (sel) { ctx.strokeStyle = '#FFE500'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(tx - 2, ty - 2, tw + 4, th + 4, 3); ctx.stroke(); }
      else { ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1; ctx.strokeRect(tx, ty, tw, th); }
    };
    const _tlb = (text: string, tx: number, ty: number, tw: number, th: number, sel: boolean) => {
      ctx.fillStyle = sel ? '#FFE500' : 'rgba(255,255,255,0.42)';
      ctx.font = sel ? 'bold 8px Arial' : '8px Arial'; ctx.textAlign = 'center';
      ctx.fillText(text, tx + tw / 2, ty + th + 12);
    };

    switch (this._cmpCategory) {
      case 'face': {
        const TW = 84, TH = 90, TSTRIDE = 109, GAP_Y = 24;
        for (let fi = 0; fi < 8; fi++) {
          const col = fi % 4, row = Math.floor(fi / 4);
          const tx = CNX + col * TSTRIDE, ty = CNY0 + row * (TH + GAP_Y);
          drawStaffPortrait(ctx, tx, ty, TW, TH, { ...ap, faceIdx: fi });
          _dtb(tx, ty, TW, TH, ap.faceIdx === fi); _tlb(FACE_PRESETS2[fi] ?? '', tx, ty, TW, TH, ap.faceIdx === fi);
        }
        const EBCY = CNY0 + 2 * (TH + GAP_Y) + 20;
        ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(CNX + 4, EBCY - 6, CNW - 8, 1);
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.font = '8px Arial'; ctx.textAlign = 'left';
        ctx.fillText('EYEBROW STYLE', CNX + 8, EBCY + 8);
        ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.beginPath(); ctx.roundRect(CNX + 4, EBCY + 12, CNW - 8, 22, 3); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#9ab8f0'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'center';
        ctx.fillText('\u25c4', CNX + 20, EBCY + 27);
        ctx.fillStyle = '#eef'; ctx.font = 'bold 9px Arial';
        ctx.fillText((EYEBROW_LABEL[ap.eyebrowStyle ?? 'natural']).toUpperCase(), CNX + CNW / 2, EBCY + 27);
        ctx.fillStyle = '#9ab8f0'; ctx.font = 'bold 12px Arial'; ctx.fillText('\u25ba', CNX + CNW - 12, EBCY + 27);
        break;
      }
      case 'hair': {
        const TW = 60, TH = 76, TSTRIDE = 70, IX0 = CNX + 40;
        for (let slot = 0; slot < 5; slot++) {
          const hi = ((ap.hairIdx + slot - 2) % 11 + 11) % 11;
          const tx = IX0 + slot * TSTRIDE, ty = CNY0;
          drawStaffPortrait(ctx, tx, ty, TW, TH, { ...ap, hairIdx: hi });
          _dtb(tx, ty, TW, TH, slot === 2); _tlb(HSN2[hi] ?? '', tx, ty, TW, TH, slot === 2);
        }
        ctx.fillStyle = '#9ab8f0'; ctx.font = 'bold 18px Arial'; ctx.textAlign = 'center';
        ctx.fillText('\u25c4', CNX + 20, CNY0 + TH / 2 + 6); ctx.fillText('\u25ba', CNX + CNW - 14, CNY0 + TH / 2 + 6);
        const dotY2 = CNY0 + TH + 22;
        for (let d = 0; d < 11; d++) {
          const dx = CNX + CNW / 2 + (d - 5) * 11;
          ctx.fillStyle = d === ap.hairIdx ? '#FFE500' : 'rgba(255,255,255,0.25)';
          ctx.beginPath(); ctx.arc(dx, dotY2, d === ap.hairIdx ? 3.5 : 2, 0, Math.PI * 2); ctx.fill();
        }
        const HCCY2 = CNY0 + TH + 42;
        ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(CNX + 4, HCCY2 - 4, CNW - 8, 1);
        if (ap.hairIdx === 10) {
          ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.font = '8px Arial'; ctx.textAlign = 'center';
          ctx.fillText('SHAVED HEAD  \u00b7  No Hair Color', CNX + CNW / 2, HCCY2 + 22);
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.font = '8px Arial'; ctx.textAlign = 'left';
          ctx.fillText('HAIR COLOR', CNX + 8, HCCY2 + 8);
          const hcLbl = STAFF_HAIR_COLOR_LABEL[ap.hairColor ?? 'brown'];
          ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.beginPath(); ctx.roundRect(CNX + 4, HCCY2 + 12, CNW - 8, 22, 3); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1; ctx.stroke();
          ctx.fillStyle = '#9ab8f0'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'center';
          ctx.fillText('\u25c4', CNX + 20, HCCY2 + 27);
          ctx.fillStyle = '#eef'; ctx.font = 'bold 9px Arial'; ctx.fillText(hcLbl.toUpperCase(), CNX + CNW / 2, HCCY2 + 27);
          ctx.fillStyle = '#9ab8f0'; ctx.font = 'bold 12px Arial'; ctx.fillText('\u25ba', CNX + CNW - 12, HCCY2 + 27);
        }
        break;
      }
      case 'facialHair': {
        const FACIAL_LIST2: FacialHair[] = ['none', 'goatee', 'beard', 'mustache', 'stubble'];
        const FACIAL_LABELS2 = ['None', 'Goatee', 'Beard', 'Mustache', 'Stubble'];
        const TW = 68, TH = 84, TSTRIDE = 81, FX0 = CNX + 10;
        FACIAL_LIST2.forEach((fh, i) => {
          const tx = FX0 + i * TSTRIDE, ty = CNY0;
          drawStaffPortrait(ctx, tx, ty, TW, TH, { ...ap, facialHair: fh });
          _dtb(tx, ty, TW, TH, ap.facialHair === fh); _tlb(FACIAL_LABELS2[i] ?? '', tx, ty, TW, TH, ap.facialHair === fh);
        });
        break;
      }
      case 'skinTone': {
        const SKIN_HEX2 = ['#f5ddb9','#e8b984','#d49b6f','#b47a4a','#8a5430','#6b3e1e','#4a2810','#2e1808'];
        const TW = 80, TH = 58, TSTRIDE = 110, SFX0 = CNX + 1;
        for (let si = 0; si < 8; si++) {
          const col = si % 4, row = Math.floor(si / 4);
          const tx = SFX0 + col * TSTRIDE, ty = CNY0 + row * (TH + 34);
          ctx.fillStyle = SKIN_HEX2[si] ?? '#888'; ctx.beginPath(); ctx.roundRect(tx, ty, TW, TH, 4); ctx.fill();
          if (ap.skinTone === si) {
            ctx.strokeStyle = '#FFE500'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(tx - 2, ty - 2, TW + 4, TH + 4, 5); ctx.stroke();
            ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.arc(tx + TW / 2, ty + TH / 2, 12, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#FFE500'; ctx.font = 'bold 13px Arial'; ctx.textAlign = 'center'; ctx.fillText('\u2713', tx + TW / 2, ty + TH / 2 + 5);
          } else { ctx.strokeStyle = 'rgba(255,255,255,0.20)'; ctx.lineWidth = 1; ctx.strokeRect(tx, ty, TW, TH); }
          ctx.fillStyle = ap.skinTone === si ? '#FFE500' : 'rgba(255,255,255,0.40)';
          ctx.font = ap.skinTone === si ? 'bold 8px Arial' : '8px Arial'; ctx.textAlign = 'center';
          ctx.fillText(`Tone ${si + 1}`, tx + TW / 2, ty + TH + 14);
        }
        break;
      }
      case 'eyeColor': {
        const EYE_LIST2: StaffEyeColor[] = ['brown', 'blue', 'green', 'hazel', 'gray', 'amber'];
        const EYE_HEX2: Record<StaffEyeColor, string> = { brown:'#5a3010', blue:'#2a68c8', green:'#286838', hazel:'#8a6828', gray:'#7a8898', amber:'#c88020' };
        const EYE_LABELS2: Record<StaffEyeColor, string> = { brown:'Brown', blue:'Blue', green:'Green', hazel:'Hazel', gray:'Gray', amber:'Amber' };
        const TW = 58, TH = 74, TSTRIDE = 70, EFX0 = CNX + 3;
        EYE_LIST2.forEach((ec, i) => {
          const tx = EFX0 + i * TSTRIDE, ty = CNY0;
          ctx.fillStyle = (ap.eyeColor ?? 'brown') === ec ? 'rgba(212,175,55,0.18)' : 'rgba(255,255,255,0.05)';
          ctx.beginPath(); ctx.roundRect(tx, ty, TW, TH, 4); ctx.fill();
          ctx.strokeStyle = (ap.eyeColor ?? 'brown') === ec ? '#FFE500' : 'rgba(255,255,255,0.12)';
          ctx.lineWidth = (ap.eyeColor ?? 'brown') === ec ? 2 : 1; ctx.stroke();
          const ecx = tx + TW / 2, ecy = ty + TH * 0.43;
          ctx.fillStyle = '#f0e8d8'; ctx.beginPath(); ctx.ellipse(ecx, ecy, 17, 11, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1; ctx.stroke();
          ctx.fillStyle = EYE_HEX2[ec]; ctx.beginPath(); ctx.arc(ecx, ecy, 7.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(ecx, ecy, 3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.70)'; ctx.beginPath(); ctx.arc(ecx + 2, ecy - 2, 1.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = (ap.eyeColor ?? 'brown') === ec ? '#FFE500' : 'rgba(255,255,255,0.45)';
          ctx.font = (ap.eyeColor ?? 'brown') === ec ? 'bold 8px Arial' : '8px Arial'; ctx.textAlign = 'center';
          ctx.fillText(EYE_LABELS2[ec], tx + TW / 2, ty + TH - 5);
        });
        break;
      }
      case 'accessory': {
        const ACC_LIST2: StaffAccessory[] = ['none', 'glasses', 'sunglasses', 'visor', 'cap', 'headset'];
        const ACC_LABELS2 = ['None', 'Glasses', 'Sunglasses', 'Visor', 'Cap', 'Headset'];
        const TW = 58, TH = 74, TSTRIDE = 70, AFX0 = CNX + 3;
        ACC_LIST2.forEach((acc, i) => {
          const tx = AFX0 + i * TSTRIDE, ty = CNY0;
          drawStaffPortrait(ctx, tx, ty, TW, TH, { ...ap, accessory: acc });
          _dtb(tx, ty, TW, TH, (ap.accessory ?? 'none') === acc); _tlb(ACC_LABELS2[i] ?? '', tx, ty, TW, TH, (ap.accessory ?? 'none') === acc);
        });
        break;
      }
    }

    // RIGHT PANEL: live portrait
    const RPV_X = RPX + 14, RPV_Y = 52, RPV_W = 152, RPV_H = 192;
    ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.fillRect(RPV_X - 4, RPV_Y - 20, RPV_W + 8, RPV_H + 30);
    ctx.fillStyle = 'rgba(40,160,70,0.30)'; ctx.beginPath(); ctx.roundRect(RPV_X - 4, RPV_Y - 20, RPV_W + 8, 14, [4, 4, 0, 0]); ctx.fill();
    ctx.fillStyle = '#50e890'; ctx.font = 'bold 8px Arial'; ctx.textAlign = 'center';
    ctx.fillText('FACE VISIBLE', RPV_X + RPV_W / 2, RPV_Y - 8);
    ctx.strokeStyle = 'rgba(212,175,55,0.50)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(RPV_X - 4, RPV_Y - 20, RPV_W + 8, RPV_H + 30, 4); ctx.stroke();
    drawPlayerPortrait(ctx, RPV_X, RPV_Y, RPV_W, RPV_H, ap, false);

    const CARD_Y2 = RPV_Y + RPV_H + 14;
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(RPV_X - 4, CARD_Y2, RPV_W + 8, 62);
    ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 1; ctx.strokeRect(RPV_X - 4, CARD_Y2, RPV_W + 8, 62);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Arial'; ctx.textAlign = 'center';
    ctx.fillText((s.careerCreateName || 'YOUR PLAYER').toUpperCase().slice(0, 16), RPV_X + RPV_W / 2, CARD_Y2 + 16);
    ctx.fillStyle = '#FFE500'; ctx.font = '9px Arial';
    ctx.fillText(`${s.careerCreatePos}  \u00b7  ${s.careerCreateArch}`, RPV_X + RPV_W / 2, CARD_Y2 + 31);
    ctx.fillStyle = 'rgba(255,255,255,0.30)'; ctx.font = '8px Arial';
    const HSN_r2 = ['Crew','Spikes','Side Part','Slick','Long','Buzz','Receding','Afro','Mohawk','Cornrows','Bold'];
    ctx.fillText(`${HSN_r2[ap.hairIdx] ?? 'Crew'}  \u00b7  Tone ${ap.skinTone + 1}`, RPV_X + RPV_W / 2, CARD_Y2 + 46);

    const HELM_Y2 = CARD_Y2 + 68;
    ctx.fillStyle = this._cmpHelmet ? 'rgba(80,120,180,0.22)' : 'rgba(255,255,255,0.05)';
    ctx.beginPath(); ctx.roundRect(RPV_X - 4, HELM_Y2, RPV_W + 8, 22, 3); ctx.fill();
    ctx.strokeStyle = this._cmpHelmet ? 'rgba(80,160,220,0.5)' : 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = this._cmpHelmet ? '#80c8f0' : 'rgba(255,255,255,0.38)'; ctx.font = 'bold 8px Arial';
    ctx.fillText(this._cmpHelmet ? 'REMOVE HELMET' : 'PREVIEW WITH HELMET', RPV_X + RPV_W / 2, HELM_Y2 + 15);
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.font = '7px Arial';
    ctx.fillText('Appearance does not affect ratings', RPV_X + RPV_W / 2, 488);

    // BOTTOM BUTTONS
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.beginPath(); ctx.roundRect(14, BTN_Y, 150, BTN_H, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.font = 'bold 10px Arial'; ctx.textAlign = 'center';
    ctx.fillText('\u25c4 BACK  \u00b7  DNA', 14 + 75, BTN_Y + 18);

    ctx.fillStyle = 'rgba(212,175,55,0.25)';
    ctx.beginPath(); ctx.roundRect(CW - 250, BTN_Y, 236, BTN_H, 4); ctx.fill();
    ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#FFE500'; ctx.font = 'bold 11px Arial';
    ctx.fillText('CHOOSE TEAM  \u25ba', CW - 250 + 118, BTN_Y + 18);
  }

  private _checkCareerCreateStepAppearance(mx: number, my: number): void {
    const s = this.state;
    if (!this._cmpData.appearance) {
      this._cmpData = { ...this._cmpData, appearance: defaultStaffAppearance() };
    }
    const ap = this._cmpData.appearance!;

    const SBX = 6, SBW = 184, CNX = 196, CNW = 412, RPX = 614;
    const CNY0 = 68, BTN_Y = 498, BTN_H = 28;
    const TAB_X = SBX + 4, TAB_W = SBW - 8;
    const TAB_Y0 = 48, TAB_H = 34, TAB_GAP = 4;
    const RND_Y = TAB_Y0 + 6 * (TAB_H + TAB_GAP) + 5;

    // Category tabs
    const CATS = ['face', 'hair', 'facialHair', 'skinTone', 'eyeColor', 'accessory'] as const;
    for (let i = 0; i < CATS.length; i++) {
      const ty = TAB_Y0 + i * (TAB_H + TAB_GAP);
      if (mx >= TAB_X && mx <= TAB_X + TAB_W && my >= ty && my <= ty + TAB_H) {
        this._cmpCategory = CATS[i]!; return;
      }
    }
    // Randomize
    if (mx >= TAB_X && mx <= TAB_X + TAB_W && my >= RND_Y && my <= RND_Y + 26) {
      ap.faceIdx      = Math.floor(Math.random() * 8);
      ap.skinTone     = Math.floor(Math.random() * 8);
      ap.hairIdx      = Math.floor(Math.random() * 11);
      ap.hairColor    = STAFF_HAIR_COLORS[Math.floor(Math.random() * STAFF_HAIR_COLORS.length)]!;
      ap.facialHair   = FACIAL_HAIRS[Math.floor(Math.random() * FACIAL_HAIRS.length)]!;
      ap.eyeColor     = STAFF_EYE_COLORS[Math.floor(Math.random() * STAFF_EYE_COLORS.length)]!;
      ap.eyebrowStyle = EYEBROW_STYLES[Math.floor(Math.random() * EYEBROW_STYLES.length)]!;
      ap.accessory    = ACCESSORIES[Math.floor(Math.random() * ACCESSORIES.length)]!;
      this._cmpData   = { ...this._cmpData, appearance: { ...ap } }; return;
    }

    // Center panel
    if (mx >= CNX && mx <= CNX + CNW) {
      switch (this._cmpCategory) {
        case 'face': {
          const TW = 84, TH = 90, TSTRIDE = 109, GAP_Y = 24;
          for (let fi = 0; fi < 8; fi++) {
            const col = fi % 4, row = Math.floor(fi / 4);
            const tx = CNX + col * TSTRIDE, ty = CNY0 + row * (TH + GAP_Y);
            if (mx >= tx && mx <= tx + TW && my >= ty && my <= ty + TH) { ap.faceIdx = fi; this._cmpData = { ...this._cmpData, appearance: { ...ap } }; return; }
          }
          const EBCY = CNY0 + 2 * (TH + GAP_Y) + 20;
          if (my >= EBCY + 12 && my <= EBCY + 34) {
            const isNext = mx >= CNX + CNW - 30, isPrev = mx <= CNX + 30;
            if (isNext || isPrev) { ap.eyebrowStyle = staffCycle(EYEBROW_STYLES, (ap.eyebrowStyle ?? 'natural') as StaffEyebrowStyle, (isNext ? 1 : -1) as 1 | -1); this._cmpData = { ...this._cmpData, appearance: { ...ap } }; return; }
          }
          break;
        }
        case 'hair': {
          const TW = 60, TH = 76, TSTRIDE = 70, IX0 = CNX + 40;
          if (my >= CNY0 && my <= CNY0 + TH) {
            if (mx <= CNX + 38) { ap.hairIdx = (ap.hairIdx - 1 + 11) % 11; this._cmpData = { ...this._cmpData, appearance: { ...ap } }; return; }
            if (mx >= CNX + CNW - 28) { ap.hairIdx = (ap.hairIdx + 1) % 11; this._cmpData = { ...this._cmpData, appearance: { ...ap } }; return; }
            for (let slot = 0; slot < 5; slot++) {
              const tx = IX0 + slot * TSTRIDE;
              if (mx >= tx && mx <= tx + TW) { ap.hairIdx = ((ap.hairIdx + slot - 2) % 11 + 11) % 11; this._cmpData = { ...this._cmpData, appearance: { ...ap } }; return; }
            }
          }
          if (ap.hairIdx !== 10) {
            const HCCY = CNY0 + TH + 42;
            if (my >= HCCY + 12 && my <= HCCY + 34) {
              const isNext = mx >= CNX + CNW - 30, isPrev = mx <= CNX + 30;
              if (isNext || isPrev) { ap.hairColor = staffCycle(STAFF_HAIR_COLORS, (ap.hairColor ?? 'brown') as StaffHairColor, (isNext ? 1 : -1) as 1 | -1); this._cmpData = { ...this._cmpData, appearance: { ...ap } }; return; }
            }
          }
          break;
        }
        case 'facialHair': {
          const FACIAL_LIST3: FacialHair[] = ['none', 'goatee', 'beard', 'mustache', 'stubble'];
          const TW = 68, TH = 84, TSTRIDE = 81, FX0 = CNX + 10;
          for (let i = 0; i < FACIAL_LIST3.length; i++) {
            const tx = FX0 + i * TSTRIDE;
            if (mx >= tx && mx <= tx + TW && my >= CNY0 && my <= CNY0 + TH) { ap.facialHair = FACIAL_LIST3[i]!; this._cmpData = { ...this._cmpData, appearance: { ...ap } }; return; }
          }
          break;
        }
        case 'skinTone': {
          const TW = 80, TH = 58, TSTRIDE = 110, SFX0 = CNX + 1;
          for (let si = 0; si < 8; si++) {
            const col = si % 4, row = Math.floor(si / 4);
            const tx = SFX0 + col * TSTRIDE, ty = CNY0 + row * (TH + 34);
            if (mx >= tx && mx <= tx + TW && my >= ty && my <= ty + TH) { ap.skinTone = si; this._cmpData = { ...this._cmpData, appearance: { ...ap } }; return; }
          }
          break;
        }
        case 'eyeColor': {
          const EYE_LIST3: StaffEyeColor[] = ['brown', 'blue', 'green', 'hazel', 'gray', 'amber'];
          const TW = 58, TH = 74, TSTRIDE = 70, EFX0 = CNX + 3;
          for (let i = 0; i < EYE_LIST3.length; i++) {
            const tx = EFX0 + i * TSTRIDE;
            if (mx >= tx && mx <= tx + TW && my >= CNY0 && my <= CNY0 + TH) { ap.eyeColor = EYE_LIST3[i]!; this._cmpData = { ...this._cmpData, appearance: { ...ap } }; return; }
          }
          break;
        }
        case 'accessory': {
          const ACC_LIST3: StaffAccessory[] = ['none', 'glasses', 'sunglasses', 'visor', 'cap', 'headset'];
          const TW = 58, TH = 74, TSTRIDE = 70, AFX0 = CNX + 3;
          for (let i = 0; i < ACC_LIST3.length; i++) {
            const tx = AFX0 + i * TSTRIDE;
            if (mx >= tx && mx <= tx + TW && my >= CNY0 && my <= CNY0 + TH) { ap.accessory = ACC_LIST3[i]!; this._cmpData = { ...this._cmpData, appearance: { ...ap } }; return; }
          }
          break;
        }
      }
    }

    // Right panel: helmet toggle
    const RPV_X = RPX + 14, RPV_Y = 52, RPV_W = 152, RPV_H = 192;
    const HELM_Y3 = RPV_Y + RPV_H + 14 + 68;
    if (mx >= RPV_X - 4 && mx <= RPV_X + RPV_W + 4 && my >= HELM_Y3 && my <= HELM_Y3 + 22) {
      this._cmpHelmet = !this._cmpHelmet; return;
    }

    // BACK → DNA (step 2)
    if (mx >= 14 && mx <= 164 && my >= BTN_Y && my <= BTN_Y + BTN_H) {
      s.careerCreateStep = 2; return;
    }

    // NEXT → Team Select (step 4)
    if (mx >= CW - 250 && mx <= CW - 14 && my >= BTN_Y && my <= BTN_Y + BTN_H) {
      if (!s.careerAppearanceDraft) {
        s.careerAppearanceDraft = defaultAppearance(s.careerCreatePos, s.careerCreateName.trim());
      }
      if (!s.careerBiographyDraft) {
        const team = TEAMS[s.careerCreateTeamIdx]!;
        s.careerBiographyDraft = defaultBiography(team.abbr);
      }
      s.careerCreateStep = 4;
    }
  }

  // ── STEP 2: Team + Confirm ────────────────────────────────────────────────
  private _rCareerCreateStep2() {
    const ctx = this.ctx, s = this.state, cx = CW / 2;
    this._rWizardHeader("BUILD YOUR PLAYER", "STEP 5 OF 6  ·  TEAM SELECT");
    this._rWizardDots(4);

    const pos = s.careerCreatePos;
    const baseA = baseAttrForPos(pos);
    const adjA  = bodyAttrAdjust(pos, s.careerCreateHeight, s.careerCreateWeight, baseA);
    const ovr   = computeCareerOvr(adjA);

    // ── LEFT: Team picker ─────────────────────────────────────────────────
    const LX = 18;
    ctx.fillStyle = "rgba(255,255,255,0.38)"; ctx.font = 'bold 10px "Arial Black"';
    ctx.textAlign = "left"; ctx.fillText("YOUR TEAM", LX, 70);
    const tm = TEAMS[s.careerCreateTeamIdx]!;
    const tcW = 370, tcH = 70, tcX = LX, tcY = 78;
    ctx.fillStyle = tm.primary; ctx.beginPath(); ctx.roundRect(tcX, tcY, tcW, tcH, 8); ctx.fill();
    ctx.fillStyle = tm.secondary; ctx.fillRect(tcX, tcY + tcH - 5, tcW, 5);
    ctx.fillStyle = tm.textColor; ctx.font = 'bold 30px "Arial Black"'; ctx.textAlign = "center";
    ctx.fillText(tm.abbr, tcX + tcW / 2, tcY + 44);
    ctx.font = "bold 11px Arial"; ctx.fillText(`${tm.city} ${tm.name}`, tcX + tcW / 2, tcY + 62);
    ctx.fillStyle = "rgba(0,0,0,0.36)";
    ctx.beginPath(); ctx.roundRect(tcX + 6, tcY + 20, 30, 30, 4); ctx.fill();
    ctx.beginPath(); ctx.roundRect(tcX + tcW - 36, tcY + 20, 30, 30, 4); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.90)"; ctx.font = "bold 14px Arial"; ctx.textAlign = "center";
    ctx.fillText("◄", tcX + 21, tcY + 40); ctx.fillText("►", tcX + tcW - 21, tcY + 40);

    // Two-way summary
    if (s.careerCreateTwoWay && s.careerCreatePos2) {
      const tw2Y = tcY + tcH + 12;
      ctx.fillStyle = "rgba(20,60,30,0.6)";
      ctx.beginPath(); ctx.roundRect(LX, tw2Y, tcW, 52, 6); ctx.fill();
      ctx.strokeStyle = "#44ff88"; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = "#44ff88"; ctx.font = 'bold 10px "Arial Black"'; ctx.textAlign = "left";
      ctx.fillText("⚡ TWO-WAY PLAYER", LX + 10, tw2Y + 16);
      ctx.fillStyle = "rgba(255,255,255,0.60)"; ctx.font = "10px Arial";
      ctx.fillText(`${pos} / ${s.careerCreatePos2}  ·  ${s.careerCreateArch} / ${s.careerCreateArch2}`, LX + 10, tw2Y + 32);
      ctx.fillStyle = "rgba(255,255,255,0.32)"; ctx.font = "9px Arial";
      ctx.fillText("Dual attributes · Dual stats · Increased media attention", LX + 10, tw2Y + 46);
    }

    // ── RIGHT: Player preview ─────────────────────────────────────────────
    const RPX = 408, RPW = CW - RPX - 18;
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.beginPath(); ctx.roundRect(RPX, 62, RPW, CH - 80, 8); ctx.fill();
    ctx.strokeStyle = "rgba(212,175,55,0.20)"; ctx.lineWidth = 1; ctx.stroke();

    // OVR circle
    const ovrClr = ovr >= 90 ? "#ffd700" : ovr >= 80 ? "#40e060" : "#88aaff";
    ctx.fillStyle = "rgba(0,0,0,0.40)"; ctx.beginPath();
    ctx.arc(RPX + 44, 98, 30, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = ovrClr; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = ovrClr; ctx.font = 'bold 22px "Arial Black"'; ctx.textAlign = "center";
    ctx.fillText(String(ovr), RPX + 44, 106);
    ctx.fillStyle = "rgba(255,255,255,0.40)"; ctx.font = "8px Arial";
    ctx.fillText("OVR", RPX + 44, 120);

    // Name + position
    ctx.fillStyle = "#fff"; ctx.font = 'bold 15px "Arial Black"'; ctx.textAlign = "left";
    ctx.fillText(s.careerCreateName || "Your Player", RPX + 84, 88);
    ctx.fillStyle = "rgba(255,255,255,0.52)"; ctx.font = "11px Arial";
    ctx.fillText(`${pos}  ·  ${s.careerCreateArch}`, RPX + 84, 106);
    ctx.fillStyle = "rgba(255,255,255,0.36)"; ctx.font = "10px Arial";
    ctx.fillText(`${formatHeight(s.careerCreateHeight)}  ·  ${s.careerCreateWeight} lbs`, RPX + 84, 121);
    ctx.fillStyle = "#d4af37"; ctx.font = 'bold 9px "Arial Black"';
    ctx.fillText(bodyTypeLabel(pos, s.careerCreateHeight, s.careerCreateWeight).toUpperCase(), RPX + 84, 135);

    // Attribute bars (6 key stats)
    const keyR = keyRatingsForPos(pos);
    const attrY0 = 148, barW2 = RPW - 24;
    keyR.forEach(({ key, label }, i) => {
      const av = (adjA[key] as number) ?? 70;
      const bv = (baseA[key] as number) ?? 70;
      const delta = av - bv;
      const ay = attrY0 + i * 26;
      ctx.fillStyle = "rgba(255,255,255,0.07)"; ctx.fillRect(RPX + 12, ay, barW2, 14);
      const barClr = av >= 80 ? "#40e060" : av >= 70 ? "#88aaff" : "#9988cc";
      ctx.fillStyle = barClr; ctx.fillRect(RPX + 12, ay, Math.round(barW2 * av / 99), 14);
      ctx.fillStyle = "#aaa"; ctx.font = "bold 9px Arial"; ctx.textAlign = "left";
      ctx.fillText(label, RPX + 14, ay + 10);
      ctx.fillStyle = "#fff"; ctx.textAlign = "right";
      ctx.fillText(String(av), RPX + 12 + barW2 - 2, ay + 10);
      if (delta !== 0) {
        ctx.fillStyle = delta > 0 ? "#40e060" : "#ff7766";
        ctx.fillText(`(${delta > 0 ? '+' : ''}${delta})`, RPX + 12 + barW2 + 32, ay + 10);
      }
    });

    // NEXT: APPEARANCE button
    const canNext = s.careerCreateName.trim().length >= 2;
    const cbW = 440, cbH = 46, cbX = cx - cbW / 2, cbY = CH - 62;
    ctx.fillStyle = canNext ? "#1e8c42" : "rgba(30,140,66,0.22)";
    ctx.beginPath(); ctx.roundRect(cbX, cbY, cbW, cbH, 8); ctx.fill();
    if (canNext) { ctx.strokeStyle = "#40e060"; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.fillStyle = canNext ? "#fff" : "rgba(255,255,255,0.28)";
    ctx.font = 'bold 15px "Arial Black"'; ctx.textAlign = "center";
    ctx.fillText("NEXT: APPEARANCE  ▶", cx, cbY + 32);

    // Back button (bottom left)
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    ctx.beginPath(); ctx.roundRect(18, CH - 62, 150, 46, 8); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.font = 'bold 13px "Arial Black"';
    ctx.textAlign = "center"; ctx.fillText("◄ BACK", 93, CH - 62 + 31);
  }

  // ── CLICK: Career Create (wizard router) ──────────────────────────────────
  private checkCareerCreateClick(mx: number, my: number) {
    const step = this.state.careerCreateStep;
    const s = this.state;
    if (step === 0) { this._checkCareerCreateStep0(mx, my); return; }
    if (step === 1) { this._checkCareerCreateStep1(mx, my); return; }
    if (step === 2) { this._checkCareerCreateStepDNA(mx, my); return; }
    if (step === 3) { this._checkCareerCreateStepAppearance(mx, my); return; }
    if (step === 4) {
      if (s.careerEditingExisting) this._checkCareerCreateStep3(mx, my);
      else this._checkCareerCreateStepRoster(mx, my);
      return;
    }
    if (step === 5) {
      if (s.careerEditingExisting) this._checkCareerCreateStep4(mx, my);
      else this._checkCareerCreateStepStartLocation(mx, my);
      return;
    }
    if (step === 6) { this._checkCareerCreateStepStarRating(mx, my); return; }
    if (step === 7) { this._checkCareerCreateStepTeams(mx, my); return; }
    this._checkCareerCreateStep4(mx, my); // Biography (step 8)
  }

  private _checkCareerCreateStep0(mx: number, my: number) {
    const s = this.state, cx = CW / 2;
    if (mx > 14 && mx < 94 && my > 12 && my < 40) {
      s.activeTextField = ''; s.phase = "career_slot_menu"; return;
    }

    // ── On-screen keyboard takes priority when visible ──
    if (s.activeTextField && this.shouldShowOnScreenKeyboard() && my >= 318) {
      this._hitOSK(mx, my); return;
    }

    // ── Click on a name input field ──
    const FIELD_IDS: TextFieldId[] = ['first', 'last', 'nick', 'pron'];
    const fieldW = 224, fieldH = 28, gapX = 8, gapY = 14;
    const fX0 = 18, fY0 = 60;
    for (let i = 0; i < FIELD_IDS.length; i++) {
      const col = i % 2, row = Math.floor(i / 2);
      const x = fX0 + col * (fieldW + gapX);
      const y = fY0 + row * (fieldH + 12 + gapY);
      if (mx >= x && mx <= x + fieldW && my >= y && my <= y + fieldH) {
        s.activeTextField = FIELD_IDS[i]!;
        return;
      }
    }

    const GP: Record<string, string[]> = {
      offense: ['QB', 'RB', 'WR', 'TE', 'OT', 'G', 'C'],
      defense: ['DT', 'DE', 'EDGE', 'OLB', 'MLB', 'CB', 'FS', 'SS'],
      special: ['K', 'P'],
    };

    // Group tabs
    const tabW = 136, tabH = 26, tabGap = 8;
    const tabsW = 3 * tabW + 2 * tabGap, tabX0 = cx - tabsW / 2, tabY = 148;
    const GRP: ('offense' | 'defense' | 'special')[] = ['offense', 'defense', 'special'];
    GRP.forEach((g, i) => {
      const tx = tabX0 + i * (tabW + tabGap);
      if (mx > tx && mx < tx + tabW && my > tabY && my < tabY + tabH) {
        s.careerCreatePosGroup = g;
        const fp = CAREER_POSITION_GROUPS[g][0] ?? 'QB';
        s.careerCreatePos = fp;
        s.careerCreateArch = CAREER_ARCHETYPES[fp]?.[0] ?? 'Gunslinger';
        const lm = POSITION_BODY_LIMITS[fp];
        if (lm) { s.careerCreateHeight = lm.defH; s.careerCreateWeight = lm.defW; }
        s.careerCreateTwoWay = false;
        // Position changed → discard any stale DNA so Step 2 reseeds for the new pos
        s.careerDNADraft = null; s.careerDNAPresetIdx = 0; s.careerDNATab = 'presets';
      }
    });

    // Position buttons
    const posList = GP[s.careerCreatePosGroup] ?? [];
    const PBW = 100, PBH = 32, PBgap = 8, COLS = 4;
    let pgY = tabY + tabH + 8;
    for (let r = 0; r < posList.length; r += COLS) {
      const row = posList.slice(r, r + COLS);
      const rowW = row.length * PBW + (row.length - 1) * PBgap, rowX = cx - rowW / 2;
      row.forEach((pos, j) => {
        const px = rowX + j * (PBW + PBgap);
        if (mx > px && mx < px + PBW && my > pgY && my < pgY + PBH) {
          if (s.careerCreatePos !== pos) {
            s.careerDNADraft = null; s.careerDNAPresetIdx = 0; s.careerDNATab = 'presets';
          }
          s.careerCreatePos = pos;
          s.careerCreateArch = CAREER_ARCHETYPES[pos]?.[0] ?? 'Gunslinger';
          const lm = POSITION_BODY_LIMITS[pos];
          if (lm) { s.careerCreateHeight = lm.defH; s.careerCreateWeight = lm.defW; }
        }
      });
      pgY += PBH + 8;
    }

    // Two-way toggle
    if (s.careerCreatePosGroup !== 'special') {
      const twY = pgY + 6;
      if (mx > cx - 220 && mx < cx + 220 && my > twY && my < twY + 32) {
        s.careerCreateTwoWay = !s.careerCreateTwoWay;
        if (s.careerCreateTwoWay) {
          const opp = s.careerCreatePosGroup === 'offense' ? 'defense' : 'offense';
          const fp2 = GP[opp]?.[0] ?? 'CB';
          s.careerCreatePos2 = fp2;
          s.careerCreateArch2 = CAREER_ARCHETYPES[fp2]?.[0] ?? 'Ball Hawk';
        }
      }
      if (s.careerCreateTwoWay) {
        const oppGroup = s.careerCreatePosGroup === 'offense' ? 'defense' : 'offense';
        const oppList = GP[oppGroup] ?? [];
        const sp2Y = twY + 38;
        const SPBW = 72, SPBH = 26, SPgap = 6;
        const spRowW = oppList.length * SPBW + (oppList.length - 1) * SPgap;
        const spRowX = cx - spRowW / 2;
        oppList.forEach((pos, j) => {
          const px = spRowX + j * (SPBW + SPgap), py = sp2Y + 12;
          if (mx > px && mx < px + SPBW && my > py && my < py + SPBH) {
            s.careerCreatePos2 = pos;
            s.careerCreateArch2 = CAREER_ARCHETYPES[pos]?.[0] ?? 'Ball Hawk';
          }
        });
      }
    }

    // NEXT button
    const nextW = 224, nextH = 36, nextX = CW - 18 - nextW, nextY = CH - 14 - nextH;
    if (mx > nextX && mx < nextX + nextW && my > nextY && my < nextY + nextH) {
      if (s.careerCreateFirstName.trim().length >= 1 && s.careerCreateLastName.trim().length >= 1) {
        s.activeTextField = '';
        s.careerCreateStep = 1;
      }
    }
  }

  private _checkCareerCreateStep1(mx: number, my: number) {
    const s = this.state;
    if (mx > 14 && mx < 94 && my > 12 && my < 40) { s.careerCreateStep = 0; return; }

    const pos = s.careerCreatePos;
    const limits = POSITION_BODY_LIMITS[pos] ?? POSITION_BODY_LIMITS['QB']!;

    // Height slider (HBX=18, HBY=98, HBW=320)
    const HBX = 18, HBY = 98, HBW = 320;
    if (mx > HBX - 12 && mx < HBX + HBW + 12 && my > HBY - 16 && my < HBY + 30) {
      const pct = Math.max(0, Math.min(1, (mx - HBX) / HBW));
      s.careerCreateHeight = Math.round(limits.minH + pct * (limits.maxH - limits.minH));
    }

    // Weight slider (WBX=18, WBY=168, WBW=320)
    const WBX = 18, WBY = 168, WBW = 320;
    if (mx > WBX - 12 && mx < WBX + WBW + 12 && my > WBY - 16 && my < WBY + 30) {
      const pct = Math.max(0, Math.min(1, (mx - WBX) / WBW));
      s.careerCreateWeight = Math.round(limits.minW + pct * (limits.maxW - limits.minW));
    }

    // Archetype cards
    const RPX = 376, RPW = CW - RPX - 18;
    const archs = CAREER_ARCHETYPES[pos] ?? ['Balanced'];
    const nA = archs.length, cardGap = 10;
    const cardW = Math.floor((RPW - (nA - 1) * cardGap) / nA);
    archs.forEach((arch, i) => {
      const cx2 = RPX + i * (cardW + cardGap);
      if (mx > cx2 && mx < cx2 + cardW && my > 82 && my < 82 + 120) {
        s.careerCreateArch = arch;
      }
    });

    // Back + Next buttons
    const btnH2 = 40, btnY2 = CH - 18 - btnH2;
    if (mx > 18 && mx < 178 && my > btnY2 && my < btnY2 + btnH2) { s.careerCreateStep = 0; return; }
    if (mx > CW - 218 && mx < CW - 18 && my > btnY2 && my < btnY2 + btnH2) {
      // Initialize DNA draft if not yet set (or if position changed since last seed)
      if (!s.careerDNADraft || s.careerDNADraft.preset && !presetsForPosition(s.careerCreatePos).some(p => p.id === s.careerDNADraft!.preset)) {
        const presets = presetsForPosition(s.careerCreatePos);
        s.careerDNADraft = presets.length > 0 ? dnaFromPreset(presets[0]!.id) : defaultDNA(s.careerCreatePos);
        s.careerDNAPresetIdx = 0;
        s.careerDNATab = 'presets';
      }
      s.careerCreateStep = 2;
    }
  }

  private _checkCareerCreateStep2(mx: number, my: number) {
    const s = this.state, cx = CW / 2;
    if (mx > 14 && mx < 94 && my > 12 && my < 40) { s.careerCreateStep = 3; return; }
    if (mx > 18 && mx < 168 && my > CH - 62 && my < CH - 16) { s.careerCreateStep = 3; return; }

    // Team arrows
    const tcW = 370, tcX = 18, tcY = 78;
    if (my > tcY + 20 && my < tcY + 50) {
      if (mx > tcX + 6 && mx < tcX + 36)
        s.careerCreateTeamIdx = (s.careerCreateTeamIdx - 1 + TEAMS.length) % TEAMS.length;
      if (mx > tcX + tcW - 36 && mx < tcX + tcW - 6)
        s.careerCreateTeamIdx = (s.careerCreateTeamIdx + 1) % TEAMS.length;
    }

    // NEXT → STEP 6 (Biography)
    const cbW = 440, cbH = 46, cbX = cx - cbW / 2, cbY = CH - 62;
    if (mx > cbX && mx < cbX + cbW && my > cbY && my < cbY + cbH) {
      if (s.careerCreateName.trim().length < 2) return;
      if (!s.careerBiographyDraft) {
        const team = TEAMS[s.careerCreateTeamIdx]!;
        s.careerBiographyDraft = defaultBiography(team.abbr);
      }
      // Sync biography favoriteTeam to currently picked team if user changed teams
      const team = TEAMS[s.careerCreateTeamIdx]!;
      s.careerBiographyDraft.favoriteTeam = team.abbr;
      s.careerCreateStep = 5;
    }
  }

  // ═════════════════════════════════════════════════════════════════════════
  //  PHASE 2 — STEP 3 (APPEARANCE) + STEP 4 (BIOGRAPHY) editor
  // ═════════════════════════════════════════════════════════════════════════

  // ── Generic "row" widget used by both Appearance & Biography editors ─────
  private _drawAppRow(x: number, y: number, w: number, label: string, value: string, swatch?: string) {
    const ctx = this.ctx;
    ctx.fillStyle = "rgba(255,255,255,0.04)";
    ctx.beginPath(); ctx.roundRect(x, y, w, 26, 4); ctx.fill();
    // Label
    ctx.fillStyle = "#a8c0e8"; ctx.font = '11px Arial'; ctx.textAlign = 'left';
    ctx.fillText(label, x + 8, y + 17);
    // Left arrow
    ctx.fillStyle = "rgba(255,255,255,0.10)";
    ctx.fillRect(x + w - 88, y + 2, 22, 22);
    ctx.fillStyle = "#fff"; ctx.textAlign = 'center'; ctx.font = 'bold 12px Arial';
    ctx.fillText("◄", x + w - 77, y + 17);
    // Optional swatch
    if (swatch) {
      ctx.fillStyle = swatch;
      ctx.fillRect(x + w - 60, y + 8, 10, 10);
      ctx.strokeStyle = "rgba(255,255,255,0.45)"; ctx.lineWidth = 1;
      ctx.strokeRect(x + w - 60, y + 8, 10, 10);
    }
    // Value text
    ctx.fillStyle = "#fff"; ctx.font = 'bold 11px Arial'; ctx.textAlign = 'center';
    const valueX = swatch ? x + w - 38 : x + w - 45;
    ctx.fillText(value, valueX, y + 17);
    // Right arrow
    ctx.fillStyle = "rgba(255,255,255,0.10)";
    ctx.fillRect(x + w - 24, y + 2, 22, 22);
    ctx.fillStyle = "#fff"; ctx.textAlign = 'center'; ctx.font = 'bold 12px Arial';
    ctx.fillText("►", x + w - 13, y + 17);
  }

  private _hitAppRow(mx: number, my: number, x: number, y: number, w: number): 'left' | 'right' | null {
    if (my < y + 2 || my > y + 24) return null;
    if (mx >= x + w - 88 && mx <= x + w - 66) return 'left';
    if (mx >= x + w - 24 && mx <= x + w - 2)  return 'right';
    return null;
  }

  // Cycle helpers
  private _cycInt(cur: number, dir: 1 | -1, min: number, max: number): number {
    const n = cur + dir;
    if (n < min) return max;
    if (n > max) return min;
    return n;
  }
  private _cycIdx(cur: number, dir: 1 | -1, len: number): number {
    return ((cur + dir) % len + len) % len;
  }

  // ── Preset cyclers (declared once, reused across editor) ─────────────────
  private static readonly NICKNAMES = [
    '(none)', 'The Snake', 'Rocket', 'Big Play', 'Smooth', 'Air', 'Money', 'Cannon',
    'Truck', 'Bullet', 'Gunner', 'Hitman', 'Cheetah', 'Vortex', 'Maestro', 'Goat',
    'Nightmare', 'Highlight', 'Diesel', 'Showtime', 'Prime',
  ];
  private static readonly HOMETOWN_CITIES = [
    '(unspecified)', 'Houston', 'Dallas', 'Atlanta', 'Miami', 'New Orleans', 'Tampa',
    'Jacksonville', 'Orlando', 'Birmingham', 'Mobile', 'Memphis', 'Nashville',
    'Knoxville', 'Charlotte', 'Raleigh', 'Richmond', 'Baltimore', 'Philadelphia',
    'Newark', 'New York', 'Boston', 'Hartford', 'Pittsburgh', 'Cleveland', 'Detroit',
    'Chicago', 'Milwaukee', 'Minneapolis', 'Kansas City', 'St. Louis', 'Omaha',
    'Denver', 'Salt Lake City', 'Phoenix', 'Albuquerque', 'San Diego', 'Los Angeles',
    'Oakland', 'San Francisco', 'Sacramento', 'Portland', 'Seattle', 'Honolulu',
    'Anchorage', 'Las Vegas', 'Tulsa', 'Oklahoma City', 'Indianapolis', 'Cincinnati',
  ];
  private static readonly US_STATES = [
    '(none)', 'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
    'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD', 'MA',
    'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ', 'NM', 'NY',
    'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX',
    'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY',
  ];
  private static readonly COUNTRIES = ['USA', 'Canada', 'Mexico', 'Bahamas', 'UK', 'Germany', 'Australia', 'Other'];
  private static readonly FAVORITE_PLAYERS = [
    '(none)', 'Tom Brady', 'Patrick Mahomes', 'Peyton Manning', 'Joe Montana',
    'Jerry Rice', 'Barry Sanders', 'Walter Payton', 'Jim Brown', 'Lawrence Taylor',
    'Reggie White', 'Deion Sanders', 'Ed Reed', 'Ray Lewis', 'Aaron Rodgers',
    'Drew Brees', 'Brett Favre', 'John Elway', 'Dan Marino', 'Steve Young',
    'Emmitt Smith', 'Adrian Peterson', 'LaDainian Tomlinson', 'Marshall Faulk',
    'Randy Moss', 'Calvin Johnson', 'Larry Fitzgerald', 'Tony Gonzalez',
    'Rob Gronkowski', 'JJ Watt', 'Aaron Donald', 'Khalil Mack', 'Von Miller',
  ];
  private static readonly TONE_LABELS = ['T1','T2','T3','T4','T5','T6','T7','T8','T9','T10'];
  private static readonly INTENSITY_LABELS = ['none', 'mild', 'med', 'heavy'];
  private static readonly LENGTH_LABELS = ['none', 'short', 'med', 'long'];
  private static readonly FADE_LABELS   = ['none', 'low',   'mid', 'high'];
  private static readonly CURL_LABELS   = ['straight', 'wavy', 'curly', 'coily', 'kinky'];
  private static readonly HAIRLINE_LABELS = ['straight', "widow's", 'receding', 'irregular'];
  private static readonly UNDERTONE_LABELS = ['warm', 'neutral', 'cool'] as const;
  private static readonly EYE_SHAPE_LABELS = ['round', 'almond', 'hooded', 'narrow'];
  private static readonly JAW_SHAPE_LABELS = ['square', 'round', 'oval', 'pointed'];
  private static readonly NOSE_TIP_LABELS  = ['rounded', 'pointed', 'flat', 'upturned'];
  private static readonly LIP_SHAPE_LABELS = ['thin', 'full', 'cupid', 'flat'];
  private static readonly SMILE_LABELS     = ['neutral', 'slight', 'broad', 'smirk'];
  private static readonly EYELID_LABELS    = ['standard', 'hooded', 'monolid'];
  private static readonly EARLOBE_LABELS   = ['attached', 'free', 'large'];
  private static readonly EYEBROW_SHAPE_LABELS = ['straight', 'arched', 'rounded', 'angular'];
  private static readonly HEADBAND_LABELS  = ['none', 'thin', 'wide', 'sweatband'];
  private static readonly VISOR_LABELS     = ['none', 'clear', 'dark', 'mirror', 'amber'];
  private static readonly SLEEVE_LABELS    = ['none', 'left', 'right', 'both'];
  private static readonly GLOVE_LABELS     = ['none', 'standard', 'tacky', 'leather', 'lineman'];
  private static readonly SOCK_LABELS      = ['low', 'mid', 'high', 'tall'];
  private static readonly CLEAT_LABELS     = ['low', 'mid', 'high'];
  private static readonly MOUTHPIECE_LABELS = ['none', 'colored', 'fang', 'gold'];
  private static readonly EYEBLACK_LABELS  = ['none', 'stripes', 'full smear'];
  private static readonly CHINSTRAP_LABELS = ['standard', 'low', 'big'];

  // Build the list of (label, value, cycle) controls for the active appearance tab.
  // The same array is consumed by both renderer + click handler so layout = hit test.
  private _buildAppearanceCtls(): { label: string; value: string; swatch?: string; cycle: (dir: 1 | -1) => void }[] {
    const s = this.state;
    const a = s.careerAppearanceDraft!;
    if (!a) return [];
    const ci = (cur: number, d: 1|-1, mn: number, mx: number) => this._cycInt(cur, d, mn, mx);
    const cx = (cur: number, d: 1|-1, len: number) => this._cycIdx(cur, d, len);
    const sliderText = (n: number) => (n > 0 ? `+${n}` : `${n}`);

    switch (s.careerAppearanceTab) {
      case 'identity': {
        const id = a.identity;
        const niIdx = Math.max(0, GameEngine.NICKNAMES.indexOf(id.nickname || '(none)'));
        const ciIdx = Math.max(0, GameEngine.HOMETOWN_CITIES.indexOf(id.hometownCity || '(unspecified)'));
        const stIdx = Math.max(0, GameEngine.US_STATES.indexOf(id.hometownState || '(none)'));
        const cnIdx = Math.max(0, GameEngine.COUNTRIES.indexOf(id.hometownCountry || 'USA'));
        return [
          { label: 'Nickname',    value: id.nickname || '(none)',
            cycle: d => { const n = cx(niIdx, d, GameEngine.NICKNAMES.length);
              id.nickname = GameEngine.NICKNAMES[n] === '(none)' ? '' : GameEngine.NICKNAMES[n]!; } },
          { label: 'Jersey Name', value: id.jerseyName || '(blank)',
            cycle: () => { /* derived from playerName; no-op */ } },
          { label: 'Hometown City', value: id.hometownCity || '(unspecified)',
            cycle: d => { const n = cx(ciIdx, d, GameEngine.HOMETOWN_CITIES.length);
              id.hometownCity = GameEngine.HOMETOWN_CITIES[n] === '(unspecified)' ? '' : GameEngine.HOMETOWN_CITIES[n]!; } },
          { label: 'State',       value: id.hometownState || '(none)',
            cycle: d => { const n = cx(stIdx, d, GameEngine.US_STATES.length);
              id.hometownState = GameEngine.US_STATES[n] === '(none)' ? '' : GameEngine.US_STATES[n]!; } },
          { label: 'Country',     value: id.hometownCountry,
            cycle: d => { const n = cx(cnIdx, d, GameEngine.COUNTRIES.length); id.hometownCountry = GameEngine.COUNTRIES[n]!; } },
          { label: 'Birth Year',  value: String(id.birthYear),
            cycle: d => { id.birthYear = ci(id.birthYear, d, 1985, 2007); } },
          { label: 'Dominant Hand', value: id.dominantHand,
            cycle: () => { id.dominantHand = id.dominantHand === 'R' ? 'L' : 'R'; } },
          { label: 'Dominant Foot', value: id.dominantFoot,
            cycle: () => { id.dominantFoot = id.dominantFoot === 'R' ? 'L' : 'R'; } },
          { label: 'Jersey Number', value: `#${id.jerseyNumber}`,
            cycle: d => { id.jerseyNumber = ci(id.jerseyNumber, d, 1, 99); } },
        ];
      }
      case 'skin': {
        const sk = a.skin;
        return [
          { label: 'Skin Tone',  value: GameEngine.TONE_LABELS[sk.tone] ?? `T${sk.tone+1}`,
            swatch: SKIN_TONES[sk.tone] ?? SKIN_TONES[0]!,
            cycle: d => { sk.tone = cx(sk.tone, d, SKIN_TONES.length); } },
          { label: 'Undertone',  value: sk.undertone,
            cycle: d => { const n = cx(GameEngine.UNDERTONE_LABELS.indexOf(sk.undertone), d, GameEngine.UNDERTONE_LABELS.length);
              sk.undertone = GameEngine.UNDERTONE_LABELS[n]!; } },
          { label: 'Freckles',   value: sk.freckles ? 'ON' : 'OFF',  cycle: () => { sk.freckles = !sk.freckles; } },
          { label: 'Moles',      value: sk.moles    ? 'ON' : 'OFF',  cycle: () => { sk.moles = !sk.moles; } },
          { label: 'Birthmarks', value: sk.birthmarks ? 'ON' : 'OFF', cycle: () => { sk.birthmarks = !sk.birthmarks; } },
          { label: 'Scars',      value: sk.scars    ? 'ON' : 'OFF',  cycle: () => { sk.scars = !sk.scars; } },
          { label: 'Acne',       value: GameEngine.INTENSITY_LABELS[sk.acne] ?? `${sk.acne}`,
            cycle: d => { sk.acne = ci(sk.acne, d, 0, 3) as 0|1|2|3; } },
          { label: 'Wrinkles',   value: GameEngine.INTENSITY_LABELS[sk.wrinkles] ?? `${sk.wrinkles}`,
            cycle: d => { sk.wrinkles = ci(sk.wrinkles, d, 0, 3) as 0|1|2|3; } },
          { label: 'Sun Exposure', value: GameEngine.INTENSITY_LABELS[sk.sunExposure] ?? `${sk.sunExposure}`,
            cycle: d => { sk.sunExposure = ci(sk.sunExposure, d, 0, 3) as 0|1|2|3; } },
          { label: 'Sweat Shine',  value: GameEngine.INTENSITY_LABELS[sk.sweatShine] ?? `${sk.sweatShine}`,
            cycle: d => { sk.sweatShine = ci(sk.sweatShine, d, 0, 3) as 0|1|2|3; } },
        ];
      }
      case 'face': {
        const f = a.face, e = a.eyes, n = a.nose, m = a.mouth, ea = a.ears;
        return [
          { label: 'Head Preset',     value: HEAD_PRESET_NAMES[f.preset] ?? '?',
            cycle: d => { f.preset = cx(f.preset, d, HEAD_PRESET_NAMES.length); } },
          { label: 'Head Width',      value: sliderText(f.headWidth),
            cycle: d => { f.headWidth = ci(f.headWidth, d, -3, 3); } },
          { label: 'Head Height',     value: sliderText(f.headHeight),
            cycle: d => { f.headHeight = ci(f.headHeight, d, -3, 3); } },
          { label: 'Jaw Shape',       value: GameEngine.JAW_SHAPE_LABELS[f.jawShape] ?? '?',
            cycle: d => { f.jawShape = ci(f.jawShape, d, 0, 3) as 0|1|2|3; } },
          { label: 'Cheek Fullness',  value: sliderText(f.cheekFullness),
            cycle: d => { f.cheekFullness = ci(f.cheekFullness, d, -3, 3); } },
          { label: 'Eye Color',       value: `#${e.color+1}`,
            swatch: EYE_COLORS[e.color] ?? EYE_COLORS[0]!,
            cycle: d => { e.color = cx(e.color, d, EYE_COLORS.length); } },
          { label: 'Eye Shape',       value: GameEngine.EYE_SHAPE_LABELS[e.shape] ?? '?',
            cycle: d => { e.shape = ci(e.shape, d, 0, 3) as 0|1|2|3; } },
          { label: 'Eyebrow Shape',   value: GameEngine.EYEBROW_SHAPE_LABELS[e.eyebrowShape] ?? '?',
            cycle: d => { e.eyebrowShape = ci(e.eyebrowShape, d, 0, 3) as 0|1|2|3; } },
          { label: 'Eyelid',          value: GameEngine.EYELID_LABELS[e.eyelid] ?? '?',
            cycle: d => { e.eyelid = ci(e.eyelid, d, 0, 2) as 0|1|2; } },
          { label: 'Nose Tip',        value: GameEngine.NOSE_TIP_LABELS[n.tipShape] ?? '?',
            cycle: d => { n.tipShape = ci(n.tipShape, d, 0, 3) as 0|1|2|3; } },
          { label: 'Lip Thickness',   value: sliderText(m.lipThickness),
            cycle: d => { m.lipThickness = ci(m.lipThickness, d, -3, 3); } },
          { label: 'Smile Style',     value: GameEngine.SMILE_LABELS[m.smileStyle] ?? '?',
            cycle: d => { m.smileStyle = ci(m.smileStyle, d, 0, 3) as 0|1|2|3; } },
          { label: 'Ear Size',        value: sliderText(ea.size),
            cycle: d => { ea.size = ci(ea.size, d, -3, 3); } },
          { label: 'Ear Angle',       value: sliderText(ea.angle),
            cycle: d => { ea.angle = ci(ea.angle, d, -3, 3); } },
        ];
      }
      case 'hair': {
        const h = a.hair, fh = a.facialHair;
        return [
          { label: 'Hair Style',  value: HAIR_STYLES[h.style] ?? '?',
            cycle: d => { h.style = cx(h.style, d, HAIR_STYLES.length); } },
          { label: 'Hair Color',  value: `#${h.color+1}`, swatch: HAIR_COLORS[h.color] ?? HAIR_COLORS[0]!,
            cycle: d => { h.color = cx(h.color, d, HAIR_COLORS.length); } },
          { label: 'Highlights',  value: h.highlights < 0 ? 'none' : `#${h.highlights+1}`,
            swatch: h.highlights < 0 ? undefined : HAIR_COLORS[h.highlights] ?? HAIR_COLORS[0]!,
            cycle: d => {
              const next = h.highlights + d;
              if (next < -1) h.highlights = HAIR_COLORS.length - 1;
              else if (next >= HAIR_COLORS.length) h.highlights = -1;
              else h.highlights = next;
            } },
          { label: 'Length',      value: GameEngine.LENGTH_LABELS[h.length] ?? '?',
            cycle: d => { h.length = ci(h.length, d, 0, 3) as 0|1|2|3; } },
          { label: 'Fade',        value: GameEngine.FADE_LABELS[h.fade] ?? '?',
            cycle: d => { h.fade = ci(h.fade, d, 0, 3) as 0|1|2|3; } },
          { label: 'Curl Pattern', value: GameEngine.CURL_LABELS[h.curlPattern] ?? '?',
            cycle: d => { h.curlPattern = ci(h.curlPattern, d, 0, 4) as 0|1|2|3|4; } },
          { label: 'Hairline',    value: GameEngine.HAIRLINE_LABELS[h.hairlineShape] ?? '?',
            cycle: d => { h.hairlineShape = ci(h.hairlineShape, d, 0, 3) as 0|1|2|3; } },
          { label: 'Balding',     value: GameEngine.INTENSITY_LABELS[h.balding] ?? '?',
            cycle: d => { h.balding = ci(h.balding, d, 0, 3) as 0|1|2|3; } },
          { label: 'Facial Hair', value: FACIAL_HAIR_STYLES[fh.style] ?? '?',
            cycle: d => { fh.style = cx(fh.style, d, FACIAL_HAIR_STYLES.length); } },
          { label: 'Beard Density', value: GameEngine.INTENSITY_LABELS[fh.density] ?? '?',
            cycle: d => { fh.density = ci(fh.density, d, 0, 3) as 0|1|2|3; } },
          { label: 'Beard Color', value: `#${fh.color+1}`, swatch: HAIR_COLORS[fh.color] ?? HAIR_COLORS[0]!,
            cycle: d => { fh.color = cx(fh.color, d, HAIR_COLORS.length); } },
          { label: 'Sideburns',   value: GameEngine.LENGTH_LABELS[fh.sideburns] ?? '?',
            cycle: d => { fh.sideburns = ci(fh.sideburns, d, 0, 3) as 0|1|2|3; } },
        ];
      }
      case 'body': {
        const b = a.body;
        const typeIdx = BODY_TYPES.indexOf(b.type);
        return [
          { label: 'Body Type',      value: b.type.toUpperCase(),
            cycle: d => { const n = cx(typeIdx < 0 ? 0 : typeIdx, d, BODY_TYPES.length); b.type = BODY_TYPES[n]!; } },
          { label: 'Shoulder Width', value: sliderText(b.shoulderWidth),
            cycle: d => { b.shoulderWidth = ci(b.shoulderWidth, d, -3, 3); } },
          { label: 'Arm Size',       value: sliderText(b.armSize),
            cycle: d => { b.armSize = ci(b.armSize, d, -3, 3); } },
          { label: 'Chest Size',     value: sliderText(b.chestSize),
            cycle: d => { b.chestSize = ci(b.chestSize, d, -3, 3); } },
          { label: 'Waist Size',     value: sliderText(b.waistSize),
            cycle: d => { b.waistSize = ci(b.waistSize, d, -3, 3); } },
          { label: 'Leg Size',       value: sliderText(b.legSize),
            cycle: d => { b.legSize = ci(b.legSize, d, -3, 3); } },
          { label: 'Calf Size',      value: sliderText(b.calfSize),
            cycle: d => { b.calfSize = ci(b.calfSize, d, -3, 3); } },
          { label: 'Neck Thickness', value: sliderText(b.neckThickness),
            cycle: d => { b.neckThickness = ci(b.neckThickness, d, -3, 3); } },
          { label: 'Hand Size',      value: sliderText(b.handSize),
            cycle: d => { b.handSize = ci(b.handSize, d, -3, 3); } },
        ];
      }
      case 'tattoos': {
        const t = a.tattoos;
        const styleIdx = TATTOO_STYLES.indexOf(t.style);
        const ctls: { label: string; value: string; swatch?: string; cycle: (d: 1|-1) => void }[] = [
          { label: 'Coverage',  value: GameEngine.INTENSITY_LABELS[t.coverage] ?? '?',
            cycle: d => { t.coverage = ci(t.coverage, d, 0, 3) as 0|1|2|3; } },
          { label: 'Style',     value: t.style.toUpperCase(),
            cycle: d => { const n = cx(styleIdx < 0 ? 0 : styleIdx, d, TATTOO_STYLES.length); t.style = TATTOO_STYLES[n]!; } },
          { label: 'Ink Color', value: `#${t.primaryColor+1}`,
            swatch: HAIR_COLORS[t.primaryColor] ?? HAIR_COLORS[0]!,
            cycle: d => { t.primaryColor = cx(t.primaryColor, d, HAIR_COLORS.length); } },
          { label: 'Opacity',   value: ['faded','medium','dark','jet'][t.opacity] ?? '?',
            cycle: d => { t.opacity = ci(t.opacity, d, 0, 3) as 0|1|2|3; } },
        ];
        // One toggle per body location
        TATTOO_LOCATIONS.forEach(loc => {
          ctls.push({
            label: `Tattoo: ${loc[0]!.toUpperCase() + loc.slice(1)}`,
            value: t.locations.includes(loc) ? 'ON' : 'OFF',
            cycle: () => {
              const has = t.locations.includes(loc);
              t.locations = has ? t.locations.filter(x => x !== loc) : [...t.locations, loc];
            },
          });
        });
        return ctls;
      }
      case 'accessories': {
        const ac = a.accessories;
        const cyclePick = <T extends string>(cur: T, list: readonly T[], d: 1|-1): T => {
          const i = Math.max(0, list.indexOf(cur));
          return list[cx(i, d, list.length)]!;
        };
        return [
          { label: 'Visor',      value: ac.visor,
            cycle: d => { ac.visor = cyclePick(ac.visor, ['none','clear','dark','mirror','amber'] as const, d); } },
          { label: 'Headband',   value: ac.headband,
            cycle: d => { ac.headband = cyclePick(ac.headband, ['none','thin','wide','sweatband'] as const, d); } },
          { label: 'Eye Black',  value: GameEngine.EYEBLACK_LABELS[ac.eyeBlack] ?? '?',
            cycle: d => { ac.eyeBlack = ci(ac.eyeBlack, d, 0, 2) as 0|1|2; } },
          { label: 'Mouthpiece', value: ac.mouthpiece,
            cycle: d => { ac.mouthpiece = cyclePick(ac.mouthpiece, ['none','colored','fang','gold'] as const, d); } },
          { label: 'Chin Strap', value: ac.chinStrap,
            cycle: d => { ac.chinStrap = cyclePick(ac.chinStrap, ['standard','low','big'] as const, d); } },
          { label: 'Gloves',     value: ac.gloves,
            cycle: d => { ac.gloves = cyclePick(ac.gloves, ['none','standard','tacky','leather','lineman'] as const, d); } },
          { label: 'Wristbands', value: ac.wristbands,
            cycle: d => { ac.wristbands = cyclePick(ac.wristbands, ['none','left','right','both'] as const, d); } },
          { label: 'Arm Sleeves', value: ac.armSleeves,
            cycle: d => { ac.armSleeves = cyclePick(ac.armSleeves, ['none','left','right','both'] as const, d); } },
          { label: 'Leg Sleeves', value: ac.legSleeves,
            cycle: d => { ac.legSleeves = cyclePick(ac.legSleeves, ['none','left','right','both'] as const, d); } },
          { label: 'Socks',      value: ac.socks,
            cycle: d => { ac.socks = cyclePick(ac.socks, ['low','mid','high','tall'] as const, d); } },
          { label: 'Cleats',     value: ac.cleats,
            cycle: d => { ac.cleats = cyclePick(ac.cleats, ['low','mid','high'] as const, d); } },
          { label: 'Cleat Color', value: `#${ac.cleatColor+1}`,
            swatch: HAIR_COLORS[ac.cleatColor] ?? HAIR_COLORS[0]!,
            cycle: d => { ac.cleatColor = cx(ac.cleatColor, d, HAIR_COLORS.length); } },
          { label: 'Towel',      value: ac.towel ? 'ON' : 'OFF',
            cycle: () => { ac.towel = !ac.towel; } },
          { label: 'Hand Warmer', value: ac.handWarmer ? 'ON' : 'OFF',
            cycle: () => { ac.handWarmer = !ac.handWarmer; } },
        ];
      }
    }
    return [];
  }

  // Build the biography page controls
  private _buildBiographyCtls(): { label: string; value: string; cycle: (d: 1|-1) => void }[] {
    const s = this.state;
    const b = s.careerBiographyDraft!;
    if (!b) return [];
    const cx = (cur: number, d: 1|-1, len: number) => this._cycIdx(cur, d, len);
    const cyclePicker = <T extends string>(cur: T, list: readonly { v: T; label: string }[], d: 1|-1): T => {
      const i = Math.max(0, list.findIndex(x => x.v === cur));
      return list[cx(i, d, list.length)]!.v;
    };
    const labelOf = <T extends string>(cur: T, list: readonly { v: T; label: string }[]): string =>
      list.find(x => x.v === cur)?.label ?? cur;
    const bpIdx = Math.max(0, GameEngine.HOMETOWN_CITIES.indexOf(b.birthplace || '(unspecified)'));
    const fpIdx = Math.max(0, GameEngine.FAVORITE_PLAYERS.indexOf(b.favoritePlayer || '(none)'));
    const teamIdx = Math.max(0, TEAMS.findIndex(t => t.abbr === b.favoriteTeam));
    return [
      { label: 'Birthplace', value: b.birthplace || '(unspecified)',
        cycle: d => { const n = cx(bpIdx, d, GameEngine.HOMETOWN_CITIES.length);
          b.birthplace = GameEngine.HOMETOWN_CITIES[n] === '(unspecified)' ? '' : GameEngine.HOMETOWN_CITIES[n]!; } },
      { label: 'Family',         value: labelOf(b.family,         BIO_FAMILY),
        cycle: d => { b.family = cyclePicker(b.family, BIO_FAMILY, d); } },
      { label: 'Personality',    value: labelOf(b.personality,    BIO_PERSONALITY),
        cycle: d => { b.personality = cyclePicker(b.personality, BIO_PERSONALITY, d); } },
      { label: 'Motivation',     value: labelOf(b.motivation,     BIO_MOTIVATION),
        cycle: d => { b.motivation = cyclePicker(b.motivation, BIO_MOTIVATION, d); } },
      { label: 'Favorite Team',  value: TEAMS[teamIdx]?.abbr ?? '???',
        cycle: d => { const n = cx(teamIdx, d, TEAMS.length); b.favoriteTeam = TEAMS[n]!.abbr; } },
      { label: 'Favorite Player', value: b.favoritePlayer || '(none)',
        cycle: d => { const n = cx(fpIdx, d, GameEngine.FAVORITE_PLAYERS.length);
          b.favoritePlayer = GameEngine.FAVORITE_PLAYERS[n] === '(none)' ? '' : GameEngine.FAVORITE_PLAYERS[n]!; } },
      { label: 'Academic',       value: labelOf(b.academicStrength, BIO_ACADEMIC),
        cycle: d => { b.academicStrength = cyclePicker(b.academicStrength, BIO_ACADEMIC, d); } },
      { label: 'Leadership',     value: labelOf(b.leadershipStyle,  BIO_LEADERSHIP),
        cycle: d => { b.leadershipStyle = cyclePicker(b.leadershipStyle, BIO_LEADERSHIP, d); } },
      { label: 'Media Persona',  value: labelOf(b.mediaPersona,     BIO_MEDIA),
        cycle: d => { b.mediaPersona = cyclePicker(b.mediaPersona, BIO_MEDIA, d); } },
    ];
  }

  // ── STEP 3: Appearance ────────────────────────────────────────────────────
  private _rCareerCreateStep3() {
    const ctx = this.ctx, s = this.state;
    const a = s.careerAppearanceDraft;
    if (!a) {
      // Defensive: shouldn't happen, but recover gracefully
      s.careerAppearanceDraft = defaultAppearance(s.careerCreatePos, s.careerCreateName);
      return;
    }
    const editing = s.careerEditingExisting;
    this._rWizardHeader('BUILD YOUR PLAYER', editing ? 'EDITING APPEARANCE' : 'STEP 5 OF 6  ·  APPEARANCE');
    if (!editing) this._rWizardDots(4);

    // ── Sidebar tabs (left) ──
    const tabX = 10, tabY0 = 58, tabW = 100, tabH = 38, gap = 4;
    APPEARANCE_TAB_LABELS.forEach((t, i) => {
      const y = tabY0 + i * (tabH + gap);
      const active = s.careerAppearanceTab === t.key;
      ctx.fillStyle = active ? "rgba(212,175,55,0.22)" : "rgba(255,255,255,0.05)";
      ctx.beginPath(); ctx.roundRect(tabX, y, tabW, tabH, 6); ctx.fill();
      if (active) {
        ctx.strokeStyle = "#d4af37"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(tabX, y, tabW, tabH, 6); ctx.stroke();
      }
      ctx.fillStyle = active ? "#fff" : "rgba(255,255,255,0.65)";
      ctx.font = active ? 'bold 12px "Arial Black"' : 'bold 11px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(t.label, tabX + tabW / 2, y + 24);
    });

    // ── Editor pane (middle) ──
    const epX = 120, epY = 58, epW = 420, epH = 400;
    ctx.fillStyle = "rgba(20,30,55,0.45)";
    ctx.beginPath(); ctx.roundRect(epX, epY, epW, epH, 8); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.10)"; ctx.lineWidth = 1; ctx.stroke();

    const tabLabel = APPEARANCE_TAB_LABELS.find(t => t.key === s.careerAppearanceTab)?.label ?? '';
    ctx.fillStyle = "#d4af37"; ctx.font = 'bold 16px "Arial Black"'; ctx.textAlign = 'left';
    ctx.fillText(tabLabel, epX + 12, epY + 24);

    const ctls = this._buildAppearanceCtls();
    const rowH = 28, rowW = epW - 20;
    let rowY = epY + 38;
    for (const c of ctls) {
      if (rowY + rowH > epY + epH - 4) break;
      this._drawAppRow(epX + 10, rowY, rowW, c.label, c.value, c.swatch);
      rowY += rowH;
    }

    // ── Preview pane (right) ──
    this._rAppearancePreview(560, 58, 390, 400);

    // ── Footer buttons ──
    const fY = CH - 50;
    if (editing) {
      // Cancel  |  Save
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.beginPath(); ctx.roundRect(18, fY, 150, 38, 6); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.font = 'bold 13px "Arial Black"';
      ctx.textAlign = 'center'; ctx.fillText("◄ CANCEL", 93, fY + 25);

      ctx.fillStyle = "#1e8c42";
      ctx.beginPath(); ctx.roundRect(CW - 248, fY, 230, 38, 6); ctx.fill();
      ctx.strokeStyle = "#40e060"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = 'bold 14px "Arial Black"';
      ctx.fillText("✓ SAVE CHANGES", CW - 133, fY + 25);

      // Bio shortcut
      ctx.fillStyle = "rgba(80,120,200,0.32)";
      ctx.beginPath(); ctx.roundRect(CW - 420, fY, 160, 38, 6); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = 'bold 12px "Arial Black"';
      ctx.fillText("EDIT BIOGRAPHY ▶", CW - 340, fY + 25);
    } else {
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.beginPath(); ctx.roundRect(18, fY, 150, 38, 6); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.font = 'bold 13px "Arial Black"';
      ctx.textAlign = 'center'; ctx.fillText("◄ BACK", 93, fY + 25);

      ctx.fillStyle = "#1e8c42";
      ctx.beginPath(); ctx.roundRect(CW - 268, fY, 250, 38, 6); ctx.fill();
      ctx.strokeStyle = "#40e060"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = 'bold 14px "Arial Black"';
      ctx.fillText("NEXT: BIOGRAPHY  ▶", CW - 143, fY + 25);
    }
  }

  // ── Player preview (right pane) — stylized helmet + jersey ───────────────
  private _rAppearancePreview(x: number, y: number, w: number, h: number) {
    const ctx = this.ctx, s = this.state;
    const a = s.careerAppearanceDraft!;
    const team = TEAMS[s.careerCreateTeamIdx] ?? TEAMS[0]!;
    // Frame
    ctx.fillStyle = "rgba(20,30,55,0.45)";
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.10)"; ctx.lineWidth = 1; ctx.stroke();

    // Title
    ctx.fillStyle = "#d4af37"; ctx.font = 'bold 13px "Arial Black"'; ctx.textAlign = 'center';
    ctx.fillText("PREVIEW", x + w / 2, y + 22);

    // Helmet (top)
    const cx = x + w / 2, hY = y + 70;
    // Skin showing under face mask
    ctx.fillStyle = SKIN_TONES[a.skin.tone] ?? SKIN_TONES[4]!;
    ctx.beginPath(); ctx.arc(cx, hY + 24, 28, 0, Math.PI * 2); ctx.fill();
    // Helmet shell (team primary)
    ctx.fillStyle = team.primary;
    ctx.beginPath(); ctx.arc(cx, hY, 46, Math.PI, 0); ctx.fill();
    ctx.fillRect(cx - 46, hY, 92, 24);
    // Helmet stripe (team secondary)
    ctx.fillStyle = team.secondary;
    ctx.fillRect(cx - 4, hY - 46, 8, 70);
    // Face mask
    ctx.strokeStyle = "rgba(40,40,40,0.92)"; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 22, hY + 14); ctx.lineTo(cx + 22, hY + 14);
    ctx.moveTo(cx - 26, hY + 26); ctx.lineTo(cx + 26, hY + 26);
    ctx.moveTo(cx - 24, hY + 38); ctx.lineTo(cx + 24, hY + 38);
    ctx.stroke();
    // Eye black
    if (a.accessories.eyeBlack > 0) {
      ctx.fillStyle = "rgba(0,0,0,0.85)";
      ctx.fillRect(cx - 16, hY + 18, 8, 4);
      ctx.fillRect(cx + 8,  hY + 18, 8, 4);
    }
    // Visor tint (overlay on face)
    if (a.accessories.visor !== 'none') {
      const vc = a.accessories.visor === 'dark' ? 'rgba(0,0,0,0.55)'
        : a.accessories.visor === 'mirror' ? 'rgba(180,200,255,0.55)'
        : a.accessories.visor === 'amber'  ? 'rgba(220,160,40,0.45)'
        : 'rgba(180,200,255,0.20)';
      ctx.fillStyle = vc;
      ctx.fillRect(cx - 26, hY + 14, 52, 16);
    }

    // Jersey (middle)
    const jY = hY + 80, jW = 160, jH = 110;
    ctx.fillStyle = team.primary;
    ctx.beginPath(); ctx.roundRect(cx - jW / 2, jY, jW, jH, 6); ctx.fill();
    // Jersey stripe
    ctx.fillStyle = team.secondary;
    ctx.fillRect(cx - jW / 2, jY + jH - 14, jW, 6);
    // Jersey number
    ctx.fillStyle = team.textColor || '#fff';
    ctx.font = 'bold 56px "Arial Black"'; ctx.textAlign = 'center';
    ctx.fillText(`${a.identity.jerseyNumber}`, cx, jY + 72);
    // Jersey name (back-strip rendering across the top as a label)
    ctx.font = 'bold 12px "Arial Black"';
    ctx.fillText(a.identity.jerseyName || '—', cx, jY + 18);

    // Body type tag (under jersey)
    ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.font = '11px Arial';
    ctx.fillText(`${a.body.type.toUpperCase()} BUILD`, cx, jY + jH + 18);

    // Stats row
    const sY = jY + jH + 38;
    ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.font = '10px Arial';
    ctx.fillText(`${s.careerCreatePos}  ·  ${s.careerCreateName.trim() || 'PLAYER'}`, cx, sY);
    ctx.fillText(`${formatHeight(s.careerCreateHeight)}  ·  ${s.careerCreateWeight} lbs`, cx, sY + 16);
    if (a.identity.nickname) {
      ctx.fillStyle = "#d4af37";
      ctx.fillText(`"${a.identity.nickname}"`, cx, sY + 32);
    }

    // Tattoo dot strip (bottom)
    if (a.tattoos.locations.length > 0) {
      ctx.fillStyle = HAIR_COLORS[a.tattoos.primaryColor] ?? '#222';
      const sx = cx - (a.tattoos.locations.length * 10) / 2;
      a.tattoos.locations.forEach((_, i) => {
        ctx.beginPath(); ctx.arc(sx + i * 10 + 5, y + h - 14, 3, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = "rgba(255,255,255,0.4)"; ctx.font = '9px Arial';
      ctx.fillText("INK", cx, y + h - 26);
    }
  }

  // ── CLICK: Step 3 ─────────────────────────────────────────────────────────
  private _checkCareerCreateStep3(mx: number, my: number) {
    const s = this.state;
    if (!s.careerAppearanceDraft) return;

    // Header BACK
    if (mx > 14 && mx < 94 && my > 12 && my < 40) {
      if (s.careerEditingExisting) { this._cancelAppearanceEdit(); return; }
      s.careerCreateStep = 3; return;
    }

    // Sidebar tabs
    const tabX = 10, tabY0 = 58, tabW = 100, tabH = 38, gap = 4;
    for (let i = 0; i < APPEARANCE_TAB_LABELS.length; i++) {
      const y = tabY0 + i * (tabH + gap);
      if (mx >= tabX && mx <= tabX + tabW && my >= y && my <= y + tabH) {
        s.careerAppearanceTab = APPEARANCE_TAB_LABELS[i]!.key;
        return;
      }
    }

    // Editor rows
    const epX = 120, epY = 58, epW = 420, epH = 400;
    const ctls = this._buildAppearanceCtls();
    const rowH = 28, rowW = epW - 20;
    let rowY = epY + 38;
    for (const c of ctls) {
      if (rowY + rowH > epY + epH - 4) break;
      const hit = this._hitAppRow(mx, my, epX + 10, rowY, rowW);
      if (hit === 'left')  { c.cycle(-1); return; }
      if (hit === 'right') { c.cycle( 1); return; }
      rowY += rowH;
    }

    // Footer buttons
    const fY = CH - 50;
    if (s.careerEditingExisting) {
      // Cancel
      if (mx > 18 && mx < 168 && my > fY && my < fY + 38) {
        this._cancelAppearanceEdit(); return;
      }
      // Edit Biography
      if (mx > CW - 420 && mx < CW - 260 && my > fY && my < fY + 38) {
        s.careerCreateStep = 5; return;
      }
      // Save Changes
      if (mx > CW - 248 && mx < CW - 18 && my > fY && my < fY + 38) {
        this._commitAppearanceEdit(); return;
      }
    } else {
      // BACK
      if (mx > 18 && mx < 168 && my > fY && my < fY + 38) {
        s.careerCreateStep = 3; return;
      }
      // NEXT BIO
      if (mx > CW - 268 && mx < CW - 18 && my > fY && my < fY + 38) {
        s.careerCreateStep = 5;
        return;
      }
    }
  }

  // ── STEP 4: Biography ─────────────────────────────────────────────────────
  private _rCareerCreateStep4() {
    const ctx = this.ctx, s = this.state, cx = CW / 2;
    if (!s.careerBiographyDraft) {
      const team = TEAMS[s.careerCreateTeamIdx]!;
      s.careerBiographyDraft = defaultBiography(team.abbr);
      return;
    }
    const editing = s.careerEditingExisting;
    this._rWizardHeader('BUILD YOUR PLAYER', editing ? 'EDITING BIOGRAPHY' : 'STEP 6 OF 6  ·  BIOGRAPHY');
    if (!editing) this._rWizardDots(5);

    // Editor pane (centered)
    const epW = 580, epH = 380, epX = (CW - epW) / 2, epY = 60;
    ctx.fillStyle = "rgba(20,30,55,0.45)";
    ctx.beginPath(); ctx.roundRect(epX, epY, epW, epH, 8); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.10)"; ctx.lineWidth = 1; ctx.stroke();

    ctx.fillStyle = "#d4af37"; ctx.font = 'bold 16px "Arial Black"'; ctx.textAlign = 'left';
    ctx.fillText('BIOGRAPHY  ·  who is this player?', epX + 14, epY + 24);

    const ctls = this._buildBiographyCtls();
    const rowH = 36, rowW = epW - 28;
    let rowY = epY + 40;
    for (const c of ctls) {
      if (rowY + rowH > epY + epH - 8) break;
      this._drawAppRow(epX + 14, rowY, rowW, c.label, c.value);
      rowY += rowH;
    }

    // Footer
    const fY = CH - 50;
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath(); ctx.roundRect(18, fY, 180, 38, 6); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.font = 'bold 13px "Arial Black"';
    ctx.textAlign = 'center'; ctx.fillText("◄ APPEARANCE", 108, fY + 25);

    if (editing) {
      ctx.fillStyle = "#1e8c42";
      ctx.beginPath(); ctx.roundRect(CW - 248, fY, 230, 38, 6); ctx.fill();
      ctx.strokeStyle = "#40e060"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = 'bold 14px "Arial Black"';
      ctx.textAlign = 'center'; ctx.fillText("✓ SAVE CHANGES", CW - 133, fY + 25);
    } else {
      ctx.fillStyle = "#1e8c42";
      ctx.beginPath(); ctx.roundRect(CW - 268, fY, 250, 38, 6); ctx.fill();
      ctx.strokeStyle = "#40e060"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = 'bold 14px "Arial Black"';
      ctx.textAlign = 'center';
      const lbl = s.careerCreateTwoWay
        ? `⚡ CREATE TWO-WAY (${s.careerCreatePos}/${s.careerCreatePos2})`
        : `✓ CREATE ${(s.careerCreateName.trim() || 'PLAYER').toUpperCase()}`;
      ctx.fillText(lbl, CW - 143, fY + 25);
    }
    void cx;
  }

  // ── CLICK: Step 4 ─────────────────────────────────────────────────────────
  private _checkCareerCreateStep4(mx: number, my: number) {
    const s = this.state;
    if (!s.careerBiographyDraft) return;

    // Header BACK — always returns to Appearance (in edit mode, use footer CANCEL to abort)
    if (mx > 14 && mx < 94 && my > 12 && my < 40) {
      s.careerCreateStep = 4; return;
    }

    // Editor rows
    const epW = 580, epH = 380, epX = (CW - epW) / 2, epY = 60;
    const ctls = this._buildBiographyCtls();
    const rowH = 36, rowW = epW - 28;
    let rowY = epY + 40;
    for (const c of ctls) {
      if (rowY + rowH > epY + epH - 8) break;
      const hit = this._hitAppRow(mx, my, epX + 14, rowY, rowW);
      if (hit === 'left')  { c.cycle(-1); return; }
      if (hit === 'right') { c.cycle( 1); return; }
      rowY += rowH;
    }

    // Footer
    const fY = CH - 50;
    // BACK to APPEARANCE
    if (mx > 18 && mx < 198 && my > fY && my < fY + 38) {
      s.careerCreateStep = 4; return;
    }
    if (s.careerEditingExisting) {
      if (mx > CW - 248 && mx < CW - 18 && my > fY && my < fY + 38) {
        this._commitAppearanceEdit(); return;
      }
    } else {
      // CREATE PLAYER
      if (mx > CW - 268 && mx < CW - 18 && my > fY && my < fY + 38) {
        this._finalizeCareerCreate();
        return;
      }
    }
  }

  // ── Helpers: commit / cancel / finalize ──────────────────────────────────
  private _finalizeCareerCreate() {
    const s = this.state;
    if (s.careerCreateName.trim().length < 2) return;
    const team = TEAMS[s.careerCreateTeamIdx]!;
    const opts: CreateCareerOpts = {
      height: s.careerCreateHeight,
      weight: s.careerCreateWeight,
      isTwoWay: s.careerCreateTwoWay,
      position2: s.careerCreateTwoWay ? s.careerCreatePos2 : undefined,
      archetype2: s.careerCreateTwoWay ? s.careerCreateArch2 : undefined,
      appearance: s.careerAppearanceDraft ?? undefined,
      biography: s.careerBiographyDraft ?? undefined,
      jerseyNumber: s.careerAppearanceDraft?.identity.jerseyNumber,
      firstName: s.careerCreateFirstName.trim() || undefined,
      lastName:  s.careerCreateLastName.trim()  || undefined,
      nickname:  s.careerCreateNickname.trim()  || undefined,
      pronunciation: s.careerCreatePronunciation.trim() || undefined,
      dna: s.careerDNADraft ?? undefined,
    };
    const newSlot = createCareerSlot(
      this._careerActiveSlotIdx + 1,
      s.careerCreateName.trim(),
      s.careerCreatePos,
      s.careerCreateArch,
      team.abbr,
      opts,
    );
    this._careerSlots = writeCareerSlot(this._careerActiveSlotIdx, newSlot);
    s.activeCareer = newSlot;
    s.careerCreateStep = 0;
    s.careerAppearanceDraft = null;
    s.careerBiographyDraft  = null;
    s.careerEditingExisting = false;
    s.phase = "career_home";
  }

  private _commitAppearanceEdit() {
    const s = this.state;
    if (!s.activeCareer) return;
    if (s.careerAppearanceDraft) {
      // Sync derived fields back to the slot
      s.activeCareer.appearance = cloneAppearance(s.careerAppearanceDraft);
    }
    if (s.careerBiographyDraft) {
      s.activeCareer.biography = cloneBiography(s.careerBiographyDraft);
    }
    s.activeCareer.version = 2;
    s.activeCareer.lastPlayed = new Date().toISOString();
    this._careerSlots = writeCareerSlot(this._careerActiveSlotIdx, s.activeCareer);
    s.careerAppearanceDraft = null;
    s.careerBiographyDraft  = null;
    s.careerEditingExisting = false;
    s.careerCreateStep = 0;
    s.phase = "career_home";
  }

  private _cancelAppearanceEdit() {
    const s = this.state;
    s.careerAppearanceDraft = null;
    s.careerBiographyDraft  = null;
    s.careerEditingExisting = false;
    s.careerCreateStep = 0;
    s.phase = "career_home";
  }

  // ── RENDER: Career Home (dashboard) ─────────────────────────────────────
  private rCareerHome() {
    const ctx = this.ctx, s = this.state;
    const career = s.activeCareer;
    if (!career) { s.phase = "career_hub"; return; }
    const cx = CW / 2;

    const tm = TEAMS.find(t => t.abbr === career.teamAbbr);
    const primary   = tm?.primary   ?? "#1a2840";
    const secondary = tm?.secondary ?? "#d4af37";
    const textClr   = tm?.textColor ?? "#ffffff";

    // Background
    const bg = ctx.createLinearGradient(0, 0, 0, CH);
    bg.addColorStop(0, "#050a14"); bg.addColorStop(1, "#0a1520");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, CW, CH);

    // Team-colored header band
    ctx.fillStyle = primary; ctx.fillRect(0, 0, CW, 66);
    ctx.fillStyle = secondary; ctx.fillRect(0, 62, CW, 4);

    // ◄ HUB button
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath(); ctx.roundRect(12, 14, 80, 28, 4); ctx.fill();
    ctx.fillStyle = textClr; ctx.font = 'bold 11px Arial'; ctx.textAlign = "left";
    ctx.fillText("◄ HUB", 24, 32);

    // Player name + descriptor
    ctx.fillStyle = textClr; ctx.font = 'bold 24px "Arial Black"'; ctx.textAlign = "left";
    ctx.fillText(career.playerName, 108, 42);
    ctx.fillStyle = "rgba(255,255,255,0.68)"; ctx.font = "bold 11px Arial";
    ctx.fillText(`${career.position}  ·  ${career.archetype}  ·  ${career.teamCity}  ·  ${career.season} Season`, 108, 60);

    // OVR badge (top-right)
    const ovrClr = career.ovr >= 90 ? "#ffd700" : career.ovr >= 80 ? "#40e060" : "#88aaff";
    ctx.fillStyle = secondary;
    ctx.beginPath(); ctx.roundRect(CW - 96, 8, 80, 52, 8); ctx.fill();
    ctx.fillStyle = primary; ctx.font = 'bold 30px "Arial Black"'; ctx.textAlign = "center";
    ctx.fillText(String(career.ovr), CW - 56, 46);
    ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.font = 'bold 8px "Arial Black"';
    ctx.fillText("OVERALL", CW - 56, 56);

    // ── XP / Progression card ────────────────────────────────────────────────
    const c1X = 14, c1Y = 74, c1W = 280, c1H = 106;
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.beginPath(); ctx.roundRect(c1X, c1Y, c1W, c1H, 8); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.08)"; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = "#d4af37"; ctx.font = 'bold 10px "Arial Black"'; ctx.textAlign = "left";
    ctx.fillText("PROGRESSION", c1X + 12, c1Y + 18);
    ctx.fillStyle = ovrClr; ctx.font = 'bold 22px "Arial Black"';
    ctx.fillText(`OVR  ${career.ovr}`, c1X + 12, c1Y + 44);
    ctx.fillStyle = "#fff"; ctx.font = "11px Arial";
    ctx.fillText(`${career.xp.toLocaleString()} / ${career.xpToNext.toLocaleString()} XP`, c1X + 12, c1Y + 60);
    const barW = c1W - 24;
    ctx.fillStyle = "rgba(255,255,255,0.10)"; ctx.fillRect(c1X + 12, c1Y + 68, barW, 10);
    ctx.fillStyle = ovrClr;
    ctx.fillRect(c1X + 12, c1Y + 68, Math.round(barW * career.xp / Math.max(1, career.xpToNext)), 10);
    ctx.fillStyle = "rgba(255,255,255,0.36)"; ctx.font = "10px Arial";
    ctx.fillText(`Level: ${career.level}`, c1X + 12, c1Y + 94);

    // ── Season stats card ────────────────────────────────────────────────────
    const c2X = c1X + c1W + 12, c2Y = c1Y, c2W = CW - c2X - 14, c2H = c1H;
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.beginPath(); ctx.roundRect(c2X, c2Y, c2W, c2H, 8); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.08)"; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = "#d4af37"; ctx.font = 'bold 10px "Arial Black"'; ctx.textAlign = "left";
    ctx.fillText("SEASON STATS", c2X + 12, c2Y + 18);
    const latestStat = career.seasonStats[career.seasonStats.length - 1] ?? null;
    const statPairs = statDisplayForPos(career.position, latestStat);
    statPairs.forEach(([lbl, val], i) => {
      const sX = c2X + 12 + i * Math.floor((c2W - 24) / 4), sY = c2Y + 34;
      const sw = Math.floor((c2W - 24) / 4);
      ctx.fillStyle = "#fff"; ctx.font = "bold 22px Arial"; ctx.textAlign = "center";
      ctx.fillText(val, sX + sw / 2, sY + 22);
      ctx.fillStyle = "rgba(255,255,255,0.42)"; ctx.font = "9px Arial";
      ctx.fillText(lbl, sX + sw / 2, sY + 36);
    });
    if (!latestStat) {
      ctx.fillStyle = "rgba(255,255,255,0.24)"; ctx.font = "11px italic Arial";
      ctx.textAlign = "center";
      ctx.fillText("No games played yet — hit the field!", c2X + c2W / 2, c2Y + c2H / 2 + 6);
    }

    // ── Awards card ──────────────────────────────────────────────────────────
    const c3X = 14, c3Y = c1Y + c1H + 12, c3W = 280, c3H = 80;
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.beginPath(); ctx.roundRect(c3X, c3Y, c3W, c3H, 8); ctx.fill();
    ctx.strokeStyle = "rgba(212,175,55,0.12)"; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = "#d4af37"; ctx.font = 'bold 10px "Arial Black"'; ctx.textAlign = "left";
    ctx.fillText("AWARDS", c3X + 12, c3Y + 18);
    if (career.awards.length === 0) {
      ctx.fillStyle = "rgba(255,255,255,0.24)"; ctx.font = "11px italic Arial";
      ctx.fillText("No awards yet — make your mark.", c3X + 12, c3Y + 48);
    } else {
      career.awards.slice(0, 3).forEach((a, i) => {
        ctx.fillStyle = "#ffd700"; ctx.font = "11px Arial";
        ctx.fillText(`★  ${a}`, c3X + 12, c3Y + 36 + i * 16);
      });
    }

    // ── Team history card ────────────────────────────────────────────────────
    const c4X = c3X + c3W + 12, c4Y = c3Y, c4W = CW - c4X - 14, c4H = c3H;
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.beginPath(); ctx.roundRect(c4X, c4Y, c4W, c4H, 8); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.08)"; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = "#d4af37"; ctx.font = 'bold 10px "Arial Black"'; ctx.textAlign = "left";
    ctx.fillText("TEAM HISTORY", c4X + 12, c4Y + 18);
    career.teamHistory.slice(-4).reverse().forEach((h, i) => {
      ctx.fillStyle = i === 0 ? "#fff" : "rgba(255,255,255,0.48)";
      ctx.font = i === 0 ? "bold 11px Arial" : "11px Arial";
      ctx.fillText(`${h.season}  ${h.city}`, c4X + 12, c4Y + 36 + i * 15);
    });

    // ── Action buttons ────────────────────────────────────────────────────────
    const btnY2 = c3Y + c3H + 14;
    const btns = [
      { label: "▶  PLAY NEXT GAME", bg: "#1a4099",                                fg: "#fff",                        w: 200 },
      { label: "🏋  PRACTICE",       bg: "#0d3320",                                fg: "#44ff88",                     w: 130 },
      { label: "✎  EDIT LOOK",      bg: "rgba(110,80,160,0.32)",                  fg: "#d4afff",                     w: 140 },
      { label: "◄  HUB",            bg: "rgba(255,255,255,0.08)",                 fg: "rgba(255,255,255,0.72)",      w: 110 },
    ];
    let bX = 14;
    btns.forEach(b => {
      ctx.fillStyle = b.bg; ctx.beginPath(); ctx.roundRect(bX, btnY2, b.w, 42, 8); ctx.fill();
      // Practice button: green border
      if (b.label.includes('PRACTICE')) {
        ctx.strokeStyle = '#33cc66'; ctx.lineWidth = 1.5; ctx.stroke();
      }
      ctx.fillStyle = b.fg; ctx.font = 'bold 13px "Arial Black"'; ctx.textAlign = "center";
      ctx.fillText(b.label, bX + b.w / 2, btnY2 + 27);
      bX += b.w + 12;
    });

    // Practice count badge
    if ((career.practiceCount ?? 0) > 0) {
      ctx.fillStyle = 'rgba(68,255,136,0.18)';
      ctx.font = '9px Arial'; ctx.textAlign = 'left';
      ctx.fillText(`${career.practiceCount} session${career.practiceCount === 1 ? '' : 's'} completed`, 14 + 220 + 12, btnY2 + 56);
    }

    ctx.fillStyle = "rgba(255,255,255,0.20)"; ctx.font = "10px Arial"; ctx.textAlign = "center";
    ctx.fillText("Phase 2 will add weekly schedule, training camp, contract negotiations, attribute upgrades, and draft integration", cx, CH - 8);
  }

  // ── CLICK: Career Hub ─────────────────────────────────────────────────────
  private checkCareerHubClick(mx: number, my: number) {
    // BACK
    if (mx > 14 && mx < 102 && my > 12 && my < 40) {
      this.state.phase = "main_menu"; return;
    }
    // Slot cards
    const slotW = 290, slotH = 130, gX = 15, gY = 12;
    const gridW = 3 * slotW + 2 * gX;
    const startX = (CW - gridW) / 2;
    const startY = 62;
    for (let i = 0; i < CAREER_SLOT_COUNT; i++) {
      const col = i % 3, row = Math.floor(i / 3);
      const sx = startX + col * (slotW + gX);
      const sy = startY + row * (slotH + gY);
      if (mx > sx && mx < sx + slotW && my > sy && my < sy + slotH) {
        this._careerActiveSlotIdx = i;
        this.state.phase = "career_slot_menu";
        return;
      }
    }
  }

  // ── CLICK: Career Slot Menu ───────────────────────────────────────────────
  private checkCareerSlotMenuClick(mx: number, my: number) {
    const idx = this._careerActiveSlotIdx;
    const slot = this._careerSlots[idx] ?? null;
    const mW = 400, mH = slot ? 296 : 210;
    const mX = CW / 2 - mW / 2, mY = CH / 2 - mH / 2;

    if (slot) {
      // CONTINUE — by = mY + 118
      if (mx > mX + 28 && mx < mX + mW - 28 && my > mY + 118 && my < mY + 160) {
        this.state.activeCareer = slot;
        this.state.phase = "career_home"; return;
      }
      // DELETE — by = mY + 172
      if (mx > mX + 28 && mx < mX + mW - 28 && my > mY + 172 && my < mY + 214) {
        this._careerSlots = eraseCareerSlot(idx);
        this.state.phase = "career_hub"; return;
      }
      // CANCEL — by = mY + 226
      if (mx > mX + 28 && mx < mX + mW - 28 && my > mY + 226 && my < mY + 268) {
        this.state.phase = "career_hub"; return;
      }
    } else {
      // CREATE — by = mY + 80
      if (mx > mX + 28 && mx < mX + mW - 28 && my > mY + 80 && my < mY + 122) {
        this.state.careerCreateName = '';
        this.state.careerCreatePos = 'QB';
        this.state.careerCreateArch = CAREER_ARCHETYPES['QB']![0]!;
        this.state.careerCreateTeamIdx = this.state.favoriteTeamIdx;
        this.state.careerCreateStep = 0;
        this.state.careerCreatePosGroup = 'offense';
        // Reset Gridiron DNA wizard state for a fresh build
        this.state.careerDNADraft = null;
        this.state.careerDNAPresetIdx = 0;
        this.state.careerDNATab = 'presets';
        const _qbLimits = POSITION_BODY_LIMITS['QB']!;
        this.state.careerCreateHeight = _qbLimits.defH;
        this.state.careerCreateWeight = _qbLimits.defW;
        this.state.careerCreateTwoWay = false;
        this.state.careerCreatePos2 = 'CB';
        this.state.careerCreateArch2 = CAREER_ARCHETYPES['CB']![0]!;
        // Reset Phase 2 drafts so they're built fresh from STEP 3
        this.state.careerAppearanceDraft = null;
        this.state.careerBiographyDraft  = null;
        this.state.careerEditingExisting = false;
        this.state.careerEditingField    = '';
        this.state.careerAppearanceTab   = 'identity';
        this.state.phase = "career_create"; return;
      }
      // CANCEL — by = mY + 138
      if (mx > mX + 28 && mx < mX + mW - 28 && my > mY + 138 && my < mY + 180) {
        this.state.phase = "career_hub"; return;
      }
    }
    // Click outside modal → close
    if (mx < mX || mx > mX + mW || my < mY || my > mY + mH) {
      this.state.phase = "career_hub";
    }
  }

  // ── (old click handler removed — see wizard above) ──────────────────────
  private _deadOldCareerCreateClick_unused(_mx: number, _my: number) {
    // no-op — replaced by _checkCareerCreateStep0/1/2
  }

  // ── CLICK: Career Home ────────────────────────────────────────────────────
  private checkCareerHomeClick(mx: number, my: number) {
    const s = this.state;
    const career = s.activeCareer;
    if (!career) { s.phase = "career_hub"; return; }

    const c1H = 106, c3H = 80;
    const c3Y = 74 + c1H + 12;
    const btnY2 = c3Y + c3H + 14;

    // ◄ HUB button
    if (mx > 12 && mx < 92 && my > 14 && my < 42) {
      s.phase = "career_hub"; return;
    }

    // PLAY NEXT GAME  (x=14, w=200)
    if (mx > 14 && mx < 214 && my > btnY2 && my < btnY2 + 42) {
      const teamIdx = TEAMS.findIndex(t => t.abbr === career.teamAbbr);
      if (teamIdx >= 0) {
        s.selectedTeam1 = teamIdx;
        s.selectedTeam2 = (teamIdx + 8) % TEAMS.length;
        s.homeTeam = TEAMS[teamIdx]!;
        s.awayTeam = TEAMS[s.selectedTeam2]!;
      }
      s.controlledTeam = "home";
      s.phase = "match_prep";
      return;
    }

    // PLAY NEXT GAME width updated to 200, so PRACTICE shifts to x=226
    // PRACTICE  (x=226, w=130)
    if (mx > 226 && mx < 356 && my > btnY2 && my < btnY2 + 42) {
      const teamIdx = TEAMS.findIndex(t => t.abbr === career.teamAbbr);
      if (teamIdx >= 0) {
        s.selectedTeam1 = teamIdx;
        s.selectedTeam2 = (teamIdx + 8) % TEAMS.length;
        s.homeTeam = TEAMS[teamIdx]!;
        s.awayTeam = TEAMS[s.selectedTeam2]!;
      }
      s.phase = "practice_setup";
      return;
    }

    // EDIT LOOK  (x=368, w=140) — re-open appearance editor in edit mode
    if (mx > 368 && mx < 508 && my > btnY2 && my < btnY2 + 42) {
      const apr = career.appearance ?? defaultAppearance(career.position, career.playerName);
      const bio = career.biography  ?? defaultBiography(career.teamAbbr);
      s.careerAppearanceDraft = cloneAppearance(apr);
      s.careerBiographyDraft  = cloneBiography(bio);
      s.careerEditingExisting = true;
      s.careerAppearanceTab   = 'identity';
      s.careerEditingField    = '';
      // Mirror creation-time fields so the editor's "preview" panel works
      s.careerCreateName    = career.playerName;
      s.careerCreatePos     = career.position;
      s.careerCreateArch    = career.archetype;
      s.careerCreateHeight  = career.height ?? POSITION_BODY_LIMITS[career.position]?.defH ?? 73;
      s.careerCreateWeight  = career.weight ?? POSITION_BODY_LIMITS[career.position]?.defW ?? 215;
      s.careerCreateTeamIdx = Math.max(0, TEAMS.findIndex(t => t.abbr === career.teamAbbr));
      s.careerCreateStep    = 4;
      s.phase = "career_create";
      return;
    }

    // HUB  (x=520, w=110)
    if (mx > 520 && mx < 630 && my > btnY2 && my < btnY2 + 42) {
      s.phase = "career_hub"; return;
    }
  }

  // ─── PRACTICE EVALUATION SYSTEM ──────────────────────────────────────────
  // Computes XP, grades, attribute gains, and habit detection after a
  // career practice session. Persists changes and sets practice_eval phase.
  private evalPracticeSession(): void {
    const s = this.state;
    const career = s.activeCareer;
    if (!career) return;

    const pos = career.position; // QB | RB | WR | TE | DE | LB | CB | S
    const drillType = s.practiceDrill;

    // Drill XP multiplier
    const drillMult =
      drillType === '2min'          ? 1.6 :
      drillType === 'situational'   ? 1.5 :
      drillType === 'redzone'       ? 1.4 :
      drillType === 'lab'           ? 1.3 :
      drillType === 'special_teams' ? 1.2 : 1.0;

    // Difficulty XP multiplier
    const diffMult =
      s.difficulty === 'Rookie'       ? 0.6  :
      s.difficulty === 'Pro'          ? 0.85 :
      s.difficulty === 'All-Star'     ? 1.0  :
      s.difficulty === 'Champion'     ? 1.3  : 1.6;

    // Drill display name
    const drillLabel: Record<string, string> = {
      scrimmage: 'Full Scrimmage', '2min': '2-Minute Drill',
      situational: 'Situational Play', lab: 'Playbook Lab',
      redzone: 'Red Zone Drill', special_teams: 'Special Teams',
    };
    const drillName = drillLabel[drillType] ?? 'Practice';

    // Pull stats from the controlled team
    const team = s.controlledTeam;
    const teamStats = Object.values(s.gameStats).filter(gs => gs.team === team);

    // ── Performance score 0-100 by position ──────────────────────────────
    let perfScore = 40;
    let habitDetected: { type: 'good' | 'bad'; text: string } | null = null;

    if (pos === 'QB') {
      const qb = teamStats.find(gs => gs.role === 'QB');
      if (qb) {
        const comp = qb.passAtt > 0 ? qb.passComp / qb.passAtt : 0;
        perfScore = clamp(Math.round(comp * 45 + qb.passYds / 30 + qb.passTD * 12 - qb.passInt * 18), 0, 100);
        if (qb.passInt >= 2)
          habitDetected = { type: 'bad',  text: 'Forcing throws into coverage — turnover risk increasing' };
        else if (comp >= 0.70 && qb.passTD >= 2)
          habitDetected = { type: 'good', text: 'Sharp decision-making — throw accuracy improving' };
        else if (qb.rushYds > 60)
          habitDetected = { type: 'good', text: 'Using your legs effectively as an extension of the pass game' };
      }
    } else if (pos === 'RB') {
      const rb = teamStats.find(gs => gs.role === 'RB');
      if (rb) {
        perfScore = clamp(Math.round(rb.rushYds / 4 + rb.rushTD * 20 + rb.rec * 6), 0, 100);
        if (rb.rushYds > 80)
          habitDetected = { type: 'good', text: 'Finding lanes consistently — vision and agility improving' };
      }
    } else if (pos === 'WR' || pos === 'TE') {
      const best = teamStats
        .filter(gs => gs.role === 'WR' || gs.role === 'TE')
        .reduce<PlayerStatLine | null>((b, g) => (!b || g.recYds > b.recYds ? g : b), null);
      if (best) {
        perfScore = clamp(Math.round(best.rec * 18 + best.recYds / 2 + best.recTD * 20), 0, 100);
        if (best.rec >= 5)
          habitDetected = { type: 'good', text: 'Finding soft spots in coverage — route discipline up' };
      }
    } else if (pos === 'DE' || pos === 'LB') {
      const defLines = teamStats.filter(gs => gs.role === 'DL' || gs.role === 'LB');
      const totalTak   = defLines.reduce((a, g) => a + g.tackles, 0);
      const totalSacks = defLines.reduce((a, g) => a + g.sacks,   0);
      perfScore = clamp(Math.round(totalTak * 14 + totalSacks * 22), 0, 100);
      if (totalSacks >= 2)
        habitDetected = { type: 'good', text: 'Getting to the QB — pass rush motor improving' };
    } else { // CB | S
      const dbLines  = teamStats.filter(gs => gs.role === 'CB' || gs.role === 'S');
      const totalInts = dbLines.reduce((a, g) => a + g.ints,    0);
      const totalTak  = dbLines.reduce((a, g) => a + g.tackles, 0);
      perfScore = clamp(40 + Math.round(totalTak * 8 + totalInts * 24), 0, 100);
      if (totalInts >= 1)
        habitDetected = { type: 'good', text: 'Reading the QB pre-snap — coverage instincts sharpening' };
    }

    // ── Grade ─────────────────────────────────────────────────────────────
    const grade =
      perfScore >= 92 ? 'A+' : perfScore >= 80 ? 'A'  : perfScore >= 70 ? 'B+' :
      perfScore >= 60 ? 'B'  : perfScore >= 50 ? 'C'  : perfScore >= 38 ? 'D'  : 'F';

    // ── XP ────────────────────────────────────────────────────────────────
    const xpEarned = Math.round(perfScore * 1.4 * drillMult * diffMult);

    // ── Attribute gains (position-specific, tier-scaled) ──────────────────
    type AttrKey = keyof CareerSaveSlot['attributes'];
    const posGains: Record<string, { key: AttrKey; label: string }[]> = {
      QB: [{ key: 'tha', label: 'THA' }, { key: 'awr', label: 'AWR' }, { key: 'thp', label: 'THP' }],
      RB: [{ key: 'spd', label: 'SPD' }, { key: 'acc', label: 'ACC' }, { key: 'cat', label: 'CAT' }],
      WR: [{ key: 'cat', label: 'CAT' }, { key: 'rte', label: 'RTE' }, { key: 'spd', label: 'SPD' }],
      TE: [{ key: 'cat', label: 'CAT' }, { key: 'rte', label: 'RTE' }, { key: 'str', label: 'STR' }],
      DE: [{ key: 'psr', label: 'PSR' }, { key: 'str', label: 'STR' }, { key: 'awr', label: 'AWR' }],
      LB: [{ key: 'tak', label: 'TAK' }, { key: 'awr', label: 'AWR' }, { key: 'cov', label: 'COV' }],
      CB: [{ key: 'cov', label: 'COV' }, { key: 'spd', label: 'SPD' }, { key: 'awr', label: 'AWR' }],
      S:  [{ key: 'cov', label: 'COV' }, { key: 'awr', label: 'AWR' }, { key: 'tak', label: 'TAK' }],
    };
    const tier = perfScore >= 80 ? 2 : perfScore >= 55 ? 1 : 0;
    const attrGains: { key: string; label: string; delta: number }[] = [];
    if (tier > 0) {
      const attrs = posGains[pos] ?? posGains['QB']!;
      const numGains = tier >= 2 ? 3 : 2;
      for (let i = 0; i < numGains; i++) {
        const attr = attrs[i]; if (!attr) break;
        const delta = (tier >= 2 && i === 0) ? 2 : 1;
        attrGains.push({ key: attr.key, label: attr.label, delta });
        const cur = (career.attributes[attr.key] as number) ?? 70;
        (career.attributes as unknown as Record<string, number>)[attr.key] = Math.min(99, cur + delta);
      }
    }

    // ── XP → career ───────────────────────────────────────────────────────
    career.xp += xpEarned;
    if (career.xp >= career.xpToNext) {
      career.xp -= career.xpToNext;
      career.xpToNext = Math.round(career.xpToNext * 1.35);
    }
    career.ovr = computeCareerOvr(career.attributes);
    career.practiceCount = (career.practiceCount ?? 0) + 1;

    // ── Habit log ─────────────────────────────────────────────────────────
    if (habitDetected) {
      const log = career.habitLog ?? [];
      log.unshift(habitDetected.text);
      career.habitLog = log.slice(0, 5);
    }

    // ── Coach feedback ────────────────────────────────────────────────────
    const coachLines: Record<string, string[]> = {
      'A+': ["Outstanding session. That's how you play on Sundays.", "Elite-level reps. Keep that momentum."],
      'A':  ["Strong showing. Build on this going into the week.", "Good fundamentals. The defense will remember that."],
      'B+': ["Solid work. A couple plays left on the field, but trending up.", "Good energy. Clean up those reads and we're rolling."],
      'B':  ["Decent practice. Need to be sharper when it counts.", "Improving. Don't let the small mistakes become habits."],
      'C':  ["Inconsistent day. You've got the tools — use them.", "We need more when it matters. Refocus."],
      'D':  ["That's not going to cut it on game day. Come in ready tomorrow.", "Tough session. Film study tonight. Come in hungry."],
      'F':  ["We have to talk. That can't happen in a real game.", "You've got to want it more than that."],
    };
    const pool = coachLines[grade] ?? coachLines['C']!;
    const coachFeedback = pool[Math.floor(Math.random() * pool.length)]!;

    // ── Persist ───────────────────────────────────────────────────────────
    writeCareerSlot(career.slotId - 1, career);

    // ── Store result + transition ─────────────────────────────────────────
    s.practiceEvalResult = { grade, score: perfScore, xpEarned, attrGains, habitDetected, coachFeedback, drillName };
    s.phase = 'practice_eval';
    s.phaseTimer = 0;
    s.practiceMode = false;
  }

  // ── PRACTICE EVAL RENDER ─────────────────────────────────────────────────
  private rPracticeEval() {
    const ctx = this.ctx;
    const s   = this.state;
    const ev  = s.practiceEvalResult;
    const career = s.activeCareer;
    if (!ev || !career) { s.phase = 'practice_setup'; return; }

    const cx = CW / 2, cy = CH / 2;
    const team = TEAMS.find(t => t.abbr === career.teamAbbr);
    const primary   = team?.primary   ?? '#1a2840';
    const secondary = team?.secondary ?? '#d4af37';

    // ── Background ─────────────────────────────────────────────────────────
    const bg = ctx.createLinearGradient(0, 0, 0, CH);
    bg.addColorStop(0, '#060d18'); bg.addColorStop(1, '#0b1524');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, CW, CH);

    // Header band
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, CW, 56);
    ctx.fillStyle = secondary;
    ctx.fillRect(0, 52, CW, 4);

    // Title
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px "Courier New",monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PRACTICE COMPLETE', cx, 34);
    ctx.font = '11px "Courier New",monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillText(ev.drillName.toUpperCase(), cx, 50);

    // ── LEFT COLUMN: Grade circle + score ──────────────────────────────────
    const lx = 130, topY = 90;

    // Grade circle
    const gradeColor =
      ev.grade === 'A+' || ev.grade === 'A' ? '#44ff88' :
      ev.grade === 'B+' || ev.grade === 'B' ? '#ffe066' :
      ev.grade === 'C'                       ? '#ffaa33' : '#ff4444';
    ctx.beginPath();
    ctx.arc(lx, topY + 50, 46, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fill();
    ctx.strokeStyle = gradeColor; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = gradeColor;
    ctx.font = `bold ${ev.grade.length > 1 ? '28' : '36'}px "Courier New",monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(ev.grade, lx, topY + 63);

    // Score label
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '10px "Courier New",monospace';
    ctx.fillText(`SCORE: ${ev.score}/100`, lx, topY + 114);

    // Practice count
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.font = '9px "Courier New",monospace';
    ctx.fillText(`SESSION #${career.practiceCount ?? 1}`, lx, topY + 130);

    // ── CENTER COLUMN: XP + attribute gains ────────────────────────────────
    const midX = 380, midY = 76;

    // XP gained
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px "Courier New",monospace';
    ctx.textAlign = 'left';
    ctx.fillText('XP EARNED', midX, midY + 14);
    ctx.fillStyle = secondary;
    ctx.font = 'bold 24px "Courier New",monospace';
    ctx.fillText(`+${ev.xpEarned}`, midX, midY + 44);

    // XP bar
    const barW = 200, barH = 10;
    const xpPct = Math.min(1, career.xp / career.xpToNext);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(midX, midY + 52, barW, barH);
    ctx.fillStyle = secondary;
    ctx.fillRect(midX, midY + 52, Math.round(barW * xpPct), barH);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.font = '8px "Courier New",monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${career.xp} / ${career.xpToNext} XP`, midX + barW, midY + 74);

    // Attribute gains
    const agY = midY + 90;
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = 'bold 10px "Courier New",monospace';
    ctx.textAlign = 'left';
    ctx.fillText('ATTRIBUTE GAINS', midX, agY);

    if (ev.attrGains.length === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.font = '10px "Courier New",monospace';
      ctx.fillText('No gains this session — practice harder!', midX, agY + 20);
    } else {
      for (let i = 0; i < ev.attrGains.length; i++) {
        const g = ev.attrGains[i]!;
        const gy = agY + 18 + i * 24;
        ctx.fillStyle = '#44ff88';
        ctx.font = 'bold 13px "Courier New",monospace';
        ctx.fillText(`▲ +${g.delta}  ${g.label}`, midX, gy);
      }
    }

    // OVR display
    const ovrY = agY + 18 + Math.max(ev.attrGains.length, 1) * 24 + 10;
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(midX, ovrY, barW, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '10px "Courier New",monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`OVERALL RATING:`, midX, ovrY + 16);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px "Courier New",monospace';
    ctx.fillText(`${career.ovr} OVR`, midX + 120, ovrY + 16);

    // ── RIGHT COLUMN: Habit + Coach ────────────────────────────────────────
    const rx = 640, rW = 280;

    // Habit panel
    const hbg = ev.habitDetected?.type === 'good' ? 'rgba(30,80,40,0.6)' :
                ev.habitDetected?.type === 'bad'  ? 'rgba(80,30,30,0.6)' :
                                                    'rgba(20,30,50,0.6)';
    ctx.fillStyle = hbg;
    ctx.fillRect(rx, topY - 16, rW, 84);
    ctx.strokeStyle = ev.habitDetected?.type === 'good' ? '#44ff88' :
                      ev.habitDetected?.type === 'bad'  ? '#ff4444' : 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(rx, topY - 16, rW, 84);

    ctx.fillStyle = ev.habitDetected?.type === 'good' ? '#44ff88' :
                    ev.habitDetected?.type === 'bad'  ? '#ff6666' : '#aaa';
    ctx.font = 'bold 10px "Courier New",monospace';
    ctx.textAlign = 'left';
    const habitTitle = ev.habitDetected
      ? (ev.habitDetected.type === 'good' ? '🟢 GOOD HABIT DETECTED' : '🔴 BAD HABIT DETECTED')
      : '⚪ NO HABIT FLAGGED';
    ctx.fillText(habitTitle, rx + 10, topY + 4);

    if (ev.habitDetected) {
      // Word-wrap habit text into ~35 char lines
      const words = ev.habitDetected.text.split(' ');
      let line = ''; const lines: string[] = [];
      for (const w of words) {
        if ((line + w).length > 36) { lines.push(line.trim()); line = ''; }
        line += w + ' ';
      }
      if (line.trim()) lines.push(line.trim());
      ctx.fillStyle = '#ddd'; ctx.font = '9px "Courier New",monospace';
      lines.forEach((l, i) => ctx.fillText(l, rx + 10, topY + 22 + i * 14));
    }

    // Coach feedback
    const cfY = topY + 80;
    ctx.fillStyle = 'rgba(20,30,60,0.7)';
    ctx.fillRect(rx, cfY, rW, 102);
    ctx.strokeStyle = 'rgba(100,160,255,0.35)'; ctx.lineWidth = 1.5;
    ctx.strokeRect(rx, cfY, rW, 102);

    ctx.fillStyle = 'rgba(100,180,255,0.8)';
    ctx.font = 'bold 10px "Courier New",monospace'; ctx.textAlign = 'left';
    ctx.fillText('👨‍💼 COACH SAYS', rx + 10, cfY + 16);

    // Word-wrap coach text
    const cWords = ev.coachFeedback.split(' ');
    let cLine = ''; const cLines: string[] = [];
    for (const w of cWords) {
      if ((cLine + w).length > 32) { cLines.push(cLine.trim()); cLine = ''; }
      cLine += w + ' ';
    }
    if (cLine.trim()) cLines.push(cLine.trim());
    ctx.fillStyle = '#ccc'; ctx.font = 'italic 10px "Courier New",monospace';
    cLines.forEach((l, i) => ctx.fillText(`"${i === 0 ? '' : ''}${l}`, rx + 10, cfY + 34 + i * 16));

    // Habit history log (last 3)
    const logY = cfY + 112;
    if (career.habitLog && career.habitLog.length > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.font = 'bold 9px "Courier New",monospace';
      ctx.fillText('RECENT HABITS:', rx, logY);
      career.habitLog.slice(0, 3).forEach((h, i) => {
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.font = '8px "Courier New",monospace';
        ctx.fillText(`· ${h.slice(0, 38)}`, rx, logY + 14 + i * 12);
      });
    }

    // ── Buttons ────────────────────────────────────────────────────────────
    const btnY = CH - 52, btnW = 220, btnH = 38;

    // TRAIN AGAIN
    ctx.fillStyle = '#0d2a18';
    ctx.fillRect(cx - btnW - 10, btnY, btnW, btnH);
    ctx.strokeStyle = '#33cc66'; ctx.lineWidth = 2;
    ctx.strokeRect(cx - btnW - 10, btnY, btnW, btnH);
    ctx.fillStyle = '#44ff88';
    ctx.font = 'bold 12px "Courier New",monospace'; ctx.textAlign = 'center';
    ctx.fillText('▶  TRAIN AGAIN', cx - btnW / 2 - 10, btnY + 24);

    // CAREER HOME
    ctx.fillStyle = '#1a1a3a';
    ctx.fillRect(cx + 10, btnY, btnW, btnH);
    ctx.strokeStyle = '#4488ee'; ctx.lineWidth = 2;
    ctx.strokeRect(cx + 10, btnY, btnW, btnH);
    ctx.fillStyle = '#aaccff';
    ctx.font = 'bold 12px "Courier New",monospace';
    ctx.fillText('◀  CAREER HOME', cx + btnW / 2 + 10, btnY + 24);
  }

  // ── PRACTICE EVAL CLICK HANDLER ──────────────────────────────────────────
  private checkPracticeEvalClick(mx: number, my: number) {
    const s = this.state;
    const btnY = CH - 52, btnW = 220, btnH = 38;
    const cx   = CW / 2;

    // TRAIN AGAIN
    if (mx > cx - btnW - 10 && mx < cx - 10 && my > btnY && my < btnY + btnH) {
      s.practiceEvalResult = null;
      s.phase = 'practice_setup';
      return;
    }
    // CAREER HOME
    if (mx > cx + 10 && mx < cx + btnW + 10 && my > btnY && my < btnY + btnH) {
      s.practiceEvalResult = null;
      s.phase = 'career_home';
      return;
    }
  }

  // ═══════════════════════════════════════════════════════════════════════
  //  STAFF IDENTITY SYSTEM — wizard for picking your franchise's HC / OC /
  //  DC / GM / Owner (after role select, before team pick).
  //
  //  Phase chain (custom):
  //    franchise_new_role → franchise_staff_choice → franchise_staff_create
  //                       → franchise_staff_summary → franchise_new_team
  //
  //  Phase chain (existing):
  //    franchise_new_role → franchise_staff_choice → franchise_new_team
  // ═══════════════════════════════════════════════════════════════════════

  // ── Preset name pool (until full text-input keyboard is wired) ─────────
  private readonly _STAFF_NAMES_FIRST = [
    'Bill','Tom','Pete','Andy','John','Mike','Sean','Brian',
    'Kyle','Matt','Doug','Frank','Robert','Marcus','Eric','Aaron',
  ];
  private readonly _STAFF_NAMES_LAST = [
    'Belichick','Carroll','Reid','Shanahan','Harbaugh','Tomlin','McVay','LaFleur',
    'Stefanski','Daboll','Saleh','Vrabel','Pederson','Sirianni','Campbell','McDermott','Pike','Smith','Johnson','Williams','Anderson','Keller','Dungy','Cowher','Gruden','McAfee','Bruns'
  ];
  private _staffNameFirstIdx = 0;
  private _staffNameLastIdx  = 0;

  private _randomStaffName(): string {
    this._staffNameFirstIdx = Math.floor(Math.random() * this._STAFF_NAMES_FIRST.length);
    this._staffNameLastIdx  = Math.floor(Math.random() * this._STAFF_NAMES_LAST.length);
    return `${this._STAFF_NAMES_FIRST[this._staffNameFirstIdx]} ${this._STAFF_NAMES_LAST[this._staffNameLastIdx]}`;
  }

  /** Allowed roles for the wizard given the parent role pick. */
  private _allowedStaffRoles(): StaffRole[] {
    if (this._pendingRole === 'coach') return ['hc','oc','dc'];
    if (this._pendingRole === 'gm')    return ['gm'];
    if (this._pendingRole === 'owner') return ['owner'];
    return ['hc'];
  }

  // ── 1) STAFF CHOICE — Existing vs Create ──────────────────────────────

  private rFranchiseStaffChoice(): void {
    const c = this.ctx; const W = CW;
    this._drawFranchiseBg('STAFF MEMBER', 'Use the team\'s existing staff or create your own?');
    const cards = [
      { id:'existing', icon:'👔', label:'USE EXISTING STAFF',
        desc:'Inherit the real coach/GM tied to the team you choose. Their off + def philosophy is pre-set from the franchise database.',
        color:'#2a5a9a' },
      { id:'create',   icon:'✨', label:'CREATE NEW STAFF MEMBER',
        desc:'Build a custom identity — name, age, background, personality, appearance, philosophy, attributes, and control level.',
        color:'#1a6b3a' },
    ];
    const cw=440, ch=240, gx=20;
    const ox=(W-2*cw-gx)/2;
    cards.forEach((card,i)=>{
      const sx=ox+i*(cw+gx); const sy=110;
      c.fillStyle='rgba(255,255,255,0.05)';
      c.strokeStyle=card.color; c.lineWidth=2;
      c.beginPath(); c.roundRect(sx,sy,cw,ch,10); c.fill(); c.stroke();
      c.font='56px Arial'; c.fillStyle='#fff'; c.textAlign='center';
      c.fillText(card.icon, sx+cw/2, sy+78);
      c.font='bold 18px "Arial Black",sans-serif'; c.fillStyle='#fff';
      c.fillText(card.label, sx+cw/2, sy+118);
      // wrapped description
      c.font='13px Arial'; c.fillStyle='rgba(255,255,255,0.8)';
      const words=card.desc.split(' '); let line=''; let ly=sy+148;
      for (const w of words) {
        const t = line ? line+' '+w : w;
        if (c.measureText(t).width > cw-40) { c.fillText(line, sx+cw/2, ly); line=w; ly+=18; }
        else line=t;
      }
      if (line) c.fillText(line, sx+cw/2, ly);
      // CTA
      c.fillStyle=card.color; c.beginPath();
      c.roundRect(sx+cw/2-80, sy+ch-44, 160, 30, 6); c.fill();
      c.font='bold 13px "Arial Black"'; c.fillStyle='#fff';
      c.fillText(i===0?'CONTINUE →':'BUILD →', sx+cw/2, sy+ch-23);
    });
    c.textAlign='left';
  }

  private checkStaffChoiceClick(mx:number, my:number): void {
    if (this._backHit(mx,my)) { this.state.phase='franchise_new_role'; return; }
    const cw=440, gx=20; const ox=(CW-2*cw-gx)/2; const sy=110, ch=240;
    for (let i=0; i<2; i++) {
      const sx=ox+i*(cw+gx);
      if (mx>sx && mx<sx+cw && my>sy && my<sy+ch) {
        if (i===0) {
          // Existing — build inherited draft from default off/def styles; the
          // actual team-specific philosophy is finalized at team-pick time.
          const role = this._allowedStaffRoles()[0]!;
          this._staffDraft = inheritedStaffDraft(role, 'pro_style', 'hybrid');
          this.state.phase='franchise_new_team'; return;
        } else {
          const role = this._allowedStaffRoles()[0]!;
          this._staffDraft = newStaffDraft(role);
          // Seed firstName/lastName so the new text fields aren't empty on entry,
          // then sync the legacy `name` mirror for any code still reading it.
          this._randomStaffName();
          this._staffDraft.firstName = this._STAFF_NAMES_FIRST[this._staffNameFirstIdx]!;
          this._staffDraft.lastName  = this._STAFF_NAMES_LAST[this._staffNameLastIdx]!;
          this._syncStaffName();
          this._staffWizStep = 0;
          this.clearActiveTextField();
          // Route through preset picker first; user can pick an archetype OR
          // tap "BUILD FROM SCRATCH ▶" to land directly in the wizard.
          this.state.phase='franchise_staff_preset'; return;
        }
      }
    }
  }

  // ── 1.5) PRESET PICKER — 12 archetype cards + Build From Scratch ──────
  //
  // Layout: 4 cols × up to 3 rows of preset cards (210×120 each), each card
  // showing a small 2D pixel-art portrait + label + tagline. Bottom-center
  // pill-button "BUILD FROM SCRATCH ▶" jumps straight into the wizard with
  // the role-default draft (no preset applied). Hit-test rects pushed to
  // `_staffPresetRects` per render so the click handler matches drawn order.

  private _staffPresetRects: { x:number; y:number; w:number; h:number; preset:StaffPreset|null }[] = [];

  /** Returns the unique presets matching any allowed role (deduped by id). */
  private _availablePresets(): StaffPreset[] {
    const allowed = this._allowedStaffRoles();
    const seen = new Set<string>();
    const out: StaffPreset[] = [];
    for (const role of allowed) {
      for (const p of presetsForRole(role)) {
        if (!seen.has(p.id)) { seen.add(p.id); out.push(p); }
      }
    }
    return out.slice(0, 12); // cap to 4×3 grid
  }

  private rFranchiseStaffPreset(): void {
    const c = this.ctx;
    this._drawFranchiseBg(
      'PICK AN ARCHETYPE',
      'Start from a preset (recommended) or build your staff member from scratch.',
    );
    this._staffPresetRects = [];
    const presets = this._availablePresets();
    // 4 cols × up to 3 rows; card 210×120, gap 12
    const COLS = 4, CW_CARD = 210, CH_CARD = 120, GAP = 12;
    const gridW = COLS * CW_CARD + (COLS - 1) * GAP;
    const gridX = (CW - gridW) / 2;
    const gridY = 80;
    for (let i = 0; i < presets.length; i++) {
      const p = presets[i]!;
      const col = i % COLS, row = Math.floor(i / COLS);
      const cx = gridX + col * (CW_CARD + GAP);
      const cy = gridY + row * (CH_CARD + GAP);
      // Card bg
      c.fillStyle = 'rgba(255,255,255,0.04)';
      c.strokeStyle = 'rgba(120,200,160,0.45)';
      c.lineWidth = 1.5;
      c.beginPath(); c.roundRect(cx, cy, CW_CARD, CH_CARD, 8); c.fill(); c.stroke();
      // Portrait (left side, 56×72) — merge overrides over defaults so all
      // required appearance fields are present.
      drawStaffPortrait(c, cx + 10, cy + 24, 56, 72,
        { ...defaultStaffAppearance(), ...p.appearanceOverrides });
      // Label
      c.font = 'bold 13px "Arial Black",sans-serif'; c.fillStyle = '#fff';
      c.textAlign = 'left';
      c.fillText(p.label, cx + 76, cy + 30);
      // Role pills
      c.font = 'bold 9px Arial'; c.fillStyle = 'rgba(120,200,160,0.85)';
      c.fillText(p.roles.map(r => r.toUpperCase()).join(' · '), cx + 76, cy + 46);
      // Blurb (wrapped to ~120px)
      c.font = '11px Arial'; c.fillStyle = 'rgba(255,255,255,0.75)';
      const words = p.blurb.split(' ');
      let line = ''; let ly = cy + 64;
      for (const w of words) {
        const t = line ? line + ' ' + w : w;
        if (c.measureText(t).width > CW_CARD - 86) {
          c.fillText(line, cx + 76, ly); line = w; ly += 14;
        } else line = t;
      }
      if (line) c.fillText(line, cx + 76, ly);
      // CTA hint at bottom
      c.font = 'bold 10px "Arial Black"'; c.fillStyle = 'rgba(126,240,160,0.85)';
      c.fillText('▶ APPLY', cx + 76, cy + CH_CARD - 10);
      this._staffPresetRects.push({ x: cx, y: cy, w: CW_CARD, h: CH_CARD, preset: p });
    }
    // BUILD FROM SCRATCH pill (bottom center)
    const btnW = 260, btnH = 36;
    const bx = (CW - btnW) / 2, by = 484;
    c.fillStyle = 'rgba(60,80,120,0.75)';
    c.strokeStyle = 'rgba(180,200,240,0.6)'; c.lineWidth = 1.5;
    c.beginPath(); c.roundRect(bx, by, btnW, btnH, 18); c.fill(); c.stroke();
    c.font = 'bold 14px "Arial Black"'; c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.fillText('🛠  BUILD FROM SCRATCH  ▶', CW / 2, by + 24);
    c.textAlign = 'left';
    this._staffPresetRects.push({ x: bx, y: by, w: btnW, h: btnH, preset: null });
  }

  private checkStaffPresetClick(mx: number, my: number): void {
    if (this._backHit(mx, my)) { this.state.phase = 'franchise_staff_choice'; return; }
    for (const r of this._staffPresetRects) {
      if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) {
        if (r.preset && this._staffDraft) {
          applyPresetToDraft(this._staffDraft, r.preset);
          this._syncStaffName();
        }
        this._staffWizStep = 0;
        this.clearActiveTextField();
        this.state.phase = 'franchise_staff_create';
        return;
      }
    }
  }

  // ── 2) STAFF CREATE — 5-step wizard ───────────────────────────────────

  /** Draws a label + ◀ value ▶ row. Returns hit-test rects via `_staffRowRects`
   *  populated as a side-effect for the matching click handler. */
  private _staffRowRects: {
    y:number;
    prev:[number,number,number,number];
    next:[number,number,number,number];
    /** When set, the row is a text-input field — clicking `prev` focuses this field. */
    fieldId?: TextFieldId;
  }[] = [];

  /** Draws a clickable text-input box. Caret blinks when this field is focused. */
  private _drawStaffTextField(x:number, y:number, w:number, h:number, label:string, fieldId:TextFieldId): void {
    const c = this.ctx;
    const focused = this.state.activeTextField === fieldId;
    const value = this._readTextField(fieldId);
    // Label
    c.font='bold 10px "Arial Black",sans-serif'; c.fillStyle='rgba(255,255,255,0.55)';
    c.textAlign='left'; c.fillText(label.toUpperCase(), x, y - 2);
    // Field box
    c.fillStyle = focused ? 'rgba(126,240,160,0.10)' : 'rgba(255,255,255,0.06)';
    c.strokeStyle = focused ? 'rgba(126,240,160,0.85)' : 'rgba(255,255,255,0.22)';
    c.lineWidth = focused ? 1.5 : 1;
    c.beginPath(); c.roundRect(x, y, w, h, 5); c.fill(); c.stroke();
    // Value text
    c.font='13px Arial'; c.fillStyle = value ? '#fff' : 'rgba(255,255,255,0.35)';
    c.textAlign='left';
    const display = value || (focused ? '' : 'Tap to type…');
    c.fillText(display, x + 8, y + h/2 + 4);
    // Caret (blinks ~2Hz)
    if (focused) {
      const caretOn = Math.floor(performance.now() / 500) % 2 === 0;
      if (caretOn) {
        const tw = c.measureText(value).width;
        c.fillStyle = '#7ef0a0';
        c.fillRect(x + 8 + tw + 1, y + 6, 2, h - 12);
      }
    }
    this._staffRowRects.push({ y, prev:[x, y, w, h], next:[0,0,0,0], fieldId });
  }

  /** 2-column variant of `_drawStaffRow` — fits a label + ◀ value ▶ inside a column.
   *  Used by Step 1 (Appearance) where 13 rows need to fit in one screen. */
  private _drawStaffRowCol(x:number, y:number, w:number, label:string, value:string): void {
    const c = this.ctx;
    c.font='bold 10px "Arial Black",sans-serif'; c.fillStyle='rgba(255,255,255,0.6)';
    c.textAlign='left'; c.fillText(label.toUpperCase(), x, y+15);
    const vw = 180;
    const vx = x + w - vw - 22;
    c.fillStyle='rgba(255,255,255,0.06)'; c.strokeStyle='rgba(255,255,255,0.18)'; c.lineWidth=1;
    c.beginPath(); c.roundRect(vx, y, vw, 24, 5); c.fill(); c.stroke();
    c.font='bold 12px Arial'; c.fillStyle='#fff'; c.textAlign='center';
    c.fillText(value, vx+vw/2, y+17);
    c.font='bold 14px Arial'; c.fillStyle='rgba(255,255,255,0.85)';
    c.fillText('◀', vx-12, y+17); c.fillText('▶', vx+vw+12, y+17);
    c.textAlign='left';
    this._staffRowRects.push({
      y,
      prev:[vx-22, y, 18, 24],
      next:[vx+vw+4,  y, 18, 24],
    });
  }

  private _drawStaffRow(y:number, label:string, value:string): void {
    const c = this.ctx;
    const lx = 50, rx = CW - 50;
    c.font='12px "Arial Black",sans-serif'; c.fillStyle='rgba(255,255,255,0.65)';
    c.textAlign='left'; c.fillText(label.toUpperCase(), lx, y+14);
    // value pill
    const vw = 240; const vx = (CW - vw) / 2;
    c.fillStyle='rgba(255,255,255,0.06)'; c.strokeStyle='rgba(255,255,255,0.18)'; c.lineWidth=1;
    c.beginPath(); c.roundRect(vx, y, vw, 26, 6); c.fill(); c.stroke();
    c.font='bold 13px Arial'; c.fillStyle='#fff'; c.textAlign='center';
    c.fillText(value, CW/2, y+18);
    // arrows
    c.font='bold 16px Arial'; c.fillStyle='rgba(255,255,255,0.85)';
    c.fillText('◀', vx-18, y+19); c.fillText('▶', vx+vw+18, y+19);
    c.textAlign='left';
    this._staffRowRects.push({
      y,
      prev:[vx-32, y, 28, 26],
      next:[vx+vw+4, y, 28, 26],
    });
  }

  private _drawStaffStepDots(step:number, total:number): void {
    const c = this.ctx;
    const dots = total; const r = 5; const gap = 14;
    const tw = dots*r*2 + (dots-1)*gap;
    const sx = (CW - tw)/2;
    for (let i=0; i<dots; i++) {
      c.fillStyle = i===step ? '#7ef0a0' : 'rgba(255,255,255,0.25)';
      c.beginPath(); c.arc(sx + i*(r*2+gap) + r, 56, r, 0, Math.PI*2); c.fill();
    }
  }

  /** Bottom NEXT / BACK pills. Returns the rects so the click handler can hit-test. */
  private _drawStaffNav(): { back:[number,number,number,number]; next:[number,number,number,number] } {
    const c = this.ctx;
    const by = 492;
    // BACK STEP (or BACK to choice on step 0)
    c.fillStyle='rgba(255,255,255,0.08)'; c.beginPath(); c.roundRect(40, by, 130, 32, 6); c.fill();
    c.strokeStyle='rgba(255,255,255,0.25)'; c.lineWidth=1; c.stroke();
    c.font='bold 13px "Arial Black"'; c.fillStyle='#fff'; c.textAlign='center';
    c.fillText('◀ BACK', 105, by+21);
    // NEXT STEP (or REVIEW on last step)
    const isLast = this._staffWizStep >= 4;
    c.fillStyle = isLast ? 'rgba(126,240,160,0.25)' : 'rgba(100,180,240,0.22)';
    c.beginPath(); c.roundRect(CW-170, by, 130, 32, 6); c.fill();
    c.strokeStyle = isLast ? 'rgba(126,240,160,0.7)' : 'rgba(100,180,240,0.55)';
    c.lineWidth=1.5; c.stroke();
    c.fillStyle = isLast ? '#7ef0a0' : '#9ed0ff';
    c.fillText(isLast ? 'REVIEW →' : 'NEXT →', CW-105, by+21);
    c.textAlign='left';
    return { back:[40,by,130,32], next:[CW-170,by,130,32] };
  }

  private _staffNavRects: { back:[number,number,number,number]; next:[number,number,number,number] } = {
    back:[0,0,0,0], next:[0,0,0,0],
  };

  private rFranchiseStaffCreate(): void {
    const c = this.ctx;
    const d = this._staffDraft; if (!d) { this.state.phase='franchise_staff_choice'; return; }
    const stepTitle = ['IDENTITY','APPEARANCE','PHILOSOPHY','ATTRIBUTES','CONTROL LEVEL'][this._staffWizStep] ?? 'STAFF';
    this._drawFranchiseBg(`STAFF BUILDER · ${stepTitle}`, `Step ${this._staffWizStep+1} of 5 · ${STAFF_ROLE_LABEL[d.role]}`);
    this._drawStaffStepDots(this._staffWizStep, 5);

    this._staffRowRects = [];
    let y = 90;
    const ROW = 38;

    if (this._staffWizStep === 0) {
      // ── Identity ── (Role cycler + 6 text fields + 3 cyclers + Randomize)
      const allowed = this._allowedStaffRoles();
      // Row 0: Role cycler
      y = 78;
      this._drawStaffRow(y, 'Role', STAFF_ROLE_LABEL[d.role]); y += 40;
      // Rows 1-6: 6 text fields in 2x3 grid (First/Last, Display/Nick, Home/Alma)
      const fw = 220, fh = 26;
      const fx1 = (CW - 2*fw - 40) / 2;
      const fx2 = fx1 + fw + 40;
      const ROW_TEXT = 42;
      this._drawStaffTextField(fx1, y, fw, fh, 'First Name',             'staffFirst');   // 1
      this._drawStaffTextField(fx2, y, fw, fh, 'Last Name',              'staffLast');    // 2
      y += ROW_TEXT;
      this._drawStaffTextField(fx1, y, fw, fh, 'Display Name (opt.)',    'staffDisplay'); // 3
      this._drawStaffTextField(fx2, y, fw, fh, 'Nickname (opt.)',        'staffNick');    // 4
      y += ROW_TEXT;
      this._drawStaffTextField(fx1, y, fw, fh, 'Hometown',               'staffHome');    // 5
      this._drawStaffTextField(fx2, y, fw, fh, 'Alma Mater',             'staffAlma');    // 6
      y += ROW_TEXT + 6;
      // Rows 7-9: Age / Background / Personality cyclers
      this._drawStaffRow(y, 'Age', String(d.age)); y += 36;
      this._drawStaffRow(y, 'Background', BACKGROUND_LABEL[d.background]); y += 36;
      this._drawStaffRow(y, 'Personality', PERSONALITY_LABEL[d.personality]); y += 36;
      // Row 10: Randomize button
      c.fillStyle='rgba(120,160,220,0.18)'; c.beginPath(); c.roundRect(CW/2-100, y+4, 200, 26, 6); c.fill();
      c.strokeStyle='rgba(120,160,220,0.5)'; c.stroke();
      c.font='bold 12px "Arial Black"'; c.fillStyle='#9ed0ff'; c.textAlign='center';
      c.fillText('🎲 RANDOMIZE NAME', CW/2, y+22); c.textAlign='left';
      this._staffRowRects.push({ y:y+4, prev:[CW/2-100, y+4, 200, 26], next:[0,0,0,0] });
      // Hint
      c.font='11px Arial'; c.fillStyle='rgba(255,255,255,0.45)'; c.textAlign='center';
      c.fillText(
        allowed.length>1 ? 'Tap a text box to type. Display Name overrides First + Last (e.g. "Coach Pike").'
                         : 'Tap a text box to type your name. Display Name overrides First + Last.',
        CW/2, 478,
      );
      c.textAlign='left';
    }
    else if (this._staffWizStep === 1) {
      // ── Appearance (2-column · 13 rows: 8 base + 5 v3B) ──
      const a = staffAppearanceWithDefaults(d.appearance);
      const colW = 440;
      const lx = 30, rx = CW - 30 - colW;
      const ROW2 = 32;
      let cy = 82;
      // Row helpers paired left/right; index order matches click handler below.
      // Row 0 (L=0): Body Type   | (R=1): Hair Style
      this._drawStaffRowCol(lx, cy, colW, 'Body Type',    BODY_LABEL[a.bodyType]);
      this._drawStaffRowCol(rx, cy, colW, 'Hair Style',   `Style ${a.hairIdx+1}`); cy += ROW2;
      // Row 1 (L=2): Height      | (R=3): Hair Color
      this._drawStaffRowCol(lx, cy, colW, 'Height',       `${Math.floor(a.heightIn/12)}\' ${a.heightIn%12}\"`);
      this._drawStaffRowCol(rx, cy, colW, 'Hair Color',   STAFF_HAIR_COLOR_LABEL[a.hairColor]); cy += ROW2;
      // Row 2 (L=4): Weight      | (R=5): Eye Color
      this._drawStaffRowCol(lx, cy, colW, 'Weight',       `${a.weightLb} lb`);
      this._drawStaffRowCol(rx, cy, colW, 'Eye Color',    STAFF_EYE_COLOR_LABEL[a.eyeColor]); cy += ROW2;
      // Row 3 (L=6): Face        | (R=7): Eyebrow Style
      this._drawStaffRowCol(lx, cy, colW, 'Face',         `Preset ${a.faceIdx+1}`);
      this._drawStaffRowCol(rx, cy, colW, 'Eyebrows',     EYEBROW_LABEL[a.eyebrowStyle]); cy += ROW2;
      // Row 4 (L=8): Skin Tone   | (R=9): Facial Hair
      this._drawStaffRowCol(lx, cy, colW, 'Skin Tone',    `Tone ${a.skinTone+1}`);
      this._drawStaffRowCol(rx, cy, colW, 'Facial Hair',  FACIAL_HAIR_LABEL[a.facialHair]); cy += ROW2;
      // Row 5 (L=10): Clothing   | (R=11): Accessory
      this._drawStaffRowCol(lx, cy, colW, 'Clothing',     CLOTHING_LABEL[a.clothing]);
      this._drawStaffRowCol(rx, cy, colW, 'Accessory',    ACCESSORY_LABEL[a.accessory]); cy += ROW2;
      // Row 6 (L=12): Tattoos    | (R=—)
      this._drawStaffRowCol(lx, cy, colW, 'Tattoos',      TATTOOS_LABEL[a.tattoos]); cy += ROW2;
      // Hint
      c.font='11px Arial'; c.fillStyle='rgba(255,255,255,0.45)'; c.textAlign='center';
      c.fillText('Live portrait below updates as you cycle. 16-bit retro style.', CW/2, 472);
      c.textAlign='left';
      // ── Live 2D pixel-art portrait preview (Step 1 only) ──
      const px = CW/2 - 40, py = 312, pw = 80, pH = 100;
      drawStaffPortrait(c, px, py, pw, pH, d.appearance);
      c.font='bold 9px "Arial Black",sans-serif'; c.fillStyle='rgba(255,255,255,0.55)';
      c.textAlign='center';
      c.fillText('LIVE PREVIEW', CW/2, py - 4);
      c.textAlign='left';
    }
    else if (this._staffWizStep === 2) {
      // ── Philosophy ──
      this._drawStaffRow(y, 'Offensive Style', OFF_PHILO_LABEL[d.philosophy.off]); y += ROW;
      this._drawStaffRow(y, 'Defensive Style', DEF_PHILO_LABEL[d.philosophy.def]); y += ROW;
      this._drawStaffRow(y, 'Team Identity',  IDENTITY_LABEL[d.philosophy.identity]); y += ROW;
      // tip
      c.font='11px Arial'; c.fillStyle='rgba(255,255,255,0.55)'; c.textAlign='center';
      c.fillText('Philosophy biases CPU AI play-calling and franchise sim outcomes.', CW/2, y+30);
      c.textAlign='left';
    }
    else if (this._staffWizStep === 3) {
      // ── Attributes (10) ──
      const attrs = d.attributes;
      const order: (keyof StaffAttributes)[] = [
        'playCallingIQ','adaptability','leadership','playerDevelopment','scoutingAccuracy',
        'draftStrategy','capManagement','riskManagement','lockerRoomControl','mediaHandling',
      ];
      const labels: Record<keyof StaffAttributes,string> = {
        playCallingIQ:'Play-Calling IQ', adaptability:'Adaptability', leadership:'Leadership',
        playerDevelopment:'Player Development', scoutingAccuracy:'Scouting Accuracy',
        draftStrategy:'Draft Strategy', capManagement:'Cap Management',
        riskManagement:'Risk Management', lockerRoomControl:'Locker Room Control',
        mediaHandling:'Media Handling',
      };
      const colW = (CW-100)/2; const startY = 86;
      const ovr = Math.round(order.reduce((s,k)=>s+attrs[k],0)/order.length);
      // OVR badge
      c.font='bold 14px "Arial Black"'; c.fillStyle='#7ef0a0'; c.textAlign='center';
      c.fillText(`OVR  ${ovr}`, CW/2, 80);
      c.textAlign='left';
      this._staffRowRects = [];
      order.forEach((k,i)=>{
        const col = i % 2; const row = Math.floor(i/2);
        const rx = 50 + col*colW; const ry = startY + 24 + row*ROW;
        const v = attrs[k];
        // label
        c.font='11px "Arial Black"'; c.fillStyle='rgba(255,255,255,0.65)';
        c.fillText(labels[k].toUpperCase(), rx, ry+12);
        // bar
        const bw=140, bh=10, bx=rx+colW-bw-72, by=ry+4;
        c.fillStyle='rgba(255,255,255,0.10)'; c.fillRect(bx,by,bw,bh);
        c.fillStyle = v>=85?'#7ef0a0' : v>=70?'#ffd97a' : '#ff8c8c';
        c.fillRect(bx, by, bw*(v/99), bh);
        c.font='bold 13px Arial'; c.fillStyle='#fff'; c.textAlign='right';
        c.fillText(String(v), bx+bw+30, ry+13); c.textAlign='left';
        // ◀ ▶ buttons
        c.font='bold 14px Arial'; c.fillStyle='rgba(255,255,255,0.75)';
        c.fillText('◀', bx-14, ry+14); c.fillText('▶', bx+bw+44, ry+14);
        this._staffRowRects.push({
          y: ry,
          prev:[bx-22, ry, 16, 22],
          next:[bx+bw+38, ry, 16, 22],
        });
      });
      // Reset button
      const ry = startY + 24 + 5*ROW + 8;
      c.fillStyle='rgba(220,140,80,0.22)'; c.beginPath(); c.roundRect(CW/2-110, ry, 220, 28, 6); c.fill();
      c.strokeStyle='rgba(220,140,80,0.55)'; c.stroke();
      c.font='bold 12px "Arial Black"'; c.fillStyle='#ffc999'; c.textAlign='center';
      c.fillText('↻ RESET FROM BACKGROUND PRESET', CW/2, ry+19); c.textAlign='left';
      this._staffRowRects.push({ y:ry, prev:[CW/2-110, ry, 220, 28], next:[0,0,0,0] });
    }
    else if (this._staffWizStep === 4) {
      // ── Control Level ──
      this._drawStaffRow(y, 'Control Level', CONTROL_LABEL[d.controlLevel]); y += ROW + 14;
      // long description per option
      const descMap: Record<ControlLevel,string> = {
        full: 'You make every decision — playcalls, depth chart, free agency, draft, trades, finances.',
        coach_only: 'You manage on-field coaching only. CPU GM handles roster moves and contracts.',
        coordinator_only: 'You make play-calls and tactical decisions. CPU handles HC duties and roster.',
        owner_only: 'You set budgets, hire/fire, manage stadium. CPU handles football operations.',
        sim: 'CPU handles everything; you spectate, view stats, and watch the season unfold.',
      };
      c.font='13px Arial'; c.fillStyle='rgba(255,255,255,0.85)'; c.textAlign='center';
      const words = descMap[d.controlLevel].split(' ');
      let line=''; let ly=y;
      for (const w of words) {
        const t = line ? line+' '+w : w;
        if (c.measureText(t).width > CW-160) { c.fillText(line, CW/2, ly); line=w; ly+=20; }
        else line=t;
      }
      if (line) c.fillText(line, CW/2, ly);
      c.textAlign='left';
    }

    this._staffNavRects = this._drawStaffNav();
  }

  private checkStaffCreateClick(mx:number, my:number): void {
    const d = this._staffDraft; if (!d) { this.state.phase='franchise_staff_choice'; return; }
    if (this._backHit(mx,my)) { this.clearActiveTextField(); this.state.phase='franchise_staff_choice'; return; }
    // Nav
    const inRect = (r:[number,number,number,number]) => mx>r[0]&&mx<r[0]+r[2]&&my>r[1]&&my<r[1]+r[3];
    if (inRect(this._staffNavRects.back)) {
      this.clearActiveTextField();
      if (this._staffWizStep === 0) { this.state.phase='franchise_staff_choice'; return; }
      this._staffWizStep--; return;
    }
    if (inRect(this._staffNavRects.next)) {
      this.clearActiveTextField();
      if (this._staffWizStep < 4) { this._staffWizStep++; return; }
      this.state.phase='franchise_staff_summary'; return;
    }

    // Per-step row hits
    const step = this._staffWizStep;
    const rows = this._staffRowRects;
    let hitAnyRow = false;
    // First pass: detect any row hit so we know whether to clear text-field focus on miss
    for (const r of rows) {
      if (inRect(r.prev) || inRect(r.next)) { hitAnyRow = true; break; }
    }
    if (!hitAnyRow && this.state.activeTextField) {
      // Click outside any field/cycler — blur the active text field (closes mobile keyboard)
      this.clearActiveTextField();
    }
    for (let i=0; i<rows.length; i++) {
      const r = rows[i]!;
      const isPrev = inRect(r.prev); const isNext = inRect(r.next);
      if (!isPrev && !isNext) continue;
      // Text-field row: clicking the field box focuses it for typing
      if (r.fieldId && isPrev) {
        this.setActiveTextField(r.fieldId);
        return;
      }
      const dir: 1|-1 = isNext ? 1 : -1;

      if (step === 0) {
        // New row indices: 0=Role, 1-6=text fields (handled above), 7=Age, 8=Background, 9=Personality, 10=Randomize
        if (i===0) {
          const allowed = this._allowedStaffRoles();
          if (allowed.length > 1) d.role = staffCycle(allowed, d.role, dir);
        } else if (i===7) {
          d.age = Math.max(28, Math.min(72, d.age + dir));
        } else if (i===8) {
          d.background = staffCycle(BACKGROUNDS, d.background, dir);
          d.attributes = buildAttributesFor(d.background, d.personality);
        } else if (i===9) {
          d.personality = staffCycle(PERSONALITIES, d.personality, dir);
          d.attributes = buildAttributesFor(d.background, d.personality);
        } else if (i===10) {
          // Randomize: split preset into firstName/lastName so they appear in the text fields,
          // then clear displayName so the F+L combo wins via _syncStaffName().
          if (isPrev) {
            this._randomStaffName();
            d.firstName = this._STAFF_NAMES_FIRST[this._staffNameFirstIdx]!;
            d.lastName  = this._STAFF_NAMES_LAST[this._staffNameLastIdx]!;
            d.displayName = '';
            this._syncStaffName();
            this.clearActiveTextField();
          }
        }
      }
      else if (step === 1) {
        // v3B layout (left/right per row):
        //   0 BodyType   | 1 HairIdx
        //   2 Height     | 3 HairColor
        //   4 Weight     | 5 EyeColor
        //   6 FaceIdx    | 7 EyebrowStyle
        //   8 SkinTone   | 9 FacialHair
        //  10 Clothing   | 11 Accessory
        //  12 Tattoos    | (no right neighbor)
        const a = d.appearance;
        if (i===0)       a.bodyType    = staffCycle(STAFF_BODY_TYPES, a.bodyType, dir);
        else if (i===1)  a.hairIdx     = (a.hairIdx + dir + 11) % 11;
        else if (i===2)  a.heightIn    = Math.max(60, Math.min(84, a.heightIn + dir));
        else if (i===3)  a.hairColor   = staffCycle(STAFF_HAIR_COLORS, (a.hairColor    ?? 'brown') as StaffHairColor, dir);
        else if (i===4)  a.weightLb    = Math.max(140, Math.min(340, a.weightLb + dir*5));
        else if (i===5)  a.eyeColor    = staffCycle(STAFF_EYE_COLORS,  (a.eyeColor     ?? 'brown') as StaffEyeColor, dir);
        else if (i===6)  a.faceIdx     = (a.faceIdx + dir + 8) % 8;
        else if (i===7)  a.eyebrowStyle= staffCycle(EYEBROW_STYLES,    (a.eyebrowStyle ?? 'natural') as StaffEyebrowStyle, dir);
        else if (i===8)  a.skinTone    = (a.skinTone + dir + 8) % 8;
        else if (i===9)  a.facialHair  = staffCycle(FACIAL_HAIRS,   a.facialHair, dir);
        else if (i===10) a.clothing    = staffCycle(CLOTHING_STYLES, a.clothing, dir);
        else if (i===11) a.accessory   = staffCycle(ACCESSORIES,    (a.accessory    ?? 'none') as StaffAccessory, dir);
        else if (i===12) a.tattoos     = staffCycle(TATTOOS_LEVELS, (a.tattoos      ?? 'none') as StaffTattoosLevel, dir);
      }
      else if (step === 2) {
        if (i===0) d.philosophy.off      = staffCycle(OFF_PHILOSOPHIES, d.philosophy.off, dir);
        else if (i===1) d.philosophy.def      = staffCycle(DEF_PHILOSOPHIES, d.philosophy.def, dir);
        else if (i===2) d.philosophy.identity = staffCycle(IDENTITIES, d.philosophy.identity, dir);
      }
      else if (step === 3) {
        const order: (keyof StaffAttributes)[] = [
          'playCallingIQ','adaptability','leadership','playerDevelopment','scoutingAccuracy',
          'draftStrategy','capManagement','riskManagement','lockerRoomControl','mediaHandling',
        ];
        if (i < 10) {
          const k = order[i]!;
          d.attributes[k] = Math.max(40, Math.min(99, d.attributes[k] + dir));
        } else if (i === 10) {
          // Reset button
          if (isPrev) d.attributes = buildAttributesFor(d.background, d.personality);
        }
      }
      else if (step === 4) {
        if (i===0) d.controlLevel = staffCycle(CONTROL_LEVELS, d.controlLevel, dir);
      }
      return;
    }
  }

  // ── 3) STAFF SUMMARY — review before committing ───────────────────────

  private rFranchiseStaffSummary(): void {
    const c = this.ctx; const W = CW; const d = this._staffDraft;
    if (!d) { this.state.phase='franchise_staff_choice'; return; }
    this._drawFranchiseBg('STAFF SUMMARY', 'Review your identity. CONTINUE locks it in and moves to team selection.');
    // Header band
    c.fillStyle='rgba(255,255,255,0.06)'; c.strokeStyle='rgba(126,240,160,0.55)'; c.lineWidth=1.5;
    c.beginPath(); c.roundRect(40, 70, W-80, 76, 8); c.fill(); c.stroke();
    c.font='40px Arial'; c.fillStyle='#fff'; c.textAlign='left';
    c.fillText(STAFF_ROLE_ICON[d.role], 60, 122);
    c.font='bold 22px "Arial Black",sans-serif'; c.fillStyle='#fff';
    c.fillText(staffDisplayName(d), 120, 102);
    // Sub-line: nickname / hometown / alma mater (if provided) — small grey strip under main name
    const subBits: string[] = [];
    if (d.nickname) subBits.push(`"${d.nickname}"`);
    if (d.hometown) subBits.push(d.hometown);
    if (d.almaMater) subBits.push(d.almaMater);
    if (subBits.length) {
      c.font='11px Arial'; c.fillStyle='rgba(255,255,255,0.55)';
      c.fillText(subBits.join('  ·  '), 120, 156);
    }
    c.font='13px Arial'; c.fillStyle='rgba(126,240,160,0.95)';
    c.fillText(`${STAFF_ROLE_LABEL[d.role]}  ·  Age ${d.age}  ·  ${BACKGROUND_LABEL[d.background]}  ·  ${PERSONALITY_LABEL[d.personality]}`, 120, 124);
    c.font='11px Arial'; c.fillStyle='rgba(255,255,255,0.55)';
    c.fillText(d.isCustom ? 'CUSTOM-BUILT STAFF MEMBER' : 'INHERITED FROM TEAM', 120, 140);

    // Two-column body: Philosophy / Attributes
    const colW = (W-120)/2;
    // Left: Philosophy + Appearance
    let lx=60, ly=170;
    c.font='bold 13px "Arial Black"'; c.fillStyle='#9ed0ff'; c.fillText('PHILOSOPHY', lx, ly); ly+=22;
    c.font='12px Arial'; c.fillStyle='rgba(255,255,255,0.85)';
    c.fillText(`Offense: ${OFF_PHILO_LABEL[d.philosophy.off]}`, lx, ly); ly+=18;
    c.fillText(`Defense: ${DEF_PHILO_LABEL[d.philosophy.def]}`, lx, ly); ly+=18;
    c.fillText(`Identity: ${IDENTITY_LABEL[d.philosophy.identity]}`, lx, ly); ly+=28;
    c.font='bold 13px "Arial Black"'; c.fillStyle='#9ed0ff'; c.fillText('APPEARANCE', lx, ly); ly+=22;
    c.font='12px Arial'; c.fillStyle='rgba(255,255,255,0.85)';
    const a = staffAppearanceWithDefaults(d.appearance);
    c.fillText(`${BODY_LABEL[a.bodyType]} build · ${Math.floor(a.heightIn/12)}'${a.heightIn%12}" · ${a.weightLb} lb`, lx, ly); ly+=18;
    c.fillText(`${STAFF_HAIR_COLOR_LABEL[a.hairColor]} hair · ${STAFF_EYE_COLOR_LABEL[a.eyeColor]} eyes · ${FACIAL_HAIR_LABEL[a.facialHair]}`, lx, ly); ly+=18;
    c.fillText(`${CLOTHING_LABEL[a.clothing]} · ${ACCESSORY_LABEL[a.accessory]} · ${TATTOOS_LABEL[a.tattoos]} tattoos`, lx, ly); ly+=28;
    c.font='bold 13px "Arial Black"'; c.fillStyle='#9ed0ff'; c.fillText('CONTROL LEVEL', lx, ly); ly+=22;
    c.font='12px Arial'; c.fillStyle='rgba(255,255,255,0.85)';
    c.fillText(CONTROL_LABEL[d.controlLevel], lx, ly);

    // Right: 10 attributes mini-bars
    const rx = lx + colW + 20;
    let ry = 170;
    c.font='bold 13px "Arial Black"'; c.fillStyle='#9ed0ff'; c.fillText('ATTRIBUTES', rx, ry); ry+=18;
    const order: (keyof StaffAttributes)[] = [
      'playCallingIQ','adaptability','leadership','playerDevelopment','scoutingAccuracy',
      'draftStrategy','capManagement','riskManagement','lockerRoomControl','mediaHandling',
    ];
    const shortL: Record<keyof StaffAttributes,string> = {
      playCallingIQ:'Play-Call IQ', adaptability:'Adapt', leadership:'Leader',
      playerDevelopment:'Player Dev', scoutingAccuracy:'Scout', draftStrategy:'Draft',
      capManagement:'Cap', riskManagement:'Risk', lockerRoomControl:'Locker', mediaHandling:'Media',
    };
    order.forEach(k=>{
      const v = d.attributes[k];
      c.font='11px Arial'; c.fillStyle='rgba(255,255,255,0.75)'; c.textAlign='left';
      c.fillText(shortL[k], rx, ry+10);
      const bx = rx + 96, bw = 140, bh = 9;
      c.fillStyle='rgba(255,255,255,0.10)'; c.fillRect(bx, ry+2, bw, bh);
      c.fillStyle = v>=85?'#7ef0a0' : v>=70?'#ffd97a' : '#ff8c8c';
      c.fillRect(bx, ry+2, bw*(v/99), bh);
      c.font='bold 11px Arial'; c.fillStyle='#fff'; c.textAlign='right';
      c.fillText(String(v), bx+bw+24, ry+11); c.textAlign='left';
      ry += 18;
    });
    // OVR
    const ovr = Math.round(order.reduce((s,k)=>s+d.attributes[k],0)/order.length);
    c.font='bold 14px "Arial Black"'; c.fillStyle='#7ef0a0'; c.textAlign='right';
    c.fillText(`OVR ${ovr}`, rx + colW - 12, ry+8); c.textAlign='left';

    // Bottom buttons
    const by = 492;
    // EDIT
    c.fillStyle='rgba(255,255,255,0.08)'; c.beginPath(); c.roundRect(40, by, 150, 32, 6); c.fill();
    c.strokeStyle='rgba(255,255,255,0.25)'; c.stroke();
    c.font='bold 13px "Arial Black"'; c.fillStyle='#fff'; c.textAlign='center';
    c.fillText('◀ EDIT', 115, by+21);
    // CONTINUE
    c.fillStyle='rgba(126,240,160,0.28)'; c.beginPath(); c.roundRect(W-210, by, 170, 32, 6); c.fill();
    c.strokeStyle='rgba(126,240,160,0.7)'; c.lineWidth=1.5; c.stroke();
    c.fillStyle='#7ef0a0';
    c.fillText('PICK TEAM →', W-125, by+21);
    c.textAlign='left';
  }

  private checkStaffSummaryClick(mx:number, my:number): void {
    if (this._backHit(mx,my)) { this.state.phase='franchise_staff_create'; return; }
    const by = 492;
    if (mx>40 && mx<190 && my>by && my<by+32) {
      // EDIT — go back to wizard at last step
      this._staffWizStep = 4;
      this.state.phase='franchise_staff_create'; return;
    }
    if (mx>CW-210 && mx<CW-40 && my>by && my<by+32) {
      // CONTINUE — proceed to team selection
      this.state.phase='franchise_new_team'; return;
    }
  }
}

