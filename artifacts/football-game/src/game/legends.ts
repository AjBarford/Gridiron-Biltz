/**
 * Gridiron Legends campaign data.
 *
 * This module owns authored, fictional legend identities and the small
 * persistence layer that sits beside the existing local save systems. It does
 * not create a second gameplay engine: moments resolve through GameEngine's
 * normal play, physics, stats, and result flow.
 */

export type LegendPosition = 'QB' | 'WR' | 'RB' | 'TE' | 'EDGE' | 'LB' | 'CB' | 'S';
export type LegendMomentDifficulty = 'ROOKIE' | 'BREAKOUT' | 'PLAYOFF' | 'LEGACY';
export type LegendDifficulty = 'ROOKIE' | 'PRO' | 'LEGEND';
export type LegendObjectiveKind =
  | 'touchdown'
  | 'complete_passes'
  | 'gain_yards'
  | 'first_down'
  | 'avoid_turnover'
  | 'sack'
  | 'stop'
  | 'turnover';

export interface LegendRatings {
  overall: number;
  speed: number;
  power: number;
  awareness: number;
  signature: string;
}

export interface LegendAppearance {
  face: string;
  hair: string;
  hairColor?: 'black' | 'brown' | 'blonde' | 'red' | 'auburn' | 'gray' | 'white' | 'bald';
  skin: string;
  facialHair: string;
  build: string;
  height: number;
  weight: number;
  jerseyNumber: number;
}

export interface LegendReward {
  id: string;
  label: string;
  kind: 'gridiron_coins' | 'gear' | 'career' | 'franchise' | 'choice';
  amount?: number;
  itemId?: string;
}

export interface LegendRewardBag {
  id: string;
  title: string;
  kind: 'random' | 'choice';
  rewards: LegendReward[];
  choices?: LegendReward[];
}

export const LEGEND_DIFFICULTY_SETTINGS: Record<LegendDifficulty, {
  label: string;
  multiplier: number;
  description: string;
}> = {
  ROOKIE: { label: 'ROOKIE', multiplier: 1, description: 'Clearer reads · standard rewards' },
  PRO: { label: 'PRO', multiplier: 1.5, description: 'Sharper AI · better rewards' },
  LEGEND: { label: 'LEGEND', multiplier: 2.25, description: 'Tight windows · elite rewards' },
};

export interface LegendObjective {
  kind: LegendObjectiveKind;
  target: number;
  label: string;
}

export interface LegendMoment {
  id: string;
  legendId: string;
  chapter: string;
  chapterIndex: number;
  title: string;
  year: number;
  eraLabel: string;
  situation: string;
  objective: string;
  primary: LegendObjective;
  secondary?: LegendObjective;
  role: LegendPosition;
  homeAbbr: string;
  awayAbbr: string;
  homeScore: number;
  awayScore: number;
  quarter: number;
  timeRemaining: number;
  down: number;
  distance: number;
  fieldPosition: number;
  rewardXp: number;
  rewardCoins: number;
  difficulty: LegendMomentDifficulty;
  signature: boolean;
}

export interface LegendProfile {
  id: string;
  name: string;
  shortName: string;
  position: LegendPosition;
  era: string;
  teamLine: string;
  status: string;
  bio: string;
  traits: string[];
  ratings: LegendRatings;
  appearance: LegendAppearance;
  accent: string;
  moments: LegendMoment[];
}

export interface LegendProgress {
  selectedLegendId: string;
  completedMomentIds: string[];
  unlockedMomentIds: string[];
  totalXp: number;
  totalCoins: number;
  difficulty: LegendMomentDifficulty;
  lastCompletedMomentId: string | null;
  lastResult: 'complete' | 'failed' | null;
  selectedDifficulty?: LegendDifficulty;
  openedRewardBagIds?: string[];
  ownedRewardIds?: string[];
}

const STORAGE_KEY = 'gridiron_legends_progress_v1';

interface MomentSeed {
  chapter: string;
  title: string;
  yearOffset: number;
  eraLabel: string;
  situation: string;
  objective: string;
  primary: LegendObjective;
  secondary?: LegendObjective;
  homeScore: number;
  awayScore: number;
  quarter: number;
  timeRemaining: number;
  down: number;
  distance: number;
  fieldPosition: number;
  difficulty: LegendMomentDifficulty;
  signature?: boolean;
}

interface LegendSeedIdentity {
  appearance?: LegendAppearance;
}

