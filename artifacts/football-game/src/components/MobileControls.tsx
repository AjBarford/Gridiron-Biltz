/**
 * MobileControls.tsx
 * Overlay with virtual joystick + action buttons for phones/tablets.
 * Only renders on touch devices. Never modifies GameEngine internals —
 * uses the public injection API (injectKeyDown, injectKeyUp, etc.).
 */
import { useEffect, useRef, useState, useCallback } from 'react';
import type { GameEngine } from '../game/GameEngine';
import type { GamePhase } from '../game/types';

// ─── Device detection ────────────────────────────────────────────────────────
export function isMobileDevice(): boolean {
  return (
    typeof window !== 'undefined' &&
    ('ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent))
  );
}

// ─── Constants ───────────────────────────────────────────────────────────────
const CANVAS_W = 960; // logical canvas width (matches GameEngine CW)
const CANVAS_H = 540; // logical canvas height
const JOYSTICK_OUTER = 60; // outer ring radius (px)
const JOYSTICK_THUMB = 24; // thumb radius (px)
const JOYSTICK_MAX   = 44; // max thumb travel (px)
const JOYSTICK_DEAD  = 12; // deadzone (px)

// Phases where in-game controls are shown
const GAMEPLAY_PHASES: GamePhase[] = [
  'pre_snap', 'live', 'pass_mode', 'ball_in_air',
  'tackle_anim', 'result', 'touchdown', 'turnover',
  'kickoff', 'play_call',
];

interface Props {
  engine: GameEngine | null;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
}

export default function MobileControls({ engine, canvasRef }: Props) {
  // ── Phase polling: re-render when game phase changes ──────────────────────
  const [phase, setPhase] = useState<GamePhase>('landing');
  useEffect(() => {
    let rafId: number;
    let lastPhase: GamePhase = 'landing';
    function poll() {
      const p = engine?.getPhase() ?? 'landing';
      if (p !== lastPhase) { lastPhase = p; setPhase(p); }
      rafId = requestAnimationFrame(poll);
    }
    rafId = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(rafId);
  }, [engine]);

  const isGameplay  = GAMEPLAY_PHASES.includes(phase);
  const isKickMeter = phase === 'kick_meter';

  // ── Joystick state ────────────────────────────────────────────────────────
  const joystickRef    = useRef<HTMLDivElement>(null);
  const joyTouchId     = useRef<number | null>(null);
  const [joyPos, setJoyPos] = useState({ x: 0, y: 0 }); // pixels from center
  const activeJoyKeys  = useRef(new Set<string>());

  // Convert joystick thumb offset → inject WASD
  const applyJoyKeys = useCallback((nx: number, ny: number) => {
    if (!engine) return;
    const want = new Set<string>();
    if (nx < -JOYSTICK_DEAD) want.add('a');
    if (nx >  JOYSTICK_DEAD) want.add('d');
    if (ny < -JOYSTICK_DEAD) want.add('w');
    if (ny >  JOYSTICK_DEAD) want.add('s');
    // Release keys no longer pressed
    for (const k of activeJoyKeys.current)
      if (!want.has(k)) engine.injectKeyUp(k);
    // Press newly needed keys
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

  // ── PASS button (hold = enter pass mode, drag = aim, release = throw) ─────
  const passRef      = useRef<HTMLDivElement>(null);
  const passTouchId  = useRef<number | null>(null);
  const passStart    = useRef<{ vx: number; vy: number } | null>(null);
  const passLastCx   = useRef(CANVAS_W / 2);
  const passLastCy   = useRef(CANVAS_H / 2);
  const [passActive, setPassActive] = useState(false);

  // Convert viewport-pixel drag delta → canvas-space coordinates
  const viewToCanvas = useCallback((vdx: number, vdy: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return { cx: CANVAS_W / 2, cy: CANVAS_H / 2 };
    const scaleX = CANVAS_W / rect.width;
    const scaleY = CANVAS_H / rect.height;
    return {
      cx: CANVAS_W / 2 + vdx * scaleX,
      cy: CANVAS_H / 2 + vdy * scaleY,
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
    // Enter pass mode — mouse.down at canvas center starts the throw sequence
    engine.injectPassDown(CANVAS_W / 2, CANVAS_H / 2);
  }, [engine]);

  const onPassMove = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    if (!passStart.current || !engine) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier !== passTouchId.current) continue;
      const vdx = t.clientX - passStart.current.vx;
      const vdy = t.clientY - passStart.current.vy;
      const { cx, cy } = viewToCanvas(vdx, vdy);
      passLastCx.current = cx;
      passLastCy.current = cy;
      // Move the mouse aim point so the arc updates in real time
      engine.injectPassAim(cx, cy);
      break;
    }
  }, [engine, viewToCanvas]);

  const onPassEnd = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier !== passTouchId.current) continue;
      passTouchId.current = null;
      passStart.current   = null;
      setPassActive(false);
      // Throw the ball at the last aimed position
      engine?.injectPassUp(passLastCx.current, passLastCy.current);
      break;
    }
  }, [engine]);

  // ── SPRINT button ─────────────────────────────────────────────────────────
  const [sprintActive, setSprintActive] = useState(false);

  const onSprintStart = useCallback((e: React.TouchEvent) => {
    e.preventDefault(); e.stopPropagation();
    setSprintActive(true);
    engine?.injectKeyDown('Shift');
  }, [engine]);

  const onSprintEnd = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    setSprintActive(false);
    engine?.injectKeyUp('Shift');
  }, [engine]);

  // ── SWITCH button (Tab = cycle defender / switch carrier) ─────────────────
  const onSwitch = useCallback((e: React.TouchEvent) => {
    e.preventDefault(); e.stopPropagation();
    engine?.injectJustPressed('Tab');
  }, [engine]);

  // ── KICK button (shown during kick_meter — taps the meter) ───────────────
  const onKickTap = useCallback((e: React.TouchEvent) => {
    e.preventDefault(); e.stopPropagation();
    // kick_meter tap is handled by onMouseDown in the engine
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect || !engine) return;
    // Forward as a canvas click at center
    engine.onMouseDown(CANVAS_W / 2, CANVAS_H / 2, 0);
  }, [engine, canvasRef]);

  // ── Cleanup on unmount ────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      releaseAllJoyKeys();
      engine?.injectKeyUp('Shift');
    };
  }, [engine, releaseAllJoyKeys]);

  // ── Render ────────────────────────────────────────────────────────────────
  const btnBase: React.CSSProperties = {
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    borderRadius: '50%', pointerEvents: 'auto', touchAction: 'none',
    userSelect: 'none', WebkitUserSelect: 'none',
    fontSize: 11, fontWeight: 'bold',
    fontFamily: '"Courier New", monospace',
    color: '#fff', textAlign: 'center', lineHeight: 1.2,
    boxShadow: '0 2px 12px rgba(0,0,0,0.55)',
    transition: 'transform 0.08s, box-shadow 0.08s',
  };

  return (
    <div
      style={{
        position: 'fixed', inset: 0,
        // Container is transparent to input — only child elements catch touches
        pointerEvents: 'none',
        zIndex: 200,
        userSelect: 'none', WebkitUserSelect: 'none',
      }}
    >
      {/* ── VIRTUAL JOYSTICK (bottom-left) ──────────────────────────────── */}
      {isGameplay && (
        <div
          ref={joystickRef}
          onTouchStart={onJoyStart}
          onTouchMove={onJoyMove}
          onTouchEnd={onJoyEnd}
          onTouchCancel={onJoyEnd}
          style={{
            position: 'absolute', bottom: 28, left: 28,
            width:  JOYSTICK_OUTER * 2, height: JOYSTICK_OUTER * 2,
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.10)',
            border: '2px solid rgba(255,255,255,0.28)',
            pointerEvents: 'auto', touchAction: 'none',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          {/* Direction cross-hair lines */}
          <div style={{
            position: 'absolute', width: 1, height: '70%',
            background: 'rgba(255,255,255,0.15)', borderRadius: 1,
          }} />
          <div style={{
            position: 'absolute', height: 1, width: '70%',
            background: 'rgba(255,255,255,0.15)', borderRadius: 1,
          }} />
          {/* Draggable thumb */}
          <div style={{
            position: 'absolute',
            width:  JOYSTICK_THUMB * 2, height: JOYSTICK_THUMB * 2,
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.55)',
            border: '2px solid rgba(255,255,255,0.85)',
            transform: `translate(${joyPos.x}px, ${joyPos.y}px)`,
            // Smooth snap-back when released, instant response while dragging
            transition: joyTouchId.current === null ? 'transform 0.12s ease-out' : 'none',
            boxShadow: '0 2px 8px rgba(0,0,0,0.5)',
          }} />
        </div>
      )}

      {/* ── ACTION BUTTONS (bottom-right, stacked column) ───────────────── */}
      {isGameplay && (
        <div style={{
          position: 'absolute', bottom: 24, right: 20,
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', gap: 12,
          pointerEvents: 'none',
        }}>

          {/* SWITCH — cycle user-controlled player (Tab) */}
          <div
            onTouchStart={onSwitch}
            style={{
              ...btnBase,
              width: 54, height: 54,
              background: 'rgba(30, 120, 255, 0.55)',
              border: '2px solid rgba(100, 180, 255, 0.80)',
              fontSize: 10,
            }}
          >
            SWITCH
          </div>

          {/* SPRINT — hold for burst speed (Shift) */}
          <div
            onTouchStart={onSprintStart}
            onTouchEnd={onSprintEnd}
            onTouchCancel={onSprintEnd}
            style={{
              ...btnBase,
              width: 54, height: 54,
              background: sprintActive
                ? 'rgba(255, 155, 0, 0.88)'
                : 'rgba(180, 100, 0, 0.55)',
              border: `2px solid ${sprintActive
                ? 'rgba(255, 210, 80, 1)'
                : 'rgba(255, 160, 40, 0.80)'}`,
              boxShadow: sprintActive
                ? '0 0 18px rgba(255, 160, 0, 0.75)'
                : '0 2px 12px rgba(0,0,0,0.55)',
              transform: sprintActive ? 'scale(0.92)' : 'scale(1)',
            }}
          >
            SPRINT
          </div>

          {/* PASS — hold & drag to aim, release to throw */}
          <div
            ref={passRef}
            onTouchStart={onPassStart}
            onTouchMove={onPassMove}
            onTouchEnd={onPassEnd}
            onTouchCancel={onPassEnd}
            style={{
              ...btnBase,
              width: 74, height: 74,
              background: passActive
                ? 'rgba(220, 40, 40, 0.90)'
                : 'rgba(150, 20, 20, 0.60)',
              border: `2px solid ${passActive
                ? 'rgba(255, 130, 130, 1)'
                : 'rgba(220, 80, 80, 0.80)'}`,
              boxShadow: passActive
                ? '0 0 22px rgba(255, 80, 80, 0.85)'
                : '0 2px 12px rgba(0,0,0,0.55)',
              transform: passActive ? 'scale(0.93)' : 'scale(1)',
              fontSize: passActive ? 20 : 13,
              position: 'relative',
            }}
          >
            {passActive ? '🎯' : 'PASS'}
            {/* Aim direction dot indicator */}
            {passActive && (
              <div style={{
                position: 'absolute', inset: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                pointerEvents: 'none',
              }}>
                <div style={{
                  width: 6, height: 6, borderRadius: '50%',
                  background: '#FFE500',
                  boxShadow: '0 0 6px #FFE500',
                }} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── KICK METER TAP BUTTON (center-bottom, shown only during kick_meter) */}
      {isKickMeter && (
        <div
          onTouchStart={onKickTap}
          style={{
            position: 'absolute',
            bottom: 36, left: '50%',
            transform: 'translateX(-50%)',
            width: 130, height: 52,
            borderRadius: 26,
            background: 'rgba(255, 229, 0, 0.88)',
            border: '2px solid rgba(255, 255, 100, 1)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            pointerEvents: 'auto', touchAction: 'none',
            fontSize: 14, fontWeight: 'bold',
            fontFamily: '"Courier New", monospace',
            color: '#000',
            boxShadow: '0 0 20px rgba(255, 229, 0, 0.7)',
            animation: 'kickPulse 0.7s ease-in-out infinite alternate',
          }}
        >
          ▶ TAP TO KICK
        </div>
      )}

      {/* Pulse animation keyframes injected via style tag */}
      <style>{`
        @keyframes kickPulse {
          from { transform: translateX(-50%) scale(1.00); }
          to   { transform: translateX(-50%) scale(1.06); }
        }
      `}</style>
    </div>
  );
}
