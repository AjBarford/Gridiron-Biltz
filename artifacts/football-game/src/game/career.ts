// CAREER MODE — Single-Player Career Save System
// ─────────────────────────────────────────────────────────────────────────────
// Phase 1: Hub, save file management, player creation.
// Pure data + functions for a career save system.
// No canvas / React / engine imports — GameEngine drives the UI on top.
// ─────────────────────────────────────────────────────────────────────────────

import { TEAMS } from './teams';
import type { GridironDNA } from './dna';
import { applyDNAToAttributes, normalizeAttrsToOvr, CAREER_START_OVR, defaultDNA } from './dna';
export const CAREER_STORAGE_KEY = 'gridiron_career_v1';
export const CAREER_SLOT_COUNT = 6;

export type CareerLevel = 'High School' | 'College' | 'Big League Football';

// Career position keys — intentionally simplified vs. the full Position union
// so the career UI shows friendly labels (DE not LE/RE, LB not MLB/OLB, S not FS/SS).
export const CAREER_POSITIONS: readonly string[] = ['QB', 'RB', 'WR', 'TE', 'DE', 'LB', 'CB', 'S'];

// ── Archetype tables keyed by career position label ──────────────────────────
export const CAREER_ARCHETYPES: Record<string, string[]> = {
  // Offense
  QB:   ['Gunslinger', 'Scrambler', 'Field General', 'Game Manager'],
  RB:   ['Elusive', 'Power', 'Speed Back', 'Receiving Back'],
  WR:   ['Deep Threat', 'Possession', 'Slot', 'Route Technician'],
  TE:   ['Receiving', 'Blocking', 'Hybrid'],
  OT:   ['Mauler', 'Pass Protector', 'Finesse Blocker'],
  G:    ['Pulling Guard', 'Power Blocker', 'Finesse Blocker'],
  C:    ['Field General', 'Power Center', 'Agile Snapper'],
  // Defense
  DT:   ['Nose Tackle', 'Penetrator', 'Two-Gap Anchor'],
  DE:   ['Pass Rusher', 'Run Stopper', 'Power Rusher'],
  EDGE: ['Speed Rusher', 'Power Rusher', 'Hybrid Rusher'],
  OLB:  ['Pass Coverage', 'Run Stopper', 'Blitzer'],
  MLB:  ['Field General', 'Run Stopper', 'Blitzer'],
  CB:   ['Ball Hawk', 'Hybrid', 'Run Stopper'],
  FS:   ['Deep Safety', 'Box Safety', 'Hybrid'],
  SS:   ['Box Safety', 'Coverage Safety', 'All-Purpose'],
  // Legacy aliases
  LB:   ['Run Stopper', 'Hybrid', 'Ball Hawk'],
  S:    ['Ball Hawk', 'Hybrid', 'Run Stopper'],
  // Special Teams
  K:    ['Power Kicker', 'Precision Kicker'],
  P:    ['Directional Punter', 'Distance Punter'],
};

// ── Phase 2: Cosmetic Shop ────────────────────────────────────────────────────

export interface CosmeticItem {
  id:          string;
  name:        string;
  category:    'visor' | 'gloves' | 'celebration' | 'decal';
  cost:        number;      // 0 = default / free
  description: string;
  color?:      string;      // hex swatch for preview
  emoji?:      string;
}

export const COSMETICS_CATALOG: CosmeticItem[] = [
  // ── Visor ────────────────────────────────────────────────────────────────
  { id: 'visor_clear',   name: 'Clear',         category: 'visor',       cost: 0,   description: 'Standard clear visor',           color: '#ffffff22', emoji: '🪟' },
  { id: 'visor_gold',    name: 'Gold Tint',     category: 'visor',       cost: 80,  description: 'Gold reflective visor',           color: '#ffd70088', emoji: '✨' },
  { id: 'visor_blue',    name: 'Ice Blue',      category: 'visor',       cost: 80,  description: 'Cool blue shield visor',          color: '#44aaff77', emoji: '❄️' },
  { id: 'visor_smoke',   name: 'Smoke',         category: 'visor',       cost: 100, description: 'Dark stealth visor',              color: '#22222299', emoji: '🌑' },
  { id: 'visor_holo',    name: 'Holographic',   category: 'visor',       cost: 220, description: 'Rainbow iridescent finish',       color: '#cc44ff77', emoji: '🌈' },
  // ── Gloves ───────────────────────────────────────────────────────────────
  { id: 'gloves_team',   name: 'Team Colors',   category: 'gloves',      cost: 0,   description: "Your team's signature gloves",   color: '',          emoji: '🧤' },
  { id: 'gloves_black',  name: 'All Black',     category: 'gloves',      cost: 60,  description: 'Stealth matte black gloves',      color: '#1a1a1a',   emoji: '🖤' },
  { id: 'gloves_gold',   name: 'Gold Rush',     category: 'gloves',      cost: 100, description: 'Championship gold gloves',        color: '#ffd700',   emoji: '⚡' },
  { id: 'gloves_chrome', name: 'Chrome',        category: 'gloves',      cost: 160, description: 'Mirror-finish chrome gloves',     color: '#b0c4de',   emoji: '💿' },
  { id: 'gloves_fire',   name: 'Inferno',       category: 'gloves',      cost: 200, description: 'Flame-pattern elite gloves',      color: '#ff4400',   emoji: '🔥' },
  // ── Celebrations ─────────────────────────────────────────────────────────
  { id: 'cel_generic',   name: 'Standard',      category: 'celebration', cost: 0,   description: 'Default end zone gesture',        emoji: '🙌' },
  { id: 'cel_spike',     name: 'Ball Spike',    category: 'celebration', cost: 80,  description: 'Spike it hard — crowd erupts',    emoji: '⬇️' },
  { id: 'cel_rakai',     name: 'Rakai Dance',   category: 'celebration', cost: 120, description: "J. Dart's signature move",         emoji: '🕺' },
  { id: 'cel_backflip',  name: 'Backflip Surf', category: 'celebration', cost: 120, description: "Skattebo's acrobatic flip",        emoji: '🤸' },
  { id: 'cel_zombie',    name: 'Zombieland',    category: 'celebration', cost: 160, description: 'Full team zombie walk',            emoji: '🧟' },
  // ── Helmet Decals ─────────────────────────────────────────────────────────
  { id: 'decal_none',    name: 'None',          category: 'decal',       cost: 0,   description: 'Clean helmet, no decal',          emoji: '⚪' },
  { id: 'decal_star',    name: '★ Gold Star',   category: 'decal',       cost: 70,  description: 'Classic gold star award decal',   color: '#ffd700', emoji: '⭐' },
  { id: 'decal_diamond', name: '◈ Diamond',     category: 'decal',       cost: 110, description: 'Diamond elite achievement',        color: '#88eeff', emoji: '💎' },
  { id: 'decal_flame',   name: '🔥 Flame',      category: 'decal',       cost: 130, description: 'Fire decal for playmakers',        color: '#ff6600', emoji: '🔥' },
  { id: 'decal_crown',   name: '♛ Crown',       category: 'decal',       cost: 210, description: 'Crown for true legends only',      color: '#ffd700', emoji: '👑' },
];

/** Default equipped cosmetic ID per category (free / always-unlocked). */
export const COSMETIC_DEFAULTS: Record<CosmeticItem['category'], string> = {
  visor:       'visor_clear',
  gloves:      'gloves_team',
  celebration: 'cel_generic',
  decal:       'decal_none',
};

// ── Grouped position lists (Phase 2 creation wizard) ─────────────────────────
export const CAREER_POSITION_GROUPS: Record<'offense' | 'defense' | 'special', string[]> = {
  offense: ['QB', 'RB', 'WR', 'TE', 'OT', 'G', 'C'],
  defense: ['DT', 'DE', 'EDGE', 'OLB', 'MLB', 'CB', 'FS', 'SS'],
  special: ['K', 'P'],
};

// ── Body limits per position (height in inches, weight in lbs) ────────────────
export interface BodyLimits {
  minH: number; maxH: number; minW: number; maxW: number; defH: number; defW: number;
}
export const POSITION_BODY_LIMITS: Record<string, BodyLimits> = {
  QB:   { minH: 70, maxH: 79, minW: 195, maxW: 245, defH: 75, defW: 220 },
  RB:   { minH: 66, maxH: 76, minW: 185, maxW: 235, defH: 71, defW: 215 },
  WR:   { minH: 68, maxH: 80, minW: 170, maxW: 225, defH: 73, defW: 195 },
  TE:   { minH: 73, maxH: 80, minW: 230, maxW: 270, defH: 77, defW: 250 },
  OT:   { minH: 73, maxH: 84, minW: 285, maxW: 380, defH: 78, defW: 320 },
  G:    { minH: 72, maxH: 80, minW: 290, maxW: 360, defH: 75, defW: 318 },
  C:    { minH: 72, maxH: 79, minW: 285, maxW: 350, defH: 75, defW: 305 },
  DT:   { minH: 72, maxH: 82, minW: 285, maxW: 360, defH: 75, defW: 315 },
  DE:   { minH: 73, maxH: 82, minW: 250, maxW: 290, defH: 76, defW: 265 },
  EDGE: { minH: 73, maxH: 82, minW: 245, maxW: 285, defH: 76, defW: 260 },
  OLB:  { minH: 72, maxH: 79, minW: 225, maxW: 265, defH: 74, defW: 240 },
  MLB:  { minH: 72, maxH: 79, minW: 230, maxW: 265, defH: 74, defW: 244 },
  CB:   { minH: 67, maxH: 77, minW: 170, maxW: 215, defH: 72, defW: 195 },
  FS:   { minH: 70, maxH: 78, minW: 185, maxW: 220, defH: 73, defW: 202 },
  SS:   { minH: 71, maxH: 79, minW: 205, maxW: 240, defH: 74, defW: 220 },
  K:    { minH: 66, maxH: 80, minW: 160, maxW: 215, defH: 72, defW: 195 },
  P:    { minH: 66, maxH: 80, minW: 165, maxW: 225, defH: 73, defW: 195 },
  // Legacy aliases
  DE_legacy: { minH: 73, maxH: 82, minW: 250, maxW: 290, defH: 76, defW: 265 },
  LB:   { minH: 72, maxH: 79, minW: 225, maxW: 265, defH: 74, defW: 240 },
  S:    { minH: 70, maxH: 78, minW: 185, maxW: 220, defH: 73, defW: 205 },
};

