import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@workspace/replit-auth-web';
import Game from './pages/Game';

// ── Types ────────────────────────────────────────────────────────────────
type AuthScreen = 'main' | 'create_account' | 'local_login' | 'credential_summary' | 'leaderboard';

interface LeaderboardEntry {
  id: number;
  displayName: string;
  gameMode: string;
  teamAbbr: string | null;
  score: number;
  pointsScored: number;
  pointsAllowed: number;
  yardsGained: number;
  touchdowns: number;
  createdAt: string;
}

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, '') || '';

// ── Styles (shared palette) ──────────────────────────────────────────────
const S = {
  page: {
    width: '100vw', height: '100vh', background: '#0a0a0a',
    display: 'flex', flexDirection: 'column' as const, alignItems: 'center',
    justifyContent: 'center', gap: 14, fontFamily: 'monospace',
  },
  logo: {
    fontSize: 44, fontWeight: 900, color: '#ffd700',
    textShadow: '0 0 30px #ffd70088', letterSpacing: 4, marginBottom: 4,
  },
  sub: { color: '#666', fontSize: 12, letterSpacing: 2, marginBottom: 10 },
  btn: (variant: 'primary' | 'secondary' | 'outline' | 'danger' = 'primary') => ({
    padding: '12px 32px', fontSize: 15, fontWeight: 700, border: 'none',
    borderRadius: 8, cursor: 'pointer', letterSpacing: 1,
    fontFamily: 'monospace', width: 300, transition: 'opacity 0.15s',
    ...(variant === 'primary' ? {
      background: 'linear-gradient(135deg, #ffd700, #ff8c00)',
      color: '#000', boxShadow: '0 4px 20px #ffd70044',
    } : variant === 'secondary' ? {
      background: '#1e1e1e', color: '#fff', border: '1px solid #333',
    } : variant === 'outline' ? {
      background: 'transparent', color: '#888', border: '1px solid #333',
    } : {
      background: '#c0392b', color: '#fff',
    }),
  }),
  input: {
    width: 296, padding: '11px 12px', fontSize: 15, fontFamily: 'monospace',
    background: '#111', color: '#fff', border: '1px solid #333',
    borderRadius: 6, outline: 'none', boxSizing: 'border-box' as const,
  },
  label: { color: '#aaa', fontSize: 12, letterSpacing: 1, alignSelf: 'flex-start' as const, marginLeft: 2 },
  error: {
    background: '#1a0505', border: '1px solid #c0392b', color: '#e74c3c',
    borderRadius: 6, padding: '8px 12px', fontSize: 12, width: 300,
    boxSizing: 'border-box' as const, textAlign: 'center' as const,
  },
  card: {
    background: '#111', border: '1px solid #2a2a2a', borderRadius: 12,
    padding: '24px 24px', width: 340, display: 'flex', flexDirection: 'column' as const,
    gap: 12, boxShadow: '0 8px 40px #0008',
  },
  divider: { color: '#333', fontSize: 11, letterSpacing: 2, marginTop: 4 },
};

