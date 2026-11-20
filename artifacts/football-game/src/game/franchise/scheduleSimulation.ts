import { getEraYearProfile, overtimeScoreEndsGame, type EraId, type EraYearProfile } from '../eras';
import { TEAMS } from '../teams';
import type { FranchiseState, Matchup } from '../franchise';

export interface FranchiseSeasonRules {
  regularSeasonGames: number;
  regularSeasonWeeks: number;
  preseasonGames: number;
  hasByeWeeks: boolean;
  byeWeekStart: number;
  byeWeekEnd: number;
  playoffStartWeek: number;
  cutWeek: number;
}

/**
 * Resolve historical regular-season, preseason, bye, and playoff rules from
 * the season year. The year remains authoritative when a franchise rolls into
 * a new era format.
 */
export function franchiseSeasonRules(seasonYear = 2026, eraId?: EraId): FranchiseSeasonRules {
  const profile = getEraYearProfile(eraId ?? 'modern', seasonYear);
  seasonYear = profile.year;
  if (seasonYear <= 1977 || eraId === '70s' && seasonYear <= 1977) {
    return {
      regularSeasonGames: 14,
      regularSeasonWeeks: 14,
      preseasonGames: 6,
      hasByeWeeks: false,
      byeWeekStart: 0,
      byeWeekEnd: 0,
      playoffStartWeek: 15,
      cutWeek: 7,
    };
  }
  if (seasonYear <= 1989 || eraId === '80s' && seasonYear <= 1989) {
    return {
      regularSeasonGames: 16,
      regularSeasonWeeks: 16,
      preseasonGames: 4,
      hasByeWeeks: false,
      byeWeekStart: 0,
      byeWeekEnd: 0,
      playoffStartWeek: 17,
      cutWeek: 5,
    };
  }
  if (seasonYear <= 2020 || eraId === '90s' || eraId === '00s' || eraId === '10s') {
    return {
      regularSeasonGames: 16,
      regularSeasonWeeks: 17,
      preseasonGames: 4,
      hasByeWeeks: true,
      byeWeekStart: 5,
      byeWeekEnd: 15,
      playoffStartWeek: 18,
      cutWeek: 5,
    };
  }
  return {
    regularSeasonGames: 17,
    regularSeasonWeeks: 18,
    preseasonGames: 3,
    hasByeWeeks: true,
    byeWeekStart: 5,
    byeWeekEnd: 15,
    playoffStartWeek: 19,
    cutWeek: 4,
  };
}

export function manualPreseasonCutsPending(fr: FranchiseState | null | undefined): boolean {
  if (!fr) return false;
  const rules = franchiseSeasonRules(fr.season, fr.eraId);
  return fr.preseasonWeek === rules.cutWeek && !fr.preseasonCutsApplied;
}

export const PRESEASON_CUTS_REQUIRED_MESSAGE =
  'Week 1 is locked until you finalize your 53-man roster. Complete roster cuts first.';

export function manualPreseasonCutsBlockAction(
  fr: FranchiseState | null | undefined,
  action: string,
): boolean {
  return (action === 'play' || action === 'sim') && manualPreseasonCutsPending(fr);
}

export function advanceFromPreseasonCutWeek(fr: FranchiseState): boolean {
  const rules = franchiseSeasonRules(fr.season, fr.eraId);
  if (fr.preseasonWeek !== rules.cutWeek || !fr.preseasonCutsApplied) return false;
  fr.preseasonWeek = 0;
  fr.week = 1;
  fr.tradeDeadlinePassed = false;
  return true;
}

export function shuffleSchedule<T>(items: T[], random: () => number = Math.random): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
  return items;
}

