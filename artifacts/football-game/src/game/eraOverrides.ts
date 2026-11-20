// ─────────────────────────────────────────────────────────────────────────────
//  ERA DATA OVERRIDES — persistence layer for the Era Roster Editor
//  Mirrors the pattern used by stadiumOverrides.ts / coachOverrides.ts, but
//  scoped per-era so edits to (e.g.) the 1970s Steel Curtain roster don't
//  bleed into the modern-day roster for the same team.
// ─────────────────────────────────────────────────────────────────────────────

import type {
  CoachingStaff,
  Position,
  RatedPlayer,
  Archetype,
  Tendency,
  TeamDefensiveIdentity,
} from './roster2026';
import type { StadiumOverride } from './stadiumOverrides';
import type { EraId } from './eras';

/** Broad enough to cover every field the Era Roster Editor's player-edit
 *  view can touch: identity, archetype, draft-slot metadata, tendencies, and
 *  any individual rating (spd/awr/thp/... — same universe as RatedPlayer). */
export type EraPlayerOverride = Partial<Omit<RatedPlayer, 'num' | 'pos'>> & {
  name?: string;
  pos?: Position;
  ovr?: number;
  arch?: Archetype;
  draftYear?: number;
  draftRound?: number;
  draftPick?: number;
  tend?: Tendency[];
};

export interface EraTeamDataOverride {
  /** Manually force this team active/inactive within the era (overrides the
   *  real-history-shaped expansion timeline in eras.ts). */
  active?: boolean;
  coaching?: Partial<CoachingStaff>;
  stadium?: Partial<StadiumOverride>;
  /** Optional era-scoped identity patch for defensive probes and future editor
   * surfaces. Nested maps are merged so a single shell/call can be changed
   * without replacing the rest of the team's identity. */
  defensiveIdentity?: Partial<Omit<TeamDefensiveIdentity, 'preferredShells' | 'preferredCalls'>> & {
    preferredShells?: Partial<TeamDefensiveIdentity['preferredShells']>;
    preferredCalls?: Record<string, number>;
  };
  /** Keyed by `${jerseyNum}|${pos}`. */
  players?: Record<string, EraPlayerOverride>;
  /** For renumbered players, maps the visible key back to the generated
   *  player's original number so the override still finds its source player
   *  after roster regeneration. */
  playerBaseNums?: Record<string, number>;
}

export interface EraGlobalOverride {
  /** Manual override of the era's active team count (editor "league size" field). */
  teamCount?: number;
}

interface EraOverrideStore {
  global: Partial<Record<EraId, EraGlobalOverride>>;
  teams: Partial<Record<EraId, Record<string, EraTeamDataOverride>>>;
}

const KEY = 'gridiron_era_overrides_v1';
let cache: EraOverrideStore | null = null;

function emptyStore(): EraOverrideStore {
  return { global: {}, teams: {} };
}

function migrateLegacyRenumberedPlayers(store: EraOverrideStore): boolean {
  let migrated = false;
  for (const teams of Object.values(store.teams)) {
    if (!teams) continue;
    for (const team of Object.values(teams)) {
      const players = team?.players;
      if (!players) continue;
      for (const [playerKey, rawPatch] of Object.entries(players)) {
        const [oldNumText, pos] = playerKey.split('|');
        const oldNum = Number(oldNumText);
        const legacyNum = (rawPatch as EraPlayerOverride & { num?: unknown }).num;
        if (!pos || !Number.isInteger(oldNum) || typeof legacyNum !== 'number' ||
            !Number.isInteger(legacyNum) || legacyNum === oldNum) {
          continue;
        }

        // Older editor builds wrote the new number into the old keyed patch
        // and then created a second, partial patch at the new key. Collapse
        // those two records into one complete override.
        const newKey = `${legacyNum}|${pos}`;
        const { num: _num, pos: _pos, ...legacyPatch } =
          rawPatch as EraPlayerOverride & { num?: unknown; pos?: unknown };
        players[newKey] = { ...legacyPatch, ...(players[newKey] ?? {}) };
        const baseNums = team.playerBaseNums ?? {};
        team.playerBaseNums = {
          ...baseNums,
          [newKey]: baseNums[newKey] ?? oldNum,
        };
        delete players[playerKey];
        delete team.playerBaseNums[playerKey];
        migrated = true;
      }
    }
  }
  return migrated;
}

function load(): EraOverrideStore {
  if (cache) return cache;
  cache = emptyStore();
  try {
    if (typeof localStorage === 'undefined') return cache;
    const raw = localStorage.getItem(KEY);
    if (!raw) return cache;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      cache = { global: parsed.global ?? {}, teams: parsed.teams ?? {} };
      if (migrateLegacyRenumberedPlayers(cache)) persist();
    }
  } catch { /* ignore */ }
  return cache!;
}

function persist(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(KEY, JSON.stringify(cache ?? emptyStore()));
  } catch { /* ignore */ }
}

/** Registered by eraRosters.ts at module load so edits here can bust its
 *  generation cache without creating a hard circular import. */
let _invalidate: ((eraId?: EraId) => void) | null = null;
export function _registerEraCacheInvalidator(fn: (eraId?: EraId) => void): void {
  _invalidate = fn;
}
function bust(eraId: EraId): void {
  _invalidate?.(eraId);
}

// ── Team-level overrides ─────────────────────────────────────────────────────

