/**
 * MobileControls.tsx
 * Semi-transparent on-screen joystick + action buttons.
 *
 * Visibility is controlled by engine.getShowControls() — toggle it in the
 * Pause menu or the Sliders/Settings screen. Works on both desktop and mobile.
 *
 * On touch devices, the joystick and buttons intercept touch events.
 * On desktop, the overlay is pointer-events:none so mouse clicks pass through
 * to the canvas — the controls can still be seen but don't block gameplay.
 * (Desktop users interact via keyboard; the overlay is informational there.)
 */
import { useEffect, useRef, useState, useCallback } from 'react';
import type { GameEngine } from '../game/GameEngine';
import type { GamePhase } from '../game/types';

// ─── Constants ───────────────────────────────────────────────────────────────
const CANVAS_W      = 960;
const CANVAS_H      = 540;
const JOYSTICK_OUTER = 60;   // outer ring radius (px)
const JOYSTICK_THUMB = 24;   // thumb radius (px)
const JOYSTICK_MAX   = 44;   // max thumb travel (px)
const JOYSTICK_DEAD  = 12;   // deadzone (px)

// Phases where in-game controls are shown
const GAMEPLAY_PHASES: GamePhase[] = [
  'pre_snap', 'live', 'pass_mode', 'ball_in_air',
  'tackle_anim', 'result', 'touchdown', 'turnover',
  'kickoff', 'play_call', 'huddle',
];

interface Props {
  engine: GameEngine | null;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  /** True on phones/tablets — enables pointer-events so touch works. */
  isTouchDevice: boolean;
}

