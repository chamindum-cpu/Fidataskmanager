import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Download,
  GanttChart,
  Plus,
  Trash2,
  List,
  LayoutGrid,
  Calendar as CalendarIcon,
  BarChart3,
  FileText,
  Paperclip,
  PanelRightOpen,
  Repeat,
  Clock,
  Flame,
  Upload,
  Save,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import DOMPurify from 'dompurify';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/axiosClient';
import ProjectChartsOverview from './ProjectChartsOverview';
import AddSubTaskModal from './AddSubTaskModal';
import SubtaskDrawer from './SubtaskDrawer';

const DEFAULT_COLUMNS = [
  { customStatusId: 'std-1', statusName: 'To Do', colorHex: '#F5C518', mappedStatusId: 1, isDefault: true },
  { customStatusId: 'std-2', statusName: 'In Progress', colorHex: '#18A5DD', mappedStatusId: 2, isDefault: true },
  { customStatusId: 'std-3', statusName: 'Completed', colorHex: '#71BD43', mappedStatusId: 3, isDefault: true },
];

export default function ProjectSubtasksPage() {
  const { projectId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [activeView, setActiveView] = useState('list'); // 'list' | 'board' | 'calendar' | 'charts' | 'docs' | 'files'
  const [showAdd, setShowAdd] = useState(false);
  const [parentId, setParentId] = useState(null);
  const [drawerSubTaskId, setDrawerSubTaskId] = useState(null);

  // Bulk Action Selection
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkDueDate, setBulkDueDate] = useState('');

  // Custom Status creation modal
  const [showAddStatus, setShowAddStatus] = useState(false);
  const [newStatusName, setNewStatusName] = useState('');
  const [newStatusColor, setNewStatusColor] = useState('#18A5DD');
  const [newStatusMapped, setNewStatusMapped] = useState(2);
  const [dragSubtask, setDragSubtask] = useState(null);

  // Calendar month state
  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  // Project Docs inline editor
  const [activeDoc, setActiveDoc] = useState(null);
  const [docTitle, setDocTitle] = useState('');
  const [docHtml, setDocHtml] = useState('');

  // Open drawer if ?drawer=123 is present in URL (e.g. from Command Palette)
  useEffect(() => {
    const d = searchParams.get('drawer');
    if (d) setDrawerSubTaskId(Number(d));
  }, [searchParams]);

  const closeDrawer = () => {
    setDrawerSubTaskId(null);
    if (searchParams.has('drawer')) {
      searchParams.delete('drawer');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const { data: users = [] } = useQuery({
    queryKey: ['assignable-users'],
    queryFn: async () => {
      try {
        return (await apiClient.get('/admin/users')).data;
      } catch {
        return [];
      }
    },
  });

  const { data: project } = useQuery({
    queryKey: ['project', projectId],
    queryFn: async () => (await apiClient.get(`/projects/${projectId}`)).data,
  });

  const { data: subtasks = [], isLoading } = useQuery({
    queryKey: ['subtasks', projectId],
    queryFn: async () => (await apiClient.get(`/subtasks/by-project/${projectId}`)).data,
  });

  const { data: metaList = [] } = useQuery({
    queryKey: ['subtask-meta-project', projectId],
    queryFn: async () => {
      try {
        return (await apiClient.get(`/subtask-extras/meta/by-project/${projectId}`)).data;
      } catch {
        return [];
      }
    },
  });

  const { data: customStatuses = [] } = useQuery({
    queryKey: ['custom-statuses', projectId],
    queryFn: async () => {
      try {
        return (await apiClient.get('/customizations/statuses', { params: { taskId: projectId } })).data;
      } catch {
        return [];
      }
    },
  });

  const { data: projectDocs = [] } = useQuery({
    queryKey: ['project-docs', projectId],
    enabled: activeView === 'docs',
    queryFn: async () => (await apiClient.get('/docs', { params: { taskId: projectId } })).data,
  });

  const { data: projectFiles = [] } = useQuery({
    queryKey: ['project-files', projectId],
    enabled: activeView === 'files',
    queryFn: async () => (await apiClient.get('/documents', { params: { taskId: projectId } })).data,
  });

  const { data: projectActivity = [] } = useQuery({
    queryKey: ['project-activity', projectId],
    enabled: activeView === 'charts',
    queryFn: async () => (await apiClient.get('/subtask-extras/activity', { params: { taskId: projectId, take: 30 } })).data,
  });

  const metaMap = useMemo(() => new Map(metaList.map((m) => [m.subTaskId, m])), [metaList]);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['subtasks', projectId] });
    qc.invalidateQueries({ queryKey: ['subtask-meta-project', projectId] });
  };

  const totalWeight = subtasks.reduce((s, x) => s + Number(x.weightageValue || 1), 0);
  const weightedProgress = totalWeight
    ? Math.round(subtasks.reduce((s, x) => s + Number(x.weightageValue || 1) * (x.completionPercentage || 0), 0) / totalWeight)
    : 0;
  const completedCount = subtasks.filter((s) => s.isComplete || s.completionPercentage === 100).length;

  const handleProgress = async (subTaskId, val) => {
    try {
      await apiClient.patch(`/subtasks/${subTaskId}/progress`, { completionPercentage: Number(val) });
      refresh();
    } catch {
      toast.error('Failed to update progress.');
    }
  };

  const handleExport = async () => {
    try {
      const res = await apiClient.get(`/projects/${projectId}/export`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `project-${projectId}-subtasks.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Export failed.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this subtask?')) return;
    try {
      await apiClient.delete(`/subtasks/${id}`);
      toast.success('Subtask deleted.');
      refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete subtask.');
    }
  };

  // Multi-Select Bulk Action Handler
  const toggleSelectOne = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === subtasks.length) setSelectedIds([]);
    else setSelectedIds(subtasks.map((s) => s.subTaskId));
  };

  const runBulkAction = async (action, intValue = null, dateValue = null) => {
    if (selectedIds.length === 0) return;
    if (action === 'DELETE' && !window.confirm(`Delete ${selectedIds.length} selected subtasks?`)) return;
    try {
      await apiClient.post('/subtask-extras/bulk', {
        subTaskIds: selectedIds,
        action,
        intValue,
        dateValue,
      });
      toast.success(`Updated ${selectedIds.length} subtasks.`);
      setSelectedIds([]);
      refresh();
    } catch {
      toast.error('Bulk update failed.');
    }
  };

  // Board Columns (Custom Statuses merged with standard columns)
  const boardColumns = useMemo(() => {
    if (customStatuses.length === 0) return DEFAULT_COLUMNS;
    return [
      ...DEFAULT_COLUMNS,
      ...customStatuses.map((cs) => ({ ...cs, isDefault: false })),
    ];
  }, [customStatuses]);

  const getSubtaskColumnId = (st) => {
    const m = metaMap.get(st.subTaskId);
    if (m?.customStatusId && customStatuses.some((c) => c.customStatusId === m.customStatusId)) {
      return m.customStatusId;
    }
    if (st.isComplete || st.completionPercentage === 100 || st.statusId === 3) return 'std-3';
    if (st.completionPercentage > 0 || st.statusId === 2) return 'std-2';
    return 'std-1';
  };

  const handleBoardDrop = async (col) => {
    if (!dragSubtask) return;
    const st = dragSubtask;
    setDragSubtask(null);

    const existingMeta = metaMap.get(st.subTaskId) || {};
    const targetPct = col.mappedStatusId === 3 ? 100 : col.mappedStatusId === 1 ? 0 : Math.max(50, st.completionPercentage || 50);

    try {
      await apiClient.put(`/subtask-extras/${st.subTaskId}/meta`, {
        estimatedHours: existingMeta.estimatedHours || 0,
        sprintPoints: existingMeta.sprintPoints || 0,
        sprintName: existingMeta.sprintName || null,
        recurrencePattern: existingMeta.recurrencePattern || 'NONE',
        customStatusId: col.isDefault ? null : Number(col.customStatusId),
      });
      if (targetPct !== st.completionPercentage) {
        await apiClient.patch(`/subtasks/${st.subTaskId}/progress`, { completionPercentage: targetPct });
      }
      toast.success(`Moved to ${col.statusName}`);
      refresh();
    } catch {
      toast.error('Failed to move subtask.');
    }
  };

  const handleCreateCustomStatus = async (e) => {
    e.preventDefault();
    if (!newStatusName.trim()) return;
    try {
      await apiClient.post('/customizations/statuses', {
        taskId: Number(projectId),
        statusName: newStatusName.trim(),
        colorHex: newStatusColor,
        mappedStatusId: Number(newStatusMapped),
        sortOrder: customStatuses.length + 1,
      });
      setNewStatusName('');
      setShowAddStatus(false);
      toast.success('Custom workflow stage added!');
      qc.invalidateQueries({ queryKey: ['custom-statuses', projectId] });
    } catch {
      toast.error('Could not add custom status.');
    }
  };

  const handleDeleteCustomStatus = async (id) => {
    try {
      await apiClient.delete(`/customizations/statuses/${id}`);
      qc.invalidateQueries({ queryKey: ['custom-statuses', projectId] });
    } catch {
      toast.error('Could not remove status.');
    }
  };

  // Docs Handlers
  const selectDocForEdit = (doc) => {
    setActiveDoc(doc);
    setDocTitle(doc?.title || '');
    setDocHtml(doc?.contentHtml || '');
  };

  const handleSaveDoc = async (e) => {
    e.preventDefault();
    if (!docTitle.trim()) return;
    try {
      await apiClient.post('/docs', {
        docId: activeDoc?.docId || null,
        taskId: Number(projectId),
        title: docTitle.trim(),
        contentHtml: docHtml,
      });
      toast.success('Project Doc saved!');
      qc.invalidateQueries({ queryKey: ['project-docs', projectId] });
    } catch {
      toast.error('Could not save Doc.');
    }
  };

  // File Upload Handler
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('File', file);
    fd.append('TaskId', projectId);
    try {
      await apiClient.post('/documents/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('File uploaded to project!');
      qc.invalidateQueries({ queryKey: ['project-files', projectId] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'File upload failed.');
    } finally {
      e.target.value = '';
    }
  };

  // Calendar Grid Builder
  const calendarDays = useMemo(() => {
    const year = calMonth.getFullYear();
    const month = calMonth.getMonth();
    const firstDayIdx = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDayIdx; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
    return cells;
  }, [calMonth]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingBottom: selectedIds.length > 0 ? 72 : 16 }}>
      {/* Project Header */}
      <div className="sf-card-glass" style={{ padding: '18px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="sf-icon-btn" onClick={() => navigate('/dashboard')}><ArrowLeft size={16} /></button>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 800 }}>{project?.taskName || `Project #${projectId}`}</h1>
            <p style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              Master: <strong>{project?.taskMasterName || '-'}</strong> · {subtasks.length} subtasks · Weighted Progress: <strong style={{ color: '#71BD43' }}>{weightedProgress}%</strong> ({completedCount} done)
            </p>
          </div>
        </div>

        <div className="page-header-actions">
          <button className="sf-btn sf-btn-secondary sf-btn-sm" onClick={handleExport}>
            <Download size={14} /> Export CSV
          </button>
          <button className="sf-btn sf-btn-primary sf-btn-sm" onClick={() => { setParentId(null); setShowAdd(true); }}>
            <Plus size={15} /> Add Sub Task
          </button>
        </div>
      </div>

      {/* ClickUp Unified Project View Bar */}
      <div className="sf-card" style={{ padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div className="tabs-scroll">
          {[
            { id: 'list', label: 'List', icon: List },
            { id: 'board', label: 'Board', icon: LayoutGrid },
            { id: 'gantt', label: 'Gantt & Dependencies', icon: GanttChart },
            { id: 'calendar', label: 'Calendar', icon: CalendarIcon },
            { id: 'charts', label: 'Charts & Burndown', icon: BarChart3 },
            { id: 'docs', label: 'Docs', icon: FileText },
            { id: 'files', label: 'Files', icon: Paperclip },
          ].map((v) => {
            const Icon = v.icon;
            return (
              <button
                key={v.id}
                type="button"
                className={`sf-btn sf-btn-sm ${activeView === v.id ? 'sf-btn-primary' : 'sf-btn-secondary'}`}
                onClick={() => {
                  if (v.id === 'gantt') navigate(`/projects/${projectId}/gantt`);
                  else setActiveView(v.id);
                }}
              >
                <Icon size={14} /> {v.label}
              </button>
            );
          })}
        </div>

        {activeView === 'board' && (
          <button type="button" className="sf-btn sf-btn-secondary sf-btn-sm" onClick={() => setShowAddStatus(true)}>
            <Plus size={14} /> Custom Status Column
          </button>
        )}
      </div>

      {/* Compact KPI Charts above List view */}
      {activeView === 'list' && subtasks.length > 0 && (
        <ProjectChartsOverview subtasks={subtasks} metaList={metaList} />
      )}

      {/* VIEW 1: LIST VIEW WITH MULTI-SELECT & DRAWER LAUNCH */}
      {activeView === 'list' && (
        <div className="sf-table-wrap">
          <table className="sf-table">
            <thead>
              <tr>
                <th style={{ width: 38 }}>
                  <input
                    type="checkbox"
                    checked={subtasks.length > 0 && selectedIds.length === subtasks.length}
                    onChange={toggleSelectAll}
                  />
                </th>
                <th>#</th>
                <th>Sub Task &amp; Metadata</th>
                <th>End Date</th>
                <th>Priority</th>
                <th>Agile / Est.</th>
                <th>Progress</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 30 }}>Loading subtasks...</td></tr>
              ) : subtasks.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 30, color: 'var(--text-muted)' }}>No subtasks yet. Click &quot;Add Sub Task&quot; to begin.</td></tr>
              ) : (
                subtasks.map((st, idx) => {
                  const m = metaMap.get(st.subTaskId);
                  const cs = m?.customStatusId ? customStatuses.find((c) => c.customStatusId === m.customStatusId) : null;
                  const trackedHrs = m?.trackedSeconds ? (m.trackedSeconds / 3600).toFixed(1) : '0.0';
                  const isChecked = selectedIds.includes(st.subTaskId);

                  return (
                    <tr
                      key={st.subTaskId}
                      style={{ background: isChecked ? 'rgba(24,165,221,0.08)' : undefined }}
                    >
                      <td>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectOne(st.subTaskId)}
                        />
                      </td>
                      <td>{st.parentSubTaskId ? `↳ ${idx + 1}` : idx + 1}</td>
                      <td style={{ paddingLeft: st.parentSubTaskId ? 28 : 12 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span
                            onClick={() => setDrawerSubTaskId(st.subTaskId)}
                            style={{ fontWeight: 600, cursor: 'pointer', color: 'var(--text-primary)' }}
                            title="Click to open Slide-Over Subtask Drawer"
                          >
                            {st.subTaskName}
                          </span>
                          {cs && (
                            <span
                              style={{
                                fontSize: 10.5,
                                fontWeight: 700,
                                padding: '2px 8px',
                                borderRadius: 999,
                                background: `${cs.colorHex}22`,
                                color: cs.colorHex,
                                border: `1px solid ${cs.colorHex}55`,
                              }}
                            >
                              {cs.statusName}
                            </span>
                          )}
                          {m?.recurrencePattern && m.recurrencePattern !== 'NONE' && (
                            <span className="sf-badge badge-progress" style={{ fontSize: 10, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                              <Repeat size={10} /> {m.recurrencePattern}
                            </span>
                          )}
                        </div>
                        <button
                          className="sf-btn sf-btn-ghost sf-btn-sm"
                          style={{ padding: '1px 6px', fontSize: 11, marginTop: 2 }}
                          onClick={() => { setParentId(st.subTaskId); setShowAdd(true); }}
                        >
                          + Add child
                        </button>
                      </td>
                      <td>{new Date(st.endDate).toLocaleDateString()}</td>
                      <td>
                        <span className={`sf-badge ${(st.priorityName || '').toLowerCase().includes('high') ? 'badge-high' : (st.priorityName || '').toLowerCase().includes('low') ? 'badge-low' : 'badge-medium'}`}>
                          {st.priorityName || 'Medium'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5, color: 'var(--text-secondary)' }}>
                          <span title="Tracked / Estimated Hours" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <Clock size={12} color="#18A5DD" /> {trackedHrs}/{m?.estimatedHours || 0}h
                          </span>
                          {(m?.sprintPoints || 0) > 0 && (
                            <span className="sf-badge badge-todo" style={{ fontSize: 10.5, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                              <Flame size={10} color="#E34422" /> {m.sprintPoints} pts
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={5}
                            defaultValue={st.completionPercentage}
                            key={st.completionPercentage}
                            onMouseUp={(e) => handleProgress(st.subTaskId, e.target.value)}
                            style={{ width: 84 }}
                          />
                          <span style={{ fontWeight: 600, fontSize: 12 }}>{st.completionPercentage}%</span>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            className="sf-btn sf-btn-primary sf-btn-sm"
                            onClick={() => setDrawerSubTaskId(st.subTaskId)}
                            title="Open Slide-Over Drawer"
                          >
                            <PanelRightOpen size={13} /> Drawer
                          </button>
                          <button className="sf-btn sf-btn-danger sf-btn-sm" onClick={() => handleDelete(st.subTaskId)}>
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* VIEW 2: CUSTOM STATUS WORKFLOW KANBAN BOARD */}
      {activeView === 'board' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 14, alignItems: 'start' }}>
          {boardColumns.map((col) => {
            const colTasks = subtasks.filter((st) => getSubtaskColumnId(st) === col.customStatusId);
            return (
              <div
                key={col.customStatusId}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleBoardDrop(col)}
                className="sf-card"
                style={{ padding: 12, background: 'var(--bg-disabled)', minHeight: 260 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13 }}>
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: col.colorHex }} />
                    {col.statusName}
                    <span className="sf-badge badge-todo">{colTasks.length}</span>
                  </div>
                  {!col.isDefault && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCustomStatus(col.customStatusId)}
                      style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                      title="Remove custom column"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {colTasks.map((st) => {
                    const m = metaMap.get(st.subTaskId);
                    return (
                      <div
                        key={st.subTaskId}
                        draggable
                        onDragStart={() => setDragSubtask(st)}
                        onClick={() => setDrawerSubTaskId(st.subTaskId)}
                        className="sf-card sf-card-hover"
                        style={{ padding: 12, cursor: 'grab', display: 'flex', flexDirection: 'column', gap: 8 }}
                      >
                        <div style={{ fontWeight: 700, fontSize: 13 }}>{st.subTaskName}</div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, color: 'var(--text-muted)' }}>
                          <span>Due {new Date(st.endDate).toLocaleDateString()}</span>
                          <strong style={{ color: '#71BD43' }}>{st.completionPercentage}%</strong>
                        </div>
                        {m && (m.estimatedHours > 0 || m.sprintPoints > 0) && (
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', fontSize: 11 }}>
                            {m.estimatedHours > 0 && <span className="sf-badge badge-progress">{m.estimatedHours}h est</span>}
                            {m.sprintPoints > 0 && <span className="sf-badge badge-todo">{m.sprintPoints} pts</span>}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 3: PROJECT CALENDAR VIEW */}
      {activeView === 'calendar' && (
        <div className="sf-card" style={{ padding: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <strong style={{ fontSize: 16 }}>
              {calMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}
            </strong>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                className="sf-btn sf-btn-secondary sf-btn-sm"
                onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1))}
              >
                <ChevronLeft size={14} /> Prev
              </button>
              <button
                className="sf-btn sf-btn-secondary sf-btn-sm"
                onClick={() => { const d = new Date(); setCalMonth(new Date(d.getFullYear(), d.getMonth(), 1)); }}
              >
                Today
              </button>
              <button
                className="sf-btn sf-btn-secondary sf-btn-sm"
                onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1))}
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textAlign: 'center', paddingBottom: 6 }}>
                {d}
              </div>
            ))}
            {calendarDays.map((day, i) => {
              if (!day) return <div key={`empty-${i}`} style={{ minHeight: 88, background: 'var(--bg-disabled)', borderRadius: 8, opacity: 0.45 }} />;
              const dayTasks = subtasks.filter((s) => {
                const ed = new Date(s.endDate);
                return ed.getFullYear() === day.getFullYear() && ed.getMonth() === day.getMonth() && ed.getDate() === day.getDate();
              });
              return (
                <div
                  key={day.toISOString()}
                  style={{
                    minHeight: 92,
                    padding: 6,
                    borderRadius: 10,
                    border: '1px solid var(--border)',
                    background: 'var(--bg-card)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-secondary)' }}>{day.getDate()}</div>
                  {dayTasks.map((t) => (
                    <div
                      key={t.subTaskId}
                      onClick={() => setDrawerSubTaskId(t.subTaskId)}
                      style={{
                        fontSize: 11,
                        padding: '3px 6px',
                        borderRadius: 6,
                        cursor: 'pointer',
                        background: t.completionPercentage === 100 ? 'rgba(113,189,67,0.18)' : 'rgba(24,165,221,0.16)',
                        color: t.completionPercentage === 100 ? '#71BD43' : '#18A5DD',
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                      title={t.subTaskName}
                    >
                      {t.subTaskName}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 4: CHARTS, BURNDOWN & PROJECT ACTIVITY FEED */}
      {activeView === 'charts' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <ProjectChartsOverview subtasks={subtasks} metaList={metaList} showAgileCharts />
          <div className="sf-card" style={{ padding: 18 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Recent Project Activity Timeline</h3>
            {projectActivity.length === 0 ? (
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>No activity recorded yet for this project.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {projectActivity.map((a) => (
                  <div key={a.activityId} style={{ padding: '8px 12px', borderRadius: 8, background: 'var(--bg-disabled)', fontSize: 12.5, display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                    <span><strong>{a.userFullName}</strong> — {a.summary}</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: 11.5 }}>{new Date(a.createdAt).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW 5: EMBEDDED COLLABORATIVE PROJECT DOCS */}
      {activeView === 'docs' && (
        <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 16, alignItems: 'start' }}>
          <div className="sf-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button
              type="button"
              className="sf-btn sf-btn-primary sf-btn-sm"
              onClick={() => selectDocForEdit(null)}
            >
              <Plus size={14} /> New Project Doc
            </button>
            {projectDocs.length === 0 ? (
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)', paddingTop: 8 }}>No docs yet for this project.</div>
            ) : (
              projectDocs.map((d) => (
                <div
                  key={d.docId}
                  onClick={() => selectDocForEdit(d)}
                  style={{
                    padding: '9px 10px',
                    borderRadius: 8,
                    cursor: 'pointer',
                    background: activeDoc?.docId === d.docId ? 'rgba(113,189,67,0.14)' : 'var(--bg-disabled)',
                    fontWeight: 600,
                    fontSize: 13,
                  }}
                >
                  <div>{d.title}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 400 }}>
                    Updated {new Date(d.updatedAt).toLocaleDateString()}
                  </div>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleSaveDoc} className="sf-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <input
                className="sf-input"
                style={{ fontSize: 16, fontWeight: 700 }}
                placeholder="Document Title (e.g. Project Kickoff Notes, Architecture Spec)..."
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                required
              />
              <button type="submit" className="sf-btn sf-btn-primary sf-btn-sm">
                <Save size={14} /> Save Doc
              </button>
            </div>
            <textarea
              className="sf-textarea"
              rows={12}
              placeholder="Write HTML or plain project documentation, SOPs, meeting notes..."
              value={docHtml}
              onChange={(e) => setDocHtml(e.target.value)}
            />
            {docHtml && (
              <div style={{ padding: 14, borderRadius: 10, background: 'var(--bg-disabled)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>LIVE PREVIEW</div>
                <div style={{ fontSize: 13.5, lineHeight: 1.6 }} dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(docHtml.replace(/\n/g, '<br/>')) }} />
              </div>
            )}
          </form>
        </div>
      )}

      {/* VIEW 6: PROJECT FILES & ATTACHMENTS */}
      {activeView === 'files' && (
        <div className="sf-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 700 }}>Project Files &amp; Attachments</h3>
              <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Centralized repository for PDFs, specs, and deliverables attached to this project</p>
            </div>
            <label className="sf-btn sf-btn-primary sf-btn-sm" style={{ cursor: 'pointer' }}>
              <Upload size={14} /> Upload File
              <input type="file" hidden onChange={handleFileUpload} />
            </label>
          </div>

          {projectFiles.length === 0 ? (
            <div style={{ padding: 30, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
              No files uploaded to this project yet.
            </div>
          ) : (
            <div className="sf-table-wrap">
              <table className="sf-table">
                <thead>
                  <tr><th>File Name</th><th>Type</th><th>Size</th><th>Uploaded</th><th>Action</th></tr>
                </thead>
                <tbody>
                  {projectFiles.map((f) => (
                    <tr key={f.documentId}>
                      <td style={{ fontWeight: 600 }}>{f.originalName}</td>
                      <td>{f.mimeType}</td>
                      <td>{Math.round((f.sizeBytes || 0) / 1024)} KB</td>
                      <td>{new Date(f.createdAt || Date.now()).toLocaleDateString()}</td>
                      <td>
                        <a
                          href={`/api/v1/documents/${f.documentId}/download`}
                          target="_blank"
                          rel="noreferrer"
                          className="sf-btn sf-btn-secondary sf-btn-sm"
                        >
                          <Download size={13} /> Download
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* FLOATING CLICKUP BULK ACTION TOOLBAR */}
      {selectedIds.length > 0 && (
        <div
          className="sf-card"
          style={{
            position: 'fixed',
            bottom: 20,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 990,
            padding: '10px 18px',
            background: '#1A1A1A',
            color: '#fff',
            borderRadius: 999,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            boxShadow: '0 18px 44px rgba(0,0,0,0.34)',
            flexWrap: 'wrap',
          }}
        >
          <span style={{ fontSize: 12.5, fontWeight: 700, color: '#71BD43' }}>
            {selectedIds.length} Selected
          </span>

          <select
            className="sf-select"
            style={{ width: 132, padding: '4px 8px', fontSize: 12 }}
            defaultValue=""
            onChange={(e) => { if (e.target.value) { runBulkAction('STATUS', Number(e.target.value)); e.target.value = ''; } }}
          >
            <option value="">Set Status...</option>
            <option value="1">To Do (0%)</option>
            <option value="2">In Progress</option>
            <option value="3">Completed (100%)</option>
          </select>

          <select
            className="sf-select"
            style={{ width: 132, padding: '4px 8px', fontSize: 12 }}
            defaultValue=""
            onChange={(e) => { if (e.target.value) { runBulkAction('PRIORITY', Number(e.target.value)); e.target.value = ''; } }}
          >
            <option value="">Set Priority...</option>
            <option value="1">High</option>
            <option value="2">Medium</option>
            <option value="3">Low</option>
          </select>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <input
              type="date"
              className="sf-input"
              style={{ width: 138, padding: '4px 8px', fontSize: 12 }}
              value={bulkDueDate}
              onChange={(e) => setBulkDueDate(e.target.value)}
            />
            {bulkDueDate && (
              <button
                type="button"
                className="sf-btn sf-btn-secondary sf-btn-sm"
                onClick={() => runBulkAction('DUEDATE', null, bulkDueDate)}
              >
                Apply Date
              </button>
            )}
          </div>

          <button type="button" className="sf-btn sf-btn-danger sf-btn-sm" onClick={() => runBulkAction('DELETE')}>
            <Trash2 size={13} /> Delete
          </button>

          <button
            type="button"
            onClick={() => setSelectedIds([])}
            style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer' }}
            title="Clear Selection"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Custom Status Creation Modal */}
      {showAddStatus && (
        <div className="sf-modal-backdrop" onClick={() => setShowAddStatus(false)}>
          <form
            onSubmit={handleCreateCustomStatus}
            className="sf-card"
            style={{ width: '100%', maxWidth: 420, padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ fontSize: 16, fontWeight: 800 }}>Add Custom Workflow Stage</h3>
            <div>
              <label className="sf-label">Stage Name *</label>
              <input
                className="sf-input"
                placeholder="e.g. QA Testing, Client Approval, Blocked"
                value={newStatusName}
                onChange={(e) => setNewStatusName(e.target.value)}
                required
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label className="sf-label">Badge Color</label>
                <input
                  type="color"
                  className="sf-input"
                  style={{ height: 38, padding: 4 }}
                  value={newStatusColor}
                  onChange={(e) => setNewStatusColor(e.target.value)}
                />
              </div>
              <div>
                <label className="sf-label">Maps to Progress State</label>
                <select className="sf-select" value={newStatusMapped} onChange={(e) => setNewStatusMapped(e.target.value)}>
                  <option value={1}>To Do (0%)</option>
                  <option value={2}>In Progress</option>
                  <option value={3}>Completed (100%)</option>
                </select>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
              <button type="button" className="sf-btn sf-btn-secondary sf-btn-sm" onClick={() => setShowAddStatus(false)}>Cancel</button>
              <button type="submit" className="sf-btn sf-btn-primary sf-btn-sm">Create Stage</button>
            </div>
          </form>
        </div>
      )}

      {/* Slide-Over ClickUp Subtask Drawer */}
      {drawerSubTaskId && (
        <SubtaskDrawer
          subTaskId={drawerSubTaskId}
          projectId={projectId}
          customStatuses={customStatuses}
          users={users}
          onClose={closeDrawer}
          onUpdated={refresh}
        />
      )}

      {showAdd && (
        <AddSubTaskModal
          projectId={projectId}
          parentId={parentId}
          existingSubtasks={subtasks}
          users={users}
          onClose={() => { setShowAdd(false); setParentId(null); }}
          onSaved={refresh}
        />
      )}
    </div>
  );
}
