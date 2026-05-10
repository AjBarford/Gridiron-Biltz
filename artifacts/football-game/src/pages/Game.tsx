import { useEffect, useRef, useState, useCallback } from 'react';
import { GameEngine } from '../game/GameEngine';
import MobileControls, { isMobileDevice } from '../components/MobileControls';

export const CANVAS_W = 960;
export const CANVAS_H = 540;

export default function Game() {
  const canvasRef  = useRef<HTMLCanvasElement>(null);
  const engineRef  = useRef<GameEngine | null>(null);
  const [engineReady, setEngineReady] = useState(false);

  // Start with static detection; upgrades to true on first real touch event.
  // This handles browsers/devices where isMobileDevice() incorrectly returns false.
  const [isTouchDevice, setIsTouchDevice] = useState(isMobileDevice());

  // Swipe tracking (for team gallery + franchise screens)
  const swipeStartX = useRef(0);
  const swipeStartY = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const engine = new GameEngine(canvas, ctx);
    engineRef.current = engine;
    setEngineReady(true);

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

  // ── Coordinate helpers ──────────────────────────────────────────────────
  function canvasCoords(clientX: number, clientY: number) {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      cx: (clientX - rect.left) * (CANVAS_W / rect.width),
      cy: (clientY - rect.top)  * (CANVAS_H / rect.height),
    };
  }

  // ── Desktop mouse ───────────────────────────────────────────────────────
  function handleCanvasMouseMove(e: React.MouseEvent<HTMLCanvasElement>) {
    const { cx, cy } = canvasCoords(e.clientX, e.clientY);
    engineRef.current?.onMouseMove(cx, cy);
  }
  function handleCanvasMouseDown(e: React.MouseEvent<HTMLCanvasElement>) {
    const { cx, cy } = canvasCoords(e.clientX, e.clientY);
    engineRef.current?.onMouseDown(cx, cy, e.button);
  }
  function handleCanvasMouseUp(e: React.MouseEvent<HTMLCanvasElement>) {
    const { cx, cy } = canvasCoords(e.clientX, e.clientY);
    engineRef.current?.onMouseUp(cx, cy, e.button);
  }

  // ── Touch — always registered; upgrades isTouchDevice on first fire ─────
  function coordsFromTouch(t: React.Touch) {
    return canvasCoords(t.clientX, t.clientY);
  }

  const handleTouchStart = useCallback((e: React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    // Auto-upgrade: if device wasn't detected at load time, flip now
    setIsTouchDevice(true);
    const engine = engineRef.current; if (!engine) return;
    const t = e.changedTouches[0];
    swipeStartX.current = t.clientX;
    swipeStartY.current = t.clientY;
    const { cx, cy } = coordsFromTouch(t);
    if (!engine.tryTapPlayer(cx, cy)) engine.onMouseDown(cx, cy, 0);
    engine.onMouseMove(cx, cy);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const engine = engineRef.current; if (!engine) return;
    const { cx, cy } = coordsFromTouch(e.changedTouches[0]);
    engine.onMouseMove(cx, cy);
  }, []);

  const handleTouchEnd = useCallback((e: React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const engine = engineRef.current; if (!engine) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - swipeStartX.current;
    const dy = t.clientY - swipeStartY.current;
    // Horizontal swipe threshold: 40px, must be more horizontal than vertical
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      engine.onSwipeHorizontal(dx);
      return; // swipe consumed — don't also fire a click
    }
    const { cx, cy } = coordsFromTouch(t);
    engine.onMouseUp(cx, cy, 0);
  }, []);

  // ── Canvas CSS — fills 95% of viewport, maintains 16:9 ratio ───────────
  const canvasStyle: React.CSSProperties = {
    // min() picks the smaller of the two so the canvas fits both dimensions
    width: 'min(95vw, calc(95vh * 960 / 540))',
    height: 'min(95vh, calc(95vw * 540 / 960))',
    display: 'block',
    cursor: 'crosshair',
    // crisp rendering for pixel art / canvas
    imageRendering: 'pixelated',
  };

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
        style={canvasStyle}
        onMouseMove={handleCanvasMouseMove}
        onMouseDown={handleCanvasMouseDown}
        onMouseUp={handleCanvasMouseUp}
        onContextMenu={(e) => e.preventDefault()}
        // Touch handlers always registered — they only fire on real touch devices
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      />

      {engineReady && (
        <MobileControls
          engine={engineRef.current}
          canvasRef={canvasRef}
          isTouchDevice={isTouchDevice}
        />
      )}
    </div>
  );
}
