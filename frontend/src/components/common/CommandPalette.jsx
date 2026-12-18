import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  FolderKanban,
  CheckSquare,
  FileText,
  Zap,
  Users,
  LayoutDashboard,
  Calendar,
  ListTodo,
  Layers,
  ShieldCheck,
  SunMoon,
  ArrowRight,
} from 'lucide-react';
import { apiClient } from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

export default function CommandPalette() {
  const { isAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const { toggleTheme } = useTheme();

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    const onCustomOpen = () => setOpen(true);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('fida:open-command-palette', onCustomOpen);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('fida:open-command-palette', onCustomOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const { data: projects = [] } = useQuery({
    queryKey: ['cmd-projects'],
    enabled: open,
    queryFn: async () => (await apiClient.get('/projects')).data,
  });

  const { data: myTasks = [] } = useQuery({
    queryKey: ['cmd-my-subtasks'],
    enabled: open,
    queryFn: async () => (await apiClient.get('/subtasks/my')).data,
  });

  const { data: docs = [] } = useQuery({
    queryKey: ['cmd-docs'],
    enabled: open,
    queryFn: async () => {
      try {
        return (await apiClient.get('/docs')).data;
      } catch {
        return [];
      }
    },
  });

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const navActions = [
      { id: 'nav-dash', group: 'Quick Navigation', title: 'Go to Dashboard', sub: 'Projects Kanban, List & KPIs', icon: LayoutDashboard, color: '#71BD43', run: () => navigate('/dashboard') },
      { id: 'nav-my', group: 'Quick Navigation', title: 'My Assigned Subtasks', sub: 'Personal task queue & timers', icon: CheckSquare, color: '#18A5DD', run: () => navigate('/my-tasks') },
      { id: 'nav-docs', group: 'Quick Navigation', title: 'Docs & Knowledge Wiki', sub: 'Collaborative project & SOP pages', icon: FileText, color: '#18A5DD', run: () => navigate('/docs') },
      { id: 'nav-sched', group: 'Quick Navigation', title: 'Task Schedule Calendar', sub: 'Calendar view of deadlines', icon: Calendar, color: '#71BD43', run: () => navigate('/schedule') },
      { id: 'nav-todos', group: 'Quick Navigation', title: 'Personal To-Do Manager', sub: 'Quick daily checklist', icon: ListTodo, color: '#18A5DD', run: () => navigate('/todos') },
      ...(isAdmin
        ? [
            { id: 'nav-workload', group: 'Admin Navigation', title: 'Team Workload & Capacity', sub: 'ClickUp resource utilization & hours', icon: Users, color: '#F5C518', run: () => navigate('/workload') },
            { id: 'nav-auto', group: 'Admin Navigation', title: 'Workflow Automations & Custom Fields', sub: 'No-code When X → Do Y rules', icon: Zap, color: '#E34422', run: () => navigate('/automations') },
            { id: 'nav-tpl', group: 'Admin Navigation', title: 'Project Template Library', sub: 'Reusable workflow blueprints', icon: Layers, color: '#F5C518', run: () => navigate('/templates') },
            { id: 'nav-admin', group: 'Admin Navigation', title: 'Admin & User Rights Matrix', sub: 'Users, RBAC permissions, clients & audit', icon: ShieldCheck, color: '#1A1A1A', run: () => navigate('/admin') },
          ]
        : []),
      { id: 'act-theme', group: 'Quick Actions', title: 'Toggle Light / Dark Theme', sub: 'Switch workspace appearance', icon: SunMoon, color: '#71BD43', run: () => toggleTheme() },
    ];

    const projectItems = projects.map((p) => ({
      id: `proj-${p.taskId}`,
      group: 'Projects',
      title: p.taskName,
      sub: `#${p.taskId}${p.clientName ? ` · ${p.clientName}` : ''} · ${p.statusName || 'Open'}`,
      icon: FolderKanban,
      color: '#71BD43',
      run: () => navigate(`/projects/${p.taskId}/subtasks`),
    }));

    const subtaskItems = myTasks.map((st) => ({
      id: `st-${st.subTaskId}`,
      group: 'My Subtasks',
      title: st.subTaskName,
      sub: `#${st.subTaskId} · ${st.taskName || 'Project'} · ${st.completionPercentage}%`,
      icon: CheckSquare,
      color: '#18A5DD',
      run: () => navigate(`/projects/${st.taskId}/subtasks?drawer=${st.subTaskId}`),
    }));

    const docItems = docs.map((d) => ({
      id: `doc-${d.docId}`,
      group: 'Docs & Wiki',
      title: d.title,
      sub: d.taskName ? `Linked to ${d.taskName}` : 'Workspace Wiki Document',
      icon: FileText,
      color: '#F5C518',
      run: () => navigate(`/docs?docId=${d.docId}`),
    }));

    const combined = [...navActions, ...projectItems, ...subtaskItems, ...docItems];
    if (!q) return combined.slice(0, 18);

    return combined
      .filter((item) => item.title.toLowerCase().includes(q) || item.sub.toLowerCase().includes(q))
      .slice(0, 25);
  }, [query, projects, myTasks, docs, navigate, toggleTheme, isAdmin]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!open) return null;

  const executeItem = (item) => {
    if (!item) return;
    setOpen(false);
    item.run();
  };

  const handleInputKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (results.length ? (i + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => (results.length ? (i - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Enter' && results[activeIdx]) {
      e.preventDefault();
      executeItem(results[activeIdx]);
    }
  };

  return (
    <div
      className="sf-modal-backdrop"
      style={{ alignItems: 'flex-start', paddingTop: '9vh', zIndex: 1200 }}
      onClick={() => setOpen(false)}
    >
      <div
        className="sf-card"
        style={{
          width: '100%',
          maxWidth: 640,
          overflow: 'hidden',
          boxShadow: '0 24px 60px rgba(0,0,0,0.28)',
          border: '1px solid var(--border)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            height: 4,
            background: 'linear-gradient(90deg, #71BD43 0%, #18A5DD 35%, #F5C518 70%, #E34422 100%)',
          }}
        />
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '14px 18px',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <Search size={19} style={{ color: '#18A5DD', flexShrink: 0 }} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Search projects, subtasks, docs, or jump anywhere..."
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontSize: 14.5,
              color: 'var(--text-primary)',
              fontFamily: 'inherit',
            }}
          />
          <kbd
            style={{
              fontSize: 11,
              padding: '3px 7px',
              borderRadius: 6,
              background: 'var(--bg-disabled)',
              border: '1px solid var(--border)',
              color: 'var(--text-muted)',
              fontWeight: 600,
            }}
          >
            ESC
          </kbd>
        </div>

        <div style={{ maxHeight: '56vh', overflowY: 'auto', padding: 8 }}>
          {results.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
              No matching projects, subtasks, docs, or commands found.
            </div>
          ) : (
            results.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === activeIdx;
              const showHeader = idx === 0 || results[idx - 1].group !== item.group;
              return (
                <div key={item.id}>
                  {showHeader && (
                    <div
                      style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        color: 'var(--text-muted)',
                        padding: '8px 10px 4px',
                      }}
                    >
                      {item.group}
                    </div>
                  )}
                  <div
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => executeItem(item)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: '9px 12px',
                      borderRadius: 10,
                      cursor: 'pointer',
                      background: isSelected ? 'rgba(113, 189, 67, 0.12)' : 'transparent',
                      transition: 'background 0.12s ease',
                    }}
                  >
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 8,
                        background: `${item.color}1A`,
                        color: item.color,
                        display: 'grid',
                        placeItems: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={16} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.title}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.sub}
                      </div>
                    </div>
                    {isSelected && <ArrowRight size={15} style={{ color: '#71BD43', flexShrink: 0 }} />}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div
          style={{
            padding: '8px 16px',
            borderTop: '1px solid var(--border)',
            background: 'var(--bg-disabled)',
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 11,
            color: 'var(--text-muted)',
          }}
        >
          <span>↑↓ Navigate · Enter Open</span>
          <span>ClickUp Command Center · Ctrl + K</span>
        </div>
      </div>
    </div>
  );
}
