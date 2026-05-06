import type { Ball, Camera, GameState, Particle, Player, PlayerRole, Vec2 } from './types';
import { TEAMS } from './teams';
import { PLAYS } from './plays';

// ═══════════════════════════════════════════
//  CONSTANTS
// ═══════════════════════════════════════════
const CW = 960;
const CH = 540;
const FW = 1200; // field total width (120 yards)
const FH = 480;  // field height
const EZW = 100; // end zone width (10 yards)
const YARD = 10; // px per yard
const PF_X0 = EZW;        // playing field left x
const PF_X1 = FW - EZW;   // playing field right x

const GRAVITY = 900; // px/s² for ball
const PASS_SPD = 560; // base pass horizontal speed

const PW = 14; // player width
const PH = 18; // player height

type DiffKey = 'Rookie' | 'Pro' | 'All-Star' | 'Champion' | 'Hall of Fame';
const DIFF: Record<DiffKey, { speed: number; pursuit: number }> = {
  'Rookie':       { speed: 0.50, pursuit: 0.38 },
  'Pro':          { speed: 0.65, pursuit: 0.55 },
  'All-Star':     { speed: 0.80, pursuit: 0.72 },
  'Champion':     { speed: 0.92, pursuit: 0.88 },
  'Hall of Fame': { speed: 1.00, pursuit: 1.00 },
};

const SPD: Record<string, number> = {
  WR: 290, CB: 280, RB: 268, S: 272, LB: 258,
  QB: 232, TE: 250, DL: 230,
  C: 172, LG: 170, RG: 170, LT: 168, RT: 168,
};
const WGT: Record<string, number> = {
  C: 3.2, LG: 3.1, RG: 3.1, LT: 3.0, RT: 3.0,
  DL: 2.8, TE: 2.3, LB: 2.1, RB: 2.0, S: 1.7,
  QB: 1.6, CB: 1.5, WR: 1.4,
};

const ACCEL = 720;
const FRICTION = 0.80;

// ═══════════════════════════════════════════
//  HELPERS
// ═══════════════════════════════════════════
function lerp(a: number, b: number, t: number) { return a + (b - a) * t; }
function clamp(v: number, lo: number, hi: number) { return Math.max(lo, Math.min(hi, v)); }
function d2(ax: number, ay: number, bx: number, by: number) {
  return Math.sqrt((bx - ax) ** 2 + (by - ay) ** 2);
}
function norm(dx: number, dy: number): [number, number] {
  const l = Math.sqrt(dx * dx + dy * dy) || 1;
  return [dx / l, dy / l];
}
function rnd(lo: number, hi: number) { return lo + Math.random() * (hi - lo); }

// ═══════════════════════════════════════════
//  PLAYER WITH COLOR FIELDS
// ═══════════════════════════════════════════
interface ColoredPlayer extends Player {
  tc: string;  // team primary color
  ac: string;  // team accent / secondary
  txc: string; // text color on jersey
}

// ═══════════════════════════════════════════
//  GAME ENGINE
// ═══════════════════════════════════════════
export class GameEngine {
  private ctx: CanvasRenderingContext2D;
  private keys = new Set<string>();
  private keysJP = new Set<string>();
  private mouse = { x: CW / 2, y: CH / 2, down: false };
  private passTarget: Vec2 | null = null;

  private state!: GameState;
  private players: ColoredPlayer[] = [];
  private ball!: Ball;
  private camera!: Camera;
  private particles: Particle[] = [];

  private boundKD!: (e: KeyboardEvent) => void;
  private boundKU!: (e: KeyboardEvent) => void;

  constructor(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
    void canvas;
    this.ctx = ctx;
    this.initState();
    this.setupListeners();
  }

  destroy() {
    window.removeEventListener('keydown', this.boundKD);
    window.removeEventListener('keyup', this.boundKU);
  }

  // ─── INPUT ───────────────────────────────
  private setupListeners() {
    this.boundKD = (e: KeyboardEvent) => {
      if (!this.keys.has(e.key)) this.keysJP.add(e.key);
      this.keys.add(e.key);
      if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
    };
    this.boundKU = (e: KeyboardEvent) => this.keys.delete(e.key);
    window.addEventListener('keydown', this.boundKD);
    window.addEventListener('keyup', this.boundKU);
  }

  onMouseMove(x: number, y: number) { this.mouse.x = x; this.mouse.y = y; }

  onMouseDown(x: number, y: number, btn: number) {
    if (btn !== 0) return;
    this.mouse = { x, y, down: true };
    const ph = this.state.phase;
    if (ph === 'live') { this.state.phase = 'pass_mode'; }
    if (ph === 'team_select') { this.checkTeamSelectClick(x, y); }
    if (ph === 'play_call') { this.checkPlayCallClick(x, y); }
    if (ph === 'game_over') { this.initState(); }
    if (ph === 'result' || ph === 'turnover') {
      this.state.phaseTimer = 99; // skip ahead
    }
  }

  onMouseUp(x: number, y: number, btn: number) {
    if (btn !== 0) return;
    this.mouse = { x, y, down: false };
    if (this.state.phase === 'pass_mode') this.throwBall();
  }

  // ─── STATE INIT ──────────────────────────
  private initState() {
    this.state = {
      phase: 'team_select',
      down: 1, distance: 10, fieldPosition: 20,
      snapFieldPosition: 20,
      homeScore: 0, awayScore: 0,
      quarter: 1, timeRemaining: 120,
      homeTeam: TEAMS[13], awayTeam: TEAMS[17],
      possession: 'home',
      selectedPlay: null, difficulty: 'Pro',
      phaseTimer: 0, resultText: '',
      firstDownMarker: 30,
      selectedTeam1: 13, selectedTeam2: 17,
      selectedDifficulty: 1,
      menuCursor: 0,
      lastGainYards: 0,
      tdAnimTimer: 0, turnoverText: '',
    };
    this.camera = {
      x: FW / 2, y: FH / 2,
      zoom: 1.0, targetZoom: 1.0,
      shakeX: 0, shakeY: 0,
      shakeMag: 0, shakeFade: 0.82,
    };
    this.ball = this.mkBall(FW / 2, FH / 2);
    this.players = [];
    this.particles = [];
  }

  private startGame() {
    const s = this.state;
    const diffs: DiffKey[] = ['Rookie', 'Pro', 'All-Star', 'Champion', 'Hall of Fame'];
    s.difficulty = diffs[s.selectedDifficulty];
    s.homeTeam = TEAMS[s.selectedTeam1];
    s.awayTeam = TEAMS[s.selectedTeam2];
    s.homeScore = 0; s.awayScore = 0;
    s.quarter = 1; s.timeRemaining = 120;
    s.possession = 'home';
    s.fieldPosition = 20; s.down = 1; s.distance = 10;
    s.firstDownMarker = 30;
    s.phase = 'play_call'; s.phaseTimer = 0;
  }

  private mkBall(x: number, y: number): Ball {
    return { x, y, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, spinDir: 1, carrier: null, inFlight: false, landed: false, incomplete: false, shadow: 0 };
  }

