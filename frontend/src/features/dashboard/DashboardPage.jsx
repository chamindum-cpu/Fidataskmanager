import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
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
  Star,
  BookmarkPlus,
  GripVertical,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import ProjectModal from '../projects/ProjectModal';

const priorityIdFromName = (name) => {
  const n = (name || '').toLowerCase();
  if (n.includes('high')) return 1;
  if (n.includes('low')) return 3;
  return 2;
};

export default function DashboardPage() {
  const { user, isAdmin, hasPermission } = useAuth();
  const canEditProjects = isAdmin || hasPermission('projects.edit');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const qc = useQueryClient();

  const [view, setView] = useState('card');
  const [clientId, setClientId] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [modalProject, setModalProject] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [dragProject, setDragProject] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);

  // Restore Saved Filter View when clicked from Sidebar
  useEffect(() => {
    const saved = searchParams.get('savedView');
    if (!saved) return;
    try {
      const parsed = JSON.parse(saved);
      if (parsed.view) setView(parsed.view);
      setClientId(parsed.clientId || '');
      setStatusFilter(parsed.statusFilter || '');
      setSearch(parsed.search || '');
    } catch {
      // ignore invalid query JSON
    }
  }, [searchParams]);

  const { data: summary } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: async () => (await apiClient.get('/projects/summary')).data,
  });

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['projects', clientId, statusFilter, search],
    queryFn: async () =>
      (
        await apiClient.get('/projects', {
          params: {
            clientId: clientId || undefined,
            statusId: statusFilter || undefined,
            search: search || undefined,
          },
        })
      ).data,
  });

  const { data: clients = [] } = useQuery({
    queryKey: ['clients'],
    queryFn: async () => (await apiClient.get('/clients')).data,
  });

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

  const handleQuickProjectPatch = async (project, overrides) => {
    if (!canEditProjects) {
      toast.error('You need "Edit Projects" permission (Admin Panel → User Rights) to move or edit projects.');
      return;
    }
    try {
      await apiClient.put(`/projects/${project.taskId}`, {
        taskName: project.taskName,
        taskMasterId: project.taskMasterId,
        clientId: project.clientId,
        priorityId: overrides.priorityId ?? (project.priorityId || priorityIdFromName(project.priorityName)),
        statusId: overrides.statusId ?? project.statusId,
        startDate: project.startDate,
        endDate: project.endDate,
        description: project.description || '',
        richDescription: project.richDescription || '',
        isVisible: project.isVisible ?? true,
      });
      toast.success('Project updated.');
      refreshAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update project (403 Forbidden — check User Rights).');
    }
  };

  const handleDropToColumn = async (targetStatusId) => {
    setDragOverCol(null);
    if (!dragProject || dragProject.statusId === targetStatusId) {
      setDragProject(null);
      return;
    }
    const p = dragProject;
    setDragProject(null);
    await handleQuickProjectPatch(p, { statusId: targetStatusId });
  };

  const togglePinProject = async (project) => {
    const existing = favorites.find((f) => f.itemType === 'Project' && f.taskId === project.taskId);
    try {
      if (existing) {
        await apiClient.delete(`/customizations/favorites/${existing.favoriteId}`);
        toast.success('Unpinned from sidebar.');
      } else {
        await apiClient.post('/customizations/favorites', {
          itemType: 'Project',
          taskId: project.taskId,
          label: project.taskName,
        });
        toast.success('Pinned to sidebar favorites!');
      }
      qc.invalidateQueries({ queryKey: ['user-favorites'] });
    } catch {
      toast.error('Failed to update favorite.');
    }
  };

  const saveCurrentFilterView = async () => {
    const label = window.prompt('Enter a name for this Saved Filter View:', search || (clientId ? 'Client View' : `${view.toUpperCase()} View`));
    if (!label || !label.trim()) return;
    try {
      await apiClient.post('/customizations/favorites', {
        itemType: 'SavedView',
        taskId: null,
        label: label.trim(),
        viewQueryJson: JSON.stringify({ view, clientId, statusFilter, search }),
      });
      qc.invalidateQueries({ queryKey: ['user-favorites'] });
      toast.success('Saved view pinned to Sidebar!');
    } catch {
      toast.error('Could not save filter view.');
    }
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

  const isPinned = (taskId) => favorites.some((f) => f.itemType === 'Project' && f.taskId === taskId);

  const todoList = projects.filter((p) => p.statusId === 1);
  const progressList = projects.filter((p) => p.statusId === 2);
  const doneList = projects.filter((p) => p.statusId === 3);

  const priorityBadge = (name) => {
    const n = (name || '').toLowerCase();
    if (n.includes('high')) return 'sf-badge badge-high';
    if (n.includes('low')) return 'sf-badge badge-low';
    return 'sf-badge badge-medium';
  };

  const renderKanbanCard = (p) => {
    const pinned = isPinned(p.taskId);
    return (
      <div
        key={p.taskId}
        draggable={canEditProjects}
        onDragStart={() => { if (canEditProjects) setDragProject(p); }}
        onDragEnd={() => { setDragProject(null); setDragOverCol(null); }}
        className="sf-card sf-card-hover"
        style={{
          padding: 15,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          cursor: canEditProjects ? 'grab' : 'default',
          opacity: dragProject?.taskId === p.taskId ? 0.55 : 1,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6, minWidth: 0 }}>
            <GripVertical size={15} style={{ color: 'var(--text-muted)', marginTop: 2, flexShrink: 0 }} />
            <div style={{ fontWeight: 700, fontSize: 13.5, lineHeight: 1.35 }}>{p.taskName}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => togglePinProject(p)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}
              title={pinned ? 'Unpin from Sidebar' : 'Pin to Sidebar Favorites'}
            >
              <Star size={15} style={{ color: pinned ? '#F5C518' : 'var(--text-muted)', fill: pinned ? '#F5C518' : 'none' }} />
            </button>
            <span className={priorityBadge(p.priorityName)}>{p.priorityName || 'Medium'}</span>
          </div>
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
            <Eye size={13} /> Workspace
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
  };

  return (
    <div className="page-stack">
      {/* Welcome Banner */}
      <div className="sf-card-glass page-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Welcome back, {user?.fullName || user?.username}</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            Drag cards across columns, edit statuses inline, pin favorites, or press <strong>Ctrl + K</strong> to jump anywhere
          </p>
        </div>
        <div className="page-header-actions">
          {isAdmin && (
            <>
              <button className="sf-btn sf-btn-secondary" onClick={() => navigate('/templates')}>
                <Layers size={15} /> Template Library
              </button>
              <button className="sf-btn sf-btn-secondary" onClick={() => navigate('/admin')}>
                <ShieldCheck size={15} /> Admin Panel
              </button>
            </>
          )}
          {(isAdmin || hasPermission('projects.create')) && (
            <button className="sf-btn sf-btn-primary" onClick={() => setShowCreate(true)}>
              <Plus size={16} /> New Project
            </button>
          )}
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
          <div className="kpi-icon" style={{ background: 'rgba(245,197,24,0.16)', color: '#D97706' }}>
            <ClipboardList size={22} />
          </div>
        </div>
        <div className="sf-card kpi-card">
          <div>
            <div className="kpi-label">In Progress</div>
            <div className="kpi-value" style={{ color: '#18A5DD' }}>{summary?.inProgressCount ?? progressList.length}</div>
            <div className="kpi-sub">Currently being worked on</div>
          </div>
          <div className="kpi-icon" style={{ background: 'rgba(24,165,221,0.14)', color: '#18A5DD' }}>
            <Zap size={22} />
          </div>
        </div>
        <div className="sf-card kpi-card">
          <div>
            <div className="kpi-label">Completed</div>
            <div className="kpi-value" style={{ color: '#71BD43' }}>{summary?.completedCount ?? doneList.length}</div>
            <div className="kpi-sub">Successfully finished</div>
          </div>
          <div className="kpi-icon" style={{ background: 'rgba(113,189,67,0.14)', color: '#71BD43' }}>
            <CheckCircle2 size={22} />
          </div>
        </div>
        <div className="sf-card kpi-card">
          <div>
            <div className="kpi-label">Total Projects</div>
            <div className="kpi-value" style={{ color: 'var(--text-primary)' }}>{summary?.totalProjects ?? projects.length}</div>
            <div className="kpi-sub">All active projects</div>
          </div>
          <div className="kpi-icon" style={{ background: 'rgba(227,68,34,0.12)', color: '#E34422' }}>
            <FolderKanban size={22} />
          </div>
        </div>
      </div>

      {/* Toolbar: Tabs + Filters + Save View */}
      <div className="sf-card toolbar-row">
        <div className="tabs-scroll">
          <button className={`sf-btn sf-btn-sm ${view === 'card' ? 'sf-btn-primary' : 'sf-btn-secondary'}`} onClick={() => setView('card')}>
            <LayoutGrid size={14} /> Board
          </button>
          <button className={`sf-btn sf-btn-sm ${view === 'list' ? 'sf-btn-primary' : 'sf-btn-secondary'}`} onClick={() => setView('list')}>
            <List size={14} /> List (Inline Edit)
          </button>
          <button className={`sf-btn sf-btn-sm ${view === 'progress' ? 'sf-btn-primary' : 'sf-btn-secondary'}`} onClick={() => setView('progress')}>
            <Activity size={14} /> Live Activity
          </button>
        </div>

        <div className="toolbar-filters">
          <select className="sf-select" style={{ flex: '1 1 160px', maxWidth: 210 }} value={clientId} onChange={(e) => setClientId(e.target.value)}>
            <option value="">All Clients</option>
            {clients.map((c) => (
              <option key={c.clientId} value={c.clientId}>{c.clientName}</option>
            ))}
          </select>
          <select className="sf-select" style={{ flex: '0 1 140px', maxWidth: 160 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="1">To Do</option>
            <option value="2">In Progress</option>
            <option value="3">Completed</option>
            <option value="4">On Hold</option>
          </select>
          <div style={{ position: 'relative', flex: '1 1 190px', maxWidth: 260 }}>
            <Search size={15} style={{ position: 'absolute', left: 11, top: 11, color: 'var(--text-muted)' }} />
            <input
              className="sf-input"
              style={{ paddingLeft: 34 }}
              placeholder="Search projects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button
            type="button"
            className="sf-btn sf-btn-secondary sf-btn-sm"
            onClick={saveCurrentFilterView}
            title="Pin current filter & view mode to Sidebar"
          >
            <BookmarkPlus size={14} /> Save View
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="sf-card" style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Loading projects...</div>
      ) : view === 'card' ? (
        <div className="kanban-grid">
          {[
            { statusId: 1, title: 'To Do', count: todoList.length, items: todoList, accent: '#F5C518' },
            { statusId: 2, title: 'In Progress', count: progressList.length, items: progressList, accent: '#18A5DD' },
            { statusId: 3, title: 'Done', count: doneList.length, items: doneList, accent: '#71BD43' },
          ].map((col) => {
            const isTarget = dragOverCol === col.statusId;
            return (
              <div
                key={col.title}
                onDragOver={(e) => { e.preventDefault(); setDragOverCol(col.statusId); }}
                onDragLeave={() => setDragOverCol((curr) => (curr === col.statusId ? null : curr))}
                onDrop={() => handleDropToColumn(col.statusId)}
                className="sf-card"
                style={{
                  padding: 14,
                  background: isTarget ? 'rgba(113, 189, 67, 0.08)' : 'var(--bg-disabled)',
                  border: isTarget ? `2px dashed ${col.accent}` : '1px solid var(--border)',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: col.accent }} />
                    {col.title}
                  </div>
                  <span className="sf-badge badge-todo">{col.count}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxHeight: '65vh', overflowY: 'auto', minHeight: 110 }}>
                  {col.items.length === 0 ? (
                    <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 12.5 }}>
                      Drop a project card here
                    </div>
                  ) : (
                    col.items.map(renderKanbanCard)
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : view === 'list' ? (
        <div className="sf-table-wrap">
          <table className="sf-table">
            <thead>
              <tr>
                <th style={{ width: 36 }}></th>
                <th>ID</th>
                <th>Project</th>
                <th>Client</th>
                <th>Project Master</th>
                <th>End Date</th>
                <th>Priority (Inline)</th>
                <th>Status (Inline)</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => {
                const pinned = isPinned(p.taskId);
                return (
                  <tr key={p.taskId}>
                    <td>
                      <button
                        type="button"
                        onClick={() => togglePinProject(p)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                        title={pinned ? 'Unpin' : 'Pin to Sidebar'}
                      >
                        <Star size={15} style={{ color: pinned ? '#F5C518' : 'var(--text-muted)', fill: pinned ? '#F5C518' : 'none' }} />
                      </button>
                    </td>
                    <td>#{p.taskId}</td>
                    <td
                      style={{ fontWeight: 600, cursor: 'pointer', color: 'var(--text-primary)' }}
                      onClick={() => navigate(`/projects/${p.taskId}/subtasks`)}
                    >
                      {p.taskName}
                    </td>
                    <td>{p.clientName || '-'}</td>
                    <td>{p.taskMasterName || '-'}</td>
                    <td>{new Date(p.endDate).toLocaleDateString()}</td>
                    <td>
                      <select
                        className="sf-select"
                        style={{ padding: '4px 8px', fontSize: 12, minWidth: 105 }}
                        disabled={!canEditProjects}
                        value={p.priorityId || priorityIdFromName(p.priorityName)}
                        onChange={(e) => handleQuickProjectPatch(p, { priorityId: Number(e.target.value) })}
                      >
                        <option value={1}>High</option>
                        <option value={2}>Medium</option>
                        <option value={3}>Low</option>
                      </select>
                    </td>
                    <td>
                      <select
                        className="sf-select"
                        style={{ padding: '4px 8px', fontSize: 12, minWidth: 125 }}
                        disabled={!canEditProjects}
                        value={p.statusId}
                        onChange={(e) => handleQuickProjectPatch(p, { statusId: Number(e.target.value) })}
                      >
                        <option value={1}>To Do</option>
                        <option value={2}>In Progress</option>
                        <option value={3}>Done</option>
                        <option value={4}>On Hold</option>
                      </select>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="sf-btn sf-btn-primary sf-btn-sm" onClick={() => navigate(`/projects/${p.taskId}/subtasks`)}>
                          Workspace
                        </button>
                        <button className="sf-btn sf-btn-secondary sf-btn-sm" onClick={() => setModalProject(p)}>
                          Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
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
                        <div style={{ width: `${st.completionPercentage}%`, height: '100%', background: '#71BD43' }} />
                      </div>
                      <span>{st.completionPercentage}%</span>
                    </div>
                  </td>
                  <td>{new Date(st.startDate).toLocaleDateString()}</td>
                  <td>{st.actualStartDate ? new Date(st.actualStartDate).toLocaleDateString() : '-'}</td>
                  <td>{new Date(st.endDate).toLocaleDateString()}</td>
                  <td>
                    <button
                      className="sf-btn sf-btn-secondary sf-btn-sm"
                      onClick={() => navigate(`/projects/${st.taskId}/subtasks?drawer=${st.subTaskId}`)}
                    >
                      Open Drawer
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