export default function MobileControls({ engine, canvasRef, isTouchDevice }: Props) {
  // ── ALL hooks must be declared before any early return ───────────────────

  // ── Phase + visibility + possession + carrier polling via RAF ────────────
  const [phase, setPhase]               = useState<GamePhase>('landing');
  const [showControls, setShow]         = useState(true);
  const [userOnOffense, setUserOnOff]   = useState(false);
  const [userIsCarrier, setUserIsCarrier] = useState(false);

  useEffect(() => {
    let rafId: number;
    let lastPhase: GamePhase = 'landing';
    let lastShow  = true;
    let lastUOO   = false;
    let lastUIC   = false;
    function poll() {
      const p   = engine?.getPhase()          ?? 'landing';
      const sc  = engine?.getShowControls()   ?? true;
      const uoo = engine?.getUserOnOffense()  ?? false;
      const uic = engine?.getUserIsCarrier()  ?? false;
      if (p !== lastPhase) {
        lastPhase = p;
        setPhase(p);
        // Reset joystick to centre whenever a new play starts (play_call → pre_snap/live).
        // This prevents a stuck thumb after play selection.
        if (p === 'pre_snap' || p === 'live') {
          setJoyPos({ x: 0, y: 0 });
          joyTouchId.current = null;
          for (const k of activeJoyKeys.current) engine?.injectKeyUp(k);
          activeJoyKeys.current.clear();
        }
      }
      if (sc  !== lastShow)  { lastShow  = sc;  setShow(sc);              }
      if (uoo !== lastUOO)   { lastUOO   = uoo; setUserOnOff(uoo);        }
      if (uic !== lastUIC)   { lastUIC   = uic; setUserIsCarrier(uic);    }
      rafId = requestAnimationFrame(poll);
    }
    rafId = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(rafId);
  }, [engine]);

  // ── Joystick state ────────────────────────────────────────────────────────
  const joystickRef   = useRef<HTMLDivElement>(null);
  const joyTouchId    = useRef<number | null>(null);
  const [joyPos, setJoyPos] = useState({ x: 0, y: 0 });
  // Mirror joyPos into a ref so touch handlers can read it without stale closure issues
  const joyPosRef     = useRef({ x: 0, y: 0 });
  const activeJoyKeys = useRef(new Set<string>());

  const applyJoyKeys = useCallback((nx: number, ny: number) => {
    // Keep ref in sync so juke handler can read latest joystick direction
    joyPosRef.current = { x: nx, y: ny };
    if (!engine) return;
    const want = new Set<string>();
    if (nx < -JOYSTICK_DEAD) want.add('a');
    if (nx >  JOYSTICK_DEAD) want.add('d');
    if (ny < -JOYSTICK_DEAD) want.add('w');
    if (ny >  JOYSTICK_DEAD) want.add('s');
    for (const k of activeJoyKeys.current)
      if (!want.has(k)) engine.injectKeyUp(k);
    for (const k of want)
      if (!activeJoyKeys.current.has(k)) engine.injectKeyDown(k);
    activeJoyKeys.current = want;
  }, [engine]);

  const releaseAllJoyKeys = useCallback(() => {
    if (!engine) return;
    for (const k of activeJoyKeys.current) engine.injectKeyUp(k);
    activeJoyKeys.current.clear();
  }, [engine]);

  const onJoyStart = useCallback((e: React.TouchEvent) => {
    e.preventDefault(); e.stopPropagation();
    if (joyTouchId.current !== null) return;
    joyTouchId.current = e.changedTouches[0].identifier;
    setJoyPos({ x: 0, y: 0 });
  }, []);

  const onJoyMove = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    const rect = joystickRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = rect.left + rect.width  / 2;
    const cy = rect.top  + rect.height / 2;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier !== joyTouchId.current) continue;
      const dx = t.clientX - cx, dy = t.clientY - cy;
      const dist = Math.hypot(dx, dy);
      const cap  = Math.min(dist, JOYSTICK_MAX);
      const nx   = dist === 0 ? 0 : (dx / dist) * cap;
      const ny   = dist === 0 ? 0 : (dy / dist) * cap;
      setJoyPos({ x: nx, y: ny });
      applyJoyKeys(nx, ny);
    }
  }, [applyJoyKeys]);

  const onJoyEnd = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier !== joyTouchId.current) continue;
      joyTouchId.current = null;
      setJoyPos({ x: 0, y: 0 });
      releaseAllJoyKeys();
      break;
    }
  }, [releaseAllJoyKeys]);

  // ── SNAP button (pre_snap phase, user on offense) ─────────────────────────
  const [snapActive, setSnapActive] = useState(false);
  const onSnapStart = useCallback((e: React.TouchEvent) => {
    e.preventDefault(); e.stopPropagation();
    setSnapActive(true);
    engine?.injectSnap();
  }, [engine]);
  const onSnapEnd = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    setSnapActive(false);
  }, []);

  // ── JUKE / SPIN button — shown when user has the ball as RB/WR/TE or scrambling QB ──
  const [jukeActive, setJukeActive] = useState(false);
  const [jukeCooldownLocal, setJukeCooldownLocal] = useState(0);
  const jukeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onJukeTap = useCallback((e: React.TouchEvent) => {
    e.preventDefault(); e.stopPropagation();
    if (jukeCooldownLocal > 0) return;
    setJukeActive(true);
    // Pass the current joystick Y so the engine can pick the correct direction
    engine?.injectJuke(joyPosRef.current.y);
    // Local 400ms cooldown mirrors the engine's jukeCooldown
    setJukeCooldownLocal(0.4);
    if (jukeTimerRef.current) clearTimeout(jukeTimerRef.current);
    jukeTimerRef.current = setTimeout(() => {
      setJukeActive(false);
      setJukeCooldownLocal(0);
    }, 400);
  }, [engine, jukeCooldownLocal]);

  // ── PASS button (live/pass_mode phases) ───────────────────────────────────
  const passTouchId = useRef<number | null>(null);
  const passStart   = useRef<{ vx: number; vy: number } | null>(null);
  const passLastCx  = useRef(CANVAS_W / 2);
  const passLastCy  = useRef(CANVAS_H / 2);
  const [passActive, setPassActive] = useState(false);

  const viewToCanvas = useCallback((vdx: number, vdy: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return { cx: CANVAS_W / 2, cy: CANVAS_H / 2 };
    return {
      cx: CANVAS_W / 2 + vdx * (CANVAS_W / rect.width),
      cy: CANVAS_H / 2 + vdy * (CANVAS_H / rect.height),
    };
  }, [canvasRef]);

  const onPassStart = useCallback((e: React.TouchEvent) => {
    e.preventDefault(); e.stopPropagation();
    if (!engine) return;
    const t = e.changedTouches[0];
    passTouchId.current = t.identifier;
    passStart.current   = { vx: t.clientX, vy: t.clientY };
    passLastCx.current  = CANVAS_W / 2;
    passLastCy.current  = CANVAS_H / 2;
    setPassActive(true);
    engine.injectPassDown(CANVAS_W / 2, CANVAS_H / 2);
  }, [engine]);

  const onPassMove = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    if (!passStart.current || !engine) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier !== passTouchId.current) continue;
      const { cx, cy } = viewToCanvas(
        t.clientX - passStart.current.vx,
        t.clientY - passStart.current.vy,
      );
      passLastCx.current = cx; passLastCy.current = cy;
      engine.injectPassAim(cx, cy);
      break;
    }
  }, [engine, viewToCanvas]);

  const onPassEnd = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier !== passTouchId.current) continue;
      passTouchId.current = null; passStart.current = null;
      setPassActive(false);
      engine?.injectPassUp(passLastCx.current, passLastCy.current);
      break;
    }
  }, [engine]);

  // ── SPRINT ───────────────────────────────────────────────────────────────
  const [boostReady, setBoostReady] = useState(true);
  const [boostActive, setBoostActive] = useState(false);
  const onBoostTap = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    engine?.touchPressBoost();
  }, [engine]);
  // Poll boost state for cooldown UI
  useEffect(() => {
    let raf: number;
    function tick() {
      const b = engine?.getBoostState();
      if (b) { setBoostReady(b.ready); setBoostActive(b.active); }
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [engine]);

  const [sprintActive, setSprintActive] = useState(false);
  const onSprintStart = useCallback((e: React.TouchEvent) => {
    e.preventDefault(); e.stopPropagation();
    setSprintActive(true); engine?.injectKeyDown('Shift');
  }, [engine]);
  const onSprintEnd = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    setSprintActive(false); engine?.injectKeyUp('Shift');
  }, [engine]);

  // ── SWITCH ───────────────────────────────────────────────────────────────
  const onSwitch = useCallback((e: React.TouchEvent) => {
    e.preventDefault(); e.stopPropagation();
    engine?.injectSwitchDefender();
  }, [engine]);

  // ── Step 2: NO-HUDDLE button (play_call phase) ────────────────────────────
  const onNoHuddle = useCallback((e: React.TouchEvent) => {
    e.preventDefault(); e.stopPropagation();
    engine?.injectNoHuddle();
  }, [engine]);

  // ── Step 3: SPIN button (live phase, user is carrier) ────────────────────
  const [spinActive, setSpinActive] = useState(false);
  const [spinCooldownLocal, setSpinCooldownLocal] = useState(0);
  const spinTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSpinTap = useCallback((e: React.TouchEvent) => {
    e.preventDefault(); e.stopPropagation();
    if (spinCooldownLocal > 0) return;
    setSpinActive(true);
    engine?.injectSpin();
    setSpinCooldownLocal(0.85);
    if (spinTimerRef.current) clearTimeout(spinTimerRef.current);
    spinTimerRef.current = setTimeout(() => {
      setSpinActive(false);
      setSpinCooldownLocal(0);
    }, 850);
  }, [engine, spinCooldownLocal]);

  // ── KICK TAP ─────────────────────────────────────────────────────────────
  const onKickTap = useCallback((e: React.TouchEvent) => {
    e.preventDefault(); e.stopPropagation();
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect || !engine) return;
    engine.onMouseDown(CANVAS_W / 2, CANVAS_H / 2, 0);
  }, [engine, canvasRef]);

  // ── Cleanup ───────────────────────────────────────────────────────────────
  useEffect(() => () => {
    releaseAllJoyKeys();
    engine?.injectKeyUp('Shift');
  }, [engine, releaseAllJoyKeys]);

  // ── Derived state (computed after all hooks) ──────────────────────────────
  const isGameplay  = GAMEPLAY_PHASES.includes(phase);
  const isKickMeter = phase === 'kick_meter';
  const isPreSnapMode    = phase === 'pre_snap' && userOnOffense;
  const isDefensePreSnap = phase === 'pre_snap' && !userOnOffense;
  const isDefenseLive    = !userOnOffense && (phase === 'live' || phase === 'ball_in_air' || phase === 'tackle_anim');
  // Step 2: Play-call phase with user on offense — show no-huddle toggle
  const isPlayCallOffense = phase === 'play_call' && userOnOffense;

  // ── Early returns (safe — all hooks are above) ───────────────────────────
  // On touch devices, never go fully invisible — show a small restore button.
  if (!showControls) {
    if (!isTouchDevice) return null;
    return (
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 200 }}>
        <div
          onTouchStart={(e) => { e.preventDefault(); e.stopPropagation(); engine?.toggleShowControls(); }}
          style={{
            position: 'absolute', bottom: 28, right: 20,
            width: 52, height: 52, borderRadius: '50%',
            background: 'rgba(30,30,30,0.75)',
            border: '2px solid rgba(255,255,255,0.35)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 22, pointerEvents: 'auto', touchAction: 'none',
            userSelect: 'none', WebkitUserSelect: 'none',
          }}
        >🕹</div>
      </div>
    );
  }

  // ── Styles ────────────────────────────────────────────────────────────────
  // On desktop: pointer-events:none (overlay visible but doesn't block mouse).
  // On touch devices: interactive elements have pointer-events:auto.
  const btnBase: React.CSSProperties = {
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    borderRadius: '50%',
    pointerEvents: isTouchDevice ? 'auto' : 'none',
    touchAction: 'none',
    userSelect: 'none', WebkitUserSelect: 'none',
    fontSize: 11, fontWeight: 'bold',
    fontFamily: '"Courier New", monospace',
    color: '#fff', textAlign: 'center', lineHeight: 1.2,
    boxShadow: '0 2px 12px rgba(0,0,0,0.55)',
    transition: 'transform 0.08s, box-shadow 0.08s',
    opacity: isTouchDevice ? 1 : 0.7,
  };

  return (
    <div
      style={{
        position: 'fixed', inset: 0,
        pointerEvents: 'none',
        zIndex: 200,
        userSelect: 'none', WebkitUserSelect: 'none',
      }}
    >
      {/* ── VIRTUAL JOYSTICK (bottom-left) — always visible during gameplay */}
      {isGameplay && (
        <div
          ref={joystickRef}
          onTouchStart={isTouchDevice ? onJoyStart : undefined}
          onTouchMove={isTouchDevice ? onJoyMove  : undefined}
          onTouchEnd={isTouchDevice ? onJoyEnd   : undefined}
          onTouchCancel={isTouchDevice ? onJoyEnd : undefined}
          style={{
            position: 'absolute', bottom: 28, left: 28,
            width:  JOYSTICK_OUTER * 2, height: JOYSTICK_OUTER * 2,
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.10)',
            border: '2px solid rgba(255,255,255,0.28)',
            pointerEvents: isTouchDevice ? 'auto' : 'none',
            touchAction: 'none',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            opacity: isTouchDevice ? 1 : 0.6,
          }}
        >
          {/* Crosshair guides */}
          <div style={{
            position: 'absolute', width: 1, height: '70%',
            background: 'rgba(255,255,255,0.15)', borderRadius: 1,
          }} />
          <div style={{
            position: 'absolute', height: 1, width: '70%',
            background: 'rgba(255,255,255,0.15)', borderRadius: 1,
          }} />
          {/* WASD hint label (desktop only) */}
          {!isTouchDevice && (
            <div style={{
              position: 'absolute', bottom: -22,
              width: '100%', textAlign: 'center',
              fontSize: 9, color: 'rgba(255,255,255,0.45)',
              fontFamily: '"Courier New",monospace', pointerEvents: 'none',
              letterSpacing: 1,
            }}>
              WASD / ↑↓←→
            </div>
          )}
          {/* Draggable thumb — snaps back when released */}
          <div style={{
            position: 'absolute',
            width:  JOYSTICK_THUMB * 2, height: JOYSTICK_THUMB * 2,
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.55)',
            border: '2px solid rgba(255,255,255,0.85)',
            transform: `translate(${joyPos.x}px, ${joyPos.y}px)`,
            transition: joyTouchId.current === null ? 'transform 0.12s ease-out' : 'none',
            boxShadow: '0 2px 8px rgba(0,0,0,0.5)',
          }} />
        </div>
      )}

      {/* ── ACTION BUTTONS (bottom-right) ───────────────────────────────── */}
      {isGameplay && (
        <div style={{
          position: 'absolute', bottom: 24, right: 20,
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', gap: 12,
          pointerEvents: 'none',
        }}>
          {/* SWITCH */}
          <div
            onTouchStart={isTouchDevice ? onSwitch : undefined}
            style={{
              ...btnBase, width: 54, height: 54,
              background: 'rgba(30,120,255,0.55)',
              border: '2px solid rgba(100,180,255,0.80)',
              fontSize: 10,
            }}
          >
            SWITCH
            {!isTouchDevice && (
              <div style={{
                position: 'absolute', bottom: -18, fontSize: 8,
                color: 'rgba(255,255,255,0.45)',
                fontFamily: '"Courier New",monospace', whiteSpace: 'nowrap',
              }}>TAB</div>
            )}
          </div>

          {/* SPRINT */}
          <div
            onTouchStart={isTouchDevice ? onSprintStart : undefined}
            onTouchEnd={isTouchDevice ? onSprintEnd    : undefined}
            onTouchCancel={isTouchDevice ? onSprintEnd : undefined}
            style={{
              ...btnBase, width: 54, height: 54,
              background: sprintActive ? 'rgba(255,155,0,0.88)' : 'rgba(180,100,0,0.55)',
              border: `2px solid ${sprintActive ? 'rgba(255,210,80,1)' : 'rgba(255,160,40,0.80)'}`,
              boxShadow: sprintActive ? '0 0 18px rgba(255,160,0,0.75)' : '0 2px 12px rgba(0,0,0,0.55)',
              transform: sprintActive ? 'scale(0.92)' : 'scale(1)',
            }}
          >
            SPRINT
            {!isTouchDevice && (
              <div style={{
                position: 'absolute', bottom: -18, fontSize: 8,
                color: 'rgba(255,255,255,0.45)',
                fontFamily: '"Courier New",monospace', whiteSpace: 'nowrap',
              }}>SHIFT</div>
            )}
          </div>

          {/* BOOST — power burst (R) — speed + block-shed for 0.7s, 3s cooldown */}
          <div
            onTouchStart={isTouchDevice ? onBoostTap : undefined}
            style={{
              ...btnBase, width: 54, height: 54,
              background: boostActive ? 'rgba(255,80,40,0.92)' : boostReady ? 'rgba(200,50,30,0.60)' : 'rgba(60,60,70,0.55)',
              border: `2px solid ${boostActive ? 'rgba(255,180,120,1)' : boostReady ? 'rgba(255,120,80,0.85)' : 'rgba(120,120,130,0.70)'}`,
              boxShadow: boostActive ? '0 0 22px rgba(255,100,40,0.85)' : '0 2px 12px rgba(0,0,0,0.55)',
              transform: boostActive ? 'scale(0.92)' : 'scale(1)',
              opacity: boostReady || boostActive ? 1 : 0.6,
              fontSize: 11,
            }}
          >
            BOOST
            {!isTouchDevice && (
              <div style={{
                position: 'absolute', bottom: -18, fontSize: 8,
                color: 'rgba(255,255,255,0.45)',
                fontFamily: '"Courier New",monospace', whiteSpace: 'nowrap',
              }}>R KEY</div>
            )}
          </div>

          {/*
           * Context-aware big bottom button — priority order:
           *  1. SNAP    — user's pre-snap (offense)
           *  2. JUKE    — user is the ball carrier (RB/WR/TE or QB past LOS)
           *  3. SWITCH  — user on defense (pre_snap or live)
           *  4. PASS    — offense live, QB in pocket
           */}
          {isPreSnapMode ? (
            /* ── 1. SNAP ─────────────────────────────────────────────────── */
            <div
              onTouchStart={isTouchDevice ? onSnapStart : undefined}
              onTouchEnd={isTouchDevice ? onSnapEnd    : undefined}
              onTouchCancel={isTouchDevice ? onSnapEnd : undefined}
              style={{
                ...btnBase,
                width: 74, height: 74, position: 'relative',
                background: snapActive ? 'rgba(40,200,40,0.92)' : 'rgba(20,140,20,0.72)',
                border: `2px solid ${snapActive ? 'rgba(120,255,120,1)' : 'rgba(80,220,80,0.85)'}`,
                boxShadow: snapActive ? '0 0 22px rgba(60,255,60,0.85)' : '0 2px 12px rgba(0,0,0,0.55)',
                transform: snapActive ? 'scale(0.93)' : 'scale(1)',
                fontSize: snapActive ? 20 : 12,
              }}
            >
              {snapActive ? '▶' : 'SNAP'}
              {!isTouchDevice && (
                <div style={{
                  position: 'absolute', bottom: -18, fontSize: 8,
                  color: 'rgba(255,255,255,0.45)',
                  fontFamily: '"Courier New",monospace', whiteSpace: 'nowrap',
                }}>SPACE</div>
              )}
            </div>
          ) : userIsCarrier ? (
            /* ── 2. JUKE + SPIN — user is running with the ball ──────────── */
            /* Two buttons stacked: JUKE (top) and SPIN (bottom) */
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
              {/* JUKE */}
              <div
                onTouchStart={isTouchDevice ? onJukeTap : undefined}
                style={{
                  ...btnBase,
                  width: 60, height: 60, position: 'relative',
                  background: jukeActive
                    ? 'rgba(255,200,0,0.95)'
                    : jukeCooldownLocal > 0
                      ? 'rgba(80,70,20,0.60)'
                      : 'rgba(200,150,0,0.75)',
                  border: `2px solid ${jukeActive ? 'rgba(255,240,80,1)' : jukeCooldownLocal > 0 ? 'rgba(120,100,30,0.70)' : 'rgba(255,210,40,0.90)'}`,
                  boxShadow: jukeActive ? '0 0 20px rgba(255,200,0,0.90)' : '0 2px 8px rgba(0,0,0,0.55)',
                  transform: jukeActive ? 'scale(0.90)' : 'scale(1)',
                  opacity: jukeCooldownLocal > 0 ? 0.55 : 1,
                  flexDirection: 'column', gap: 2,
                }}
              >
                <span style={{ fontSize: 16 }}>{jukeActive ? '💨' : '🔀'}</span>
                <span style={{ fontSize: 8 }}>{jukeCooldownLocal > 0 ? 'WAIT' : 'JUKE'}</span>
                {!isTouchDevice && (
                  <div style={{
                    position: 'absolute', bottom: -16, fontSize: 8,
                    color: 'rgba(255,255,255,0.45)',
                    fontFamily: '"Courier New",monospace', whiteSpace: 'nowrap',
                  }}>J / L</div>
                )}
              </div>
              {/* SPIN — Step 3 */}
              <div
                onTouchStart={isTouchDevice ? onSpinTap : undefined}
                style={{
                  ...btnBase,
                  width: 60, height: 60, position: 'relative',
                  background: spinActive
                    ? 'rgba(140,100,255,0.95)'
                    : spinCooldownLocal > 0
                      ? 'rgba(50,30,80,0.60)'
                      : 'rgba(100,60,200,0.75)',
                  border: `2px solid ${spinActive ? 'rgba(200,160,255,1)' : spinCooldownLocal > 0 ? 'rgba(80,50,120,0.70)' : 'rgba(160,100,255,0.90)'}`,
                  boxShadow: spinActive ? '0 0 20px rgba(150,100,255,0.90)' : '0 2px 8px rgba(0,0,0,0.55)',
                  transform: spinActive ? 'scale(0.90)' : 'scale(1)',
                  opacity: spinCooldownLocal > 0 ? 0.55 : 1,
                  flexDirection: 'column', gap: 2,
                }}
              >
                <span style={{ fontSize: 16 }}>{spinActive ? '🌀' : '↺'}</span>
                <span style={{ fontSize: 8 }}>{spinCooldownLocal > 0 ? 'WAIT' : 'SPIN'}</span>
                {!isTouchDevice && (
                  <div style={{
                    position: 'absolute', bottom: -16, fontSize: 8,
                    color: 'rgba(255,255,255,0.45)',
                    fontFamily: '"Courier New",monospace', whiteSpace: 'nowrap',
                  }}>X KEY</div>
                )}
              </div>
            </div>
          ) : (isDefensePreSnap || isDefenseLive) ? (
            /* ── 3. SWITCH — defense ─────────────────────────────────────── */
            <div
              onTouchStart={isTouchDevice ? onSwitch : undefined}
              style={{
                ...btnBase,
                width: 74, height: 74, position: 'relative',
                background: 'rgba(30,120,255,0.72)',
                border: '2px solid rgba(100,200,255,0.90)',
                boxShadow: '0 0 14px rgba(60,140,255,0.55)',
                fontSize: 11,
              }}
            >
              🔀
              <div style={{ fontSize: 9, marginTop: 2 }}>SWITCH</div>
              {!isTouchDevice && (
                <div style={{
                  position: 'absolute', bottom: -18, fontSize: 8,
                  color: 'rgba(255,255,255,0.45)',
                  fontFamily: '"Courier New",monospace', whiteSpace: 'nowrap',
                }}>TAB</div>
              )}
            </div>
          ) : (
            /* ── 4. PASS — offense, QB in pocket ────────────────────────── */
            <div
              onTouchStart={isTouchDevice ? onPassStart : undefined}
              onTouchMove={isTouchDevice ? onPassMove   : undefined}
              onTouchEnd={isTouchDevice ? onPassEnd    : undefined}
              onTouchCancel={isTouchDevice ? onPassEnd : undefined}
              style={{
                ...btnBase,
                width: 74, height: 74, position: 'relative',
                background: passActive ? 'rgba(220,40,40,0.90)' : 'rgba(150,20,20,0.60)',
                border: `2px solid ${passActive ? 'rgba(255,130,130,1)' : 'rgba(220,80,80,0.80)'}`,
                boxShadow: passActive ? '0 0 22px rgba(255,80,80,0.85)' : '0 2px 12px rgba(0,0,0,0.55)',
                transform: passActive ? 'scale(0.93)' : 'scale(1)',
                fontSize: passActive ? 20 : 13,
              }}
            >
              {passActive ? '🎯' : 'PASS'}
              {!isTouchDevice && (
                <div style={{
                  position: 'absolute', bottom: -18, fontSize: 8,
                  color: 'rgba(255,255,255,0.45)',
                  fontFamily: '"Courier New",monospace', whiteSpace: 'nowrap',
                }}>HOLD MOUSE</div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── Step 2: NO-HUDDLE BUTTON (play_call phase, user on offense) ─── */}
      {isPlayCallOffense && (
        <div
          onTouchStart={isTouchDevice ? onNoHuddle : undefined}
          style={{
            position: 'absolute', top: 14, right: 14,
            height: 36, minWidth: 110, borderRadius: 18,
            background: 'rgba(255,102,0,0.82)',
            border: '2px solid rgba(255,160,60,0.90)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            pointerEvents: isTouchDevice ? 'auto' : 'none',
            touchAction: 'none',
            fontSize: 11, fontWeight: 'bold', gap: 4, padding: '0 14px',
            fontFamily: '"Courier New",monospace', color: '#fff',
            boxShadow: '0 2px 12px rgba(255,100,0,0.45)',
            userSelect: 'none', WebkitUserSelect: 'none',
          }}
        >
          ⚡ NO-HUDDLE
        </div>
      )}

      {/* ── KICK METER TAP BUTTON (center-bottom, touch only) ───────────── */}
      {isKickMeter && (
        <div
          onTouchStart={isTouchDevice ? onKickTap : undefined}
          style={{
            position: 'absolute', bottom: 36,
            left: '50%', transform: 'translateX(-50%)',
            width: 140, height: 52, borderRadius: 26,
            background: 'rgba(255,229,0,0.88)',
            border: '2px solid rgba(255,255,100,1)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            pointerEvents: isTouchDevice ? 'auto' : 'none',
            touchAction: 'none',
            fontSize: 14, fontWeight: 'bold',
            fontFamily: '"Courier New",monospace', color: '#000',
            boxShadow: '0 0 20px rgba(255,229,0,0.7)',
            animation: 'kickPulse 0.7s ease-in-out infinite alternate',
            userSelect: 'none', WebkitUserSelect: 'none',
          }}
        >
          ▶ TAP TO KICK
        </div>
      )}

      {/* Keyframe animation */}
      <style>{`
        @keyframes kickPulse {
          from { transform: translateX(-50%) scale(1.00); }
          to   { transform: translateX(-50%) scale(1.06); }
        }
      `}</style>
    </div>
  );
}
