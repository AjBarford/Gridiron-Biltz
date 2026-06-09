// careerTeams.ts — Fictional team data for Career Mode level-based team selection
// BLF (Big League Football) uses the existing TEAMS array from teams.ts.
// This file provides college and high school fictional teams with full identity,
// brand colors, stadium info, and procedural roster generation.
// HS season: 10 weeks regular season + 5 weeks postseason = 15 total.

export type ContenderTier = 'rebuilding' | 'developing' | 'playoff' | 'contender' | 'super';
export type MarketSize = 'small' | 'medium' | 'large';

export interface CollegeTeam {
  name: string;
  abbr: string;
  offScheme: string;
  defScheme: string;
  prestige: number; // 1–5
  record: { w: number; l: number };
  conference: string;
  mascot: string;
  stadium: string;
  fansName: string;
  primary: string;
  secondary: string;
  capacity: number;
}

export interface HSTeam {
  name: string;
  city: string;
  state: string;
  abbr: string;
  mascot: string;
  stadium: string;
  fansName: string;
  primary: string;
  secondary: string;
  capacity: number;
  offScheme: string;
  defScheme: string;
  record: { w: number; l: number };
}

// ── Procedural Roster Generation ──────────────────────────────────────────────

export interface CareerRosterPlayer {
  num: number;
  name: string;
  pos: string;
  ovr: number;
  isSenior?: boolean;
}

function mkRng(seed: number): () => number {
  let s = (seed ^ 0xdeadbeef) >>> 0;
  return () => {
    s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d);
    s = Math.imul(s ^ (s >>> 12), 0x297a2d39);
    s ^= s >>> 15;
    return (s >>> 0) / 0xffffffff;
  };
}

const HS_FIRST = ['Jake','Tyler','Marcus','Devon','Jordan','Chase','Malik','Donte','Caden',
  'Trey','Zach','Andre','Brandon','Caleb','Devin','Elijah','Finn','Gabriel','Hunter','Isaiah',
  'Javon','Kyle','Lance','Mason','Nathan','Omar','Preston','Quincy','Rory','Silas','Taron',
  'Victor','Wade','Xavier','Zion','Aiden','Blake','Connor','Damien','Evan','Felix','Grant',
  'Hayden','Ivan','Jace','Kai','Luke','Myles','Nolan','Owen'];
const HS_LAST = ['Williams','Johnson','Davis','Brown','Wilson','Moore','Taylor','Anderson',
  'Thomas','Jackson','White','Harris','Martin','Thompson','Garcia','Martinez','Robinson','Clark',
  'Rodriguez','Lewis','Lee','Walker','Hall','Allen','Young','Hernandez','King','Wright','Lopez',
  'Hill','Scott','Green','Adams','Baker','Gonzalez','Nelson','Carter','Mitchell','Perez',
  'Roberts','Turner','Phillips','Campbell','Parker','Evans','Edwards','Collins','Stewart',
  'Sanchez','Morris','Reed','Cook'];
const COL_FIRST = [...HS_FIRST,'Rashad','Terrell','Dominic','Armani','Kieran','Braylen','Tom','Ryan','Joey','Kyle','Matt','Matthew','Patrick','Daniel','George','Trey',
  'Jaxon','Dalton','Colton','Peyton','Demarco','Tavion','Noah','Eil','Pete','Francisco','Jose','Ken','Caleb','Zach','Devon','Quentin','Broderick','Laquan'];
const COL_LAST = [...HS_LAST,'Washington','Jefferson','Hamilton','Armstrong','Bennett','Allen',
  'Crawford','Dixon','Fitzgerald','Graham','Harrison','Jennings','Lancaster','Monroe','Downs','Johnson','Smith',
  'Norwood','Pennington','Quinlan','Rutherford','Tompson','Singleton','Townsend','Underwood'];

function rngName(rng: () => number, first: string[], last: string[]): string {
  const f = first[Math.floor(rng() * first.length)]!;
  const l = last[Math.floor(rng() * last.length)]!;
  return `${f[0]}. ${l}`;
}

const HS_SLOTS: Array<{ pos: string; count: number }> = [
  { pos:'QB', count:2 }, { pos:'RB', count:3 }, { pos:'WR', count:4 },
  { pos:'TE', count:1 }, { pos:'OL', count:5 }, { pos:'DL', count:3 },
  { pos:'LB', count:3 }, { pos:'CB', count:3 }, { pos:'S',  count:2 },
  { pos:'K',  count:1 },
];
const COL_SLOTS: Array<{ pos: string; count: number }> = [
  { pos:'QB', count:2 }, { pos:'RB', count:3 }, { pos:'WR', count:5 },
  { pos:'TE', count:2 }, { pos:'OL', count:5 }, { pos:'DL', count:4 },
  { pos:'LB', count:4 }, { pos:'CB', count:4 }, { pos:'S',  count:3 },
  { pos:'K',  count:1 },
];

export function buildHSRoster(team: HSTeam): CareerRosterPlayer[] {
  const { w, l } = team.record;
  const teamOvr = Math.round(42 + (w / (w + l || 1)) * 28); // 42–70
  const seed = team.name.split('').reduce((s, c) => s + c.charCodeAt(0), 0) * 17;
  const rng = mkRng(seed);
  const players: CareerRosterPlayer[] = [];
  let num = 1;
  const seniorQBStarts = w >= 7; // good teams = senior QB starts
  for (const slot of HS_SLOTS) {
    for (let i = 0; i < slot.count; i++) {
      const base = teamOvr + Math.round((rng() - 0.5) * 14);
      const ovr = Math.max(40, Math.min(72, base));
      const isSenior = slot.pos === 'QB' && (seniorQBStarts ? i === 0 : i === 1);
      players.push({
        num: num++, name: rngName(rng, HS_FIRST, HS_LAST),
        pos: slot.pos, ovr: isSenior ? Math.min(72, ovr + 4) : ovr, isSenior,
      });
    }
  }
  return players;
}

export function buildCollegeRoster(team: CollegeTeam): CareerRosterPlayer[] {
  const base = Math.round(55 + (team.prestige - 1) * 6); // pres1=55 … pres5=79
  const seed = team.abbr.split('').reduce((s, c) => s + c.charCodeAt(0), 0) * 137;
  const rng = mkRng(seed);
  const players: CareerRosterPlayer[] = [];
  let num = 1;
  for (const slot of COL_SLOTS) {
    for (let i = 0; i < slot.count; i++) {
      const ovr = Math.max(52, Math.min(84, base + Math.round((rng() - 0.5) * 16)));
      players.push({ num: num++, name: rngName(rng, COL_FIRST, COL_LAST), pos: slot.pos, ovr });
    }
  }
  return players;
}

