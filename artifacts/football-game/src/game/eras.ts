// GRIDIRON BLITZ — ERA SYSTEM
// Each Era reshapes team names, rules, and sim rating modifiers.
// ─────────────────────────────────────────────────────────────

import type { NFLTeam } from './types';
import { TEAMS } from './teams';

// ── Types ────────────────────────────────────────────────────────────────────

export type EraId = '70s' | '80s' | '90s' | '00s' | '10s' | 'modern';

export interface EraRuleFlags {
  /** No 2-point conversion (pre-1994 NFL rule). */
  noTwoPointConversion: boolean;
  /** Sudden-death OT (first score wins; modern is 10-min with possession guarantee). */
  suddenDeathOT: boolean;
  /** Reduced receiver protection rules (allows bump-and-run the whole route). */
  physichalDefense: boolean;
  /** Instant replay review not available (pre-1999 official booth review). */
  noChallenge: boolean;
  /** Forward pass can only be thrown from behind line of scrimmage (always true — but
   *  in 70s there was only ONE legal forward pass per play, which is already how it works). */
  singleForwardPass: boolean;
}

export interface EraRatingMods {
  /** Added to all pass completion / accuracy calcs (can be negative). */
  passBonus: number;
  /** Multiplier applied to run gain distance before random spread. */
  rushMult: number;
  /** Defense-side pressure bonus — affects how often pass rush succeeds. */
  defenseBonus: number;
  /** Home field advantage modifier (louder, more physical crowds in older eras). */
  homeBonus: number;
}

/** Partial team display override — only the fields you want to change per era. */
export type TeamDisplayOverride = Partial<
  Pick<NFLTeam, 'city' | 'name' | 'abbr'>
>;

export interface EraConfig {
  id: EraId;
  label: string;       // "1970s"
  shortLabel: string;  // "70s"
  years: string;       // "1970–1979"
  description: string;
  color: string;       // primary accent color for the era card
  ruleFlags: EraRuleFlags;
  ratingMods: EraRatingMods;
  /** Keyed by current-day abbr → override fields for that era. */
  teamOverrides: Record<string, TeamDisplayOverride>;
}

// ── Era definitions ──────────────────────────────────────────────────────────

