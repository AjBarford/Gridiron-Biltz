export interface AnalyticsPlay {
  side: AnalyticsSide;
  down: number;
  distance: number;
  fieldPosition: number;
  yards: number;
  isRun: boolean;
  isPass: boolean;
  isTd: boolean;
  isTurnover: boolean;
  success: boolean;
  explosive: boolean;
  epa: number;
  quarter: number;
}

export interface TeamAnalytics {
  plays: number;
  epa: number;
  success: number;
  explosives: number;
  passPlays: number;
  runPlays: number;
  passEpa: number;
  runEpa: number;
  thirdAtt: number;
  thirdConv: number;
  fourthAtt: number;
  fourthConv: number;
  redZoneAtt: number;
  redZoneTd: number;
  earlyDowns: number;
  earlySuccess: number;
  yards: number;
  turnovers: number;
}

export interface AnalyticsBoard {
  plays: AnalyticsPlay[];
  last: AnalyticsPlay | null;
  home: TeamAnalytics;
  away: TeamAnalytics;
}

export interface TeamSeasonAnalytics {
  games: number;
  plays: number;
  epa: number;
  success: number;
  explosives: number;
  passEpa: number;
  runEpa: number;
  turnovers: number;
}

export interface EfficiencyCard {
  epa: string;
  epaPerPlay: string;
  success: string;
  explosives: string;
  third: string;
  redZone: string;
  passEpa: string;
  runEpa: string;
}

export function emptyTeamAnalytics(): TeamAnalytics {
  return {
    plays: 0, epa: 0, success: 0, explosives: 0,
    passPlays: 0, runPlays: 0, passEpa: 0, runEpa: 0,
    thirdAtt: 0, thirdConv: 0, fourthAtt: 0, fourthConv: 0,
    redZoneAtt: 0, redZoneTd: 0, earlyDowns: 0, earlySuccess: 0,
    yards: 0, turnovers: 0,
  };
}

export function emptyAnalyticsBoard(): AnalyticsBoard {
  return {
    plays: [],
    last: null,
    home: emptyTeamAnalytics(),
    away: emptyTeamAnalytics(),
  };
}

export function emptyTeamSeasonAnalytics(): TeamSeasonAnalytics {
  return { games: 0, plays: 0, epa: 0, success: 0, explosives: 0, passEpa: 0, runEpa: 0, turnovers: 0 };
}

/** Expected points by field position (0 = own goal, 100 = opponent goal). */
export function expectedPoints(fieldPosition: number, down: number, distance: number): number {
  const fp = clamp(fieldPosition, 1, 99);
  const base =
    fp <= 5 ? -0.60 + fp * 0.08 :
    fp <= 20 ? -0.20 + (fp - 5) * 0.045 :
    fp <= 50 ? 0.48 + (fp - 20) * 0.052 :
    fp <= 80 ? 2.04 + (fp - 50) * 0.058 :
    3.78 + (fp - 80) * 0.075;
  const downTax = down === 1 ? 0 : down === 2 ? -0.18 : down === 3 ? -0.55 : -1.05;
  const distTax = distance <= 2 ? 0.22 : distance <= 5 ? 0.08 : distance <= 10 ? 0 : -0.04 * (distance - 10);
  return clamp(base + downTax + distTax, -2.4, 6.4);
}

export function isSuccessfulPlay(down: number, distance: number, yards: number): boolean {
  if (yards >= distance) return true;
  if (down <= 1) return yards >= distance * 0.40;
  if (down === 2) return yards >= distance * 0.60;
  return yards >= distance;
}

export function isExplosivePlay(isRun: boolean, yards: number): boolean {
  return isRun ? yards >= 12 : yards >= 16;
}