// ── Height / weight helpers ───────────────────────────────────────────────────
export function formatHeight(inches: number): string {
  return `${Math.floor(inches / 12)}'${inches % 12}"`;
}
export function formatWeight(lbs: number): string { return `${lbs} lbs`; }

// ── Body-based attribute adjustment ──────────────────────────────────────────
export function bodyAttrAdjust(
  pos: string, height: number, weight: number, base: CareerAttributes,
): CareerAttributes {
  const limits = POSITION_BODY_LIMITS[pos];
  if (!limits) return base;
  const cl = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  const hPct = (height - limits.minH) / Math.max(1, limits.maxH - limits.minH);
  const wPct = (weight - limits.minW) / Math.max(1, limits.maxW - limits.minW);
  const adj = { ...base };
  // Weight: heavier → +str, -spd
  adj.str = cl(adj.str + Math.round(wPct * 8), 55, 99);
  adj.spd = cl(adj.spd - Math.round(wPct * 6), 50, 99);
  // Position-specific height effects
  switch (pos) {
    case 'QB':
      adj.thp = cl(adj.thp + Math.round(hPct * 7), 60, 99);
      adj.spd = cl(adj.spd - Math.round(hPct * 4), 50, 99); break;
    case 'WR': case 'TE':
      adj.cat = cl(adj.cat + Math.round(hPct * 6), 60, 99);
      adj.rte = cl(adj.rte - Math.round(hPct * 3), 55, 99);
      adj.spd = cl(adj.spd - Math.round(hPct * 4), 50, 99); break;
    case 'RB':
      adj.spd = cl(adj.spd + Math.round((1 - hPct) * 4), 60, 99);
      adj.agi = cl(adj.agi + Math.round((1 - hPct) * 4), 60, 99); break;
    case 'CB': case 'FS': case 'SS':
      adj.spd = cl(adj.spd + Math.round((1 - hPct) * 4), 60, 99);
      adj.cov = cl(adj.cov + Math.round(hPct * 4), 60, 99); break;
    case 'DE': case 'EDGE':
      adj.psr = cl(adj.psr + Math.round((1 - hPct) * 4), 60, 99);
      adj.spd = cl(adj.spd + Math.round((1 - hPct) * 3), 55, 99); break;
    case 'OT': case 'G': case 'C': case 'DT':
      adj.str = cl(adj.str + Math.round(hPct * 4), 60, 99); break;
  }
  return adj;
}

// ── Body type flavor label ────────────────────────────────────────────────────
export function bodyTypeLabel(pos: string, height: number, weight: number): string {
  const limits = POSITION_BODY_LIMITS[pos];
  if (!limits) return 'Versatile Athlete';
  const hPct = (height - limits.minH) / Math.max(1, limits.maxH - limits.minH);
  const wPct = (weight - limits.minW) / Math.max(1, limits.maxW - limits.minW);
  const tall = hPct > 0.65, lean = wPct < 0.35, heavy = wPct > 0.65;
  const m: Record<string, [string, string, string]> = {
    QB:   ['Compact Scrambler', 'Balanced QB', 'Pocket Passer'],
    RB:   ['Scat Back', 'Balanced Back', 'Power Runner'],
    WR:   ['Slot Burner', 'All-Around WR', 'Jump Ball Threat'],
    TE:   ['Receiving TE', 'Balanced TE', 'Blocking TE'],
    CB:   ['Nickel Corner', 'All-Around CB', 'Press Corner'],
    DE:   ['Speed Rusher', 'Balanced End', 'Power End'],
    EDGE: ['Outside Speed', 'Balanced Edge', 'Power Edge'],
    FS:   ['Range Safety', 'Balanced Safety', 'Physical Safety'],
    SS:   ['Coverage SS', 'Balanced SS', 'Box Safety'],
  };
  const row = m[pos] ?? ['Lean Build', 'Standard Build', 'Heavy Build'];
  if (lean) return tall ? `Tall ${row[0]}` : row[0];
  if (heavy) return tall ? `Massive ${row[2]}` : row[2];
  return tall ? `Big-Bodied ${row[1]}` : row[1];
}

// ── Key ratings by position (returns attr keys + display labels) ──────────────
export function keyRatingsForPos(pos: string): { key: keyof CareerAttributes; label: string }[] {
  const m: Record<string, { key: keyof CareerAttributes; label: string }[]> = {
    QB:   [{key:'spd',label:'SPD'},{key:'awr',label:'AWR'},{key:'thp',label:'THP'},{key:'tha',label:'THA'},{key:'str',label:'STR'},{key:'sta',label:'STA'}],
    RB:   [{key:'spd',label:'SPD'},{key:'acc',label:'ACC'},{key:'agi',label:'AGI'},{key:'str',label:'STR'},{key:'cat',label:'CAT'},{key:'sta',label:'STA'}],
    WR:   [{key:'spd',label:'SPD'},{key:'acc',label:'ACC'},{key:'agi',label:'AGI'},{key:'cat',label:'CAT'},{key:'rte',label:'RTE'},{key:'sta',label:'STA'}],
    TE:   [{key:'spd',label:'SPD'},{key:'str',label:'STR'},{key:'cat',label:'CAT'},{key:'rte',label:'RTE'},{key:'tak',label:'TAK'},{key:'sta',label:'STA'}],
    OT:   [{key:'str',label:'STR'},{key:'agi',label:'AGI'},{key:'awr',label:'AWR'},{key:'acc',label:'ACC'},{key:'spd',label:'SPD'},{key:'sta',label:'STA'}],
    G:    [{key:'str',label:'STR'},{key:'agi',label:'AGI'},{key:'awr',label:'AWR'},{key:'acc',label:'ACC'},{key:'spd',label:'SPD'},{key:'sta',label:'STA'}],
    C:    [{key:'str',label:'STR'},{key:'awr',label:'AWR'},{key:'agi',label:'AGI'},{key:'acc',label:'ACC'},{key:'spd',label:'SPD'},{key:'sta',label:'STA'}],
    DT:   [{key:'str',label:'STR'},{key:'psr',label:'PSR'},{key:'tak',label:'TAK'},{key:'agi',label:'AGI'},{key:'spd',label:'SPD'},{key:'sta',label:'STA'}],
    DE:   [{key:'spd',label:'SPD'},{key:'str',label:'STR'},{key:'psr',label:'PSR'},{key:'tak',label:'TAK'},{key:'agi',label:'AGI'},{key:'sta',label:'STA'}],
    EDGE: [{key:'spd',label:'SPD'},{key:'str',label:'STR'},{key:'psr',label:'PSR'},{key:'tak',label:'TAK'},{key:'agi',label:'AGI'},{key:'sta',label:'STA'}],
    OLB:  [{key:'spd',label:'SPD'},{key:'str',label:'STR'},{key:'tak',label:'TAK'},{key:'cov',label:'COV'},{key:'psr',label:'PSR'},{key:'sta',label:'STA'}],
    MLB:  [{key:'str',label:'STR'},{key:'tak',label:'TAK'},{key:'awr',label:'AWR'},{key:'cov',label:'COV'},{key:'spd',label:'SPD'},{key:'sta',label:'STA'}],
    CB:   [{key:'spd',label:'SPD'},{key:'agi',label:'AGI'},{key:'cov',label:'COV'},{key:'tak',label:'TAK'},{key:'awr',label:'AWR'},{key:'sta',label:'STA'}],
    FS:   [{key:'spd',label:'SPD'},{key:'awr',label:'AWR'},{key:'cov',label:'COV'},{key:'tak',label:'TAK'},{key:'agi',label:'AGI'},{key:'sta',label:'STA'}],
    SS:   [{key:'spd',label:'SPD'},{key:'cov',label:'COV'},{key:'tak',label:'TAK'},{key:'str',label:'STR'},{key:'awr',label:'AWR'},{key:'sta',label:'STA'}],
    K:    [{key:'acc',label:'ACC'},{key:'awr',label:'AWR'},{key:'str',label:'STR'},{key:'spd',label:'SPD'},{key:'agi',label:'AGI'},{key:'sta',label:'STA'}],
    P:    [{key:'acc',label:'ACC'},{key:'awr',label:'AWR'},{key:'str',label:'STR'},{key:'spd',label:'SPD'},{key:'agi',label:'AGI'},{key:'sta',label:'STA'}],
    LB:   [{key:'spd',label:'SPD'},{key:'str',label:'STR'},{key:'tak',label:'TAK'},{key:'cov',label:'COV'},{key:'psr',label:'PSR'},{key:'sta',label:'STA'}],
    S:    [{key:'spd',label:'SPD'},{key:'awr',label:'AWR'},{key:'cov',label:'COV'},{key:'tak',label:'TAK'},{key:'agi',label:'AGI'},{key:'sta',label:'STA'}],
  };
  return m[pos] ?? m['QB']!;
}

// ── Attributes ───────────────────────────────────────────────────────────────
export interface CareerAttributes {
  spd: number; str: number; awr: number; acc: number; agi: number;
  sta: number; inj: number;
  thp: number; tha: number;   // QB arm
  cat: number; rte: number;   // Receiver / RB
  tak: number; psr: number; cov: number; // Defense
  blk: number;  // Blocking — TE, OL; also governs RB lead-block quality
  bsv: number;  // Ball security / fumble resistance — RB, WR
  breakTackle: number;    // Resist tackle attempts on contact — RB, WR, TE (wired to break-tackle probability)
  spinMove: number;       // Forward burst magnitude on successful spin — RB, WR
  jukeMove: number;       // Lateral explosion on juke cuts — RB, WR
  fumbleRecovery: number; // Loose-ball fumble resistance and scramble advantage — all skill positions
  blockShed: number;      // Block-shed effectiveness for edge rushers — DE, LB
}

// ── Season stats snapshot ────────────────────────────────────────────────────
export interface CareerSeasonStats {
  season: number;
  gp: number;
  passYds: number; passTD: number; passInt: number;
  rushYds: number; rushTD: number;
  rec: number; recYds: number; recTD: number;
  tackles: number; sacks: number; ints: number;
}

/** Cumulative career stat totals across all seasons (for HOF eligibility). */
export interface CareerLifetimeStats {
  gp: number;
  passYds: number; passTD: number; passInt: number;
  rushYds: number; rushTD: number;
  rec: number; recYds: number; recTD: number;
  tackles: number; sacks: number; ints: number;
}

