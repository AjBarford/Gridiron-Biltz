import { useEffect, useRef, useState, useCallback } from 'react';
import { GameEngine } from '../game/GameEngine';
import { EngineV2 } from '../game/v2';
import MobileControls from '../components/MobileControls';
import { isMobileDevice } from '../utils/deviceDetect';

/** Trigger a browser file-download without navigating away. */
function triggerDownload(content: string, filename: string) {
  const blob = new Blob([content], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const CANVAS_W = 960;
export const CANVAS_H = 540;

/**
 * Boot-time check for the v2 engine flag. Read from URL param `?v2=1`
 * or localStorage key `gridiron_use_v2_engine=1`. We can't read the
 * `sliders.useV2Engine` GameEngine field at boot because GameEngine
 * itself is what we'd be replacing. Once a settings UI ships, this
 * helper can be deleted in favor of a persisted slider value.
 */
function shouldUseV2Engine(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.get('v2') === '1') return true;
    if (window.localStorage.getItem('gridiron_use_v2_engine') === '1') return true;
  } catch { /* SSR / private mode — fall through */ }
  return false;
}

interface GameProps {
  user?: { firstName?: string | null; lastName?: string | null; username?: string | null } | null;
  isGuest?: boolean;
  isAuthenticated?: boolean;
  onSignOut?: () => void;
}

