import type { Play, DefPlay } from './types';

// ── Organized 7-category playbook (25 plays) ──
//   RUN     : run_inside + run_outside (combined under one "RUN" UI tab)
//   SHORT   : short_pass — quick rhythm throws
//   MEDIUM  : medium_pass — intermediate concepts
//   DEEP    : deep_pass — shot plays downfield
//   SCREEN  : screen — RB/WR/TE screens
//   OPTION  : option — read option, RPO, triple
export const PLAYS: Play[] = [
  // ── RUN (Inside) ───────────────────────────────────────
  { id: 'hb_dive',     name: 'HB Dive',         isRun: true,  category: 'run_inside',  description: 'Power run up the middle' },
  { id: 'inside_zone', name: 'Inside Zone',     isRun: true,  category: 'run_inside',  description: 'Read the A-gap, cut to daylight' },
  { id: 'power',       name: 'Power',           isRun: true,  category: 'run_inside',  description: 'Pulling guard, smash mouth' },
  { id: 'draw',        name: 'Draw',            isRun: true,  category: 'run_inside',  description: 'Fake the pass, hand off late' },
  { id: 'counter',     name: 'Counter',         isRun: true,  category: 'run_inside',  description: 'Misdirection — pulling lineman leads' },

  // ── RUN (Outside) ──────────────────────────────────────
  { id: 'outside_zone', name: 'Outside Zone',   isRun: true,  category: 'run_outside', description: 'Stretch the edge, find the cutback' },
  { id: 'toss_sweep',   name: 'Toss Sweep',     isRun: true,  category: 'run_outside', description: 'Pitch wide, get to the corner' },
  { id: 'jet_sweep',    name: 'Jet Sweep',      isRun: true,  category: 'run_outside', description: 'WR in motion takes the edge' },
  { id: 'stretch',      name: 'Stretch',        isRun: true,  category: 'run_outside', description: 'Wide zone — flow to the perimeter' },

  // ── SHORT PASS ─────────────────────────────────────────
  { id: 'slant',             name: 'Slant',           isRun: false, category: 'short_pass',  description: 'Diagonal slant inside' },
  { id: 'hitch',             name: 'Hitch',           isRun: false, category: 'short_pass',  description: 'WR plants and turns back' },
  { id: 'short_out',         name: 'Quick Out',       isRun: false, category: 'short_pass',  description: '5-yd out cut to the sideline' },
  { id: 'checkdown_screen',  name: 'Checkdown',       isRun: false, category: 'short_pass',  description: 'Quick dump-off behind the line' },
  { id: 'stick',             name: 'Stick',           isRun: false, category: 'short_pass',  description: 'Quick stick routes, take the open window' },

  // ── MEDIUM PASS ────────────────────────────────────────
  { id: 'crossing',  name: 'Crossing',  isRun: false, category: 'medium_pass', description: 'WR crosses the middle, finds soft spot' },
  { id: 'post',      name: 'Post',      isRun: false, category: 'medium_pass', description: 'Up then break to the post' },
  { id: 'mesh',      name: 'Mesh',      isRun: false, category: 'medium_pass', description: 'Crossing routes create traffic underneath' },
  { id: 'flood',     name: 'Flood',     isRun: false, category: 'medium_pass', description: 'Layered routes attack one sideline' },

  // ── DEEP PASS ──────────────────────────────────────────
  { id: 'corner',    name: 'Corner',    isRun: false, category: 'deep_pass', description: 'Up then break to the corner' },
  { id: 'four_verts',name: '4 Verts',   isRun: false, category: 'deep_pass', description: 'Four receivers stretch the field' },
  { id: 'go_route',  name: 'Go Route',  isRun: false, category: 'deep_pass', description: 'Straight bomb downfield' },
  { id: 'hail_mary', name: 'Hail Mary', isRun: false, category: 'deep_pass', description: 'Heave it up — pray for the catch' },

  // ── SCREEN ─────────────────────────────────────────────
  { id: 'screen',    name: 'HB Screen', isRun: false, category: 'screen',  description: 'Linemen release, dump to the RB' },

  // ── OPTION ─────────────────────────────────────────────
  { id: 'option',    name: 'Read Option', isRun: true,  category: 'option', description: 'QB reads the edge — keep or pitch' },
  { id: 'rpo',       name: 'RPO',         isRun: false, category: 'option', description: 'Run-Pass Option — read & react' },
];

export const DEF_PLAYS: DefPlay[] = [
  { id: 'man_coverage', name: 'Man Coverage',  description: 'Each defender covers their man' },
  { id: 'cover_2',      name: 'Cover 2',       description: '2 safeties split deep, CBs flat' },
  { id: 'zone_blitz',   name: 'Zone Blitz',    description: 'LBs rush, CBs drop into zones' },
  { id: 'engage_8',     name: 'Engage 8',      description: '8-man front, aggressive rush' },
  { id: 'cover_3',      name: 'Cover 3',       description: '3-deep zone, cushion coverage' },
  { id: 'quarter',      name: 'Quarter',       description: '4 DBs deep — prevent long plays' },
  { id: 'nickel_blitz', name: 'Nickel Blitz',  description: '5 DBs + blitzing LBs from wide gaps' },
  { id: 'goal_line',    name: 'Goal Line',     description: 'Stack the line — stop the run cold' },
  { id: 'run_contain',  name: 'Run Contain',   description: 'DEs widen out — bottle up the edges' },
];