const TRENT_BAYLOR_FIRST_CHAPTER: MomentSeed = {
  chapter: 'CHAPTER 1',
  title: 'THE PICK 199',
  yearOffset: 0,
  eraLabel: '199TH PICK · PRESEASON · 4TH QUARTER',
  situation: 'Trent Baylor slips all the way to the 6th round of the draft. Teams passed on him for his lack of athleticism, giving him the ultimate chip on his shoulder.',
  objective: 'Enter your first preseason game in the 4th quarter. Drive 80 yards for the game-winning touchdown to prove you belong on the roster.',
  primary: { kind: 'gain_yards', target: 80, label: 'DRIVE 80 YARDS' },
  secondary: { kind: 'touchdown', target: 1, label: 'SCORE THE GAME-WINNING TOUCHDOWN' },
  homeScore: 17,
  awayScore: 20,
  quarter: 4,
  timeRemaining: 240,
  down: 1,
  distance: 10,
  fieldPosition: 20,
  difficulty: 'ROOKIE',
  signature: true,
};

const CHAPTER_SEEDS: MomentSeed[] = [
  {
    chapter: 'ROOKIE YEAR',
    title: 'WELCOME TO THE LEAGUE',
    yearOffset: 0,
    eraLabel: 'ROOKIE SEASON · FINAL 2:14',
    situation: 'Your first start comes down to one final drive and one clean decision.',
    objective: 'Complete two plays and finish the drive with points.',
    primary: { kind: 'first_down', target: 1, label: 'GET A FIRST DOWN' },
    secondary: { kind: 'avoid_turnover', target: 1, label: 'PROTECT THE FOOTBALL' },
    homeScore: 17, awayScore: 20, quarter: 4, timeRemaining: 134, down: 2, distance: 7, fieldPosition: 58,
    difficulty: 'ROOKIE',
  },
  {
    chapter: 'ROOKIE YEAR',
    title: 'FIRST FLASH',
    yearOffset: 1,
    eraLabel: 'ROOKIE SEASON · RED ZONE',
    situation: 'The defense is crowded inside. Find the one matchup that can break the game open.',
    objective: 'Create a scoring play from inside the twenty.',
    primary: { kind: 'touchdown', target: 1, label: 'SCORE A TOUCHDOWN' },
    secondary: { kind: 'avoid_turnover', target: 1, label: 'NO TURNOVER' },
    homeScore: 13, awayScore: 16, quarter: 4, timeRemaining: 96, down: 3, distance: 5, fieldPosition: 82,
    difficulty: 'ROOKIE',
  },
  {
    chapter: 'BREAKOUT YEAR',
    title: 'THE BREAKOUT',
    yearOffset: 3,
    eraLabel: 'BREAKOUT SEASON · TWO-MINUTE DRILL',
    situation: 'The stadium has seen the flashes. Now sustain the whole drive under pressure.',
    objective: 'Move the chains twice before time expires.',
    primary: { kind: 'gain_yards', target: 35, label: 'GAIN 35 YARDS' },
    secondary: { kind: 'first_down', target: 2, label: 'CONVERT TWO FIRST DOWNS' },
    homeScore: 21, awayScore: 24, quarter: 4, timeRemaining: 120, down: 1, distance: 10, fieldPosition: 44,
    difficulty: 'BREAKOUT',
  },
  {
    chapter: 'BREAKOUT YEAR',
    title: 'THE ANSWER',
    yearOffset: 4,
    eraLabel: 'BREAKOUT SEASON · THIRD DOWN',
    situation: 'The opponent has adjusted. Beat the look they are daring you to attack.',
    objective: 'Convert a third down and finish with a touchdown or turnover.',
    primary: { kind: 'first_down', target: 1, label: 'CONVERT THIRD DOWN' },
    secondary: { kind: 'touchdown', target: 1, label: 'FINISH WITH A TOUCHDOWN' },
    homeScore: 10, awayScore: 14, quarter: 3, timeRemaining: 188, down: 3, distance: 8, fieldPosition: 61,
    difficulty: 'BREAKOUT',
  },
  {
    chapter: 'PLAYOFF RUN',
    title: 'THE PLAYOFF BREAKOUT',
    yearOffset: 6,
    eraLabel: 'PLAYOFFS · FINAL 1:42',
    situation: 'One mistake ends the season. Trust the assignment and take the open answer.',
    objective: 'Lead the decisive possession without giving the game away.',
    primary: { kind: 'first_down', target: 2, label: 'CONVERT TWO FIRST DOWNS' },
    secondary: { kind: 'avoid_turnover', target: 1, label: 'NO TURNOVER' },
    homeScore: 24, awayScore: 27, quarter: 4, timeRemaining: 102, down: 1, distance: 10, fieldPosition: 48,
    difficulty: 'PLAYOFF',
    signature: true,
  },
  {
    chapter: 'PLAYOFF RUN',
    title: 'THE GAME-WINNER',
    yearOffset: 7,
    eraLabel: 'CONFERENCE FINAL · GOAL LINE',
    situation: 'The defense knows the moment is coming. Make the final read before the final snap.',
    objective: 'Take the lead with a game-winning scoring play.',
    primary: { kind: 'touchdown', target: 1, label: 'SCORE THE GAME-WINNER' },
    secondary: { kind: 'avoid_turnover', target: 1, label: 'PROTECT THE FOOTBALL' },
    homeScore: 20, awayScore: 23, quarter: 4, timeRemaining: 47, down: 2, distance: 4, fieldPosition: 88,
    difficulty: 'PLAYOFF',
    signature: true,
  },
  {
    chapter: 'LEGACY',
    title: 'THE RECORD MOMENT',
    yearOffset: 9,
    eraLabel: 'CAREER PEAK · UNDER THE LIGHTS',
    situation: 'The record is within reach, but winning the snap matters more than the number.',
    objective: 'Stack a signature play on top of a team win.',
    primary: { kind: 'gain_yards', target: 50, label: 'GAIN 50 YARDS' },
    secondary: { kind: 'touchdown', target: 1, label: 'SCORE A TOUCHDOWN' },
    homeScore: 28, awayScore: 28, quarter: 4, timeRemaining: 214, down: 1, distance: 10, fieldPosition: 36,
    difficulty: 'LEGACY',
  },
  {
    chapter: 'LEGACY',
    title: 'THE LEGACY MOMENT',
    yearOffset: 10,
    eraLabel: 'CHAMPIONSHIP GAME · FINAL DRIVE',
    situation: 'This is the moment that stays on the highlight reel. Write the ending yourself.',
    objective: 'Complete the championship drive and leave with the lead.',
    primary: { kind: 'touchdown', target: 1, label: 'WIN THE CHAMPIONSHIP DRIVE' },
    secondary: { kind: 'avoid_turnover', target: 1, label: 'NO TURNOVER' },
    homeScore: 27, awayScore: 30, quarter: 4, timeRemaining: 168, down: 1, distance: 10, fieldPosition: 52,
    difficulty: 'LEGACY',
    signature: true,
  },
];

