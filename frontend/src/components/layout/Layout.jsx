import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { MessageSquare, Moon, Sun, X } from 'lucide-react';
import Sidebar from './Sidebar';
import NavBar from './NavBar';
import CommandPalette from '../common/CommandPalette';
import { useTheme } from '../../context/ThemeContext';
import './Layout.css';

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const { isDark, toggleTheme } = useTheme();
  const chatUrl = import.meta.env.VITE_AI_CHAT_URL || 'https://fidataskchat.smarhris.com';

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

      {/* Floating Action Buttons (AI Assistant & Theme Switcher — FIDA CRM Colors) */}
      <div className="sf-fab-stack">
        <button
          className="sf-fab"
          style={{ background: '#71BD43' }}
          onClick={() => setChatOpen((v) => !v)}
          title="Open AI Assistant"
        >
          {chatOpen ? <X size={20} /> : <MessageSquare size={20} />}
        </button>
        <button
          className="sf-fab"
          style={{ background: '#1A1A1A', border: '1px solid rgba(255,255,255,0.16)' }}
          onClick={toggleTheme}
          title="Toggle Light / Dark Theme"
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>

      {chatOpen && (
        <div className="sf-card sf-chat-drawer">
          <div style={{ padding: '12px 16px', background: '#1A1A1A', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: 13.5 }}>FIDA AI Task Assistant</strong>
            <button onClick={() => setChatOpen(false)} style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer' }}>
              <X size={16} />
            </button>
          </div>
          <iframe src={chatUrl} title="FIDA AI Assistant" style={{ flex: 1, border: 'none', width: '100%' }} />
        </div>
      )}
    </div>
  );
}