/** Compute career lifetime totals from all season records. */
export function computeLifetimeStats(seasons: CareerSeasonStats[]): CareerLifetimeStats {
  const init: CareerLifetimeStats = { gp:0, passYds:0, passTD:0, passInt:0, rushYds:0, rushTD:0, rec:0, recYds:0, recTD:0, tackles:0, sacks:0, ints:0 };
  return seasons.reduce((acc, s) => ({
    gp:      acc.gp + s.gp,
    passYds: acc.passYds + s.passYds, passTD: acc.passTD + s.passTD, passInt: acc.passInt + s.passInt,
    rushYds: acc.rushYds + s.rushYds, rushTD: acc.rushTD + s.rushTD,
    rec:     acc.rec + s.rec, recYds: acc.recYds + s.recYds, recTD: acc.recTD + s.recTD,
    tackles: acc.tackles + s.tackles, sacks: acc.sacks + s.sacks, ints: acc.ints + s.ints,
  }), init);
}

/** Check if a career player qualifies for the Career Hall of Fame based on lifetime stats. */
export function careerHofEligible(pos: string, stats: CareerLifetimeStats): string | null {
  switch (pos) {
    case 'QB':  if (stats.passYds >= 25000) return `${stats.passYds.toLocaleString()}+ Career Pass Yards`;
                if (stats.passTD  >= 200)   return `${stats.passTD}+ Career Touchdown Passes`;
                break;
    case 'RB':  if (stats.rushYds >= 8000)  return `${stats.rushYds.toLocaleString()}+ Career Rush Yards`;
                if (stats.rushTD  >= 70)    return `${stats.rushTD}+ Career Rush TDs`;
                break;
    case 'WR':  if (stats.recYds  >= 9000)  return `${stats.recYds.toLocaleString()}+ Career Rec Yards`;
                if (stats.rec     >= 600)   return `${stats.rec}+ Career Receptions`;
                break;
    case 'TE':  if (stats.recYds  >= 7000)  return `${stats.recYds.toLocaleString()}+ Career Rec Yards`;
                break;
    case 'DE':  if (stats.sacks   >= 80)    return `${stats.sacks}+ Career Sacks`;
                break;
    case 'LB':  if (stats.tackles >= 800)   return `${stats.tackles}+ Career Tackles`;
                if (stats.sacks   >= 60)    return `${stats.sacks}+ Career Sacks`;
                break;
    case 'CB':  if (stats.ints    >= 40)    return `${stats.ints}+ Career Interceptions`;
                break;
    case 'S':   if (stats.ints    >= 30)    return `${stats.ints}+ Career Interceptions`;
                if (stats.tackles >= 700)   return `${stats.tackles}+ Career Tackles`;
                break;
  }
  return null;
}

// ── Career Game Mode types (Phase 1 Player Lock) ──────────────────────────────
/** Depth-chart standing — determines playing time, intro treatment, and coach dialogue. */
export type DepthChartRole = 'practice_squad' | 'third_string' | 'backup' | 'starter' | 'captain';

/** A single measurable game objective for a career game (3 generated per match). */
export interface CareerGameObjective {
  id: string;
  label: string;    // e.g. "Throw 2 touchdowns"
  target: number;   // e.g. 2
  current: number;  // live progress (updated after each play)
  xpReward: number;
  complete: boolean;
}

/** Post-game summary computed by _finalizeCareerGame(); shown on career_results. */
export interface CareerPostgameReport {
  win: boolean;
  homeScore: number;
  awayScore: number;
  xpEarned: number;
  coinsEarned: number;
  trustDelta: number;
  prevRole: DepthChartRole;
  newRole: DepthChartRole;
  objectivesComplete: CareerGameObjective[];
  keyStats: [string, string][];  // [label, value] pairs
  headlines: string[];
}

// ── Full save slot ───────────────────────────────────────────────────────────
export interface CareerSaveSlot {
  slotId: number;          // 1–6
  version: 1 | 2;          // v2 adds appearance + biography (created Phase 2 expansion)
  lastPlayed: string;      // ISO date string
  playerName: string;
  position: string;        // QB | RB | WR | TE | DE | LB | CB | S
  archetype: string;
  ovr: number;
  level: CareerLevel;
  teamAbbr: string;
  teamName: string;        // e.g. "Kansas City Chiefs"
  teamCity: string;        // e.g. "Kansas City"
  season: number;
  xp: number;
  xpToNext: number;
  coins: number;          // Grand Iron Coins (GIC) — primary currency, earned via gameplay
  greic?: number;         // Green Iron Coins (GreIC) — secondary currency, earned via milestones
  temper?: number;        // Forge temper stress 0-100; spikes when one stat is over-invested
  // ── Phase 2: Cosmetic Shop ───────────────────────────────────────────────
  cosmeticsUnlocked?: string[];        // IDs of purchased cosmetic items
  equippedCosmetics?: {                // one active item per category
    visor?:       string;
    gloves?:      string;
    celebration?: string;
    decal?:       string;
  };
  // ── Phase 3+ hooks (reserved for future expansion) ──
  // coinsPurchased?: number;   // real-money coin packs (Phase 4 — online store)
  // coinMultiplier?: number;   // premium subscription boost (Phase 4)
  // trainingBoosts?: Record<string, number>; // temporary stat boosts from drills (Phase 3)
  // equipmentSlots?: { helmet?: string; gloves?: string; cleats?: string; } // gear with OVR mods (Phase 3)
  attributes: CareerAttributes;
  seasonStats: CareerSeasonStats[];
  awards: string[];
  teamHistory: { season: number; abbr: string; city: string }[];
  /** Number of practice sessions completed. */
  practiceCount?: number;
  /** Last 5 habits detected in practice (most recent first). */
  habitLog?: string[];
  // ── Phase 2: Body + Two-Way ──
  height?: number;       // inches
  weight?: number;       // lbs
  isTwoWay?: boolean;
  position2?: string;    // secondary position label
  archetype2?: string;   // secondary archetype
  // ── Phase 2: Appearance + Biography (v2) ──
  appearance?: AppearanceData;
  biography?: BiographyData;
  // ── Phase 3: Universal name input ──
  firstName?: string;
  lastName?: string;
  nickname?: string;
  pronunciation?: string;
  /** Auto-derived speakable name for commentary (`pron` || `${F}. ${Last}` || full). */
  commentaryName?: string;
  // ── Phase 3: Gridiron DNA Builder™ ──
  /** Full DNA blueprint chosen at creation (preset or custom). */
  dna?: GridironDNA;
  // ── Career Entry Path (persisted from creation) ──
  /** Where the career began — 'blf_rookie' | 'blf_veteran' | 'col_*' | 'hs_senior'. */
  startLocation?: string;
  /** Recruit star rating 1–5 (HS/College only — stored here so finalize can reference it). */
  starRating?: number;
  // ── Career Game Progress (Phase 1 Player Lock) ──
  /** Coach trust 0–100. High trust = more snaps, starter opportunities, positive coach dialogue. */
  coachTrust?: number;
  /** Current depth-chart standing — determines playing time and game-day role. */
  depthChartRole?: DepthChartRole;
  /** Games completed in the current season (0 = none yet). Used for week/date display. */
  weekNumber?: number;
  // ── Franchise integration fields (used when importing career into franchise) ──
  stage?: 'hs' | 'college' | 'draft' | 'pro' | 'retired' | string;
  draftStatus?: 'eligible' | 'declared' | 'undrafted' | string;
  activeFranchiseTeamAbbr?: string;
  rosterStatus?: 'active' | 'free_agent' | 'retired' | string;
  life?: {
    tradeRequest?: { status?: string };
    [key: string]: any;
  };
  finances?: {
    contractYears?: number;
    salary?: number;
    [key: string]: any;
  };
}

// ── Base attributes by position ──────────────────────────────────────────────
export function baseAttrForPos(pos: string): CareerAttributes {
  // ── Default baseline — all positions start here; switch below overrides ──────
  const base: CareerAttributes = {
    spd:72, str:68, awr:70, acc:70, agi:70, sta:80, inj:80,
    thp:65, tha:65, cat:68, rte:66, tak:66, psr:64, cov:64,
    blk:64, bsv:70,
    breakTackle:65, spinMove:65, jukeMove:65, fumbleRecovery:60, blockShed:60,
  };
  // Uses career-mode position labels (QB/RB/WR/TE/DE/LB/CB/S) not full roster Position union.
  // Extended positions (OT/G/C/DT/EDGE/OLB/MLB/FS/SS/K/P) are also supported for completeness.
  switch (pos) {
    case 'QB':   return { ...base, spd:66, awr:78, str:60, thp:74, tha:72, blk:55, bsv:74, breakTackle:62, fumbleRecovery:65 };
    case 'RB':   return { ...base, spd:80, acc:78, agi:78, str:74, cat:70, blk:72, bsv:78, breakTackle:78, spinMove:74, jukeMove:78, fumbleRecovery:68 };
    case 'WR':   return { ...base, spd:82, acc:80, agi:76, cat:78, rte:72, blk:60, bsv:74, breakTackle:72, spinMove:70, jukeMove:76, fumbleRecovery:66 };
    case 'TE':   return { ...base, spd:72, str:78, cat:72, rte:68, tak:68, blk:78, bsv:76, breakTackle:74, fumbleRecovery:65 };
    case 'DE':   return { ...base, spd:74, str:78, psr:74, tak:72, blk:70, bsv:70, blockShed:78, fumbleRecovery:66 };
    case 'LB':   return { ...base, spd:74, str:74, tak:76, cov:66, psr:66, blk:66, bsv:70, blockShed:70, fumbleRecovery:66 };
    case 'CB':   return { ...base, spd:82, agi:80, cov:76, tak:64, blk:58, bsv:70, fumbleRecovery:66 };
    case 'S':    return { ...base, spd:78, awr:78, cov:72, tak:72, blk:62, bsv:70, fumbleRecovery:66 };
    // Extended positions
    case 'OT':   return { ...base, spd:60, str:88, awr:72, acc:72, agi:68, sta:82, blk:88, bsv:72 };
    case 'G':    return { ...base, spd:60, str:90, awr:70, acc:74, agi:70, sta:82, blk:90, bsv:72 };
    case 'C':    return { ...base, spd:62, str:86, awr:80, acc:74, agi:70, sta:82, blk:88, bsv:72 };
    case 'DT':   return { ...base, spd:66, str:88, psr:72, tak:76, agi:70, sta:80, blk:74, bsv:70, blockShed:74 };
    case 'EDGE': return { ...base, spd:76, str:80, psr:78, tak:72, agi:74, sta:80, blk:68, bsv:70, blockShed:76 };
    case 'OLB':  return { ...base, spd:74, str:74, tak:72, cov:68, psr:68, awr:70, blk:66, bsv:70, blockShed:66 };
    case 'MLB':  return { ...base, spd:70, str:80, tak:80, cov:64, awr:76, blk:68, bsv:70 };
    case 'FS':   return { ...base, spd:80, awr:80, cov:74, tak:68, agi:76, blk:58, bsv:70, fumbleRecovery:66 };
    case 'SS':   return { ...base, spd:76, str:72, cov:70, tak:76, awr:74, blk:62, bsv:70, fumbleRecovery:66 };
    case 'K':    return { ...base, spd:68, awr:74, acc:82, str:66, sta:90, blk:54, bsv:70 };
    case 'P':    return { ...base, spd:68, awr:72, acc:80, str:72, sta:90, blk:54, bsv:70 };
    default:     return base;
  }
}

