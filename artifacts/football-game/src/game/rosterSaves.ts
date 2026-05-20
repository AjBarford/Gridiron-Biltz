// ─── ROSTER SAVE SLOT SYSTEM ──────────────────────────────────────────────────
// Manages up to 5 named roster snapshots in localStorage. Each snapshot is a
// frozen copy of all three override maps (players, coaches, teams) so the user
// can maintain multiple league configurations and swap between them.
//
// Keys used by the three override modules (must stay in sync with their KEY consts):
const PLAYER_LS_KEY  = 'gridiron_player_ratings_v1';
const COACH_LS_KEY   = 'gridiron_coach_overrides_v1';
const TEAM_LS_KEY    = 'gridiron_team_branding_v1';

const SAVES_KEY  = 'gridiron_roster_saves_v1';
const ACTIVE_KEY = 'gridiron_active_roster_slot'; // null = base game

export const MAX_SLOTS = 5;

export interface RosterSlot {
  name: string;
  savedAt: string;        // ISO timestamp
  playerData: string;     // raw JSON stored under PLAYER_LS_KEY
  coachData: string;      // raw JSON stored under COACH_LS_KEY
  teamData: string;       // raw JSON stored under TEAM_LS_KEY
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

function readLS(key: string): string {
  try { return localStorage.getItem(key) ?? '{}'; } catch { return '{}'; }
}

function writeLS(key: string, val: string): void {
  try { localStorage.setItem(key, val); } catch { /* storage full / private mode */ }
}

function loadSlots(): (RosterSlot | null)[] {
  try {
    const raw = localStorage.getItem(SAVES_KEY);
    if (!raw) return Array(MAX_SLOTS).fill(null);
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length === MAX_SLOTS) return parsed;
    // Migrate if length changed
    const out: (RosterSlot | null)[] = Array(MAX_SLOTS).fill(null);
    for (let i = 0; i < MAX_SLOTS && i < parsed.length; i++) out[i] = parsed[i];
    return out;
  } catch {
    return Array(MAX_SLOTS).fill(null);
  }
}

function persistSlots(slots: (RosterSlot | null)[]): void {
  writeLS(SAVES_KEY, JSON.stringify(slots));
}

// ─── Public API ───────────────────────────────────────────────────────────────

/** Return all 5 slots (null = empty). */
export function getRosterSlots(): (RosterSlot | null)[] {
  return loadSlots();
}

/** Snapshot the current override state into slot idx (0-4). */
export function saveCurrentToSlot(idx: number, name: string): void {
  if (idx < 0 || idx >= MAX_SLOTS) return;
  const slots = loadSlots();
  slots[idx] = {
    name: name.trim() || `Roster ${idx + 1}`,
    savedAt: new Date().toISOString(),
    playerData: readLS(PLAYER_LS_KEY),
    coachData:  readLS(COACH_LS_KEY),
    teamData:   readLS(TEAM_LS_KEY),
  };
  persistSlots(slots);
}

/** Restore a saved slot into the active localStorage override maps.
 *  Returns false if the slot is empty. */
export function applySlot(
  idx: number,
  callbacks: { invalidatePlayers: () => void; invalidateCoaches: () => void; invalidateTeams: () => void },
): boolean {
  const slots = loadSlots();
  const slot = slots[idx];
  if (!slot) return false;
  writeLS(PLAYER_LS_KEY, slot.playerData);
  writeLS(COACH_LS_KEY,  slot.coachData);
  writeLS(TEAM_LS_KEY,   slot.teamData);
  callbacks.invalidatePlayers();
  callbacks.invalidateCoaches();
  callbacks.invalidateTeams();
  setActiveSlotIdx(idx);
  return true;
}

/** Clear a slot. */
export function deleteSlot(idx: number): void {
  if (idx < 0 || idx >= MAX_SLOTS) return;
  const slots = loadSlots();
  slots[idx] = null;
  persistSlots(slots);
  if (getActiveSlotIdx() === idx) setActiveSlotIdx(null);
}

