export interface Vec2 {
  x: number;
  y: number;
}

export type PlayerRole =
  | "QB"
  | "RB"
  | "WR"
  | "TE"
  | "C"
  | "LG"
  | "RG"
  | "LT"
  | "RT"
  | "DL"
  | "LB"
  | "CB"
  | "S";

// Consolidated Player Interface
export interface Player {
  id: number; // Keep as number to match your engine's logic
  name: string; // Added: e.g., "J. Allen"
  x: number;
  y: number;
  vx: number;
  vy: number;
  role: PlayerRole;
  isOffense: boolean;
  weight: number;
  maxSpeed: number;
  isCarrier: boolean;
  isTackled: boolean;
  tackleTimer: number;
  routePoints: Vec2[];
  routeIndex: number;
  routeActive: boolean;
  number: number;
  isUserControlled: boolean;
  blockTarget: number | null;
  coverTarget: number | null;
  engaged: boolean;
  engagedTimer: number;
  facingRight: boolean;
  animFrame: number;
  animTimer: number;
  // Added from Prompt 2 requirements:
  style: "Cannon Arm" | "Scrambler" | "Tank";
  strength: number;
  stamina: number;
}

export interface Ball {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
  spinDir: number;
  carrier: Player | null;
  inFlight: boolean;
  landed: boolean;
  incomplete: boolean;
  shadow: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  type: "turf" | "hit" | "confetti" | "star";
  gravity: number;
}

export interface NFLTeam {
  name: string;
  city: string;
  abbr: string;
  primary: string;
  secondary: string;
  textColor: string;
}

export type PlayId =
  | "hb_dive"
  | "option"
  | "counter"
  | "short_out"
  | "go_route"
  | "crossing";

export interface Play {
  id: PlayId;
  name: string;
  isRun: boolean;
  description: string;
}

export type GamePhase =
  | "team_select"
  | "commentary"
  | "coin_toss"
  | "kickoff"
  | "play_call"
  | "pre_snap"
  | "live"
  | "pass_mode"
  | "ball_in_air"
  | "tackle_anim"
  | "result"
  | "touchdown"
  | "turnover"
  | "pause"
  | "game_over";

// Using your new numeric 1-5 scale for logic, and string labels for UI
export type DifficultyLabel =
  | "Rookie"
  | "Pro"
  | "All-Star"
  | "Champion"
  | "Hall of Fame";

export interface GameSettings {
  difficulty: 1 | 2 | 3 | 4 | 5;
  weather: "Clear" | "Rain" | "Snow";
  time: "Day" | "Afternoon" | "Night";
  commentaryEnabled: boolean;
}

export interface Camera {
  x: number;
  y: number;
  zoom: number;
  targetZoom: number;
  shakeX: number;
  shakeY: number;
  shakeMag: number;
  shakeFade: number;
}

export interface GameState {
  phase: GamePhase;
  down: number;
  distance: number;
  fieldPosition: number;
  snapFieldPosition: number;
  homeScore: number;
  awayScore: number;
  quarter: number;
  timeRemaining: number;
  homeTeam: NFLTeam;
  awayTeam: NFLTeam;
  possession: "home" | "away";
  selectedPlay: Play | null;
  difficulty: DifficultyLabel;
  settings: GameSettings; // Integrated the new settings here
  phaseTimer: number;
  resultText: string;
  firstDownMarker: number;
  selectedTeam1: number;
  selectedTeam2: number;
  selectedDifficulty: number;
  menuCursor: number;
  lastGainYards: number;
  tdAnimTimer: number;
  turnoverText: string;
  controlledTeam: "home" | "away";
  pausePrevPhase: GamePhase;
  commentaryStep: number;
  coinTossWinner: "home" | "away" | null;
  kickingTeam: "home" | "away";
}
