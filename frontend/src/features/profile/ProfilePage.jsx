import { useState } from 'react';
import { Lock, Moon, Sun } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { apiClient } from '../../api/axiosClient';

export default function ProfilePage() {
  const { user, clientCode, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiClient.post('/auth/change-password', { currentPassword, newPassword });
      toast.success('Password changed. Please sign in again.');
      await logout();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Password update failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: 680, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="sf-card-glass" style={{ padding: 24, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 60, height: 60, borderRadius: 18, background: 'linear-gradient(135deg, var(--blue), var(--indigo))', color: '#fff', display: 'grid', placeItems: 'center', fontSize: 24, fontWeight: 800 }}>
            {(user?.fullName || user?.username || 'U')[0].toUpperCase()}
          </div>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800 }}>{user?.fullName || user?.username}</h1>
            <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>@{user?.username} · Tenant: <strong>{clientCode}</strong></div>
            <span className="sf-badge badge-progress" style={{ marginTop: 6 }}>{user?.roleName}</span>
          </div>
        </div>
        <button className="sf-btn sf-btn-secondary" onClick={toggleTheme}>
          {isDark ? <><Sun size={15} /> Light Mode</> : <><Moon size={15} /> Dark Mode</>}
        </button>
      </div>

      <div className="sf-card" style={{ padding: 24 }}>
        <h3 style={{ marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Lock size={16} color="var(--blue)" /> Change Password
        </h3>
        <form onSubmit={handlePasswordChange} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label className="sf-label">Current Password</label>
            <input type="password" className="sf-input" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
          </div>
          <div>
            <label className="sf-label">New Password (min 8 chars)</label>
            <input type="password" className="sf-input" minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="sf-btn sf-btn-primary" disabled={saving}>
              {saving ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
