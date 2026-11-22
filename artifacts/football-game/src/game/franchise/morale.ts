/**
 * Player Morale System — franchise locker-room mood.
 *
 * Lives outside GameEngine. Franchise sim and the hub call these helpers
 * to update, read, and explain morale after games, check-ins, and the offseason.
 */

export type MoraleEvent =
  | 'win'
  | 'loss'
  | 'blowout_win'
  | 'blowout_loss'
  | 'check_in'
  | 'bench'
  | 'start'
  | 'trade_request'
  | 'contract_signed'
  | 'cut'
  | 'offseason_reset';

export interface MoraleState {
  /** playerKey → 0..100 */
  players: Record<string, number>;
  /** teamAbbr → 0..100 */
  teams: Record<string, number>;
}

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));

const DELTA: Record<MoraleEvent, number> = {
  win: 4,
  loss: -5,
  blowout_win: 8,
  blowout_loss: -9,
  check_in: 6,
  bench: -3,
  start: 3,
  trade_request: -8,
  contract_signed: 10,
  cut: -4,
  offseason_reset: 0,
};

export function emptyMorale(): MoraleState {
  return { players: {}, teams: {} };
}

export function getPlayerMorale(state: MoraleState, key: string): number {
  return state.players[key] ?? 70;
}

export function getTeamMorale(state: MoraleState, abbr: string): number {
  return state.teams[abbr] ?? 70;
}

/** Apply one event to a player and nudge their team. Returns the new value. */
export function applyMorale(
  state: MoraleState,
  playerKey: string,
  teamAbbr: string,
  event: MoraleEvent,
): number {
  const next = clamp(getPlayerMorale(state, playerKey) + DELTA[event]);
  state.players[playerKey] = next;
  const teamNow = getTeamMorale(state, teamAbbr);
  state.teams[teamAbbr] = clamp(teamNow + Math.round(DELTA[event] * 0.4));
  return next;
}

/** Drift everyone slightly toward 70 between seasons. */
export function offseasonMoraleReset(state: MoraleState): void {
  for (const key of Object.keys(state.players)) {
    const v = state.players[key] ?? 70;
    state.players[key] = clamp(Math.round(v * 0.6 + 70 * 0.4));
  }
  for (const key of Object.keys(state.teams)) {
    const v = state.teams[key] ?? 70;
    state.teams[key] = clamp(Math.round(v * 0.5 + 72 * 0.5));
  }
}

/** Performance multiplier from morale. 0.92 .. 1.08 */
export function moralePerfMult(morale: number): number {
  return 0.92 + (clamp(morale) / 100) * 0.16;
}

export function moraleLabel(morale: number): string {
  if (morale >= 85) return 'Locked in';
  if (morale >= 70) return 'Content';
  if (morale >= 50) return 'Uneasy';
  if (morale >= 35) return 'Frustrated';
  return 'Checked out';
}
