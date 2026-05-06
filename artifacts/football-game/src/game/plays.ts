import type { Play } from './types';

export const PLAYS: Play[] = [
  { id: 'hb_dive',   name: 'HB Dive',    isRun: true,  description: 'Power run up the middle' },
  { id: 'option',    name: 'QB Option',  isRun: true,  description: 'QB keeps or pitches wide' },
  { id: 'counter',   name: 'Counter',    isRun: true,  description: 'Misdirection run outside' },
  { id: 'short_out', name: 'Quick Out',  isRun: false, description: 'Short pass to sideline WR' },
  { id: 'go_route',  name: 'Fly Route',  isRun: false, description: 'Deep bomb downfield' },
  { id: 'crossing',  name: 'Crossing',   isRun: false, description: 'Cross-field route over middle' },
];
