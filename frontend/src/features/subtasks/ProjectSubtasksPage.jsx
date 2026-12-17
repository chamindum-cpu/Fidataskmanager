import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Download, GanttChart, Plus, Trash2, Edit3, BarChart3 } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/axiosClient';
import ProjectChartsOverview from './ProjectChartsOverview';
import AddSubTaskModal from './AddSubTaskModal';

export default function ProjectSubtasksPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [showCharts, setShowCharts] = useState(true);
  const [parentId, setParentId] = useState(null);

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

  const refresh = () => qc.invalidateQueries({ queryKey: ['subtasks', projectId] });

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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="sf-card-glass" style={{ padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="sf-icon-btn" onClick={() => navigate('/dashboard')}><ArrowLeft size={16} /></button>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 800 }}>{project?.taskName || `Project #${projectId}`}</h1>
            <p style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              Master: {project?.taskMasterName || '-'} · {subtasks.length} subtasks · Weight Progress: <strong>{weightedProgress}%</strong> ({completedCount} completed)
            </p>
          </div>
        </div>

        <div className="page-header-actions">
          <button className="sf-btn sf-btn-secondary sf-btn-sm" onClick={() => setShowCharts((v) => !v)}>
            <BarChart3 size={15} /> {showCharts ? 'Hide Charts' : 'Show Charts'}
          </button>
          <button className="sf-btn sf-btn-secondary sf-btn-sm" onClick={() => navigate(`/projects/${projectId}/gantt`)}>
            <GanttChart size={15} /> Gantt &amp; Critical Path
          </button>
          <button className="sf-btn sf-btn-secondary sf-btn-sm" onClick={handleExport}>
            <Download size={15} /> Export Excel
          </button>
          <button className="sf-btn sf-btn-primary sf-btn-sm" onClick={() => { setParentId(null); setShowAdd(true); }}>
            <Plus size={15} /> Add Sub Task
          </button>
        </div>
      </div>

      {showCharts && <ProjectChartsOverview subtasks={subtasks} />}

      <div className="sf-table-wrap">
        <table className="sf-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Sub Task</th>
              <th>Start Date</th>
              <th>End Date</th>
              <th>Priority</th>
              <th>Weight</th>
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
              subtasks.map((st, idx) => (
                <tr key={st.subTaskId}>
                  <td>{st.parentSubTaskId ? `↳ ${idx + 1}` : idx + 1}</td>
                  <td style={{ paddingLeft: st.parentSubTaskId ? 30 : 14 }}>
                    <div style={{ fontWeight: 600 }}>{st.subTaskName}</div>
                    <button
                      className="sf-btn sf-btn-ghost sf-btn-sm"
                      style={{ padding: '2px 6px', fontSize: 11 }}
                      onClick={() => { setParentId(st.subTaskId); setShowAdd(true); }}
                    >
                      + Add child
                    </button>
                  </td>
                  <td>{new Date(st.startDate).toLocaleDateString()}</td>
                  <td>{new Date(st.endDate).toLocaleDateString()}</td>
                  <td>
                    <span className={`sf-badge ${st.priorityId === 3 ? 'badge-high' : st.priorityId === 1 ? 'badge-low' : 'badge-medium'}`}>
                      {st.priorityName || 'Medium'}
                    </span>
                  </td>
                  <td>{st.weightageValue}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        defaultValue={st.completionPercentage}
                        onMouseUp={(e) => handleProgress(st.subTaskId, e.target.value)}
                        style={{ width: 90 }}
                      />
                      <span style={{ fontWeight: 600, fontSize: 12 }}>{st.completionPercentage}%</span>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="sf-btn sf-btn-primary sf-btn-sm" onClick={() => navigate(`/subtasks/${st.subTaskId}`)}>
                        <Edit3 size={13} /> Open
                      </button>
                      <button className="sf-btn sf-btn-danger sf-btn-sm" onClick={() => handleDelete(st.subTaskId)}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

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
