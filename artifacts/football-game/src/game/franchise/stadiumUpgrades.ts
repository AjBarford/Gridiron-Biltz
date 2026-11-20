import type { FranchiseState } from '../franchise';
import type {
  StadiumProjectDef,
  StadiumProjectId,
  StadiumQueuedUpgrade,
  StadiumRenovationState,
} from '../types';

export type { StadiumProjectDef, StadiumProjectId, StadiumQueuedUpgrade };

export const STADIUM_PROJECTS: readonly StadiumProjectDef[] = [
  {
    id: 'bowl',
    name: 'Bowl expansion',
    desc: 'Add seats. Bigger gates on gameday.',
    maxLevel: 4,
    costM: [40, 55, 75, 95],
    capacityAdd: 10000,
    ratingAdd: 8,
    engagementAdd: 3,
    facilityBump: 1,
  },
  {
    id: 'suites',
    name: 'Luxury suites',
    desc: 'Club revenue and a louder paid crowd.',
    maxLevel: 3,
    costM: [28, 40, 58],
    capacityAdd: 1200,
    ratingAdd: 6,
    engagementAdd: 4,
    facilityBump: 1,
  },
  {
    id: 'videoboard',
    name: 'Video boards',
    desc: 'Presentation and crowd energy on big plays.',
    maxLevel: 3,
    costM: [18, 26, 36],
    capacityAdd: 0,
    ratingAdd: 5,
    engagementAdd: 5,
    facilityBump: 0,
  },
  {
    id: 'turf',
    name: 'Field surface',
    desc: 'New grass or turf. Cleaner cuts, fewer slips.',
    maxLevel: 2,
    costM: [22, 34],
    capacityAdd: 0,
    ratingAdd: 4,
    engagementAdd: 1,
    facilityBump: 0,
  },
  {
    id: 'club',
    name: 'Club level',
    desc: 'Mid-bowl hospitality. Holds attendance in bad weather.',
    maxLevel: 3,
    costM: [24, 32, 44],
    capacityAdd: 2500,
    ratingAdd: 5,
    engagementAdd: 3,
    facilityBump: 1,
  },
];

export function stadiumProjectLevel(
  fr: Pick<FranchiseState, 'stadiumProjects'>,
  id: StadiumProjectId,
): number {
  return Math.max(0, Math.round(fr.stadiumProjects?.[id] ?? 0));
}

export function stadiumProjectDef(id: StadiumProjectId): StadiumProjectDef | undefined {
  return STADIUM_PROJECTS.find(project => project.id === id);
}

export function stadiumUpgradeCost(id: StadiumProjectId, currentLevel: number): number | null {
  const def = stadiumProjectDef(id);
  if (!def || currentLevel >= def.maxLevel) return null;
  return def.costM[currentLevel] ?? null;
}

export function canScheduleStadiumUpgrade(
  fr: Pick<FranchiseState, 'budget' | 'stadiumProjects' | 'stadiumUpgradeQueue' | 'ownerMode' | 'role'>,
  id: StadiumProjectId,
): boolean {
  if (!fr.ownerMode && fr.role !== 'owner') return false;
  if ((fr.stadiumUpgradeQueue ?? []).some(item => item.id === id)) return false;
  const level = stadiumProjectLevel(fr, id);
  const cost = stadiumUpgradeCost(id, level);
  if (cost == null) return false;
  return (fr.budget ?? 0) >= cost;
}

export function scheduleStadiumUpgrade(fr: FranchiseState, id: StadiumProjectId): boolean {
  if (!canScheduleStadiumUpgrade(fr, id)) return false;
  const def = stadiumProjectDef(id)!;
  const fromLevel = stadiumProjectLevel(fr, id);
  const costM = stadiumUpgradeCost(id, fromLevel)!;
  fr.budget = Number(((fr.budget ?? 0) - costM).toFixed(1));
  fr.ownerCapitalSpendingSeason = Number(((fr.ownerCapitalSpendingSeason ?? 0) + costM).toFixed(1));
  if (!fr.stadiumUpgradeQueue) fr.stadiumUpgradeQueue = [];
  fr.stadiumUpgradeQueue.push({
    id,
    fromLevel,
    toLevel: fromLevel + 1,
    costM,
    seasonQueued: fr.season,
  });
  fr.feed = [
    `🏟 ${def.name} booked — $${costM}M, opens next offseason.`,
    ...(fr.feed ?? []),
  ].slice(0, 8);
  return true;
}

export function completeQueuedStadiumUpgrades(fr: FranchiseState): StadiumQueuedUpgrade[] {
  const queue = fr.stadiumUpgradeQueue ?? [];
  if (queue.length === 0) return [];
  if (!fr.stadiumProjects) fr.stadiumProjects = {};
  const finished: StadiumQueuedUpgrade[] = [];
  for (const item of queue) {
    const def = stadiumProjectDef(item.id);
    if (!def) continue;
    fr.stadiumProjects[item.id] = item.toLevel;
    fr.stadiumCapacity = (fr.stadiumCapacity ?? 60000) + def.capacityAdd;
    fr.stadiumRating = Math.min(100, (fr.stadiumRating ?? 50) + def.ratingAdd);
    fr.fanEngagement = Math.min(100, (fr.fanEngagement ?? 50) + def.engagementAdd);
    if (def.facilityBump > 0) {
      fr.facilitiesStadium = Math.min(5, (fr.facilitiesStadium ?? 1) + def.facilityBump);
    }
    finished.push(item);
  }
  fr.stadiumUpgradeQueue = [];
  if (finished.length) {
    fr.feed = [
      `🏟 Stadium work complete: ${finished.map(item => stadiumProjectDef(item.id)?.name ?? item.id).join(', ')}.`,
      ...(fr.feed ?? []),
    ].slice(0, 8);
  }
  return finished;
}

export function snapshotStadiumRenovation(fr: FranchiseState): StadiumRenovationState {
  return {
    projects: { ...(fr.stadiumProjects ?? {}) },
    queue: [...(fr.stadiumUpgradeQueue ?? [])],
    capacity: fr.stadiumCapacity ?? 60000,
    rating: fr.stadiumRating ?? 50,
    pendingLegacyReno: fr.renovationPending === true,
  };
}
