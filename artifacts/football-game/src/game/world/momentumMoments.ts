import type { LiveMomentumMoment, LiveMomentumMomentKind } from '../types';

export interface LiveMomentumContext {
  possession: 'home' | 'away';
  down: number;
  distance: number;
  snapFieldPosition: number;
  gainYards: number;
  isTurnover: boolean;
  isSack: boolean;
  isTouchdown: boolean;
}

export interface FranchiseMomentumContext {
  homeScore: number;
  awayScore: number;
  homeTurnovers: number;
  awayTurnovers: number;
  homeSacks: number;
  awaySacks: number;
  driveSummary?: readonly SimulatedDriveSummary[];
}

export interface SimulatedDriveSummary {
  team: 'home' | 'away';
  drive: number;
  quarter: 1 | 2 | 3 | 4;
  plays: number;
  points: number;
  result: 'touchdown' | 'field_goal' | 'other_score' | 'punt';
  thirdDownAttempts: number;
  thirdDownConversions: number;
  /** True only when the failed third down ended the drive. */
  thirdDownStop: boolean;
  redZoneTrip: boolean;
  redZoneOutcome?: 'touchdown' | 'field_goal' | 'stop';
  explosivePlay?: {
    play: number;
    yards: number;
  };
}

export interface FranchiseMomentumMoment {
  kind: LiveMomentumMomentKind;
  team: 'home' | 'away';
  label: string;
  detail: string;
}

const MOMENT_COPY: Record<LiveMomentumMomentKind, {
  label: string;
  commentary: string;
  crowdReaction: LiveMomentumMoment['crowdReaction'];
  accent: string;
  strength: number;
}> = {
  third_down_stop: {
    label: 'MONEY DOWN STOP',
    commentary: 'Third down, and the defense wins the money down.',
    crowdReaction: 'crowd_third_down_stop',
    accent: '#68d9ff',
    strength: 0.74,
  },
  red_zone_stand: {
    label: 'RED ZONE STAND',
    commentary: 'Goal-to-go, and the defense refuses to give up points.',
    crowdReaction: 'crowd_red_zone_stand',
    accent: '#ffbd58',
    strength: 0.86,
  },
  explosive_play: {
    label: 'EXPLOSIVE PLAY',
    commentary: 'That play breaks the drive open in a hurry.',
    crowdReaction: 'crowd_big_play_cheer',
    accent: '#6dff9a',
    strength: 0.78,
  },
  sack: {
    label: 'POCKET COLLAPSE',
    commentary: 'The pocket caves in, and the defense takes over the down.',
    crowdReaction: 'sack_crowd_roar',
    accent: '#ff795f',
    strength: 0.82,
  },
  turnover: {
    label: 'MOMENTUM FLIP',
    commentary: 'Turnover! The energy changes hands right here.',
    crowdReaction: 'crowd_turnover_surge',
    accent: '#ffdc62',
    strength: 0.96,
  },
};

/**
 * Resolve one authored reaction from completed-play facts.
 *
 * Priority follows broadcast value: turnovers, sacks, red-zone stops, money
 * down stops, then explosive gains. This is intentionally pure so smoke
 * fixtures and franchise bridges can use the same rules without re-rolling.
 */
export function resolveLiveMomentumMoment(context: LiveMomentumContext): LiveMomentumMoment | null {
  const failedToConvert = context.gainYards < context.distance;
  const defense = context.possession === 'home' ? 'away' : 'home';
  let kind: LiveMomentumMomentKind | null = null;
  let team: 'home' | 'away' = context.possession;

  if (context.isTurnover) {
    kind = 'turnover';
    team = defense;
  } else if (context.isSack) {
    kind = 'sack';
    team = defense;
  } else if (
    failedToConvert &&
    context.snapFieldPosition >= 75 &&
    (context.down === 3 || context.down === 4)
  ) {
    kind = 'red_zone_stand';
    team = defense;
  } else if (failedToConvert && context.down === 3) {
    kind = 'third_down_stop';
    team = defense;
  } else if (!context.isTouchdown && context.gainYards >= 15) {
    kind = 'explosive_play';
  }

  if (!kind) return null;
  return {
    kind,
    team,
    ...MOMENT_COPY[kind],
    timer: 3.2,
  };
}

/**
 * Give a completed simulated/franchise game the same authored language when
 * its saved box score contains enough evidence. No random roll is used and a
 * final score alone never invents a turnover or sack.
 */
export function resolveFranchiseMomentumMoment(
  context: FranchiseMomentumContext,
): FranchiseMomentumMoment | null {
  if (context.homeTurnovers !== context.awayTurnovers) {
    const team = context.homeTurnovers > context.awayTurnovers ? 'away' : 'home';
    const forced = team === 'home'
      ? context.awayTurnovers
      : context.homeTurnovers;
    return {
      kind: 'turnover',
      team,
      label: 'MOMENTUM FLIP',
      detail: `${forced} takeaways changed the game.`,
    };
  }
  if (context.homeSacks !== context.awaySacks && Math.max(context.homeSacks, context.awaySacks) >= 2) {
    const team = context.homeSacks > context.awaySacks ? 'home' : 'away';
    const sacks = Math.max(context.homeSacks, context.awaySacks);
    return {
      kind: 'sack',
      team,
      label: 'POCKET COLLAPSE',
      detail: `${sacks} sacks tilted the protection battle.`,
    };
  }
  const drives = [...(context.driveSummary ?? [])].sort((a, b) =>
    b.quarter - a.quarter || b.drive - a.drive || (a.team === 'home' ? -1 : 1),
  );
  const redZoneStand = drives.find((drive) =>
    drive.redZoneTrip &&
    drive.result !== 'touchdown' &&
    ((drive.redZoneOutcome === 'field_goal' && drive.points > 0 && drive.points < 6) ||
      (drive.redZoneOutcome === 'stop' && drive.points === 0 && drive.result === 'punt')),
  );
  if (redZoneStand) {
    const offense = redZoneStand.team;
    const defense = offense === 'home' ? 'away' : 'home';
    const outcome = redZoneStand.redZoneOutcome === 'field_goal' ? 'a field goal' : 'no points';
    return {
      kind: 'red_zone_stand',
      team: defense,
      label: 'RED ZONE STAND',
      detail: `red-zone stand in Q${redZoneStand.quarter}, holding the ${offense} offense to ${outcome}.`,
    };
  }
  const thirdDownStop = drives.find((drive) =>
    drive.result === 'punt' &&
    drive.thirdDownStop &&
    drive.thirdDownAttempts > 0 &&
    drive.thirdDownConversions < drive.thirdDownAttempts,
  );
  if (thirdDownStop) {
    const defense = thirdDownStop.team === 'home' ? 'away' : 'home';
    return {
      kind: 'third_down_stop',
      team: defense,
      label: 'MONEY DOWN STOP',
      detail: `third-down stop in Q${thirdDownStop.quarter}, forcing a punt.`,
    };
  }
  const explosivePlay = drives.find((drive) =>
    drive.explosivePlay &&
    drive.explosivePlay.play >= 1 &&
    drive.explosivePlay.play <= drive.plays &&
    drive.explosivePlay.yards >= 15,
  );
  if (explosivePlay?.explosivePlay) {
    return {
      kind: 'explosive_play',
      team: explosivePlay.team,
      label: 'EXPLOSIVE PLAY',
      detail: `${explosivePlay.explosivePlay.yards}-yard gain in Q${explosivePlay.quarter} (drive ${explosivePlay.drive}, play ${explosivePlay.explosivePlay.play}).`,
    };
  }
  return null;
}