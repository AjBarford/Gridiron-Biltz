// CAREER MODE — Single-Player Career Save System
// ─────────────────────────────────────────────────────────────────────────────
// Phase 1: Hub, save file management, player creation.
// Pure data + functions for a career save system.
// No canvas / React / engine imports — GameEngine drives the UI on top.
// ─────────────────────────────────────────────────────────────────────────────

import { TEAMS } from './teams';
export const CAREER_STORAGE_KEY = 'gridiron_career_v1';
export const CAREER_SLOT_COUNT = 6;

export type CareerLevel = 'High School' | 'College' | 'NFL';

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

// ── Full save slot ───────────────────────────────────────────────────────────
export interface CareerSaveSlot {
  slotId: number;          // 1–6
  version: 1;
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
}

// ── Base attributes by position ──────────────────────────────────────────────
export function baseAttrForPos(pos: string): CareerAttributes {
  const base: CareerAttributes = {
    spd:72, str:68, awr:70, acc:70, agi:70, sta:80, inj:80,
    thp:65, tha:65, cat:68, rte:66, tak:66, psr:64, cov:64,
  };
  // Uses career-mode position labels (DE / LB / S) not the full roster Position union
  switch (pos) {
    case 'QB':  return { ...base, spd:66, awr:78, str:60, thp:74, tha:72 };
    case 'RB':  return { ...base, spd:80, acc:78, agi:78, str:74, cat:70 };
    case 'WR':  return { ...base, spd:82, acc:80, agi:76, cat:78, rte:72 };
    case 'TE':  return { ...base, spd:72, str:78, cat:72, rte:68, tak:68 };
    case 'DE':  return { ...base, spd:74, str:78, psr:74, tak:72 };
    case 'LB':  return { ...base, spd:74, str:74, tak:76, cov:66, psr:66 };
    case 'CB':  return { ...base, spd:82, agi:80, cov:76, tak:64 };
    case 'S':   return { ...base, spd:78, awr:78, cov:72, tak:72 };
    // Phase 2 extended positions
    case 'OT':  return { ...base, spd:60, str:88, awr:72, acc:72, agi:68, sta:82, inj:80 };
    case 'G':   return { ...base, spd:60, str:90, awr:70, acc:74, agi:70, sta:82, inj:80 };
    case 'C':   return { ...base, spd:62, str:86, awr:80, acc:74, agi:70, sta:82, inj:80 };
    case 'DT':  return { ...base, spd:66, str:88, psr:72, tak:76, agi:70, sta:80 };
    case 'EDGE': return { ...base, spd:76, str:80, psr:78, tak:72, agi:74, sta:80 };
    case 'OLB': return { ...base, spd:74, str:74, tak:72, cov:68, psr:68, awr:70 };
    case 'MLB': return { ...base, spd:70, str:80, tak:80, cov:64, awr:76 };
    case 'FS':  return { ...base, spd:80, awr:80, cov:74, tak:68, agi:76 };
    case 'SS':  return { ...base, spd:76, str:72, cov:70, tak:76, awr:74 };
    case 'K':   return { ...base, spd:68, awr:74, acc:82, str:66, sta:90 };
    case 'P':   return { ...base, spd:68, awr:72, acc:80, str:72, sta:90 };
    default:    return base;
  }
}

export function computeCareerOvr(attr: CareerAttributes): number {
  const vals = Object.values(attr) as number[];
  return Math.round(Math.min(99, Math.max(40, vals.reduce((a, b) => a + b, 0) / vals.length)));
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
    for (let i = 0; i < CAREER_SLOT_COUNT; i++) out[i] = parsed[i] ?? null;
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
}

export function createCareerSlot(
  slotId: number,
  playerName: string,
  position: string,
  archetype: string,
  teamAbbr: string,
  opts: CreateCareerOpts = {},
): CareerSaveSlot {
  const team = TEAMS.find(t => t.abbr === teamAbbr) ?? TEAMS[0]!;
  const limits = POSITION_BODY_LIMITS[position];
  const height = opts.height ?? limits?.defH ?? 73;
  const weight = opts.weight ?? limits?.defW ?? 215;
  const baseAttrs = baseAttrForPos(position);
  const attributes = bodyAttrAdjust(position, height, weight, baseAttrs);
  return {
    slotId,
    version: 1,
    lastPlayed: new Date().toISOString(),
    playerName,
    position,
    archetype,
    ovr: computeCareerOvr(attributes),
    level: 'NFL',
    teamAbbr: team.abbr,
    teamName: `${team.city} ${team.name}`,
    teamCity: team.city,
    season: 2026,
    xp: 0,
    xpToNext: 1000,
    attributes,
    seasonStats: [],
    awards: [],
    teamHistory: [{ season: 2026, abbr: team.abbr, city: team.city }],
    height,
    weight,
    isTwoWay: opts.isTwoWay ?? false,
    position2: opts.position2,
    archetype2: opts.archetype2,
  };
}

export function formatCareerDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
    });
  } catch { return '—'; }
}