  // ─── FORMATION SETUP ─────────────────────
  private setupPlay() {
    this.players = [];
    this.particles = [];
    const s = this.state;
    const sx = PF_X0 + s.fieldPosition * YARD; // snap x
    const cy = FH / 2;
    const play = s.selectedPlay!;

    const oTeam = s.possession === 'home' ? s.homeTeam : s.awayTeam;
    const dTeam = s.possession === 'home' ? s.awayTeam : s.homeTeam;

    const mk = (id: number, role: PlayerRole, x: number, y: number, isOff: boolean, num: number): ColoredPlayer => ({
      id, x, y, vx: 0, vy: 0, role, isOffense: isOff,
      weight: WGT[role] ?? 2, maxSpeed: SPD[role] ?? 200,
      isCarrier: false, isTackled: false, tackleTimer: 0,
      routePoints: [], routeIndex: 0, routeActive: false,
      number: num, isUserControlled: false,
      blockTarget: null, coverTarget: null,
      engaged: false, engagedTimer: 0,
      facingRight: isOff, animFrame: 0, animTimer: 0,
      tc:  isOff ? oTeam.primary   : dTeam.primary,
      ac:  isOff ? oTeam.secondary : dTeam.secondary,
      txc: isOff ? oTeam.textColor : dTeam.textColor,
    });

    // OFFENSE
    const C  = mk(0,  'C',  sx,       cy,       true, 55);
    const LG = mk(1,  'LG', sx,       cy - 20,  true, 67);
    const RG = mk(2,  'RG', sx,       cy + 20,  true, 73);
    const LT = mk(3,  'LT', sx,       cy - 40,  true, 74);
    const RT = mk(4,  'RT', sx,       cy + 40,  true, 76);
    const TE = mk(5,  'TE', sx,       cy - 62,  true, 89);
    const QB = mk(6,  'QB', sx - 58,  cy,       true, 12);
    const RB = mk(7,  'RB', sx - 108, cy,       true, 28);
    const WL = mk(8,  'WR', sx - 12,  cy - 190, true, 88);
    const WR2= mk(9,  'WR', sx - 12,  cy + 190, true, 80);
    const WM = mk(10, 'WR', sx - 12,  cy - 120, true, 84);

    // DEFENSE
    const D1 = mk(11, 'DL', sx + 24,  cy - 28,  false, 92);
    const D2 = mk(12, 'DL', sx + 24,  cy - 9,   false, 96);
    const D3 = mk(13, 'DL', sx + 24,  cy + 9,   false, 99);
    const D4 = mk(14, 'DL', sx + 24,  cy + 28,  false, 91);
    const MB = mk(15, 'LB', sx + 72,  cy,       false, 54);
    const LL = mk(16, 'LB', sx + 72,  cy - 55,  false, 58);
    const LR = mk(17, 'LB', sx + 72,  cy + 55,  false, 51);
    const CL = mk(18, 'CB', sx + 26,  cy - 190, false, 23);
    const CR = mk(19, 'CB', sx + 26,  cy + 190, false, 27);
    const FS = mk(20, 'S',  sx + 155, cy,       false, 39);
    const SS = mk(21, 'S',  sx + 155, cy - 80,  false, 33);

    // Block assignments
    C.blockTarget = D2.id; LG.blockTarget = D1.id; RG.blockTarget = D3.id;
    LT.blockTarget = D4.id; RT.blockTarget = MB.id;

    // Cover assignments
    CL.coverTarget = WL.id; CR.coverTarget = WR2.id; SS.coverTarget = WM.id;

    // Routes
    if (!play.isRun) {
      if (play.id === 'short_out') {
        WL.routePoints  = [{ x: sx + 80, y: WL.y },  { x: sx + 80, y: 45 }];
        WR2.routePoints = [{ x: sx + 80, y: WR2.y }, { x: sx + 80, y: FH - 45 }];
        WM.routePoints  = [{ x: sx + 65, y: WM.y },  { x: sx + 65, y: cy - 40 }];
      } else if (play.id === 'go_route') {
        WL.routePoints  = [{ x: sx + 400, y: WL.y }];
        WR2.routePoints = [{ x: sx + 400, y: WR2.y }];
        WM.routePoints  = [{ x: sx + 360, y: WM.y }];
      } else if (play.id === 'crossing') {
        WL.routePoints  = [{ x: sx + 80, y: WL.y },  { x: sx + 260, y: cy - 25 }];
        WR2.routePoints = [{ x: sx + 80, y: WR2.y }, { x: sx + 260, y: cy + 25 }];
        WM.routePoints  = [{ x: sx + 60, y: WM.y },  { x: sx + 190, y: cy }];
      }
      WL.routeActive = WR2.routeActive = WM.routeActive = true;
    }

    if (play.isRun) {
      if (play.id === 'hb_dive')   RB.routePoints = [{ x: sx + 240, y: cy }];
      if (play.id === 'option')    RB.routePoints = [{ x: sx + 60, y: cy + 110 }, { x: sx + 340, y: cy + 130 }];
      if (play.id === 'counter')   RB.routePoints = [{ x: sx + 30, y: cy + 60 }, { x: sx + 280, y: cy - 90 }];
    }

    this.players = [C, LG, RG, LT, RT, TE, QB, RB, WL, WR2, WM, D1, D2, D3, D4, MB, LL, LR, CL, CR, FS, SS];

    QB.isCarrier = true;
    QB.isUserControlled = true;
    this.ball = this.mkBall(QB.x, QB.y);
    this.ball.carrier = QB;
    s.snapFieldPosition = s.fieldPosition;
    s.phase = 'pre_snap';
    s.phaseTimer = 0;

    // Camera setup
    const hz = CW / 2 / this.camera.zoom;
    this.camera.x = clamp(QB.x, hz + 20, FW - hz - 20);
    this.camera.y = FH / 2;
    this.camera.targetZoom = 1.0;
    this.camera.zoom = 1.0;
  }

  // ═══════════════════════════════════════════
  //  MAIN UPDATE
  // ═══════════════════════════════════════════
  update(dt: number) {
    this.pollGamepad();
    switch (this.state.phase) {
      case 'team_select':  this.doTeamSelect(dt); break;
      case 'play_call':    this.doPlayCall(dt);   break;
      case 'pre_snap':     this.doPreSnap(dt);    break;
      case 'live':         this.doLive(dt);        break;
      case 'pass_mode':    this.doPassMode(dt);   break;
      case 'ball_in_air':  this.doBallInAir(dt);  break;
      case 'tackle_anim':  this.doTackleAnim(dt); break;
      case 'result':       this.doResult(dt);      break;
      case 'touchdown':    this.doTouchdown(dt);  break;
      case 'turnover':     this.doTurnover(dt);   break;
      case 'game_over':    break;
    }
    this.doParticles(dt);
    this.doCamera(dt);
    this.keysJP.clear();
  }

  private pollGamepad() {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    for (const pad of pads) {
      if (!pad) continue;
      const ax = pad.axes[0] ?? 0, ay = pad.axes[1] ?? 0;
      const set = (key: string, cond: boolean) => cond ? this.keys.add(key) : this.keys.delete(key);
      set('a', ax < -0.3); set('d', ax > 0.3);
      set('w', ay < -0.3); set('s', ay > 0.3);
      const aBtn = pad.buttons[0]?.pressed ?? false;
      if (aBtn && !this.keys.has(' ')) this.keysJP.add(' ');
      set(' ', aBtn);
      break;
    }
  }

  // ─── TEAM SELECT ─────────────────────────
  private doTeamSelect(_dt: number) {
    const s = this.state;
    if (this.keysJP.has('ArrowLeft'))  s.menuCursor = Math.max(0, s.menuCursor - 1);
    if (this.keysJP.has('ArrowRight')) s.menuCursor = Math.min(2, s.menuCursor + 1);
    if (this.keysJP.has('Tab'))        s.menuCursor = (s.menuCursor + 1) % 3;

    if (s.menuCursor === 0) {
      if (this.keysJP.has('ArrowUp'))   s.selectedTeam1 = (s.selectedTeam1 - 1 + TEAMS.length) % TEAMS.length;
      if (this.keysJP.has('ArrowDown')) s.selectedTeam1 = (s.selectedTeam1 + 1) % TEAMS.length;
    } else if (s.menuCursor === 1) {
      if (this.keysJP.has('ArrowUp'))   s.selectedTeam2 = (s.selectedTeam2 - 1 + TEAMS.length) % TEAMS.length;
      if (this.keysJP.has('ArrowDown')) s.selectedTeam2 = (s.selectedTeam2 + 1) % TEAMS.length;
    } else {
      if (this.keysJP.has('ArrowUp'))   s.selectedDifficulty = Math.max(0, s.selectedDifficulty - 1);
      if (this.keysJP.has('ArrowDown')) s.selectedDifficulty = Math.min(4, s.selectedDifficulty + 1);
    }
    if (this.keysJP.has('Enter') || this.keysJP.has(' ')) this.startGame();
  }

  private checkTeamSelectClick(mx: number, my: number) {
    if (my > CH - 54 && my < CH - 18 && mx > CW / 2 - 105 && mx < CW / 2 + 105) {
      this.startGame();
    }
    // Panel clicks
    const panelY = 82, panelH = 375;
    const leftX = CW / 2 - 265, rightX = CW / 2 + 25;
    const rowH = 40, visCount = 8;
    for (let col = 0; col < 2; col++) {
      const px = col === 0 ? leftX : rightX;
      const teamIdx = col === 0 ? this.state.selectedTeam1 : this.state.selectedTeam2;
      const start = Math.max(0, Math.min(TEAMS.length - visCount, teamIdx - Math.floor(visCount / 2)));
      if (mx > px && mx < px + 240) {
        for (let i = 0; i < visCount; i++) {
          const ti = start + i;
          const ry = panelY + 30 + i * rowH;
          if (my > ry && my < ry + rowH) {
            if (col === 0) this.state.selectedTeam1 = ti;
            else this.state.selectedTeam2 = ti;
            this.state.menuCursor = col;
            break;
          }
        }
      }
    }
    // Difficulty buttons
    const diffs = ['Rookie', 'Pro', 'All-Star', 'Champion', 'Hall of Fame'];
    const diffY = panelY + panelH + 18;
    for (let i = 0; i < diffs.length; i++) {
      const dx = CW / 2 - 225 + i * 114;
      if (mx > dx && mx < dx + 102 && my > diffY + 6 && my < diffY + 38) {
        this.state.selectedDifficulty = i;
        this.state.menuCursor = 2;
        break;
      }
    }
  }

