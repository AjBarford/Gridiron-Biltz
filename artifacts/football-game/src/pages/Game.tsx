import { useEffect, useRef, useState } from 'react';
import { GameEngine } from '../game/GameEngine';
import MobileControls, { isMobileDevice } from '../components/MobileControls';

export const CANVAS_W = 960;
export const CANVAS_H = 540;

// Detect touch capability once — used only for wiring canvas touch forwarding.
// Controls are always shown (toggle via pause/sliders); IS_TOUCH just gates
// whether the canvas also forwards touch events to the engine.
const IS_TOUCH = isMobileDevice();

export default function Game() {
  const canvasRef  = useRef<HTMLCanvasElement>(null);
  const engineRef  = useRef<GameEngine | null>(null);
  // engineReady triggers a re-render so MobileControls receives a non-null engine
  const [engineReady, setEngineReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const engine = new GameEngine(canvas, ctx);
    engineRef.current = engine;
    setEngineReady(true);   // ← triggers re-render, MobileControls now gets engine

    let animId: number;
    let lastTime = 0;
    function loop(time: number) {
      const dt = Math.min((time - lastTime) / 1000, 0.05);
      lastTime = time;
      engine.update(dt);
      engine.render();
      animId = requestAnimationFrame(loop);
    }
    animId = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(animId); engine.destroy(); };
  }, []);

  // ── Desktop mouse handlers (unchanged) ──────────────────────────────────
  function handleCanvasMouseMove(e: React.MouseEvent<HTMLCanvasElement>) {
    const rect   = canvasRef.current!.getBoundingClientRect();
    const scaleX = CANVAS_W / rect.width;
    const scaleY = CANVAS_H / rect.height;
    engineRef.current?.onMouseMove(
      (e.clientX - rect.left) * scaleX,
      (e.clientY - rect.top)  * scaleY,
    );
  }

  function handleCanvasMouseDown(e: React.MouseEvent<HTMLCanvasElement>) {
    const rect   = canvasRef.current!.getBoundingClientRect();
    const scaleX = CANVAS_W / rect.width;
    const scaleY = CANVAS_H / rect.height;
    engineRef.current?.onMouseDown(
      (e.clientX - rect.left) * scaleX,
      (e.clientY - rect.top)  * scaleY,
      e.button,
    );
  }

  function handleCanvasMouseUp(e: React.MouseEvent<HTMLCanvasElement>) {
    const rect   = canvasRef.current!.getBoundingClientRect();
    const scaleX = CANVAS_W / rect.width;
    const scaleY = CANVAS_H / rect.height;
    engineRef.current?.onMouseUp(
      (e.clientX - rect.left) * scaleX,
      (e.clientY - rect.top)  * scaleY,
      e.button,
    );
  }

  // ── Mobile: translate canvas touches → engine mouse events ──────────────
  // Handles menu navigation, slider dragging, kick-meter taps, etc.
  // MobileControls overlay intercepts joystick/button touches before they
  // reach the canvas, so there's no double-firing on those elements.
  function canvasCoordsFromTouch(touch: React.Touch) {
    const rect   = canvasRef.current!.getBoundingClientRect();
    const scaleX = CANVAS_W / rect.width;
    const scaleY = CANVAS_H / rect.height;
    return {
      cx: (touch.clientX - rect.left) * scaleX,
      cy: (touch.clientY - rect.top)  * scaleY,
    };
  }

  function handleTouchStart(e: React.TouchEvent<HTMLCanvasElement>) {
    e.preventDefault();
    const engine = engineRef.current;
    if (!engine) return;
    const t = e.changedTouches[0];
    const { cx, cy } = canvasCoordsFromTouch(t);
    // Try tap-to-switch first; fall back to normal click (menus, kick meter…)
    if (!engine.tryTapPlayer(cx, cy)) engine.onMouseDown(cx, cy, 0);
    engine.onMouseMove(cx, cy);
  }

  function handleTouchMove(e: React.TouchEvent<HTMLCanvasElement>) {
    e.preventDefault();
    const engine = engineRef.current;
    if (!engine) return;
    const { cx, cy } = canvasCoordsFromTouch(e.changedTouches[0]);
    engine.onMouseMove(cx, cy);
  }

  function handleTouchEnd(e: React.TouchEvent<HTMLCanvasElement>) {
    e.preventDefault();
    const engine = engineRef.current;
    if (!engine) return;
    const { cx, cy } = canvasCoordsFromTouch(e.changedTouches[0]);
    engine.onMouseUp(cx, cy, 0);
  }

  return (
    <div
      style={{
        width: '100vw', height: '100vh',
        background: '#000',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden',
        touchAction: 'none',
      }}
    >
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        style={{ maxWidth: '100%', maxHeight: '100%', cursor: 'crosshair' }}
        // Desktop handlers
        onMouseMove={handleCanvasMouseMove}
        onMouseDown={handleCanvasMouseDown}
        onMouseUp={handleCanvasMouseUp}
        onContextMenu={(e) => e.preventDefault()}
        // Touch forwarding — only wired on touch devices to avoid ghost clicks
        onTouchStart={IS_TOUCH ? handleTouchStart : undefined}
        onTouchMove={IS_TOUCH ? handleTouchMove   : undefined}
        onTouchEnd={IS_TOUCH ? handleTouchEnd    : undefined}
      />

      {/*
        MobileControls is always mounted (desktop + mobile).
        The engine's showControls flag controls visibility.
        Toggle it via Pause menu → "CONTROLS: ON/OFF"
        or via the Sliders/Settings screen → "ON-SCREEN CONTROLS".
        engineReady ensures the engine ref is non-null when the overlay mounts.
      */}
      {engineReady && (
        <MobileControls
          engine={engineRef.current}
          canvasRef={canvasRef}
          isTouchDevice={IS_TOUCH}
        />
      )}
    </div>
  );
}
