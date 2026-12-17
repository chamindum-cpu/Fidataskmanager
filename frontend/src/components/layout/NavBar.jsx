import { useState } from 'react';
import { Bell, Moon, Sun, CheckCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useNotifications } from '../../context/SignalRContext';

export default function NavBar() {
  const { user, clientCode } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { notifications, unreadCount, markAsRead, markAllRead } = useNotifications();
  const [openNotif, setOpenNotif] = useState(false);
  const navigate = useNavigate();

  return (
    <header className="sf-navbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div>
          <div style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 700, fontSize: 16 }}>
            TASK MANAGER
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
            Client Portal: <strong>{clientCode}</strong>
          </div>
        </div>
      </div>

      <div className="sf-navbar-actions">
        <button className="sf-icon-btn" onClick={toggleTheme} title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}>
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <div style={{ position: 'relative' }}>
          <button className="sf-icon-btn" onClick={() => setOpenNotif((v) => !v)} title="Notifications">
            <Bell size={18} />
            {unreadCount > 0 && <span className="sf-dot-badge">{unreadCount}</span>}
          </button>

          {openNotif && (
            <div className="sf-popover">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <strong style={{ fontSize: 13.5 }}>Notifications</strong>
                {unreadCount > 0 && (
                  <button className="sf-btn sf-btn-ghost sf-btn-sm" onClick={markAllRead}>
                    <CheckCheck size={14} /> Mark all read
                  </button>
                )}
              </div>
              {notifications.length === 0 ? (
                <div style={{ padding: '20px 8px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 12.5 }}>
                  You&apos;re all caught up!
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {notifications.slice(0, 12).map((n) => (
                    <div
                      key={n.notificationId}
                      onClick={() => {
                        markAsRead(n.notificationId);
                        setOpenNotif(false);
                        if (n.linkUrl) navigate(n.linkUrl);
                      }}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 10,
                        cursor: 'pointer',
                        background: n.isRead ? 'transparent' : 'var(--bg-hover-blue)',
                        border: '1px solid var(--border)',
                      }}
                    >
                      <div style={{ fontWeight: 600, fontSize: 12.5 }}>{n.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{n.message}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <button
          onClick={() => navigate('/profile')}
          className="sf-btn sf-btn-secondary sf-btn-sm"
          style={{ gap: 8, padding: '6px 12px', borderRadius: 999 }}
        >
          <span
            style={{
              width: 24,
              height: 24,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #71BD43, #18A5DD)',
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
              fontSize: 11,
              fontWeight: 700,
            }}
          >
            {(user?.fullName || user?.username || 'U')[0].toUpperCase()}
          </span>
          <span className="sf-user-pill-text">{user?.fullName || user?.username}</span>
          <span className="sf-badge badge-progress sf-user-pill-text" style={{ fontSize: 10.5 }}>{user?.roleName}</span>
        </button>
      </div>
    </header>
  );
}