  // ─── PLAY CALL ────────────────────────────
  private doPlayCall(_dt: number) {
    const s = this.state;
    for (let i = 1; i <= 6; i++) {
      if (this.keysJP.has(String(i))) { s.menuCursor = i - 1; s.selectedPlay = PLAYS[i - 1]; }
    }
    if (this.keysJP.has('ArrowUp'))   s.menuCursor = Math.max(0, s.menuCursor - 1);
    if (this.keysJP.has('ArrowDown')) s.menuCursor = Math.min(5, s.menuCursor + 1);
    if (this.keysJP.has('ArrowLeft') || this.keysJP.has('ArrowRight')) {
      s.menuCursor = s.menuCursor < 3 ? s.menuCursor + 3 : s.menuCursor - 3;
    }
    s.selectedPlay = PLAYS[s.menuCursor];
    if (this.keysJP.has('Enter') || this.keysJP.has(' ')) { if (s.selectedPlay) this.setupPlay(); }
  }

  private checkPlayCallClick(mx: number, my: number) {
    const cx = CW / 2, cy = CH / 2;
    const top = cy - 100, rowH = 56;
    for (let i = 0; i < 3; i++) {
      const y0 = top + 58 + i * rowH;
      if (my > y0 && my < y0 + rowH - 6) {
        if (mx > cx - 228 && mx < cx - 16) { this.state.menuCursor = i; this.state.selectedPlay = PLAYS[i]; this.setupPlay(); return; }
        if (mx > cx + 16 && mx < cx + 228) { this.state.menuCursor = i + 3; this.state.selectedPlay = PLAYS[i + 3]; this.setupPlay(); return; }
      }
    }
  }

  // ─── PRE-SNAP ────────────────────────────
  private doPreSnap(dt: number) {
    this.state.phaseTimer += dt;
    if (this.keysJP.has(' ') || this.keysJP.has('Enter') || this.mouse.down) {
      if (this.mouse.down) {
        // Start pass mode directly
        this.snapBall();
        this.state.phase = 'pass_mode';
      } else {
        this.snapBall();
      }
    }
  }

  private snapBall() {
    const play = this.state.selectedPlay!;
    const QB = this.players.find(p => p.role === 'QB')!;
    const RB = this.players.find(p => p.role === 'RB')!;
    if (play.isRun) {
      QB.isCarrier = false; QB.isUserControlled = false;
      RB.isCarrier = true;  RB.isUserControlled = true;
      RB.routeActive = false;
      this.ball.carrier = RB;
    }
    this.state.phase = 'live';
    this.state.phaseTimer = 0;
  }

  // ─── LIVE ────────────────────────────────
  private doLive(dt: number) {
    this.state.phaseTimer += dt;
    const carrier = this.players.find(p => p.isCarrier && !p.isTackled);
    if (carrier) {
      this.applyInput(carrier, dt);
      this.ball.x = carrier.x;
      this.ball.y = carrier.y;
    }
    this.doPhysics(dt);
    this.doAI(dt, false);
    this.doBlockers(dt);
    this.doRoutes(dt);
    this.doAnimations(dt);
    this.checkTackle();
    if (carrier && !carrier.isTackled) {
      if (carrier.x >= PF_X1) { this.onTouchdown(); return; }
      if (carrier.x < PF_X0)  { carrier.x = PF_X0; carrier.vx = 0; }
    }
  }

  // ─── PASS MODE ───────────────────────────
  private doPassMode(dt: number) {
    this.state.phaseTimer += dt;
    const QB = this.players.find(p => p.role === 'QB' && p.isCarrier);
    if (!QB) { this.state.phase = 'live'; return; }

    // QB pocket movement
    let qax = 0, qay = 0;
    if (this.keys.has('a') || this.keys.has('ArrowLeft'))  qax -= 380;
    if (this.keys.has('d') || this.keys.has('ArrowRight')) qax += 380;
    if (this.keys.has('w') || this.keys.has('ArrowUp'))    qay -= 380;
    if (this.keys.has('s') || this.keys.has('ArrowDown'))  qay += 380;
    QB.vx = lerp(QB.vx, qax * 0.22, 0.25);
    QB.vy = lerp(QB.vy, qay * 0.22, 0.25);

    this.passTarget = this.s2w(this.mouse.x, this.mouse.y);

    this.doPhysics(dt);
    this.doAI(dt, false);
    this.doBlockers(dt);
    this.doRoutes(dt);
    this.doAnimations(dt);
    this.ball.x = QB.x; this.ball.y = QB.y;
    this.checkTackle();
    if (QB.isTackled) this.passTarget = null;
    this.camera.targetZoom = 1.0;
  }

  private throwBall() {
    const QB = this.players.find(p => p.role === 'QB' && p.isCarrier);
    if (!QB || QB.isTackled) return;
    const target = this.passTarget ?? this.s2w(this.mouse.x, this.mouse.y);
    const dx = target.x - QB.x, dy = target.y - QB.y;
    const dist_ = Math.sqrt(dx * dx + dy * dy) || 1;

    QB.isCarrier = false;
    this.ball.carrier = null;
    this.ball.inFlight = true;
    this.ball.x = QB.x; this.ball.y = QB.y; this.ball.z = 12;

    const t = dist_ / PASS_SPD;
    this.ball.vx = dx / t;
    this.ball.vy = dy / t;
    this.ball.vz = (GRAVITY * t) / 2;
    this.ball.spin = 18; this.ball.spinDir = dx > 0 ? 1 : -1;
    this.passTarget = null;
    this.state.phase = 'ball_in_air';
    this.state.phaseTimer = 0;
    if (dist_ > 280) this.camera.targetZoom = 0.80;
  }

  // ─── BALL IN AIR ─────────────────────────
  private doBallInAir(dt: number) {
    this.state.phaseTimer += dt;
    this.doBallPhysics(dt);
    this.doAI(dt, true);
    this.doPhysics(dt);
    this.doRoutes(dt);
    this.doAnimations(dt);

    if (this.ball.landed) {
      const WRs = this.players.filter(p => p.role === 'WR' && p.isOffense && !p.isTackled);
      let caught = false;
      for (const wr of WRs) {
        if (d2(wr.x, wr.y, this.ball.x, this.ball.y) < 30) {
          wr.isCarrier = true; wr.isUserControlled = true;
          this.ball.carrier = wr; this.ball.inFlight = false; this.ball.landed = false;
          this.spawnParts(wr.x, wr.y, 8, '#ffe066', 'star');
          this.state.phase = 'live';
          caught = true; break;
        }
      }
      if (!caught) { this.endPlay(0, 'Incomplete Pass'); return; }
    }

    // Interception check
    const defs = this.players.filter(p => !p.isOffense && (p.role === 'CB' || p.role === 'S'));
    for (const def of defs) {
      if (d2(def.x, def.y, this.ball.x, this.ball.y) < 20 && this.ball.z < 28) {
        def.isCarrier = true; def.isOffense = true; def.facingRight = false;
        this.ball.inFlight = false; this.ball.carrier = def;
        this.spawnParts(def.x, def.y, 14, '#ff4444', 'hit');
        this.endPlay(0, '⚡ INTERCEPTION!'); return;
      }
    }
    if (this.state.phaseTimer > 6.5) this.endPlay(0, 'Incomplete Pass');
  }

  // ─── TACKLE ANIM ─────────────────────────
  private doTackleAnim(dt: number) {
    this.state.phaseTimer += dt;
    if (this.state.phaseTimer > 1.1) {
      const gain = Math.round((this.ball.x - (PF_X0 + this.state.snapFieldPosition * YARD)) / YARD);
      this.endPlay(gain, '');
    }
  }

