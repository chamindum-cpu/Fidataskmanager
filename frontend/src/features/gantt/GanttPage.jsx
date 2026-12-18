import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  AlertTriangle,
  Search,
  CalendarDays,
  CheckCircle2,
  Clock,
  Layers,
  X,
  Save,
  Link2,
  Plus,
  Download,
  Crosshair,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmContext';
import './GanttPage.css';

const DAY_MS = 86_400_000;
const ROW_H = 48;

const startOfDay = (d) => {
  const dt = new Date(d);
  return new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
};

const addDays = (d, n) => new Date(d.getTime() + n * DAY_MS);

const toDateTimeLocal = (val) => {
  if (!val) return '';
  const dt = new Date(val);
  const pad = (n) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
};

export default function GanttPage() {
  const { projectId } = useParams();
  const { isAdmin } = useAuth();
  const { confirm } = useConfirm();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [zoom, setZoom] = useState('week');
  const [criticalOnly, setCriticalOnly] = useState(false);
  const [showDeps, setShowDeps] = useState(true);
  const [search, setSearch] = useState('');
  const [hoverInfo, setHoverInfo] = useState(null);
  const [dragState, setDragState] = useState(null);

  // Interactive dependency linking state (both click-to-link AND drag-to-draw line!)
  const [linkSource, setLinkSource] = useState(null);
  const [drawLink, setDrawLink] = useState(null); // { sourceNode, x1, y1, x2, y2, hoverTargetId }
  const canvasRef = useRef(null);

  // Schedule + Progress + Dependencies editor modal
  const [editingNode, setEditingNode] = useState(null);
  const [scheduleForm, setScheduleForm] = useState({
    startDate: '',
    endDate: '',
    actualStartDate: '',
    actualEndDate: '',
    completionPercentage: 0,
    dependsOnIds: [],
  });
  const [savingSchedule, setSavingSchedule] = useState(false);

  // Quick Add Subtask modal directly from Gantt
  const [showAddTask, setShowAddTask] = useState(false);
  const [showDepModal, setShowDepModal] = useState(false);
  const [depPair, setDepPair] = useState({ fromId: '', toId: '' });
  const [newTask, setNewTask] = useState({
    subTaskName: '',
    priorityId: 2,
    weightageValue: 1,
    startDate: new Date().toISOString().slice(0, 10),
    endDate: addDays(new Date(), 3).toISOString().slice(0, 10),
  });

  const rightPaneRef = useRef(null);
  const [paneWidth, setPaneWidth] = useState(900);

  const { data, isLoading } = useQuery({
    queryKey: ['gantt', projectId],
    queryFn: async () => (await apiClient.get(`/projects/${projectId}/gantt`)).data,
  });

  const { data: projectAccess } = useQuery({
    queryKey: ['project-access', projectId],
    retry: false,
    queryFn: async () => {
      try {
        return (await apiClient.get(`/projects/${projectId}/access`)).data;
      } catch {
        return null;
      }
    },
  });

  const canManageGantt = isAdmin || Boolean(projectAccess?.isOwner) || Boolean(projectAccess?.canManageGantt);

  const rawNodes = data?.nodes || [];

  useEffect(() => {
    const el = rightPaneRef.current;
    if (!el) return;
    const update = () => setPaneWidth(el.clientWidth || 900);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [rawNodes.length]);

  const nodes = useMemo(() => {
    return rawNodes.filter((n) => {
      if (criticalOnly && !n.isCritical) return false;
      if (search && !n.name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [rawNodes, criticalOnly, search]);

  const { originDate, totalDays, dayWidth, daysArray, todayOffset } = useMemo(() => {
    const baseColW = zoom === 'day' ? 54 : zoom === 'week' ? 36 : 22;
    const minColsToFill = Math.max(14, Math.ceil(paneWidth / baseColW));

    if (rawNodes.length === 0) {
      const today = startOfDay(new Date());
      const colW = Math.max(baseColW, paneWidth / minColsToFill);
      return {
        originDate: today,
        totalDays: minColsToFill,
        dayWidth: colW,
        daysArray: Array.from({ length: minColsToFill }, (_, i) => addDays(today, i)),
        todayOffset: 0,
      };
    }

    const starts = rawNodes.map((n) => startOfDay(n.startDate).getTime());
    const ends = rawNodes.map((n) => startOfDay(n.endDate).getTime());
    const minTs = Math.min(...starts);
    const maxTs = Math.max(...ends);

    const origin = addDays(new Date(minTs), -2);
    const dataSpan = Math.ceil((maxTs - minTs) / DAY_MS) + 6;
    const span = Math.min(Math.max(dataSpan, minColsToFill), 365);
    const colW = span * baseColW < paneWidth ? paneWidth / span : baseColW;
    const arr = Array.from({ length: span }, (_, i) => addDays(origin, i));
    const todayTs = startOfDay(new Date()).getTime();
    const todayDiff = (todayTs - origin.getTime()) / DAY_MS;

    return {
      originDate: origin,
      totalDays: span,
      dayWidth: colW,
      daysArray: arr,
      todayOffset: todayDiff >= 0 && todayDiff <= span ? todayDiff * colW : null,
    };
  }, [rawNodes, zoom, paneWidth]);

  const refreshGantt = () => {
    qc.invalidateQueries({ queryKey: ['gantt', projectId] });
    qc.invalidateQueries({ queryKey: ['subtasks', projectId] });
  };

  const saveSchedule = async (subTaskId, startDate, endDate, actualStartDate = null, actualEndDate = null) => {
    try {
      await apiClient.patch(`/subtasks/${subTaskId}/schedule`, {
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
        actualStartDate: actualStartDate ? new Date(actualStartDate).toISOString() : null,
        actualEndDate: actualEndDate ? new Date(actualEndDate).toISOString() : null,
      });
      toast.success('Schedule updated & Critical Path recalculated.');
      refreshGantt();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update schedule.');
    }
  };

  const connectDependency = async (predecessorNode, targetNode) => {
    if (predecessorNode.subTaskId === targetNode.subTaskId) {
      toast.error('A task cannot depend on itself.');
      return;
    }
    const existing = targetNode.dependsOnIds || [];
    if (existing.includes(predecessorNode.subTaskId)) {
      toast('Dependency already exists.');
      setLinkSource(null);
      return;
    }
    try {
      const nextIds = [...existing, predecessorNode.subTaskId];
      await apiClient.put(`/subtasks/${targetNode.subTaskId}/dependencies`, { ids: nextIds });
      toast.success(`Linked "${predecessorNode.name}" → "${targetNode.name}"`);
      setLinkSource(null);
      refreshGantt();
    } catch (err) {
      const status = err.response?.status;
      const msg = status === 403
        ? '403 Forbidden — please Stop & press F5 on FidaTaskManager.Api in Visual Studio to apply the latest API update.'
        : (err.response?.data?.message || 'Could not connect dependency.');
      toast.error(msg);
    }
  };

  const removeDependency = async (predId, targetNode) => {
    const nextIds = (targetNode.dependsOnIds || []).filter((id) => id !== predId);
    try {
      await apiClient.put(`/subtasks/${targetNode.subTaskId}/dependencies`, { ids: nextIds });
      toast.success('Dependency removed.');
      refreshGantt();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not remove dependency.');
    }
  };

  // Live drag-to-draw SVG dependency line listeners
  useEffect(() => {
    if (!drawLink) return;

    const onMove = (e) => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      const x2 = e.clientX - rect.left;
      const y2 = e.clientY - rect.top;
      const rowIdx = Math.floor(y2 / ROW_H);
      const targetNode = nodes[rowIdx];
      const hoverTargetId =
        targetNode && targetNode.subTaskId !== drawLink.sourceNode.subTaskId
          ? targetNode.subTaskId
          : null;
      setDrawLink((prev) => (prev ? { ...prev, x2, y2, hoverTargetId } : null));
    };

    const onUp = () => {
      if (drawLink.hoverTargetId) {
        const targetNode = nodes.find((n) => n.subTaskId === drawLink.hoverTargetId);
        if (targetNode) {
          connectDependency(drawLink.sourceNode, targetNode);
        }
      }
      setDrawLink(null);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [drawLink, nodes]);

  // Drag-to-move and drag-to-resize mouse listeners
  useEffect(() => {
    if (!dragState) return;

    const onMove = (e) => {
      const dx = e.clientX - dragState.startX;
      const deltaDays = Math.round(dx / dayWidth);
      setDragState((prev) => (prev ? { ...prev, deltaDays } : null));
    };

    const onUp = () => {
      if (dragState.deltaDays !== 0) {
        let nextStart = new Date(dragState.origStart);
        let nextEnd = new Date(dragState.origEnd);

        if (dragState.mode === 'move') {
          nextStart = addDays(nextStart, dragState.deltaDays);
          nextEnd = addDays(nextEnd, dragState.deltaDays);
        } else if (dragState.mode === 'left') {
          const candidate = addDays(nextStart, dragState.deltaDays);
          if (candidate <= nextEnd) nextStart = candidate;
        } else if (dragState.mode === 'right') {
          const candidate = addDays(nextEnd, dragState.deltaDays);
          if (candidate >= nextStart) nextEnd = candidate;
        }

        saveSchedule(dragState.subTaskId, nextStart, nextEnd);
      }
      setDragState(null);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [dragState, dayWidth]);

  const openScheduleEditor = (node) => {
    setEditingNode(node);
    setScheduleForm({
      startDate: toDateTimeLocal(node.startDate),
      endDate: toDateTimeLocal(node.endDate),
      actualStartDate: toDateTimeLocal(node.actualStartDate),
      actualEndDate: toDateTimeLocal(node.actualEndDate),
      completionPercentage: node.completionPercentage || 0,
      dependsOnIds: node.dependsOnIds || [],
    });
  };

  const toggleDepInForm = (depId) => {
    setScheduleForm((prev) => {
      const exists = prev.dependsOnIds.includes(depId);
      return {
        ...prev,
        dependsOnIds: exists
          ? prev.dependsOnIds.filter((id) => id !== depId)
          : [...prev.dependsOnIds, depId],
      };
    });
  };

  const handleModalSave = async (e) => {
    e.preventDefault();
    if (!editingNode) return;
    setSavingSchedule(true);
    try {
      await apiClient.patch(`/subtasks/${editingNode.subTaskId}/schedule`, {
        startDate: new Date(scheduleForm.startDate).toISOString(),
        endDate: new Date(scheduleForm.endDate).toISOString(),
        actualStartDate: scheduleForm.actualStartDate ? new Date(scheduleForm.actualStartDate).toISOString() : null,
        actualEndDate: scheduleForm.actualEndDate ? new Date(scheduleForm.actualEndDate).toISOString() : null,
      });

      if (Number(scheduleForm.completionPercentage) !== editingNode.completionPercentage) {
        await apiClient.patch(`/subtasks/${editingNode.subTaskId}/progress`, {
          completionPercentage: Number(scheduleForm.completionPercentage),
        });
      }

      await apiClient.put(`/subtasks/${editingNode.subTaskId}/dependencies`, {
        ids: scheduleForm.dependsOnIds,
      });

      toast.success('Schedule, progress & dependencies saved.');
      refreshGantt();
      setEditingNode(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save changes.');
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleAddSubtask = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post('/subtasks', {
        taskId: Number(projectId),
        subTaskName: newTask.subTaskName,
        priorityId: Number(newTask.priorityId),
        weightageValue: Number(newTask.weightageValue),
        startDate: newTask.startDate,
        endDate: newTask.endDate,
        isBudgeted: false,
        isComplete: false,
      });
      toast.success('Subtask added to Gantt.');
      setShowAddTask(false);
      setNewTask({ ...newTask, subTaskName: '' });
      refreshGantt();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not add subtask.');
    }
  };

  const handleExport = async () => {
    try {
      const res = await apiClient.get(`/projects/${projectId}/export`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `project-${projectId}-gantt.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Export failed.');
    }
  };

  const scrollToToday = () => {
    if (todayOffset !== null && rightPaneRef.current) {
      rightPaneRef.current.scrollTo({ left: Math.max(0, todayOffset - paneWidth / 2), behavior: 'smooth' });
    } else {
      toast('Today is outside the current project date range.');
    }
  };

  const barCoords = useMemo(() => {
    const map = {};
    nodes.forEach((n, idx) => {
      let sDate = new Date(n.startDate);
      let eDate = new Date(n.endDate);

      if (dragState && dragState.subTaskId === n.subTaskId && dragState.deltaDays !== 0) {
        if (dragState.mode === 'move') {
          sDate = addDays(sDate, dragState.deltaDays);
          eDate = addDays(eDate, dragState.deltaDays);
        } else if (dragState.mode === 'left') {
          const cand = addDays(sDate, dragState.deltaDays);
          if (cand <= eDate) sDate = cand;
        } else if (dragState.mode === 'right') {
          const cand = addDays(eDate, dragState.deltaDays);
          if (cand >= sDate) eDate = cand;
        }
      }

      const s = startOfDay(sDate).getTime();
      const e = startOfDay(eDate).getTime();
      const startOff = Math.max(0, (s - originDate.getTime()) / DAY_MS);
      const dur = Math.max(1, Math.ceil((e - s) / DAY_MS) + 1);
      map[n.subTaskId] = {
        idx,
        left: startOff * dayWidth,
        width: Math.max(26, dur * dayWidth),
        y: idx * ROW_H + ROW_H / 2,
        previewStart: sDate,
        previewEnd: eDate,
        previewDays: dur,
      };
    });
    return map;
  }, [nodes, originDate, dayWidth, dragState]);

  if (isLoading) {
    return (
      <div className="sf-card" style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>
        Calculating Gantt Timeline &amp; Critical Path...
      </div>
    );
  }

  const criticalCount = rawNodes.filter((n) => n.isCritical).length;
  const avgCompletion = rawNodes.length
    ? Math.round(rawNodes.reduce((s, n) => s + (n.completionPercentage || 0), 0) / rawNodes.length)
    : 0;
  const canvasWidth = totalDays * dayWidth;

  return (
    <div className="gantt-shell">
      {/* Header */}
      <div className="sf-card-glass page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="sf-icon-btn" onClick={() => navigate(`/projects/${projectId}/subtasks`)} title="Back to Subtasks">
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 style={{ fontSize: 21, fontWeight: 800 }}>Gantt Chart &amp; Critical Path</h1>
            <p style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              {data?.taskName} · Drag bars/edges to reschedule · Click connector dot to link dependencies · Double-click for exact Date/Time
            </p>
          </div>
        </div>
        <div className="page-header-actions">
          {canManageGantt ? (
            <button
              className="sf-btn sf-btn-secondary sf-btn-sm"
              style={{ borderColor: '#18A5DD', color: '#18A5DD' }}
              onClick={() => setShowDepModal(true)}
            >
              <Link2 size={14} /> Connect Dependency
            </button>
          ) : (
            <span className="sf-badge badge-todo">View-Only Gantt</span>
          )}
          <button className="sf-btn sf-btn-secondary sf-btn-sm" onClick={scrollToToday}>
            <Crosshair size={14} /> Today
          </button>
          <button className="sf-btn sf-btn-secondary sf-btn-sm" onClick={handleExport}>
            <Download size={14} /> Export
          </button>
          {canManageGantt && (
            <button className="sf-btn sf-btn-primary sf-btn-sm" onClick={() => setShowAddTask(true)}>
              <Plus size={14} /> Add Task
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="kpi-grid">
        <div className="sf-card kpi-card">
          <div>
            <div className="kpi-label">Total Subtasks</div>
            <div className="kpi-value">{rawNodes.length}</div>
          </div>
          <div className="kpi-icon" style={{ background: 'rgba(26,26,26,0.08)', color: 'var(--text-primary)' }}><Layers size={20} /></div>
        </div>
        <div className="sf-card kpi-card">
          <div>
            <div className="kpi-label">Critical Tasks</div>
            <div className="kpi-value" style={{ color: '#E34422' }}>{criticalCount}</div>
          </div>
          <div className="kpi-icon" style={{ background: 'rgba(227,68,34,0.12)', color: '#E34422' }}><AlertTriangle size={20} /></div>
        </div>
        <div className="sf-card kpi-card">
          <div>
            <div className="kpi-label">Critical Duration</div>
            <div className="kpi-value" style={{ color: '#18A5DD' }}>{data?.criticalPathDurationDays ?? 0}d</div>
          </div>
          <div className="kpi-icon" style={{ background: 'rgba(24,165,221,0.12)', color: '#18A5DD' }}><Clock size={20} /></div>
        </div>
        <div className="sf-card kpi-card">
          <div>
            <div className="kpi-label">Avg Completion</div>
            <div className="kpi-value" style={{ color: '#71BD43' }}>{avgCompletion}%</div>
          </div>
          <div className="kpi-icon" style={{ background: 'rgba(113,189,67,0.14)', color: '#71BD43' }}><CheckCircle2 size={20} /></div>
        </div>
      </div>

      {/* Active Dependency Linking Banner */}
      {linkSource && (
        <div className="gantt-link-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Link2 size={16} />
            <span>
              Connecting dependency from <strong>&quot;{linkSource.name}&quot;</strong> — click any target task bar to link it as a dependent task.
            </span>
          </div>
          <button className="sf-btn sf-btn-secondary sf-btn-sm" onClick={() => setLinkSource(null)}>
            Cancel Linking
          </button>
        </div>
      )}

      {/* Controls Toolbar */}
      <div className="sf-card gantt-toolbar">
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <CalendarDays size={16} color="var(--text-muted)" />
          {[
            { id: 'day', label: 'Day' },
            { id: 'week', label: 'Week' },
            { id: 'month', label: 'Compact' },
          ].map((z) => (
            <button
              key={z.id}
              className={`sf-btn sf-btn-sm ${zoom === z.id ? 'sf-btn-primary' : 'sf-btn-secondary'}`}
              onClick={() => setZoom(z.id)}
            >
              {z.label}
            </button>
          ))}
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, marginLeft: 6, cursor: 'pointer' }}>
            <input type="checkbox" checked={criticalOnly} onChange={(e) => setCriticalOnly(e.target.checked)} />
            Critical Only
          </label>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, marginLeft: 6, cursor: 'pointer' }}>
            <input type="checkbox" checked={showDeps} onChange={(e) => setShowDeps(e.target.checked)} />
            Dependency Arrows
          </label>
        </div>

        <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: 260 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: 11, color: 'var(--text-muted)' }} />
          <input
            className="sf-input"
            style={{ paddingLeft: 32 }}
            placeholder="Filter subtasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Split Gantt Board */}
      {nodes.length === 0 ? (
        <div className="sf-card" style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
          No subtasks match the current filter.
        </div>
      ) : (
        <div className="gantt-board">
          {/* Left Sticky Task List */}
          <div className="gantt-left">
            <div className="gantt-left-header">
              <span>Subtask</span>
              <span style={{ textAlign: 'center' }}>Done</span>
              <span className="gantt-hide-sm" style={{ textAlign: 'right' }}>Actions</span>
            </div>
            {nodes.map((n, idx) => (
              <div key={n.subTaskId} className="gantt-left-row">
                <div
                  className="gantt-task-name"
                  style={{ paddingLeft: n.parentSubTaskId ? 14 : 0 }}
                  onClick={() => navigate(`/subtasks/${n.subTaskId}`)}
                  title={`Click to open ${n.name}`}
                >
                  <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>{idx + 1}.</span>
                  {n.isCritical && <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#E34422', flexShrink: 0 }} />}
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{n.name}</span>
                </div>
                <div style={{ textAlign: 'center', fontSize: 11.5, fontWeight: 700, color: n.completionPercentage === 100 ? '#71BD43' : 'var(--text-secondary)' }}>
                  {n.completionPercentage}%
                </div>
                <div className="gantt-hide-sm" style={{ display: 'flex', justifyContent: 'flex-end', gap: 4 }}>
                  <button
                    className="gantt-edit-btn"
                    onClick={() => setLinkSource(n)}
                    title="Connect Dependency from this task"
                  >
                    <Link2 size={12} />
                  </button>
                  <button
                    className="gantt-edit-btn"
                    onClick={() => openScheduleEditor(n)}
                    title="Edit Date, Time & Dependencies"
                  >
                    <Clock size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Right Scrollable Timeline */}
          <div className="gantt-right" ref={rightPaneRef}>
            <div style={{ width: Math.max(canvasWidth, paneWidth) }}>
              {/* Calendar Header */}
              <div className="gantt-timeline-header">
                {daysArray.map((d, i) => {
                  const isWknd = d.getDay() === 0 || d.getDay() === 6;
                  const isToday = startOfDay(new Date()).getTime() === d.getTime();
                  const showMonth = i === 0 || d.getDate() === 1;
                  const showDayNum = zoom !== 'month' || d.getDate() % 3 === 1 || showMonth;
                  return (
                    <div
                      key={i}
                      className={`gantt-day-cell ${isWknd ? 'weekend' : ''} ${isToday ? 'today' : ''}`}
                      style={{ width: dayWidth }}
                    >
                      <span style={{ fontSize: 9.5, fontWeight: 700, textTransform: 'uppercase', opacity: showMonth ? 1 : 0.45 }}>
                        {showMonth ? d.toLocaleDateString('en-US', { month: 'short' }) : d.toLocaleDateString('en-US', { weekday: 'narrow' })}
                      </span>
                      <span>{showDayNum ? d.getDate() : ''}</span>
                    </div>
                  );
                })}
              </div>

              {/* Rows + Grid + SVG Dependencies */}
              <div className="gantt-rows-canvas" ref={canvasRef} style={{ height: nodes.length * ROW_H }}>
                <div className="gantt-grid-bg">
                  {daysArray.map((d, i) => {
                    const isWknd = d.getDay() === 0 || d.getDay() === 6;
                    return <div key={i} className={`gantt-grid-col ${isWknd ? 'weekend' : ''}`} style={{ width: dayWidth }} />;
                  })}
                </div>

                {todayOffset !== null && <div className="gantt-today-line" style={{ left: todayOffset }} />}

                {/* SVG Dependency Arrows (clickable to unlink) */}
                {showDeps && (
                  <svg className="gantt-svg-layer" width={Math.max(canvasWidth, paneWidth)} height={nodes.length * ROW_H}>
                    <defs>
                      <marker id="gantt-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                        <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
                      </marker>
                      <marker id="gantt-arrow-crit" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                        <path d="M 0 1 L 10 5 L 0 9 z" fill="#E34422" />
                      </marker>
                    </defs>
                    {nodes.map((n) =>
                      (n.dependsOnIds || []).map((depId) => {
                        const from = barCoords[depId];
                        const to = barCoords[n.subTaskId];
                        if (!from || !to) return null;
                        const x1 = from.left + from.width;
                        const y1 = from.y;
                        const x2 = to.left;
                        const y2 = to.y;
                        const midX = x2 > x1 + 16 ? x1 + (x2 - x1) / 2 : x1 + 14;
                        const pathD =
                          x2 > x1 + 12
                            ? `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`
                            : `M ${x1} ${y1} L ${x1 + 14} ${y1} L ${x1 + 14} ${(y1 + y2) / 2} L ${x2 - 14} ${(y1 + y2) / 2} L ${x2 - 14} ${y2} L ${x2} ${y2}`;
                        return (
                          <path
                            key={`${depId}-${n.subTaskId}`}
                            d={pathD}
                            fill="none"
                            stroke={n.isCritical ? '#E34422' : '#64748B'}
                            strokeWidth="2"
                            markerEnd={n.isCritical ? 'url(#gantt-arrow-crit)' : 'url(#gantt-arrow)'}
                            style={{ pointerEvents: 'stroke', cursor: 'pointer' }}
                            onClick={async () => {
                              const ok = await confirm({ title: 'Remove Dependency', message: 'Remove this dependency link?', confirmText: 'Remove' });
                              if (ok) removeDependency(depId, n);
                            }}
                          >
                            <title>Click arrow to remove dependency</title>
                          </path>
                        );
                      })
                    )}
                    {/* Live Drag-to-Draw Dashed Line */}
                    {drawLink && (
                      <path
                        d={`M ${drawLink.x1} ${drawLink.y1} C ${drawLink.x1 + 45} ${drawLink.y1}, ${drawLink.x2 - 45} ${drawLink.y2}, ${drawLink.x2} ${drawLink.y2}`}
                        fill="none"
                        stroke={drawLink.hoverTargetId ? '#71BD43' : '#18A5DD'}
                        strokeWidth="2.5"
                        strokeDasharray="6 4"
                        markerEnd="url(#gantt-arrow)"
                      />
                    )}
                  </svg>
                )}

                {/* Draggable, Resizable & Linkable Task Bars */}
                {nodes.map((n) => {
                  const pos = barCoords[n.subTaskId];
                  const isDragging = dragState?.subTaskId === n.subTaskId;
                  const isSource = linkSource?.subTaskId === n.subTaskId || drawLink?.sourceNode?.subTaskId === n.subTaskId;
                  const isTargetReady = Boolean((linkSource && !isSource) || drawLink?.hoverTargetId === n.subTaskId);
                  const barClass = n.completionPercentage === 100 ? 'done' : n.isCritical ? 'critical' : 'normal';

                  return (
                    <div key={n.subTaskId} className="gantt-bar-row">
                      <div
                        className={`gantt-bar ${barClass} ${isDragging ? 'dragging' : ''} ${isSource ? 'link-source' : ''} ${isTargetReady ? 'link-target-ready' : ''}`}
                        style={{ left: pos.left, width: pos.width, overflow: 'visible' }}
                        onClick={() => {
                          if (isTargetReady) {
                            connectDependency(linkSource, n);
                          }
                        }}
                        onMouseDown={(e) => {
                          if (linkSource || e.button !== 0) return;
                          setDragState({
                            subTaskId: n.subTaskId,
                            mode: 'move',
                            startX: e.clientX,
                            deltaDays: 0,
                            origStart: n.startDate,
                            origEnd: n.endDate,
                          });
                        }}
                        onDoubleClick={() => {
                          if (!linkSource) openScheduleEditor(n);
                        }}
                        onMouseEnter={(e) => setHoverInfo({ node: n, pos, x: e.clientX, y: e.clientY })}
                        onMouseMove={(e) => setHoverInfo({ node: n, pos, x: e.clientX, y: e.clientY })}
                        onMouseLeave={() => setHoverInfo(null)}
                      >
                        <div style={{ position: 'absolute', inset: 0, borderRadius: 7, overflow: 'hidden', pointerEvents: 'none' }}>
                          <div className="gantt-bar-fill" style={{ width: `${n.completionPercentage}%` }} />
                        </div>

                        {!linkSource && (
                          <div
                            className="gantt-resize-handle left"
                            title="Drag left edge to change Start Date"
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              setDragState({
                                subTaskId: n.subTaskId,
                                mode: 'left',
                                startX: e.clientX,
                                deltaDays: 0,
                                origStart: n.startDate,
                                origEnd: n.endDate,
                              });
                            }}
                          />
                        )}

                        <span className="gantt-bar-label">
                          {n.completionPercentage}% · {pos.previewDays}d
                        </span>

                        {!linkSource && (
                          <div
                            className="gantt-resize-handle right"
                            title="Drag right edge to change End Date"
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              setDragState({
                                subTaskId: n.subTaskId,
                                mode: 'right',
                                startX: e.clientX,
                                deltaDays: 0,
                                origStart: n.startDate,
                                origEnd: n.endDate,
                              });
                            }}
                          />
                        )}

                        {/* Connector Dot — Drag to draw a live dependency line, or click to link */}
                        <div
                          className="gantt-link-dot"
                          title="Drag from here to another task bar to draw a dependency line"
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            const x1 = pos.left + pos.width;
                            const y1 = pos.y;
                            setLinkSource(null);
                            setDrawLink({ sourceNode: n, x1, y1, x2: x1, y2: y1, hoverTargetId: null });
                          }}
                          onClick={(e) => e.stopPropagation()}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Tooltip */}
      {hoverInfo && !linkSource && (
        <div
          className="gantt-tooltip"
          style={{
            left: Math.min(window.innerWidth - 300, hoverInfo.x + 14),
            top: Math.min(window.innerHeight - 175, hoverInfo.y + 14),
          }}
        >
          <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 6 }}>{hoverInfo.node.name}</div>
          <div>
            Planned: {hoverInfo.pos.previewStart.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })} → {hoverInfo.pos.previewEnd.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
          </div>
          <div style={{ marginTop: 6, display: 'flex', gap: 10, color: '#CBD5E1' }}>
            <span>Progress: <strong style={{ color: '#71BD43' }}>{hoverInfo.node.completionPercentage}%</strong></span>
            <span>Duration: <strong>{hoverInfo.pos.previewDays}d</strong></span>
            <span>Slack: <strong style={{ color: hoverInfo.node.isCritical ? '#E34422' : '#38BDF8' }}>{hoverInfo.node.slackDays}d</strong></span>
          </div>
          <div style={{ marginTop: 4, fontSize: 10.5, color: '#94A3B8' }}>
            Dependencies: {(hoverInfo.node.dependsOnIds || []).length} · Double-click to edit or click right dot to link
          </div>
        </div>
      )}

      {/* Schedule, Progress & Dependencies Modal */}
      {editingNode && (
        <div className="sf-modal-overlay" onClick={() => setEditingNode(null)}>
          <div className="sf-modal" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
            <div className="sf-modal-header">
              <div>
                <h2 style={{ fontSize: 17 }}>Edit Task Schedule &amp; Dependencies</h2>
                <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{editingNode.name}</p>
              </div>
              <button className="sf-icon-btn" onClick={() => setEditingNode(null)}><X size={16} /></button>
            </div>
            <form onSubmit={handleModalSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-grid-2">
                <div>
                  <label className="sf-label">Planned Start Date &amp; Time *</label>
                  <input
                    type="datetime-local"
                    className="sf-input"
                    value={scheduleForm.startDate}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, startDate: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="sf-label">Planned End Date &amp; Time *</label>
                  <input
                    type="datetime-local"
                    className="sf-input"
                    min={scheduleForm.startDate}
                    value={scheduleForm.endDate}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, endDate: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div>
                  <label className="sf-label">Actual Start Date &amp; Time</label>
                  <input
                    type="datetime-local"
                    className="sf-input"
                    value={scheduleForm.actualStartDate}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, actualStartDate: e.target.value })}
                  />
                </div>
                <div>
                  <label className="sf-label">Actual End Date &amp; Time</label>
                  <input
                    type="datetime-local"
                    className="sf-input"
                    min={scheduleForm.actualStartDate || undefined}
                    value={scheduleForm.actualEndDate}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, actualEndDate: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="sf-label">Completion Progress ({scheduleForm.completionPercentage}%)</label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={scheduleForm.completionPercentage}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, completionPercentage: Number(e.target.value) })}
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <label className="sf-label">Predecessor Dependencies ({scheduleForm.dependsOnIds.length} selected)</label>
                <div className="gantt-dep-list">
                  {rawNodes
                    .filter((other) => other.subTaskId !== editingNode.subTaskId)
                    .map((other) => (
                      <label key={other.subTaskId} className="gantt-dep-item">
                        <input
                          type="checkbox"
                          checked={scheduleForm.dependsOnIds.includes(other.subTaskId)}
                          onChange={() => toggleDepInForm(other.subTaskId)}
                        />
                        <span>{other.name}</span>
                      </label>
                    ))}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
                <button type="button" className="sf-btn sf-btn-secondary" onClick={() => setEditingNode(null)}>Cancel</button>
                <button type="submit" className="sf-btn sf-btn-primary" disabled={savingSchedule}>
                  <Save size={14} /> {savingSchedule ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Connect Dependency Modal */}
      {showDepModal && (
        <div className="sf-modal-overlay" onClick={() => setShowDepModal(false)}>
          <div className="sf-modal" style={{ maxWidth: 540 }} onClick={(e) => e.stopPropagation()}>
            <div className="sf-modal-header">
              <div>
                <h2 style={{ fontSize: 17 }}>Connect Task Dependencies</h2>
                <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Link predecessor tasks to dependent tasks (Finish → Start)</p>
              </div>
              <button className="sf-icon-btn" onClick={() => setShowDepModal(false)}><X size={16} /></button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const fromNode = rawNodes.find((x) => x.subTaskId === Number(depPair.fromId));
                const toNode = rawNodes.find((x) => x.subTaskId === Number(depPair.toId));
                if (!fromNode || !toNode) return;
                await connectDependency(fromNode, toNode);
                setDepPair({ fromId: '', toId: '' });
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              <div>
                <label className="sf-label">Predecessor Task (Finishes First) *</label>
                <select className="sf-select" value={depPair.fromId} onChange={(e) => setDepPair({ ...depPair, fromId: e.target.value })} required>
                  <option value="">-- Select Predecessor Task --</option>
                  {rawNodes.map((n) => (
                    <option key={n.subTaskId} value={n.subTaskId}>{n.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="sf-label">Dependent Task (Starts After) *</label>
                <select className="sf-select" value={depPair.toId} onChange={(e) => setDepPair({ ...depPair, toId: e.target.value })} required>
                  <option value="">-- Select Dependent Task --</option>
                  {rawNodes.filter((n) => String(n.subTaskId) !== String(depPair.fromId)).map((n) => (
                    <option key={n.subTaskId} value={n.subTaskId}>{n.name}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="submit" className="sf-btn sf-btn-primary sf-btn-sm">
                  <Link2 size={14} /> Connect Dependency
                </button>
              </div>
            </form>

            <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
              <div className="sf-label">Active Dependencies</div>
              <div className="gantt-dep-list">
                {rawNodes.flatMap((n) =>
                  (n.dependsOnIds || []).map((predId) => {
                    const pred = rawNodes.find((x) => x.subTaskId === predId);
                    return (
                      <div key={`${predId}-${n.subTaskId}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, padding: '4px 6px' }}>
                        <span><strong>{pred?.name || `#${predId}`}</strong> → {n.name}</span>
                        <button type="button" className="sf-btn sf-btn-danger sf-btn-sm" style={{ padding: '2px 8px' }} onClick={() => removeDependency(predId, n)}>
                          Remove
                        </button>
                      </div>
                    );
                  })
                )}
                {rawNodes.every((n) => (n.dependsOnIds || []).length === 0) && (
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', padding: 6 }}>No dependencies connected yet.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Add Subtask Modal */}
      {showAddTask && (
        <div className="sf-modal-overlay" onClick={() => setShowAddTask(false)}>
          <div className="sf-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="sf-modal-header">
              <h2 style={{ fontSize: 17 }}>Add Task to Gantt</h2>
              <button className="sf-icon-btn" onClick={() => setShowAddTask(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleAddSubtask} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="sf-label">Subtask Name *</label>
                <input className="sf-input" value={newTask.subTaskName} onChange={(e) => setNewTask({ ...newTask, subTaskName: e.target.value })} required />
              </div>
              <div className="form-grid-2">
                <div>
                  <label className="sf-label">Start Date *</label>
                  <input type="date" className="sf-input" value={newTask.startDate} onChange={(e) => setNewTask({ ...newTask, startDate: e.target.value })} required />
                </div>
                <div>
                  <label className="sf-label">End Date *</label>
                  <input type="date" className="sf-input" min={newTask.startDate} value={newTask.endDate} onChange={(e) => setNewTask({ ...newTask, endDate: e.target.value })} required />
                </div>
              </div>
              <div className="form-grid-2">
                <div>
                  <label className="sf-label">Priority</label>
                  <select className="sf-select" value={newTask.priorityId} onChange={(e) => setNewTask({ ...newTask, priorityId: e.target.value })}>
                    <option value={1}>Low</option>
                    <option value={2}>Medium</option>
                    <option value={3}>High</option>
                  </select>
                </div>
                <div>
                  <label className="sf-label">Weightage</label>
                  <input type="number" min={1} className="sf-input" value={newTask.weightageValue} onChange={(e) => setNewTask({ ...newTask, weightageValue: e.target.value })} />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="sf-btn sf-btn-secondary" onClick={() => setShowAddTask(false)}>Cancel</button>
                <button type="submit" className="sf-btn sf-btn-primary">Add Task</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
