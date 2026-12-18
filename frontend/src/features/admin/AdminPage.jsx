import { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ShieldCheck,
  Users,
  Calendar,
  FileSearch,
  Building2,
  FileText,
  KeyRound,
  Plus,
  Mail,
  Upload,
  Download,
  Trash2,
  Edit3,
  Flame,
  Zap,
  CheckCircle2,
  FolderKanban,
  Activity,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import UserRightsTab from './UserRightsTab';

const auditBadgeStyle = (action = '') => {
  const a = action.toUpperCase();
  if (a.includes('DELETE') || a.includes('FAIL') || a.includes('LOCK') || a.includes('REVOKE')) {
    return { background: 'rgba(227, 68, 34, 0.14)', color: '#E34422', border: '1px solid rgba(227, 68, 34, 0.30)' };
  }
  if (a.includes('CREATE') || a.includes('ADD') || a.includes('SUCCESS')) {
    return { background: 'rgba(113, 189, 67, 0.15)', color: '#4E8F28', border: '1px solid rgba(113, 189, 67, 0.32)' };
  }
  if (a.includes('UPDATE') || a.includes('EDIT') || a.includes('RIGHTS') || a.includes('ROLE')) {
    return { background: 'rgba(24, 165, 221, 0.14)', color: '#1290C2', border: '1px solid rgba(24, 165, 221, 0.32)' };
  }
  return { background: 'rgba(245, 197, 24, 0.20)', color: '#B48A04', border: '1px solid rgba(245, 197, 24, 0.38)' };
};

export default function AdminPage() {
  const { user, isAdmin } = useAuth();
  const isSuperAdmin = user?.roleName === 'SuperAdmin';
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const section = searchParams.get('tab') || 'matrix';
  const setSection = (next) => setSearchParams({ tab: next });

  // Clients & Contacts state
  const [selectedClient, setSelectedClient] = useState(null);
  const [showClientModal, setShowClientModal] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [clientForm, setClientForm] = useState({ clientName: '', address: '' });
  const [contactForm, setContactForm] = useState({ fullName: '', email: '' });

  // Documents state (project-specific upload & filter)
  const fileRef = useRef(null);
  const [docProjectId, setDocProjectId] = useState('');

  // Holidays state
  const [holidayForm, setHolidayForm] = useState({ name: '', holidayDate: '' });

  // Users state (Create & Edit)
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userForm, setUserForm] = useState({ username: '', fullName: '', email: '', password: '', roleName: 'Staff' });

  // Queries
  const { data: matrix = [] } = useQuery({
    queryKey: ['admin-matrix'],
    enabled: section === 'matrix',
    queryFn: async () => (await apiClient.get('/admin/task-matrix')).data,
  });

  const { data: clients = [] } = useQuery({
    queryKey: ['clients'],
    enabled: section === 'clients',
    queryFn: async () => (await apiClient.get('/clients')).data,
  });

  const { data: contacts = [] } = useQuery({
    queryKey: ['client-contacts', selectedClient?.clientId],
    enabled: section === 'clients' && Boolean(selectedClient),
    queryFn: async () => (await apiClient.get(`/clients/${selectedClient.clientId}/contacts`)).data,
  });

  const { data: projectsLookup = [] } = useQuery({
    queryKey: ['admin-projects-lookup'],
    enabled: section === 'documents',
    queryFn: async () => (await apiClient.get('/projects')).data,
  });

  const { data: docs = [] } = useQuery({
    queryKey: ['documents', docProjectId],
    enabled: section === 'documents',
    queryFn: async () =>
      (await apiClient.get('/documents', { params: { taskId: docProjectId || undefined } })).data,
  });

  const { data: users = [] } = useQuery({
    queryKey: ['admin-users'],
    enabled: section === 'users' && isAdmin,
    queryFn: async () => (await apiClient.get('/admin/users')).data,
  });

  const { data: holidays = [] } = useQuery({
    queryKey: ['holidays'],
    enabled: section === 'holidays',
    queryFn: async () => (await apiClient.get('/holidays')).data,
  });

  const { data: auditLogs = [] } = useQuery({
    queryKey: ['audit-logs'],
    enabled: section === 'audit' && isAdmin,
    queryFn: async () => (await apiClient.get('/admin/audit-logs')).data,
  });

  const highCount = matrix.reduce((s, r) => s + r.high.length, 0);
  const medCount = matrix.reduce((s, r) => s + r.medium.length, 0);
  const lowCount = matrix.reduce((s, r) => s + r.low.length, 0);
  const totalMatrixProjects = highCount + medCount + lowCount;

  const projectNameById = new Map(projectsLookup.map((p) => [p.taskId, p.taskName]));

  // Client Handlers
  const openCreateClient = () => {
    setEditingClient(null);
    setClientForm({ clientName: '', address: '' });
    setShowClientModal(true);
  };

  const openEditClient = (c) => {
    setEditingClient(c);
    setClientForm({ clientName: c.clientName || '', address: c.address || '' });
    setShowClientModal(true);
  };

  const handleSaveClient = async (e) => {
    e.preventDefault();
    try {
      if (editingClient) {
        await apiClient.put(`/clients/${editingClient.clientId}`, clientForm);
        toast.success('Client updated.');
      } else {
        await apiClient.post('/clients', clientForm);
        toast.success('Client added.');
      }
      setClientForm({ clientName: '', address: '' });
      setEditingClient(null);
      setShowClientModal(false);
      qc.invalidateQueries({ queryKey: ['clients'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save client.');
    }
  };

  const handleDeleteClient = async (client) => {
    if (!window.confirm(`Delete client "${client.clientName}"?`)) return;
    try {
      await apiClient.delete(`/clients/${client.clientId}`);
      toast.success('Client removed.');
      if (selectedClient?.clientId === client.clientId) setSelectedClient(null);
      qc.invalidateQueries({ queryKey: ['clients'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete client.');
    }
  };

  const handleAddContact = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post(`/clients/${selectedClient.clientId}/contacts`, contactForm);
      toast.success('Contact added.');
      setContactForm({ fullName: '', email: '' });
      qc.invalidateQueries({ queryKey: ['client-contacts', selectedClient.clientId] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add contact.');
    }
  };

  const handleDeleteContact = async (contactId) => {
    if (!window.confirm('Remove this contact?')) return;
    try {
      await apiClient.delete(`/clients/contacts/${contactId}`);
      toast.success('Contact removed.');
      qc.invalidateQueries({ queryKey: ['client-contacts', selectedClient.clientId] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not remove contact.');
    }
  };

  // Document Handlers
  const handleUploadDoc = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('File', file);
    if (docProjectId) fd.append('TaskId', docProjectId);
    try {
      await apiClient.post('/documents/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success(docProjectId ? 'Document uploaded to selected project!' : 'Document uploaded securely.');
      qc.invalidateQueries({ queryKey: ['documents'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed.');
    }
    e.target.value = '';
  };

  const handleDownloadDoc = async (doc) => {
    try {
      const res = await apiClient.get(`/documents/${doc.documentId}/download`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.originalName;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Download failed.');
    }
  };

  const handleDeleteDoc = async (docId) => {
    if (!window.confirm('Delete this document?')) return;
    try {
      await apiClient.delete(`/documents/${docId}`);
      toast.success('Document deleted.');
      qc.invalidateQueries({ queryKey: ['documents'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete document.');
    }
  };

  // Holiday Handlers
  const handleAddHoliday = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post('/holidays', holidayForm);
      toast.success('Holiday added.');
      setHolidayForm({ name: '', holidayDate: '' });
      qc.invalidateQueries({ queryKey: ['holidays'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add holiday.');
    }
  };

  const handleDeleteHoliday = async (id) => {
    if (!window.confirm('Delete this holiday?')) return;
    try {
      await apiClient.delete(`/holidays/${id}`);
      toast.success('Holiday deleted.');
      qc.invalidateQueries({ queryKey: ['holidays'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete holiday.');
    }
  };

  // User Create / Edit Handlers
  const openCreateUser = () => {
    setEditingUser(null);
    setUserForm({ username: '', fullName: '', email: '', password: '', roleName: 'Staff' });
    setShowUserModal(true);
  };

  const openEditUser = (u) => {
    setEditingUser(u);
    setUserForm({
      username: u.username || '',
      fullName: u.fullName || '',
      email: u.email || '',
      password: '',
      roleName: u.roleName || 'Staff',
    });
    setShowUserModal(true);
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    try {
      if (editingUser) {
        await apiClient.put(`/admin/users/${editingUser.userId}`, {
          fullName: userForm.fullName,
          email: userForm.email,
          roleName: userForm.roleName,
        });
        toast.success('User updated.');
      } else {
        await apiClient.post('/admin/users', userForm);
        toast.success('User created.');
      }
      setShowUserModal(false);
      setEditingUser(null);
      setUserForm({ username: '', fullName: '', email: '', password: '', roleName: 'Staff' });
      qc.invalidateQueries({ queryKey: ['admin-users'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save user.');
    }
  };

  const tabs = [
    { id: 'matrix', label: 'Task Matrix', icon: ShieldCheck, visible: true },
    { id: 'clients', label: 'Clients & Contacts', icon: Building2, visible: true },
    { id: 'documents', label: 'Documents', icon: FileText, visible: true },
    { id: 'holidays', label: 'Holidays', icon: Calendar, visible: true },
    { id: 'users', label: 'Users', icon: Users, visible: isAdmin },
    { id: 'rights', label: 'User Rights', icon: KeyRound, visible: isAdmin },
    { id: 'audit', label: 'Audit Logs', icon: FileSearch, visible: isAdmin },
  ].filter((t) => t.visible);

  const auditCreateCount = auditLogs.filter((a) => (a.action || '').toUpperCase().includes('CREATE')).length;
  const auditUpdateCount = auditLogs.filter((a) => (a.action || '').toUpperCase().includes('UPDATE')).length;
  const auditSecurityCount = auditLogs.filter((a) => {
    const act = (a.action || '').toUpperCase();
    return act.includes('DELETE') || act.includes('FAIL') || act.includes('LOCK') || act.includes('LOGIN');
  }).length;

  return (
    <div className="page-stack">
      {/* Unified Admin Header & Tabs */}
      <div className="sf-card-glass page-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Admin Management Hub</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            Manage Task Matrix, Clients &amp; Contacts, Project Documents, Holidays, Users, Rights &amp; Audit Logs
          </p>
        </div>
        <div className="tabs-scroll">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`sf-btn sf-btn-sm ${section === id ? 'sf-btn-primary' : 'sf-btn-secondary'}`}
              onClick={() => setSection(id)}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: COLORFUL TASK MATRIX */}
      {section === 'matrix' && (
        <>
          <div className="kpi-grid">
            <div className="sf-card kpi-card" style={{ borderTop: '3px solid #18A5DD' }}>
              <div>
                <div className="kpi-label">Active Matrix Projects</div>
                <div className="kpi-value" style={{ color: '#18A5DD' }}>{totalMatrixProjects}</div>
                <div className="kpi-sub">Across {matrix.length} Project Masters</div>
              </div>
              <div className="kpi-icon" style={{ background: 'rgba(24,165,221,0.14)', color: '#18A5DD' }}>
                <FolderKanban size={22} />
              </div>
            </div>

            <div className="sf-card kpi-card" style={{ borderTop: '3px solid #E34422' }}>
              <div>
                <div className="kpi-label">High Priority</div>
                <div className="kpi-value" style={{ color: '#E34422' }}>{highCount}</div>
                <div className="kpi-sub">Urgent delivery focus</div>
              </div>
              <div className="kpi-icon" style={{ background: 'rgba(227,68,34,0.14)', color: '#E34422' }}>
                <Flame size={22} />
              </div>
            </div>

            <div className="sf-card kpi-card" style={{ borderTop: '3px solid #F5C518' }}>
              <div>
                <div className="kpi-label">Medium Priority</div>
                <div className="kpi-value" style={{ color: '#D97706' }}>{medCount}</div>
                <div className="kpi-sub">Standard sprint queue</div>
              </div>
              <div className="kpi-icon" style={{ background: 'rgba(245,197,24,0.18)', color: '#D97706' }}>
                <Zap size={22} />
              </div>
            </div>

            <div className="sf-card kpi-card" style={{ borderTop: '3px solid #71BD43' }}>
              <div>
                <div className="kpi-label">Low Priority</div>
                <div className="kpi-value" style={{ color: '#71BD43' }}>{lowCount}</div>
                <div className="kpi-sub">Scheduled backlog</div>
              </div>
              <div className="kpi-icon" style={{ background: 'rgba(113,189,67,0.15)', color: '#71BD43' }}>
                <CheckCircle2 size={22} />
              </div>
            </div>
          </div>

          <div className="sf-table-wrap">
            <table className="sf-table">
              <thead>
                <tr>
                  <th>Project Master</th>
                  <th>Tracking</th>
                  <th style={{ color: '#E34422' }}>High Priority</th>
                  <th style={{ color: '#B48A04' }}>Medium Priority</th>
                  <th style={{ color: '#4E8F28' }}>Low Priority</th>
                </tr>
              </thead>
              <tbody>
                {matrix.map((row) => {
                  const rowTotal = row.high.length + row.medium.length + row.low.length;
                  return (
                    <tr key={row.taskMasterId}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span
                            style={{
                              width: 30,
                              height: 30,
                              borderRadius: '50%',
                              background: 'linear-gradient(135deg, #71BD43, #18A5DD)',
                              color: '#fff',
                              display: 'grid',
                              placeItems: 'center',
                              fontSize: 12,
                              fontWeight: 800,
                              flexShrink: 0,
                            }}
                          >
                            {(row.taskMasterName || 'U')[0].toUpperCase()}
                          </span>
                          <div>
                            <div style={{ fontWeight: 700 }}>{row.taskMasterName}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{rowTotal} projects</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`sf-badge ${row.trackingStatus === 'On track' ? 'badge-done' : 'badge-progress'}`}>
                          {row.trackingStatus}
                        </span>
                      </td>
                      {[
                        { key: 'high', border: '#E34422', bg: 'rgba(227, 68, 34, 0.06)' },
                        { key: 'medium', border: '#F5C518', bg: 'rgba(245, 197, 24, 0.08)' },
                        { key: 'low', border: '#71BD43', bg: 'rgba(113, 189, 67, 0.07)' },
                      ].map((col) => (
                        <td key={col.key}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            {row[col.key].length === 0 ? (
                              <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>—</span>
                            ) : (
                              row[col.key].slice(0, 4).map((c) => (
                                <div
                                  key={c.taskId}
                                  onClick={() => navigate(`/projects/${c.taskId}/subtasks`)}
                                  style={{
                                    padding: '7px 10px',
                                    borderRadius: 8,
                                    border: '1px solid var(--border)',
                                    borderLeft: `4px solid ${col.border}`,
                                    background: col.bg,
                                    cursor: 'pointer',
                                    fontSize: 12,
                                  }}
                                >
                                  <div style={{ fontWeight: 600 }}>{c.taskName}</div>
                                  <div style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', gap: 6, marginTop: 2 }}>
                                    <span>Due {new Date(c.endDate).toLocaleDateString()}</span>
                                    <span style={{ fontWeight: 600, color: col.border }}>{c.statusName}</span>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* TAB 2: CLIENTS & CONTACTS (Create, Edit, Delete, Contacts) */}
      {section === 'clients' && (
        <div className="page-stack">
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button className="sf-btn sf-btn-primary sf-btn-sm" onClick={openCreateClient}>
              <Plus size={15} /> Add Client
            </button>
          </div>
          <div className="sf-table-wrap">
            <table className="sf-table">
              <thead>
                <tr>
                  <th>Client Name</th>
                  <th>Address</th>
                  <th style={{ width: 250 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((c) => (
                  <tr key={c.clientId}>
                    <td style={{ fontWeight: 600 }}>
                      <Building2 size={14} style={{ marginRight: 6, verticalAlign: 'middle', color: '#18A5DD' }} />
                      {c.clientName}
                    </td>
                    <td>{c.address || '-'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button className="sf-btn sf-btn-secondary sf-btn-sm" onClick={() => setSelectedClient(c)}>
                          <Mail size={13} /> Contacts
                        </button>
                        {isAdmin && (
                          <>
                            <button className="sf-btn sf-btn-secondary sf-btn-sm" onClick={() => openEditClient(c)} title="Edit Client">
                              <Edit3 size={13} /> Edit
                            </button>
                            <button className="sf-btn sf-btn-danger sf-btn-sm" onClick={() => handleDeleteClient(c)} title="Delete Client">
                              <Trash2 size={13} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: DOCUMENTS (Project-specific upload & filter) */}
      {section === 'documents' && (
        <div className="page-stack">
          <div className="sf-card" style={{ padding: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: '1 1 280px' }}>
              <FolderKanban size={17} color="#18A5DD" />
              <select
                className="sf-select"
                style={{ maxWidth: 340 }}
                value={docProjectId}
                onChange={(e) => setDocProjectId(e.target.value)}
              >
                <option value="">All Documents / General Workspace</option>
                {projectsLookup.map((p) => (
                  <option key={p.taskId} value={p.taskId}>{p.taskName}</option>
                ))}
              </select>
            </div>

            <div>
              <input ref={fileRef} type="file" hidden onChange={handleUploadDoc} />
              <button className="sf-btn sf-btn-primary sf-btn-sm" onClick={() => fileRef.current?.click()}>
                <Upload size={15} /> {docProjectId ? 'Upload to Selected Project' : 'Upload General Document'}
              </button>
            </div>
          </div>

          <div className="sf-table-wrap">
            <table className="sf-table">
              <thead>
                <tr>
                  <th>Document</th>
                  <th>Project</th>
                  <th>Type</th>
                  <th>Size</th>
                  <th>Uploaded</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {docs.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 30, color: 'var(--text-muted)' }}>No documents uploaded yet.</td></tr>
                ) : (
                  docs.map((d) => (
                    <tr key={d.documentId}>
                      <td style={{ fontWeight: 600 }}>
                        <FileText size={14} style={{ marginRight: 6, verticalAlign: 'middle', color: '#71BD43' }} />
                        {d.originalName}
                      </td>
                      <td>
                        {d.taskId ? (
                          <span className="sf-badge badge-progress">{projectNameById.get(d.taskId) || `Project #${d.taskId}`}</span>
                        ) : (
                          <span className="sf-badge badge-todo">General</span>
                        )}
                      </td>
                      <td>{d.mimeType}</td>
                      <td>{(d.sizeBytes / 1024).toFixed(1)} KB</td>
                      <td>{new Date(d.createdAt).toLocaleDateString()}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="sf-btn sf-btn-secondary sf-btn-sm" onClick={() => handleDownloadDoc(d)}>
                            <Download size={13} /> Download
                          </button>
                          {isAdmin && (
                            <button className="sf-btn sf-btn-danger sf-btn-sm" onClick={() => handleDeleteDoc(d.documentId)}>
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: HOLIDAYS */}
      {section === 'holidays' && (
        <div className="sf-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {isAdmin && (
            <form onSubmit={handleAddHoliday} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <input className="sf-input" style={{ flex: 1, minWidth: 180 }} placeholder="Holiday Name" value={holidayForm.name} onChange={(e) => setHolidayForm({ ...holidayForm, name: e.target.value })} required />
              <input type="date" className="sf-input" style={{ width: 180 }} value={holidayForm.holidayDate} onChange={(e) => setHolidayForm({ ...holidayForm, holidayDate: e.target.value })} required />
              <button type="submit" className="sf-btn sf-btn-primary sf-btn-sm"><Plus size={14} /> Add Holiday</button>
            </form>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 10 }}>
            {holidays.map((h) => (
              <div key={h.holidayId} style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 600 }}>{h.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{new Date(h.holidayDate).toLocaleDateString()}</div>
                </div>
                {isAdmin && (
                  <button className="sf-btn sf-btn-danger sf-btn-sm" onClick={() => handleDeleteHoliday(h.holidayId)}>
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: USERS (Create & Edit for Admin & SuperAdmin) */}
      {section === 'users' && isAdmin && (
        <div className="page-stack">
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button className="sf-btn sf-btn-primary sf-btn-sm" onClick={openCreateUser}>
              <Plus size={15} /> Create User
            </button>
          </div>
          <div className="sf-table-wrap">
            <table className="sf-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Full Name</th>
                  <th>Username</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th style={{ width: 110 }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.userId}>
                    <td>#{u.userId}</td>
                    <td style={{ fontWeight: 600 }}>{u.fullName}</td>
                    <td>@{u.username}</td>
                    <td>{u.email || '-'}</td>
                    <td>
                      <span className={`sf-badge ${u.roleName === 'SuperAdmin' ? 'badge-high' : u.roleName === 'Admin' ? 'badge-done' : 'badge-progress'}`}>
                        {u.roleName}
                      </span>
                    </td>
                    <td>
                      <button
                        className="sf-btn sf-btn-secondary sf-btn-sm"
                        onClick={() => openEditUser(u)}
                        disabled={u.roleName === 'SuperAdmin' && !isSuperAdmin}
                        title={u.roleName === 'SuperAdmin' && !isSuperAdmin ? 'Only SuperAdmin can edit a SuperAdmin' : 'Edit User'}
                      >
                        <Edit3 size={13} /> Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: USER RIGHTS (RBAC Matrix & User Overrides) */}
      {section === 'rights' && isAdmin && <UserRightsTab />}

      {/* TAB 7: COLORFUL AUDIT LOGS */}
      {section === 'audit' && isAdmin && (
        <div className="page-stack">
          <div className="kpi-grid">
            <div className="sf-card kpi-card" style={{ borderTop: '3px solid #18A5DD' }}>
              <div>
                <div className="kpi-label">Recent Events</div>
                <div className="kpi-value" style={{ color: '#18A5DD' }}>{auditLogs.length}</div>
              </div>
              <div className="kpi-icon" style={{ background: 'rgba(24,165,221,0.14)', color: '#18A5DD' }}>
                <Activity size={20} />
              </div>
            </div>
            <div className="sf-card kpi-card" style={{ borderTop: '3px solid #71BD43' }}>
              <div>
                <div className="kpi-label">Creations</div>
                <div className="kpi-value" style={{ color: '#71BD43' }}>{auditCreateCount}</div>
              </div>
              <div className="kpi-icon" style={{ background: 'rgba(113,189,67,0.15)', color: '#71BD43' }}>
                <Plus size={20} />
              </div>
            </div>
            <div className="sf-card kpi-card" style={{ borderTop: '3px solid #F5C518' }}>
              <div>
                <div className="kpi-label">Updates</div>
                <div className="kpi-value" style={{ color: '#D97706' }}>{auditUpdateCount}</div>
              </div>
              <div className="kpi-icon" style={{ background: 'rgba(245,197,24,0.18)', color: '#D97706' }}>
                <Edit3 size={20} />
              </div>
            </div>
            <div className="sf-card kpi-card" style={{ borderTop: '3px solid #E34422' }}>
              <div>
                <div className="kpi-label">Auth / Deletions</div>
                <div className="kpi-value" style={{ color: '#E34422' }}>{auditSecurityCount}</div>
              </div>
              <div className="kpi-icon" style={{ background: 'rgba(227,68,34,0.14)', color: '#E34422' }}>
                <ShieldCheck size={20} />
              </div>
            </div>
          </div>

          <div className="sf-table-wrap">
            <table className="sf-table">
              <thead>
                <tr>
                  <th>Time (UTC)</th>
                  <th>User ID</th>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>IP Address</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((a) => (
                  <tr key={a.auditId}>
                    <td style={{ fontSize: 12.5 }}>{new Date(a.createdAt).toLocaleString()}</td>
                    <td>
                      <span className="sf-badge badge-todo">User #{a.userId || '-'}</span>
                    </td>
                    <td>
                      <span
                        className="sf-badge"
                        style={auditBadgeStyle(a.action)}
                      >
                        {a.action}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontWeight: 600, color: '#18A5DD' }}>{a.entityType}</span>{' '}
                      {a.entityId ? <span style={{ color: 'var(--text-muted)' }}>#{a.entityId}</span> : ''}
                    </td>
                    <td><code>{a.ipAddress || '-'}</code></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Contacts Modal */}
      {selectedClient && (
        <div className="sf-modal-overlay" onClick={() => setSelectedClient(null)}>
          <div className="sf-modal" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
            <div className="sf-modal-header">
              <div>
                <h2 style={{ fontSize: 17 }}>Contacts — {selectedClient.clientName}</h2>
                <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Manage sign-off notification contacts for this client</p>
              </div>
              <button className="sf-icon-btn" onClick={() => setSelectedClient(null)}><X size={16} /></button>
            </div>

            <form onSubmit={handleAddContact} style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
              <input
                className="sf-input"
                style={{ flex: '1 1 160px' }}
                placeholder="Full name"
                value={contactForm.fullName}
                onChange={(e) => setContactForm({ ...contactForm, fullName: e.target.value })}
                required
              />
              <input
                type="email"
                className="sf-input"
                style={{ flex: '1 1 190px' }}
                placeholder="Email address"
                value={contactForm.email}
                onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                required
              />
              <button type="submit" className="sf-btn sf-btn-primary sf-btn-sm">
                <Plus size={14} /> Add
              </button>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 320, overflowY: 'auto' }}>
              {contacts.length === 0 ? (
                <div style={{ padding: '20px 10px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                  No contacts assigned yet.
                </div>
              ) : (
                contacts.map((ct) => (
                  <div
                    key={ct.contactId}
                    style={{
                      padding: '10px 12px',
                      border: '1px solid var(--border)',
                      borderRadius: 10,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      background: 'var(--bg-disabled)',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600 }}>{ct.fullName}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        <Mail size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                        {ct.email}
                      </div>
                    </div>
                    {isAdmin && (
                      <button className="sf-btn sf-btn-danger sf-btn-sm" onClick={() => handleDeleteContact(ct.contactId)}>
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Client Create / Edit Modal */}
      {showClientModal && (
        <div className="sf-modal-overlay" onClick={() => setShowClientModal(false)}>
          <div className="sf-modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="sf-modal-header">
              <h2>{editingClient ? 'Edit Client' : 'Add Client'}</h2>
              <button className="sf-icon-btn" onClick={() => setShowClientModal(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSaveClient} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="sf-label">Client Name *</label>
                <input className="sf-input" value={clientForm.clientName} onChange={(e) => setClientForm({ ...clientForm, clientName: e.target.value })} required />
              </div>
              <div>
                <label className="sf-label">Address</label>
                <input className="sf-input" value={clientForm.address} onChange={(e) => setClientForm({ ...clientForm, address: e.target.value })} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="sf-btn sf-btn-secondary" onClick={() => setShowClientModal(false)}>Cancel</button>
                <button type="submit" className="sf-btn sf-btn-primary">{editingClient ? 'Update Client' : 'Save Client'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* User Create / Edit Modal */}
      {showUserModal && (
        <div className="sf-modal-overlay" onClick={() => setShowUserModal(false)}>
          <div className="sf-modal" style={{ maxWidth: 500 }} onClick={(e) => e.stopPropagation()}>
            <div className="sf-modal-header">
              <h2>{editingUser ? `Edit User — @${editingUser.username}` : 'Create User'}</h2>
              <button className="sf-icon-btn" onClick={() => setShowUserModal(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSaveUser} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-grid-2">
                <div>
                  <label className="sf-label">Username *</label>
                  <input
                    className="sf-input"
                    value={userForm.username}
                    disabled={Boolean(editingUser)}
                    onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="sf-label">Full Name *</label>
                  <input
                    className="sf-input"
                    value={userForm.fullName}
                    onChange={(e) => setUserForm({ ...userForm, fullName: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="form-grid-2">
                <div>
                  <label className="sf-label">Email *</label>
                  <input
                    type="email"
                    className="sf-input"
                    value={userForm.email}
                    onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="sf-label">Role *</label>
                  <select className="sf-select" value={userForm.roleName} onChange={(e) => setUserForm({ ...userForm, roleName: e.target.value })}>
                    <option value="Staff">Staff</option>
                    <option value="ProjectMaster">ProjectMaster</option>
                    <option value="Admin">Admin</option>
                    {isSuperAdmin && <option value="SuperAdmin">SuperAdmin</option>}
                    <option value="ClientViewer">ClientViewer</option>
                  </select>
                </div>
              </div>
              {!editingUser && (
                <div>
                  <label className="sf-label">Password * (min 8 chars, upper/lower/digit)</label>
                  <input
                    type="password"
                    className="sf-input"
                    value={userForm.password}
                    onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                    required
                  />
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="sf-btn sf-btn-secondary" onClick={() => setShowUserModal(false)}>Cancel</button>
                <button type="submit" className="sf-btn sf-btn-primary">{editingUser ? 'Save Changes' : 'Create User'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