export function computeCareerOvr(attr: CareerAttributes): number {
  const vals = Object.values(attr) as number[];
  return Math.round(Math.min(99, Math.max(40, vals.reduce((a, b) => a + b, 0) / vals.length)));
}

// ── Depth-chart role ──────────────────────────────────────────────────────────
/**
 * Derive the current depth-chart role from OVR + coach trust + star rating + level.
 * BLF careers are trust-and-ovr driven; College/HS are primarily star-rating driven.
 */
export function computeDepthChartRole(
  ovr: number,
  trust: number,
  starRating: number,
  level: CareerLevel,
): DepthChartRole {
  if (level === 'Big League Football') {
    if (trust >= 80 && ovr >= 80) return 'captain';
    if (trust >= 65 || ovr >= 75)  return 'starter';
    if (trust >= 45 || ovr >= 65)  return 'backup';
    if (trust >= 25)               return 'third_string';
    return 'practice_squad';
  }
  // College / HS: star rating dominates early-career playing time
  if (starRating >= 5) return 'starter';
  if (starRating >= 4) return 'backup';
  if (starRating >= 2) return 'third_string';
  return 'practice_squad';
}

/** Human-readable label for a depth-chart role. */
export function depthChartRoleLabel(role: DepthChartRole): string {
  const map: Record<DepthChartRole, string> = {
    practice_squad: 'Practice Squad',
    third_string: '3rd String',
    backup: 'Backup',
    starter: 'Starter',
    captain: 'Team Captain',
  };
  return map[role] ?? role;
}

// ── Game objectives ───────────────────────────────────────────────────────────
/**
 * Generate three position-appropriate game objectives for a career game.
 * Targets scale with the player's depth-chart role (starters get harder goals).
 */
export function generateCareerGameObjectives(career: CareerSaveSlot): CareerGameObjective[] {
  const pos  = career.position;
  const role = career.depthChartRole ?? 'third_string';
  const isStarter = role === 'starter' || role === 'captain';

  switch (pos) {
    case 'QB': return [
      { id: 'qb_td',   label: isStarter ? 'Throw 3 TDs' : 'Throw 2 TDs',
        target: isStarter ? 3 : 2,   current: 0, xpReward: 120, complete: false },
      { id: 'qb_yds',  label: isStarter ? 'Pass for 250+ yards' : 'Pass for 150+ yards',
        target: isStarter ? 250 : 150, current: 0, xpReward: 80, complete: false },
      { id: 'qb_comp', label: 'Complete 60%+ of passes',
        target: 60, current: 0, xpReward: 60, complete: false },
    ];
    case 'RB': return [
      { id: 'rb_yds', label: isStarter ? 'Rush for 100+ yards' : 'Rush for 60+ yards',
        target: isStarter ? 100 : 60, current: 0, xpReward: 100, complete: false },
      { id: 'rb_td',  label: 'Score a rushing TD',
        target: 1, current: 0, xpReward: 120, complete: false },
      { id: 'rb_rec', label: 'Catch 3 passes',
        target: 3, current: 0, xpReward: 60, complete: false },
    ];
    case 'WR': return [
      { id: 'wr_rec', label: isStarter ? 'Make 6 catches' : 'Make 3 catches',
        target: isStarter ? 6 : 3, current: 0, xpReward: 80, complete: false },
      { id: 'wr_yds', label: isStarter ? 'Gain 80+ rec yards' : 'Gain 40+ rec yards',
        target: isStarter ? 80 : 40, current: 0, xpReward: 100, complete: false },
      { id: 'wr_td',  label: 'Score a receiving TD',
        target: 1, current: 0, xpReward: 140, complete: false },
    ];
    case 'TE': return [
      { id: 'te_rec', label: 'Make 4 catches',     target: 4,  current: 0, xpReward: 80,  complete: false },
      { id: 'te_yds', label: 'Gain 50+ rec yards', target: 50, current: 0, xpReward: 100, complete: false },
      { id: 'te_td',  label: 'Score a TD',          target: 1,  current: 0, xpReward: 140, complete: false },
    ];
    case 'DE':
    case 'LB': return [
      { id: 'def_sack', label: 'Record a sack',
        target: 1, current: 0, xpReward: 140, complete: false },
      { id: 'def_tack', label: isStarter ? 'Record 6 tackles' : 'Record 4 tackles',
        target: isStarter ? 6 : 4, current: 0, xpReward: 80, complete: false },
      { id: 'def_tfl',  label: 'Record a TFL',
        target: 1, current: 0, xpReward: 100, complete: false },
    ];
    case 'CB':
    case 'S': return [
      { id: 'db_pd',   label: 'Break up 2 passes',
        target: 2, current: 0, xpReward: 100, complete: false },
      { id: 'db_tack', label: isStarter ? 'Record 6 tackles' : 'Record 4 tackles',
        target: isStarter ? 6 : 4, current: 0, xpReward: 80, complete: false },
      { id: 'db_int',  label: 'Record an interception',
        target: 1, current: 0, xpReward: 180, complete: false },
    ];
    default: return [
      { id: 'gen_td',  label: 'Score a touchdown', target: 1, current: 0, xpReward: 140, complete: false },
      { id: 'gen_win', label: 'Win the game',       target: 1, current: 0, xpReward: 100, complete: false },
      { id: 'gen_stat',label: 'Make a key play',    target: 1, current: 0, xpReward: 60,  complete: false },
    ];
  }
}

// ── Short rating labels for the position preview ─────────────────────────────
export function ratingPreviewForPos(pos: string): [string, number][] {
  const t: Record<string, [string, number][]> = {
    QB: [["SPD",66],["AWR",78],["THP",74],["THA",72],["STR",60],["STA",80]],
    RB: [["SPD",80],["ACC",78],["AGI",78],["STR",74],["CAT",70],["STA",80]],
    WR: [["SPD",82],["ACC",80],["AGI",76],["CAT",78],["RTE",72],["STA",80]],
    TE: [["SPD",72],["STR",78],["CAT",72],["RTE",68],["TAK",68],["STA",80]],
    DE: [["SPD",74],["STR",78],["PSR",74],["TAK",72],["AWR",70],["STA",80]],
    LB: [["SPD",74],["STR",74],["TAK",76],["COV",66],["PSR",66],["STA",80]],
    CB: [["SPD",82],["AGI",80],["COV",76],["TAK",64],["AWR",70],["STA",80]],
    S:  [["SPD",78],["AWR",78],["COV",72],["TAK",72],["AGI",70],["STA",80]],
  };
  // Phase 2 extended positions
  const t2: Record<string, [string, number][]> = {
    OT:   [["STR",88],["AGI",68],["AWR",72],["ACC",72],["SPD",60],["STA",82]],
    G:    [["STR",90],["AGI",70],["AWR",70],["ACC",74],["SPD",60],["STA",82]],
    C:    [["STR",86],["AWR",80],["AGI",70],["ACC",74],["SPD",62],["STA",82]],
    DT:   [["STR",88],["PSR",72],["TAK",76],["AGI",70],["SPD",66],["STA",80]],
    EDGE: [["SPD",76],["STR",80],["PSR",78],["TAK",72],["AGI",74],["STA",80]],
    OLB:  [["SPD",74],["STR",74],["TAK",72],["COV",68],["PSR",68],["STA",80]],
    MLB:  [["STR",80],["TAK",80],["AWR",76],["COV",64],["SPD",70],["STA",80]],
    FS:   [["SPD",80],["AWR",80],["COV",74],["TAK",68],["AGI",76],["STA",80]],
    SS:   [["SPD",76],["COV",70],["TAK",76],["STR",72],["AWR",74],["STA",80]],
    K:    [["ACC",82],["AWR",74],["STR",66],["SPD",68],["AGI",68],["STA",90]],
    P:    [["ACC",80],["AWR",72],["STR",72],["SPD",68],["AGI",68],["STA",90]],
  };
  return t[pos] ?? t2[pos] ?? [["SPD",72],["AWR",70],["STR",68],["ACC",70],["AGI",70],["STA",80]];
}

// ── Archetype-specific attribute modifiers ────────────────────────────────────
/**
 * Applies archetype-specific stat biases on top of the position base.
 * Called in createCareerSlot BEFORE bodyAttrAdjust so body size can still
 * override. Each archetype shifts 2-3 key ratings ±4–8 points so players
 * of the same position but different archetypes start with meaningfully
 * different attribute distributions.
 *
 * ADD A NEW ARCHETYPE: just add a `case 'POS|Archetype Name':` block.
 * Use `cl()` to keep values in [50, 99].
 */
