import { NavLink, useLocation } from 'react-router-dom';
import { LayoutDashboard, CheckSquare, Sparkles, Calendar, ListTodo, Menu } from 'lucide-react';

const primaryTabs = [
  { to: '/dashboard', label: 'Board', icon: LayoutDashboard },
  { to: '/my-tasks', label: 'Tasks', icon: CheckSquare },
  { to: '/ai-assistant', label: 'AI', icon: Sparkles },
  { to: '/schedule', label: 'Schedule', icon: Calendar },
  { to: '/todos', label: 'To-Dos', icon: ListTodo },
];

const drawerRoutes = ['/docs', '/profile', '/workload', '/automations', '/templates', '/admin'];

export default function MobileBottomNav({ onOpenMenu, mobileOpen }) {
  const { pathname } = useLocation();
  const isDrawerRoute = drawerRoutes.some((r) => pathname.startsWith(r));

  return (
    <nav className="sf-mobile-bottom-nav" aria-label="Mobile Navigation">
      {primaryTabs.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) => `sf-bottom-nav-item ${isActive ? 'active' : ''}`}
        >
          <Icon size={19} />
          <span>{label}</span>
        </NavLink>
      ))}
      <button
        type="button"
        onClick={onOpenMenu}
        className={`sf-bottom-nav-item ${mobileOpen || isDrawerRoute ? 'active' : ''}`}
      >
        <Menu size={19} />
        <span>More</span>
      </button>
    </nav>
  );
}
