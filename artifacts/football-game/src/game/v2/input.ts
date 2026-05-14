/**
 * Unified input system — keyboard + gamepad → single per-frame snapshot.
 *
 * Game systems read `InputSnapshot`, never raw events. This decouples
 * gameplay from device, makes rebinding trivial, and is the foundation
 * for online multiplayer (the snapshot is what gets serialized over the wire).
 *
 * Gamepad: standard HTML5 Gamepad API. Tested on Xbox + PS5 controllers
 * via WebHID. Sticks deadzoned at 0.18.
 */

export type DigitalAction =
  | 'snap'        // A / Space
  | 'pass'        // B / Mouse / RB
  | 'sprint'      // X / Shift
  | 'switch'      // Y / Tab
  | 'dive'        // LB
  | 'hitstick'    // RT (defense)
  | 'pause'       // Start / Esc
  | 'pickPlay1'   // 1 / D-pad up
  | 'pickPlay2'   // 2 / D-pad right
  | 'pickPlay3'   // 3 / D-pad down
  | 'pickPlay4';  // 4 / D-pad left

export interface InputSnapshot {
  /** Movement axis (-1..1). Keyboard maps WASD → cardinal; stick is analog. */
  moveX: number;
  moveY: number;
  /**
   * Aim axis. When `aimMode === 'stick'` these are normalized stick values
   * in [-1, 1]. When `aimMode === 'mouse'` these are CANVAS-RELATIVE pixel
   * coordinates (origin = top-left of the canvas, in canvas px). Consumers
   * must check `aimMode` before interpreting — never assume one or the other.
   */
  aimX: number;
  aimY: number;
  aimMode: 'stick' | 'mouse';
  /** True the frame the action transitioned from up→down. */
  pressed: Set<DigitalAction>;
  /** True every frame the action is held. */
  held: Set<DigitalAction>;
  /** True the frame the action transitioned from down→up. */
  released: Set<DigitalAction>;
  /** Source of last *active* input — for UI hints (show keyboard vs gamepad glyphs). */
  lastSource: 'keyboard' | 'gamepad' | 'mouse';
}

export interface InputBindings {
  keyboard: Partial<Record<DigitalAction, string[]>>;
  /** Standard gamepad button indices per HTML5 Gamepad API. */
  gamepad: Partial<Record<DigitalAction, number[]>>;
}

export const DEFAULT_BINDINGS: InputBindings = {
  keyboard: {
    snap:       ['Space'],
    pass:       ['Enter'],
    sprint:     ['ShiftLeft', 'ShiftRight'],
    switch:     ['Tab'],
    dive:       ['KeyQ'],
    hitstick:   ['KeyE'],
    pause:      ['Escape'],
    pickPlay1:  ['Digit1'],
    pickPlay2:  ['Digit2'],
    pickPlay3:  ['Digit3'],
    pickPlay4:  ['Digit4'],
  },
  gamepad: {
    snap:       [0],   // A / cross
    pass:       [1],   // B / circle
    sprint:     [2],   // X / square
    switch:     [3],   // Y / triangle
    dive:       [4],   // LB / L1
    hitstick:   [7],   // RT / R2
    pause:      [9],   // Start / options
    pickPlay1:  [12],  // D-pad up
    pickPlay2:  [15],  // D-pad right
    pickPlay3:  [13],  // D-pad down
    pickPlay4:  [14],  // D-pad left
  },
};

const STICK_DEADZONE = 0.18;

export class InputSystem {
  private readonly bindings: InputBindings;
  private readonly downKeys = new Set<string>();
  /** Mouse position is stored in CANVAS-RELATIVE px (resolved via canvas bounding rect). */
  private readonly mouse = { x: 0, y: 0, down: false };
  private canvasEl: HTMLCanvasElement | null = null;
  private prevHeld = new Set<DigitalAction>();
  private snapshot: InputSnapshot = {
    moveX: 0, moveY: 0, aimX: 0, aimY: 0, aimMode: 'mouse',
    pressed: new Set(), held: new Set(), released: new Set(),
    lastSource: 'keyboard',
  };

  constructor(bindings: InputBindings = DEFAULT_BINDINGS) {
    this.bindings = bindings;
  }