export function baseAttrForArchetype(
  pos: string,
  archetype: string,
  base: CareerAttributes,
): CareerAttributes {
  const cl = (v: number) => Math.min(99, Math.max(50, v));
  const a = { ...base };
  switch (`${pos}|${archetype}`) {
    // ── Quarterback ──────────────────────────────────────────────────────
    case 'QB|Gunslinger':      a.thp=cl(a.thp+8); a.psr=cl(a.psr+4); a.awr=cl(a.awr-3); a.spd=cl(a.spd-2); break;
    case 'QB|Scrambler':       a.spd=cl(a.spd+8); a.agi=cl(a.agi+6); a.thp=cl(a.thp-4); a.tha=cl(a.tha-2); break;
    case 'QB|Field General':   a.awr=cl(a.awr+8); a.tha=cl(a.tha+4); a.psr=cl(a.psr+2); a.spd=cl(a.spd-4); break;
    case 'QB|Game Manager':    a.tha=cl(a.tha+6); a.awr=cl(a.awr+4); a.thp=cl(a.thp-6); a.spd=cl(a.spd-2); break;
    // ── Running Back ─────────────────────────────────────────────────────
    case 'RB|Elusive':         a.agi=cl(a.agi+8); a.spd=cl(a.spd+4); a.str=cl(a.str-4); break;
    case 'RB|Power':           a.str=cl(a.str+8); a.sta=cl(a.sta+4); a.spd=cl(a.spd-4); a.agi=cl(a.agi-2); break;
    case 'RB|Speed Back':      a.spd=cl(a.spd+8); a.agi=cl(a.agi+4); a.str=cl(a.str-4); break;
    case 'RB|Receiving Back':  a.cat=cl(a.cat+8); a.rte=cl(a.rte+4); a.str=cl(a.str-4); break;
    // ── Wide Receiver ────────────────────────────────────────────────────
    case 'WR|Deep Threat':     a.spd=cl(a.spd+8); a.agi=cl(a.agi+2); a.cat=cl(a.cat-2); a.rte=cl(a.rte-2); break;
    case 'WR|Possession':      a.cat=cl(a.cat+8); a.rte=cl(a.rte+4); a.spd=cl(a.spd-6); break;
    case 'WR|Slot':            a.agi=cl(a.agi+8); a.rte=cl(a.rte+4); a.str=cl(a.str-4); break;
    case 'WR|Route Technician':a.rte=cl(a.rte+8); a.awr=cl(a.awr+4); a.spd=cl(a.spd-2); break;
    // ── Tight End ────────────────────────────────────────────────────────
    case 'TE|Receiving':       a.cat=cl(a.cat+8); a.rte=cl(a.rte+4); a.str=cl(a.str-4); break;
    case 'TE|Blocking':        a.str=cl(a.str+8); a.tak=cl(a.tak+4); a.cat=cl(a.cat-4); a.rte=cl(a.rte-2); break;
    case 'TE|Hybrid':          a.cat=cl(a.cat+4); a.str=cl(a.str+4); break;
    // ── Offensive Tackle ─────────────────────────────────────────────────
    case 'OT|Mauler':          a.str=cl(a.str+8); a.tak=cl(a.tak+4); a.agi=cl(a.agi-4); break;
    case 'OT|Pass Protector':  a.agi=cl(a.agi+8); a.awr=cl(a.awr+4); a.str=cl(a.str-2); break;
    case 'OT|Finesse Blocker': a.agi=cl(a.agi+6); a.awr=cl(a.awr+6); a.str=cl(a.str-4); break;
    // ── Guard ────────────────────────────────────────────────────────────
    case 'G|Pulling Guard':    a.spd=cl(a.spd+6); a.agi=cl(a.agi+4); a.str=cl(a.str-4); break;
    case 'G|Power Blocker':    a.str=cl(a.str+8); a.tak=cl(a.tak+4); a.agi=cl(a.agi-2); break;
    case 'G|Finesse Blocker':  a.agi=cl(a.agi+6); a.awr=cl(a.awr+4); a.str=cl(a.str-2); break;
    // ── Center ───────────────────────────────────────────────────────────
    case 'C|Field General':    a.awr=cl(a.awr+8); a.psr=cl(a.psr+4); a.str=cl(a.str-2); break;
    case 'C|Power Center':     a.str=cl(a.str+8); a.tak=cl(a.tak+4); a.awr=cl(a.awr-2); break;
    case 'C|Agile Snapper':    a.agi=cl(a.agi+6); a.awr=cl(a.awr+4); a.str=cl(a.str-2); break;
    // ── Defensive Tackle ─────────────────────────────────────────────────
    case 'DT|Nose Tackle':     a.str=cl(a.str+8); a.tak=cl(a.tak+6); a.spd=cl(a.spd-5); a.psr=cl(a.psr-2); break;
    case 'DT|Penetrator':      a.spd=cl(a.spd+6); a.psr=cl(a.psr+8); a.str=cl(a.str-4); a.tak=cl(a.tak-2); break;
    case 'DT|Two-Gap Anchor':  a.str=cl(a.str+6); a.awr=cl(a.awr+6); a.tak=cl(a.tak+2); a.spd=cl(a.spd-4); break;
    // ── Defensive End ────────────────────────────────────────────────────
    case 'DE|Pass Rusher':     a.psr=cl(a.psr+8); a.spd=cl(a.spd+4); a.str=cl(a.str-4); break;
    case 'DE|Run Stopper':     a.str=cl(a.str+8); a.tak=cl(a.tak+6); a.psr=cl(a.psr-4); break;
    case 'DE|Power Rusher':    a.str=cl(a.str+6); a.psr=cl(a.psr+6); a.spd=cl(a.spd-2); break;
    // ── Edge Rusher ──────────────────────────────────────────────────────
    case 'EDGE|Speed Rusher':  a.spd=cl(a.spd+8); a.psr=cl(a.psr+4); a.str=cl(a.str-4); break;
    case 'EDGE|Power Rusher':  a.str=cl(a.str+8); a.psr=cl(a.psr+4); a.spd=cl(a.spd-4); break;
    case 'EDGE|Hybrid Rusher': a.psr=cl(a.psr+6); a.spd=cl(a.spd+4); a.str=cl(a.str+2); break;
    // ── Outside Linebacker ───────────────────────────────────────────────
    case 'OLB|Pass Coverage':  a.cov=cl(a.cov+8); a.spd=cl(a.spd+4); a.tak=cl(a.tak-4); break;
    case 'OLB|Run Stopper':    a.str=cl(a.str+6); a.tak=cl(a.tak+6); a.cov=cl(a.cov-4); break;
    case 'OLB|Blitzer':        a.psr=cl(a.psr+8); a.spd=cl(a.spd+4); a.cov=cl(a.cov-4); break;
    // ── Middle Linebacker ────────────────────────────────────────────────
    case 'MLB|Field General':  a.awr=cl(a.awr+8); a.cov=cl(a.cov+4); a.str=cl(a.str-2); break;
    case 'MLB|Run Stopper':    a.str=cl(a.str+6); a.tak=cl(a.tak+6); a.awr=cl(a.awr-2); break;
    case 'MLB|Blitzer':        a.psr=cl(a.psr+8); a.spd=cl(a.spd+4); a.tak=cl(a.tak-2); break;
    // ── Cornerback ───────────────────────────────────────────────────────
    case 'CB|Ball Hawk':       a.cov=cl(a.cov+8); a.awr=cl(a.awr+4); a.tak=cl(a.tak-4); break;
    case 'CB|Hybrid':          a.cov=cl(a.cov+4); a.tak=cl(a.tak+4); break;
    case 'CB|Run Stopper':     a.tak=cl(a.tak+8); a.str=cl(a.str+4); a.cov=cl(a.cov-4); break;
    // ── Free Safety ──────────────────────────────────────────────────────
    case 'FS|Deep Safety':     a.cov=cl(a.cov+8); a.spd=cl(a.spd+4); a.tak=cl(a.tak-4); break;
    case 'FS|Box Safety':      a.tak=cl(a.tak+8); a.str=cl(a.str+4); a.cov=cl(a.cov-4); break;
    case 'FS|Hybrid':          a.cov=cl(a.cov+4); a.tak=cl(a.tak+4); break;
    // ── Strong Safety ────────────────────────────────────────────────────
    case 'SS|Box Safety':      a.tak=cl(a.tak+8); a.str=cl(a.str+6); a.cov=cl(a.cov-4); break;
    case 'SS|Coverage Safety': a.cov=cl(a.cov+8); a.spd=cl(a.spd+4); a.tak=cl(a.tak-4); break;
    case 'SS|All-Purpose':     a.tak=cl(a.tak+4); a.cov=cl(a.cov+4); break;
    // ── Special Teams ────────────────────────────────────────────────────
    case 'K|Power Kicker':     a.thp=cl(a.thp+8); a.acc=cl(a.acc+2); break;
    case 'K|Precision Kicker': a.acc=cl(a.acc+8); a.awr=cl(a.awr+4); a.thp=cl(a.thp-2); break;
    case 'P|Directional Punter':a.acc=cl(a.acc+6); a.awr=cl(a.awr+4); break;
    case 'P|Distance Punter':  a.thp=cl(a.thp+8); a.acc=cl(a.acc+2); break;
    // ── Legacy alias positions ────────────────────────────────────────────
    case 'LB|Run Stopper':     a.str=cl(a.str+6); a.tak=cl(a.tak+6); break;
    case 'LB|Hybrid':          a.cov=cl(a.cov+4); a.tak=cl(a.tak+4); break;
    case 'LB|Ball Hawk':       a.cov=cl(a.cov+8); a.spd=cl(a.spd+4); a.tak=cl(a.tak-4); break;
    case 'S|Ball Hawk':        a.cov=cl(a.cov+8); a.spd=cl(a.spd+4); a.tak=cl(a.tak-4); break;
    case 'S|Hybrid':           a.cov=cl(a.cov+4); a.tak=cl(a.tak+4); break;
    case 'S|Run Stopper':      a.tak=cl(a.tak+8); a.str=cl(a.str+4); a.cov=cl(a.cov-4); break;
  }
  return a;
}