export function generatePreseasonSchedule(gameCount = 3): Matchup[] {
  const out: Matchup[] = [];
  for (let week = 1; week <= gameCount; week++) {
    const teams = shuffleSchedule([...Array(32).keys()]);
    for (let i = 0; i < 16; i++) {
      const homeIdx = teams[i * 2];
      const awayIdx = teams[i * 2 + 1];
      if (homeIdx !== undefined && awayIdx !== undefined) {
        out.push({
          week,
          homeIdx,
          awayIdx,
          homeScore: null,
          awayScore: null,
          played: false,
        });
      }
    }
  }
  return out;
}

export function assignByeWeeks(
  regularSeasonWeeks = 18,
  rules: Pick<FranchiseSeasonRules, 'hasByeWeeks' | 'byeWeekStart' | 'byeWeekEnd'> =
    franchiseSeasonRules(2026),
  random: () => number = Math.random,
): Record<number, number> {
  if (!rules.hasByeWeeks) return {};
  const pool: number[] = [];
  const first = rules.byeWeekStart;
  const last = Math.min(rules.byeWeekEnd, regularSeasonWeeks - 2);
  const availableWeeks = Math.max(1, last - first + 1);
  for (let week = first; week <= last; week++) pool.push(week, week);
  const extraPairs = Math.floor((32 - pool.length) / 2);
  for (let pair = 0; pair < extraPairs; pair++) {
    const week = first + (pair % availableWeeks);
    pool.push(week, week);
  }

  const shuffled = shuffleSchedule(pool.slice(0, 32), random);
  const byeWeeks: Record<number, number> = {};
  for (let teamIdx = 0; teamIdx < 32; teamIdx++) {
    byeWeeks[teamIdx] = shuffled[teamIdx] ?? 6;
  }
  return byeWeeks;
}

export function repairByeWeeks(fr: FranchiseState): boolean {
  const rules = franchiseSeasonRules(fr.season, fr.eraId);
  let changed = false;
  if (!rules.hasByeWeeks) {
    if (Object.keys(fr.byeWeeks ?? {}).length > 0) changed = true;
    fr.byeWeeks = {};
    return changed;
  }
  if (!fr.byeWeeks) {
    fr.byeWeeks = assignByeWeeks(rules.regularSeasonWeeks, rules);
    return true;
  }
  for (let teamIdx = 0; teamIdx < TEAMS.length; teamIdx++) {
    const week = fr.byeWeeks[teamIdx];
    if (week === undefined || week < rules.byeWeekStart || week > rules.byeWeekEnd) {
      let pick = rules.byeWeekStart;
      let bestCount = Infinity;
      for (let candidate = rules.byeWeekStart; candidate <= rules.byeWeekEnd; candidate++) {
        const count = Object.values(fr.byeWeeks).filter(value => value === candidate).length;
        if (count < bestCount) {
          bestCount = count;
          pick = candidate;
        }
      }
      fr.byeWeeks[teamIdx] = pick;
      changed = true;
    }
  }
  return changed;
}

export function phaseLabel(
  week: number,
  preseasonWeek?: number,
  seasonYear = 2026,
  eraId?: EraId,
): string {
  const rules = franchiseSeasonRules(seasonYear, eraId);
  if (preseasonWeek && preseasonWeek >= 1) {
    if (preseasonWeek <= rules.preseasonGames) return `Preseason Week ${preseasonWeek}`;
    return 'Roster Cut Week';
  }
  if (week < rules.playoffStartWeek) return `Week ${week}`;
  if (week === rules.playoffStartWeek) return 'Wild Card';
  if (week === rules.playoffStartWeek + 1) return 'Divisional';
  if (week === rules.playoffStartWeek + 2) return 'Conference Championship';
  if (week === rules.playoffStartWeek + 3) return 'The Pixel Bowl';
  if (week === rules.playoffStartWeek + 4) return 'Retirement Week';
  if (week === rules.playoffStartWeek + 5) return 'Offseason Week 2';
  if (week === rules.playoffStartWeek + 6) return 'Free Agency';
  return 'Offseason';
}

export interface PlayoffResolution {
  homeScore: number;
  awayScore: number;
  winnerIdx: number;
  loserIdx: number;
  wentToOvertime: boolean;
}