const LEGEND_SEEDS: Array<Omit<LegendProfile, 'moments' | 'appearance'> & LegendSeedIdentity & { momentSeeds?: MomentSeed[] }> = [
  {
    id: 'marcus-vale',
    name: 'MARCUS VALE',
    shortName: 'M. VALE',
    position: 'QB',
    era: '1990s–2000s ERA',
    teamLine: 'Iron City · Harbor State',
    status: 'THE POCKET ARCHITECT',
    bio: 'A patient field general who made the right throw feel inevitable when the lights were brightest.',
    traits: ['Anticipation Thrower', 'Clutch Performer', 'Pocket Architect'],
    ratings: { overall: 97, speed: 78, power: 96, awareness: 99, signature: 'Late-game decisions' },
     appearance: { face: 'veteran', hair: 'slick_back', hairColor: 'brown', skin: '#b97852', facialHair: 'short_box_beard', build: 'normal', height: 76, weight: 218, jerseyNumber: 12 },
    accent: '#f4c95d',
  },
  {
    id: 'trent-baylor',
    name: 'TRENT BAYLOR',
    shortName: 'T. BAYLOR',
    position: 'QB',
    era: '1990s–2000s ERA',
    teamLine: 'Colonists · New England',
    status: 'THE 199TH-PICK COMEBACK',
    bio: 'A sixth-round quarterback who turned every scouting doubt into another reason to stay in the pocket and finish the drive.',
    traits: ['Chip on the Shoulder', 'Fourth-Quarter Poise', 'Roster Closer'],
    ratings: { overall: 91, speed: 68, power: 90, awareness: 98, signature: 'Late-game composure' },
     appearance: { face: 'classic', hair: 'crew_cut', hairColor: 'black', skin: '#c98b62', facialHair: 'clean_shaven', build: 'normal', height: 75, weight: 225, jerseyNumber: 12 },
    accent: '#f59e0b',
    momentSeeds: [TRENT_BAYLOR_FIRST_CHAPTER, ...CHAPTER_SEEDS.slice(1)],
  },
  {
    id: 'jalen-cross',
    name: 'JALEN CROSS',
    shortName: 'J. CROSS',
    position: 'WR',
    era: '1980s–2000s ERA',
    teamLine: 'Bay City · Red Valley',
    status: 'THE ROUTE TECHNICIAN',
    bio: 'A complete receiver whose release, hands, and timing turned narrow windows into chain-moving plays.',
    traits: ['Elite Hands', 'Route Technician', 'Clutch Performer'],
    ratings: { overall: 98, speed: 94, power: 84, awareness: 98, signature: 'Contested catches' },
     appearance: { face: 'sharp', hair: 'short_locs', hairColor: 'black', skin: '#6b3e2e', facialHair: 'chinstrap', build: 'lean', height: 74, weight: 198, jerseyNumber: 81 },
    accent: '#e879f9',
  },
  {
    id: 'darius-king',
    name: 'DARIUS KING',
    shortName: 'D. KING',
    position: 'RB',
    era: '1970s–1980s ERA',
    teamLine: 'Lake City · Capital United',
    status: 'THE LAST-YARD KING',
    bio: 'A compact runner with balance through contact and the vision to find daylight in a crowded box.',
    traits: ['Contact Balance', 'One-Cut Vision', 'Ball Security'],
    ratings: { overall: 96, speed: 93, power: 95, awareness: 91, signature: 'Finish through contact' },
     appearance: { face: 'strong_jaw', hair: 'high_top_fade', hairColor: 'black', skin: '#7d472f', facialHair: 'full_beard', build: 'compact', height: 71, weight: 224, jerseyNumber: 28 },
    accent: '#7dd3fc',
  },
  {
    id: 'malcolm-reed',
    name: 'MALCOLM REED',
    shortName: 'M. REED',
    position: 'EDGE',
    era: '1980s ERA',
    teamLine: 'Empire City · Capital United',
    status: 'THE BLIND-SIDE STRIKE',
    bio: 'A relentless edge defender who changed drives with timing, leverage, and one violent first step.',
    traits: ['Edge Burst', 'Strip-Sack Threat', 'Closer'],
    ratings: { overall: 97, speed: 95, power: 96, awareness: 94, signature: 'Pressure on demand' },
     appearance: { face: 'fierce', hair: 'buzz_cut', hairColor: 'black', skin: '#9b6042', facialHair: 'stubble', build: 'wide', height: 76, weight: 268, jerseyNumber: 91 },
    accent: '#f97316',
  },
  {
    id: 'talia-brooks',
    name: 'TALIA BROOKS',
    shortName: 'T. BROOKS',
    position: 'CB',
    era: '1990s ERA',
    teamLine: 'Metro Stars · Bay City',
    status: 'THE LOCKDOWN CORNER',
    bio: 'A patient cover defender who played the receiver, the leverage, and the ball without panic.',
    traits: ['Press Technique', 'Ball Hawk', 'Sideline Leverage'],
    ratings: { overall: 95, speed: 96, power: 81, awareness: 97, signature: 'Late hands' },
     appearance: { face: 'athletic', hair: 'braided_rows', hairColor: 'black', skin: '#6b3e2e', facialHair: 'clean_shaven', build: 'lean', height: 71, weight: 190, jerseyNumber: 24 },
    accent: '#38bdf8',
  },
  {
    id: 'owen-frost',
    name: 'OWEN FROST',
    shortName: 'O. FROST',
    position: 'TE',
    era: '2000s ERA',
    teamLine: 'Harbor State · North Coast',
    status: 'THE MATCHUP PROBLEM',
    bio: 'A big target with soft hands who made third down and the red zone his private territory.',
    traits: ['Seam Threat', 'Red-Zone Hands', 'Blocking Trust'],
    ratings: { overall: 94, speed: 86, power: 92, awareness: 95, signature: 'Third-down reliability' },
     appearance: { face: 'broad', hair: 'low_fade', hairColor: 'brown', skin: '#a96f4d', facialHair: 'goatee', build: 'wide', height: 78, weight: 255, jerseyNumber: 88 },
    accent: '#a78bfa',
  },
];

