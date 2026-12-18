import { NavLink, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  LayoutDashboard,
  CheckSquare,
  Calendar,
  ListTodo,
  Layers,
  ShieldCheck,
  UserCircle,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Users,
  FileText,
  Zap,
  Star,
  Bookmark,
  X,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiClient } from '../../api/axiosClient';

const mainNavItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/my-tasks', label: 'My Projects & Tasks', icon: CheckSquare },
  { to: '/docs', label: 'Docs & Wiki', icon: FileText },
  { to: '/ai-assistant', label: 'AI Assistant', icon: Sparkles },
  { to: '/schedule', label: 'Task Schedule', icon: Calendar },
  { to: '/todos', label: 'To-Do Manager', icon: ListTodo },
  { to: '/profile', label: 'Profile', icon: UserCircle },
];

const adminNavItems = [
  { to: '/workload', label: 'Team Workload', icon: Users },
  { to: '/automations', label: 'Automations & Fields', icon: Zap },
  { to: '/templates', label: 'Template Library', icon: Layers },
  { to: '/admin', label: 'Admin Panel', icon: ShieldCheck },
];

export default function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) {
  const { branding, clientCode, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: favorites = [] } = useQuery({
    queryKey: ['user-favorites'],
    queryFn: async () => {
      try {
        return (await apiClient.get('/customizations/favorites')).data;
      } catch {
        return [];
      }
    },
  });

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const removeFavorite = async (e, favoriteId) => {
    e.stopPropagation();
    try {
      await apiClient.delete(`/customizations/favorites/${favoriteId}`);
      qc.invalidateQueries({ queryKey: ['user-favorites'] });
    } catch {
      // ignore
    }
  };

  const openFavorite = (fav) => {
    setMobileOpen(false);
    if (fav.itemType === 'Project' && fav.taskId) {
      navigate(`/projects/${fav.taskId}/subtasks`);
    } else if (fav.viewQueryJson) {
      navigate(`/dashboard?savedView=${encodeURIComponent(fav.viewQueryJson)}`);
    } else {
      navigate('/dashboard');
    }
  };

  return (
    <aside className={`sf-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
      <div className="sf-sidebar-brand">
        <div className="sf-brand-left">
          <img
            src={branding?.customerLogo || '/logos/taskman-logo.svg'}
            alt="Logo"
            className="sf-brand-logo"
            onError={(e) => { e.currentTarget.src = '/logos/taskman-logo.svg'; }}
          />
          {!collapsed && (
            <div style={{ minWidth: 0 }}>
              <div className="sf-brand-title">{branding?.clientName || 'FIDA Task Manager'}</div>
              <div className="sf-brand-sub">TENANT · {clientCode}</div>
            </div>
          )}
        </div>
        <button
          className="sf-nav-item"
          style={{ width: 32, padding: 6, justifyContent: 'center' }}
          onClick={() => setCollapsed((c) => !c)}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
        </button>
      </div>

      <nav className="sf-nav-list" style={{ overflowY: 'auto', flex: 1 }}>
        {mainNavItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) => `sf-nav-item ${isActive ? 'active' : ''}`}
            title={collapsed ? label : undefined}
          >
            <Icon size={18} style={{ flexShrink: 0 }} />
            {!collapsed && <span>{label}</span>}
          </NavLink>
        ))}

        {/* Admin-Only Management Section */}
        {isAdmin && (
          <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--sidebar-border)' }}>
            {!collapsed && (
              <div
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                  color: 'rgba(148, 163, 184, 0.88)',
                  padding: '0 12px 6px',
                }}
              >
                Administration
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {adminNavItems.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) => `sf-nav-item ${isActive ? 'active' : ''}`}
                  title={collapsed ? label : undefined}
                >
                  <Icon size={18} style={{ flexShrink: 0 }} />
                  {!collapsed && <span>{label}</span>}
                </NavLink>
              ))}
            </div>
          </div>
        )}

        {/* ClickUp Pinned Favorites & Saved Filter Views */}
        {!collapsed && favorites.length > 0 && (
          <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--sidebar-border)' }}>
            <div
              style={{
                fontSize: 10.5,
                fontWeight: 700,
                letterSpacing: '0.07em',
                textTransform: 'uppercase',
                color: 'rgba(148, 163, 184, 0.88)',
                padding: '0 12px 6px',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Star size={12} style={{ color: '#F5C518', fill: '#F5C518' }} />
              Pinned &amp; Saved Views
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {favorites.map((fav) => (
                <div
                  key={fav.favoriteId}
                  onClick={() => openFavorite(fav)}
                  className="sf-nav-item"
                  style={{ padding: '7px 10px', fontSize: 12.5, justifyContent: 'space-between', cursor: 'pointer' }}
                  title={fav.label}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                    {fav.itemType === 'Project' ? (
                      <Star size={13} style={{ color: '#F5C518', fill: '#F5C518', flexShrink: 0 }} />
                    ) : (
                      <Bookmark size={13} style={{ color: '#18A5DD', flexShrink: 0 }} />
                    )}
                    <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {fav.label}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => removeFavorite(e, fav.favoriteId)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      padding: 2,
                      display: 'grid',
                      placeItems: 'center',
                    }}
                    title="Unpin"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </nav>

      <div className="sf-sidebar-footer">
        <button className="sf-nav-item" onClick={handleLogout} title="Sign Out">
          <LogOut size={18} style={{ flexShrink: 0 }} />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
  );
}