// ── Leaderboard modal ────────────────────────────────────────────────────
function LeaderboardModal({ onClose }: { onClose: () => void }) {
  const [mode, setMode] = useState<'play_now' | 'franchise' | 'career'>('play_now');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const loadLeaderboard = useCallback(async (m: string) => {
    setLoading(true);
    try {
      const r = await fetch(`${BASE}/api/leaderboard?mode=${m}&limit=25`);
      if (r.ok) {
        const data = await r.json();
        setEntries(data.entries || []);
      }
    } catch { /* silent */ }
    setLoading(false);
  }, []);

  useEffect(() => { loadLeaderboard(mode); }, [mode, loadLeaderboard]);

  const medals = ['🥇', '🥈', '🥉'];
  const modeLabel = { play_now: 'QUICK PLAY', franchise: 'FRANCHISE', career: 'CAREER' };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: '#000c', zIndex: 1000,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: 'monospace',
    }}>
      <div style={{
        background: '#0f0f0f', border: '1px solid #2a2a2a', borderRadius: 16,
        width: 480, maxHeight: '80vh', display: 'flex', flexDirection: 'column',
        overflow: 'hidden', boxShadow: '0 20px 80px #000a',
      }}>
        {/* Header */}
        <div style={{ padding: '18px 24px 14px', borderBottom: '1px solid #1a1a1a', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: 20, fontWeight: 900, color: '#ffd700', letterSpacing: 2 }}>🏆 LEADERBOARD</div>
            <div style={{ fontSize: 11, color: '#555', letterSpacing: 1, marginTop: 2 }}>TOP PERFORMANCES</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: '1px solid #333', color: '#888', borderRadius: 6, padding: '4px 10px', cursor: 'pointer', fontFamily: 'monospace', fontSize: 13 }}>✕ CLOSE</button>
        </div>

        {/* Mode tabs */}
        <div style={{ display: 'flex', borderBottom: '1px solid #1a1a1a' }}>
          {(['play_now', 'franchise', 'career'] as const).map(m => (
            <button
              key={m}
              onClick={() => setMode(m)}
              style={{
                flex: 1, padding: '10px 4px', background: 'none', border: 'none',
                color: mode === m ? '#ffd700' : '#555', cursor: 'pointer',
                fontFamily: 'monospace', fontSize: 11, fontWeight: 700,
                letterSpacing: 1, borderBottom: mode === m ? '2px solid #ffd700' : '2px solid transparent',
              }}
            >
              {modeLabel[m]}
            </button>
          ))}
        </div>

        {/* Entries */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '12px 0' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 32, color: '#555', fontSize: 13 }}>Loading…</div>
          ) : entries.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 32, color: '#444', fontSize: 13 }}>
              No scores yet. Be the first! 🏈
            </div>
          ) : (
            entries.map((e, i) => (
              <div key={e.id} style={{
                display: 'flex', alignItems: 'center', padding: '10px 24px',
                borderBottom: '1px solid #151515',
                background: i < 3 ? `rgba(255, 215, 0, ${0.03 - i * 0.01})` : 'transparent',
              }}>
                <div style={{ width: 28, color: i < 3 ? '#ffd700' : '#555', fontSize: i < 3 ? 16 : 13, textAlign: 'center' }}>
                  {i < 3 ? medals[i] : `${i + 1}`}
                </div>
                <div style={{ flex: 1, marginLeft: 12 }}>
                  <div style={{ color: '#fff', fontSize: 14, fontWeight: 700 }}>{e.displayName}</div>
                  <div style={{ color: '#555', fontSize: 11, marginTop: 2 }}>
                    {e.teamAbbr && <span style={{ color: '#ffd700', marginRight: 8 }}>{e.teamAbbr}</span>}
                    {e.touchdowns} TD · {e.yardsGained} YDS
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ color: '#ffd700', fontSize: 16, fontWeight: 900 }}>{e.pointsScored}</div>
                  <div style={{ color: '#555', fontSize: 10 }}>pts</div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// ── Credential summary (shown once after registration) ───────────────────
function CredentialSummary({ username, password, onDone }: { username: string; password: string; onDone: () => void }) {
  return (
    <div style={S.page}>
      <div style={{ ...S.card, width: 360, gap: 16 }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 32, marginBottom: 6 }}>📸</div>
          <div style={{ color: '#ffd700', fontSize: 16, fontWeight: 900, letterSpacing: 2, marginBottom: 4 }}>SAVE YOUR CREDENTIALS</div>
          <div style={{ color: '#777', fontSize: 12, lineHeight: 1.6 }}>
            Take a screenshot — this is the only time your password will be shown. You'll need it to log back in.
          </div>
        </div>

        <div style={{ background: '#0a0a0a', border: '1px solid #333', borderRadius: 8, padding: '14px 16px' }}>
          <div style={{ marginBottom: 10 }}>
            <div style={{ color: '#666', fontSize: 11, letterSpacing: 1, marginBottom: 4 }}>USERNAME</div>
            <div style={{ color: '#fff', fontSize: 18, fontWeight: 700, letterSpacing: 2 }}>{username}</div>
          </div>
          <div>
            <div style={{ color: '#666', fontSize: 11, letterSpacing: 1, marginBottom: 4 }}>PASSWORD</div>
            <div style={{ color: '#fff', fontSize: 18, fontWeight: 700, letterSpacing: 2 }}>{password}</div>
          </div>
        </div>

        <div style={{ background: '#1a0e00', border: '1px solid #7d4000', borderRadius: 6, padding: '8px 12px', fontSize: 11, color: '#cc8800', lineHeight: 1.5 }}>
          ⚠️ This password cannot be recovered if lost. Write it down or take a screenshot before continuing.
        </div>

        <button
          onClick={onDone}
          style={{ ...S.btn('primary'), width: '100%' }}
        >
          ✓ I'VE SAVED IT — PLAY!
        </button>
      </div>
    </div>
  );
}

