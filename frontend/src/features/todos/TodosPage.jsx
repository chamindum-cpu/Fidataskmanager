import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/axiosClient';

export default function TodosPage() {
  const qc = useQueryClient();
  const [status, setStatus] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [dueDate, setDueDate] = useState('');

  const { data: todos = [] } = useQuery({
    queryKey: ['todos', status],
    queryFn: async () => (await apiClient.get('/todos', { params: { status: status || undefined } })).data,
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ['todos'] });

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post('/todos', { title, priority, dueDate: dueDate || null });
      toast.success('To-do added.');
      setTitle('');
      setShowAdd(false);
      refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add todo.');
    }
  };

  const handleStatus = async (id, next) => {
    await apiClient.patch(`/todos/${id}/status`, { status: next });
    refresh();
  };

  const handleDelete = async (id) => {
    await apiClient.delete(`/todos/${id}`);
    toast.success('Deleted.');
    refresh();
  };

  const pending = todos.filter((t) => t.status.toLowerCase() === 'pending').length;
  const inProgress = todos.filter((t) => t.status.toLowerCase() === 'in progress').length;
  const completed = todos.filter((t) => t.status.toLowerCase() === 'completed').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="sf-card-glass" style={{ padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>To-Do Manager</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Track personal tasks, filter by status, and add items in one click</p>
        </div>
        <button className="sf-btn sf-btn-primary" onClick={() => setShowAdd(true)}><Plus size={16} /> Quick Add</button>
      </div>

      <div className="kpi-grid">
        <div className="sf-card kpi-card"><div><div className="kpi-label">Total</div><div className="kpi-value">{todos.length}</div></div></div>
        <div className="sf-card kpi-card"><div><div className="kpi-label">Pending</div><div className="kpi-value">{pending}</div></div></div>
        <div className="sf-card kpi-card"><div><div className="kpi-label">In Progress</div><div className="kpi-value" style={{ color: 'var(--blue)' }}>{inProgress}</div></div></div>
        <div className="sf-card kpi-card"><div><div className="kpi-label">Completed</div><div className="kpi-value" style={{ color: 'var(--emerald)' }}>{completed}</div></div></div>
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        {['', 'Pending', 'In Progress', 'Completed'].map((s) => (
          <button key={s || 'all'} className={`sf-btn sf-btn-sm ${status === s ? 'sf-btn-primary' : 'sf-btn-secondary'}`} onClick={() => setStatus(s)}>
            {s || 'All'}
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 14 }}>
        {todos.map((t) => (
          <div key={t.todoId} className="sf-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <strong style={{ fontSize: 14 }}>{t.title}</strong>
              <span className={`sf-badge ${t.priority === 'High' ? 'badge-high' : t.priority === 'Low' ? 'badge-low' : 'badge-medium'}`}>{t.priority}</span>
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Created: {new Date(t.createdAt).toLocaleDateString()}</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <select className="sf-select" style={{ width: 140 }} value={t.status} onChange={(e) => handleStatus(t.todoId, e.target.value)}>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
              <button className="sf-btn sf-btn-danger sf-btn-sm" onClick={() => handleDelete(t.todoId)}><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
      </div>

      {showAdd && (
        <div className="sf-modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="sf-modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="sf-modal-header">
              <h2>Quick Add To-Do</h2>
              <button className="sf-icon-btn" onClick={() => setShowAdd(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="sf-label">Title *</label>
                <input className="sf-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Enter todo title..." required />
              </div>
              <div className="form-grid-2">
                <div>
                  <label className="sf-label">Priority</label>
                  <select className="sf-select" value={priority} onChange={(e) => setPriority(e.target.value)}>
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
                <div>
                  <label className="sf-label">Due Date</label>
                  <input type="date" className="sf-input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="sf-btn sf-btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
                <button type="submit" className="sf-btn sf-btn-primary">Add Todo</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