// Lazy caches — rosters generated once per runtime
let _hsCache: Record<string, CareerRosterPlayer[]> | null = null;
let _colCache: Record<string, CareerRosterPlayer[]> | null = null;

export function getHSRoster(abbr: string): CareerRosterPlayer[] {
  if (!_hsCache) { _hsCache = {}; for (const t of HS_TEAMS) _hsCache[t.abbr] = buildHSRoster(t); }
  return _hsCache[abbr] ?? [];
}
export function getCollegeRoster(abbr: string): CareerRosterPlayer[] {
  if (!_colCache) { _colCache = {}; for (const t of COLLEGE_TEAMS) _colCache[t.abbr] = buildCollegeRoster(t); }
  return _colCache[abbr] ?? [];
}

/**
 * Returns the base OVR level for an HS or College team abbr.
 * Used by GameEngine's lookupRatings fallback so HS/College players have
 * level-appropriate (lower) ratings rather than the NFL default of 70.
 */
export function lookupCareerTeamOvr(abbr: string): number | undefined {
  const hs = HS_TEAMS.find(t => t.abbr === abbr);
  if (hs) { const { w, l } = hs.record; return Math.round(42 + (w / (w + l || 1)) * 28); }
  const col = COLLEGE_TEAMS.find(t => t.abbr === abbr);
  if (col) return Math.round(55 + (col.prestige - 1) * 6);
  return undefined;
}

/** Returns explicit brand colors for a career team (HS or College) by abbr. */
export function getCareerTeamColors(abbr: string): { primary: string; secondary: string } | undefined {
  const hs = HS_TEAMS.find(t => t.abbr === abbr);
  if (hs) return { primary: hs.primary, secondary: hs.secondary };
  const col = COLLEGE_TEAMS.find(t => t.abbr === abbr);
  if (col) return { primary: col.primary, secondary: col.secondary };
  return undefined;
}