  // ─── END PLAY ────────────────────────────
  private endPlay(gainYds: number, overrideText: string) {
    const s = this.state;
    s.lastGainYards = gainYds;
    s.fieldPosition = clamp(s.snapFieldPosition + gainYds, 0, 100);

    let txt = overrideText;
    if (!txt) {
      if (gainYds > 0) txt = `+${gainYds} yard${gainYds !== 1 ? 's' : ''}`;
      else if (gainYds < 0) txt = `${gainYds} yard${gainYds !== -1 ? 's' : ''} loss`;
      else txt = 'No gain';
    }

    if (s.fieldPosition >= 100) { this.onTouchdown(); return; }

    if (s.fieldPosition <= 0) {
      if (s.possession === 'home') s.awayScore += 2; else s.homeScore += 2;
      txt = '⚠️ SAFETY!';
    }

    s.distance -= gainYds;
    if (s.distance <= 0) {
      s.down = 1; s.distance = 10;
      s.firstDownMarker = Math.min(100, s.fieldPosition + 10);
      txt += ' — FIRST DOWN!';
    } else {
      s.down++;
      if (s.down > 4) {
        s.turnoverText = 'TURNOVER ON DOWNS';
        this.switchPossession();
        s.resultText = txt; s.phase = 'turnover'; s.phaseTimer = 0; return;
      }
    }

    s.timeRemaining -= Math.max(5, rnd(5, 14));
    if (s.timeRemaining <= 0) {
      s.quarter++; s.timeRemaining = 120;
      if (s.quarter > 4) { s.phase = 'game_over'; return; }
    }

    s.resultText = txt; s.phase = 'result'; s.phaseTimer = 0;
    this.camera.targetZoom = 1.0;
  }

  private onTouchdown() {
    const s = this.state;
    if (s.possession === 'home') s.homeScore += 7; else s.awayScore += 7;
    s.fieldPosition = 100;
    this.spawnParts(this.ball.x, this.ball.y, 55, '#FFD700', 'confetti');
    this.spawnParts(this.ball.x, this.ball.y, 25, '#fff', 'star');
    this.camera.shakeMag = 10;
    s.phase = 'touchdown'; s.tdAnimTimer = 0; s.phaseTimer = 0;
    this.camera.targetZoom = 0.85;
  }

  private switchPossession() {
    const s = this.state;
    s.possession = s.possession === 'home' ? 'away' : 'home';
    s.fieldPosition = clamp(100 - s.fieldPosition, 5, 95);
    s.down = 1; s.distance = 10;
    s.firstDownMarker = Math.min(100, s.fieldPosition + 10);
  }

  private doResult(dt: number) {
    this.state.phaseTimer += dt;
    if (this.state.phaseTimer > 2.2) { this.state.phase = 'play_call'; this.state.phaseTimer = 0; this.players = []; }
  }

  private doTouchdown(dt: number) {
    this.state.phaseTimer += dt; this.state.tdAnimTimer += dt;
    // Spawn more confetti
    if (Math.random() < 0.4) {
      const colors = ['#FFD700', '#FF4444', '#4444FF', '#44FF44', '#FF8800', '#FF44FF'];
      this.spawnParts(rnd(200, 800), rnd(100, 300), 2, colors[Math.floor(Math.random() * colors.length)], 'confetti');
    }
    if (this.state.phaseTimer > 3.5) {
      this.switchPossession();
      this.state.fieldPosition = 20;
      this.state.down = 1; this.state.distance = 10; this.state.firstDownMarker = 30;
      this.state.phase = 'play_call'; this.state.phaseTimer = 0;
      this.players = []; this.camera.targetZoom = 1.0;
    }
  }

  private doTurnover(dt: number) {
    this.state.phaseTimer += dt;
    if (this.state.phaseTimer > 2.8) { this.state.phase = 'play_call'; this.state.phaseTimer = 0; this.players = []; }
  }

  // ─── PHYSICS ─────────────────────────────
  private applyInput(p: ColoredPlayer, dt: number) {
    let ax = 0, ay = 0;
    if (this.keys.has('a') || this.keys.has('ArrowLeft'))  ax -= ACCEL;
    if (this.keys.has('d') || this.keys.has('ArrowRight')) ax += ACCEL;
    if (this.keys.has('w') || this.keys.has('ArrowUp'))    ay -= ACCEL;
    if (this.keys.has('s') || this.keys.has('ArrowDown'))  ay += ACCEL;
    p.vx += ax * dt; p.vy += ay * dt;
    const spd = Math.sqrt(p.vx ** 2 + p.vy ** 2);
    if (spd > p.maxSpeed) { p.vx = p.vx / spd * p.maxSpeed; p.vy = p.vy / spd * p.maxSpeed; }
    if (ax > 0) p.facingRight = true; else if (ax < 0) p.facingRight = false;
  }

  private doPhysics(dt: number) {
    for (const p of this.players) {
      if (p.isTackled) continue;
      p.vx *= FRICTION; p.vy *= FRICTION;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.x = clamp(p.x, 8, FW - 8);
      p.y = clamp(p.y, 26, FH - 26);
    }
  }

  private doBallPhysics(dt: number) {
    if (!this.ball.inFlight) return;
    this.ball.x += this.ball.vx * dt;
    this.ball.y += this.ball.vy * dt;
    this.ball.vz -= GRAVITY * dt;
    this.ball.z  += this.ball.vz * dt;
    this.ball.spin *= 0.975;

    if (this.ball.z <= 0) {
      this.ball.z = 0;
      if (Math.abs(this.ball.vz) > 60) {
        this.ball.vz *= -0.32; this.ball.vx *= 0.65; this.ball.vy *= 0.65;
        this.spawnParts(this.ball.x, this.ball.y, 4, '#7ec850', 'turf');
      } else {
        this.ball.vz = 0; this.ball.inFlight = false; this.ball.landed = true;
      }
    }
    this.ball.shadow = this.ball.z;
  }

  // ─── AI ──────────────────────────────────
  private doAI(dt: number, ballInAir: boolean) {
    const ds = DIFF[this.state.difficulty];
    const carrier = this.players.find(p => p.isCarrier && !p.isTackled);

    for (const p of this.players) {
      if (p.isUserControlled || p.isTackled || p.isOffense) continue;
      const spd = p.maxSpeed * ds.speed;

      if (p.role === 'DL') {
        const tgt = carrier ?? this.players.find(q => q.role === 'QB');
        if (!tgt) continue;
        const ip = this.intercept(p, tgt, spd, ds.pursuit);
        this.moveToward(p, ip.x, ip.y, spd, dt);

      } else if (p.role === 'LB') {
        if (carrier) {
          const ip = this.intercept(p, carrier, spd * 0.9, ds.pursuit);
          this.moveToward(p, ip.x, ip.y, spd * 0.9, dt);
        }

      } else if (p.role === 'CB') {
        const cid = p.coverTarget;
        const cov = cid !== null ? this.players.find(q => q.id === cid) : null;
        if (ballInAir) {
          const [lx, ly] = this.landingZone();
          this.moveToward(p, lx, ly, spd, dt);
        } else if (cov) {
          this.moveToward(p, cov.x + 22, cov.y, spd * 0.93, dt);
        } else if (carrier) {
          this.moveToward(p, carrier.x, carrier.y, spd * 0.7, dt);
        }

      } else if (p.role === 'S') {
        if (ballInAir) {
          const [lx, ly] = this.landingZone();
          this.moveToward(p, lx, ly, spd, dt);
        } else if (carrier) {
          const ip = this.intercept(p, carrier, spd * 0.88, ds.pursuit);
          this.moveToward(p, ip.x, ip.y, spd * 0.88, dt);
        }
      }
    }
  }

  private landingZone(): [number, number] {
    if (!this.ball.inFlight) return [this.ball.x, this.ball.y];
    const t = this.ball.vz > 0 ? (this.ball.vz * 2) / GRAVITY : 0.4;
    return [clamp(this.ball.x + this.ball.vx * t, PF_X0, PF_X1), clamp(this.ball.y + this.ball.vy * t, 30, FH - 30)];
  }

  private intercept(p: ColoredPlayer, tgt: ColoredPlayer, spd: number, pursuit: number): Vec2 {
    const dist_ = d2(p.x, p.y, tgt.x, tgt.y);
    const t = dist_ / (spd + 1);
    return { x: tgt.x + tgt.vx * t * pursuit, y: tgt.y + tgt.vy * t * pursuit };
  }

  private moveToward(p: ColoredPlayer, tx: number, ty: number, spd: number, dt: number) {
    const dx = tx - p.x, dy = ty - p.y;
    const dl = Math.sqrt(dx * dx + dy * dy);
    if (dl < 5) return;
    const [nx, ny] = norm(dx, dy);
    p.vx += nx * ACCEL * 1.6 * dt; p.vy += ny * ACCEL * 1.6 * dt;
    const s = Math.sqrt(p.vx ** 2 + p.vy ** 2);
    if (s > spd) { p.vx = p.vx / s * spd; p.vy = p.vy / s * spd; }
    p.facingRight = dx > 0;
  }