/** Export one slot as a portable JSON string (for file download). Returns null if empty. */
export function exportSlotAsJSON(idx: number): string | null {
  const slots = loadSlots();
  const slot = slots[idx];
  if (!slot) return null;
  return JSON.stringify({ _type: 'gridiron_roster_v1', ...slot }, null, 2);
}

/** Export the CURRENT live overrides as a portable JSON string. */
export function exportCurrentAsJSON(name: string): string {
  const slot: RosterSlot = {
    name: name.trim() || 'My Roster',
    savedAt: new Date().toISOString(),
    playerData: readLS(PLAYER_LS_KEY),
    coachData:  readLS(COACH_LS_KEY),
    teamData:   readLS(TEAM_LS_KEY),
  };
  return JSON.stringify({ _type: 'gridiron_roster_v1', ...slot }, null, 2);
}

/** Import a JSON string (from file upload) into the first empty slot.
 *  Returns the slot index used, or -1 if all slots are full or invalid. */
export function importFromJSON(
  json: string,
  callbacks: { invalidatePlayers: () => void; invalidateCoaches: () => void; invalidateTeams: () => void },
): number {
  let parsed: unknown;
  try { parsed = JSON.parse(json); } catch { return -1; }
  if (typeof parsed !== 'object' || !parsed) return -1;
  const obj = parsed as Record<string, unknown>;
  if (obj['_type'] !== 'gridiron_roster_v1') return -1;

  const slot: RosterSlot = {
    name:       typeof obj['name']       === 'string' ? obj['name']       : 'Imported Roster',
    savedAt:    typeof obj['savedAt']    === 'string' ? obj['savedAt']    : new Date().toISOString(),
    playerData: typeof obj['playerData'] === 'string' ? obj['playerData'] : '{}',
    coachData:  typeof obj['coachData']  === 'string' ? obj['coachData']  : '{}',
    teamData:   typeof obj['teamData']   === 'string' ? obj['teamData']   : '{}',
  };

  const slots = loadSlots();
  const emptyIdx = slots.findIndex(s => s === null);
  if (emptyIdx === -1) return -1; // all slots full

  slots[emptyIdx] = slot;
  persistSlots(slots);

  // Also apply immediately
  writeLS(PLAYER_LS_KEY, slot.playerData);
  writeLS(COACH_LS_KEY,  slot.coachData);
  writeLS(TEAM_LS_KEY,   slot.teamData);
  callbacks.invalidatePlayers();
  callbacks.invalidateCoaches();
  callbacks.invalidateTeams();
  setActiveSlotIdx(emptyIdx);
  return emptyIdx;
}

// ─── Active slot tracking ─────────────────────────────────────────────────────

/** Which slot is currently loaded (-1 = base game / none). */
export function getActiveSlotIdx(): number | null {
  try {
    const v = localStorage.getItem(ACTIVE_KEY);
    if (v === null || v === '') return null;
    const n = parseInt(v, 10);
    return isNaN(n) ? null : n;
  } catch { return null; }
}

export function setActiveSlotIdx(idx: number | null): void {
  try {
    if (idx === null) localStorage.removeItem(ACTIVE_KEY);
    else              localStorage.setItem(ACTIVE_KEY, String(idx));
  } catch { /* ignore */ }
}

/** Human-readable label for the active roster. */
export function getActiveSlotLabel(): string {
  const idx = getActiveSlotIdx();
  if (idx === null) return 'Base Game Roster';
  const slot = getRosterSlots()[idx];
  return slot ? slot.name : 'Base Game Roster';
}

/** Reset all override maps to empty (reverts to base game). */
export function resetToBaseRoster(
  callbacks: { invalidatePlayers: () => void; invalidateCoaches: () => void; invalidateTeams: () => void },
): void {
  writeLS(PLAYER_LS_KEY, '{}');
  writeLS(COACH_LS_KEY,  '{}');
  writeLS(TEAM_LS_KEY,   '{}');
  callbacks.invalidatePlayers();
  callbacks.invalidateCoaches();
  callbacks.invalidateTeams();
  setActiveSlotIdx(null);
}
