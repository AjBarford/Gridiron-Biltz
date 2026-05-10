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
  QB: ['Gunslinger', 'Scrambler', 'Field General', 'Game Manager'],
  RB: ['Elusive', 'Power', 'Speed Back', 'Receiving Back'],
  WR: ['Deep Threat', 'Possession', 'Slot', 'Route Technician'],
  TE: ['Receiving', 'Blocking', 'Hybrid'],
  DE: ['Pass Rusher', 'Run Stopper'],
  LB: ['Run Stopper', 'Hybrid', 'Ball Hawk'],
  CB: ['Ball Hawk', 'Hybrid', 'Run Stopper'],
  S:  ['Ball Hawk', 'Hybrid', 'Run Stopper'],
};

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
  return t[pos] ?? [["SPD",72],["AWR",70],["STR",68],["ACC",70],["AGI",70],["STA",80]];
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
  return d[arch] ?? 'Versatile player with balanced attributes';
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

export function createCareerSlot(
  slotId: number,
  playerName: string,
  position: string,
  archetype: string,
  teamAbbr: string,
): CareerSaveSlot {
  const team = TEAMS.find(t => t.abbr === teamAbbr) ?? TEAMS[0]!;
  const attributes = baseAttrForPos(position);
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
  };
}

export function formatCareerDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
    });
  } catch { return '—'; }
}
