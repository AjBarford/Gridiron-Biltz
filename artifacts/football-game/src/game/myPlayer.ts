/**
 * My Player — persistent "create-a-player" identity stored in localStorage.
 * Used by customization_my_player phase (accessible from the Customization Hub
 * outside of any career or franchise mode). Appearance reuses StaffAppearance
 * so drawStaffPortrait / drawPlayerPortrait can render it directly.
 */

import type { StaffAppearance } from './staffProfile';
import { defaultStaffAppearance } from './staffProfile';

export type MyPlayerPosition =
  | 'QB' | 'RB' | 'WR' | 'TE' | 'OL'
  | 'DL' | 'LB' | 'CB' | 'S' | 'K' | 'P';

export const MY_PLAYER_POSITIONS: readonly MyPlayerPosition[] = [
  'QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'CB', 'S', 'K', 'P',
];

export interface MyPlayerData {
  appearance: StaffAppearance;
  firstName: string;
  lastName: string;
  position: MyPlayerPosition;
  jerseyNum: number;
  hand: 'R' | 'L';
}

const STORAGE_KEY = 'gridiron_my_player_v1';

function defaults(): MyPlayerData {
  return {
    appearance: defaultStaffAppearance(),
    firstName: '',
    lastName: '',
    position: 'QB',
    jerseyNum: 1,
    hand: 'R',
  };
}

export function getMyPlayer(): MyPlayerData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults();
    const p = JSON.parse(raw) as Partial<MyPlayerData>;
    const d = defaults();
    return {
      appearance: { ...d.appearance, ...(p.appearance ?? {}) },
      firstName:  typeof p.firstName === 'string' ? p.firstName : d.firstName,
      lastName:   typeof p.lastName  === 'string' ? p.lastName  : d.lastName,
      position:   (p.position as MyPlayerPosition) ?? d.position,
      jerseyNum:  typeof p.jerseyNum === 'number'  ? p.jerseyNum : d.jerseyNum,
      hand:       p.hand === 'L' ? 'L' : 'R',
    };
  } catch {
    return defaults();
  }
}

export function saveMyPlayer(data: MyPlayerData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function resetMyPlayer(): void {
  localStorage.removeItem(STORAGE_KEY);
}