export function playEpa(input: {
  fieldPosition: number;
  down: number;
  distance: number;
  yards: number;
  isTd: boolean;
  isTurnover: boolean;
}): number {
  const before = expectedPoints(input.fieldPosition, input.down, input.distance);
  if (input.isTd) return 6.97 - before;
  if (input.isTurnover) {
    const oppFp = clamp(100 - (input.fieldPosition + input.yards), 1, 99);
    return -expectedPoints(oppFp, 1, 10) - before;
  }
  const nextFp = clamp(input.fieldPosition + input.yards, 1, 99);
  const converted = input.yards >= input.distance;
  const nextDown = converted ? 1 : Math.min(4, input.down + 1);
  const nextDist = converted ? Math.min(10, 100 - nextFp) : Math.max(1, input.distance - input.yards);
  return expectedPoints(nextFp, nextDown, nextDist) - before;
}

export function recordAnalyticsPlay(
  board: AnalyticsBoard,
  play: Omit<AnalyticsPlay, 'success' | 'explosive' | 'epa'>,
): AnalyticsPlay {
  const success = play.isTd || (!play.isTurnover && isSuccessfulPlay(play.down, play.distance, play.yards));
  const explosive = isExplosivePlay(play.isRun, play.yards);
  const epa = playEpa({
    fieldPosition: play.fieldPosition,
    down: play.down,
    distance: play.distance,
    yards: play.yards,
    isTd: play.isTd,
    isTurnover: play.isTurnover,
  });
  const full: AnalyticsPlay = { ...play, success, explosive, epa };
  board.plays.push(full);
  if (board.plays.length > 180) board.plays.shift();
  board.last = full;
  applyPlay(play.side === 'home' ? board.home : board.away, full);
  return full;
}

export function formatEpa(epa: number): string {
  const sign = epa >= 0 ? '+' : '';
  return `${sign}${epa.toFixed(2)}`;
}

export function pct(numer: number, denom: number): string {
  if (denom <= 0) return '—';
  return `${Math.round((numer / denom) * 100)}%`;
}

export function perPlay(total: number, plays: number): string {
  if (plays <= 0) return '—';
  const v = total / plays;
  const sign = v >= 0 ? '+' : '';
  return `${sign}${v.toFixed(2)}`;
}

export function efficiencyCard(team: TeamAnalytics): EfficiencyCard {
  return {
    epa: formatEpa(team.epa),
    epaPerPlay: perPlay(team.epa, team.plays),
    success: pct(team.success, team.plays),
    explosives: String(team.explosives),
    third: pct(team.thirdConv, team.thirdAtt),
    redZone: pct(team.redZoneTd, team.redZoneAtt),
    passEpa: perPlay(team.passEpa, team.passPlays),
    runEpa: perPlay(team.runEpa, team.runPlays),
  };
}

export function seasonEfficiencyCard(season: TeamSeasonAnalytics): EfficiencyCard {
  return {
    epa: formatEpa(season.epa),
    epaPerPlay: perPlay(season.epa, season.plays),
    success: pct(season.success, season.plays),
    explosives: String(season.explosives),
    third: '—',
    redZone: '—',
    passEpa: formatEpa(season.passEpa),
    runEpa: formatEpa(season.runEpa),
  };
}

export function epaTrendSeries(plays: AnalyticsPlay[]): {
  home: number[];
  away: number[];
  net: number[];
  quarters: number[];
} {
  let home = 0;
  let away = 0;
  const homeSeries: number[] = [0];
  const awaySeries: number[] = [0];
  const netSeries: number[] = [0];
  const quarters: number[] = [plays[0]?.quarter ?? 1];
  for (const play of plays) {
    if (play.side === 'home') home += play.epa;
    else away += play.epa;
    homeSeries.push(home);
    awaySeries.push(away);
    netSeries.push(home - away);
    quarters.push(play.quarter);
  }
  return { home: homeSeries, away: awaySeries, net: netSeries, quarters };
}

export function addTeamAnalytics(dst: TeamSeasonAnalytics, src: TeamAnalytics, playedGame = true): TeamSeasonAnalytics {
  dst.games += playedGame ? 1 : 0;
  dst.plays += src.plays;
  dst.epa += src.epa;
  dst.success += src.success;
  dst.explosives += src.explosives;
  dst.passEpa += src.passEpa;
  dst.runEpa += src.runEpa;
  dst.turnovers += src.turnovers;
  return dst;
}

