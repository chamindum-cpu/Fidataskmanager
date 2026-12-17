import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Filter, Search } from 'lucide-react';
import { apiClient } from '../../api/axiosClient';

export default function MyTasksPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [specialFilter, setSpecialFilter] = useState('');

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['my-subtasks'],
    queryFn: async () => (await apiClient.get('/subtasks/my')).data,
  });

  const now = new Date();
  const filtered = items.filter((st) => {
    if (search && !`${st.subTaskName} ${st.taskName}`.toLowerCase().includes(search.toLowerCase())) return false;
    if (statusFilter && String(st.statusId) !== statusFilter) return false;
    if (priorityFilter && String(st.priorityId) !== priorityFilter) return false;
    if (specialFilter === 'pending' && st.isComplete) return false;
    if (specialFilter === 'delay' && (st.isComplete || new Date(st.endDate) >= now)) return false;
    if (specialFilter === 'critical' && st.priorityId !== 3) return false;
    return true;
  });

  const completed = filtered.filter((s) => s.isComplete || s.completionPercentage === 100).length;
  const inProgress = filtered.filter((s) => !s.isComplete && s.completionPercentage > 0).length;
  const pending = filtered.length - completed - inProgress;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="sf-card-glass" style={{ padding: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800 }}>My Projects &amp; Tasks</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>View and filter all subtasks assigned to you</p>
      </div>

      <div className="kpi-grid">
        <div className="sf-card kpi-card"><div><div className="kpi-label">Total</div><div className="kpi-value">{filtered.length}</div></div></div>
        <div className="sf-card kpi-card"><div><div className="kpi-label">Pending</div><div className="kpi-value">{pending}</div></div></div>
        <div className="sf-card kpi-card"><div><div className="kpi-label">In Progress</div><div className="kpi-value" style={{ color: 'var(--blue)' }}>{inProgress}</div></div></div>
        <div className="sf-card kpi-card"><div><div className="kpi-label">Completed</div><div className="kpi-value" style={{ color: 'var(--emerald)' }}>{completed}</div></div></div>
      </div>

      <div className="sf-card toolbar-row">
        <div className="toolbar-filters" style={{ justifyContent: 'flex-start' }}>
          <Filter size={16} color="var(--text-muted)" />
          <div style={{ position: 'relative', flex: '1 1 200px', minWidth: 180 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 11, color: 'var(--text-muted)' }} />
            <input className="sf-input" style={{ paddingLeft: 32 }} placeholder="Search subtask or project..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="sf-select" style={{ flex: '1 1 130px', maxWidth: 180 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Status</option>
            <option value="1">To Do</option>
            <option value="2">In Progress</option>
            <option value="3">Complete</option>
          </select>
          <select className="sf-select" style={{ flex: '1 1 130px', maxWidth: 180 }} value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
            <option value="">All Priority</option>
            <option value="3">High</option>
            <option value="2">Medium</option>
            <option value="1">Low</option>
          </select>
          <select className="sf-select" style={{ flex: '1 1 150px', maxWidth: 210 }} value={specialFilter} onChange={(e) => setSpecialFilter(e.target.value)}>
            <option value="">Special Filters</option>
            <option value="pending">Pending (Not Complete)</option>
            <option value="delay">Delayed (Overdue)</option>
            <option value="critical">Critical (High Priority)</option>
          </select>
        </div>
      </div>

      <div className="sf-table-wrap">
        <table className="sf-table">
          <thead>
            <tr><th>Project</th><th>Subtask</th><th>Priority</th><th>Planned End</th><th>Progress</th><th>Action</th></tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: 30 }}>Loading...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: 30, color: 'var(--text-muted)' }}>No assigned subtasks match your filters.</td></tr>
            ) : (
              filtered.map((st) => (
                <tr key={st.subTaskId}>
                  <td>{st.taskName}</td>
                  <td style={{ fontWeight: 600 }}>{st.subTaskName}</td>
                  <td><span className={`sf-badge ${st.priorityId === 3 ? 'badge-high' : st.priorityId === 1 ? 'badge-low' : 'badge-medium'}`}>{st.priorityName || 'Medium'}</span></td>
                  <td>{new Date(st.endDate).toLocaleDateString()}</td>
                  <td><strong>{st.completionPercentage}%</strong></td>
                  <td><button className="sf-btn sf-btn-primary sf-btn-sm" onClick={() => navigate(`/subtasks/${st.subTaskId}`)}>Open</button></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
