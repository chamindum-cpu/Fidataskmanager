import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import Sidebar from './Sidebar';
import NavBar from './NavBar';
import CommandPalette from '../common/CommandPalette';
import { useTheme } from '../../context/ThemeContext';
import './Layout.css';

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="app-shell">
      <div
        className={`sf-sidebar-backdrop ${mobileOpen ? 'visible' : ''}`}
        onClick={() => setMobileOpen(false)}
      />
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />
      <div className={`app-main ${collapsed ? 'collapsed' : ''}`}>
        <NavBar onOpenMobile={() => setMobileOpen((v) => !v)} />
        <main className="sf-page-content">
          <Outlet />
        </main>
      </div>
      <CommandPalette />

      {/* Floating Theme Switcher */}
      <div className="sf-fab-stack">
        <button
          className="sf-fab"
          style={{ background: '#1A1A1A', border: '1px solid rgba(255,255,255,0.16)' }}
          onClick={toggleTheme}
          title="Toggle Light / Dark Theme"
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>
    </div>
  );
}