// ── Archetype description one-liners ─────────────────────────────────────────
export function archetypeDesc(arch: string): string {
  const d: Record<string, string> = {
    'Gunslinger':       'Big arm, big risk, big reward',
    'Scrambler':        'Legs extend plays, escapes pressure',
    'Field General':    'Reads defenses and controls the clock',
    'Game Manager':     'Smart, safe decisions under pressure',
    'Elusive':          'Quick cuts, shakes defenders in space',
    'Power':            'Runs through contact, hard to bring down',
    'Speed Back':       'Blazing speed to the edge and beyond',
    'Receiving Back':   'Weapon out of backfield in passing game',
    'Deep Threat':      'Takes the top off any coverage scheme',
    'Possession':       'Sure hands, wins contested catches',
    'Slot':             'Quick routes, YAC in tight windows',
    'Route Technician': 'Precise releases create clean separation',
    'Receiving':        'Complete pass-catcher, mismatches defense',
    'Blocking':         'Elite blocker who still catches when needed',
    'Hybrid':           'Does a little of everything, very versatile',
    'Pass Rusher':      'Elite first step, gets to the QB',
    'Run Stopper':      'Controls line, stuffs the run game',
    'Ball Hawk':        'Always near the ball, creates turnovers',
  };
  // Phase 2 extended archetypes
  const d2: Record<string, string> = {
    'Mauler':             'Physically dominates the point of attack',
    'Pass Protector':     'Elite blocking technique and footwork',
    'Finesse Blocker':    'Uses leverage and angles to neutralize rushers',
    'Pulling Guard':      'Leads in space, devastating in the open field',
    'Power Blocker':      'Moves defenders off the ball with raw strength',
    'Agile Snapper':      'Quick feet, handles stunts and athletic rushers',
    'Power Center':       'Dominates the middle with size and strength',
    'Nose Tackle':        'Two-gap anchor, swallows blockers in the middle',
    'Penetrator':         'One-gap disruptor, creates havoc in the backfield',
    'Two-Gap Anchor':     'Controls the line of scrimmage with pure force',
    'Power Rusher':       'Bull rush specialist, overwhelms with strength',
    'Speed Rusher':       'Elite first step, edge speed to the quarterback',
    'Hybrid Rusher':      'Multiple pass rush moves, scheme versatile',
    'Pass Coverage':      'Drops into zone, flips hips to match receivers',
    'Blitzer':            'Dog-the-passer, disguises pressure schemes',
    'Deep Safety':        'Range centerfielder, blankets the deep middle',
    'Box Safety':         'Aggressive downhill runner, physical in press',
    'Coverage Safety':    'Elite in man coverage, reads QB like a corner',
    'All-Purpose':        'Does a little of everything — scheme flexible',
    'Power Kicker':       'Massive leg, hits touchbacks from anywhere',
    'Precision Kicker':   'Accurate from 55+, reliable in clutch moments',
    'Directional Punter': 'Controls field position with pinpoint placement',
    'Distance Punter':    'Bombs it high, flips the field from deep',
  };
  return d[arch] ?? d2[arch] ?? 'Versatile player with balanced attributes';
}

// ── Stat display by position (label, value as string) ────────────────────────
export function statDisplayForPos(
  pos: string,
  stat: CareerSeasonStats | null,
): [string, string][] {
  const s = stat;
  if (pos === 'QB') return [
    ['PASS YDS', String(s?.passYds ?? 0)],
    ['TD', String(s?.passTD ?? 0)],
    ['INT', String(s?.passInt ?? 0)],
    ['RUSH YDS', String(s?.rushYds ?? 0)],
  ];
  if (pos === 'RB') return [
    ['RUSH YDS', String(s?.rushYds ?? 0)],
    ['TD', String(s?.rushTD ?? 0)],
    ['REC', String(s?.rec ?? 0)],
    ['REC YDS', String(s?.recYds ?? 0)],
  ];
  if (pos === 'WR' || pos === 'TE') return [
    ['REC', String(s?.rec ?? 0)],
    ['REC YDS', String(s?.recYds ?? 0)],
    ['TD', String(s?.recTD ?? 0)],
    ['GP', String(s?.gp ?? 0)],
  ];
  return [
    ['TACKLES', String(s?.tackles ?? 0)],
    ['SACKS', String(s?.sacks ?? 0)],
    ['INT', String(s?.ints ?? 0)],
    ['GP', String(s?.gp ?? 0)],
  ];
}

// ── Persistence ──────────────────────────────────────────────────────────────
export type CareerSlotStore = (CareerSaveSlot | null)[];

export function loadCareerSlots(): CareerSlotStore {
  try {
    const raw = localStorage.getItem(CAREER_STORAGE_KEY);
    if (!raw) return Array(CAREER_SLOT_COUNT).fill(null) as CareerSlotStore;
    const parsed = JSON.parse(raw) as CareerSlotStore;
    const out: CareerSlotStore = Array(CAREER_SLOT_COUNT).fill(null) as CareerSlotStore;
    for (let i = 0; i < CAREER_SLOT_COUNT; i++) {
      const s = parsed[i] ?? null;
      if (!s) { out[i] = null; continue; }
      // v1 → v2 migration: inject default appearance + biography
      if (!s.appearance) s.appearance = defaultAppearance(s.position, s.playerName);
      if (!s.biography)  s.biography  = defaultBiography(s.teamAbbr);
      s.version = 2;
      out[i] = s;
    }
    return out;
  } catch {
    return Array(CAREER_SLOT_COUNT).fill(null) as CareerSlotStore;
  }
}

export function saveCareerSlots(slots: CareerSlotStore): void {
  try { localStorage.setItem(CAREER_STORAGE_KEY, JSON.stringify(slots)); }
  catch { /* storage quota exceeded */ }
}

export function writeCareerSlot(slotIdx: number, slot: CareerSaveSlot): CareerSlotStore {
  const slots = loadCareerSlots();
  slots[slotIdx] = { ...slot, lastPlayed: new Date().toISOString() };
  saveCareerSlots(slots);
  return slots;
}

export function eraseCareerSlot(slotIdx: number): CareerSlotStore {
  const slots = loadCareerSlots();
  slots[slotIdx] = null;
  saveCareerSlots(slots);
  return slots;
}

export interface CreateCareerOpts {
  height?: number;
  weight?: number;
  isTwoWay?: boolean;
  position2?: string;
  archetype2?: string;
  appearance?: AppearanceData;
  biography?: BiographyData;
  jerseyNumber?: number;
  // ── Universal name input (Phase 3) ──
  firstName?: string;
  lastName?: string;
  nickname?: string;
  pronunciation?: string;
  /** What commentary engine speaks (defaults to `${first[0]}. ${last}` or pronunciation). */
  commentaryName?: string;
  /** Full Gridiron DNA blueprint — applied to attributes then normalized to 65 OVR. */
  dna?: GridironDNA;
  // ── Career Entry Path (Phase 4) ──
  /** Where the player's story begins: 'blf_rookie'|'blf_veteran'|'hs_senior'|'col_freshman'|... */
  startLocation?: string;
  /** Display name for HS/College team (e.g. "Westbrook University", "Jefferson High"). */
  levelTeamName?: string;
  /** City or location string for HS/College (e.g. "Westbrook, CA"). */
  levelTeamCity?: string;
  /** Recruit star rating 1–5 (HS/College only — affects story difficulty and playing time). */
  starRating?: number;
  // ── TODO: Future opts ──
  // morale?: number;          // Starting morale (0–100). High morale boosts XP gain.
  // contractYears?: number;   // BLF contract length (affects trade/cut narrative).
  // draftRound?: number;      // Which BLF draft round (1–7, affects rookie contract).
}

export function createCareerSlot(
  slotId: number,
  playerName: string,
  position: string,
  archetype: string,
  teamAbbr: string,
  opts: CreateCareerOpts = {},
): CareerSaveSlot {
  // Resolve the level (BLF / College / High School) from the entry path.
  // BLF is the default for legacy slots and direct team-select flows.
  const _loc = opts.startLocation ?? 'blf_rookie';
  const _isBLF = _loc.startsWith('blf') || (!_loc.startsWith('col') && _loc !== 'hs_senior');
  const _isCol = _loc.startsWith('col');
  const _isHS  = _loc === 'hs_senior';
  const level: CareerLevel = _isBLF ? 'Big League Football' : _isCol ? 'College' : 'High School';

  const team = TEAMS.find(t => t.abbr === teamAbbr) ?? TEAMS[0]!;
  // For HS/College paths, display info is overridden from opts; BLF uses real team data.
  const displayName   = (_isBLF ? `${team.city} ${team.name}` : opts.levelTeamName) ?? `${team.city} ${team.name}`;
  const displayCity   = (_isBLF ? team.city : opts.levelTeamCity) ?? team.city;
  const displayAbbr   = _isBLF ? team.abbr : (teamAbbr || team.abbr);
  void _isHS;
  const limits = POSITION_BODY_LIMITS[position];
  const height = opts.height ?? limits?.defH ?? 73;
  const weight = opts.weight ?? limits?.defW ?? 215;
  const baseAttrs  = baseAttrForPos(position);
  const archAttrs  = baseAttrForArchetype(position, archetype, baseAttrs);
  const bodyAttrs  = bodyAttrAdjust(position, height, weight, archAttrs);
  // Apply Gridiron DNA shape, then normalize to the universal career floor (65 OVR).
  // Every created player starts here regardless of build — preset choice biases
  // the *shape* of the rating distribution, not the ceiling.
  const dna = opts.dna ?? defaultDNA(position);
  const dnaShaped = applyDNAToAttributes(bodyAttrs, dna);
  const attributes = normalizeAttrsToOvr(dnaShaped, CAREER_START_OVR);
  // If caller provided appearance/biography drafts, sync identity name/jersey
  // and biography favoriteTeam to the actual selections.
  let appearance = opts.appearance ?? defaultAppearance(position, playerName);
  let biography  = opts.biography  ?? defaultBiography(team.abbr);
  appearance = {
    ...appearance,
    identity: {
      ...appearance.identity,
      jerseyName: appearance.identity.jerseyName || (playerName.split(' ').slice(-1)[0] ?? playerName).toUpperCase(),
      jerseyNumber: opts.jerseyNumber ?? appearance.identity.jerseyNumber,
    },
  };
  return {
    slotId,
    version: 2,
    lastPlayed: new Date().toISOString(),
    playerName,
    position,
    archetype,
    ovr: computeCareerOvr(attributes),
    level,
    teamAbbr: displayAbbr,
    teamName: displayName,
    teamCity: displayCity,
    season: 2026,
    xp: 0,
    xpToNext: 1000,
    coins: 0,
    greic: 0,
    temper: 0,
    cosmeticsUnlocked: [],
    equippedCosmetics: {},
    attributes,
    seasonStats: [],
    awards: [],
    teamHistory: [{ season: 2026, abbr: displayAbbr, city: displayCity }],
    height,
    weight,
    isTwoWay: opts.isTwoWay ?? false,
    position2: opts.position2,
    archetype2: opts.archetype2,
    firstName: opts.firstName,
    lastName: opts.lastName,
    nickname: opts.nickname,
    pronunciation: opts.pronunciation,
    commentaryName: opts.commentaryName
      ?? opts.pronunciation
      ?? (opts.firstName && opts.lastName ? `${opts.firstName[0]}. ${opts.lastName}` : playerName),
    appearance,
    biography,
    dna,
    startLocation: opts.startLocation,
    starRating: opts.starRating,
    coachTrust: _isHS ? 40 : _isCol ? 50 : 50,
    depthChartRole: (() => {
      const ovr = computeCareerOvr(attributes);
      if (_isBLF) return ovr >= 75 ? 'backup' : 'third_string';
      const stars = opts.starRating ?? 3;
      if (stars >= 5) return 'starter';
      if (stars === 4) return 'backup';
      if (stars >= 2) return 'third_string';
      return 'practice_squad';
    })() as DepthChartRole,
  };
}

