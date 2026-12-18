import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Layers, Plus, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/axiosClient';
import { useConfirm } from '../../context/ConfirmContext';

export default function TemplatesPage() {
  const { confirm } = useConfirm();
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ templateName: '', section: 'General', timeRange: '30 Days', description: '' });

  const { data: templates = [] } = useQuery({
    queryKey: ['templates'],
    queryFn: async () => (await apiClient.get('/templates')).data,
  });

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post('/templates', { ...form, structureJson: '[]' });
      toast.success('Template created.');
      setShowCreate(false);
      setForm({ templateName: '', section: 'General', timeRange: '30 Days', description: '' });
      qc.invalidateQueries({ queryKey: ['templates'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create template.');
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
      <div className="sf-card-glass" style={{ padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Project Template Library</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Standardize recurring implementations and project blueprints</p>
        </div>
        <button className="sf-btn sf-btn-primary" onClick={() => setShowCreate(true)}><Plus size={16} /> Create Template</button>
      </div>

      {Object.keys(grouped).length === 0 ? (
        <div className="sf-card" style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>No templates found.</div>
      ) : (
        Object.entries(grouped).map(([section, items]) => (
          <div key={section} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h3 style={{ fontSize: 15, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={16} color="var(--indigo)" /> {section}
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 14 }}>
              {items.map((t) => (
                <div key={t.templateId} className="sf-card sf-card-hover" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <strong>{t.templateName}</strong>
                    <span className="sf-badge badge-progress">{t.timeRange || 'Standard'}</span>
                  </div>
                  <p style={{ fontSize: 12.5, color: 'var(--text-muted)', flex: 1 }}>{t.description || 'No description.'}</p>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                    <button className="sf-btn sf-btn-danger sf-btn-sm" onClick={() => handleDelete(t.templateId)}><Trash2 size={13} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}

      {showCreate && (
        <div className="sf-modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="sf-modal" onClick={(e) => e.stopPropagation()}>
            <div className="sf-modal-header">
              <h2>Create New Template</h2>
              <button className="sf-icon-btn" onClick={() => setShowCreate(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div><label className="sf-label">Template Name *</label><input className="sf-input" value={form.templateName} onChange={(e) => setForm({ ...form, templateName: e.target.value })} required /></div>
              <div className="form-grid-2">
                <div><label className="sf-label">Section *</label><input className="sf-input" value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })} required /></div>
                <div><label className="sf-label">Time Range *</label><input className="sf-input" value={form.timeRange} onChange={(e) => setForm({ ...form, timeRange: e.target.value })} required /></div>
              </div>
              <div><label className="sf-label">Description</label><textarea className="sf-textarea" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="sf-btn sf-btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="sf-btn sf-btn-primary">Create Template</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