  private doBlockers(dt: number) {
    const olRoles = new Set(['C', 'LG', 'RG', 'LT', 'RT']);
    const QB = this.players.find(p => p.role === 'QB');
    for (const ol of this.players) {
      if (!olRoles.has(ol.role)) continue;
      const def = this.players.find(p => p.id === ol.blockTarget);
      if (!def) continue;
      const dist_ = d2(ol.x, ol.y, def.x, def.y);
      if (dist_ < 28) {
        def.vx *= 0.65; def.vy *= 0.65;
        if (QB) {
          const mx = (def.x + QB.x) / 2, my = (def.y + QB.y) / 2;
          this.moveToward(ol, mx, my, 110, dt);
        }
      } else {
        this.moveToward(ol, def.x, def.y, 90, dt);
      }
    }
  }

  private doRoutes(dt: number) {
    for (const p of this.players) {
      if (!p.routeActive || p.routeIndex >= p.routePoints.length) continue;
      const tgt = p.routePoints[p.routeIndex];
      if (d2(p.x, p.y, tgt.x, tgt.y) < 14) { p.routeIndex++; } else {
        this.moveToward(p, tgt.x, tgt.y, p.maxSpeed, dt);
      }
    }
  }

  private checkTackle() {
    const carrier = this.players.find(p => p.isCarrier && !p.isTackled);
    if (!carrier) return;
    for (const def of this.players.filter(p => !p.isOffense && !p.isTackled)) {
      if (d2(def.x, def.y, carrier.x, carrier.y) > 17) continue;
      const defSpd = Math.sqrt(def.vx ** 2 + def.vy ** 2);
      const wRatio = def.weight / carrier.weight;
      const tackle = wRatio * (0.55 + (defSpd / (carrier.maxSpeed + 1)) * 0.45);

      // Break tackle for heavy carriers vs light defenders
      if (carrier.weight > def.weight + 0.35 && Math.random() < 0.32) {
        this.spawnParts(carrier.x, carrier.y, 4, '#ffe066', 'hit');
        def.vx *= -0.25; def.vy *= -0.25;
        continue;
      }

      if (tackle > 0.38) {
        carrier.isTackled = true; carrier.vx = 0; carrier.vy = 0;
        this.ball.x = carrier.x; this.ball.y = carrier.y; this.ball.carrier = carrier;
        this.camera.shakeMag = 5 + Math.min(7, defSpd / 42);
        this.spawnParts(carrier.x, carrier.y, 14, '#7ec850', 'turf');
        this.spawnParts(carrier.x, carrier.y, 8, '#ffcc88', 'hit');
        this.state.phase = 'tackle_anim'; this.state.phaseTimer = 0;
        break;
      }
    }
  }

  private doAnimations(dt: number) {
    for (const p of this.players) {
      p.animTimer += dt;
      if (p.animTimer > 0.1) {
        p.animTimer = 0;
        if (Math.sqrt(p.vx ** 2 + p.vy ** 2) > 18) p.animFrame = (p.animFrame + 1) % 4;
        else p.animFrame = 0;
      }
    }
  }

  // ─── PARTICLES ───────────────────────────
  private spawnParts(x: number, y: number, n: number, color: string, type: Particle['type']) {
    for (let i = 0; i < n; i++) {
      const ang = rnd(0, Math.PI * 2), spd = rnd(55, 220);
      this.particles.push({
        x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        life: rnd(0.35, 0.85), maxLife: 0.85, color, size: rnd(2, 5),
        type, gravity: type === 'turf' ? 320 : type === 'confetti' ? 180 : 75,
      });
    }
  }