export function formatCareerDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
    });
  } catch { return '—'; }
}

// ═══════════════════════════════════════════════════════════════════════════
// PLAYER APPEARANCE + BIOGRAPHY (Phase 2 — NBA 2K-tier creation suite)
// ═══════════════════════════════════════════════════════════════════════════

// ── Appearance type definitions ──────────────────────────────────────────────
export interface AppearanceData {
  identity: AppearanceIdentity;
  skin: AppearanceSkin;
  face: AppearanceFace;
  eyes: AppearanceEyes;
  nose: AppearanceNose;
  mouth: AppearanceMouth;
  ears: AppearanceEars;
  hair: AppearanceHair;
  facialHair: AppearanceFacialHair;
  body: AppearanceBody;
  tattoos: AppearanceTattoos;
  accessories: AppearanceAccessories;
}

export interface AppearanceIdentity {
  nickname: string;          // "The Snake", "Rocket", etc. (max 16)
  jerseyName: string;        // back-of-jersey display (max 12, uppercase)
  pronunciation: string;     // optional phonetic hint
  hometownCity: string;
  hometownState: string;     // 2-letter abbr or full name
  hometownCountry: string;   // default "USA"
  birthYear: number;         // 1980..2005
  dominantHand: 'R' | 'L';
  dominantFoot: 'R' | 'L';
  jerseyNumber: number;      // 1..99
}

export interface AppearanceSkin {
  tone: number;              // index into SKIN_TONES (0..9)
  undertone: 'warm' | 'neutral' | 'cool';
  freckles: boolean;
  moles: boolean;
  birthmarks: boolean;
  scars: boolean;
  acne: 0 | 1 | 2 | 3;       // 0 none, 1 mild, 2 moderate, 3 heavy
  wrinkles: 0 | 1 | 2 | 3;
  sunExposure: 0 | 1 | 2 | 3;
  sweatShine: 0 | 1 | 2 | 3;
}

export interface AppearanceFace {
  preset: number;            // 0..11 (12 starting head presets)
  headWidth: number;         // -3..+3 (sliders are stored as integer offsets)
  headHeight: number;        // -3..+3
  jawWidth: number;          // -3..+3
  jawShape: 0 | 1 | 2 | 3;   // square, round, oval, pointed
  chinHeight: number;        // -3..+3
  chinWidth: number;         // -3..+3
  cheekboneHeight: number;   // -3..+3
  cheekFullness: number;     // -3..+3
  faceLength: number;        // -3..+3
  foreheadHeight: number;    // -3..+3
  foreheadWidth: number;     // -3..+3
}

export interface AppearanceEyes {
  color: number;             // index into EYE_COLORS
  heterochromia: boolean;
  colorRight: number;        // used only when heterochromia=true
  size: number;              // -3..+3
  shape: 0 | 1 | 2 | 3;      // round, almond, hooded, narrow
  spacing: number;           // -3..+3
  eyelid: 0 | 1 | 2;         // standard, hooded, monolid
  eyebrowShape: 0 | 1 | 2 | 3; // straight, arched, rounded, angular
  eyebrowThickness: number;  // -3..+3
  eyebrowColor: number;      // index into HAIR_COLORS
}

export interface AppearanceNose {
  length: number;            // -3..+3
  width: number;
  bridgeHeight: number;
  bridgeWidth: number;
  nostrilWidth: number;
  tipShape: 0 | 1 | 2 | 3;   // rounded, pointed, flat, upturned
  tipProjection: number;     // -3..+3
}

export interface AppearanceMouth {
  width: number;             // -3..+3
  lipThickness: number;
  upperLipShape: 0 | 1 | 2 | 3; // thin, full, cupid, flat
  lowerLipShape: 0 | 1 | 2 | 3;
  smileStyle: 0 | 1 | 2 | 3; // neutral, slight, broad, smirk
  teethVisibility: 0 | 1 | 2;
}

export interface AppearanceEars {
  size: number;              // -3..+3
  angle: number;             // -3..+3 (out from head)
  earlobe: 0 | 1 | 2;        // attached, free, large
}

export interface AppearanceHair {
  style: number;             // index into HAIR_STYLES
  color: number;             // index into HAIR_COLORS
  highlights: number;        // index into HAIR_COLORS, -1 = none
  length: 0 | 1 | 2 | 3;     // none, short, medium, long
  fade: 0 | 1 | 2 | 3;       // none, low, mid, high
  curlPattern: 0 | 1 | 2 | 3 | 4; // straight, wavy, curly, coily, kinky
  hairlineShape: 0 | 1 | 2 | 3;   // straight, widow's peak, receding, irregular
  balding: 0 | 1 | 2 | 3;    // none, slight, moderate, full
}

export interface AppearanceFacialHair {
  style: number;             // index into FACIAL_HAIR_STYLES
  density: 0 | 1 | 2 | 3;    // light, medium, full, heavy
  color: number;             // index into HAIR_COLORS
  sideburns: 0 | 1 | 2 | 3;  // none, short, medium, long
}

export interface AppearanceBody {
  type: 'lean' | 'athletic' | 'muscular' | 'heavy';
  shoulderWidth: number;     // -3..+3
  armSize: number;
  chestSize: number;
  waistSize: number;
  legSize: number;
  calfSize: number;
  neckThickness: number;
  handSize: number;
}

export interface AppearanceTattoos {
  locations: TattooLocation[];        // selected body areas
  coverage: 0 | 1 | 2 | 3;            // none, light, medium, heavy/sleeve
  style: TattooStyle;
  primaryColor: number;               // index into HAIR_COLORS (used for ink shade)
  opacity: 0 | 1 | 2 | 3;             // faded, medium, dark, jet
}
export type TattooLocation = 'arms' | 'forearms' | 'hands' | 'chest' | 'back' | 'neck' | 'legs';
export type TattooStyle    = 'none' | 'tribal' | 'script' | 'realism' | 'religious' | 'abstract';

export interface AppearanceAccessories {
  headband: 'none' | 'thin' | 'wide' | 'sweatband';
  visor: 'none' | 'clear' | 'dark' | 'mirror' | 'amber';
  armSleeves: 'none' | 'left' | 'right' | 'both';
  legSleeves: 'none' | 'left' | 'right' | 'both';
  gloves: 'none' | 'standard' | 'tacky' | 'leather' | 'lineman';
  wristbands: 'none' | 'left' | 'right' | 'both';
  socks: 'low' | 'mid' | 'high' | 'tall';
  cleats: 'low' | 'mid' | 'high';
  cleatColor: number;        // index into HAIR_COLORS
  mouthpiece: 'none' | 'colored' | 'fang' | 'gold';
  towel: boolean;
  handWarmer: boolean;
  eyeBlack: 0 | 1 | 2;       // none, stripes, full smear
  chinStrap: 'standard' | 'low' | 'big';
}

// ── Biography type ───────────────────────────────────────────────────────────
export interface BiographyData {
  birthplace: string;
  family: 'two_parent' | 'single_parent' | 'guardians' | 'foster' | 'other';
  personality: 'leader' | 'quiet' | 'fiery' | 'analytical' | 'jokester' | 'humble';
  motivation: 'legacy' | 'family' | 'rings' | 'records' | 'money' | 'prove_doubters';
  favoriteTeam: string;       // team abbr
  favoritePlayer: string;     // freeform name (max 32)
  academicStrength: 'film_study' | 'leadership' | 'mental_toughness' | 'creativity' | 'discipline';
  leadershipStyle: 'vocal' | 'lead_by_example' | 'collaborative' | 'demanding';
  mediaPersona: 'humble' | 'brash' | 'private' | 'fan_favorite' | 'controversial';
}

// ── Preset palettes & menus ──────────────────────────────────────────────────
export const SKIN_TONES: readonly string[] = [
  '#fde2c8', '#f5cba8', '#e6b48a', '#d49b70', '#bd8158',
  '#9d6644', '#7a4f33', '#5a3a22', '#3e2515', '#2a180e',
];
export const HAIR_COLORS: readonly string[] = [
  '#0a0a0a', '#1f1610', '#3b2418', '#5d3a20', '#8b5a2b',
  '#b07a3a', '#d4a574', '#e8c896', '#f4e0a8', '#a3a3a3',
  '#dddddd', '#ffffff',
];
export const EYE_COLORS: readonly string[] = [
  '#3b2818', '#5a3a1c', '#7a5a2a', '#5a7a4a',
  '#3a6a8a', '#2a4a8a', '#5a5a8a', '#7a4a5a',
];
export const HAIR_STYLES: readonly string[] = [
  'Buzz Cut', 'Crew Cut', 'Low Fade', 'Mid Fade', 'High Fade',
  'Afro', 'High Top', 'Cornrows', 'Box Braids', 'Dreads Short',
  'Dreads Long', 'Twists', 'Mohawk', 'Pompadour', 'Slick Back',
  'Curly Top', 'Wavy Med', 'Long Straight', 'Top Knot', 'Skin Bald',
  // New styles (indices 20-27) — pixel-art dread/braid/fade pack
  'Long Dreads', 'Dread Bun', 'Mid Dreads', 'Flat Top Fade',
  'Braided Rows', 'Braided Bun', 'Short Fade', 'Side Dread',
];
export const FACIAL_HAIR_STYLES: readonly string[] = [
  'Clean Shaven', 'Stubble', 'Mustache', 'Goatee',
  'Chin Strap', 'Full Beard', 'Long Beard', 'Soul Patch',
];
export const HEAD_PRESET_NAMES: readonly string[] = [
  'Square', 'Oval', 'Round', 'Heart',
  'Diamond', 'Long', 'Triangular', 'Rugged',
  'Boyish', 'Veteran', 'Sculpted', 'Wide',
];
export const BODY_TYPES: readonly AppearanceBody['type'][] = ['lean', 'athletic', 'muscular', 'heavy'];
export const TATTOO_LOCATIONS: readonly TattooLocation[] = ['arms', 'forearms', 'hands', 'chest', 'back', 'neck', 'legs'];
export const TATTOO_STYLES: readonly TattooStyle[] = ['none', 'tribal', 'script', 'realism', 'religious', 'abstract'];

