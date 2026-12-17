import { NavLink, useNavigate } from 'react-router-dom';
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
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/my-tasks', label: 'My Projects & Tasks', icon: CheckSquare },
  { to: '/schedule', label: 'Task Schedule', icon: Calendar },
  { to: '/todos', label: 'To-Do Manager', icon: ListTodo },
  { to: '/templates', label: 'Template Library', icon: Layers },
  { to: '/admin', label: 'Admin Panel', icon: ShieldCheck },
  { to: '/profile', label: 'Profile', icon: UserCircle },
];

export default function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) {
  const { branding, clientCode, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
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

      <nav className="sf-nav-list">
        {navItems.map(({ to, label, icon: Icon }) => (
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