function homeAwayFor(position: LegendPosition, index: number): { home: string; away: string } {
  if (position === 'EDGE' || position === 'CB') {
    return index % 2 === 0 ? { home: 'NYE', away: 'WAS' } : { home: 'CHI', away: 'GBP' };
  }
  return index % 2 === 0 ? { home: 'NEP', away: 'ATL' } : { home: 'SF4', away: 'DAL' };
}

function createMoments(
  legend: Omit<LegendProfile, 'moments' | 'appearance'> & LegendSeedIdentity & { momentSeeds?: MomentSeed[] },
): LegendMoment[] {
  const chapterSeeds = legend.momentSeeds ?? CHAPTER_SEEDS;
  return chapterSeeds.map((seed, index) => {
    const teams = homeAwayFor(legend.position, index);
    return {
      ...seed,
      id: `${legend.id}-moment-${index + 1}`,
      legendId: legend.id,
      chapterIndex: index,
      year: 1985 + seed.yearOffset,
      role: legend.position,
      homeAbbr: teams.home,
      awayAbbr: teams.away,
      rewardXp: 100 + index * 45,
      rewardCoins: 15 + index * 10,
      signature: seed.signature === true,
    };
  });
}

export const LEGEND_PROFILES: LegendProfile[] = LEGEND_SEEDS.map(legend => ({
  ...legend,
  appearance: legend.appearance ?? {
    face: 'default',
    hair: 'crew_cut',
    skin: '#c98b62',
    facialHair: 'clean_shaven',
    build: 'normal',
    height: 74,
    weight: 210,
    jerseyNumber: 1,
  },
  moments: createMoments(legend),
}));