// Friendly labels for the menu pickers
export const APPEARANCE_TAB_LABELS: readonly { key: AppearanceTab; label: string }[] = [
  { key: 'identity',    label: 'IDENTITY'    },
  { key: 'skin',        label: 'SKIN'        },
  { key: 'face',        label: 'FACE'        },
  { key: 'hair',        label: 'HAIR'        },
  { key: 'body',        label: 'BODY'        },
  { key: 'tattoos',     label: 'TATTOOS'     },
  { key: 'accessories', label: 'GEAR'        },
];
export type AppearanceTab = 'identity' | 'skin' | 'face' | 'hair' | 'body' | 'tattoos' | 'accessories';

// Biography pickers (label + value)
export const BIO_FAMILY: readonly { v: BiographyData['family']; label: string }[] = [
  { v: 'two_parent',     label: 'Two-Parent Household' },
  { v: 'single_parent',  label: 'Single-Parent Home'   },
  { v: 'guardians',      label: 'Raised by Guardians'  },
  { v: 'foster',         label: 'Foster Care'          },
  { v: 'other',          label: 'Other / Private'      },
];
export const BIO_PERSONALITY: readonly { v: BiographyData['personality']; label: string }[] = [
  { v: 'leader',     label: 'Natural Leader' },
  { v: 'quiet',      label: 'Quiet Workhorse' },
  { v: 'fiery',      label: 'Fiery Competitor' },
  { v: 'analytical', label: 'Analytical Mind' },
  { v: 'jokester',   label: 'Locker Room Jokester' },
  { v: 'humble',     label: 'Humble Servant' },
];
export const BIO_MOTIVATION: readonly { v: BiographyData['motivation']; label: string }[] = [
  { v: 'legacy',          label: 'Build a Legacy' },
  { v: 'family',          label: 'Provide for Family' },
  { v: 'rings',           label: 'Chase Championship Rings' },
  { v: 'records',         label: 'Break Every Record' },
  { v: 'money',           label: 'Secure the Bag' },
  { v: 'prove_doubters',  label: 'Prove the Doubters Wrong' },
];
export const BIO_ACADEMIC: readonly { v: BiographyData['academicStrength']; label: string }[] = [
  { v: 'film_study',        label: 'Elite Film Study' },
  { v: 'leadership',        label: 'Vocal Leadership' },
  { v: 'mental_toughness',  label: 'Mental Toughness' },
  { v: 'creativity',        label: 'Creative Playmaker' },
  { v: 'discipline',        label: 'Discipline & Routine' },
];
export const BIO_LEADERSHIP: readonly { v: BiographyData['leadershipStyle']; label: string }[] = [
  { v: 'vocal',             label: 'Vocal Leader' },
  { v: 'lead_by_example',   label: 'Lead by Example' },
  { v: 'collaborative',     label: 'Collaborative' },
  { v: 'demanding',         label: 'Demanding Captain' },
];
export const BIO_MEDIA: readonly { v: BiographyData['mediaPersona']; label: string }[] = [
  { v: 'humble',         label: 'Humble & Grateful' },
  { v: 'brash',          label: 'Brash & Confident' },
  { v: 'private',        label: 'Private / Reserved' },
  { v: 'fan_favorite',   label: 'Fan Favorite' },
  { v: 'controversial',  label: 'Lightning Rod' },
];

// ── Defaults ────────────────────────────────────────────────────────────────
export function defaultAppearance(pos: string, playerName: string = ''): AppearanceData {
  const lastName = (playerName.trim().split(/\s+/).slice(-1)[0] ?? '').toUpperCase();
  // Position-aware sensible defaults for jersey number + body type
  const numByPos: Record<string, number> = {
    QB: 7, RB: 22, WR: 11, TE: 87, OT: 71, G: 65, C: 55,
    DT: 96, DE: 91, EDGE: 55, OLB: 54, MLB: 50, CB: 24, FS: 31, SS: 32,
    K: 4, P: 5, LB: 54, S: 31,
  };
  const bodyType = (['OT', 'G', 'C', 'DT'].includes(pos) ? 'heavy'
    : ['DE', 'EDGE', 'TE', 'MLB'].includes(pos) ? 'muscular'
    : ['CB', 'FS', 'SS', 'WR', 'RB'].includes(pos) ? 'athletic'
    : 'athletic') as AppearanceBody['type'];
  return {
    identity: {
      nickname: '',
      jerseyName: lastName,
      pronunciation: '',
      hometownCity: '',
      hometownState: '',
      hometownCountry: 'USA',
      birthYear: 2002,
      dominantHand: 'R',
      dominantFoot: 'R',
      jerseyNumber: numByPos[pos] ?? 22,
    },
    skin: {
      tone: pos === 'WR' ? 2 : 4, undertone: 'neutral',
      freckles: false, moles: false, birthmarks: false, scars: false,
      acne: 0, wrinkles: 0, sunExposure: 1, sweatShine: 1,
    },
    face: {
      preset: 1, headWidth: 0, headHeight: 0, jawWidth: 0, jawShape: 0,
      chinHeight: 0, chinWidth: 0, cheekboneHeight: 0, cheekFullness: 0,
      faceLength: 0, foreheadHeight: 0, foreheadWidth: 0,
    },
    eyes: {
      color: 0, heterochromia: false, colorRight: 0,
      size: 0, shape: 1, spacing: 0, eyelid: 0,
      eyebrowShape: 1, eyebrowThickness: 0, eyebrowColor: 1,
    },
    nose: {
      length: 0, width: 0, bridgeHeight: 0, bridgeWidth: 0,
      nostrilWidth: 0, tipShape: 0, tipProjection: 0,
    },
    mouth: {
      width: 0, lipThickness: 0, upperLipShape: 0, lowerLipShape: 0,
      smileStyle: 0, teethVisibility: 1,
    },
    ears: { size: 0, angle: 0, earlobe: 0 },
    hair: {
      style: pos === 'WR' ? 17 : 2, color: 1, highlights: -1, length: 1, fade: 1,
      curlPattern: 0, hairlineShape: 0, balding: 0,
    },
    facialHair: { style: pos === 'WR' ? 2 : 1, density: 1, color: 1, sideburns: 1 },
    body: {
      type: bodyType,
      shoulderWidth: 0, armSize: 0, chestSize: 0, waistSize: 0,
      legSize: 0, calfSize: 0, neckThickness: 0, handSize: 0,
    },
    tattoos: {
      locations: [], coverage: 0, style: 'none', primaryColor: 0, opacity: 2,
    },
    accessories: {
      headband: 'none', visor: 'none',
      armSleeves: 'none', legSleeves: 'none',
      gloves: 'standard', wristbands: 'none',
      socks: 'mid', cleats: 'mid', cleatColor: 0,
      mouthpiece: 'none', towel: false, handWarmer: false,
      eyeBlack: 0, chinStrap: 'standard',
    },
  };
}

export function defaultBiography(teamAbbr: string): BiographyData {
  return {
    birthplace: '',
    family: 'two_parent',
    personality: 'leader',
    motivation: 'legacy',
    favoriteTeam: teamAbbr,
    favoritePlayer: '',
    academicStrength: 'film_study',
    leadershipStyle: 'lead_by_example',
    mediaPersona: 'humble',
  };
}

// Deep clone an appearance (for editing drafts so we can cancel safely)
export function cloneAppearance(a: AppearanceData): AppearanceData {
  return JSON.parse(JSON.stringify(a)) as AppearanceData;
}
export function cloneBiography(b: BiographyData): BiographyData {
  return { ...b };
}

/**
 * Build a shared player identity from a career save so franchise import
 * can keep the same stableId, appearance, history, and role labels.
 * Used by franchise.ts (ratedPlayerFromCareer / prospectFromCareer / importCareerPlayer).
 */
export function sharedIdentityFromCareer(career: CareerSaveSlot): {
  stableId: string;
  origin: 'career';
  personality?: any;
  roleLabel: string;
  developmentOutlook: string;
  appearance?: any;
  history: any[];
  leadership?: number;
  mentorScore?: number;
  morale?: number;
  chemistry?: number;
  rolePreference?: string;
  contractMotivation?: string;
  schemePreferences?: string[];
  rivalries?: string[];
  personalGoals?: string[];
  health?: number;
  careerLegacy?: string;
  futureCoachEligible?: boolean;
  [key: string]: any;
} {
  const name = (career.playerName || `${career.firstName ?? ''} ${career.lastName ?? ''}`).trim() || 'Career Player';
  const stableId = `career-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${career.position}-${career.slotId ?? 1}`;
  const age = Math.max(18, career.season ? 21 + Math.max(0, career.season - (career.teamHistory?.[0]?.season ?? career.season)) : 21);
  const isPro = career.stage === 'pro' || career.level === 'Big League Football';
  return {
    stableId,
    origin: 'career',
    personality: career.biography?.personality ?? 'leader',
    roleLabel: career.depthChartRole
      ? `${career.depthChartRole} ${career.position}`
      : (isPro ? 'Pro contributor' : 'Prospect'),
    developmentOutlook: career.ovr >= 85 ? 'Established' : (career.ovr >= 75 ? 'Room to grow' : 'Developmental'),
    appearance: career.appearance,
    history: career.seasonStats ?? [],
    leadership: career.coachTrust ?? 60,
    mentorScore: (career.coachTrust ?? 50) >= 75 ? 70 : 40,
    morale: 70,
    chemistry: 70,
    rolePreference: career.position,
    contractMotivation: isPro ? 'Wants a fair role' : 'Looking for opportunity',
    schemePreferences: [career.archetype].filter(Boolean),
    rivalries: [],
    personalGoals: ['Contribute and develop'],
    health: career.attributes?.inj ?? 80,
    careerLegacy: `${career.seasonStats?.length ?? 0} recorded seasons`,
    futureCoachEligible: (career.attributes?.awr ?? 70) >= 82,
  };
}
