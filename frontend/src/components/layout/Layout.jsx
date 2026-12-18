import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import NavBar from './NavBar';
import MobileBottomNav from './MobileBottomNav';
import CommandPalette from '../common/CommandPalette';
import './Layout.css';

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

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
      <MobileBottomNav
        mobileOpen={mobileOpen}
        onOpenMenu={() => setMobileOpen((v) => !v)}
      />
      <CommandPalette />
    </div>
  );
}
