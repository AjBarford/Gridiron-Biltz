import { useEffect, useRef } from 'react';
import { GameEngine } from '../game/GameEngine';
import MobileControls, { isMobileDevice } from '../components/MobileControls';

export const CANVAS_W = 960;
export const CANVAS_H = 540;

// Detect mobile once at module load (stable across renders)
const IS_MOBILE = isMobileDevice();

export default function Game() {
  const canvasRef  = useRef<HTMLCanvasElement>(null);
  const engineRef  = useRef<GameEngine | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const engine = new GameEngine(canvas, ctx);
    engineRef.current = engine;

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
  // This handles menu navigation, kick-meter taps, and pre-snap clicks.
  // The MobileControls overlay intercepts joystick/button touches before
  // they reach the canvas, so there's no double-firing.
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
    // Prevent scroll / pinch-zoom on the canvas
    e.preventDefault();
    const engine = engineRef.current;
    if (!engine) return;
    // Use first changed touch — forward as LMB down for menu navigation
    const t = e.changedTouches[0];
    const { cx, cy } = canvasCoordsFromTouch(t);
    // Try tap-to-switch-player first (returns true if a player was selected)
    const switched = engine.tryTapPlayer(cx, cy);
    if (!switched) {
      // No player tapped — treat as a normal click (menu button, coin toss, etc.)
      engine.onMouseDown(cx, cy, 0);
    }
    engine.onMouseMove(cx, cy);
  }

  function handleTouchMove(e: React.TouchEvent<HTMLCanvasElement>) {
    e.preventDefault();
    const engine = engineRef.current;
    if (!engine) return;
    // Forward movement as mouse-move (for slider dragging on sliders screen)
    const t = e.changedTouches[0];
    const { cx, cy } = canvasCoordsFromTouch(t);
    engine.onMouseMove(cx, cy);
  }

  function handleTouchEnd(e: React.TouchEvent<HTMLCanvasElement>) {
    e.preventDefault();
    const engine = engineRef.current;
    if (!engine) return;
    const t = e.changedTouches[0];
    const { cx, cy } = canvasCoordsFromTouch(t);
    engine.onMouseUp(cx, cy, 0);
  }

  return (
    <div
      style={{
        width: '100vw', height: '100vh',
        background: '#000',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden',
        // Prevent iOS bounce / overscroll interfering with game input
        touchAction: 'none',
        WebkitOverflowScrolling: 'auto',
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
        // Mobile touch forwarding (menus, sliders, kick meter)
        onTouchStart={IS_MOBILE ? handleTouchStart : undefined}
        onTouchMove={IS_MOBILE ? handleTouchMove   : undefined}
        onTouchEnd={IS_MOBILE ? handleTouchEnd    : undefined}
      />

      {/* Mobile virtual controls — only mounted on touch devices */}
      {IS_MOBILE && (
        <MobileControls
          engine={engineRef.current}
          canvasRef={canvasRef}
        />
      )}
    </div>
  );
}
