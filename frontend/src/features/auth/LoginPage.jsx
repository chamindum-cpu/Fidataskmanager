import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, User, Moon, Sun, ArrowRight, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { captureClientCodeFromUrl } from '../../utils/clientCode';

export default function LoginPage() {
  const { login, branding, clientCode, fetchBranding } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [resolvedCode, setResolvedCode] = useState(() => captureClientCodeFromUrl() || clientCode || '');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const code = captureClientCodeFromUrl() || clientCode;
    if (code) {
      setResolvedCode(code);
      fetchBranding(code);
    }
  }, [clientCode]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!resolvedCode) {
      toast.error('Client Code is required in the URL (e.g. ?clientCode=FIDA).');
      return;
    }
    if (!username.trim() || !password) {
      toast.error('Please enter Username and Password.');
      return;
    }
    setLoading(true);
    try {
      await login(username.trim(), password, resolvedCode);
      toast.success(`Welcome back, ${username}!`);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 20, position: 'relative' }}>
      <button
        className="sf-icon-btn"
        onClick={toggleTheme}
        style={{ position: 'fixed', top: 20, right: 20 }}
        title="Toggle Theme"
      >
        {isDark ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      <div className="sf-card-glass" style={{ width: '100%', maxWidth: 440, padding: '36px 32px' }}>
        <div style={{ textAlign: 'center', marginBottom: 26 }}>
          <div
            style={{
              width: 68,
              height: 68,
              borderRadius: 18,
              background: '#fff',
              border: '1px solid var(--border)',
              display: 'grid',
              placeItems: 'center',
              margin: '0 auto 14px',
              boxShadow: 'var(--shadow-sm)',
              padding: 8,
            }}
          >
            <img
              src={branding?.customerLogo || '/logos/taskman-logo.svg'}
              alt="Tenant Logo"
              style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
              onError={(e) => { e.currentTarget.src = '/logos/taskman-logo.svg'; }}
            />
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 4 }}>
            {branding?.clientName || 'FIDA Task Manager'}
          </h1>
          {resolvedCode ? (
            <span className="sf-badge badge-progress" style={{ marginTop: 4 }}>
              Portal: {resolvedCode}
            </span>
          ) : (
            <div
              style={{
                marginTop: 12,
                padding: '10px 12px',
                borderRadius: 10,
                background: 'rgba(245, 158, 11, 0.14)',
                color: 'var(--amber)',
                fontSize: 12.5,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                textAlign: 'left',
              }}
            >
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>
                No client code detected. Open your portal link with <strong>?clientCode=FIDA</strong> in the URL.
              </span>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label className="sf-label">Username or Email</label>
            <div style={{ position: 'relative' }}>
              <User size={16} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--text-muted)' }} />
              <input
                className="sf-input"
                style={{ paddingLeft: 36 }}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                autoComplete="username"
                required
              />
            </div>
          </div>

          <div>
            <label className="sf-label">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--text-muted)' }} />
              <input
                className="sf-input"
                style={{ paddingLeft: 36, paddingRight: 38 }}
                type={showPw ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                style={{ position: 'absolute', right: 10, top: 9, background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="sf-btn sf-btn-primary"
            style={{ width: '100%', padding: '11px 16px', marginTop: 4 }}
            disabled={loading || !resolvedCode}
          >
            {loading ? 'Signing in...' : <>Sign In <ArrowRight size={16} /></>}
          </button>
        </form>
      </div>
    </div>
  );
}