// ── Create Account form ──────────────────────────────────────────────────
function CreateAccountForm({ onSuccess, onBack }: { onSuccess: (u: string, p: string) => void; onBack: () => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    setLoading(true);
    try {
      const r = await fetch(`${BASE}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await r.json();
      if (!r.ok) {
        setError(data.message || 'Registration failed. Try a different username.');
      } else {
        onSuccess(username, password);
      }
    } catch {
      setError('Network error. Please try again.');
    }
    setLoading(false);
  }

  return (
    <div style={S.page}>
      <div style={{ textAlign: 'center', marginBottom: 4 }}>
        <div style={S.logo}>🏈 GRIDIRON BLITZ</div>
        <div style={S.sub}>CREATE YOUR ACCOUNT</div>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, width: 300 }}>
          <label style={S.label}>USERNAME</label>
          <input
            style={S.input}
            placeholder="3–30 letters, numbers, underscores"
            value={username}
            onChange={e => setUsername(e.target.value)}
            maxLength={30}
            autoCapitalize="none"
            autoComplete="username"
            required
          />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, width: 300 }}>
          <label style={S.label}>PASSWORD</label>
          <input
            type="password"
            style={S.input}
            placeholder="At least 6 characters"
            value={password}
            onChange={e => setPassword(e.target.value)}
            autoComplete="new-password"
            required
          />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, width: 300 }}>
          <label style={S.label}>CONFIRM PASSWORD</label>
          <input
            type="password"
            style={S.input}
            placeholder="Repeat your password"
            value={confirm}
            onChange={e => setConfirm(e.target.value)}
            autoComplete="new-password"
            required
          />
        </div>

        {error && <div style={S.error}>{error}</div>}

        <button type="submit" disabled={loading} style={{ ...S.btn('primary'), marginTop: 4, opacity: loading ? 0.7 : 1 }}>
          {loading ? 'CREATING ACCOUNT…' : 'CREATE ACCOUNT'}
        </button>
        <button type="button" onClick={onBack} style={S.btn('outline')}>← BACK</button>
      </form>
    </div>
  );
}

// ── Local Login form ─────────────────────────────────────────────────────
function LocalLoginForm({ onSuccess, onBack }: { onSuccess: () => void; onBack: () => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const r = await fetch(`${BASE}/api/auth/login-local`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await r.json();
      if (!r.ok) {
        setError(data.message || 'Invalid username or password.');
      } else {
        onSuccess();
      }
    } catch {
      setError('Network error. Please try again.');
    }
    setLoading(false);
  }

  return (
    <div style={S.page}>
      <div style={{ textAlign: 'center', marginBottom: 4 }}>
        <div style={S.logo}>🏈 GRIDIRON BLITZ</div>
        <div style={S.sub}>LOG IN WITH USERNAME</div>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, width: 300 }}>
          <label style={S.label}>USERNAME</label>
          <input
            style={S.input}
            placeholder="Your username"
            value={username}
            onChange={e => setUsername(e.target.value)}
            autoCapitalize="none"
            autoComplete="username"
            required
          />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, width: 300 }}>
          <label style={S.label}>PASSWORD</label>
          <input
            type="password"
            style={S.input}
            placeholder="Your password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </div>

        {error && <div style={S.error}>{error}</div>}

        <button type="submit" disabled={loading} style={{ ...S.btn('primary'), marginTop: 4, opacity: loading ? 0.7 : 1 }}>
          {loading ? 'LOGGING IN…' : 'LOG IN'}
        </button>
        <button type="button" onClick={onBack} style={S.btn('outline')}>← BACK</button>
      </form>
    </div>
  );
}

// ── Main landing screen ──────────────────────────────────────────────────
function LandingScreen({
  onReplitLogin,
  onCreateAccount,
  onLocalLogin,
  onGuest,
}: {
  onReplitLogin: () => void;
  onCreateAccount: () => void;
  onLocalLogin: () => void;
  onGuest: () => void;
}) {
  return (
    <div style={S.page}>
      <div style={{ textAlign: 'center', marginBottom: 8 }}>
        <div style={S.logo}>🏈 GRIDIRON BLITZ</div>
        <div style={{ color: '#555', fontSize: 12, letterSpacing: 2 }}>32 TEAMS · FRANCHISE · CAREER</div>
      </div>

      {/* Replit seamless login */}
      <button onClick={onReplitLogin} style={S.btn('primary')}>
        ⚡ SIGN IN WITH REPLIT
      </button>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, width: 300 }}>
        <div style={{ flex: 1, height: 1, background: '#222' }} />
        <span style={S.divider}>OR</span>
        <div style={{ flex: 1, height: 1, background: '#222' }} />
      </div>

      <button onClick={onCreateAccount} style={S.btn('secondary')}>
        ✏️ CREATE ACCOUNT
      </button>
      <button onClick={onLocalLogin} style={{ ...S.btn('outline'), fontSize: 13 }}>
        🔑 LOG IN WITH USERNAME
      </button>

      <button
        onClick={onGuest}
        style={{ ...S.btn('outline'), marginTop: 4, fontSize: 13, color: '#555', borderColor: '#222' }}
      >
        PLAY AS GUEST
      </button>
      <div style={{ color: '#444', fontSize: 11, marginTop: 2, textAlign: 'center', maxWidth: 280, lineHeight: 1.5 }}>
        Guest play doesn't save progress or leaderboard scores.
      </div>
    </div>
  );
}

// ── Root App ─────────────────────────────────────────────────────────────
export default function App() {
  const { isLoading, isAuthenticated, user, login, logout } = useAuth();
  const [screen, setScreen] = useState<AuthScreen>('main');
  const [isGuest, setIsGuest] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  // Tracks local-auth session state (register/login-local create a session cookie
  // that useAuth will pick up on next refresh; localAuthDone triggers that refresh).
  const [localAuthDone, setLocalAuthDone] = useState(false);
  const [credSummary, setCredSummary] = useState<{ username: string; password: string } | null>(null);

  // After a local login/register the cookie is set — reload to let the auth hook pick it up.
  useEffect(() => {
    if (localAuthDone) {
      window.location.reload();
    }
  }, [localAuthDone]);

  if (isLoading) {
    return (
      <div style={{ width: '100vw', height: '100vh', background: '#0a0a0a', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontFamily: 'monospace', fontSize: 18 }}>
        Loading…
      </div>
    );
  }

  // ── Credential summary (shown right after registration) ──────────────
  if (credSummary) {
    return (
      <CredentialSummary
        username={credSummary.username}
        password={credSummary.password}
        onDone={() => {
          setCredSummary(null);
          setLocalAuthDone(true);
        }}
      />
    );
  }

  // ── Create Account screen ────────────────────────────────────────────
  if (screen === 'create_account') {
    return (
      <CreateAccountForm
        onSuccess={(u, p) => {
          setCredSummary({ username: u, password: p });
          setScreen('main');
        }}
        onBack={() => setScreen('main')}
      />
    );
  }

  // ── Local login screen ───────────────────────────────────────────────
  if (screen === 'local_login') {
    return (
      <LocalLoginForm
        onSuccess={() => { setScreen('main'); setLocalAuthDone(true); }}
        onBack={() => setScreen('main')}
      />
    );
  }

  // ── Landing (not yet signed in, not guest) ───────────────────────────
  if (!isAuthenticated && !isGuest) {
    return (
      <LandingScreen
        onReplitLogin={login}
        onCreateAccount={() => setScreen('create_account')}
        onLocalLogin={() => setScreen('local_login')}
        onGuest={() => setIsGuest(true)}
      />
    );
  }

  // ── In-game ──────────────────────────────────────────────────────────
  return (
    <>
      {/* Floating leaderboard button (only when authenticated) */}
      {isAuthenticated && (
        <button
          onClick={() => setShowLeaderboard(true)}
          style={{
            position: 'fixed', top: 10, right: 10, zIndex: 500,
            background: '#111', border: '1px solid #333', color: '#ffd700',
            borderRadius: 8, padding: '6px 12px', cursor: 'pointer',
            fontFamily: 'monospace', fontSize: 13, fontWeight: 700,
            boxShadow: '0 2px 12px #0006',
          }}
          title="Leaderboard"
        >
          🏆
        </button>
      )}

      {showLeaderboard && <LeaderboardModal onClose={() => setShowLeaderboard(false)} />}

      <Game
        user={user ?? null}
        isGuest={isGuest}
        isAuthenticated={isAuthenticated}
        onSignOut={() => {
          if (isGuest) {
            setIsGuest(false);
          } else {
            logout();
          }
        }}
      />
    </>
  );
}
