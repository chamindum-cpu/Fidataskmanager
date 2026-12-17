import { useRef, useState } from 'react';
import { X, Paperclip, Bold, Italic, Underline, List, ListOrdered, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/axiosClient';

export default function AddSubTaskModal({
  projectId,
  parentId,
  existingSubtasks = [],
  users = [],
  onClose,
  onSaved,
}) {
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({
    subTaskName: '',
    startDate: today,
    startTime: '09:00',
    endDate: today,
    endTime: '17:00',
    priorityId: 2,
    weightageValue: 1,
    isBudgeted: false,
    budgetValue: '',
    unitId: 2, // Rs
    isComplete: false,
    assigneeIds: [],
    dependencyIds: [],
  });
  const [assigneeSearch, setAssigneeSearch] = useState('');
  const [attachedFiles, setAttachedFiles] = useState([]);
  const [saving, setSaving] = useState(false);

  const editorRef = useRef(null);
  const fileRef = useRef(null);

  const execFormat = (cmd) => {
    document.execCommand(cmd, false, null);
    editorRef.current?.focus();
  };

  const toggleId = (field, id) => {
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].includes(id) ? prev[field].filter((x) => x !== id) : [...prev[field], id],
    }));
  };

  const filteredUsers = users.filter((u) =>
    `${u.fullName} ${u.username} ${u.email}`.toLowerCase().includes(assigneeSearch.toLowerCase())
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.subTaskName.trim()) {
      toast.error('Sub Task Name is required.');
      return;
    }

    const startIso = new Date(`${form.startDate}T${form.startTime || '09:00'}`).toISOString();
    const endIso = new Date(`${form.endDate}T${form.endTime || '17:00'}`).toISOString();
    if (new Date(endIso) < new Date(startIso)) {
      toast.error('End date & time must be on or after start date & time.');
      return;
    }

    setSaving(true);
    try {
      const richHtml = editorRef.current?.innerHTML || '';
      const plainText = editorRef.current?.innerText || '';

      const { data } = await apiClient.post('/subtasks', {
        taskId: Number(projectId),
        parentSubTaskId: parentId || null,
        subTaskName: form.subTaskName.trim(),
        priorityId: Number(form.priorityId),
        weightageValue: Number(form.weightageValue),
        startDate: startIso,
        endDate: endIso,
        description: plainText.trim(),
        richDescription: richHtml,
        isBudgeted: form.isBudgeted,
        budgetValue: form.isBudgeted && form.budgetValue ? Number(form.budgetValue) : null,
        unitId: form.isBudgeted ? Number(form.unitId) : null,
        isComplete: form.isComplete,
        assigneeIds: form.assigneeIds,
        dependencyIds: form.dependencyIds,
      });

      const createdId = data?.subTaskId;
      // Upload any attached PDFs/Images linked to this subtask
      if (createdId && attachedFiles.length > 0) {
        for (const f of attachedFiles) {
          const fd = new FormData();
          fd.append('File', f);
          fd.append('TaskId', String(projectId));
          fd.append('SubTaskId', String(createdId));
          await apiClient.post('/documents/upload', fd, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
        }
      }

      toast.success('Sub Task created successfully.');
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create subtask.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="sf-modal-overlay" onClick={onClose}>
      <div className="sf-modal" style={{ maxWidth: 920 }} onClick={(e) => e.stopPropagation()}>
        <div className="sf-modal-header">
          <div>
            <h2 style={{ fontSize: 18 }}>
              {parentId ? `Add Child Sub Task (Parent #${parentId})` : 'Add Sub Task'}
            </h2>
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Configure scheduling, priority, weightage, dependencies, assignees, budget, description &amp; attachments
            </p>
          </div>
          <button className="sf-icon-btn" onClick={onClose}><X size={16} /></button>
        </div>

        <form onSubmit={handleSubmit} className="split-2-col" style={{ gap: 20 }}>
          {/* LEFT COLUMN: Description & Attachments */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label className="sf-label">Attach PDF / Image</label>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,image/*"
                multiple
                hidden
                onChange={(e) => setAttachedFiles((prev) => [...prev, ...Array.from(e.target.files || [])])}
              />
              <button
                type="button"
                className="sf-btn sf-btn-secondary sf-btn-sm"
                style={{ width: '100%', justifyContent: 'center', borderStyle: 'dashed', padding: '12px' }}
                onClick={() => fileRef.current?.click()}
              >
                <Paperclip size={15} /> Attach PDF or Image Files
              </button>
              {attachedFiles.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                  {attachedFiles.map((f, idx) => (
                    <span key={`${f.name}-${idx}`} className="sf-badge badge-progress" style={{ gap: 6 }}>
                      {f.name}
                      <X
                        size={12}
                        style={{ cursor: 'pointer' }}
                        onClick={() => setAttachedFiles((prev) => prev.filter((_, i) => i !== idx))}
                      />
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <label className="sf-label">Sub Task Description (Rich Text)</label>
              <div style={{ border: '1.5px solid var(--border-strong)', borderRadius: 12, overflow: 'hidden', background: 'var(--bg-card)', flex: 1, display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', gap: 4, padding: '6px 8px', borderBottom: '1px solid var(--border)', background: 'var(--bg-disabled)' }}>
                  <button type="button" className="sf-btn sf-btn-ghost sf-btn-sm" onClick={() => execFormat('bold')} title="Bold"><Bold size={14} /></button>
                  <button type="button" className="sf-btn sf-btn-ghost sf-btn-sm" onClick={() => execFormat('italic')} title="Italic"><Italic size={14} /></button>
                  <button type="button" className="sf-btn sf-btn-ghost sf-btn-sm" onClick={() => execFormat('underline')} title="Underline"><Underline size={14} /></button>
                  <button type="button" className="sf-btn sf-btn-ghost sf-btn-sm" onClick={() => execFormat('insertUnorderedList')} title="Bullet List"><List size={14} /></button>
                  <button type="button" className="sf-btn sf-btn-ghost sf-btn-sm" onClick={() => execFormat('insertOrderedList')} title="Numbered List"><ListOrdered size={14} /></button>
                </div>
                <div
                  ref={editorRef}
                  contentEditable
                  style={{
                    minHeight: 220,
                    padding: 12,
                    outline: 'none',
                    fontSize: 13,
                    color: 'var(--text-primary)',
                    flex: 1,
                  }}
                />
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Full Sub Task Properties */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
            <div>
              <label className="sf-label">Sub Task Name *</label>
              <input
                className="sf-input"
                placeholder="Enter sub task name..."
                value={form.subTaskName}
                onChange={(e) => setForm({ ...form, subTaskName: e.target.value })}
                required
              />
            </div>

            {/* Scheduling (Date + Time) */}
            <div className="form-grid-2">
              <div>
                <label className="sf-label">Start Date *</label>
                <input type="date" className="sf-input" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} required />
              </div>
              <div>
                <label className="sf-label">Start Time *</label>
                <input type="time" className="sf-input" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} required />
              </div>
            </div>
            <div className="form-grid-2">
              <div>
                <label className="sf-label">End Date *</label>
                <input type="date" className="sf-input" min={form.startDate} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} required />
              </div>
              <div>
                <label className="sf-label">End Time *</label>
                <input type="time" className="sf-input" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} required />
              </div>
            </div>

            {/* Task Properties */}
            <div className="form-grid-2">
              <div>
                <label className="sf-label">Priority *</label>
                <select className="sf-select" value={form.priorityId} onChange={(e) => setForm({ ...form, priorityId: e.target.value })}>
                  <option value={1}>Low</option>
                  <option value={2}>Medium</option>
                  <option value={3}>High</option>
                </select>
              </div>
              <div>
                <label className="sf-label">Weightage *</label>
                <input type="number" min={1} className="sf-input" value={form.weightageValue} onChange={(e) => setForm({ ...form, weightageValue: e.target.value })} required />
              </div>
            </div>

            {/* Dependencies Multi-Select */}
            <div>
              <label className="sf-label">Dependencies ({form.dependencyIds.length} selected)</label>
              <div style={{ maxHeight: 100, overflowY: 'auto', border: '1px solid var(--border-strong)', borderRadius: 10, padding: 8, background: 'var(--bg-disabled)' }}>
                {existingSubtasks.length === 0 ? (
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>No existing subtasks to depend on.</div>
                ) : (
                  existingSubtasks.map((st) => (
                    <label key={st.subTaskId} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, padding: '3px 4px', cursor: 'pointer' }}>
                      <input type="checkbox" checked={form.dependencyIds.includes(st.subTaskId)} onChange={() => toggleId('dependencyIds', st.subTaskId)} />
                      <span>{st.subTaskName}</span>
                    </label>
                  ))
                )}
              </div>
            </div>

            {/* Assignees Searchable Multi-Select */}
            <div>
              <label className="sf-label">Assignee(s) ({form.assigneeIds.length} selected)</label>
              <div style={{ position: 'relative', marginBottom: 6 }}>
                <Search size={13} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--text-muted)' }} />
                <input
                  className="sf-input"
                  style={{ paddingLeft: 30, paddingTop: 6, paddingBottom: 6, fontSize: 12 }}
                  placeholder="Search team members..."
                  value={assigneeSearch}
                  onChange={(e) => setAssigneeSearch(e.target.value)}
                />
              </div>
              <div style={{ maxHeight: 110, overflowY: 'auto', border: '1px solid var(--border-strong)', borderRadius: 10, padding: 8, background: 'var(--bg-disabled)' }}>
                {filteredUsers.length === 0 ? (
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>No users available.</div>
                ) : (
                  filteredUsers.map((u) => (
                    <label key={u.userId} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, padding: '3px 4px', cursor: 'pointer' }}>
                      <input type="checkbox" checked={form.assigneeIds.includes(u.userId)} onChange={() => toggleId('assigneeIds', u.userId)} />
                      <span>{u.fullName} <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>({u.username})</span></span>
                    </label>
                  ))
                )}
              </div>
            </div>

            {/* Budget & Progress */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 4 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                <input type="checkbox" checked={form.isBudgeted} onChange={(e) => setForm({ ...form, isBudgeted: e.target.checked })} />
                Does this task have a budget?
              </label>

              {form.isBudgeted && (
                <div className="form-grid-2">
                  <div>
                    <label className="sf-label">Budget Amount</label>
                    <input type="number" step="0.01" className="sf-input" value={form.budgetValue} onChange={(e) => setForm({ ...form, budgetValue: e.target.value })} placeholder="0.00" />
                  </div>
                  <div>
                    <label className="sf-label">Budget Unit</label>
                    <select className="sf-select" value={form.unitId} onChange={(e) => setForm({ ...form, unitId: e.target.value })}>
                      <option value={1}>pcs</option>
                      <option value={2}>Rs</option>
                      <option value={3}>Manpower</option>
                    </select>
                  </div>
                </div>
              )}

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                <input type="checkbox" checked={form.isComplete} onChange={(e) => setForm({ ...form, isComplete: e.target.checked })} />
                Is the task complete?
              </label>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
              <button type="button" className="sf-btn sf-btn-secondary" onClick={onClose}>Close</button>
              <button type="submit" className="sf-btn sf-btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Sub Task'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
