import { useState } from 'react';
import { X, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/axiosClient';

const toDateInput = (val) => {
  if (!val) return new Date().toISOString().slice(0, 10);
  return new Date(val).toISOString().slice(0, 10);
};

export default function ProjectModal({ project, clients = [], users = [], onClose, onSaved }) {
  const isEdit = Boolean(project);
  const [form, setForm] = useState({
    taskName: project?.taskName || '',
    description: project?.description || '',
    priorityId: project?.priorityId || 2,
    statusId: project?.statusId || 1,
    clientId: project?.clientId || '',
    taskMasterId: project?.taskMasterId || users[0]?.userId || 1,
    startDate: toDateInput(project?.startDate),
    endDate: toDateInput(project?.endDate),
    isVisible: project?.isVisible ?? true,
  });

  const [showSignOff, setShowSignOff] = useState(false);
  const [companyComment, setCompanyComment] = useState(project?.companyComment || '');
  const [isFidaSuccess, setIsFidaSuccess] = useState(Boolean(project?.isFidaSuccess));
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        priorityId: Number(form.priorityId),
        statusId: Number(form.statusId),
        clientId: form.clientId ? Number(form.clientId) : null,
        taskMasterId: Number(form.taskMasterId),
      };
      if (isEdit) {
        await apiClient.put(`/projects/${project.taskId}`, payload);
        toast.success('Project updated successfully.');
      } else {
        await apiClient.post('/projects', payload);
        toast.success('Project created successfully.');
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save project.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSignOff = async () => {
    try {
      await apiClient.patch(`/projects/${project.taskId}/company-signoff`, {
        companyComment,
        isFidaSuccess,
      });
      toast.success('Company comment & FIDA Success status updated.');
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update sign-off.');
    }
  };

  return (
    <div className="sf-modal-overlay" onClick={onClose}>
      <div className="sf-modal" onClick={(e) => e.stopPropagation()}>
        <div className="sf-modal-header">
          <div>
            <h2 style={{ fontSize: 18 }}>{isEdit ? `Edit Project #${project.taskId}` : 'Create New Project'}</h2>
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Set schedule, priority, client, and visibility</p>
          </div>
          <button className="sf-icon-btn" onClick={onClose}><X size={16} /></button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label className="sf-label">Project Name *</label>
            <input className="sf-input" value={form.taskName} onChange={(e) => setForm({ ...form, taskName: e.target.value })} required />
          </div>

          <div className="form-grid-2">
            <div>
              <label className="sf-label">Company / Client</label>
              <select className="sf-select" value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}>
                <option value="">-- Select Client --</option>
                {clients.map((c) => (
                  <option key={c.clientId} value={c.clientId}>{c.clientName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="sf-label">Priority *</label>
              <select className="sf-select" value={form.priorityId} onChange={(e) => setForm({ ...form, priorityId: e.target.value })}>
                <option value={1}>Low</option>
                <option value={2}>Medium</option>
                <option value={3}>High</option>
              </select>
            </div>
          </div>

          {isEdit && (
            <div className="form-grid-2">
              <div>
                <label className="sf-label">Status *</label>
                <select className="sf-select" value={form.statusId} onChange={(e) => setForm({ ...form, statusId: e.target.value })}>
                  <option value={1}>Todo</option>
                  <option value={2}>In Progress</option>
                  <option value={3}>Done</option>
                  <option value={4}>Hold</option>
                  <option value={5}>Cancelled</option>
                </select>
              </div>
              <div>
                <label className="sf-label">Project Master</label>
                <select className="sf-select" value={form.taskMasterId} onChange={(e) => setForm({ ...form, taskMasterId: e.target.value })}>
                  {users.map((u) => (
                    <option key={u.userId} value={u.userId}>{u.fullName}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="form-grid-2">
            <div>
              <label className="sf-label">Start Date *</label>
              <input type="date" className="sf-input" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} required />
            </div>
            <div>
              <label className="sf-label">End Date *</label>
              <input type="date" className="sf-input" min={form.startDate} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} required />
            </div>
          </div>

          <div>
            <label className="sf-label">Description</label>
            <textarea className="sf-textarea" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
            <input type="checkbox" checked={form.isVisible} onChange={(e) => setForm({ ...form, isVisible: e.target.checked })} />
            Visible to users on their dashboards
          </label>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <button type="button" className="sf-btn sf-btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="sf-btn sf-btn-primary" disabled={saving}>
              {saving ? 'Saving...' : isEdit ? 'Update Project' : 'Create Project'}
            </button>
          </div>
        </form>

        {isEdit && (
          <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
            <button
              type="button"
              className="sf-btn sf-btn-ghost sf-btn-sm"
              style={{ width: '100%', justifyContent: 'space-between' }}
              onClick={() => setShowSignOff((v) => !v)}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 size={16} color="var(--emerald)" /> Company Comment &amp; FIDA Success Sign-Off
              </span>
              {showSignOff ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {showSignOff && (
              <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <textarea
                  className="sf-textarea"
                  rows={2}
                  placeholder="Enter company remark or sign-off notes..."
                  value={companyComment}
                  onChange={(e) => setCompanyComment(e.target.value)}
                />
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600 }}>
                  <input type="checkbox" checked={isFidaSuccess} onChange={(e) => setIsFidaSuccess(e.target.checked)} />
                  Project Success By FIDA ({isFidaSuccess ? 'Completed' : 'Not Completed'})
                </label>
                <button type="button" className="sf-btn sf-btn-secondary sf-btn-sm" onClick={handleSaveSignOff}>
                  Update Company Comment
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
