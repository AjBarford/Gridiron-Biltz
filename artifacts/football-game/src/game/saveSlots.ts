// SAVE SLOT SYSTEM — frontend client
// Calls the API server; falls back to localStorage if the API is unavailable.
// ─────────────────────────────────────────────────────────────────────────────

import type { FranchiseState } from './franchise';
import type { EraId } from './eras';

// ── Types ────────────────────────────────────────────────────────────────────

export interface SaveSlotInfo {
  slotNum: number;        // 0-5
  displayName: string;
  teamAbbr: string;
  eraId: EraId;
  role: string;
  season: number;
  week: number;
  /** Null when the slot is empty. */
  saveData: FranchiseState | null;
}

const BASE_URL = import.meta.env.BASE_URL ?? '/';
const API = `${BASE_URL}api/franchise`.replace('//', '/');
const LS_PREFIX = 'gridiron_slot_';
const DEVICE_KEY = 'gridiron_device_id';
const SLOT_COUNT = 6;

// ── Device ID (anonymous per-device identifier) ──────────────────────────────

export function getDeviceId(): string {
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

// ── API helpers ───────────────────────────────────────────────────────────────

async function apiFetch(path: string, opts?: RequestInit): Promise<Response> {
  return fetch(`${API}${path}`, { ...opts, headers: { 'Content-Type': 'application/json', ...opts?.headers } });
}

// ── Load all 6 slots ─────────────────────────────────────────────────────────

/** Returns an array of exactly 6 SaveSlotInfo entries (empty slots have saveData=null). */
export async function loadSlots(deviceId: string): Promise<SaveSlotInfo[]> {
  const empty = (n: number): SaveSlotInfo => ({
    slotNum: n, displayName: 'Empty', teamAbbr: '', eraId: 'modern',
    role: 'coach', season: 2026, week: 1, saveData: null,
  });
  const slots: SaveSlotInfo[] = Array.from({ length: SLOT_COUNT }, (_, i) => empty(i));

  try {
    const res = await apiFetch(`/slots/${deviceId}`);
    if (res.ok) {
      const data: SaveSlotInfo[] = await res.json();
      for (const s of data) slots[s.slotNum] = s;
      return slots;
    }
  } catch { /* fallthrough to localStorage */ }

  // localStorage fallback
  for (let i = 0; i < SLOT_COUNT; i++) {
    try {
      const raw = localStorage.getItem(`${LS_PREFIX}${i}`);
      if (raw) slots[i] = JSON.parse(raw);
    } catch { /* ignore */ }
  }
  return slots;
}

// ── Save a slot ───────────────────────────────────────────────────────────────

export async function saveSlot(
  deviceId: string, slotNum: number, fr: FranchiseState,
  teamAbbr: string, eraId: EraId, role: string, displayName: string,
): Promise<void> {
  const payload = { deviceId, slotNum, displayName, teamAbbr, eraId, role,
    season: fr.season, week: fr.week, saveData: fr };
  const info: SaveSlotInfo = { slotNum, displayName, teamAbbr, eraId, role,
    season: fr.season, week: fr.week, saveData: fr };
  try {
    const res = await apiFetch('/slots', { method: 'POST', body: JSON.stringify(payload) });
    if (res.ok) return;
  } catch { /* fallthrough */ }
  // localStorage fallback
  localStorage.setItem(`${LS_PREFIX}${slotNum}`, JSON.stringify(info));
}

// ── Delete a slot ─────────────────────────────────────────────────────────────

export async function deleteSlot(deviceId: string, slotNum: number): Promise<void> {
  try {
    await apiFetch(`/slots/${deviceId}/${slotNum}`, { method: 'DELETE' });
  } catch { /* fallthrough */ }
  localStorage.removeItem(`${LS_PREFIX}${slotNum}`);
}
