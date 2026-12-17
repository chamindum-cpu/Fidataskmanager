import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ClipboardList,
  Zap,
  CheckCircle2,
  FolderKanban,
  Plus,
  Search,
  LayoutGrid,
  List,
  Activity,
  Eye,
  Edit3,
  Trash2,
  GanttChart,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import ProjectModal from '../projects/ProjectModal';

const priorityBadge = (name) => {
  const n = (name || '').toLowerCase();
  if (n.includes('high')) return 'sf-badge badge-high';
  if (n.includes('low')) return 'sf-badge badge-low';
  return 'sf-badge badge-medium';
};

const statusBadge = (id) => {
  if (id === 3) return 'sf-badge badge-done';
  if (id === 2) return 'sf-badge badge-progress';
  if (id === 4) return 'sf-badge badge-hold';
  return 'sf-badge badge-todo';
};

export default function DashboardPage() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [view, setView] = useState('card');
  const [clientId, setClientId] = useState('');
  const [search, setSearch] = useState('');
  const [modalProject, setModalProject] = useState(null);
  const [showCreate, setShowCreate] = useState(false);

  const { data: summary } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: async () => (await apiClient.get('/projects/summary')).data,
  });

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['projects', clientId, search],
    queryFn: async () =>
      (await apiClient.get('/projects', { params: { clientId: clientId || undefined, search: search || undefined } })).data,
  });

  const { data: clients = [] } = useQuery({
    queryKey: ['clients'],
    queryFn: async () => (await apiClient.get('/clients')).data,
  });

  const { data: users = [] } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      try {
        return (await apiClient.get('/admin/users')).data;
      } catch {
        return [];
      }
    },
  });

  const { data: recentSubtasks = [] } = useQuery({
    queryKey: ['recent-progress'],
    enabled: view === 'progress',
    queryFn: async () => (await apiClient.get('/subtasks/recent-progress', { params: { page: 1, pageSize: 40 } })).data,
  });

  const refreshAll = () => {
    qc.invalidateQueries({ queryKey: ['projects'] });
    qc.invalidateQueries({ queryKey: ['dashboard-summary'] });
  };

  const handleDelete = async (taskId) => {
    if (!window.confirm('Hide / delete this project?')) return;
    try {
      await apiClient.delete(`/projects/${taskId}`);
      toast.success('Project removed.');
      refreshAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete project.');
    }
  };

  const todoList = projects.filter((p) => p.statusId === 1);
  const progressList = projects.filter((p) => p.statusId === 2);
  const doneList = projects.filter((p) => p.statusId === 3);

  const renderKanbanCard = (p) => (
    <div key={p.taskId} className="sf-card sf-card-hover" style={{ padding: 15, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <div style={{ fontWeight: 700, fontSize: 13.5, lineHeight: 1.35 }}>{p.taskName}</div>
        <span className={priorityBadge(p.priorityName)}>{p.priorityName || 'Medium'}</span>
      </div>
      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
        Master: <strong style={{ color: 'var(--text-secondary)' }}>{p.taskMasterName || `#${p.taskMasterId}`}</strong>
        {p.clientName && <> · {p.clientName}</>}
      </div>
      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
        Due: {new Date(p.endDate).toLocaleDateString()}
      </div>
      <div style={{ display: 'flex', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
        <button className="sf-btn sf-btn-primary sf-btn-sm" onClick={() => navigate(`/projects/${p.taskId}/subtasks`)}>
          <Eye size={13} /> View
        </button>
        <button className="sf-btn sf-btn-secondary sf-btn-sm" onClick={() => navigate(`/projects/${p.taskId}/gantt`)}>
          <GanttChart size={13} /> Gantt
        </button>
        {(isAdmin || p.taskMasterId === user?.userId) && (
          <>
            <button className="sf-btn sf-btn-ghost sf-btn-sm" onClick={() => setModalProject(p)} title="Edit">
              <Edit3 size={13} />
            </button>
            <button className="sf-btn sf-btn-danger sf-btn-sm" onClick={() => handleDelete(p.taskId)} title="Delete">
              <Trash2 size={13} />
            </button>
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="page-stack">
      {/* Welcome Banner */}
      <div className="sf-card-glass page-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Welcome back, {user?.fullName || user?.username}</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            Task Management Dashboard — efficiently organize and track your project progress
          </p>
        </div>
        <div className="page-header-actions">
          <button className="sf-btn sf-btn-secondary" onClick={() => navigate('/templates')}>
            <Layers size={15} /> Template Library
          </button>
          <button className="sf-btn sf-btn-secondary" onClick={() => navigate('/admin')}>
            <ShieldCheck size={15} /> Admin Panel
          </button>
          <button className="sf-btn sf-btn-primary" onClick={() => setShowCreate(true)}>
            <Plus size={16} /> New Project
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="kpi-grid">
        <div className="sf-card kpi-card">
          <div>
            <div className="kpi-label">To Do</div>
            <div className="kpi-value">{summary?.todoCount ?? todoList.length}</div>
            <div className="kpi-sub">Waiting to be started</div>
          </div>
          <div className="kpi-icon" style={{ background: 'rgba(100,116,139,0.14)', color: 'var(--text-secondary)' }}>
            <ClipboardList size={22} />
          </div>
        </div>
        <div className="sf-card kpi-card">
          <div>
            <div className="kpi-label">In Progress</div>
            <div className="kpi-value" style={{ color: 'var(--blue)' }}>{summary?.inProgressCount ?? progressList.length}</div>
            <div className="kpi-sub">Currently being worked on</div>
          </div>
          <div className="kpi-icon" style={{ background: 'rgba(59,130,246,0.14)', color: 'var(--blue)' }}>
            <Zap size={22} />
          </div>
        </div>
        <div className="sf-card kpi-card">
          <div>
            <div className="kpi-label">Completed</div>
            <div className="kpi-value" style={{ color: 'var(--emerald)' }}>{summary?.completedCount ?? doneList.length}</div>
            <div className="kpi-sub">Successfully finished</div>
          </div>
          <div className="kpi-icon" style={{ background: 'rgba(16,185,129,0.14)', color: 'var(--emerald)' }}>
            <CheckCircle2 size={22} />
          </div>
        </div>
        <div className="sf-card kpi-card">
          <div>
            <div className="kpi-label">Total Projects</div>
            <div className="kpi-value" style={{ color: 'var(--indigo)' }}>{summary?.totalProjects ?? projects.length}</div>
            <div className="kpi-sub">All active projects</div>
          </div>
          <div className="kpi-icon" style={{ background: 'rgba(99,102,241,0.14)', color: 'var(--indigo)' }}>
            <FolderKanban size={22} />
          </div>
        </div>
      </div>

      {/* Toolbar: Tabs + Client Filter + Search */}
      <div className="sf-card toolbar-row">
        <div className="tabs-scroll">
          <button className={`sf-btn sf-btn-sm ${view === 'card' ? 'sf-btn-primary' : 'sf-btn-secondary'}`} onClick={() => setView('card')}>
            <LayoutGrid size={14} /> Card
          </button>
          <button className={`sf-btn sf-btn-sm ${view === 'list' ? 'sf-btn-primary' : 'sf-btn-secondary'}`} onClick={() => setView('list')}>
            <List size={14} /> List
          </button>
          <button className={`sf-btn sf-btn-sm ${view === 'progress' ? 'sf-btn-primary' : 'sf-btn-secondary'}`} onClick={() => setView('progress')}>
            <Activity size={14} /> Progress
          </button>
        </div>

        <div className="toolbar-filters">
          <select className="sf-select" style={{ flex: '1 1 180px', maxWidth: 240 }} value={clientId} onChange={(e) => setClientId(e.target.value)}>
            <option value="">All Clients</option>
            {clients.map((c) => (
              <option key={c.clientId} value={c.clientId}>{c.clientName}</option>
            ))}
          </select>
          <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: 280 }}>
            <Search size={15} style={{ position: 'absolute', left: 11, top: 11, color: 'var(--text-muted)' }} />
            <input
              className="sf-input"
              style={{ paddingLeft: 34 }}
              placeholder="Search tasks, users, or IDs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="sf-card" style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Loading projects...</div>
      ) : view === 'card' ? (
        <div className="kanban-grid">
          {[
            { title: 'To Do', count: todoList.length, items: todoList, accent: 'var(--text-muted)' },
            { title: 'In Progress', count: progressList.length, items: progressList, accent: 'var(--blue)' },
            { title: 'Done', count: doneList.length, items: doneList, accent: 'var(--emerald)' },
          ].map((col) => (
            <div key={col.title} className="sf-card" style={{ padding: 14, background: 'var(--bg-disabled)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                  <span style={{ width: 9, height: 9, borderRadius: '50%', background: col.accent }} />
                  {col.title}
                </div>
                <span className="sf-badge badge-todo">{col.count}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxHeight: '65vh', overflowY: 'auto' }}>
                {col.items.length === 0 ? (
                  <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: 12.5 }}>No projects here</div>
                ) : (
                  col.items.map(renderKanbanCard)
                )}
              </div>
            </div>
          ))}
        </div>
      ) : view === 'list' ? (
        <div className="sf-table-wrap">
          <table className="sf-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Project</th>
                <th>Client</th>
                <th>Project Master</th>
                <th>Start Date</th>
                <th>End Date</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p.taskId}>
                  <td>#{p.taskId}</td>
                  <td style={{ fontWeight: 600 }}>{p.taskName}</td>
                  <td>{p.clientName || '-'}</td>
                  <td>{p.taskMasterName || '-'}</td>
                  <td>{new Date(p.startDate).toLocaleDateString()}</td>
                  <td>{new Date(p.endDate).toLocaleDateString()}</td>
                  <td><span className={priorityBadge(p.priorityName)}>{p.priorityName || 'Medium'}</span></td>
                  <td><span className={statusBadge(p.statusId)}>{p.statusName || 'Todo'}</span></td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="sf-btn sf-btn-primary sf-btn-sm" onClick={() => navigate(`/projects/${p.taskId}/subtasks`)}>View</button>
                      <button className="sf-btn sf-btn-secondary sf-btn-sm" onClick={() => setModalProject(p)}>Edit</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="sf-table-wrap">
          <table className="sf-table">
            <thead>
              <tr>
                <th>SubTask ID</th>
                <th>Project</th>
                <th>SubTask Name</th>
                <th>Completion %</th>
                <th>Planned Start</th>
                <th>Actual Start</th>
                <th>End Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {recentSubtasks.map((st) => (
                <tr key={st.subTaskId}>
                  <td>#{st.subTaskId}</td>
                  <td>{st.taskName}</td>
                  <td style={{ fontWeight: 600 }}>{st.subTaskName}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 80, height: 6, borderRadius: 99, background: 'var(--border)', overflow: 'hidden' }}>
                        <div style={{ width: `${st.completionPercentage}%`, height: '100%', background: 'var(--blue)' }} />
                      </div>
                      <span>{st.completionPercentage}%</span>
                    </div>
                  </td>
                  <td>{new Date(st.startDate).toLocaleDateString()}</td>
                  <td>{st.actualStartDate ? new Date(st.actualStartDate).toLocaleDateString() : '-'}</td>
                  <td>{new Date(st.endDate).toLocaleDateString()}</td>
                  <td>
                    <button className="sf-btn sf-btn-secondary sf-btn-sm" onClick={() => navigate(`/subtasks/${st.subTaskId}`)}>
                      Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {(showCreate || modalProject) && (
        <ProjectModal
          project={modalProject}
          clients={clients}
          users={users}
          onClose={() => { setShowCreate(false); setModalProject(null); }}
          onSaved={refreshAll}
        />
      )}
    </div>
  );
}
