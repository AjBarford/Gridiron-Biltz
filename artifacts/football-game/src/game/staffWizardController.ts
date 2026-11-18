import {
  type DefPhilosophy,
  type OffPhilosophy,
  type StaffProfile,
  type StaffRole,
  DEF_PHILOSOPHIES,
  OFF_PHILOSOPHIES,
  buildAttributesFor,
  inheritedStaffDraft,
  newStaffDraft,
} from "./staffProfile";
import { STAFF_PRESETS, applyPresetToDraft, type StaffPreset } from "./staffPresets";
import type { FranchiseRole } from "./franchise";
import type { GamePhase } from "./types";

export type StaffWizardPhase =
  | "franchise_staff_choice"
  | "franchise_staff_preset"
  | "franchise_staff_create"
  | "franchise_staff_summary";

export interface StaffWizardSnapshot {
  phase: StaffWizardPhase;
  parentRole: FranchiseRole;
  teamLabel: string;
  step: number;
  revision: number;
  draft: StaffProfile | null;
  allowedRoles: StaffRole[];
  presets: StaffPreset[];
}

export type StaffWizardDirection = "back" | "next";

const FIRST_NAMES = [
  "Bill", "Tom", "Pete", "Andy", "John", "Mike", "Sean", "Brian",
  "Kyle", "Matt", "Doug", "Frank", "Robert", "Marcus", "Eric", "Aaron",
];

const LAST_NAMES = [
  "Belichick", "Carroll", "Reid", "Shanahan", "Harbaugh", "Tomlin", "McVay",
  "LaFleur", "Stefanski", "Daboll", "Saleh", "Vrabel", "Pederson", "Sirianni",
  "Campbell", "McDermott", "Pike", "Smith", "Johnson", "Williams", "Anderson",
  "Keller", "Dungy", "Cowher", "Gruden", "McAfee", "Bruns", "Fitzpatrick",
  "Peterson", "Kubiak", "Saban", "Manning", "Fitzsimmons", "Fowler", "Hackett",
];

const STAFF_PHASES = new Set<StaffWizardPhase>([
  "franchise_staff_choice",
  "franchise_staff_preset",
  "franchise_staff_create",
  "franchise_staff_summary",
]);

export function staffRolesForParent(parentRole: FranchiseRole): StaffRole[] {
  if (parentRole === "coach") return ["hc", "oc", "dc"];
  if (parentRole === "gm") return ["gm"];
  if (parentRole === "owner") return ["owner"];
  return ["hc"];
}

export function staffPresetsForParent(parentRole: FranchiseRole): StaffPreset[] {
  const roles = staffRolesForParent(parentRole);
  const seen = new Set<string>();
  return STAFF_PRESETS.filter((preset) => {
    if (!preset.roles.some((role) => roles.includes(role)) || seen.has(preset.id)) return false;
    seen.add(preset.id);
    return true;
  }).slice(0, 12);
}

function normalizeOffense(value: string | undefined): OffPhilosophy {
  const normalized = (value ?? "").toLowerCase();
  if (normalized.includes("west")) return "west_coast";
  if (normalized.includes("run")) return "run_heavy";
  if (normalized.includes("spread")) return "spread_option";
  if (normalized.includes("air") || normalized.includes("vertical")) return "air_raid";
  if (normalized.includes("innov")) return "innovative";
  return OFF_PHILOSOPHIES.includes(normalized as OffPhilosophy) ? normalized as OffPhilosophy : "pro_style";
}

function normalizeDefense(value: string | undefined): DefPhilosophy {
  const normalized = (value ?? "").toLowerCase();
  if (normalized.includes("blitz")) return "blitz_heavy";
  if (normalized.includes("zone")) return "zone";
  if (normalized.includes("man") || normalized.includes("press")) return "man_press";
  if (normalized.includes("turnover")) return "turnover_focused";
  return DEF_PHILOSOPHIES.includes(normalized as DefPhilosophy) ? normalized as DefPhilosophy : "hybrid";
}

function randomName(): { first: string; last: string } {
  return {
    first: FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)]!,
    last: LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)]!,
  };
}

export function applyStaffProfileName(profile: StaffProfile): void {
  profile.name = profile.displayName?.trim() ||
    `${profile.firstName ?? ""} ${profile.lastName ?? ""}`.trim();
}

export function hasValidStaffName(profile: StaffProfile): boolean {
  return Boolean(
    profile.displayName?.trim() ||
    (profile.firstName?.trim() && profile.lastName?.trim()),
  );
}

export class StaffWizardController {
  draft: StaffProfile | null = null;
  step = 0;
  revision = 0;

  beginCustom(role: StaffRole): void {
    const draft = newStaffDraft(role);
    const name = randomName();
    draft.firstName = name.first;
    draft.lastName = name.last;
    applyStaffProfileName(draft);
    this.draft = draft;
    this.step = 0;
    this.revision++;
  }

  beginExisting(role: StaffRole, offense?: string, defense?: string): void {
    this.draft = inheritedStaffDraft(
      role,
      normalizeOffense(offense),
      normalizeDefense(defense),
    );
    this.step = 0;
    this.revision++;
  }

  selectPreset(parentRole: FranchiseRole, presetId: string | null): void {
    if (!this.draft) return;
    if (presetId) {
      const preset = staffPresetsForParent(parentRole).find((item) => item.id === presetId);
      if (!preset) return;
      const next: StaffProfile = {
        ...this.draft,
        appearance: { ...this.draft.appearance },
        philosophy: { ...this.draft.philosophy },
        attributes: { ...this.draft.attributes },
      };
      applyPresetToDraft(next, preset);
      this.draft = next;
    }
    this.step = 0;
    this.revision++;
  }

  updateDraft(draft: StaffProfile): void {
    const next = {
      ...draft,
      appearance: { ...draft.appearance },
      philosophy: { ...draft.philosophy },
      attributes: { ...draft.attributes },
    };
    if (this.draft && (
      draft.background !== this.draft.background ||
      draft.personality !== this.draft.personality
    )) {
      next.attributes = buildAttributesFor(draft.background, draft.personality);
    }
    applyStaffProfileName(next);
    this.draft = {
      ...next,
    };
    this.revision++;
  }

  randomizeName(): void {
    if (!this.draft) return;
    const name = randomName();
    this.updateDraft({
      ...this.draft,
      firstName: name.first,
      lastName: name.last,
      displayName: "",
      name: `${name.first} ${name.last}`,
    });
  }

  setStep(step: number): void {
    this.step = Math.max(0, Math.min(4, Math.trunc(step)));
    this.revision++;
  }

  reset(): void {
    this.draft = null;
    this.step = 0;
    this.revision++;
  }

  snapshot(
    phase: GamePhase,
    parentRole: FranchiseRole,
    teamLabel: string,
  ): StaffWizardSnapshot | null {
    if (!STAFF_PHASES.has(phase as StaffWizardPhase)) return null;
    return {
      phase: phase as StaffWizardPhase,
      parentRole,
      teamLabel,
      step: this.step,
      revision: this.revision,
      draft: this.draft,
      allowedRoles: staffRolesForParent(parentRole),
      presets: staffPresetsForParent(parentRole),
    };
  }
}