  private doParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += p.gravity * dt; p.vx *= 0.95; p.vy *= 0.96;
    }
  }

  // ─── CAMERA ──────────────────────────────
  private doCamera(dt: number) {
    const cam = this.camera;
    if (cam.shakeMag > 0.5) {
      cam.shakeX = rnd(-cam.shakeMag, cam.shakeMag);
      cam.shakeY = rnd(-cam.shakeMag, cam.shakeMag);
      cam.shakeMag *= cam.shakeFade;
    } else { cam.shakeX = 0; cam.shakeY = 0; cam.shakeMag = 0; }

    cam.zoom = lerp(cam.zoom, cam.targetZoom, 7 * dt);

    let tx = FW / 2;
    const carrier = this.players.find(p => p.isCarrier && !p.isTackled);
    if (carrier) tx = carrier.x;
    else if (this.ball.inFlight) tx = this.ball.x;
    else { const QB = this.players.find(p => p.role === 'QB'); if (QB) tx = QB.x; }

    const hz = (CW / 2) / cam.zoom;
    tx = clamp(tx, hz + 30, FW - hz - 30);
    cam.x = lerp(cam.x, tx, 5.5 * dt);
    cam.y = lerp(cam.y, FH / 2, 5.5 * dt);
  }

  private w2s(wx: number, wy: number): Vec2 {
    const cam = this.camera;
    return {
      x: (wx - cam.x) * cam.zoom + CW / 2 + cam.shakeX,
      y: (wy - cam.y) * cam.zoom + CH / 2 + cam.shakeY,
    };
  }

  private s2w(sx: number, sy: number): Vec2 {
    const cam = this.camera;
    return {
      x: (sx - CW / 2 - cam.shakeX) / cam.zoom + cam.x,
      y: (sy - CH / 2 - cam.shakeY) / cam.zoom + cam.y,
    };
  }

  // ═══════════════════════════════════════════
  //  RENDER
  // ═══════════════════════════════════════════
  render() {
    const ctx = this.ctx;
    ctx.fillStyle = '#0a0e18';
    ctx.fillRect(0, 0, CW, CH);

    if (this.state.phase === 'team_select') { this.rTeamSelect(); return; }

    // World transform
    ctx.save();
    ctx.translate(CW / 2 + this.camera.shakeX, CH / 2 + this.camera.shakeY);
    ctx.scale(this.camera.zoom, this.camera.zoom);
    ctx.translate(-this.camera.x, -this.camera.y);

    this.rField();
    this.rFirstDown();
    this.rParticles();
    this.rPlayers();
    this.rBall();

    ctx.restore();

    // Screen-space overlays
    this.rHUD();
    const ph = this.state.phase;
    if (ph === 'play_call')   this.rPlayCall();
    else if (ph === 'pre_snap')    this.rPreSnap();
    else if (ph === 'pass_mode')   this.rPassMode();
    else if (ph === 'result')      this.rResult();
    else if (ph === 'touchdown')   this.rTouchdown();
    else if (ph === 'turnover')    this.rTurnover();
    else if (ph === 'game_over')   this.rGameOver();
    else if (ph === 'live' || ph === 'ball_in_air') this.rLiveHint();
  }

  // ─── FIELD ───────────────────────────────
  private rField() {
    const ctx = this.ctx;
    // Base
    ctx.fillStyle = '#2d7a2d';
    ctx.fillRect(0, 0, FW, FH);
    // Alternating stripes
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#2d7a2d' : '#287228';
      ctx.fillRect(PF_X0 + i * 100, 22, 100, FH - 44);
    }
    // Sideline grass
    ctx.fillStyle = '#235823';
    ctx.fillRect(0, 0, FW, 22);
    ctx.fillRect(0, FH - 22, FW, 22);

    // End zones
    const oTeam = this.state.possession === 'home' ? this.state.homeTeam : this.state.awayTeam;
    const dTeam = this.state.possession === 'home' ? this.state.awayTeam : this.state.homeTeam;
    ctx.fillStyle = oTeam.primary; ctx.fillRect(0, 0, EZW, FH);
    ctx.fillStyle = dTeam.primary; ctx.fillRect(PF_X1, 0, EZW, FH);

    // End zone text
    ctx.save();
    ctx.font = 'bold 20px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = oTeam.secondary;
    ctx.save(); ctx.translate(EZW / 2, FH / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText(oTeam.name.toUpperCase(), 0, 7); ctx.restore();
    ctx.fillStyle = dTeam.secondary;
    ctx.save(); ctx.translate(PF_X1 + EZW / 2, FH / 2); ctx.rotate(Math.PI / 2);
    ctx.fillText(dTeam.name.toUpperCase(), 0, 7); ctx.restore();
    ctx.restore();

    // Goal lines
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(PF_X0, 0); ctx.lineTo(PF_X0, FH);
    ctx.moveTo(PF_X1, 0); ctx.lineTo(PF_X1, FH);
    ctx.stroke();

    // Yard lines
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2;
    for (let y = 10; y <= 100; y += 10) {
      if (y === 0 || y === 100) continue;
      const lx = PF_X0 + y * YARD;
      ctx.beginPath(); ctx.moveTo(lx, 22); ctx.lineTo(lx, FH - 22); ctx.stroke();
    }
    // Hash marks
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1.5;
    for (let y = 5; y < 100; y += 5) {
      if (y % 10 === 0) continue;
      const lx = PF_X0 + y * YARD;
      ctx.beginPath();
      ctx.moveTo(lx - 4, FH / 2 - 60); ctx.lineTo(lx + 4, FH / 2 - 60);
      ctx.moveTo(lx - 4, FH / 2 + 60); ctx.lineTo(lx + 4, FH / 2 + 60);
      ctx.stroke();
    }
    // Yard numbers
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.textAlign = 'center';
    [10,20,30,40,50,40,30,20,10].forEach((n, i) => {
      const lx = PF_X0 + (i + 1) * 100;
      ctx.fillText(String(n), lx, 38);
      ctx.fillText(String(n), lx, FH - 26);
    });
    // Sidelines
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    ctx.strokeRect(PF_X0, 22, PF_X1 - PF_X0, FH - 44);
  }

  private rFirstDown() {
    const ctx = this.ctx;
    const fx = PF_X0 + this.state.firstDownMarker * YARD;
    if (fx <= PF_X0 || fx >= PF_X1) return;
    ctx.strokeStyle = '#FFE500'; ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.beginPath(); ctx.moveTo(fx, 22); ctx.lineTo(fx, FH - 22); ctx.stroke();
    ctx.setLineDash([]);
  }

  // ─── PLAYERS ─────────────────────────────
  private rPlayers() {
    const ctx = this.ctx;
    const sorted = [...this.players].sort((a, b) => (a.isOffense ? -1 : 1) - (b.isOffense ? -1 : 1));
    for (const p of sorted) {
      const px = p.x - PW / 2, py = p.y - PH / 2;
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y + PH / 2 + 2, PW / 2 + 1, 3, 0, 0, Math.PI * 2); ctx.fill();
      // Body
      ctx.fillStyle = p.isTackled ? '#666' : p.tc;
      ctx.fillRect(px, py, PW, PH);
      // Helmet stripe (accent)
      ctx.fillStyle = p.isTackled ? '#555' : p.ac;
      ctx.fillRect(px, py, PW, 5);
      // Pants stripe
      ctx.fillStyle = p.isTackled ? '#555' : p.ac;
      ctx.fillRect(px, py + PH - 5, PW, 5);

      // Number
      ctx.fillStyle = p.txc || '#fff';
      ctx.font = 'bold 7px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(p.number), p.x, p.y + 4);

      // Running legs
      if (!p.isTackled && Math.sqrt(p.vx ** 2 + p.vy ** 2) > 25) {
        const lo = [0, 3, 0, -3][p.animFrame];
        ctx.fillStyle = p.ac;
        ctx.fillRect(px + 1, py + PH - 6, 4, 6 + lo);
        ctx.fillRect(px + PW - 5, py + PH - 6, 4, 6 - lo);
      }

      // Role tag
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = '6px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(p.role, p.x, py - 2);

      // Carrier highlight
      if (p.isCarrier && !p.isTackled) {
        ctx.strokeStyle = '#FFE500'; ctx.lineWidth = 2;
        ctx.strokeRect(px - 2, py - 2, PW + 4, PH + 4);
        // Ball
        ctx.fillStyle = '#8B4513';
        ctx.beginPath();
        ctx.ellipse(p.facingRight ? p.x + PW / 2 + 3 : p.x - PW / 2 - 3, p.y, 5, 3.5, 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.8;
        ctx.beginPath();
        const bx = p.facingRight ? p.x + PW / 2 + 3 : p.x - PW / 2 - 3;
        ctx.moveTo(bx - 2, p.y - 1); ctx.lineTo(bx + 2, p.y - 1);
        ctx.moveTo(bx - 2, p.y + 1); ctx.lineTo(bx + 2, p.y + 1);
        ctx.stroke();
      }
      // Tackle animation
      if (p.isTackled) {
        ctx.fillStyle = 'rgba(255,80,80,0.35)';
        ctx.fillRect(px - 2, py - 2, PW + 4, PH + 4);
      }
    }
  }

  // ─── BALL ────────────────────────────────
  private rBall() {
    const ctx = this.ctx;
    if (this.ball.carrier) return;
    const bx = this.ball.x;
    const by = this.ball.y - this.ball.z * 0.38;

    // Shadow
    if (this.ball.z > 2) {
      const sr = Math.max(2.5, 8 - this.ball.z * 0.04);
      ctx.fillStyle = `rgba(0,0,0,${Math.max(0.05, 0.3 - this.ball.z * 0.0025)})`;
      ctx.beginPath(); ctx.ellipse(bx, this.ball.y, sr, sr * 0.38, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Ball
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(this.ball.spin * 0.13);
    ctx.fillStyle = '#8B4513';
    ctx.beginPath(); ctx.ellipse(0, 0, 9, 5.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-3, -1.5); ctx.lineTo(3, -1.5);
    ctx.moveTo(-2.5, 0);  ctx.lineTo(2.5, 0);
    ctx.moveTo(-3, 1.5);  ctx.lineTo(3, 1.5);
    ctx.stroke();
    ctx.restore();
  }

  // ─── PARTICLES ───────────────────────────
  private rParticles() {
    const ctx = this.ctx;
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      if (p.type === 'confetti') {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.life * 5);
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.5); ctx.restore();
      } else {
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // ─── HUD ─────────────────────────────────
  private rHUD() {
    const ctx = this.ctx;
    const s = this.state;
    // Scoreboard bar
    ctx.fillStyle = 'rgba(0,0,0,0.9)';
    ctx.fillRect(0, 0, CW, 50);
    ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 1;
    ctx.strokeRect(0, 0, CW, 50);

    const home = s.homeTeam, away = s.awayTeam;

    // Home block
    ctx.fillStyle = home.primary; ctx.fillRect(6, 5, 110, 40);
    ctx.fillStyle = home.textColor; ctx.font = 'bold 10px "Courier New", monospace'; ctx.textAlign = 'center';
    ctx.fillText(home.name, 61, 18);
    ctx.font = 'bold 20px "Courier New", monospace'; ctx.fillText(String(s.homeScore), 61, 40);

    // Away block
    ctx.fillStyle = away.primary; ctx.fillRect(CW - 116, 5, 110, 40);
    ctx.fillStyle = away.textColor; ctx.font = 'bold 10px "Courier New", monospace'; ctx.textAlign = 'center';
    ctx.fillText(away.name, CW - 61, 18);
    ctx.font = 'bold 20px "Courier New", monospace'; ctx.fillText(String(s.awayScore), CW - 61, 40);

    // Center: Q & time
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px "Courier New", monospace'; ctx.textAlign = 'center';
    ctx.fillText(`Q${s.quarter}`, CW / 2, 18);
    const mm = Math.floor(s.timeRemaining / 60), ss = Math.floor(s.timeRemaining % 60);
    ctx.font = 'bold 17px "Courier New", monospace';
    ctx.fillText(`${mm}:${ss.toString().padStart(2, '0')}`, CW / 2, 40);

    // Possession indicator
    const pTeam = s.possession === 'home' ? home : away;
    ctx.fillStyle = pTeam.secondary; ctx.font = '9px "Courier New", monospace'; ctx.textAlign = 'left';
    ctx.fillText(`▶ ${pTeam.name}`, 128, 18);
    ctx.fillStyle = '#555'; ctx.fillText(s.difficulty, 128, 32);

    // Down/Distance bar
    ctx.fillStyle = 'rgba(0,0,0,0.78)'; ctx.fillRect(0, 50, CW, 22);
    const inPlay = ['live','pass_mode','ball_in_air','tackle_anim','pre_snap','result'].includes(s.phase);
    if (inPlay) {
      const dn = ['1st','2nd','3rd','4th'][s.down - 1] ?? `${s.down}th`;
      const yl = s.fieldPosition <= 50 ? `Own ${Math.round(s.fieldPosition)}` : `Opp ${Math.round(100 - s.fieldPosition)}`;
      ctx.fillStyle = '#fff'; ctx.font = 'bold 12px "Courier New", monospace'; ctx.textAlign = 'center';
      ctx.fillText(`${dn} & ${s.distance}   ·   ${yl}`, CW / 2, 66);
    }

    // Mini field map
    this.rMiniMap();
  }

  private rMiniMap() {
    const ctx = this.ctx;
    const s = this.state;
    const mw = 180, mh = 9, mx = CW / 2 - mw / 2, my = 74;
    ctx.fillStyle = '#111'; ctx.fillRect(mx - 2, my - 2, mw + 4, mh + 4);
    ctx.fillStyle = '#286628'; ctx.fillRect(mx, my, mw, mh);
    const fdx = mx + (s.firstDownMarker / 100) * mw;
    ctx.fillStyle = '#FFE500'; ctx.fillRect(fdx - 1, my, 2, mh);
    const bpx = mx + (s.fieldPosition / 100) * mw;
    const pt = s.possession === 'home' ? s.homeTeam : s.awayTeam;
    ctx.fillStyle = pt.secondary; ctx.fillRect(bpx - 3, my, 6, mh);
  }

  // ─── PLAY CALL ────────────────────────────
  private rPlayCall() {
    const ctx = this.ctx;
    const s = this.state;
    const cx = CW / 2, cy = CH / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.85)'; ctx.fillRect(0, 72, CW, CH - 72);
    ctx.fillStyle = '#0d1322'; ctx.fillRect(cx - 248, cy - 120, 496, 252);
    ctx.strokeStyle = '#2a3a5e'; ctx.lineWidth = 2;
    ctx.strokeRect(cx - 248, cy - 120, 496, 252);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 15px "Courier New", monospace'; ctx.textAlign = 'center';
    ctx.fillText('◀  CALL PLAY  ▶', cx, cy - 97);
    ctx.strokeStyle = '#2a3a5e'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx, cy - 82); ctx.lineTo(cx, cy + 105); ctx.stroke();
    ctx.fillStyle = '#778'; ctx.font = '10px "Courier New", monospace';
    ctx.fillText('RUN', cx - 124, cy - 82); ctx.fillText('PASS', cx + 124, cy - 82);

    for (let i = 0; i < PLAYS.length; i++) {
      const pl = PLAYS[i];
      const col = i < 3 ? -1 : 1;
      const row = i % 3;
      const bx = cx + col * 124, by = cy - 67 + row * 58;
      const sel = s.menuCursor === i;
      ctx.fillStyle = sel ? (pl.isRun ? '#1a3060' : '#3a1020') : '#131824';
      ctx.fillRect(bx - 112, by, 224, 50);
      if (sel) { ctx.strokeStyle = pl.isRun ? '#4488ee' : '#ee4444'; ctx.lineWidth = 2; ctx.strokeRect(bx - 112, by, 224, 50); }
      ctx.fillStyle = sel ? '#fff' : '#bbb';
      ctx.font = 'bold 12px "Courier New", monospace'; ctx.textAlign = 'center';
      ctx.fillText(`[${i + 1}] ${pl.name}`, bx, by + 18);
      ctx.fillStyle = '#778'; ctx.font = '9px "Courier New", monospace';
      ctx.fillText(pl.description, bx, by + 34);
    }
    ctx.fillStyle = '#446'; ctx.font = '9px "Courier New", monospace'; ctx.textAlign = 'center';
    ctx.fillText('1-6 quick-select · ARROWS navigate · ENTER/CLICK confirm', cx, cy + 120);
    ctx.fillStyle = '#334'; ctx.fillRect(cx - 90, cy + 126, 180, 18);
    ctx.fillStyle = '#667'; ctx.font = '9px "Courier New", monospace';
    ctx.fillText(`Difficulty: ${s.difficulty}`, cx, cy + 139);
  }

  // ─── PRE-SNAP ────────────────────────────
  private rPreSnap() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(0, CH - 55, CW, 55);
    ctx.fillStyle = '#ffe066'; ctx.font = 'bold 14px "Courier New", monospace'; ctx.textAlign = 'center';
    ctx.fillText('PRESS [SPACE] TO SNAP — HOLD [LEFT CLICK] TO AIM PASS', CW / 2, CH - 28);
    const pl = this.state.selectedPlay;
    if (pl) { ctx.fillStyle = '#fff'; ctx.font = '11px "Courier New", monospace'; ctx.fillText(`▶ ${pl.name} · ${pl.description}`, CW / 2, CH - 10); }
  }

  // ─── PASS MODE ───────────────────────────
  private rPassMode() {
    const QB = this.players.find(p => p.role === 'QB');
    if (QB && this.passTarget) this.rTrajectory(QB, this.passTarget);
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(0, CH - 38, CW, 38);
    ctx.fillStyle = '#ff9933'; ctx.font = 'bold 13px "Courier New", monospace'; ctx.textAlign = 'center';
    ctx.fillText('AIM WITH MOUSE — RELEASE LEFT CLICK TO THROW', CW / 2, CH - 14);
  }

  private rTrajectory(QB: ColoredPlayer, target: Vec2) {
    const ctx = this.ctx;
    const start = this.w2s(QB.x, QB.y);
    const end = this.w2s(target.x, target.y);
    const dx = end.x - start.x, dy = end.y - start.y;
    const d = Math.sqrt(dx ** 2 + dy ** 2);
    const arcH = Math.min(90, d * 0.28);
    const steps = 22;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = start.x + dx * t;
      const py = start.y + dy * t - arcH * Math.sin(t * Math.PI);
      ctx.globalAlpha = (1 - t * 0.55) * 0.88;
      ctx.fillStyle = '#ffe066';
      ctx.beginPath(); ctx.arc(px, py, 3 - t * 1.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Reticle
    ctx.strokeStyle = 'rgba(255,224,102,0.75)'; ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.arc(end.x, end.y, 15, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(end.x - 20, end.y); ctx.lineTo(end.x + 20, end.y);
    ctx.moveTo(end.x, end.y - 20); ctx.lineTo(end.x, end.y + 20);
    ctx.stroke();
  }

  private rLiveHint() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, CH - 30, CW, 30);
    ctx.fillStyle = '#888'; ctx.font = '10px "Courier New", monospace'; ctx.textAlign = 'center';
    const c = this.players.find(p => p.isCarrier);
    if (c?.role === 'QB') ctx.fillText('WASD / ARROWS: Move QB   HOLD LMB: Aim pass   RELEASE: Throw', CW / 2, CH - 10);
    else ctx.fillText('WASD / ARROWS: Run with the ball carrier   Break those tackles!', CW / 2, CH - 10);
  }

  // ─── RESULT ──────────────────────────────
  private rResult() {
    const ctx = this.ctx, s = this.state;
    const a = Math.min(1, s.phaseTimer * 3);
    ctx.fillStyle = `rgba(0,0,0,${a * 0.72})`; ctx.fillRect(0, 72, CW, CH - 72);
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.font = 'bold 30px "Courier New", monospace'; ctx.textAlign = 'center';
    ctx.fillText(s.resultText, CW / 2, CH / 2 - 10);
    if (s.resultText.includes('FIRST DOWN')) {
      ctx.fillStyle = `rgba(255,228,80,${a})`;
      ctx.font = 'bold 18px "Courier New", monospace';
      ctx.fillText('⚡ FIRST DOWN!', CW / 2, CH / 2 + 30);
    }
    ctx.fillStyle = `rgba(150,150,150,${a * 0.7})`;
    ctx.font = '11px "Courier New", monospace';
    ctx.fillText('Click or wait for next play...', CW / 2, CH / 2 + 68);
  }

  // ─── TOUCHDOWN ───────────────────────────
  private rTouchdown() {
    const ctx = this.ctx, s = this.state;
    const t = s.tdAnimTimer;
    ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, CW, CH);
    const pulse = 1 + Math.sin(t * 9) * 0.045;
    ctx.save(); ctx.translate(CW / 2, CH / 2 - 20); ctx.scale(pulse, pulse);
    ctx.fillStyle = '#FFD700'; ctx.font = 'bold 52px "Courier New", monospace'; ctx.textAlign = 'center';
    ctx.fillText('TOUCHDOWN!', 0, 0); ctx.restore();
    const tm = s.possession === 'home' ? s.homeTeam : s.awayTeam;
    ctx.fillStyle = tm.secondary; ctx.font = 'bold 20px "Courier New", monospace'; ctx.textAlign = 'center';
    ctx.fillText(tm.name.toUpperCase(), CW / 2, CH / 2 + 30);
    ctx.fillStyle = '#ccc'; ctx.font = '14px "Courier New", monospace';
    ctx.fillText(`${s.homeTeam.abbr} ${s.homeScore}  ·  ${s.awayTeam.abbr} ${s.awayScore}`, CW / 2, CH / 2 + 58);
  }

  // ─── TURNOVER ────────────────────────────
  private rTurnover() {
    const ctx = this.ctx, s = this.state;
    const a = Math.min(1, s.phaseTimer * 2.5);
    ctx.fillStyle = `rgba(0,0,0,${a * 0.78})`; ctx.fillRect(0, 72, CW, CH - 72);
    ctx.fillStyle = `rgba(255,80,80,${a})`; ctx.font = 'bold 28px "Courier New", monospace'; ctx.textAlign = 'center';
    ctx.fillText(s.turnoverText, CW / 2, CH / 2 - 10);
    const nt = s.possession === 'home' ? s.homeTeam : s.awayTeam;
    ctx.fillStyle = `rgba(200,200,200,${a})`; ctx.font = 'bold 15px "Courier New", monospace';
    ctx.fillText(`${nt.name.toUpperCase()} takes over`, CW / 2, CH / 2 + 30);
    ctx.fillStyle = `rgba(160,160,160,${a})`; ctx.font = '12px "Courier New", monospace';
    ctx.fillText(s.resultText, CW / 2, CH / 2 + 58);
  }

  // ─── TEAM SELECT ─────────────────────────
  private rTeamSelect() {
    const ctx = this.ctx, s = this.state;
    const grad = ctx.createLinearGradient(0, 0, 0, CH);
    grad.addColorStop(0, '#09101e'); grad.addColorStop(1, '#0d1828');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, CW, CH);

    ctx.fillStyle = '#FFE500'; ctx.font = 'bold 30px "Courier New", monospace'; ctx.textAlign = 'center';
    ctx.fillText('GRIDIRON BLITZ', CW / 2, 46);
    ctx.fillStyle = '#556'; ctx.font = '10px "Courier New", monospace';
    ctx.fillText('2D American Football · 32 Teams · City + Initial Only · No Official Marks', CW / 2, 65);

    const panelW = 240, panelH = 320, panelY = 80;
    const leftX = CW / 2 - panelW - 28, rightX = CW / 2 + 28;
    const visCount = 7, rowH = 37;

    const drawPanel = (tidx: number, px: number, label: string, colId: number) => {
      const active = s.menuCursor === colId;
      ctx.fillStyle = active ? '#111e35' : '#0e141f';
      ctx.fillRect(px, panelY, panelW, panelH);
      ctx.strokeStyle = active ? '#4488ee' : '#2a3040'; ctx.lineWidth = 2;
      ctx.strokeRect(px, panelY, panelW, panelH);
      ctx.fillStyle = active ? '#4488ee' : '#556'; ctx.font = 'bold 11px "Courier New", monospace'; ctx.textAlign = 'center';
      ctx.fillText(label, px + panelW / 2, panelY + 20);

      const start = Math.max(0, Math.min(TEAMS.length - visCount, tidx - 4));
      const listY = panelY + 28;
      for (let i = 0; i < visCount; i++) {
        const ti = start + i; if (ti >= TEAMS.length) break;
        const team = TEAMS[ti];
        const ry = listY + i * rowH;
        const sel = ti === tidx;
        ctx.fillStyle = sel ? team.primary : '#141926';
        ctx.fillRect(px + 8, ry + 2, panelW - 16, rowH - 4);
        if (sel) { ctx.strokeStyle = team.secondary; ctx.lineWidth = 2; ctx.strokeRect(px + 8, ry + 2, panelW - 16, rowH - 4); }
        // Color swatch
        ctx.fillStyle = team.primary; ctx.fillRect(px + 14, ry + 6, 18, 22);
        ctx.fillStyle = team.secondary; ctx.fillRect(px + 14, ry + 6 + 11, 18, 11);
        ctx.fillStyle = sel ? (team.textColor || '#fff') : '#ccc';
        ctx.font = sel ? 'bold 10px "Courier New", monospace' : '10px "Courier New", monospace'; ctx.textAlign = 'left';
        ctx.fillText(team.name, px + 40, ry + 19);
        ctx.fillStyle = '#556'; ctx.font = '8px "Courier New", monospace';
        ctx.fillText(team.city, px + 40, ry + 31);
      }
      // Selected preview
      const sel = TEAMS[tidx];
      ctx.fillStyle = sel.primary; ctx.fillRect(px + 8, panelY + panelH - 40, panelW - 16, 32);
      ctx.fillStyle = sel.textColor || '#fff'; ctx.font = 'bold 10px "Courier New", monospace'; ctx.textAlign = 'center';
      ctx.fillText(sel.name.toUpperCase(), px + panelW / 2, panelY + panelH - 22);
    };

    drawPanel(s.selectedTeam1, leftX, 'HOME TEAM', 0);
    drawPanel(s.selectedTeam2, rightX, 'AWAY TEAM', 1);

    ctx.fillStyle = '#FFE500'; ctx.font = 'bold 20px "Courier New", monospace'; ctx.textAlign = 'center';
    ctx.fillText('VS', CW / 2, panelY + panelH / 2 + 8);

    // Difficulty
    const diffs = ['Rookie','Pro','All-Star','Champion','Hall of Fame'];
    const diffY = panelY + panelH + 18, diffActive = s.menuCursor === 2;
    ctx.fillStyle = diffActive ? '#4488ee' : '#556'; ctx.font = 'bold 10px "Courier New", monospace'; ctx.textAlign = 'center';
    ctx.fillText('DIFFICULTY', CW / 2, diffY);
    for (let i = 0; i < diffs.length; i++) {
      const bx = CW / 2 - 226 + i * 114;
      const sel = s.selectedDifficulty === i;
      ctx.fillStyle = sel ? '#FFE500' : '#1a1f2e';
      ctx.fillRect(bx, diffY + 8, 106, 28);
      if (sel) { ctx.strokeStyle = '#FFE500'; ctx.lineWidth = 2; ctx.strokeRect(bx, diffY + 8, 106, 28); }
      ctx.fillStyle = sel ? '#000' : '#778'; ctx.font = sel ? 'bold 10px "Courier New", monospace' : '10px "Courier New", monospace'; ctx.textAlign = 'center';
      ctx.fillText(diffs[i], bx + 53, diffY + 26);
    }
    ctx.fillStyle = '#334'; ctx.font = '9px "Courier New", monospace'; ctx.textAlign = 'center';
    ctx.fillText('LEFT/RIGHT: Switch column · UP/DOWN: Scroll · ENTER: Start', CW / 2, diffY + 48);

    // Start button
    const btnY = CH - 52;
    ctx.fillStyle = '#FFE500'; ctx.fillRect(CW / 2 - 110, btnY, 220, 38);
    ctx.fillStyle = '#000'; ctx.font = 'bold 15px "Courier New", monospace'; ctx.textAlign = 'center';
    ctx.fillText('START GAME  [ENTER / CLICK]', CW / 2, btnY + 24);
  }

  // ─── GAME OVER ───────────────────────────
  private rGameOver() {
    const ctx = this.ctx, s = this.state;
    ctx.fillStyle = 'rgba(0,0,0,0.93)'; ctx.fillRect(0, 0, CW, CH);
    ctx.fillStyle = '#FFE500'; ctx.font = 'bold 44px "Courier New", monospace'; ctx.textAlign = 'center';
    ctx.fillText('FINAL SCORE', CW / 2, CH / 2 - 90);
    ctx.fillStyle = s.homeTeam.secondary; ctx.font = 'bold 22px "Courier New", monospace';
    ctx.fillText(`${s.homeTeam.name}  ${s.homeScore}`, CW / 2, CH / 2 - 30);
    ctx.fillStyle = s.awayTeam.secondary;
    ctx.fillText(`${s.awayTeam.name}  ${s.awayScore}`, CW / 2, CH / 2 + 10);
    const winner = s.homeScore > s.awayScore ? s.homeTeam : s.homeScore < s.awayScore ? s.awayTeam : null;
    if (winner) {
      ctx.fillStyle = winner.secondary; ctx.font = 'bold 20px "Courier New", monospace';
      ctx.fillText(`${winner.name.toUpperCase()} WINS!`, CW / 2, CH / 2 + 60);
    } else {
      ctx.fillStyle = '#aaa'; ctx.font = 'bold 18px "Courier New", monospace';
      ctx.fillText('TIE GAME', CW / 2, CH / 2 + 60);
    }
    ctx.fillStyle = '#FFE500'; ctx.fillRect(CW / 2 - 110, CH / 2 + 95, 220, 38);
    ctx.fillStyle = '#000'; ctx.font = 'bold 14px "Courier New", monospace';
    ctx.fillText('PLAY AGAIN  [CLICK]', CW / 2, CH / 2 + 119);
  }
}
