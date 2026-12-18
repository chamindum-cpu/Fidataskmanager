import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Zap, Plus, Trash2, ArrowRight, Sliders, CheckCircle2, PauseCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/axiosClient';
import { useConfirm } from '../../context/ConfirmContext';

const TRIGGERS = [
  { value: 'ALL_SUBTASKS_DONE', label: 'When ALL Subtasks in a Project reach 100%' },
  { value: 'SUBTASK_COMPLETED', label: 'When ANY Subtask is marked 100% Complete' },
  { value: 'SUBTASK_CREATED', label: 'When a NEW Subtask is Created' },
];

const ACTIONS = [
  { value: 'COMPLETE_PROJECT', label: 'Automatically mark Parent Project as Completed' },
  { value: 'NOTIFY_PROJECT_MASTER', label: 'Send real-time SignalR alert to Project Master' },
  { value: 'SET_HIGH_PRIORITY', label: 'Escalate Subtask Priority to High' },
];

export default function AutomationsPage() {
  const { confirm } = useConfirm();
  const qc = useQueryClient();
  const [tab, setTab] = useState('automations');

  // Automation Rule Builder
  const [ruleName, setRuleName] = useState('');
  const [triggerType, setTriggerType] = useState('ALL_SUBTASKS_DONE');
  const [actionType, setActionType] = useState('COMPLETE_PROJECT');

  // Custom Field Builder
  const [entityType, setEntityType] = useState('SubTask');
  const [fieldName, setFieldName] = useState('');
  const [fieldType, setFieldType] = useState('text');
  const [selectOptions, setSelectOptions] = useState('');

  const { data: rules = [], isLoading: loadingRules } = useQuery({
    queryKey: ['automation-rules'],
    queryFn: async () => (await apiClient.get('/automations')).data,
  });

  const { data: fields = [], isLoading: loadingFields } = useQuery({
    queryKey: ['custom-field-defs'],
    queryFn: async () => (await apiClient.get('/customizations/fields')).data,
  });

  const handleCreateRule = async (e) => {
    e.preventDefault();
    if (!ruleName.trim()) return;
    try {
      await apiClient.post('/automations', {
        ruleName: ruleName.trim(),
        triggerType,
        actionType,
      });
      setRuleName('');
      toast.success('Automation rule activated!');
      qc.invalidateQueries({ queryKey: ['automation-rules'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create automation rule.');
    }
  };

  const handleToggleRule = async (rule) => {
    try {
      await apiClient.patch(`/automations/${rule.ruleId}/toggle`, { isActive: !rule.isActive });
      toast.success(rule.isActive ? 'Automation paused.' : 'Automation enabled.');
      qc.invalidateQueries({ queryKey: ['automation-rules'] });
    } catch {
      toast.error('Failed to update rule.');
    }
  };

  const handleDeleteRule = async (ruleId) => {
    const ok = await confirm({ title: 'Delete Automation Rule', message: 'Delete this automation rule?', confirmText: 'Delete' });
    if (!ok) return;
    try {
      await apiClient.delete(`/automations/${ruleId}`);
      toast.success('Automation deleted.');
      qc.invalidateQueries({ queryKey: ['automation-rules'] });
    } catch {
      toast.error('Failed to delete rule.');
    }
  };

  const handleCreateField = async (e) => {
    e.preventDefault();
    if (!fieldName.trim()) return;
    const optionsJson =
      fieldType === 'select'
        ? JSON.stringify(
            selectOptions
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          )
        : null;

    try {
      await apiClient.post('/customizations/fields', {
        entityType,
        fieldName: fieldName.trim(),
        fieldType,
        optionsJson,
      });
      setFieldName('');
      setSelectOptions('');
      toast.success('Custom field added to workspace!');
      qc.invalidateQueries({ queryKey: ['custom-field-defs'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create custom field.');
    }
  };

  const handleDeleteField = async (fieldId) => {
    const ok = await confirm({ title: 'Remove Custom Field', message: 'Remove this custom field?', confirmText: 'Remove' });
    if (!ok) return;
    try {
      await apiClient.delete(`/customizations/fields/${fieldId}`);
      toast.success('Custom field removed.');
      qc.invalidateQueries({ queryKey: ['custom-field-defs'] });
    } catch {
      toast.error('Could not remove custom field.');
    }
  };

  return (
    <div className="page-stack">
      <div className="sf-card-glass page-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Workflow Automations &amp; Custom Fields</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            Eliminate repetitive updates with no-code <strong>When X → Do Y</strong> rules and dynamic domain fields
          </p>
        </div>

        <div className="tabs-scroll">
          <button
            type="button"
            className={`sf-btn sf-btn-sm ${tab === 'automations' ? 'sf-btn-primary' : 'sf-btn-secondary'}`}
            onClick={() => setTab('automations')}
          >
            <Zap size={14} /> Workflow Automations ({rules.length})
          </button>
          <button
            type="button"
            className={`sf-btn sf-btn-sm ${tab === 'fields' ? 'sf-btn-primary' : 'sf-btn-secondary'}`}
            onClick={() => setTab('fields')}
          >
            <Sliders size={14} /> Custom Fields ({fields.length})
          </button>
        </div>
      </div>

      {tab === 'automations' ? (
        <>
          {/* No-Code Builder Card */}
          <form onSubmit={handleCreateRule} className="sf-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontWeight: 800, fontSize: 15, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Zap size={17} color="#F5C518" /> Create No-Code Automation Rule
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 12, alignItems: 'end' }}>
              <div>
                <label className="sf-label">Rule Name *</label>
                <input
                  className="sf-input"
                  placeholder="e.g. Auto-close completed projects"
                  value={ruleName}
                  onChange={(e) => setRuleName(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="sf-label" style={{ color: '#18A5DD' }}>WHEN (Trigger)</label>
                <select className="sf-select" value={triggerType} onChange={(e) => setTriggerType(e.target.value)}>
                  {TRIGGERS.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="sf-label" style={{ color: '#71BD43' }}>THEN (Action)</label>
                <select className="sf-select" value={actionType} onChange={(e) => setActionType(e.target.value)}>
                  {ACTIONS.map((a) => (
                    <option key={a.value} value={a.value}>{a.label}</option>
                  ))}
                </select>
              </div>

              <button type="submit" className="sf-btn sf-btn-primary">
                <Plus size={15} /> Activate Rule
              </button>
            </div>
          </form>

          {/* Active Automation Rules List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {loadingRules ? (
              <div className="sf-card" style={{ padding: 30, textAlign: 'center' }}>Loading automations...</div>
            ) : (
              rules.map((r) => {
                const trigLabel = TRIGGERS.find((t) => t.value === r.triggerType)?.label || r.triggerType;
                const actLabel = ACTIONS.find((a) => a.value === r.actionType)?.label || r.actionType;
                return (
                  <div
                    key={r.ruleId}
                    className="sf-card"
                    style={{
                      padding: 16,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 12,
                      opacity: r.isActive ? 1 : 0.6,
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <strong style={{ fontSize: 14.5 }}>{r.ruleName}</strong>
                        <span className={`sf-badge ${r.isActive ? 'badge-done' : 'badge-todo'}`}>
                          {r.isActive ? 'Active' : 'Paused'}
                        </span>
                        <span className="sf-badge badge-progress">
                          Triggered {r.triggerCount}×
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
                        <span style={{ padding: '3px 8px', borderRadius: 6, background: 'rgba(24,165,221,0.12)', color: '#18A5DD', fontWeight: 600 }}>
                          {trigLabel}
                        </span>
                        <ArrowRight size={14} />
                        <span style={{ padding: '3px 8px', borderRadius: 6, background: 'rgba(113,189,67,0.14)', color: '#71BD43', fontWeight: 600 }}>
                          {actLabel}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <button
                        type="button"
                        className="sf-btn sf-btn-secondary sf-btn-sm"
                        onClick={() => handleToggleRule(r)}
                      >
                        {r.isActive ? <><PauseCircle size={14} /> Pause</> : <><CheckCircle2 size={14} /> Enable</>}
                      </button>
                      <button
                        type="button"
                        className="sf-btn sf-btn-danger sf-btn-sm"
                        onClick={() => handleDeleteRule(r.ruleId)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      ) : (
        <>
          {/* Custom Fields Builder */}
          <form onSubmit={handleCreateField} className="sf-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontWeight: 800, fontSize: 15 }}>Add Workspace Custom Field</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12, alignItems: 'end' }}>
              <div>
                <label className="sf-label">Applies To</label>
                <select className="sf-select" value={entityType} onChange={(e) => setEntityType(e.target.value)}>
                  <option value="SubTask">SubTask (Drawer)</option>
                  <option value="Project">Project</option>
                </select>
              </div>
              <div>
                <label className="sf-label">Field Label *</label>
                <input
                  className="sf-input"
                  placeholder="e.g. PR Link, Invoice #, Environment"
                  value={fieldName}
                  onChange={(e) => setFieldName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="sf-label">Data Type</label>
                <select className="sf-select" value={fieldType} onChange={(e) => setFieldType(e.target.value)}>
                  <option value="text">Text / URL</option>
                  <option value="number">Number / Currency</option>
                  <option value="date">Date</option>
                  <option value="select">Dropdown Select</option>
                </select>
              </div>
              {fieldType === 'select' && (
                <div>
                  <label className="sf-label">Dropdown Options (comma-separated)</label>
                  <input
                    className="sf-input"
                    placeholder="Dev, Staging, Production"
                    value={selectOptions}
                    onChange={(e) => setSelectOptions(e.target.value)}
                  />
                </div>
              )}
              <button type="submit" className="sf-btn sf-btn-primary">
                <Plus size={15} /> Create Field
              </button>
            </div>
          </form>

          {/* Custom Fields Table */}
          <div className="sf-table-wrap">
            <table className="sf-table">
              <thead>
                <tr><th>ID</th><th>Field Name</th><th>Applies To</th><th>Type</th><th>Options</th><th>Action</th></tr>
              </thead>
              <tbody>
                {loadingFields ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 24 }}>Loading fields...</td></tr>
                ) : fields.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>No custom fields defined yet.</td></tr>
                ) : (
                  fields.map((f) => (
                    <tr key={f.fieldId}>
                      <td>#{f.fieldId}</td>
                      <td style={{ fontWeight: 700 }}>{f.fieldName}</td>
                      <td><span className="sf-badge badge-progress">{f.entityType}</span></td>
                      <td><span className="sf-badge badge-todo">{f.fieldType}</span></td>
                      <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{f.optionsJson || '-'}</td>
                      <td>
                        <button type="button" className="sf-btn sf-btn-danger sf-btn-sm" onClick={() => handleDeleteField(f.fieldId)}>
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