export function getEraTeamOverride(eraId: EraId, abbr: string): EraTeamDataOverride {
  return load().teams[eraId]?.[abbr] ?? {};
}

export function setEraTeamOverride(eraId: EraId, abbr: string, patch: EraTeamDataOverride): void {
  const s = load();
  if (!s.teams[eraId]) s.teams[eraId] = {};
  const cur = s.teams[eraId]![abbr] ?? {};
  s.teams[eraId]![abbr] = {
    ...cur,
    ...patch,
    coaching: { ...(cur.coaching ?? {}), ...(patch.coaching ?? {}) },
    stadium: { ...(cur.stadium ?? {}), ...(patch.stadium ?? {}) },
    defensiveIdentity: {
      ...(cur.defensiveIdentity ?? {}),
      ...(patch.defensiveIdentity ?? {}),
      preferredShells: {
        ...(cur.defensiveIdentity?.preferredShells ?? {}),
        ...(patch.defensiveIdentity?.preferredShells ?? {}),
      },
      preferredCalls: {
        ...(cur.defensiveIdentity?.preferredCalls ?? {}),
        ...(patch.defensiveIdentity?.preferredCalls ?? {}),
      },
    },
    players: { ...(cur.players ?? {}), ...(patch.players ?? {}) },
    playerBaseNums: { ...(cur.playerBaseNums ?? {}), ...(patch.playerBaseNums ?? {}) },
  };
  persist();
  bust(eraId);
}

export function setEraPlayerOverride(eraId: EraId, abbr: string, playerKey: string, patch: EraPlayerOverride): void {
  const s = load();
  if (!s.teams[eraId]) s.teams[eraId] = {};
  if (!s.teams[eraId]![abbr]) s.teams[eraId]![abbr] = {};
  const t = s.teams[eraId]![abbr]!;
  t.players = { ...(t.players ?? {}), [playerKey]: { ...(t.players?.[playerKey] ?? {}), ...patch } };
  persist();
  bust(eraId);
}

/** Move an era player's complete override when the editor changes its jersey
 * number. The base-number map keeps the override attached to the generated
 * player, whose procedural number remains unchanged until this patch applies. */
export function moveEraPlayerOverride(
  eraId: EraId,
  abbr: string,
  fromPlayerKey: string,
  toPlayerKey: string,
): boolean {
  const s = load();
  if (fromPlayerKey === toPlayerKey) return true;
  if (!s.teams[eraId]) s.teams[eraId] = {};
  if (!s.teams[eraId]![abbr]) s.teams[eraId]![abbr] = {};
  const team = s.teams[eraId]![abbr]!;

  const [fromNumText, fromPos] = fromPlayerKey.split('|');
  const [toNumText, toPos] = toPlayerKey.split('|');
  const fromNum = Number(fromNumText);
  const toNum = Number(toNumText);
  if (!fromPos || fromPos !== toPos || !Number.isInteger(fromNum) || !Number.isInteger(toNum)) return false;

  const players = team.players ?? {};
  // Do not merge two persisted identities. The editor performs the broader
  // generated-roster collision check, while this guard protects callers from
  // combining two already-customized players at the same position.
  if (Object.prototype.hasOwnProperty.call(players, toPlayerKey)) return false;
  const existing = players[fromPlayerKey];
  if (existing) {
    players[toPlayerKey] = { ...existing };
  } else {
    // A jersey change is itself an edit, even when no other fields were saved.
    players[toPlayerKey] = {};
  }
  delete players[fromPlayerKey];
  team.players = players;

  const baseNums = { ...(team.playerBaseNums ?? {}) };
  const baseNum = baseNums[fromPlayerKey] ?? fromNum;
  if (baseNum === toNum) delete baseNums[toPlayerKey];
  else baseNums[toPlayerKey] = baseNum;
  delete baseNums[fromPlayerKey];
  team.playerBaseNums = Object.keys(baseNums).length > 0 ? baseNums : undefined;

  persist();
  bust(eraId);
  return true;
}

export function clearEraTeamOverride(eraId: EraId, abbr: string): void {
  const s = load();
  if (s.teams[eraId]) delete s.teams[eraId]![abbr];
  persist();
  bust(eraId);
}

export function isEraTeamActiveOverride(eraId: EraId, abbr: string): boolean | undefined {
  return load().teams[eraId]?.[abbr]?.active;
}

export function eraTeamCustomized(eraId: EraId, abbr: string): boolean {
  return Object.keys(load().teams[eraId]?.[abbr] ?? {}).length > 0;
}

// ── Era-global overrides (league size, etc.) ─────────────────────────────────

export function getEraGlobalOverride(eraId: EraId): EraGlobalOverride {
  return load().global[eraId] ?? {};
}

export function setEraGlobalOverride(eraId: EraId, patch: EraGlobalOverride): void {
  const s = load();
  s.global[eraId] = { ...(s.global[eraId] ?? {}), ...patch };
  persist();
  bust(eraId);
}

/** Force the in-memory cache to reload from localStorage on next access. */
export function invalidateEraOverrideCache(): void {
  cache = null;
  // The persisted override store is an input to every generated historical
  // roster, league snapshot, and stadium profile. Reloading it without
  // invalidating those derived caches can serve an edit that was cleared (or
  // hide one that was restored) until some unrelated editor action occurs.
  _invalidate?.();
}