export type OvertimeTeamSide = 'home' | 'away';
export type OvertimePoints = 0 | 3 | 6;

export function resolveFranchiseOvertimeScore(input: {
  homeScore: number;
  awayScore: number;
  profile: EraYearProfile;
  firstTeam: OvertimeTeamSide;
  firstPoints: Exclude<OvertimePoints, 0>;
  secondPoints: OvertimePoints;
  fallbackWinner: OvertimeTeamSide;
}): { homeScore: number; awayScore: number; winner: OvertimeTeamSide } {
  let homeScore = input.homeScore;
  let awayScore = input.awayScore;
  const addPoints = (team: OvertimeTeamSide, points: number) => {
    if (team === 'home') homeScore += points;
    else awayScore += points;
  };
  const secondTeam: OvertimeTeamSide = input.firstTeam === 'home' ? 'away' : 'home';

  addPoints(input.firstTeam, input.firstPoints);
  const firstScoreEndsGame = overtimeScoreEndsGame(
    input.profile,
    input.firstPoints === 6 ? 'touchdown' : 'field_goal',
  );
  if (!firstScoreEndsGame && input.secondPoints > 0) {
    addPoints(secondTeam, input.secondPoints);
    if (homeScore === awayScore) addPoints(input.fallbackWinner, 3);
  }

  return {
    homeScore,
    awayScore,
    winner: homeScore > awayScore ? 'home' : 'away',
  };
}

export interface PlayoffRatingResolver {
  teamRating(teamIdx: number, franchise?: FranchiseState | null): number;
  teamOffRating(teamIdx: number, franchise?: FranchiseState | null): number;
  teamDefRating(teamIdx: number, franchise?: FranchiseState | null): number;
}

/** Resolve tied playoff scores using rating providers supplied by the facade. */
export function resolvePlayoffResultWithRatings(
  homeIdx: number,
  awayIdx: number,
  homeScore: number,
  awayScore: number,
  fr: FranchiseState | null | undefined,
  ratings: PlayoffRatingResolver,
): PlayoffResolution {
  let resolvedHomeScore = homeScore;
  let resolvedAwayScore = awayScore;
  const wentToOvertime = resolvedHomeScore === resolvedAwayScore;

  if (wentToOvertime) {
    const homeRating = ratings.teamRating(homeIdx, fr);
    const awayRating = ratings.teamRating(awayIdx, fr);
    const homeWinsOvertime = homeRating > awayRating
      || (homeRating === awayRating && homeIdx < awayIdx);
    const firstTeam: OvertimeTeamSide = homeWinsOvertime ? 'home' : 'away';
    const secondTeamIdx = homeWinsOvertime ? awayIdx : homeIdx;
    const firstTeamIdx = homeWinsOvertime ? homeIdx : awayIdx;
    const profile = getEraYearProfile(fr?.eraId ?? 'modern', fr?.season ?? 2026);
    const opponentReply: OvertimePoints = profile.era.ruleFlags.suddenDeathOT
      ? 0
      : ratings.teamOffRating(secondTeamIdx, fr) - ratings.teamDefRating(firstTeamIdx, fr) >= 8
        ? 6
        : 3;
    const overtime = resolveFranchiseOvertimeScore({
      homeScore: resolvedHomeScore,
      awayScore: resolvedAwayScore,
      profile,
      firstTeam,
      firstPoints: 3,
      secondPoints: opponentReply,
      fallbackWinner: firstTeam,
    });
    resolvedHomeScore = overtime.homeScore;
    resolvedAwayScore = overtime.awayScore;
  }

  const homeWon = resolvedHomeScore > resolvedAwayScore;
  return {
    homeScore: resolvedHomeScore,
    awayScore: resolvedAwayScore,
    winnerIdx: homeWon ? homeIdx : awayIdx,
    loserIdx: homeWon ? awayIdx : homeIdx,
    wentToOvertime,
  };
}