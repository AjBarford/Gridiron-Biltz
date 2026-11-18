import { PLAYS } from "./plays";
import type { Difficulty, Play, PlayCategory, PlayId } from "./types";

export interface CpuPlayContext {
  down: number;
  distance: number;
  fieldPosition: number;
  quarter: number;
  timeRemaining: number;
  scoreDiff: number;
  difficulty: Difficulty;
  offensiveStyle?: string;
  drivePersonality?: string;
  recentPlayIds?: readonly PlayId[];
  runSuccessRate?: number;
  passSuccessRate?: number;
  blitzRate?: number;
  stackedBoxRate?: number;
  manCoverageRate?: number;
  zoneCoverageRate?: number;
}

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const QUICK_PLAY_IDS = new Set<PlayId>([
  "slant", "hitch", "short_out", "checkdown_screen", "screen", "stick", "mesh",
]);

const MAN_BEATERS = new Set<PlayId>(["crossing", "mesh", "post", "slant"]);
const ZONE_BEATERS = new Set<PlayId>(["hitch", "stick", "flood", "checkdown_screen"]);

const STRATEGY_BY_DIFFICULTY: Record<Difficulty, number> = {
  Rookie: 0.62,
  Pro: 0.78,
  "All-Star": 0.92,
  Champion: 1.04,
  "Hall of Fame": 1.12,
};

function categoryBoost(
  category: PlayCategory | undefined,
  fallback: PlayCategory,
  multiplier: number,
  strategy: number,
): number {
  const activeCategory = category ?? fallback;
  if (activeCategory !== fallback) return 1;
  const normalized = Math.max(0.35, multiplier);
  return 1 + (normalized - 1) * strategy;
}

/** Selects a legal, situation-aware offensive play without mutating game state. */
export function chooseCpuPlay(
  context: CpuPlayContext,
  random: () => number = Math.random,
): Play {
  const down = clamp(Math.trunc(Number.isFinite(context.down) ? context.down : 1), 1, 4);
  const distance = clamp(Number.isFinite(context.distance) ? context.distance : 10, 1, 99);
  const fieldPosition = clamp(Number.isFinite(context.fieldPosition) ? context.fieldPosition : 50, 0, 100);
  const seconds = Math.max(0, Number.isFinite(context.timeRemaining) ? context.timeRemaining : 0);
  const late = context.quarter >= 4;
  const trailing = context.scoreDiff < 0;
  const leading = context.scoreDiff > 0;
  const twoMinute = late && seconds <= 120;
  const fourMinute = late && seconds <= 240;
  const strategy = STRATEGY_BY_DIFFICULTY[context.difficulty] ?? 0.85;

  let passChance = 0.48;
  if (down === 2) {
    passChance = distance >= 8 ? 0.68 : distance <= 3 ? 0.34 : 0.50;
  } else if (down >= 3) {
    passChance = distance >= 8 ? 0.84 : distance <= 2 ? 0.24 : 0.64;
  }

  if (twoMinute) {
    passChance = trailing ? 0.88 : leading ? 0.18 : 0.55;
  } else if (fourMinute && leading && context.scoreDiff >= 8) {
    passChance = Math.min(passChance, 0.32);
  } else if (late && trailing && context.scoreDiff <= -8) {
    passChance = Math.max(passChance, 0.78);
  }

  if (context.runSuccessRate !== undefined && context.runSuccessRate < 2.2) {
    passChance += 0.10;
  }
  if (context.passSuccessRate !== undefined && context.passSuccessRate > 8.5) {
    passChance += 0.06;
  }

  switch (context.offensiveStyle) {
    case "Air Raid": passChance += 0.13; break;
    case "Run Heavy": passChance -= 0.16; break;
    case "Vertical Attack": passChance += 0.07; break;
    case "West Coast": passChance += 0.04; break;
  }
  passChance = clamp(passChance, 0.08, 0.94);

  const runPlays = PLAYS.filter(play => play.isRun);
  const passPlays = PLAYS.filter(play => !play.isRun);
  const recent = context.recentPlayIds ?? [];
  const runBase = (1 - passChance) / Math.max(1, runPlays.length);
  const passBase = passChance / Math.max(1, passPlays.length);

  let totalWeight = 0;
  const weighted = PLAYS.map(play => {
    let weight = play.isRun ? runBase : passBase;
    const category = play.category;

    if (down >= 3 && distance >= 8) {
      weight *= play.isRun ? 0.36 : category === "deep_pass" || category === "medium_pass" ? 1.25 : 1.08;
    }
    if (distance <= 2 && down >= 3) {
      weight *= play.isRun
        ? categoryBoost(category, "run_inside", 1.55, strategy)
        : category === "short_pass" || category === "screen" ? 1.3 : 0.78;
    }
    if (fieldPosition >= 95) {
      weight *= play.isRun
        ? categoryBoost(category, "run_inside", 1.55, strategy)
        : category === "deep_pass" ? 0.45 : 1.18;
    } else if (fieldPosition >= 80) {
      if (category === "deep_pass") weight *= 0.55;
      if (category === "short_pass" || category === "medium_pass" || category === "screen") weight *= 1.18;
    }
    if (fieldPosition <= 10 && (category === "screen" || category === "short_pass")) {
      weight *= 1.22;
    }
    if (twoMinute && !play.isRun) weight *= QUICK_PLAY_IDS.has(play.id) ? 1.35 : 1.12;
    if ((context.blitzRate ?? 0) >= 0.55) {
      weight *= QUICK_PLAY_IDS.has(play.id) ? 1.55 : play.isRun ? 0.86 : 0.96;
    }
    if ((context.stackedBoxRate ?? 0) >= 0.55) {
      weight *= play.isRun ? 0.68 : category === "medium_pass" || category === "deep_pass" ? 1.35 : 1.12;
    }
    if ((context.manCoverageRate ?? 0) >= 0.55 && MAN_BEATERS.has(play.id)) weight *= 1.4;
    if ((context.zoneCoverageRate ?? 0) >= 0.55 && ZONE_BEATERS.has(play.id)) weight *= 1.4;

    if (context.drivePersonality === "power_run" && play.isRun) weight *= 1.28;
    if (context.drivePersonality === "shotgun_heavy" && !play.isRun) weight *= 1.2;
    if (context.drivePersonality === "conservative") {
      weight *= play.isRun || QUICK_PLAY_IDS.has(play.id) ? 1.12 : 0.88;
    }
    if (context.drivePersonality === "aggressive_red_zone" && fieldPosition >= 75) {
      weight *= play.isRun || category === "short_pass" || category === "medium_pass" ? 1.18 : 0.82;
    }

    const recentIndex = recent.lastIndexOf(play.id);
    if (recentIndex === recent.length - 1) weight *= 0.34;
    else if (recentIndex >= Math.max(0, recent.length - 4)) weight *= 0.58;
    else if (recentIndex >= 0) weight *= 0.78;

    weight = Math.max(0.0001, weight);
    totalWeight += weight;
    return { play, weight };
  });

  let roll = clamp(random(), 0, 0.999999) * totalWeight;
  for (const candidate of weighted) {
    roll -= candidate.weight;
    if (roll < 0) return candidate.play;
  }
  return weighted.at(-1)?.play ?? PLAYS[0]!;
}
