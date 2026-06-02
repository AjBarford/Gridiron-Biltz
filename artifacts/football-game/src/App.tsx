import { useAuth } from '@workspace/replit-auth-web';
import Game from './pages/Game';

export default function App() {
  const { isLoading, isAuthenticated, login } = useAuth();

  if (isLoading) {
    return (
      <div style={{
        width: '100vw', height: '100vh', background: '#0a0a0a',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: '#fff', fontFamily: 'monospace', fontSize: 18
      }}>
        Loading…
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div style={{
        width: '100vw', height: '100vh', background: '#0a0a0a',
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', gap: 24, fontFamily: 'monospace'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            fontSize: 48, fontWeight: 900, color: '#ffd700',
            textShadow: '0 0 30px #ffd70088', letterSpacing: 4,
            marginBottom: 8
          }}>
            🏈 GRIDIRON BLITZ
          </div>
          <div style={{ color: '#888', fontSize: 14, letterSpacing: 2 }}>
            32 TEAMS · FRANCHISE MODE · CAREER MODE
          </div>
        </div>
        <button
          onClick={login}
          style={{
            padding: '14px 40px', fontSize: 18, fontWeight: 700,
            background: 'linear-gradient(135deg, #ffd700, #ff8c00)',
            color: '#000', border: 'none', borderRadius: 8,
            cursor: 'pointer', letterSpacing: 1,
            boxShadow: '0 4px 20px #ffd70055',
            fontFamily: 'monospace'
          }}
        >
          LOG IN TO PLAY
        </button>
      </div>
    );
  }

  return <Game />;
}