export function estimateSimTeamAnalytics(pointsFor: number, pointsAgainst: number): TeamAnalytics {
  const team = emptyTeamAnalytics();
  const plays = 62;
  const margin = pointsFor - pointsAgainst;
  team.plays = plays;
  team.epa = margin * 0.38 + (pointsFor - 22) * 0.12;
  team.success = Math.max(8, Math.round(plays * (0.38 + margin * 0.008)));
  team.explosives = Math.max(0, Math.round(3 + margin * 0.12));
  team.passPlays = 36;
  team.runPlays = 26;
  team.passEpa = team.epa * 0.58;
  team.runEpa = team.epa * 0.42;
  team.thirdAtt = 14;
  team.thirdConv = Math.max(3, Math.round(5 + margin * 0.08));
  team.redZoneAtt = Math.max(2, Math.round(3 + pointsFor / 10));
  team.redZoneTd = Math.max(1, Math.round(pointsFor / 8));
  team.earlyDowns = 40;
  team.earlySuccess = Math.round(team.success * 0.7);
  team.yards = 280 + margin * 6 + pointsFor * 4;
  team.turnovers = margin < -10 ? 2 : margin < 0 ? 1 : 0;
  return team;
}

export interface CareerAnalyticsRow {
  epa?: number;
  successPlays?: number;
  explosivePlays?: number;
  analyticsPlays?: number;
}

export function applyCareerAnalytics(row: CareerAnalyticsRow, team: TeamAnalytics): CareerAnalyticsRow {
  row.epa = (row.epa ?? 0) + team.epa;
  row.successPlays = (row.successPlays ?? 0) + team.success;
  row.explosivePlays = (row.explosivePlays ?? 0) + team.explosives;
  row.analyticsPlays = (row.analyticsPlays ?? 0) + team.plays;
  return row;
}

export function careerAnalyticsLine(row: CareerAnalyticsRow | null | undefined): string {
  if (!row || !row.analyticsPlays) return 'EPA —';
  return `EPA ${formatEpa(row.epa ?? 0)}  ${pct(row.successPlays ?? 0, row.analyticsPlays)} success  ${row.explosivePlays ?? 0} XPL`;
}

function applyPlay(team: TeamAnalytics, play: AnalyticsPlay): void {
  team.plays += 1;
  team.epa += play.epa;
  team.yards += play.yards;
  if (play.success) team.success += 1;
  if (play.explosive) team.explosives += 1;
  if (play.isTurnover) team.turnovers += 1;
  if (play.isPass) {
    team.passPlays += 1;
    team.passEpa += play.epa;
  }
  if (play.isRun) {
    team.runPlays += 1;
    team.runEpa += play.epa;
  }
  if (play.down <= 2) {
    team.earlyDowns += 1;
    if (play.success) team.earlySuccess += 1;
  }
  if (play.down === 3) {
    team.thirdAtt += 1;
    if (play.success || play.yards >= play.distance || play.isTd) team.thirdConv += 1;
  }
  if (play.down >= 4) {
    team.fourthAtt += 1;
    if (play.success || play.yards >= play.distance || play.isTd) team.fourthConv += 1;
  }
  if (play.fieldPosition >= 80) {
    team.redZoneAtt += 1;
    if (play.isTd) team.redZoneTd += 1;
  }
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}/** Live football analytics used by gameplay, franchise, and career. */

export type AnalyticsSide = 'home' | 'away';

export interface AnalyticsPlay {
  side: AnalyticsSide;
  down: number;
  distance: number;
  fieldPosition: number;
  yards: number;
  isRun: boolean;
  isPass: boolean;
  isTd: boolean;
  isTurnover: boolean;
  success: boolean;
  explosive: boolean;
  epa: number;
  quarter: number;
}

export interface TeamAnalytics {
  plays: number;
  epa: number;
  success: number;
  explosives: number;
  passPlays: number;
  runPlays: number;
  passEpa: number;
  runEpa: number;
  thirdAtt: number;
  thirdConv: number;
  fourthAtt: number;
  fourthConv: number;
  redZoneAtt: number;
  redZoneTd: number;
  earlyDowns: number;
  earlySuccess: number;
  yards: number;
  turnovers: number;
}