export default function Game({ user, isGuest = false, isAuthenticated = false, onSignOut }: GameProps) {
  const canvasRef   = useRef<HTMLCanvasElement>(null);
  const engineRef   = useRef<GameEngine | null>(null);
  const inputRef    = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastFieldId  = useRef<string>('');
  const [engineReady, setEngineReady] = useState(false);

  // Start with static detection; upgrades to true on first real touch event.
  // This handles browsers/devices where isMobileDevice() incorrectly returns false.
  const [isTouchDevice, setIsTouchDevice] = useState(isMobileDevice());

  // Swipe tracking (for team gallery + franchise screens)
  const swipeStartX = useRef(0);
  const swipeStartY = useRef(0);

  // Sync hidden HTML input with engine's active text field.
  // Called after every render frame AND after every user gesture so iOS
  // can pop the native virtual keyboard within the gesture window.
  //
  // Defensive re-focus: if the engine has an active field but the hidden
  // input isn't the document's active element (e.g. focus was stolen by a
  // canvas tap, page click, or another widget), we re-focus it. This keeps
  // PC physical keyboard input flowing into the focused field even when
  // AUTO mode hides the on-screen keyboard.
  const syncTextField = useCallback(() => {
    const engine = engineRef.current;
    const input = inputRef.current;
    if (!engine || !input) return;
    const af = engine.getActiveTextField();
    if (af) {
      if (input.maxLength !== af.max) input.maxLength = af.max;
      if (input.value !== af.value) input.value = af.value;
      const fieldChanged = lastFieldId.current !== af.id;
      const lostFocus = document.activeElement !== input;
      if (fieldChanged || lostFocus) {
        lastFieldId.current = af.id;
        // Focus must happen inside a user gesture for iOS to show the keyboard.
        try { input.focus({ preventScroll: true }); } catch { input.focus(); }
      }
    } else if (lastFieldId.current !== '') {
      lastFieldId.current = '';
      input.blur();
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // ── v2 engine branch — parallel build, opt-in at boot ────────────────
    // When `?v2=1` or localStorage flag is set, mount the new modular
    // engine instead of the legacy one. v2 owns its own RAF loop and
    // input listeners; we don't touch text-input/mobile-controls plumbing
    // because those are legacy-only until we port them.
    if (shouldUseV2Engine()) {
      const v2 = new EngineV2({ canvas });
      v2.start();
      // We deliberately don't set `engineRef` (it's typed for legacy
      // GameEngine) or `setEngineReady(true)` so MobileControls and
      // text-input sync stay dormant — they'd misbehave against v2's
      // empty entity world.
      // eslint-disable-next-line no-console
      console.info('[Gridiron] v2 engine active. Set ?v2=0 or remove gridiron_use_v2_engine to return to legacy.');
      return () => { v2.stop(); };
    }

    // ── Legacy engine (default) ──────────────────────────────────────────
    const engine = new GameEngine(canvas, ctx);
    engineRef.current = engine;
    setEngineReady(true);

    // Inject auth state — bypass the game's built-in landing screen.
    const displayName = isGuest
      ? 'GUEST'
      : (user?.firstName?.toUpperCase() ?? 'COACH');
    engine.skipToMainMenu(displayName, isGuest);

    // Detect hardware keyboard on first real alphanumeric/typing keydown
    // (ignore modifier-only / volume keys from mobile peripherals).
    const onFirstKey = (e: KeyboardEvent) => {
      if (!e.isTrusted) return;
      const k = e.key;
      const isTyping = k.length === 1 || k === 'Tab' || k === 'Enter' || k === 'Backspace' || k === 'Escape';
      if (isTyping) engine.setHasHardwareKeyboard(true);
    };
    window.addEventListener('keydown', onFirstKey);

    let animId: number;
    let lastTime = 0;
    function loop(time: number) {
      const dt = Math.min((time - lastTime) / 1000, 0.05);
      lastTime = time;
      engine.update(dt);
      engine.render();
      syncTextField();

      // When the engine navigates back to 'landing', the user clicked
      // "← SIGN OUT" or "← BACK TO LOGIN" — bubble up to React.
      if (engine.getPhase() === 'landing' && onSignOut) {
        onSignOut();
        return;
      }

      // Poll for pending export / import request from the engine
      const pending = engine.getPendingExport();
      if (pending) {
        engine.clearPendingExport();
        if (pending === '__IMPORT_REQUEST__') {
          fileInputRef.current?.click();
        } else {
          const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
          triggerDownload(pending, `gridiron_roster_${ts}.json`);
        }
      }

      animId = requestAnimationFrame(loop);
    }
    animId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('keydown', onFirstKey);
      engine.destroy();
    };
  }, [syncTextField]);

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
    // Sync hidden input focus immediately within the click gesture so
    // iOS / Android pop their native keyboard.
    syncTextField();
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
    // When the QB is dropping back and user is on offense, a canvas tap should
    // AIM a pass at that location — not switch control to a nearby receiver.
    // getCanPass() is true only when QB is carrier in live/pass_mode with user
    // possession, so run plays (RB carrying) still use tryTapPlayer normally.
    if (engine.getCanPass()) {
      engine.injectPassDown(cx, cy);
    } else {
      if (!engine.tryTapPlayer(cx, cy)) engine.onMouseDown(cx, cy, 0);
    }
    engine.onMouseMove(cx, cy);
    syncTextField();
  }, [syncTextField]);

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
    // Horizontal swipe: threshold 40px, clearly more horizontal than vertical
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      engine.onSwipeHorizontal(dx);
      return; // swipe consumed — don't also fire a click
    }
    // Vertical swipe: threshold 40px, clearly more vertical than horizontal
    if (Math.abs(dy) > 40 && Math.abs(dy) > Math.abs(dx) * 1.4) {
      engine.onSwipeVertical(dy);
      return;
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
        onWheel={(e) => { e.preventDefault(); engineRef.current?.onWheelScroll(e.deltaY); }}
        // Touch handlers always registered — they only fire on real touch devices
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      />

      {/* Hidden file input — used for roster JSON import */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        style={{ display: 'none' }}
        onChange={(e) => {
          const file = e.currentTarget.files?.[0];
          if (!file || !engineRef.current) return;
          const reader = new FileReader();
          reader.onload = (ev) => {
            const text = ev.target?.result;
            if (typeof text === 'string') engineRef.current?.receiveImportedJSON(text);
          };
          reader.readAsText(file);
          // Reset so the same file can be picked again
          e.currentTarget.value = '';
        }}
      />

      {/* Hidden text input — bridges native virtual keyboards to the canvas.
          Always mounted so engine can focus it within a user gesture. */}
      <input
        ref={inputRef}
        type="text"
        inputMode="text"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="words"
        spellCheck={false}
        aria-label="Player name input"
        onInput={(e) => engineRef.current?.setActiveTextFieldText(e.currentTarget.value)}
        // NOTE: Do NOT clear the engine's active field on blur. The hidden input
        // can lose focus when the user taps the canvas to switch fields (mobile
        // browsers blur inputs whenever the user taps outside them, even with
        // pointer-events:none). If we cleared activeTextField here, the field
        // we just clicked would be unfocused immediately, making it impossible
        // to switch between First/Last/Nickname/Pronunciation.
        // Engine drives focus state — syncTextField() will re-focus the input
        // on the next frame whenever activeTextField is set.
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '40%',
          height: '32px',
          opacity: 0,
          pointerEvents: 'none',
          fontSize: '16px',  // prevent iOS auto-zoom on focus
          border: 0,
          padding: 0,
          background: 'transparent',
          color: 'transparent',
          caretColor: 'transparent',
        }}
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
