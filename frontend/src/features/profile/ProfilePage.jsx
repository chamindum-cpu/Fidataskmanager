import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Lock,
  Moon,
  Sun,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Activity,
  LogOut,
  Mail,
  Building2,
  KeyRound,
  ArrowRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { apiClient } from '../../api/axiosClient';

export default function ProfilePage() {
  const { user, clientCode, branding, permissions, isAdmin, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const { data: mySubtasks = [] } = useQuery({
    queryKey: ['profile-my-subtasks'],
    queryFn: async () => {
      try {
        return (await apiClient.get('/subtasks/my')).data;
      } catch {
        return [];
      }
    },
  });

  const stats = useMemo(() => {
    const now = new Date();
    const total = mySubtasks.length;
    const completed = mySubtasks.filter((s) => s.isComplete || s.completionPercentage === 100).length;
    const active = total - completed;
    const overdue = mySubtasks.filter((s) => !s.isComplete && s.completionPercentage < 100 && new Date(s.endDate) < now).length;
    const avgPct = total
      ? Math.round(mySubtasks.reduce((acc, s) => acc + (s.completionPercentage || 0), 0) / total)
      : 0;
    return { total, completed, active, overdue, avgPct };
  }, [mySubtasks]);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('New password and confirmation do not match.');
      return;
    }
    setSaving(true);
    try {
      await apiClient.post('/auth/change-password', { currentPassword, newPassword });
      toast.success('Password changed. Please sign in again.');
      await logout();
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Password update failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/login');
  };

  const initials = (user?.fullName || user?.username || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <div style={{ maxWidth: 980, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Hero Profile Card with FIDA 4-Color Rainbow Top Stripe */}
      <div className="sf-card" style={{ overflow: 'hidden' }}>
        <div
          style={{
            height: 6,
            background: 'linear-gradient(90deg, #71BD43 0%, #18A5DD 35%, #F5C518 70%, #E34422 100%)',
          }}
        />
        <div
          style={{
            padding: 24,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 18,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, minWidth: 0 }}>
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: 20,
                background: 'linear-gradient(135deg, #71BD43 0%, #18A5DD 100%)',
                color: '#fff',
                display: 'grid',
                placeItems: 'center',
                fontSize: 26,
                fontWeight: 800,
                boxShadow: '0 10px 24px rgba(24, 165, 221, 0.25)',
                flexShrink: 0,
              }}
            >
              {initials}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <h1 style={{ fontSize: 22, fontWeight: 800 }}>{user?.fullName || user?.username}</h1>
                <span className={`sf-badge ${isAdmin ? 'badge-done' : 'badge-progress'}`}>
                  <ShieldCheck size={12} /> {user?.roleName}
                </span>
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  flexWrap: 'wrap',
                  marginTop: 6,
                  fontSize: 12.5,
                  color: 'var(--text-muted)',
                }}
              >
                <span>@{user?.username}</span>
                {user?.email && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Mail size={13} /> {user.email}
                  </span>
                )}
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Building2 size={13} /> {branding?.clientName || 'Portal'}: <strong>{clientCode}</strong>
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="sf-btn sf-btn-secondary sf-btn-sm" onClick={toggleTheme}>
              {isDark ? <><Sun size={15} /> Light Mode</> : <><Moon size={15} /> Dark Mode</>}
            </button>
            <button type="button" className="sf-btn sf-btn-danger sf-btn-sm" onClick={handleSignOut}>
              <LogOut size={15} /> Sign Out
            </button>
          </div>
        </div>
      </div>

      {/* Personal Productivity Snapshot */}
      <div className="kpi-grid">
        <div className="sf-card kpi-card">
          <div>
            <div className="kpi-label">Active Tasks</div>
            <div className="kpi-value" style={{ color: '#18A5DD' }}>{stats.active}</div>
            <div className="kpi-sub">Assigned &amp; in progress</div>
          </div>
          <div className="kpi-icon" style={{ background: 'rgba(24,165,221,0.14)', color: '#18A5DD' }}>
            <Clock size={22} />
          </div>
        </div>

        <div className="sf-card kpi-card">
          <div>
            <div className="kpi-label">Completed Tasks</div>
            <div className="kpi-value" style={{ color: '#71BD43' }}>{stats.completed}</div>
            <div className="kpi-sub">Out of {stats.total} assigned</div>
          </div>
          <div className="kpi-icon" style={{ background: 'rgba(113,189,67,0.14)', color: '#71BD43' }}>
            <CheckCircle2 size={22} />
          </div>
        </div>

        <div className="sf-card kpi-card">
          <div>
            <div className="kpi-label">Overdue Tasks</div>
            <div className="kpi-value" style={{ color: stats.overdue > 0 ? '#E34422' : '#71BD43' }}>{stats.overdue}</div>
            <div className="kpi-sub">{stats.overdue > 0 ? 'Needs immediate attention' : 'All deadlines on track'}</div>
          </div>
          <div className="kpi-icon" style={{ background: 'rgba(227,68,34,0.12)', color: '#E34422' }}>
            <AlertTriangle size={22} />
          </div>
        </div>

        <div className="sf-card kpi-card">
          <div>
            <div className="kpi-label">Average Progress</div>
            <div className="kpi-value">{stats.avgPct}%</div>
            <div className="kpi-sub">Across assigned subtasks</div>
          </div>
          <div className="kpi-icon" style={{ background: 'rgba(245,197,24,0.16)', color: '#D97706' }}>
            <Activity size={22} />
          </div>
        </div>
      </div>

      {/* Two-Column Bottom Grid: Security + Effective RBAC Permissions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: 18, alignItems: 'start' }}>
        {/* Change Password */}
        <div className="sf-card" style={{ padding: 22 }}>
          <h3 style={{ fontSize: 15.5, fontWeight: 800, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Lock size={16} color="#71BD43" /> Account Security
          </h3>
          <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 16 }}>
            Update your password regularly. Changing your password will sign out active sessions.
          </p>

          <form onSubmit={handlePasswordChange} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label className="sf-label">Current Password</label>
              <input
                type="password"
                className="sf-input"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="sf-label">New Password (min 8 chars)</label>
              <input
                type="password"
                className="sf-input"
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="sf-label">Confirm New Password</label>
              <input
                type="password"
                className="sf-input"
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
              <button type="submit" className="sf-btn sf-btn-primary" disabled={saving}>
                {saving ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>

        {/* My Role & Effective Permissions */}
        <div className="sf-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div>
              <h3 style={{ fontSize: 15.5, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
                <KeyRound size={16} color="#18A5DD" /> My Access &amp; User Rights
              </h3>
              <p style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                Effective permissions granted to your <strong>{user?.roleName}</strong> profile
              </p>
            </div>
            {isAdmin && (
              <button
                type="button"
                className="sf-btn sf-btn-secondary sf-btn-sm"
                onClick={() => navigate('/admin?tab=rights')}
              >
                Manage Rights <ArrowRight size={13} />
              </button>
            )}
          </div>

          {user?.roleName === 'SuperAdmin' ? (
            <div
              style={{
                padding: 14,
                borderRadius: 12,
                background: 'rgba(113,189,67,0.12)',
                border: '1px solid rgba(113,189,67,0.35)',
                fontSize: 13,
                fontWeight: 600,
                color: '#4E8F28',
              }}
            >
              SuperAdmin — Full unrestricted access across all workspace modules, RBAC matrices, and tenant controls.
            </div>
          ) : permissions.length === 0 ? (
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              Standard authenticated workspace access. Contact an Admin to request additional permissions.
            </div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, maxHeight: 240, overflowY: 'auto' }}>
              {permissions.map((perm) => (
                <span
                  key={perm}
                  style={{
                    fontSize: 11.5,
                    fontWeight: 600,
                    padding: '4px 10px',
                    borderRadius: 999,
                    background: 'var(--bg-disabled)',
                    border: '1px solid var(--border)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {perm}
                </span>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Quick Workspace Jump</span>
            <button type="button" className="sf-btn sf-btn-ghost sf-btn-sm" onClick={() => navigate('/my-tasks')}>
              View My Tasks <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
