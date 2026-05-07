export interface Vec2 { x: number; y: number; }

export type PlayerRole = 'QB'|'RB'|'WR'|'TE'|'C'|'LG'|'RG'|'LT'|'RT'|'DL'|'LB'|'CB'|'S';
export type PlayerStyle = 'Cannon Arm' | 'Scrambler' | 'Tank';

export interface Player {
  id: number;
  name: string;
  x: number; y: number;
  vx: number; vy: number;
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
  style: PlayerStyle;
  stamina: number;
}

export interface Ball {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  spin: number; spinDir: number;
  carrier: Player | null;
  inFlight: boolean; landed: boolean; incomplete: boolean; shadow: number;
}

export interface Particle {
  x: number; y: number;
  vx: number; vy: number;
  life: number; maxLife: number;
  color: string; size: number;
  type: 'turf' | 'hit' | 'confetti' | 'star' | 'weather';
  gravity: number;
}

export interface NFLTeam {
  name: string; city: string; abbr: string;
  primary: string; secondary: string; textColor: string;
}

export type PlayId = 'hb_dive'|'option'|'counter'|'stretch'|'short_out'|'go_route'|'crossing'|'slant';
export interface Play { id: PlayId; name: string; isRun: boolean; description: string; }

export type DefPlayId = 'man_coverage'|'zone_blitz'|'engage_8'|'cover_3';
export interface DefPlay { id: DefPlayId; name: string; description: string; }

export type GamePhase =
  | 'landing' | 'guest_warning' | 'favorite_team' | 'tutorial'
  | 'main_menu' | 'play_now_sub' | 'coming_soon'
  | 'team_select' | 'match_prep' | 'sliders' | 'player_customize'
  | 'commentary' | 'coin_toss' | 'kickoff'
  | 'play_call' | 'pre_snap' | 'live' | 'pass_mode' | 'ball_in_air'
  | 'tackle_anim' | 'result' | 'touchdown' | 'turnover' | 'pause' | 'game_over';

export type Difficulty = 'Rookie' | 'Pro' | 'All-Star' | 'Champion' | 'Hall of Fame';
export type Weather = 'Clear' | 'Rain' | 'Snow';
export type TimeOfDay = 'Day' | 'Afternoon' | 'Night';
export type JerseyType = 'Classic' | 'Alternate' | 'Rivalry' | 'Throwback' | 'Color Rush';

export interface GameSliders {
  qbAccuracy: number;       // 1-100 — affects pass spread/accuracy
  aiPassRush: number;       // 1-100 — defensive rush aggressiveness
  speedThreshold: number;   // 1-100 — global speed multiplier
  commentaryVolume: number; // 0-100 — future audio
  commentaryEnabled: boolean;
}

export interface GameSettings {
  weather: Weather;
  timeOfDay: TimeOfDay;
}

export interface Camera {
  x: number; y: number; zoom: number; targetZoom: number;
  shakeX: number; shakeY: number; shakeMag: number; shakeFade: number;
}

export interface GameState {
  phase: GamePhase;
  down: number; distance: number; fieldPosition: number; snapFieldPosition: number;
  homeScore: number; awayScore: number;
  quarter: number; timeRemaining: number;
  homeTeam: NFLTeam; awayTeam: NFLTeam;
  possession: 'home' | 'away';
  selectedPlay: Play | null;
  selectedDefPlay: DefPlay | null;
  difficulty: Difficulty;
  settings: GameSettings;
  sliders: GameSliders;
  homeJersey: JerseyType;
  awayJersey: JerseyType;
  customPlayerStyles: Partial<Record<PlayerRole, PlayerStyle>>;
  favoriteTeamIdx: number;
  guestMode: boolean;
  userName: string;
  tutorialStep: number;
  comingSoonText: string;
  prevMenuPhase: GamePhase;
  phaseTimer: number; resultText: string; firstDownMarker: number;
  selectedTeam1: number; selectedTeam2: number; selectedDifficulty: number;
  menuCursor: number; lastGainYards: number;
  tdAnimTimer: number; turnoverText: string;
  controlledTeam: 'home' | 'away';
  pausePrevPhase: GamePhase;
  commentaryStep: number;
  coinTossWinner: 'home' | 'away' | null;
  kickingTeam: 'home' | 'away';
}
