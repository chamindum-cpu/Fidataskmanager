import { useState } from 'react';
import { Bell, Moon, Sun, CheckCheck, Search, Menu } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useNotifications } from '../../context/SignalRContext';

export default function NavBar({ onOpenMobile }) {
  const { user, clientCode } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { notifications, unreadCount, markAsRead, markAllRead } = useNotifications();
  const [openNotif, setOpenNotif] = useState(false);
  const navigate = useNavigate();

  const openCommandPalette = () => {
    window.dispatchEvent(new CustomEvent('fida:open-command-palette'));
  };

  return (
    <header className="sf-navbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: '1 1 auto', overflow: 'hidden' }}>
        {onOpenMobile && (
          <button
            type="button"
            className="sf-icon-btn sf-mobile-menu-btn"
            onClick={onOpenMobile}
            title="Open Navigation Menu"
          >
            <Menu size={18} />
          </button>
        )}
        <div style={{ minWidth: 0, overflow: 'hidden' }}>
          <div className="sf-navbar-title" style={{ fontFamily: 'Poppins, sans-serif', fontWeight: 700, fontSize: 15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            TASK MANAGER
          </div>
          <div className="sf-navbar-sub" style={{ fontSize: 11.5, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
            Client Portal: <strong>{clientCode}</strong>
          </div>
        </div>
      </div>

      {/* ClickUp-style Global Command Search Trigger */}
      <button
        type="button"
        onClick={openCommandPalette}
        className="sf-cmd-trigger"
        title="Open Command Center (Ctrl + K)"
      >
        <Search size={14} style={{ color: '#0EA5E9', flexShrink: 0 }} />
        <span className="sf-cmd-text">
          Search tasks, docs, actions...
        </span>
        <kbd className="sf-cmd-kbd">
          Ctrl K
        </kbd>
      </button>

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
