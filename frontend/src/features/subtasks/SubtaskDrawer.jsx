import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  X,
  Eye,
  ExternalLink,
  Play,
  Square,
  CheckSquare,
  Plus,
  Trash2,
  Send,
  CornerDownRight,
  Clock,
  Repeat,
  Sparkles,
  History,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import DOMPurify from 'dompurify';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import MentionTextarea from '../../components/common/MentionTextarea';

const EMOJIS = ['👍', '🎉', '🚀', '❤️', '👀'];

const fmtSec = (sec) => {
  const s = Math.max(0, Math.floor(sec || 0));
  const h = String(Math.floor(s / 3600)).padStart(2, '0');
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const r = String(s % 60).padStart(2, '0');
  return `${h}:${m}:${r}`;
};

const highlightMentions = (html) =>
  (html || '').replace(
    /@([A-Za-z0-9_.\-]+)/g,
    '<span style="background:rgba(24,165,221,0.16);color:#18A5DD;padding:1px 6px;border-radius:6px;font-weight:600;">@$1</span>'
  );

export default function SubtaskDrawer({ subTaskId, projectId, customStatuses = [], users = [], onClose, onUpdated }) {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [tab, setTab] = useState('checklist');
  const [newCheckItem, setNewCheckItem] = useState('');
  const [commentBody, setCommentBody] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [tick, setTick] = useState(0);

  // Local editable meta state
  const [estHours, setEstHours] = useState(0);
  const [sprintPts, setSprintPts] = useState(0);
  const [sprintName, setSprintName] = useState('');
  const [recurrence, setRecurrence] = useState('NONE');
  const [customStatusId, setCustomStatusId] = useState('');

  const { data: st, isLoading } = useQuery({
    queryKey: ['subtask', subTaskId],
    enabled: Boolean(subTaskId),
    queryFn: async () => (await apiClient.get(`/subtasks/${subTaskId}`)).data,
  });

  const { data: meta } = useQuery({
    queryKey: ['subtask-meta', subTaskId],
    enabled: Boolean(subTaskId),
    queryFn: async () => (await apiClient.get(`/subtask-extras/${subTaskId}/meta`)).data,
  });

  useEffect(() => {
    if (!meta) return;
    setEstHours(meta.estimatedHours ?? 0);
    setSprintPts(meta.sprintPoints ?? 0);
    setSprintName(meta.sprintName || '');
    setRecurrence(meta.recurrencePattern || 'NONE');
    setCustomStatusId(meta.customStatusId ? String(meta.customStatusId) : '');
  }, [meta]);

  const { data: checklists = [] } = useQuery({
    queryKey: ['subtask-checklists', subTaskId],
    enabled: Boolean(subTaskId),
    queryFn: async () => (await apiClient.get(`/subtask-extras/${subTaskId}/checklists`)).data,
  });

  const { data: watchers = [] } = useQuery({
    queryKey: ['subtask-watchers', subTaskId],
    enabled: Boolean(subTaskId),
    queryFn: async () => (await apiClient.get(`/subtask-extras/${subTaskId}/watchers`)).data,
  });

  const { data: comments = [] } = useQuery({
    queryKey: ['subtask-enriched-comments', subTaskId],
    enabled: Boolean(subTaskId),
    queryFn: async () => (await apiClient.get(`/subtask-extras/${subTaskId}/comments`)).data,
  });

  const { data: activity = [] } = useQuery({
    queryKey: ['subtask-activity', subTaskId],
    enabled: Boolean(subTaskId) && tab === 'activity',
    queryFn: async () => (await apiClient.get('/subtask-extras/activity', { params: { subTaskId, take: 60 } })).data,
  });

  const { data: customFields = [] } = useQuery({
    queryKey: ['subtask-custom-fields', subTaskId],
    enabled: Boolean(subTaskId),
    queryFn: async () =>
      (await apiClient.get('/customizations/fields/values', { params: { entityType: 'SubTask', entityId: subTaskId } })).data,
  });

  const { data: worklogs = [] } = useQuery({
    queryKey: ['worklogs', subTaskId],
    enabled: Boolean(subTaskId),
    queryFn: async () => (await apiClient.get(`/worklogs/subtask/${subTaskId}`)).data,
  });

  const activeLog = worklogs.find((w) => !w.endTime);

  useEffect(() => {
    if (!activeLog) return;
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [activeLog]);

  if (!subTaskId) return null;

  const parseUtcMs = (iso) => {
    if (!iso) return Date.now();
    const str = String(iso);
    const hasTz = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(str);
    return new Date(hasTz ? str : `${str}Z`).getTime();
  };

  const elapsedLive = activeLog ? Math.max(0, (Date.now() - parseUtcMs(activeLog.startTime)) / 1000) : 0;
  const totalTrackedSec = worklogs.reduce((s, w) => s + (w.durationSeconds || 0), 0) + (activeLog ? elapsedLive : 0);
  const trackedHours = totalTrackedSec / 3600;
  const estHoursNum = Number(estHours || 0);
  const isOverBudget = estHoursNum > 0 && trackedHours > estHoursNum;
  const timeRatioPct = estHoursNum > 0 ? Math.min(100, Math.round((trackedHours / estHoursNum) * 100)) : 0;

  const isWatching = watchers.some((w) => w.userId === user?.userId);
  const checkedCount = checklists.filter((c) => c.isChecked).length;
  const checklistPct = checklists.length ? Math.round((checkedCount / checklists.length) * 100) : 0;

  const refreshParent = () => {
    qc.invalidateQueries({ queryKey: ['subtask', subTaskId] });
    qc.invalidateQueries({ queryKey: ['subtasks', String(projectId)] });
    qc.invalidateQueries({ queryKey: ['subtask-meta-project', String(projectId)] });
    onUpdated?.();
  };

  const handleToggleWatch = async () => {
    try {
      const res = await apiClient.post(`/subtask-extras/${subTaskId}/watchers/toggle`);
      toast.success(res.data.isWatching ? 'Watching subtask updates' : 'Stopped watching subtask');
      qc.invalidateQueries({ queryKey: ['subtask-watchers', subTaskId] });
    } catch {
      toast.error('Could not update watcher status.');
    }
  };

  const handleStartTimer = async () => {
    try {
      await apiClient.post(`/worklogs/subtask/${subTaskId}/start`);
      toast.success('Timer started.');
      qc.invalidateQueries({ queryKey: ['worklogs', subTaskId] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not start timer.');
    }
  };

  const handleStopTimer = async () => {
    try {
      await apiClient.post(`/worklogs/subtask/${subTaskId}/stop`, { notes: '' });
      toast.success('Time logged.');
      qc.invalidateQueries({ queryKey: ['worklogs', subTaskId] });
      refreshParent();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not stop timer.');
    }
  };

  const handleProgress = async (pct) => {
    try {
      await apiClient.patch(`/subtasks/${subTaskId}/progress`, { completionPercentage: Number(pct) });
      toast.success(`Progress updated to ${pct}%`);
      qc.invalidateQueries({ queryKey: ['subtask-activity', subTaskId] });
      refreshParent();
    } catch {
      toast.error('Failed to update progress.');
    }
  };

  const handleSaveMeta = async (overrides = {}) => {
    const payload = {
      estimatedHours: Number(overrides.estHours ?? estHours) || 0,
      sprintPoints: Number(overrides.sprintPts ?? sprintPts) || 0,
      sprintName: (overrides.sprintName ?? sprintName) || null,
      recurrencePattern: overrides.recurrence ?? recurrence,
      customStatusId: (overrides.customStatusId ?? customStatusId) ? Number(overrides.customStatusId ?? customStatusId) : null,
    };
    try {
      await apiClient.put(`/subtask-extras/${subTaskId}/meta`, payload);
      toast.success('Agile & time metadata saved.');
      qc.invalidateQueries({ queryKey: ['subtask-meta', subTaskId] });
      qc.invalidateQueries({ queryKey: ['subtask-activity', subTaskId] });
      refreshParent();
    } catch {
      toast.error('Could not save metadata.');
    }
  };

  const handleAddChecklist = async (e) => {
    e.preventDefault();
    if (!newCheckItem.trim()) return;
    try {
      await apiClient.post(`/subtask-extras/${subTaskId}/checklists`, { title: newCheckItem.trim() });
      setNewCheckItem('');
      qc.invalidateQueries({ queryKey: ['subtask-checklists', subTaskId] });
    } catch {
      toast.error('Failed to add checklist item.');
    }
  };

  const handleToggleChecklist = async (item) => {
    try {
      await apiClient.patch(`/subtask-extras/checklists/${item.checklistItemId}`, { isChecked: !item.isChecked });
      qc.invalidateQueries({ queryKey: ['subtask-checklists', subTaskId] });
    } catch {
      toast.error('Failed to update item.');
    }
  };

  const handleDeleteChecklist = async (id) => {
    try {
      await apiClient.delete(`/subtask-extras/checklists/${id}`);
      qc.invalidateQueries({ queryKey: ['subtask-checklists', subTaskId] });
    } catch {
      toast.error('Failed to remove item.');
    }
  };

  const handleCustomFieldSave = async (fieldId, value) => {
    try {
      await apiClient.put('/customizations/fields/values', {
        fieldId,
        entityType: 'SubTask',
        entityId: Number(subTaskId),
        fieldValue: value,
      });
      toast.success('Custom field saved.');
      qc.invalidateQueries({ queryKey: ['subtask-custom-fields', subTaskId] });
    } catch {
      toast.error('Failed to save custom field.');
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    try {
      await apiClient.post('/subtask-extras/comments', {
        subTaskId: Number(subTaskId),
        bodyHtml: commentBody,
        parentCommentId: replyTo?.commentId || null,
      });
      setCommentBody('');
      setReplyTo(null);
      toast.success('Comment posted.');
      qc.invalidateQueries({ queryKey: ['subtask-enriched-comments', subTaskId] });
      qc.invalidateQueries({ queryKey: ['subtask-activity', subTaskId] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not post comment.');
    }
  };

  const handleToggleReaction = async (commentId, emoji) => {
    try {
      await apiClient.post(`/subtask-extras/${subTaskId}/comments/${commentId}/reactions`, { emoji });
      qc.invalidateQueries({ queryKey: ['subtask-enriched-comments', subTaskId] });
    } catch {
      toast.error('Could not toggle reaction.');
    }
  };

  const rootComments = comments.filter((c) => !c.parentCommentId);
  const repliesByParent = comments.reduce((acc, c) => {
    if (c.parentCommentId) {
      acc[c.parentCommentId] = acc[c.parentCommentId] || [];
      acc[c.parentCommentId].push(c);
    }
    return acc;
  }, {});

  const renderCommentCard = (c, isReply = false) => {
    let reactions = {};
    try {
      reactions = JSON.parse(c.reactionsJson || '{}');
    } catch {
      reactions = {};
    }

    return (
      <div
        key={c.commentId}
        style={{
          padding: 12,
          borderRadius: 10,
          border: '1px solid var(--border)',
          background: isReply ? 'var(--bg-card)' : 'var(--bg-disabled)',
          marginLeft: isReply ? 22 : 0,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, marginBottom: 6 }}>
          <strong style={{ color: 'var(--text-primary)' }}>{c.authorName || `User #${c.userId}`}</strong>
          <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>{new Date(c.createdAt).toLocaleString()}</span>
        </div>
        <div
          style={{ fontSize: 13, lineHeight: 1.5 }}
          dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(highlightMentions(c.bodyHtml)) }}
        />

        {/* Reactions & Reply Action */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
          {EMOJIS.map((em) => {
            const list = reactions[em] || [];
            const active = list.includes(user?.userId);
            return (
              <button
                key={em}
                type="button"
                onClick={() => handleToggleReaction(c.commentId, em)}
                style={{
                  padding: '2px 7px',
                  borderRadius: 999,
                  fontSize: 11.5,
                  border: active ? '1px solid #18A5DD' : '1px solid var(--border)',
                  background: active ? 'rgba(24,165,221,0.14)' : 'var(--bg-card)',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <span>{em}</span>
                {list.length > 0 && <strong style={{ fontSize: 11 }}>{list.length}</strong>}
              </button>
            );
          })}
          {!isReply && (
            <button
              type="button"
              className="sf-btn sf-btn-ghost sf-btn-sm"
              style={{ fontSize: 11, padding: '2px 8px' }}
              onClick={() => setReplyTo(c)}
            >
              <CornerDownRight size={12} /> Reply
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.36)',
        zIndex: 1050,
        display: 'flex',
        justifyContent: 'flex-end',
      }}
      onClick={onClose}
    >
      <aside
        className="sf-card"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 620,
          height: '100vh',
          borderRadius: '16px 0 0 16px',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '-16px 0 48px rgba(0,0,0,0.22)',
        }}
      >
        <div style={{ height: 4, background: 'linear-gradient(90deg, #71BD43 0%, #18A5DD 35%, #F5C518 70%, #E34422 100%)' }} />

        {/* Drawer Top Bar */}
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>
              SUBTASK #{subTaskId} {st?.taskName ? `· ${st.taskName}` : ''}
            </div>
            <h2 style={{ fontSize: 17, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {isLoading ? 'Loading...' : st?.subTaskName}
            </h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            <button
              type="button"
              onClick={handleToggleWatch}
              className={`sf-btn sf-btn-sm ${isWatching ? 'sf-btn-primary' : 'sf-btn-secondary'}`}
              title={watchers.length ? `Watchers: ${watchers.map((w) => w.userFullName).join(', ')}` : 'Watch this subtask'}
            >
              <Eye size={13} /> {watchers.length}
            </button>
            <button
              type="button"
              className="sf-icon-btn"
              onClick={() => navigate(`/subtasks/${subTaskId}`)}
              title="Open Full Page View"
            >
              <ExternalLink size={15} />
            </button>
            <button type="button" className="sf-icon-btn" onClick={onClose} title="Close Drawer">
              <X size={17} />
            </button>
          </div>
        </div>

        {/* Scrollable Drawer Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 18, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Time Tracking & Estimate vs. Tracked Card */}
          <div className="sf-card" style={{ padding: 14, background: 'var(--bg-disabled)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Clock size={17} color="#18A5DD" />
                <div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>LIVE TIME TRACKER</div>
                  <div style={{ fontFamily: 'monospace', fontSize: 18, fontWeight: 800 }} data-tick={tick}>
                    {fmtSec(totalTrackedSec)}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {isOverBudget && (
                  <span className="sf-badge badge-high" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <AlertTriangle size={11} /> Over Estimate
                  </span>
                )}
                {activeLog ? (
                  <button className="sf-btn sf-btn-danger sf-btn-sm" onClick={handleStopTimer}>
                    <Square size={13} /> Stop ({fmtSec(elapsedLive)})
                  </button>
                ) : (
                  <button className="sf-btn sf-btn-primary sf-btn-sm" onClick={handleStartTimer}>
                    <Play size={13} /> Start Timer
                  </button>
                )}
              </div>
            </div>

            {estHoursNum > 0 && (
              <div style={{ marginTop: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 4 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>
                    Tracked: <strong>{trackedHours.toFixed(2)}h</strong> of <strong>{estHoursNum}h</strong> estimated
                  </span>
                  <strong style={{ color: isOverBudget ? '#E34422' : '#71BD43' }}>
                    {Math.round((trackedHours / estHoursNum) * 100)}%
                  </strong>
                </div>
                <div style={{ height: 7, borderRadius: 99, background: 'var(--bg-card)', overflow: 'hidden', border: '1px solid var(--border)' }}>
                  <div
                    style={{
                      width: `${timeRatioPct}%`,
                      height: '100%',
                      background: isOverBudget ? '#E34422' : '#71BD43',
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* ClickUp Agile, Estimates, Recurrence & Progress Grid */}
          {st && (
            <div className="sf-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700 }}>
                  Completion: <span style={{ color: '#71BD43' }}>{st.completionPercentage}%</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={10}
                    defaultValue={st.completionPercentage}
                    key={st.completionPercentage}
                    onMouseUp={(e) => handleProgress(e.target.value)}
                    style={{ width: 120 }}
                  />
                  {st.completionPercentage < 100 && (
                    <button className="sf-btn sf-btn-primary sf-btn-sm" onClick={() => handleProgress(100)}>
                      <CheckCircle2 size={13} /> Done
                    </button>
                  )}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))', gap: 10 }}>
                <div>
                  <label className="sf-label" style={{ fontSize: 10.5 }}>Est. Hours</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    className="sf-input"
                    value={estHours}
                    onChange={(e) => setEstHours(e.target.value)}
                  />
                </div>
                <div>
                  <label className="sf-label" style={{ fontSize: 10.5 }}>Sprint Points</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    className="sf-input"
                    value={sprintPts}
                    onChange={(e) => setSprintPts(e.target.value)}
                  />
                </div>
                <div>
                  <label className="sf-label" style={{ fontSize: 10.5 }}>Sprint Name</label>
                  <input
                    className="sf-input"
                    placeholder="e.g. Sprint 4"
                    value={sprintName}
                    onChange={(e) => setSprintName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="sf-label" style={{ fontSize: 10.5 }}>
                    <Repeat size={10} /> Recurring
                  </label>
                  <select className="sf-select" value={recurrence} onChange={(e) => setRecurrence(e.target.value)}>
                    <option value="NONE">None</option>
                    <option value="DAILY">Daily</option>
                    <option value="WEEKLY">Weekly</option>
                    <option value="MONTHLY">Monthly</option>
                  </select>
                </div>
                {customStatuses.length > 0 && (
                  <div>
                    <label className="sf-label" style={{ fontSize: 10.5 }}>Custom Status</label>
                    <select className="sf-select" value={customStatusId} onChange={(e) => setCustomStatusId(e.target.value)}>
                      <option value="">Default</option>
                      {customStatuses.map((cs) => (
                        <option key={cs.customStatusId} value={cs.customStatusId}>{cs.statusName}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" className="sf-btn sf-btn-secondary sf-btn-sm" onClick={() => handleSaveMeta()}>
                  <Sparkles size={13} /> Save Agile &amp; Recurrence Settings
                </button>
              </div>
            </div>
          )}

          {/* Drawer Sub-Tabs */}
          <div className="tabs-scroll">
            {[
              { id: 'checklist', label: `Checklists & Fields (${checkedCount}/${checklists.length})` },
              { id: 'comments', label: `Comments & @Mentions (${comments.length})` },
              { id: 'activity', label: 'Activity History' },
              { id: 'details', label: 'Description & Logs' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                className={`sf-btn sf-btn-sm ${tab === t.id ? 'sf-btn-primary' : 'sf-btn-secondary'}`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* TAB 1: Checklists & Custom Fields */}
          {tab === 'checklist' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="sf-card" style={{ padding: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <strong style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <CheckSquare size={15} color="#71BD43" /> Action Checklist
                  </strong>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{checklistPct}%</span>
                </div>

                {checklists.length > 0 && (
                  <div style={{ height: 6, borderRadius: 99, background: 'var(--bg-disabled)', overflow: 'hidden', marginBottom: 12 }}>
                    <div style={{ width: `${checklistPct}%`, height: '100%', background: '#71BD43', transition: 'width 0.25s ease' }} />
                  </div>
                )}

                <form onSubmit={handleAddChecklist} style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                  <input
                    className="sf-input"
                    placeholder="Add checklist step..."
                    value={newCheckItem}
                    onChange={(e) => setNewCheckItem(e.target.value)}
                  />
                  <button type="submit" className="sf-btn sf-btn-primary sf-btn-sm">
                    <Plus size={14} /> Add
                  </button>
                </form>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {checklists.length === 0 ? (
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)', padding: '8px 2px' }}>
                      Break this subtask into quick checkable steps.
                    </div>
                  ) : (
                    checklists.map((item) => (
                      <div
                        key={item.checklistItemId}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '7px 10px',
                          borderRadius: 8,
                          background: 'var(--bg-disabled)',
                        }}
                      >
                        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', flex: 1 }}>
                          <input
                            type="checkbox"
                            checked={item.isChecked}
                            onChange={() => handleToggleChecklist(item)}
                          />
                          <span
                            style={{
                              fontSize: 13,
                              textDecoration: item.isChecked ? 'line-through' : 'none',
                              color: item.isChecked ? 'var(--text-muted)' : 'var(--text-primary)',
                            }}
                          >
                            {item.title}
                          </span>
                        </label>
                        <button
                          type="button"
                          onClick={() => handleDeleteChecklist(item.checklistItemId)}
                          style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Dynamic Custom Fields */}
              <div className="sf-card" style={{ padding: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <strong style={{ fontSize: 13 }}>Custom Fields</strong>
                  {isAdmin && (
                    <button
                      type="button"
                      className="sf-btn sf-btn-ghost sf-btn-sm"
                      style={{ fontSize: 11.5 }}
                      onClick={() => navigate('/automations')}
                    >
                      + Manage Fields
                    </button>
                  )}
                </div>

                {customFields.length === 0 ? (
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                    No custom fields configured yet. Create workspace fields in Automations &amp; Fields.
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    {customFields.map((cf) => {
                      let opts = [];
                      if (cf.fieldType === 'select' && cf.optionsJson) {
                        try {
                          opts = JSON.parse(cf.optionsJson);
                        } catch {
                          opts = cf.optionsJson.split(',').map((s) => s.trim());
                        }
                      }
                      return (
                        <div key={cf.fieldId}>
                          <label className="sf-label" style={{ fontSize: 11 }}>{cf.fieldName}</label>
                          {cf.fieldType === 'select' ? (
                            <select
                              className="sf-select"
                              defaultValue={cf.fieldValue || ''}
                              onChange={(e) => handleCustomFieldSave(cf.fieldId, e.target.value)}
                            >
                              <option value="">Select...</option>
                              {opts.map((o) => (
                                <option key={o} value={o}>{o}</option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type={cf.fieldType === 'number' ? 'number' : cf.fieldType === 'date' ? 'date' : 'text'}
                              className="sf-input"
                              defaultValue={cf.fieldValue || ''}
                              onBlur={(e) => {
                                if ((e.target.value || '') !== (cf.fieldValue || '')) {
                                  handleCustomFieldSave(cf.fieldId, e.target.value);
                                }
                              }}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: Threaded Comments, @Mentions & Emoji Reactions */}
          {tab === 'comments' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <form onSubmit={handlePostComment} className="sf-card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {replyTo && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: 11.5,
                      padding: '4px 10px',
                      borderRadius: 8,
                      background: 'rgba(24,165,221,0.12)',
                      color: '#18A5DD',
                    }}
                  >
                    <span>Replying to <strong>{replyTo.authorName || `Comment #${replyTo.commentId}`}</strong></span>
                    <button type="button" onClick={() => setReplyTo(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}>
                      <X size={13} />
                    </button>
                  </div>
                )}

                <MentionTextarea
                  value={commentBody}
                  onChange={setCommentBody}
                  users={users}
                  rows={3}
                  placeholder="Write a comment... Type @ to search & mention a teammate"
                />

                {users.length > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Quick @mention:</span>
                    {users.slice(0, 6).map((u) => (
                      <button
                        key={u.userId}
                        type="button"
                        onClick={() => setCommentBody((prev) => `${prev}${prev.endsWith(' ') || !prev ? '' : ' '}@${u.username} `)}
                        style={{
                          fontSize: 11,
                          padding: '2px 8px',
                          borderRadius: 999,
                          border: '1px solid var(--border)',
                          background: 'var(--bg-disabled)',
                          cursor: 'pointer',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        @{u.username}
                      </button>
                    ))}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="sf-btn sf-btn-primary sf-btn-sm">
                    <Send size={13} /> Post Comment
                  </button>
                </div>
              </form>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {rootComments.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)', fontSize: 12.5 }}>
                    No comments yet. Start a thread or @mention a teammate!
                  </div>
                ) : (
                  rootComments.map((c) => (
                    <div key={c.commentId} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {renderCommentCard(c, false)}
                      {(repliesByParent[c.commentId] || []).map((rep) => renderCommentCard(rep, true))}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 3: Chronological Activity Timeline */}
          {tab === 'activity' && (
            <div className="sf-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontWeight: 700, fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                <History size={15} color="#18A5DD" /> Task Activity Audit Trail
              </div>
              {activity.length === 0 ? (
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)', padding: '12px 0' }}>
                  Activity updates (progress, checklists, comments, automations) appear here automatically.
                </div>
              ) : (
                activity.map((a) => (
                  <div
                    key={a.activityId}
                    style={{
                      display: 'flex',
                      gap: 10,
                      padding: '8px 10px',
                      borderLeft: '3px solid #18A5DD',
                      background: 'var(--bg-disabled)',
                      borderRadius: '0 8px 8px 0',
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12.5 }}>
                        <strong>{a.userFullName}</strong> — {a.summary}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                        {new Date(a.createdAt).toLocaleString()} · {a.actionType}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 4: Description & Time Logs */}
          {tab === 'details' && st && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="sf-card" style={{ padding: 14 }}>
                <div className="sf-label">Schedule</div>
                <div style={{ fontSize: 13 }}>
                  Planned: <strong>{new Date(st.startDate).toLocaleString()}</strong> → <strong>{new Date(st.endDate).toLocaleString()}</strong>
                </div>
                <div className="sf-label" style={{ marginTop: 12 }}>Rich Description</div>
                {st.richDescription ? (
                  <div
                    style={{ fontSize: 13, lineHeight: 1.55 }}
                    dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(st.richDescription) }}
                  />
                ) : (
                  <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>{st.description || 'No description provided.'}</p>
                )}
              </div>

              <div className="sf-card" style={{ padding: 14 }}>
                <div className="sf-label" style={{ marginBottom: 8 }}>Recorded Time Sessions ({worklogs.length})</div>
                {worklogs.length === 0 ? (
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>No time sessions recorded yet.</div>
                ) : (
                  worklogs.slice(0, 10).map((w) => (
                    <div
                      key={w.workLogId}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 12,
                        padding: '6px 0',
                        borderBottom: '1px solid var(--border)',
                      }}
                    >
                      <span>{w.userFullName || `User #${w.userId}`} · {new Date(w.startTime).toLocaleDateString()}</span>
                      <strong>{w.endTime ? fmtSec(w.durationSeconds) : 'Running...'}</strong>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
