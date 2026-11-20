import type { FranchiseState } from '../franchise';

export const FRANCHISE_STORAGE_KEY = 'gridiron_franchise_v1';
export const GLOBAL_GRIDIRON_COINS_KEY = 'gridiron_gcoins_v1';

export interface FranchiseStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function browserStorage(): FranchiseStorage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** Return a bounded JSON-safe transport copy without mutating the live save. */
export function compactFranchiseForPersistence(fr: FranchiseState): FranchiseState {
  const copy = typeof structuredClone === 'function'
    ? structuredClone(fr)
    : JSON.parse(JSON.stringify(fr)) as FranchiseState;

  if (copy.playerGameLogs) {
    for (const [key, logs] of Object.entries(copy.playerGameLogs)) {
      copy.playerGameLogs[key] = logs.slice(0, 8);
    }
  }
  if (copy.seasonStatHistory) {
    for (const [key, seasons] of Object.entries(copy.seasonStatHistory)) {
      copy.seasonStatHistory[key] = seasons.slice(0, 10);
    }
  }
  if (copy.richFeed) copy.richFeed = copy.richFeed.slice(0, 30);
  if (copy.weeklyAwards) copy.weeklyAwards = copy.weeklyAwards.slice(0, 20);
  if (copy.monthlyAwards) copy.monthlyAwards = copy.monthlyAwards.slice(0, 10);
  return copy;
}

export function storeFranchiseSnapshot(fr: FranchiseState): void {
  const storage = browserStorage();
  if (!storage) return;
  try {
    storage.setItem(FRANCHISE_STORAGE_KEY, JSON.stringify(compactFranchiseForPersistence(fr)));
  } catch {
    // Quota and disabled-storage failures must not interrupt a live franchise.
  }
}

export function readFranchiseSnapshot(): FranchiseState | null {
  const storage = browserStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(FRANCHISE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { v?: number };
    if (parsed?.v !== 3) {
      if (typeof console !== 'undefined' && parsed?.v) {
        console.warn(`[Franchise] Dropping incompatible save (v:${parsed.v}). Starting fresh.`);
      }
      return null;
    }
    return parsed as FranchiseState;
  } catch {
    return null;
  }
}

export function removeFranchiseSnapshot(): void {
  try {
    browserStorage()?.removeItem(FRANCHISE_STORAGE_KEY);
  } catch {
    // Ignore disabled or unavailable browser storage.
  }
}

export function persistSharedGridironCoins(balance: number): void {
  try {
    browserStorage()?.setItem(GLOBAL_GRIDIRON_COINS_KEY, String(balance));
  } catch {
    // The active franchise save remains authoritative when storage is unavailable.
  }
}