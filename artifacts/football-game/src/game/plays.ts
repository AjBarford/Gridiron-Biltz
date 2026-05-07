import type { Play, DefPlay } from './types';

// Organized 4-tab playbook
//   run_inside  — between-the-tackles power
//   run_outside — perimeter speed runs
//   short_pass  — quick rhythm throws
//   deep_pass   — shot plays downfield
export const PLAYS: Play[] = [
  // ── RUN (Inside) ───────────────────────────────────────
  { id: 'hb_dive',     name: 'HB Dive',         isRun: true,  category: 'run_inside',  description: 'Power run up the middle' },
  { id: 'inside_zone', name: 'Inside Zone',     isRun: true,  category: 'run_inside',  description: 'Read the A-gap, cut to daylight' },
  { id: 'power',       name: 'Power',           isRun: true,  category: 'run_inside',  description: 'Pulling guard, smash mouth' },
  { id: 'draw',        name: 'Draw',            isRun: true,  category: 'run_inside',  description: 'Fake the pass, hand off late' },

  // ── RUN (Outside) ──────────────────────────────────────
  { id: 'outside_zone', name: 'Outside Zone',   isRun: true,  category: 'run_outside', description: 'Stretch the edge, find the cutback' },
  { id: 'toss_sweep',   name: 'Toss Sweep',     isRun: true,  category: 'run_outside', description: 'Pitch wide, get to the corner' },
  { id: 'jet_sweep',    name: 'Jet Sweep',      isRun: true,  category: 'run_outside', description: 'WR in motion takes the edge' },

  // ── SHORT PASS ─────────────────────────────────────────
  { id: 'slant',             name: 'Slant',           isRun: false, category: 'short_pass',  description: 'Diagonal slant inside' },
  { id: 'hitch',             name: 'Hitch',           isRun: false, category: 'short_pass',  description: 'WR plants and turns back' },
  { id: 'checkdown_screen',  name: 'Checkdown Screen',isRun: false, category: 'short_pass',  description: 'Quick dump-off behind the line' },
  { id: 'rpo',               name: 'RPO',             isRun: false, category: 'short_pass',  description: 'Run-Pass Option, read & react' },

  // ── DEEP PASS ──────────────────────────────────────────
  { id: 'post',        name: 'Post',            isRun: false, category: 'deep_pass',   description: 'Up then break to the post' },
  { id: 'corner',      name: 'Corner',          isRun: false, category: 'deep_pass',   description: 'Up then break to the corner' },
  { id: 'four_verts',  name: '4 Verts',         isRun: false, category: 'deep_pass',   description: 'Four receivers stretch the field' },
];

export const DEF_PLAYS: DefPlay[] = [
  { id: 'man_coverage', name: 'Man Coverage',  description: 'Each defender covers their man' },
  { id: 'zone_blitz',   name: 'Zone Blitz',    description: 'LBs rush, CBs drop into zones' },
  { id: 'engage_8',     name: 'Engage 8',      description: '8-man front, aggressive rush' },
  { id: 'cover_3',      name: 'Cover 3',       description: '3-deep zone, cushion coverage' },
  { id: 'quarter',      name: 'Quarter',       description: '4 DBs deep — prevent long plays' },
  { id: 'nickel_blitz', name: 'Nickel Blitz',  description: '5 DBs + blitzing LBs from wide gaps' },
  { id: 'goal_line',    name: 'Goal Line',     description: 'Stack the line — stop the run cold' },
  { id: 'run_contain',  name: 'Run Contain',   description: 'DEs widen out — bottle up the edges' },
];
