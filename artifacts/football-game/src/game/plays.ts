import type { Play, DefPlay } from './types';

export const PLAYS: Play[] = [
  { id: 'hb_dive',   name: 'HB Dive',    isRun: true,  description: 'Power run up the middle' },
  { id: 'option',    name: 'QB Option',  isRun: true,  description: 'QB keeps or pitches wide' },
  { id: 'counter',   name: 'Counter',    isRun: true,  description: 'Misdirection run outside' },
  { id: 'stretch',   name: 'Stretch',    isRun: true,  description: 'Wide run to the outside edge' },
  { id: 'short_out', name: 'Quick Out',  isRun: false, description: 'Short pass to sideline WR' },
  { id: 'go_route',  name: 'Fly Route',  isRun: false, description: 'Deep bomb downfield' },
  { id: 'crossing',  name: 'Crossing',   isRun: false, description: 'Cross-field route over middle' },
  { id: 'slant',     name: 'Slants',     isRun: false, description: 'Diagonal slant routes inside' },
];

export const DEF_PLAYS: DefPlay[] = [
  { id: 'man_coverage', name: 'Man Coverage', description: 'Each defender covers their man' },
  { id: 'zone_blitz',   name: 'Zone Blitz',   description: 'LBs rush, CBs drop into zones' },
  { id: 'engage_8',     name: 'Engage 8',     description: '8-man front, aggressive rush' },
  { id: 'cover_3',      name: 'Cover 3',      description: '3-deep zone, cushion coverage' },
];
