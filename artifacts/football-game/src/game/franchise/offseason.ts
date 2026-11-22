/**
 * Offseason flow — steps the user walks after the Super Bowl.
 *
 * Kept out of GameEngine so the hub can drive it without more engine code.
 */

export type OffseasonStep =
  | 'awards'
  | 'retirements'
  | 'free_agency'
  | 'draft'
  | 'roster_cuts'
  | 'training_camp'
  | 'done';

export const OFFSEASON_STEPS: { id: OffseasonStep; label: string; hint: string }[] = [
  { id: 'awards', label: 'Awards', hint: 'Hand out season awards and morale bumps' },
  { id: 'retirements', label: 'Retirements', hint: 'Veterans hang it up' },
  { id: 'free_agency', label: 'Free Agency', hint: 'Sign and lose players' },
  { id: 'draft', label: 'Draft', hint: 'Pick the next class' },
  { id: 'roster_cuts', label: 'Roster Cuts', hint: 'Trim to the limit' },
  { id: 'training_camp', label: 'Training Camp', hint: 'Morale and chemistry settle' },
  { id: 'done', label: 'Ready', hint: 'New season is set' },
];

export function nextOffseasonStep(current: OffseasonStep): OffseasonStep {
  const i = OFFSEASON_STEPS.findIndex(s => s.id === current);
  return OFFSEASON_STEPS[Math.min(i + 1, OFFSEASON_STEPS.length - 1)]!.id;
}

export function offseasonProgress(current: OffseasonStep): number {
  const i = OFFSEASON_STEPS.findIndex(s => s.id === current);
  return Math.round((i / (OFFSEASON_STEPS.length - 1)) * 100);
}
