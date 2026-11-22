/**
 * Dynamic UI themes — colors follow the active team.
 * Used by the franchise hub and menus so the chrome matches the franchise.
 */

export interface UiTheme {
  primary: string;
  secondary: string;
  bg: string;
  panel: string;
  text: string;
  muted: string;
  accent: string;
}

const FALLBACK: UiTheme = {
  primary: '#3aa0ff',
  secondary: '#d4af37',
  bg: '#0c1420',
  panel: '#141c28',
  text: '#ffffff',
  muted: '#8a96a8',
  accent: '#d4af37',
};

/** Build a theme from a team's colors. */
export function themeFromTeam(primary?: string, secondary?: string, text?: string): UiTheme {
  return {
    primary: primary || FALLBACK.primary,
    secondary: secondary || FALLBACK.secondary,
    bg: '#0c1420',
    panel: '#141c28',
    text: text || '#ffffff',
    muted: '#8a96a8',
    accent: secondary || '#d4af37',
  };
}

/** Preset themes if no team is active. */
export const THEME_PRESETS: Record<string, UiTheme> = {
  classic: FALLBACK,
  midnight: { ...FALLBACK, primary: '#6c5ce7', accent: '#a29bfe' },
  crimson: { ...FALLBACK, primary: '#e74c3c', accent: '#f1c40f' },
  forest: { ...FALLBACK, primary: '#27ae60', accent: '#f39c12' },
};
