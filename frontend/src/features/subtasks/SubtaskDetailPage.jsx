import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Play, Square, Send, Flag, Save } from 'lucide-react';
import DOMPurify from 'dompurify';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/axiosClient';
import MentionTextarea from '../../components/common/MentionTextarea';

const fmtSec = (sec) => {
  const s = Math.max(0, Math.floor(sec || 0));
  const h = String(Math.floor(s / 3600)).padStart(2, '0');
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const r = String(s % 60).padStart(2, '0');
  return `${h}:${m}:${r}`;
};

export default function SubtaskDetailPage() {
  const { subTaskId } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [tab, setTab] = useState('overview');
  const [commentText, setCommentText] = useState('');
  const [isClientComment, setIsClientComment] = useState(false);
  const [tick, setTick] = useState(0);

  const { data: st, isLoading } = useQuery({
    queryKey: ['subtask', subTaskId],
    queryFn: async () => (await apiClient.get(`/subtasks/${subTaskId}`)).data,
  });

  const { data: worklogs = [] } = useQuery({
    queryKey: ['worklogs', subTaskId],
    queryFn: async () => (await apiClient.get(`/worklogs/subtask/${subTaskId}`)).data,
  });

  const { data: comments = [] } = useQuery({
    queryKey: ['comments', subTaskId],
    queryFn: async () => (await apiClient.get('/comments', { params: { subTaskId } })).data,
  });

  const { data: milestones = [] } = useQuery({
    queryKey: ['milestones', st?.taskId],
    enabled: Boolean(st?.taskId),
    queryFn: async () => (await apiClient.get(`/milestones/project/${st.taskId}`)).data,
  });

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

  const activeLog = worklogs.find((w) => !w.endTime);

  useEffect(() => {
    if (!activeLog) return;
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [activeLog]);

  const elapsedLive = activeLog ? (Date.now() - new Date(activeLog.startTime).getTime()) / 1000 : 0;
  const totalSeconds = worklogs.reduce((s, w) => s + (w.durationSeconds || 0), 0) + (activeLog ? elapsedLive : 0);

  const handleStart = async () => {
    try {
      await apiClient.post(`/worklogs/subtask/${subTaskId}/start`);
      toast.success('Timer started.');
      qc.invalidateQueries({ queryKey: ['worklogs', subTaskId] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not start timer.');
    }
  };

  const handleStop = async () => {
    try {
      await apiClient.post(`/worklogs/subtask/${subTaskId}/stop`, { notes: '' });
      toast.success('Timer stopped & logged.');
      qc.invalidateQueries({ queryKey: ['worklogs', subTaskId] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not stop timer.');
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    try {
      await apiClient.post('/comments', {
        taskId: st?.taskId,
        subTaskId: Number(subTaskId),
        bodyHtml: commentText,
        isClientComment,
      });
      setCommentText('');
      toast.success('Comment posted.');
      qc.invalidateQueries({ queryKey: ['comments', subTaskId] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not post comment.');
    }
  };

  const handleProgressChange = async (pct) => {
    try {
      await apiClient.patch(`/subtasks/${subTaskId}/progress`, { completionPercentage: Number(pct) });
      toast.success(`Completion updated to ${pct}%`);
      qc.invalidateQueries({ queryKey: ['subtask', subTaskId] });
    } catch {
      toast.error('Failed to update completion.');
    }
  };

  if (isLoading || !st) {
    return <div className="sf-card" style={{ padding: 40, textAlign: 'center' }}>Loading subtask...</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header + Live Timer */}
      <div className="sf-card-glass" style={{ padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="sf-icon-btn" onClick={() => navigate(`/projects/${st.taskId}/subtasks`)}><ArrowLeft size={16} /></button>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{st.taskName}</div>
            <h1 style={{ fontSize: 20, fontWeight: 800 }}>{st.subTaskName}</h1>
          </div>
        </div>

        {/* Live Stopwatch */}
        <div className="sf-card" style={{ padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ fontFamily: 'monospace', fontSize: 20, fontWeight: 800, color: activeLog ? 'var(--emerald)' : 'var(--text-primary)' }} data-tick={tick}>
            {fmtSec(activeLog ? elapsedLive : 0)}
          </div>
          {activeLog ? (
            <button className="sf-btn sf-btn-danger sf-btn-sm" onClick={handleStop}><Square size={14} /> Stop</button>
          ) : (
            <button className="sf-btn sf-btn-primary sf-btn-sm" onClick={handleStart}><Play size={14} /> Start</button>
          )}
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            Total: <strong style={{ color: 'var(--text-primary)' }}>{fmtSec(totalSeconds)}</strong>
          </div>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="tabs-scroll">
        {[
          { id: 'overview', label: 'Overview & Progress' },
          { id: 'activity', label: `Activity & Comments (${comments.length})` },
          { id: 'timelogs', label: `Time Tracker Log (${worklogs.length})` },
          { id: 'milestones', label: `Milestones (${milestones.length})` },
        ].map((t) => (
          <button key={t.id} className={`sf-btn sf-btn-sm ${tab === t.id ? 'sf-btn-primary' : 'sf-btn-secondary'}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="sf-card" style={{ padding: 22, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 20 }}>
          <div>
            <div className="sf-label">Planned Schedule</div>
            <div>{new Date(st.startDate).toLocaleDateString()} → {new Date(st.endDate).toLocaleDateString()}</div>
            <div className="sf-label" style={{ marginTop: 14 }}>Actual Schedule</div>
            <div>{st.actualStartDate ? new Date(st.actualStartDate).toLocaleDateString() : '-'} → {st.actualEndDate ? new Date(st.actualEndDate).toLocaleDateString() : '-'}</div>
            <div className="sf-label" style={{ marginTop: 14 }}>Description</div>
            <p style={{ color: 'var(--text-secondary)' }}>{st.description || 'No description provided.'}</p>
          </div>
          <div>
            <div className="sf-label">Work Completion Percentage ({st.completionPercentage}%)</div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 6 }}>
              <select className="sf-select" value={st.completionPercentage} onChange={(e) => handleProgressChange(e.target.value)}>
                {[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((v) => (
                  <option key={v} value={v}>{v}%</option>
                ))}
              </select>
              <button className="sf-btn sf-btn-primary sf-btn-sm" onClick={() => handleProgressChange(100)}>
                <Save size={14} /> Mark Done
              </button>
            </div>
            <div className="sf-label" style={{ marginTop: 16 }}>Weightage &amp; Budget</div>
            <div>Weight: <strong>{st.weightageValue}</strong> · Budgeted: <strong>{st.isBudgeted ? `Yes (${st.budgetValue ?? 0})` : 'No'}</strong></div>
          </div>
        </div>
      )}

      {tab === 'activity' && (
        <div className="sf-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <form onSubmit={handleComment} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <MentionTextarea
              value={commentText}
              onChange={setCommentText}
              users={users}
              rows={3}
              placeholder="Write a comment... Type @ to search & mention a teammate"
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
                <input type="checkbox" checked={isClientComment} onChange={(e) => setIsClientComment(e.target.checked)} />
                Post as client comment
              </label>
              <button type="submit" className="sf-btn sf-btn-primary sf-btn-sm"><Send size={14} /> Submit Comment</button>
            </div>
          </form>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {comments.map((c) => (
              <div key={c.commentId} style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-disabled)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                  <strong>{c.authorName || `User #${c.userId}`}</strong>
                  <span style={{ color: 'var(--text-muted)' }}>{new Date(c.createdAt).toLocaleString()}</span>
                </div>
                <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(c.bodyHtml || '') }} />
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'timelogs' && (
        <div className="sf-table-wrap">
          <table className="sf-table">
            <thead>
              <tr><th>User</th><th>Start Time</th><th>End Time</th><th>Duration</th></tr>
            </thead>
            <tbody>
              {worklogs.map((w) => (
                <tr key={w.workLogId}>
                  <td>{w.userFullName || `User #${w.userId}`}</td>
                  <td>{new Date(w.startTime).toLocaleString()}</td>
                  <td>{w.endTime ? new Date(w.endTime).toLocaleString() : <span className="sf-badge badge-progress">Running</span>}</td>
                  <td><strong>{fmtSec(w.durationSeconds)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'milestones' && (
        <div className="sf-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {milestones.length === 0 ? (
            <div style={{ color: 'var(--text-muted)' }}>No milestones yet for this project.</div>
          ) : (
            milestones.map((m) => (
              <div key={m.milestoneId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 12, border: '1px solid var(--border)', borderRadius: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Flag size={16} color={m.isCompleted ? 'var(--emerald)' : 'var(--amber)'} />
                  <div>
                    <div style={{ fontWeight: 600 }}>{m.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Due: {new Date(m.dueDate).toLocaleDateString()}</div>
                  </div>
                </div>
                <span className={`sf-badge ${m.isCompleted ? 'badge-done' : 'badge-todo'}`}>
                  {m.isCompleted ? 'Completed' : 'Pending'}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