// ── Date / Calendar Helpers ───────────────────────────────────────────────────

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function fmtDate(d: Date): string { return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`; }

/** First Monday of September (Labor Day) for a given year. */
export function laborDay(year: number): Date {
  const sep1 = new Date(year, 8, 1);
  const dow = sep1.getDay();
  return new Date(year, 8, 1 + (dow === 1 ? 0 : (8 - dow) % 7));
}

/** NFL kickoff = first Thursday after Labor Day (Labor Day is Monday, +3 = Thursday). */
export function nflKickoffDate(year: number): Date {
  const ld = laborDay(year);
  const d = new Date(ld);
  d.setDate(d.getDate() + 3);
  return d;
}

/** Human-readable date for a Franchise season week (NFL calendar). */
export function franchiseWeekToDate(season: number, week: number): string {
  const kickoff = nflKickoffDate(season);
  const d = new Date(kickoff);
  d.setDate(d.getDate() + (week - 1) * 7);
  return fmtDate(d);
}

/**
 * Human-readable date for a Career Mode game.
 * gameNum is 1-based (the nth game of the current season).
 */
export function careerGameDate(level: string, season: number, gameNum: number): string {
  if (level === 'High School') {
    // HS week 1 ≈ 3rd Friday of August
    const aug1 = new Date(season, 7, 1);
    const dow = aug1.getDay();
    const firstFri = new Date(season, 7, 1 + (5 - dow + 7) % 7);
    const d = new Date(firstFri);
    d.setDate(d.getDate() + 14 + (gameNum - 1) * 7);
    return fmtDate(d);
  }
  if (level === 'College') {
    // College week 1 ≈ last Saturday of August
    const aug25 = new Date(season, 7, 25);
    const dow = aug25.getDay();
    const d = new Date(season, 7, 25 + (6 - dow + 7) % 7);
    d.setDate(d.getDate() + (gameNum - 1) * 7);
    return fmtDate(d);
  }
  // BLF follows NFL schedule
  return franchiseWeekToDate(season, gameNum);
}

/** HS season label — weeks 1–10 regular season, 11–15 state playoffs. */
export function hsSeasonLabel(weekNum: number): string {
  return weekNum <= 10 ? `Week ${weekNum}  ·  Regular Season` : `Round ${weekNum - 10}  ·  State Playoffs`;
}

/** College season label — weeks 1–12 regular, 13+ bowl season. */
export function colSeasonLabel(weekNum: number): string {
  return weekNum <= 12 ? `Week ${weekNum}  ·  Regular Season` : `Bowl Week ${weekNum - 12}`;
}

// ── College teams ─────────────────────────────────────────────────────────────

export const COLLEGE_TEAMS: CollegeTeam[] = [
  // ── Prestige 5 — Elite Programs ───────────────────────────────────────────
  { name:'Westbrook University',        abbr:'WBU', offScheme:'Air Raid',        defScheme:'Man Coverage',  prestige:5, record:{w:11,l:2}, conference:'Western Athletic Conference',
    mascot:'Wildcats',     stadium:'Westbrook Stadium',         fansName:'Wildcat Nation',       primary:'#8b0000', secondary:'#d4af37', capacity:92000 },
  { name:'Pacific Ridge University',    abbr:'PRU', offScheme:'Vertical Attack', defScheme:'Zone Coverage', prestige:5, record:{w:12,l:1}, conference:'Pacific Athletic Conference',
    mascot:'Waves',        stadium:'Pacific Ridge Stadium',     fansName:'Wave Nation',          primary:'#003380', secondary:'#ffd700', capacity:88000 },
  { name:'Central State University',    abbr:'CSU', offScheme:'Balanced',        defScheme:'Hybrid',        prestige:5, record:{w:10,l:3}, conference:'Mid-American Conference',
    mascot:'Rams',         stadium:'Central State Stadium',     fansName:'Ram Nation',           primary:'#004225', secondary:'#ffffff', capacity:78000 },
  { name:'Northland University',        abbr:'NLU', offScheme:'RPO-focused',     defScheme:'Blitz Heavy',   prestige:5, record:{w:11,l:1}, conference:'Northern Plains Conference',
    mascot:'Eagles',       stadium:'Northland Stadium',         fansName:'Eagle Country',        primary:'#001e4d', secondary:'#c9a84c', capacity:76000 },
  // ── Prestige 4 — Strong Programs ──────────────────────────────────────────
  { name:'Coastal Atlantic University', abbr:'CAU', offScheme:'West Coast',      defScheme:'Zone Coverage', prestige:4, record:{w:9,l:3},  conference:'Atlantic Coast Conference',
    mascot:'Gulls',        stadium:'Coastal Atlantic Stadium',  fansName:'Gull Nation',          primary:'#1d3461', secondary:'#d4af37', capacity:62000 },
  { name:'Meridian University',         abbr:'MRU', offScheme:'Balanced',        defScheme:'Hybrid',        prestige:4, record:{w:8,l:4},  conference:'Southern Conference',
    mascot:'Warriors',     stadium:'Meridian Stadium',          fansName:'Warrior Nation',       primary:'#9e1b32', secondary:'#808080', capacity:58000 },
  { name:'Blue Ridge University',       abbr:'BRU', offScheme:'Vertical Attack', defScheme:'Man Coverage',  prestige:4, record:{w:9,l:4},  conference:'Ridge Valley Conference',
    mascot:'Eagles',       stadium:'Blue Ridge Stadium',        fansName:'Eagle Nation',         primary:'#0033a0', secondary:'#ffffff', capacity:56000 },
  { name:'Great Lakes University',      abbr:'GLU', offScheme:'Run Heavy',       defScheme:'Zone Coverage', prestige:4, record:{w:8,l:5},  conference:'Great Lakes Conference',
    mascot:'Bulls',        stadium:'Great Lakes Stadium',       fansName:'Bull Nation',          primary:'#002244', secondary:'#ffd700', capacity:54000 },
  { name:'Western Valley University',   abbr:'WVU', offScheme:'RPO-focused',     defScheme:'Hybrid',        prestige:4, record:{w:9,l:3},  conference:'Mountain West Conference',
    mascot:'Mountaineers', stadium:'Western Valley Stadium',    fansName:'Mountaineer Nation',   primary:'#002e5d', secondary:'#c9a84c', capacity:52000 },
  { name:'Southland University',        abbr:'SLU', offScheme:'Run Heavy',       defScheme:'Blitz Heavy',   prestige:4, record:{w:8,l:4},  conference:'Southland Athletic Conference',
    mascot:'Knights',      stadium:'Southland Stadium',         fansName:'Knight Nation',        primary:'#006400', secondary:'#ffffff', capacity:50000 },
  // ── Prestige 3 — Solid Mid-Major Programs ─────────────────────────────────
  { name:'Riverdale University',        abbr:'RDU', offScheme:'Air Raid',        defScheme:'Zone Coverage', prestige:3, record:{w:7,l:5},  conference:'River Valley Conference',
    mascot:'Foxes',        stadium:'Riverdale Stadium',         fansName:'Fox Pack',             primary:'#860038', secondary:'#d4af37', capacity:42000 },
  { name:'Capitol University',          abbr:'CPU', offScheme:'Balanced',        defScheme:'Hybrid',        prestige:3, record:{w:6,l:6},  conference:'Capitol Athletic Conference',
    mascot:'Tigers',       stadium:'Capitol Stadium',           fansName:'Tiger Nation',         primary:'#c8102e', secondary:'#003087', capacity:38000 },
  { name:'Mountain Peak University',    abbr:'MPU', offScheme:'Vertical Attack', defScheme:'Man Coverage',  prestige:3, record:{w:7,l:5},  conference:'Mountain Peak Conference',
    mascot:'Falcons',      stadium:'Mountain Peak Stadium',     fansName:'Falcon Nation',        primary:'#f47321', secondary:'#000000', capacity:36000 },
  { name:'Lakeside University',         abbr:'LKU', offScheme:'West Coast',      defScheme:'Zone Coverage', prestige:3, record:{w:6,l:6},  conference:'Lakeside Conference',
    mascot:'Sharks',       stadium:'Lakeside Stadium',          fansName:'Shark Nation',         primary:'#005f8e', secondary:'#00b5e2', capacity:34000 },
  { name:'Eastern Shore University',    abbr:'ESU', offScheme:'Balanced',        defScheme:'Hybrid',        prestige:3, record:{w:7,l:5},  conference:'Eastern Shore Conference',
    mascot:'Herons',       stadium:'Eastern Shore Stadium',     fansName:'Heron Nation',         primary:'#00796b', secondary:'#d4af37', capacity:32000 },
  { name:'Redwood University',          abbr:'RWU', offScheme:'Run Heavy',       defScheme:'Zone Coverage', prestige:3, record:{w:6,l:6},  conference:'Pacific West Conference',
    mascot:'Owls',         stadium:'Redwood Stadium',           fansName:'Owl Country',          primary:'#228b22', secondary:'#c9a84c', capacity:30000 },
  { name:'Iron Gate University',        abbr:'IGU', offScheme:'Balanced',        defScheme:'Blitz Heavy',   prestige:3, record:{w:7,l:5},  conference:'Iron Belt Conference',
    mascot:'Bulldogs',     stadium:'Iron Gate Stadium',         fansName:'Bulldog Nation',       primary:'#2c3e50', secondary:'#c9a84c', capacity:28000 },
  { name:'Gulf Coast University',       abbr:'GCU', offScheme:'Air Raid',        defScheme:'Zone Coverage', prestige:3, record:{w:6,l:6},  conference:'Gulf Coast Conference',
    mascot:'Marlins',      stadium:'Gulf Coast Stadium',        fansName:'Marlin Nation',        primary:'#003087', secondary:'#009c4e', capacity:26000 },
  // ── Prestige 2 — Developing Programs ──────────────────────────────────────
  { name:'Prairie State University',    abbr:'PSU', offScheme:'Balanced',        defScheme:'Man Coverage',  prestige:2, record:{w:5,l:7},  conference:'Prairie Conference',
    mascot:'Bison',        stadium:'Prairie State Stadium',     fansName:'Bison Nation',         primary:'#003087', secondary:'#c9a84c', capacity:22000 },
  { name:'Midlands University',         abbr:'MDU', offScheme:'Run Heavy',       defScheme:'Hybrid',        prestige:2, record:{w:4,l:8},  conference:'Midlands Conference',
    mascot:'Wolves',       stadium:'Midlands Stadium',          fansName:'Wolf Pack',            primary:'#1a1a2e', secondary:'#c9a84c', capacity:20000 },
  { name:'Thunder Ridge University',    abbr:'TRU', offScheme:'Vertical Attack', defScheme:'Zone Coverage', prestige:2, record:{w:5,l:7},  conference:'Mountain East Conference',
    mascot:'Grizzlies',    stadium:'Thunder Ridge Stadium',     fansName:'Grizzly Nation',       primary:'#8b0000', secondary:'#c9a84c', capacity:18000 },
  { name:'Pinecrest University',        abbr:'PCU', offScheme:'Balanced',        defScheme:'Man Coverage',  prestige:2, record:{w:4,l:8},  conference:'Pine Belt Conference',
    mascot:'Foxes',        stadium:'Pinecrest Stadium',         fansName:'Fox Nation',           primary:'#006400', secondary:'#ffd700', capacity:16000 },
  { name:'Emerald Valley University',   abbr:'EVU', offScheme:'West Coast',      defScheme:'Zone Coverage', prestige:2, record:{w:5,l:7},  conference:'Emerald Coast Conference',
    mascot:'Vipers',       stadium:'Emerald Valley Stadium',    fansName:'Viper Nation',         primary:'#003087', secondary:'#009c4e', capacity:18000 },
  { name:'Harborview University',       abbr:'HVU', offScheme:'Balanced',        defScheme:'Hybrid',        prestige:2, record:{w:4,l:8},  conference:'Harbor Athletic Conference',
    mascot:'Anchors',      stadium:'Harbor Stadium',            fansName:'Anchor Nation',        primary:'#002244', secondary:'#c9a84c', capacity:16000 },
  // ── Prestige 1 — Rebuilding / Underdog Programs ───────────────────────────
  { name:'Crystal Lake University',     abbr:'CLU', offScheme:'Air Raid',        defScheme:'Zone Coverage', prestige:1, record:{w:3,l:9},  conference:'Northwoods Conference',
    mascot:'Bears',        stadium:'Crystal Lake Stadium',      fansName:'Bear Country',         primary:'#002244', secondary:'#c9a84c', capacity:14000 },
  { name:'Summit State University',     abbr:'SSU', offScheme:'Balanced',        defScheme:'Man Coverage',  prestige:1, record:{w:2,l:10}, conference:'Summit Conference',
    mascot:'Stallions',    stadium:'Summit State Stadium',      fansName:'Stallion Nation',      primary:'#6b2d3e', secondary:'#c9a84c', capacity:12000 },
  { name:'Ironwood University',         abbr:'IWU', offScheme:'Run Heavy',       defScheme:'Hybrid',        prestige:1, record:{w:3,l:9},  conference:'Ironwood Conference',
    mascot:'Lumberjacks',  stadium:'Ironwood Stadium',          fansName:'Lumberjack Nation',    primary:'#228b22', secondary:'#d2691e', capacity:12000 },
  { name:'Fort Carson University',      abbr:'FCU', offScheme:'RPO-focused',     defScheme:'Zone Coverage', prestige:1, record:{w:2,l:10}, conference:'Fort Belt Conference',
    mascot:'Mustangs',     stadium:'Fort Carson Stadium',       fansName:'Mustang Nation',       primary:'#1a1a2e', secondary:'#c9a84c', capacity:12000 },
  { name:'Creekside University',        abbr:'CKU', offScheme:'Balanced',        defScheme:'Man Coverage',  prestige:1, record:{w:3,l:9},  conference:'Creek Valley Conference',
    mascot:'Catfish',      stadium:'Creekside Stadium',         fansName:'Catfish Nation',       primary:'#003087', secondary:'#c9a84c', capacity:12000 },
  { name:'Ashford University',          abbr:'ASU', offScheme:'West Coast',      defScheme:'Hybrid',        prestige:1, record:{w:2,l:10}, conference:'Ashford Athletic Conference',
    mascot:'Ospreys',      stadium:'Ashford Stadium',           fansName:'Osprey Nation',        primary:'#001e4d', secondary:'#c9a84c', capacity:12000 },
  { name:'Stonegate University',        abbr:'SGU', offScheme:'Balanced',        defScheme:'Zone Coverage', prestige:1, record:{w:3,l:9},  conference:'Stonegate Conference',
    mascot:'Rocks',        stadium:'Stonegate Stadium',         fansName:'Rock Nation',          primary:'#2c3e50', secondary:'#c9a84c', capacity:11000 },
  { name:'National Tech University',    abbr:'NTU', offScheme:'RPO-focused',     defScheme:'Blitz Heavy',   prestige:1, record:{w:1,l:11}, conference:'Technical Conference',
    mascot:'Techies',      stadium:'National Tech Stadium',     fansName:'Tech Nation',          primary:'#003087', secondary:'#c9a84c', capacity:10000 },
  // ── Additional Prestige 5 ──────────────────────────────────────────────────
  { name:'Empire State University',     abbr:'EMU', offScheme:'Air Raid',        defScheme:'Hybrid',        prestige:5, record:{w:12,l:1}, conference:'Empire Athletic Conference',
    mascot:'Lions',        stadium:'Empire State Stadium',      fansName:'Lion Nation',          primary:'#002244', secondary:'#c41e3a', capacity:95000 },
  { name:'Lone Star University',        abbr:'LSU', offScheme:'RPO-focused',     defScheme:'Blitz Heavy',   prestige:5, record:{w:11,l:2}, conference:'Texas Elite Conference',
    mascot:'Longhorns',    stadium:'Lone Star Stadium',         fansName:'Longhorn Nation',      primary:'#8b5a00', secondary:'#bf8f00', capacity:90000 },
  // ── Additional Prestige 4 ──────────────────────────────────────────────────
  { name:'Garden State University',     abbr:'GSU', offScheme:'Balanced',        defScheme:'Man Coverage',  prestige:4, record:{w:9,l:3},  conference:'Eastern Metro Conference',
    mascot:'Guardians',    stadium:'Garden State Stadium',      fansName:'Guardian Nation',      primary:'#003087', secondary:'#d4af37', capacity:60000 },
  { name:'Hudson Valley University',    abbr:'HVU', offScheme:'West Coast',      defScheme:'Zone Coverage', prestige:4, record:{w:8,l:4},  conference:'Hudson Athletic Conference',
    mascot:'Hawks',        stadium:'Hudson Valley Stadium',     fansName:'Hawk Nation',          primary:'#8b0000', secondary:'#c9a84c', capacity:56000 },
  { name:'Alamo State University',      abbr:'ASU', offScheme:'Run Heavy',       defScheme:'Hybrid',        prestige:4, record:{w:9,l:4},  conference:'Southern Plains Conference',
    mascot:'Generals',     stadium:'Alamo State Stadium',       fansName:'General Nation',       primary:'#002244', secondary:'#c9a84c', capacity:58000 },
  { name:'Atlantic Metro University',   abbr:'AMU', offScheme:'Vertical Attack', defScheme:'Man Coverage',  prestige:4, record:{w:8,l:4},  conference:'Atlantic Metro Conference',
    mascot:'Eagles',       stadium:'Atlantic Metro Stadium',    fansName:'Eagle Nation',         primary:'#003087', secondary:'#c9a84c', capacity:54000 },
  // ── Additional Prestige 3 ──────────────────────────────────────────────────
  { name:'Finger Lakes University',     abbr:'FLU', offScheme:'Balanced',        defScheme:'Zone Coverage', prestige:3, record:{w:7,l:5},  conference:'Empire North Conference',
    mascot:'Raptors',      stadium:'Finger Lakes Stadium',      fansName:'Raptor Nation',        primary:'#001e4d', secondary:'#c9a84c', capacity:38000 },
  { name:'Metro City University',       abbr:'MCU', offScheme:'Air Raid',        defScheme:'Hybrid',        prestige:3, record:{w:6,l:6},  conference:'Metropolitan Conference',
    mascot:'Skyline',      stadium:'Metro City Stadium',        fansName:'Metro Faithful',       primary:'#003087', secondary:'#c9a84c', capacity:36000 },
  { name:'Jersey Coast University',     abbr:'JCU', offScheme:'West Coast',      defScheme:'Zone Coverage', prestige:3, record:{w:7,l:5},  conference:'Coastal Athletic Conference',
    mascot:'Waves',        stadium:'Jersey Coast Stadium',      fansName:'Wave Nation',          primary:'#005f8e', secondary:'#c9a84c', capacity:34000 },
  { name:'Red River University',        abbr:'RRU', offScheme:'Run Heavy',       defScheme:'Blitz Heavy',   prestige:3, record:{w:7,l:5},  conference:'Red River Conference',
    mascot:'Bulls',        stadium:'Red River Stadium',         fansName:'Bull Nation',          primary:'#8b0000', secondary:'#d4af37', capacity:36000 },
  { name:'Capital Tech University',     abbr:'CTU', offScheme:'RPO-focused',     defScheme:'Hybrid',        prestige:3, record:{w:6,l:6},  conference:'Technology Athletic Conference',
    mascot:'Rockets',      stadium:'Capital Tech Stadium',      fansName:'Rocket Nation',        primary:'#003087', secondary:'#c9a84c', capacity:32000 },
  // ── Additional Prestige 2 ──────────────────────────────────────────────────
  { name:'Niagara State University',    abbr:'NSU', offScheme:'Balanced',        defScheme:'Man Coverage',  prestige:2, record:{w:5,l:7},  conference:'Niagara Conference',
    mascot:'Thunderhawks', stadium:'Niagara State Stadium',     fansName:'Thunderhawk Nation',   primary:'#003087', secondary:'#00b5e2', capacity:20000 },
  { name:'South Jersey University',     abbr:'SJU', offScheme:'Vertical Attack', defScheme:'Zone Coverage', prestige:2, record:{w:5,l:7},  conference:'Garden Conference',
    mascot:'Hammers',      stadium:'South Jersey Stadium',      fansName:'Hammer Nation',        primary:'#8b0000', secondary:'#c9a84c', capacity:18000 },
  { name:'West Texas University',       abbr:'WTU', offScheme:'Run Heavy',       defScheme:'Hybrid',        prestige:2, record:{w:4,l:8},  conference:'West Plains Conference',
    mascot:'Outlaws',      stadium:'West Texas Stadium',        fansName:'Outlaw Country',       primary:'#8b4500', secondary:'#c9a84c', capacity:16000 },
  { name:'Coastal Bay University',      abbr:'CBU', offScheme:'West Coast',      defScheme:'Zone Coverage', prestige:2, record:{w:5,l:7},  conference:'Coastal Bay Conference',
    mascot:'Terns',        stadium:'Coastal Bay Stadium',       fansName:'Tern Nation',          primary:'#003087', secondary:'#009c4e', capacity:16000 },
  // ── Additional Prestige 1 ──────────────────────────────────────────────────
  { name:'Bronx State University',      abbr:'BXU', offScheme:'Air Raid',        defScheme:'Zone Coverage', prestige:1, record:{w:3,l:9},  conference:'Metro State Conference',
    mascot:'Wolverines',   stadium:'Bronx State Stadium',       fansName:'Wolverine Nation',     primary:'#002244', secondary:'#c9a84c', capacity:12000 },
  { name:'Queensbridge University',     abbr:'QBU', offScheme:'Balanced',        defScheme:'Hybrid',        prestige:1, record:{w:2,l:10}, conference:'Empire Metro Conference',
    mascot:'Knights',      stadium:'Queensbridge Stadium',      fansName:'Knight Nation',        primary:'#6b2d3e', secondary:'#c9a84c', capacity:10000 },
  { name:'Pioneer Valley University',   abbr:'PVU', offScheme:'Run Heavy',       defScheme:'Man Coverage',  prestige:1, record:{w:3,l:9},  conference:'Pioneer Athletic Conference',
    mascot:'Pioneers',     stadium:'Pioneer Valley Stadium',    fansName:'Pioneer Nation',       primary:'#003087', secondary:'#c9a84c', capacity:12000 },
  { name:'Liberty Tech University',     abbr:'LTU', offScheme:'RPO-focused',     defScheme:'Blitz Heavy',   prestige:1, record:{w:2,l:10}, conference:'Liberty Conference',
    mascot:'Rockets',      stadium:'Liberty Tech Stadium',      fansName:'Rocket Nation',        primary:'#001f5b', secondary:'#c9a84c', capacity:10000 },
];

// ── High School teams ─────────────────────────────────────────────────────────
// 53 programs. Regular season = 10 weeks; postseason = 5 weeks (state playoffs).
// Senior QB starts if team has 7+ wins (good program); otherwise senior is the backup.

export const HS_TEAMS: HSTeam[] = [
  // ── Elite / Top Programs ─────────────────────────────────────────────────
  { name:'Eastside Prep',          city:'Eastside',        state:'TX', abbr:'ESP', mascot:'Eagles',       stadium:'Eagle Stadium',                fansName:'Eagle Nation',         primary:'#1a3564', secondary:'#d4af37', capacity:6800,  offScheme:'Air Raid',        defScheme:'Man Coverage',  record:{w:12,l:0} },
  { name:'Highland Park Prep',     city:'Highland Park',   state:'TX', abbr:'HPP', mascot:'Trojans',      stadium:'Highland Park Stadium',        fansName:'Trojan Legion',        primary:'#8b0000', secondary:'#c0c0c0', capacity:7200,  offScheme:'Air Raid',        defScheme:'Zone Coverage', record:{w:11,l:1} },
  { name:'North Ridge High',       city:'North Ridge',     state:'PA', abbr:'NRH', mascot:'Wolverines',   stadium:'North Ridge Athletic Complex', fansName:'Wolverine Pack',       primary:'#00274c', secondary:'#ffcb05', capacity:6500,  offScheme:'Balanced',        defScheme:'Zone Coverage', record:{w:11,l:1} },
  { name:'Valley Central High',    city:'Valley City',     state:'CA', abbr:'VCH', mascot:'Panthers',     stadium:'Valley Central Stadium',       fansName:'Panther Nation',       primary:'#002244', secondary:'#ffd700', capacity:7800,  offScheme:'Run Heavy',       defScheme:'Hybrid',        record:{w:10,l:2} },
  { name:'Riverside High',         city:'Riverside',       state:'FL', abbr:'RIH', mascot:'Chargers',     stadium:'Riverside Field',              fansName:'Charger Nation',       primary:'#0033a0', secondary:'#ffd700', capacity:6200,  offScheme:'Vertical Attack', defScheme:'Man Coverage',  record:{w:10,l:2} },
  { name:'Bayside Prep',           city:'Bayside',         state:'WA', abbr:'BSP', mascot:'Seahawks',     stadium:'Bayside Field',                fansName:'Seahawk Nation',       primary:'#002244', secondary:'#69be28', capacity:5500,  offScheme:'Air Raid',        defScheme:'Man Coverage',  record:{w:10,l:2} },
  { name:'Pinehurst Academy',      city:'Pinehurst',       state:'NC', abbr:'PNA', mascot:'Cardinals',    stadium:'Cardinal Field',               fansName:'Cardinal Nation',      primary:'#9e1b32', secondary:'#ffffff', capacity:5200,  offScheme:'Vertical Attack', defScheme:'Man Coverage',  record:{w:9,l:2} },
  { name:'Lakewood Academy',       city:'Lakewood',        state:'OH', abbr:'LKA', mascot:'Warriors',     stadium:'Warrior Field at Lakewood',    fansName:'Warrior Nation',       primary:'#003087', secondary:'#c9a84c', capacity:5800,  offScheme:'West Coast',      defScheme:'Zone Coverage', record:{w:9,l:3} },
  { name:'West Pines High',        city:'West Pines',      state:'GA', abbr:'WPH', mascot:'Tigers',       stadium:'West Pines Stadium',           fansName:'Tiger Country',        primary:'#f47321', secondary:'#003087', capacity:8000,  offScheme:'Run Heavy',       defScheme:'Zone Coverage', record:{w:9,l:3} },
  { name:'Thornwood Prep',         city:'Thornwood',       state:'IL', abbr:'TWP', mascot:'Knights',      stadium:'Thornwood Field',              fansName:'Knight Nation',        primary:'#1a1a2e', secondary:'#c9a84c', capacity:5500,  offScheme:'Balanced',        defScheme:'Hybrid',        record:{w:9,l:2} },
  // ── Solid Mid-Tier ────────────────────────────────────────────────────────
  { name:'Sunset Valley High',     city:'Sunset Valley',   state:'AZ', abbr:'SVH', mascot:'Coyotes',      stadium:'Sunset Valley Stadium',        fansName:'Coyote Country',       primary:'#c8102e', secondary:'#003087', capacity:4800,  offScheme:'Air Raid',        defScheme:'Zone Coverage', record:{w:8,l:3} },
  { name:'Northgate Academy',      city:'Northgate',       state:'CA', abbr:'NGA', mascot:'Mustangs',     stadium:'Mustang Field',                fansName:'Mustang Nation',       primary:'#003087', secondary:'#c9a84c', capacity:5000,  offScheme:'West Coast',      defScheme:'Zone Coverage', record:{w:8,l:3} },
  { name:'Hoboken Central',        city:'Hoboken',         state:'NJ', abbr:'HBC', mascot:'Bulldogs',     stadium:'Hoboken Central Field',        fansName:'Bulldog Faithful',     primary:'#002f6c', secondary:'#c41e3a', capacity:3200,  offScheme:'RPO-focused',     defScheme:'Blitz Heavy',   record:{w:8,l:4} },
  { name:'Oakmont Academy',        city:'Oakmont',         state:'PA', abbr:'OKA', mascot:'Falcons',      stadium:'Oakmont Field',                fansName:'Falcon Nation',        primary:'#003153', secondary:'#c9a84c', capacity:5800,  offScheme:'Vertical Attack', defScheme:'Man Coverage',  record:{w:8,l:3} },
  { name:'East Ridge Prep',        city:'East Ridge',      state:'TN', abbr:'ERP', mascot:'Wildcats',     stadium:'East Ridge Field',             fansName:'Wildcat Nation',       primary:'#4a235a', secondary:'#f5a623', capacity:5200,  offScheme:'Balanced',        defScheme:'Hybrid',        record:{w:7,l:3} },
  { name:'Franklin Prep',          city:'Franklin',        state:'TN', abbr:'FNP', mascot:'Stallions',    stadium:'Franklin Field',               fansName:'Stallion Nation',      primary:'#001f5b', secondary:'#c9a84c', capacity:4800,  offScheme:'Balanced',        defScheme:'Hybrid',        record:{w:7,l:3} },
  { name:'Cedar Falls High',       city:'Cedar Falls',     state:'IA', abbr:'CFH', mascot:'Raiders',      stadium:'Cedar Falls Stadium',          fansName:'Raider Nation',        primary:'#2a2a2a', secondary:'#c0c0c0', capacity:5600,  offScheme:'Run Heavy',       defScheme:'Zone Coverage', record:{w:7,l:4} },
  { name:'Springdale High',        city:'Springdale',      state:'AR', abbr:'SPG', mascot:'Steers',       stadium:'Springdale Stadium',           fansName:'Steer Country',        primary:'#b31b1b', secondary:'#ffffff', capacity:4400,  offScheme:'Run Heavy',       defScheme:'Hybrid',        record:{w:7,l:4} },
  { name:'Hillcrest High',         city:'Hillcrest',       state:'CO', abbr:'HCH', mascot:'Bears',        stadium:'Bear Den at Hillcrest',        fansName:'Bear Nation',          primary:'#2c3e50', secondary:'#e74c3c', capacity:4200,  offScheme:'Balanced',        defScheme:'Hybrid',        record:{w:6,l:4} },
  { name:'Millbrook High',         city:'Millbrook',       state:'NY', abbr:'MBH', mascot:'Giants',       stadium:'Millbrook Field',              fansName:'Giant Country',        primary:'#002244', secondary:'#c41e3a', capacity:3800,  offScheme:'RPO-focused',     defScheme:'Man Coverage',  record:{w:6,l:4} },
  { name:'Clearwater High',        city:'Clearwater',      state:'FL', abbr:'CLH', mascot:'Sharks',       stadium:'Clearwater Athletic Complex',  fansName:'Shark Tank',           primary:'#005f8e', secondary:'#009c4e', capacity:5600,  offScheme:'Run Heavy',       defScheme:'Hybrid',        record:{w:7,l:4} },
  { name:'Riverview Academy',      city:'Riverview',       state:'MI', abbr:'RVA', mascot:'Grizzlies',    stadium:'Riverview Field',              fansName:'Grizzly Pack',         primary:'#003153', secondary:'#c9a84c', capacity:4600,  offScheme:'West Coast',      defScheme:'Man Coverage',  record:{w:6,l:4} },
  { name:'Desert Ridge High',      city:'Desert Ridge',    state:'AZ', abbr:'DRH', mascot:'Scorpions',    stadium:'Desert Ridge Stadium',         fansName:'Scorpion Nation',      primary:'#c8102e', secondary:'#f5a623', capacity:4800,  offScheme:'Air Raid',        defScheme:'Zone Coverage', record:{w:6,l:5} },
  // ── Developing Programs ───────────────────────────────────────────────────
  { name:'Maplewood High',         city:'Maplewood',       state:'NJ', abbr:'MWH', mascot:'Storm',        stadium:'Maplewood Field',              fansName:'Storm Front',          primary:'#001e4d', secondary:'#00b5e2', capacity:3600,  offScheme:'Balanced',        defScheme:'Zone Coverage', record:{w:5,l:5} },
  { name:'Greenfield High',        city:'Greenfield',      state:'MA', abbr:'GFH', mascot:'Hornets',      stadium:'Hornets Nest',                 fansName:'Hornet Nation',        primary:'#006400', secondary:'#ffd700', capacity:3400,  offScheme:'Run Heavy',       defScheme:'Zone Coverage', record:{w:5,l:5} },
  { name:'Southern Pines High',    city:'Southern Pines',  state:'NC', abbr:'SPN', mascot:'Lumberjacks',  stadium:'Pines Stadium',                fansName:'Lumberjack Nation',    primary:'#228b22', secondary:'#d2691e', capacity:3200,  offScheme:'RPO-focused',     defScheme:'Hybrid',        record:{w:4,l:6} },
  { name:'Stonewall Academy',      city:'Stonewall',       state:'LA', abbr:'SWA', mascot:'Rebels',       stadium:'Stonewall Field',              fansName:'Rebel Nation',         primary:'#8b0000', secondary:'#d4af37', capacity:3600,  offScheme:'Run Heavy',       defScheme:'Zone Coverage', record:{w:5,l:6} },
  { name:'Westmont High',          city:'Westmont',        state:'CA', abbr:'WMH', mascot:'Pioneers',     stadium:'Westmont Field',               fansName:'Pioneer Nation',       primary:'#1e4d99', secondary:'#f5a623', capacity:3200,  offScheme:'Air Raid',        defScheme:'Man Coverage',  record:{w:4,l:6} },
  { name:'Harbor Lights Academy',  city:'Harbor City',     state:'MD', abbr:'HLA', mascot:'Sailors',      stadium:'Harbor Field',                 fansName:'Sailor Nation',        primary:'#003087', secondary:'#c9a84c', capacity:2800,  offScheme:'West Coast',      defScheme:'Man Coverage',  record:{w:4,l:7} },
  { name:'Creekwood Prep',         city:'Creekwood',       state:'TX', abbr:'CWP', mascot:'Rams',         stadium:'Creekwood Athletic Complex',   fansName:'Ram Nation',           primary:'#862633', secondary:'#d4af37', capacity:3000,  offScheme:'Balanced',        defScheme:'Hybrid',        record:{w:3,l:7} },
  // ── Rebuilding ────────────────────────────────────────────────────────────
  { name:'Blue Ridge High',        city:'Blue Ridge',      state:'VA', abbr:'BRiH',mascot:'Mountaineers', stadium:'Blue Ridge Stadium',           fansName:'Mountaineer Nation',   primary:'#002e5d', secondary:'#f5d547', capacity:2600,  offScheme:'Run Heavy',       defScheme:'Zone Coverage', record:{w:3,l:8} },
  { name:'Silverdale High',        city:'Silverdale',      state:'WA', abbr:'SDH', mascot:'Huskies',      stadium:'Silverdale Field',             fansName:'Husky Nation',         primary:'#32006e', secondary:'#c0c0c0', capacity:2400,  offScheme:'Balanced',        defScheme:'Hybrid',        record:{w:2,l:8} },
  { name:'Rustic Ridge Academy',   city:'Rustic Ridge',    state:'WY', abbr:'RRA', mascot:'Rattlers',     stadium:'Rustic Ridge Field',           fansName:'Rattler Nation',       primary:'#4a235a', secondary:'#d4af37', capacity:2000,  offScheme:'RPO-focused',     defScheme:'Blitz Heavy',   record:{w:1,l:9} },
  // ── NY / NJ Metro ─────────────────────────────────────────────────────────
  { name:'Queens Prep Academy',    city:'Queens',          state:'NY', abbr:'QPA', mascot:'Knights',      stadium:'Queens Prep Field',            fansName:'Knight Legion',        primary:'#002f6c', secondary:'#c9a84c', capacity:7000,  offScheme:'Air Raid',        defScheme:'Zone Coverage', record:{w:11,l:1} },
  { name:'Brooklyn Tech High',     city:'Brooklyn',        state:'NY', abbr:'BTH', mascot:'Engineers',    stadium:'Brooklyn Tech Field',          fansName:'Tech Nation',          primary:'#001f5b', secondary:'#c0973a', capacity:6800,  offScheme:'Balanced',        defScheme:'Hybrid',        record:{w:10,l:2} },
  { name:'Long Island Central',    city:'Hempstead',       state:'NY', abbr:'LIC', mascot:'Lions',        stadium:'Lion Field at LI',             fansName:'Lion Pride',           primary:'#003087', secondary:'#c9a84c', capacity:6200,  offScheme:'West Coast',      defScheme:'Man Coverage',  record:{w:9,l:3} },
  { name:'Hudson Catholic Prep',   city:'Yonkers',         state:'NY', abbr:'HCP', mascot:'Hawks',        stadium:'Hudson Catholic Field',        fansName:'Hawk Nation',          primary:'#8b0000', secondary:'#c9a84c', capacity:5600,  offScheme:'RPO-focused',     defScheme:'Blitz Heavy',   record:{w:8,l:4} },
  { name:'Buffalo East High',      city:'Buffalo',         state:'NY', abbr:'BEH', mascot:'Bulls',        stadium:'Buffalo East Stadium',         fansName:'Bull Run',             primary:'#003087', secondary:'#c9a84c', capacity:5000,  offScheme:'Run Heavy',       defScheme:'Hybrid',        record:{w:7,l:4} },
  { name:'Garden State Prep',      city:'Newark',          state:'NJ', abbr:'GSP', mascot:'Guardians',    stadium:'Garden State Field',           fansName:'Guardian Nation',      primary:'#003087', secondary:'#d4af37', capacity:6800,  offScheme:'Vertical Attack', defScheme:'Man Coverage',  record:{w:10,l:2} },
  { name:'Jersey Shore Academy',   city:'Toms River',      state:'NJ', abbr:'JSA', mascot:'Waves',        stadium:'Shore Field',                  fansName:'Wave Nation',          primary:'#005f8e', secondary:'#c9a84c', capacity:5800,  offScheme:'Balanced',        defScheme:'Zone Coverage', record:{w:8,l:3} },
  { name:'Palisades High',         city:'Jersey City',     state:'NJ', abbr:'PLH', mascot:'Cliffs',       stadium:'Palisades Field',              fansName:'Cliff Nation',         primary:'#001e4d', secondary:'#c9a84c', capacity:5200,  offScheme:'Air Raid',        defScheme:'Hybrid',        record:{w:7,l:4} },
  { name:'Trenton Central Prep',   city:'Trenton',         state:'NJ', abbr:'TCP', mascot:'Generals',     stadium:'Central Field',                fansName:'General Nation',       primary:'#8b0000', secondary:'#d4af37', capacity:4400,  offScheme:'Run Heavy',       defScheme:'Zone Coverage', record:{w:6,l:5} },
  // ── Texas ─────────────────────────────────────────────────────────────────
  { name:'Lone Star Central',      city:'Dallas',          state:'TX', abbr:'LSC', mascot:'Cowboys',      stadium:'Lone Star Stadium',            fansName:'Cowboy Nation',        primary:'#1e3a5f', secondary:'#c9a84c', capacity:9000,  offScheme:'Air Raid',        defScheme:'Man Coverage',  record:{w:12,l:1} },
  { name:'Austin Westlake Prep',   city:'Austin',          state:'TX', abbr:'AWP', mascot:'Chaparrals',   stadium:'Westlake Field',               fansName:'Chap Country',         primary:'#003087', secondary:'#c9a84c', capacity:8200,  offScheme:'RPO-focused',     defScheme:'Blitz Heavy',   record:{w:11,l:1} },
  { name:'Houston Memorial High',  city:'Houston',         state:'TX', abbr:'HMH', mascot:'Mustangs',     stadium:'Memorial Stadium',             fansName:'Mustang Pack',         primary:'#8b0000', secondary:'#c0c0c0', capacity:8600,  offScheme:'Balanced',        defScheme:'Hybrid',        record:{w:10,l:2} },
  { name:'San Antonio North High', city:'San Antonio',     state:'TX', abbr:'SAH', mascot:'Rockets',      stadium:'North Stadium',                fansName:'Rocket Nation',        primary:'#001e4d', secondary:'#ffd700', capacity:6800,  offScheme:'Run Heavy',       defScheme:'Zone Coverage', record:{w:8,l:4} },
  // ── Florida ───────────────────────────────────────────────────────────────
  { name:'South Beach Academy',    city:'Miami',           state:'FL', abbr:'SBA', mascot:'Dolphins',     stadium:'South Beach Athletic Complex', fansName:'Dolphin Nation',       primary:'#003087', secondary:'#009c4e', capacity:7200,  offScheme:'Vertical Attack', defScheme:'Man Coverage',  record:{w:10,l:2} },
  { name:'Orlando Central High',   city:'Orlando',         state:'FL', abbr:'OCH', mascot:'Magic',        stadium:'Central Florida Field',        fansName:'Magic Nation',         primary:'#003087', secondary:'#c9a84c', capacity:6600,  offScheme:'West Coast',      defScheme:'Hybrid',        record:{w:8,l:3} },
  // ── California ────────────────────────────────────────────────────────────
  { name:'Golden Coast Prep',      city:'Los Angeles',     state:'CA', abbr:'GCP', mascot:'Aztecs',       stadium:'Golden Coast Stadium',         fansName:'Aztec Nation',         primary:'#0047ab', secondary:'#d4af37', capacity:8800,  offScheme:'Air Raid',        defScheme:'Zone Coverage', record:{w:11,l:2} },
  { name:'Bay Area Catholic',      city:'San Francisco',   state:'CA', abbr:'BAC', mascot:'Crusaders',    stadium:'Bay Area Catholic Field',      fansName:'Crusader Nation',      primary:'#8b0000', secondary:'#c0c0c0', capacity:6800,  offScheme:'Balanced',        defScheme:'Man Coverage',  record:{w:9,l:3} },
  // ── Midwest ───────────────────────────────────────────────────────────────
  { name:'Windy City Academy',     city:'Chicago',         state:'IL', abbr:'WCA', mascot:'Thunderbolts', stadium:'Windy City Field',             fansName:'Bolt Nation',          primary:'#003087', secondary:'#c9a84c', capacity:6200,  offScheme:'West Coast',      defScheme:'Hybrid',        record:{w:7,l:4} },
  { name:'Motor City Prep',        city:'Detroit',         state:'MI', abbr:'MCP', mascot:'Engines',      stadium:'Motor City Field',             fansName:'Engine Room',          primary:'#001e4d', secondary:'#c9a84c', capacity:5600,  offScheme:'Run Heavy',       defScheme:'Blitz Heavy',   record:{w:6,l:5} },
  { name:'Steel Valley High',      city:'Pittsburgh',      state:'PA', abbr:'STV', mascot:'Hammers',      stadium:'Steel Valley Stadium',         fansName:'Hammer Nation',        primary:'#2a2a2a', secondary:'#ffd700', capacity:5800,  offScheme:'Balanced',        defScheme:'Zone Coverage', record:{w:7,l:4} },
];