export const ERAS: EraConfig[] = [
  {
    id: '70s',
    label: '1970s',
    shortLabel: '70s',
    years: '1970–1979',
    description: "Pittsburgh's Steel Curtain wins 4 Super Bowls ('75,'76,'79,'80). Miami goes 17-0 in 1972—still the only perfect season. Run-first smash-mouth football, no instant replay, bone-crushing physical defense all game.",
    color: '#a0522d',
    ruleFlags: { noTwoPointConversion: true, suddenDeathOT: true, physichalDefense: true, noChallenge: true, singleForwardPass: false },
    ratingMods: { passBonus: -14, rushMult: 1.18, defenseBonus: 8, homeBonus: 4 },
    teamOverrides: {
      TEN: { city: 'Houston', name: 'Oilers' },
      IND: { city: 'Baltimore', name: 'Colts' },
      LVR: { city: 'Oakland', name: 'Raiders' },
      LAC: { city: 'San Diego', name: 'Chargers' },
      ARI: { city: 'St. Louis', name: 'Cardinals' },
      LAR: { city: 'Los Angeles', name: 'Rams' },
      WAS: { city: 'Washington', name: 'Redskins' },
      NEP: { city: 'New England', name: 'Patriots' },
      // BAL Ravens didn't exist yet — we'll show them as an expansion placeholder
      BAL: { city: 'Cleveland', name: 'Browns Alt' },
      // Carolina & Jacksonville didn't exist yet
      CAP: { city: 'Charlotte', name: 'Football Club' },
      JAX: { city: 'Jacksonville', name: 'Football Club' },
    },
  },
  {
    id: '80s',
    label: '1980s',
    shortLabel: '80s',
    years: '1980–1989',
    description: "Montana & Walsh's 49ers win 4 Super Bowls. Ditka's '85 Bears go 15-1 with the fearsome 46 Defense. Lawrence Taylor redefines the linebacker position. West Coast offense transforms the game forever.",
    color: '#5a2d82',
    ruleFlags: { noTwoPointConversion: true, suddenDeathOT: true, physichalDefense: true, noChallenge: true, singleForwardPass: false },
    ratingMods: { passBonus: -4, rushMult: 1.08, defenseBonus: 4, homeBonus: 3 },
    teamOverrides: {
      TEN: { city: 'Houston', name: 'Oilers' },
      IND: { city: 'Indianapolis', name: 'Colts' },
      LVR: { city: 'Los Angeles', name: 'Raiders' },
      LAC: { city: 'San Diego', name: 'Chargers' },
      ARI: { city: 'St. Louis', name: 'Cardinals' },
      LAR: { city: 'Los Angeles', name: 'Rams' },
      WAS: { city: 'Washington', name: 'Redskins' },
      BAL: { city: 'Cleveland', name: 'Browns' },
      CAP: { city: 'Charlotte', name: 'Football Club' },
      JAX: { city: 'Jacksonville', name: 'Football Club' },
    },
  },
  {
    id: '90s',
    label: '1990s',
    shortLabel: '90s',
    years: '1990–1999',
    description: "Dallas wins 3 Super Bowls with Aikman, Smith & Irvin. Elway finally gets his ring in Denver. Free agency launches in '93, reshaping rosters overnight. Jacksonville and Carolina join the league in '95.",
    color: '#1a6b3a',
    ruleFlags: { noTwoPointConversion: false, suddenDeathOT: true, physichalDefense: false, noChallenge: false, singleForwardPass: false },
    ratingMods: { passBonus: 0, rushMult: 1.04, defenseBonus: 2, homeBonus: 2 },
    teamOverrides: {
      TEN: { city: 'Tennessee', name: 'Oilers' },
      LVR: { city: 'Oakland', name: 'Raiders' },
      LAC: { city: 'San Diego', name: 'Chargers' },
      ARI: { city: 'Arizona', name: 'Cardinals' },
      LAR: { city: 'St. Louis', name: 'Rams' },
      WAS: { city: 'Washington', name: 'Redskins' },
    },
  },
  {
    id: '00s',
    label: '2000s',
    shortLabel: '00s',
    years: '2000–2009',
    description: "Brady & Belichick's Patriots dynasty wins 3 Super Bowls. Manning's Colts win it all in '06. Giants end New England's 18-0 perfect season in the greatest upset. The spread offense begins its takeover.",
    color: '#1a3a6b',
    ruleFlags: { noTwoPointConversion: false, suddenDeathOT: true, physichalDefense: false, noChallenge: false, singleForwardPass: false },
    ratingMods: { passBonus: 6, rushMult: 0.98, defenseBonus: 0, homeBonus: 2 },
    teamOverrides: {
      TEN: { city: 'Tennessee', name: 'Titans' },
      LVR: { city: 'Oakland', name: 'Raiders' },
      LAC: { city: 'San Diego', name: 'Chargers' },
      ARI: { city: 'Arizona', name: 'Cardinals' },
      LAR: { city: 'St. Louis', name: 'Rams' },
      WAS: { city: 'Washington', name: 'Redskins' },
    },
  },
  {
    id: '10s',
    label: '2010s',
    shortLabel: '10s',
    years: '2010–2019',
    description: "Seattle's Legion of Boom and Beast Mode. Brady's Patriots win 3 more rings. Peyton's Broncos win SB 50 in his final game. Mahomes emerges in KC late decade. RPOs, dual-threat QBs, and sky-high passing records.",
    color: '#6b1a1a',
    ruleFlags: { noTwoPointConversion: false, suddenDeathOT: false, physichalDefense: false, noChallenge: false, singleForwardPass: false },
    ratingMods: { passBonus: 12, rushMult: 0.93, defenseBonus: -3, homeBonus: 1 },
    teamOverrides: {
      TEN: { city: 'Tennessee', name: 'Titans' },
      LVR: { city: 'Oakland', name: 'Raiders' },
      LAC: { city: 'San Diego', name: 'Chargers' },
      ARI: { city: 'Arizona', name: 'Cardinals' },
      LAR: { city: 'Los Angeles', name: 'Rams' },
      WAS: { city: 'Washington', name: 'Redskins' },
    },
  },
  {
    id: 'modern',
    label: 'Modern',
    shortLabel: 'Now',
    years: '2020–Present',
    description: "Mahomes leads KC to 3 Super Bowls. Brady's Bucs win at 43. The Rams take SB LVI in their home stadium. The 2026 season opens with Seattle as defending champions after their February win. 2026 rosters and all modern rules.",
    color: '#1a3a5c',
    ruleFlags: { noTwoPointConversion: false, suddenDeathOT: false, physichalDefense: false, noChallenge: false, singleForwardPass: false },
    ratingMods: { passBonus: 0, rushMult: 1.0, defenseBonus: 0, homeBonus: 2.5 },
    teamOverrides: {},
  },
];

/** Lookup an era by ID. */
export function getEra(id: EraId): EraConfig {
  return ERAS.find(e => e.id === id) ?? ERAS[ERAS.length - 1]!;
}

/** Return the display name (city + name) for a team in the given era. */
export function eraTeamLabel(teamIdx: number, era: EraConfig): string {
  const t = TEAMS[teamIdx]!;
  const ov = era.teamOverrides[t.abbr];
  const city = ov?.city ?? t.city;
  const name = ov?.name ?? t.name;
  return `${city} ${name}`;
}

/** Return era-adjusted teamRating bonus for simGame purposes. */
export function eraRatingBonus(era: EraConfig): number {
  return era.ratingMods.defenseBonus;
}
