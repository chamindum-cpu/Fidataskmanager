import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Layers, Plus, Trash2, Edit3, FolderInput, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/axiosClient';
import { useConfirm } from '../../context/ConfirmContext';
import { parseTemplateTasks, serializeTemplateStructure } from '../../utils/templateParser';

export default function TemplatesPage() {
  const { confirm } = useConfirm();
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [form, setForm] = useState({ templateName: '', section: 'General', timeRange: '30 Days', description: '' });
  const [templateTasks, setTemplateTasks] = useState([]);
  const [newTaskName, setNewTaskName] = useState('');
  const [importProjectId, setImportProjectId] = useState('');

  const { data: templates = [] } = useQuery({
    queryKey: ['templates'],
    queryFn: async () => (await apiClient.get('/templates')).data,
  });

  const { data: projects = [] } = useQuery({
    queryKey: ['templates-projects-lookup'],
    enabled: showModal,
    queryFn: async () => (await apiClient.get('/projects')).data,
  });

  const openCreate = () => {
    setEditingTemplate(null);
    setForm({ templateName: '', section: 'General', timeRange: '30 Days', description: '' });
    setTemplateTasks([]);
    setNewTaskName('');
    setImportProjectId('');
    setShowModal(true);
  };

  const openEdit = (t) => {
    setEditingTemplate(t);
    setForm({
      templateName: t.templateName || '',
      section: t.section || 'General',
      timeRange: t.timeRange || '30 Days',
      description: t.description || '',
    });
    setTemplateTasks(parseTemplateTasks(t.structureJson));
    setNewTaskName('');
    setImportProjectId('');
    setShowModal(true);
  };

  const addTemplateTask = () => {
    if (!newTaskName.trim()) return;
    setTemplateTasks((prev) => [
      ...prev,
      {
        subTaskId: -(Date.now() + prev.length),
        parentSubTaskId: null,
        subTaskName: newTaskName.trim(),
        durationDays: 3,
        priorityId: 2,
        weightageValue: 1,
      },
    ]);
    setNewTaskName('');
  };

  const removeTemplateTask = (idx) => {
    setTemplateTasks((prev) => {
      const target = prev[idx];
      const targetId = target?.subTaskId;
      return prev.filter((item, i) => i !== idx && (!targetId || item.parentSubTaskId !== targetId));
    });
  };

  const handleImportFromProject = async () => {
    if (!importProjectId) return;
    try {
      const res = await apiClient.get(`/subtasks/by-project/${importProjectId}`);
      const list = res.data || [];
      if (list.length === 0) {
        toast.error('Selected project has no subtasks.');
        return;
      }
      const mapped = list.map((s) => {
        const start = s.startDate ? new Date(s.startDate) : null;
        const end = s.endDate ? new Date(s.endDate) : null;
        const days = start && end ? Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000)) : 3;
        return {
          subTaskId: s.subTaskId,
          parentSubTaskId: s.parentSubTaskId ?? null,
          subTaskName: s.subTaskName,
          description: s.description || '',
          durationDays: days,
          priorityId: s.priorityId || 2,
          weightageValue: s.weightageValue || 1,
        };
      });
      setTemplateTasks((prev) => [...prev, ...mapped]);
      setImportProjectId('');
      toast.success(`Imported ${mapped.length} tasks from project!`);
    } catch {
      toast.error('Could not import tasks from selected project.');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      structureJson: serializeTemplateStructure(editingTemplate?.structureJson, templateTasks),
    };
    try {
      if (editingTemplate) {
        await apiClient.put(`/templates/${editingTemplate.templateId}`, payload);
        toast.success('Template updated.');
      } else {
        await apiClient.post('/templates', payload);
        toast.success('Template created.');
      }
      setShowModal(false);
      setEditingTemplate(null);
      qc.invalidateQueries({ queryKey: ['templates'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save template.');
    }
  };

  const handleDelete = async (id) => {
    const ok = await confirm({ title: 'Delete Template', message: 'Delete this project template?', confirmText: 'Delete' });
    if (!ok) return;
    await apiClient.delete(`/templates/${id}`);
    toast.success('Template deleted.');
    qc.invalidateQueries({ queryKey: ['templates'] });
  };

  const grouped = templates.reduce((acc, t) => {
    const sec = t.section || 'General';
    acc[sec] = acc[sec] || [];
    acc[sec].push(t);
    return acc;
  }, {});

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="sf-card-glass" style={{ padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Project Template Library</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            Create &amp; edit reusable project blueprints — import them into new or existing projects
          </p>
        </div>
        <button className="sf-btn sf-btn-primary" onClick={openCreate}>
          <Plus size={16} /> Create Template
        </button>
      </div>

      {Object.keys(grouped).length === 0 ? (
        <div className="sf-card" style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>No templates found.</div>
      ) : (
        Object.entries(grouped).map(([section, items]) => (
          <div key={section} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h3 style={{ fontSize: 15, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={16} color="#18A5DD" /> {section}
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 14 }}>
              {items.map((t) => {
                const taskCount = parseTemplateTasks(t.structureJson).length;
                return (
                  <div key={t.templateId} className="sf-card sf-card-hover" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                      <strong>{t.templateName}</strong>
                      <span className="sf-badge badge-progress">{t.timeRange || 'Standard'}</span>
                    </div>
                    <p style={{ fontSize: 12.5, color: 'var(--text-muted)', flex: 1 }}>{t.description || 'No description.'}</p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                      <span className="sf-badge badge-todo" style={{ fontSize: 11 }}>{taskCount} blueprint tasks</span>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="sf-btn sf-btn-secondary sf-btn-sm" onClick={() => openEdit(t)}>
                          <Edit3 size={13} /> Edit
                        </button>
                        <button className="sf-btn sf-btn-danger sf-btn-sm" onClick={() => handleDelete(t.templateId)}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))
      )}

      {showModal && (
        <div className="sf-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="sf-modal" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
            <div className="sf-modal-header">
              <h2>{editingTemplate ? `Edit Template — ${editingTemplate.templateName}` : 'Create New Template'}</h2>
              <button className="sf-icon-btn" onClick={() => setShowModal(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="sf-label">Template Name *</label>
                <input className="sf-input" value={form.templateName} onChange={(e) => setForm({ ...form, templateName: e.target.value })} required />
              </div>
              <div className="form-grid-2">
                <div>
                  <label className="sf-label">Section *</label>
                  <input className="sf-input" value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })} required />
                </div>
                <div>
                  <label className="sf-label">Time Range *</label>
                  <input className="sf-input" value={form.timeRange} onChange={(e) => setForm({ ...form, timeRange: e.target.value })} required />
                </div>
              </div>
              <div>
                <label className="sf-label">Description</label>
                <textarea className="sf-textarea" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>

              {/* Blueprint Subtasks Editor + Import from Project */}
              <div style={{ padding: 12, borderRadius: 10, background: 'var(--bg-disabled)', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <label className="sf-label" style={{ margin: 0 }}>Blueprint Subtasks ({templateTasks.length})</label>

                <div style={{ display: 'flex', gap: 8 }}>
                  <select className="sf-select" value={importProjectId} onChange={(e) => setImportProjectId(e.target.value)}>
                    <option value="">-- Import tasks from an existing project --</option>
                    {projects.map((p) => (
                      <option key={p.taskId} value={p.taskId}>{p.taskName}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="sf-btn sf-btn-secondary sf-btn-sm"
                    onClick={handleImportFromProject}
                    disabled={!importProjectId}
                  >
                    <FolderInput size={14} /> Import
                  </button>
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="sf-input"
                    placeholder="Add subtask step (e.g. Phase 1: Kickoff & Discovery)..."
                    value={newTaskName}
                    onChange={(e) => setNewTaskName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addTemplateTask();
                      }
                    }}
                  />
                  <button type="button" className="sf-btn sf-btn-secondary sf-btn-sm" onClick={addTemplateTask}>
                    <Plus size={14} /> Add
                  </button>
                </div>

                {templateTasks.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 190, overflowY: 'auto' }}>
                    {templateTasks.map((tt, idx) => (
                      <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 10px', borderRadius: 8, background: 'var(--bg-card)', fontSize: 12.5, paddingLeft: tt.parentSubTaskId ? 24 : 10 }}>
                        <span>{tt.parentSubTaskId ? '↳ ' : `${idx + 1}. `}{tt.subTaskName || tt.name || tt.title}</span>
                        <button
                          type="button"
                          onClick={() => removeTemplateTask(idx)}
                          style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer' }}
                          title="Remove task from template"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="sf-btn sf-btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="sf-btn sf-btn-primary">{editingTemplate ? 'Save Changes' : 'Create Template'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