export function getLegend(id: string | undefined): LegendProfile {
  return LEGEND_PROFILES.find(legend => legend.id === id) ?? LEGEND_PROFILES[0]!;
}

export function getLegendMoment(legendId: string, momentId: string | undefined): LegendMoment {
  const legend = getLegend(legendId);
  return legend.moments.find(moment => moment.id === momentId) ?? legend.moments[0]!;
}

export function createLegendProgress(): LegendProgress {
  const first = LEGEND_PROFILES[0]!;
  return {
    selectedLegendId: first.id,
    completedMomentIds: [],
    unlockedMomentIds: [first.moments[0]!.id],
    totalXp: 0,
    totalCoins: 0,
    difficulty: 'ROOKIE',
    lastCompletedMomentId: null,
    lastResult: null,
    selectedDifficulty: 'ROOKIE',
    openedRewardBagIds: [],
    ownedRewardIds: [],
  };
}

export function loadLegendProgress(): LegendProgress {
  const fallback = createLegendProgress();
  if (typeof localStorage === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<LegendProgress>;
    const selected = getLegend(parsed.selectedLegendId);
    const validIds = new Set(
      LEGEND_PROFILES.flatMap(legend => legend.moments.map(moment => moment.id)),
    );
    const completed = Array.isArray(parsed.completedMomentIds)
      ? parsed.completedMomentIds.filter(id => typeof id === 'string' && validIds.has(id))
      : [];
    const unlocked = Array.isArray(parsed.unlockedMomentIds)
      ? parsed.unlockedMomentIds.filter(id => typeof id === 'string' && validIds.has(id))
      : [selected.moments[0]!.id];
    const unlockedWithSelectedStart = unlocked.includes(selected.moments[0]!.id)
      ? unlocked
      : [...unlocked, selected.moments[0]!.id];
    return {
      selectedLegendId: selected.id,
      completedMomentIds: completed,
      unlockedMomentIds: unlockedWithSelectedStart.length ? unlockedWithSelectedStart : [selected.moments[0]!.id],
      totalXp: typeof parsed.totalXp === 'number' ? Math.max(0, parsed.totalXp) : 0,
      totalCoins: typeof parsed.totalCoins === 'number' ? Math.max(0, parsed.totalCoins) : 0,
      difficulty: parsed.difficulty === 'BREAKOUT' || parsed.difficulty === 'PLAYOFF' || parsed.difficulty === 'LEGACY'
        ? parsed.difficulty
        : 'ROOKIE',
      lastCompletedMomentId: typeof parsed.lastCompletedMomentId === 'string' ? parsed.lastCompletedMomentId : null,
      lastResult: parsed.lastResult === 'complete' || parsed.lastResult === 'failed' ? parsed.lastResult : null,
      selectedDifficulty: parsed.selectedDifficulty === 'PRO' || parsed.selectedDifficulty === 'LEGEND'
        ? parsed.selectedDifficulty
        : 'ROOKIE',
      openedRewardBagIds: Array.isArray(parsed.openedRewardBagIds)
        ? parsed.openedRewardBagIds.filter(id => typeof id === 'string')
        : [],
      ownedRewardIds: Array.isArray(parsed.ownedRewardIds)
        ? parsed.ownedRewardIds.filter(id => typeof id === 'string')
        : [],
    };
  } catch {
    return fallback;
  }
}