  /**
   * Attach event listeners. Pass the canvas element so mouse aim can be
   * converted from clientX/Y → canvas-relative px (the only sensible
   * coordinate space for game systems to consume).
   */
  attach(target: HTMLElement | Window = window, canvas: HTMLCanvasElement | null = null): () => void {
    this.canvasEl = canvas;
    const onKeyDown = (e: KeyboardEvent) => { this.downKeys.add(e.code); this.snapshot.lastSource = 'keyboard'; };
    const onKeyUp = (e: KeyboardEvent) => { this.downKeys.delete(e.code); };
    const onMouseMove = (e: MouseEvent) => {
      if (this.canvasEl) {
        const r = this.canvasEl.getBoundingClientRect();
        // Convert page coords to canvas px (account for CSS scaling).
        const sx = this.canvasEl.width / r.width;
        const sy = this.canvasEl.height / r.height;
        this.mouse.x = (e.clientX - r.left) * sx;
        this.mouse.y = (e.clientY - r.top) * sy;
      } else {
        this.mouse.x = e.clientX; this.mouse.y = e.clientY;
      }
      this.snapshot.lastSource = 'mouse';
    };
    const onMouseDown = () => { this.mouse.down = true; };
    const onMouseUp = () => { this.mouse.down = false; };
    target.addEventListener('keydown', onKeyDown as EventListener);
    target.addEventListener('keyup', onKeyUp as EventListener);
    target.addEventListener('mousemove', onMouseMove as EventListener);
    target.addEventListener('mousedown', onMouseDown as EventListener);
    target.addEventListener('mouseup', onMouseUp as EventListener);
    return () => {
      target.removeEventListener('keydown', onKeyDown as EventListener);
      target.removeEventListener('keyup', onKeyUp as EventListener);
      target.removeEventListener('mousemove', onMouseMove as EventListener);
      target.removeEventListener('mousedown', onMouseDown as EventListener);
      target.removeEventListener('mouseup', onMouseUp as EventListener);
    };
  }

  /** Call once per frame BEFORE any system reads the snapshot. */
  poll(): InputSnapshot {
    const held = new Set<DigitalAction>();

    // ── Keyboard ──────────────────────────────────────────────────────
    for (const [action, codes] of Object.entries(this.bindings.keyboard)) {
      if (codes?.some(c => this.downKeys.has(c))) held.add(action as DigitalAction);
    }
    let mx = 0, my = 0;
    if (this.downKeys.has('KeyW') || this.downKeys.has('ArrowUp'))    my -= 1;
    if (this.downKeys.has('KeyS') || this.downKeys.has('ArrowDown'))  my += 1;
    if (this.downKeys.has('KeyA') || this.downKeys.has('ArrowLeft'))  mx -= 1;
    if (this.downKeys.has('KeyD') || this.downKeys.has('ArrowRight')) mx += 1;

    // ── Gamepad (standard mapping) ────────────────────────────────────
    let ax = 0, ay = 0;
    let aimMode: 'stick' | 'mouse' = 'mouse';
    let padActive = false; // any actual input from the pad this frame?
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads
      ? navigator.getGamepads()
      : [];
    const pad = pads && pads[0];
    if (pad && pad.connected) {
      for (const [action, btns] of Object.entries(this.bindings.gamepad)) {
        if (btns?.some(b => pad.buttons[b]?.pressed)) {
          held.add(action as DigitalAction);
          padActive = true;
        }
      }
      const lx = pad.axes[0] ?? 0, ly = pad.axes[1] ?? 0;
      const rx = pad.axes[2] ?? 0, ry = pad.axes[3] ?? 0;
      if (Math.abs(lx) > STICK_DEADZONE) { mx = lx; padActive = true; }
      if (Math.abs(ly) > STICK_DEADZONE) { my = ly; padActive = true; }
      if (Math.abs(rx) > STICK_DEADZONE) { ax = rx; aimMode = 'stick'; padActive = true; }
      if (Math.abs(ry) > STICK_DEADZONE) { ay = ry; aimMode = 'stick'; padActive = true; }
      if (padActive) this.snapshot.lastSource = 'gamepad';
    }
    // Mouse aim is the default when no stick input is active.
    if (aimMode === 'mouse') {
      ax = this.mouse.x;
      ay = this.mouse.y;
    }
    if (this.mouse.down) held.add('pass');

    const pressed = new Set<DigitalAction>();
    const released = new Set<DigitalAction>();
    for (const a of held) if (!this.prevHeld.has(a)) pressed.add(a);
    for (const a of this.prevHeld) if (!held.has(a)) released.add(a);

    this.snapshot.moveX = mx;
    this.snapshot.moveY = my;
    this.snapshot.aimX = ax;
    this.snapshot.aimY = ay;
    this.snapshot.aimMode = aimMode;
    this.snapshot.pressed = pressed;
    this.snapshot.held = held;
    this.snapshot.released = released;
    this.prevHeld = held;
    return this.snapshot;
  }

  /** Diagnostic — number of connected gamepads. */
  static gamepadCount(): number {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return 0;
    return Array.from(navigator.getGamepads()).filter(p => p?.connected).length;
  }
}
