import type { FranchiseState } from '../franchise';
import type {
  ContractGuaranteeType,
  PlayerContract,
  RatedPlayer,
} from '../roster2026';

export const contractGuaranteeTypeLabel = (type: ContractGuaranteeType | undefined): string =>
  type === 'full' ? 'FULL'
    : type === 'rolling' ? 'ROLLING'
      : type === 'conditional' ? 'CONDITIONAL'
        : 'GUARANTEE';

export const hasSeasonalGuaranteeSchedule = (contract: PlayerContract | undefined): boolean =>
  !!contract?.annualBreakdown?.some((row) => row.guaranteedCash !== undefined);

export const seasonalGuaranteeLabel = (row: PlayerContract['annualBreakdown'][number]): string =>
  row.guaranteedCash === undefined
    ? 'GUAR. —'
    : `${contractGuaranteeTypeLabel(row.guaranteeType)} $${row.guaranteedCash}M`;

export interface ContractValuePresentation {
  contractValueLabel: 'PERIOD SNAPSHOT' | null;
  capImpactLabel: 'MODERN CAP ESTIMATE' | null;
  contractNote: string | null;
}

export function contractValuePresentation(player: RatedPlayer): ContractValuePresentation {
  if (!player.historicalIdentity) {
    return { contractValueLabel: null, capImpactLabel: null, contractNote: null };
  }

  return {
    contractValueLabel: 'PERIOD SNAPSHOT',
    capImpactLabel: 'MODERN CAP ESTIMATE',
    contractNote: player.historicalIdentity.contractNote
      ?? 'Nominal historical contract snapshot; not modern cap-adjusted.',
  };
}

export const SALARY_CAP_M = 285;
export const TOP22_ROSTER_SLOTS = 22;
export const TOP22_SALARY_SCALE_M_PER_OVR = 0.12;

export interface SalaryCapSummary {
  teamIdx: number;
  teamAbbr: string;
  budgetM: number;
  capHitM: number;
  remainingM: number;
  top22Count: number;
}

function salaryBudgetFor(fr: Pick<FranchiseState, 'budget'>): number {
  const budget = Number(fr.budget);
  return Number.isFinite(budget) && budget >= 0 ? budget : SALARY_CAP_M;
}

function top22CapValue(ovr: number): number {
  const safeOvr = Number.isFinite(ovr) ? Math.max(0, ovr) : 0;
  return safeOvr * TOP22_SALARY_SCALE_M_PER_OVR;
}

/** Calculate a cap summary from a roster supplied by the Franchise boundary. */
export function salaryCapSummaryForRoster(
  fr: Pick<FranchiseState, 'budget' | 'salaryCapOn'>,
  teamIdx: number,
  teamAbbr: string,
  roster: readonly RatedPlayer[],
): SalaryCapSummary {
  const top22 = roster
    .slice()
    .sort((a, b) => (Number(b.ovr) || 0) - (Number(a.ovr) || 0))
    .slice(0, TOP22_ROSTER_SLOTS);
  const capHitM = Number(top22.reduce((sum, player) => sum + top22CapValue(Number(player.ovr)), 0).toFixed(1));
  const budgetM = salaryBudgetFor(fr);
  const capOn = fr.salaryCapOn !== false;
  return {
    teamIdx,
    teamAbbr,
    budgetM,
    capHitM,
    remainingM: capOn ? Number((budgetM - capHitM).toFixed(1)) : 9999,
    top22Count: top22.length,
  };
}

export const TRADE_PICK_VALUES: Record<number, number> = {
  1: 82,
  2: 45,
  3: 20,
};

export function tradePlayerValue(player: RatedPlayer, fr: FranchiseState): number {
  const age = player.age ?? 26;
  const ageFactor = Math.max(0.72, Math.min(1.18, 1 + (26 - age) * 0.025));
  const ovr = Number(player.ovr ?? 50);
  const potential = Number(player.potential ?? ovr);
  const recent = player.careerStats?.[player.careerStats.length - 1] as Record<string, unknown> | undefined;
  let production = 0;
  if (recent) {
    for (const [key, raw] of Object.entries(recent)) {
      if (key === 'year' || key === 'team' || key === 'gp' || key === 'gs') continue;
      if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
        production += Math.min(7, Math.sqrt(raw) * 0.62);
      }
    }
  }
  const awards = Math.min(8, (player.awards?.length ?? 0) * 2);
  const annualCash = player.contract?.annualBreakdown?.find(entry => entry.year === fr.season)?.cash
    ?? (player.contract?.totalValue ?? 0) / Math.max(1, player.contract?.yearsRemaining ?? 1);
  const salaryDrag = Math.min(32, Number(annualCash || 0) * 0.55);
  return Math.max(8, Math.round(((ovr - 50) * 2.15 + (potential - 60) * 0.72 + production + awards) * ageFactor - salaryDrag));
}

export function tradePackageValue(
  players: readonly RatedPlayer[],
  selectedIndices: readonly number[],
  pickRounds: readonly number[],
  fr: FranchiseState,
): number {
  let total = 0;
  selectedIndices.forEach(index => {
    const player = players[index];
    if (player) total += tradePlayerValue(player, fr);
  });
  pickRounds.forEach(round => { total += TRADE_PICK_VALUES[round] ?? 0; });
  return Math.round(total);
}