export function setLegendDifficulty(
  progress: LegendProgress,
  difficulty: LegendDifficulty,
): LegendProgress {
  return { ...progress, selectedDifficulty: difficulty };
}

export function legendRewardBagFor(
  moment: LegendMoment,
  difficulty: LegendDifficulty = 'ROOKIE',
): LegendRewardBag {
  const multiplier = LEGEND_DIFFICULTY_SETTINGS[difficulty].multiplier;
  const coinReward = Math.round((moment.rewardCoins + 20) * multiplier);
  const bagId = `${moment.id}:${difficulty}`;
  const randomRewards: LegendReward[] = [
    { id: `${bagId}:coins`, label: `+${coinReward} GRIDIRON COINS`, kind: 'gridiron_coins', amount: coinReward },
    { id: `${bagId}:gear`, label: `${moment.signature ? 'Signature' : 'Retro'} equipment`, kind: 'gear', itemId: `${moment.legendId}_${moment.chapterIndex + 1}_gear` },
    { id: `${bagId}:career`, label: '+1 Career development token', kind: 'career', itemId: `${moment.legendId}_career_token` },
  ];
  const final = moment.chapterIndex >= 7;
  return final
    ? {
      id: `${bagId}:final`,
      title: 'LEGACY REWARD BAG',
      kind: 'choice',
      rewards: [randomRewards[0]!, randomRewards[1]!],
      choices: [
        ...randomRewards,
        { id: `${bagId}:franchise`, label: '+1 Franchise scouting token', kind: 'franchise', itemId: `${moment.legendId}_franchise_token` },
      ],
    }
    : {
      id: bagId,
      title: 'MOMENT REWARD BAG',
      kind: 'random',
      rewards: randomRewards,
    };
}

export function saveLegendProgress(progress: LegendProgress): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Private browsing/storage limits should not stop a playable moment.
  }
}

export function selectLegend(progress: LegendProgress, legendId: string): LegendProgress {
  const legend = getLegend(legendId);
  const unlockedMomentIds = progress.unlockedMomentIds.includes(legend.moments[0]!.id)
    ? progress.unlockedMomentIds
    : [...progress.unlockedMomentIds, legend.moments[0]!.id];
  return {
    ...progress,
    selectedLegendId: legend.id,
    // Campaign progress is global. The carousel changes the active story but
    // must not discard completed moments from another legend.
    completedMomentIds: progress.completedMomentIds,
    unlockedMomentIds,
    lastCompletedMomentId: null,
    lastResult: null,
  };
}

export function completeLegendMoment(
  progress: LegendProgress,
  moment: LegendMoment,
): LegendProgress {
  const alreadyCompleted = progress.completedMomentIds.includes(moment.id);
  const completed = alreadyCompleted
    ? progress.completedMomentIds
    : [...progress.completedMomentIds, moment.id];
  const legend = getLegend(moment.legendId);
  const next = legend.moments[moment.chapterIndex + 1];
  const unlocked = next && !progress.unlockedMomentIds.includes(next.id)
    ? [...progress.unlockedMomentIds, next.id]
    : progress.unlockedMomentIds;
  return {
    ...progress,
    selectedLegendId: legend.id,
    completedMomentIds: completed,
    unlockedMomentIds: unlocked,
    // A retry/replay can revisit a completed moment, but rewards are granted
    // only once so local progress cannot be farmed by repeated completions.
    totalXp: progress.totalXp + (alreadyCompleted ? 0 : moment.rewardXp),
    totalCoins: progress.totalCoins + (alreadyCompleted ? 0 : moment.rewardCoins),
    lastCompletedMomentId: moment.id,
    lastResult: 'complete',
  };
}

export function failLegendMoment(progress: LegendProgress, momentId: string): LegendProgress {
  return { ...progress, lastCompletedMomentId: momentId, lastResult: 'failed' };
}

export function isLegendMomentUnlocked(progress: LegendProgress, moment: LegendMoment): boolean {
  return progress.unlockedMomentIds.includes(moment.id) || progress.completedMomentIds.includes(moment.id);
}
