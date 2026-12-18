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
  Database,
  KeyRound,
  Plus,
  Mail,
  Upload,
  Download,
  Trash2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import UserRightsTab from './UserRightsTab';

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
  const [showAddClient, setShowAddClient] = useState(false);
  const [clientForm, setClientForm] = useState({ clientName: '', address: '' });
  const [contactForm, setContactForm] = useState({ fullName: '', email: '' });

  // Documents state
  const fileRef = useRef(null);

  // Holidays state
  const [holidayForm, setHolidayForm] = useState({ name: '', holidayDate: '' });

  // Users state
  const [showAddUser, setShowAddUser] = useState(false);
  const [userForm, setUserForm] = useState({ username: '', fullName: '', email: '', password: '', roleName: 'Staff' });

  // Tenants state (SuperAdmin)
  const [showAddTenant, setShowAddTenant] = useState(false);
  const [tenantForm, setTenantForm] = useState({ clientCode: '', clientName: '', databaseName: '', customerLogo: '/logos/taskman-logo.svg' });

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

  const { data: docs = [] } = useQuery({
    queryKey: ['documents'],
    enabled: section === 'documents',
    queryFn: async () => (await apiClient.get('/documents')).data,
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

  const { data: tenants = [] } = useQuery({
    queryKey: ['tenants-list'],
    enabled: section === 'tenants' && isSuperAdmin,
    queryFn: async () => (await apiClient.get('/tenant/list')).data,
  });

  const highCount = matrix.reduce((s, r) => s + r.high.length, 0);
  const medCount = matrix.reduce((s, r) => s + r.medium.length, 0);
  const lowCount = matrix.reduce((s, r) => s + r.low.length, 0);

  // Handlers
  const handleAddClient = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post('/clients', clientForm);
      toast.success('Client added.');
      setClientForm({ clientName: '', address: '' });
      setShowAddClient(false);
      qc.invalidateQueries({ queryKey: ['clients'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add client.');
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

  const handleUploadDoc = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('File', file);
    try {
      await apiClient.post('/documents/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Document uploaded securely.');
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

  const handleAddUser = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post('/admin/users', userForm);
      toast.success('User created.');
      setShowAddUser(false);
      setUserForm({ username: '', fullName: '', email: '', password: '', roleName: 'Staff' });
      qc.invalidateQueries({ queryKey: ['admin-users'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create user.');
    }
  };

  const handleAddTenant = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post('/tenant', tenantForm);
      toast.success('Client Tenant registered.');
      setShowAddTenant(false);
      setTenantForm({ clientCode: '', clientName: '', databaseName: '', customerLogo: '/logos/taskman-logo.svg' });
      qc.invalidateQueries({ queryKey: ['tenants-list'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create tenant.');
    }
  };

  const tabs = [
    { id: 'matrix', label: 'Task Matrix', icon: ShieldCheck, visible: true },
    { id: 'clients', label: 'Clients & Contacts', icon: Building2, visible: true },
    { id: 'documents', label: 'Documents', icon: FileText, visible: true },
    { id: 'holidays', label: 'Holidays', icon: Calendar, visible: true },
    { id: 'users', label: 'Users', icon: Users, visible: isAdmin },
    { id: 'rights', label: 'User Rights', icon: KeyRound, visible: isAdmin },
    { id: 'tenants', label: 'Client DBs', icon: Database, visible: isSuperAdmin },
    { id: 'audit', label: 'Audit Logs', icon: FileSearch, visible: isAdmin },
  ].filter((t) => t.visible);

  return (
    <div className="page-stack">
      {/* Unified Admin Header & Tabs */}
      <div className="sf-card-glass page-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Admin Management Hub</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            Manage Task Matrix, Clients &amp; Contacts, Documents, Holidays, Users, and Security Audit Logs in one place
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

      {/* TAB 1: TASK MATRIX */}
      {section === 'matrix' && (
        <>
          <div className="kpi-grid">
            <div className="sf-card kpi-card"><div><div className="kpi-label">High Priority</div><div className="kpi-value" style={{ color: '#E34422' }}>{highCount}</div></div></div>
            <div className="sf-card kpi-card"><div><div className="kpi-label">Medium Priority</div><div className="kpi-value" style={{ color: '#F5C518' }}>{medCount}</div></div></div>
            <div className="sf-card kpi-card"><div><div className="kpi-label">Low Priority</div><div className="kpi-value" style={{ color: '#71BD43' }}>{lowCount}</div></div></div>
          </div>

          <div className="sf-table-wrap">
            <table className="sf-table">
              <thead><tr><th>Project Master</th><th>Tracking</th><th>High</th><th>Medium</th><th>Low</th></tr></thead>
              <tbody>
                {matrix.map((row) => (
                  <tr key={row.taskMasterId}>
                    <td style={{ fontWeight: 700 }}>{row.taskMasterName}</td>
                    <td><span className={`sf-badge ${row.trackingStatus === 'On track' ? 'badge-done' : 'badge-todo'}`}>{row.trackingStatus}</span></td>
                    {['high', 'medium', 'low'].map((col) => (
                      <td key={col}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          {row[col].slice(0, 4).map((c) => (
                            <div
                              key={c.taskId}
                              onClick={() => navigate(`/projects/${c.taskId}/subtasks`)}
                              style={{ padding: '6px 9px', borderRadius: 8, border: '1px solid var(--border)', cursor: 'pointer', fontSize: 12 }}
                            >
                              <div style={{ fontWeight: 600 }}>{c.taskName}</div>
                              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Due {new Date(c.endDate).toLocaleDateString()}</div>
                            </div>
                          ))}
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* TAB 2: CLIENTS & CONTACTS */}
      {section === 'clients' && (
        <div className="page-stack">
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button className="sf-btn sf-btn-primary sf-btn-sm" onClick={() => setShowAddClient(true)}>
              <Plus size={15} /> Add Client
            </button>
          </div>
          <div className="sf-table-wrap">
            <table className="sf-table">
              <thead><tr><th>Client Name</th><th>Address</th><th style={{ width: 140 }}>Action</th></tr></thead>
              <tbody>
                {clients.map((c) => (
                  <tr key={c.clientId}>
                    <td style={{ fontWeight: 600 }}>
                      <Building2 size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                      {c.clientName}
                    </td>
                    <td>{c.address || '-'}</td>
                    <td>
                      <button className="sf-btn sf-btn-secondary sf-btn-sm" onClick={() => setSelectedClient(c)}>
                        <Mail size={13} /> Contacts
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: DOCUMENTS */}
      {section === 'documents' && (
        <div className="page-stack">
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <input ref={fileRef} type="file" hidden onChange={handleUploadDoc} />
            <button className="sf-btn sf-btn-primary sf-btn-sm" onClick={() => fileRef.current?.click()}>
              <Upload size={15} /> Upload Document
            </button>
          </div>
          <div className="sf-table-wrap">
            <table className="sf-table">
              <thead><tr><th>Document</th><th>Type</th><th>Size</th><th>Uploaded</th><th>Actions</th></tr></thead>
              <tbody>
                {docs.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: 30, color: 'var(--text-muted)' }}>No documents uploaded yet.</td></tr>
                ) : (
                  docs.map((d) => (
                    <tr key={d.documentId}>
                      <td style={{ fontWeight: 600 }}><FileText size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />{d.originalName}</td>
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

      {/* TAB 5: USERS */}
      {section === 'users' && isAdmin && (
        <div className="page-stack">
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button className="sf-btn sf-btn-primary sf-btn-sm" onClick={() => setShowAddUser(true)}>
              <Plus size={15} /> Create User
            </button>
          </div>
          <div className="sf-table-wrap">
            <table className="sf-table">
              <thead><tr><th>ID</th><th>Full Name</th><th>Username</th><th>Email</th><th>Role</th></tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.userId}>
                    <td>#{u.userId}</td>
                    <td style={{ fontWeight: 600 }}>{u.fullName}</td>
                    <td>@{u.username}</td>
                    <td>{u.email || '-'}</td>
                    <td><span className="sf-badge badge-progress">{u.roleName}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: USER RIGHTS (RBAC Matrix & User Overrides) */}
      {section === 'rights' && isAdmin && <UserRightsTab />}

      {/* TAB 7: MULTI-TENANT CLIENT DBs (SuperAdmin) */}
      {section === 'tenants' && isSuperAdmin && (
        <div className="page-stack">
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button className="sf-btn sf-btn-primary sf-btn-sm" onClick={() => setShowAddTenant(true)}>
              <Plus size={15} /> Add Client Tenant
            </button>
          </div>
          <div className="sf-table-wrap">
            <table className="sf-table">
              <thead><tr><th>Client Code</th><th>Client Name</th><th>Database</th><th>Theme</th><th>Status</th></tr></thead>
              <tbody>
                {tenants.map((t) => (
                  <tr key={t.id}>
                    <td style={{ fontWeight: 700 }}>{t.clientCode}</td>
                    <td>{t.clientName}</td>
                    <td><code>{t.databaseName}</code></td>
                    <td>{t.defaultTheme}</td>
                    <td><span className="sf-badge badge-done">{t.isActive ? 'Active' : 'Inactive'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 7: AUDIT LOGS */}
      {section === 'audit' && isAdmin && (
        <div className="sf-table-wrap">
          <table className="sf-table">
            <thead><tr><th>Time (UTC)</th><th>User ID</th><th>Action</th><th>Entity</th><th>IP</th></tr></thead>
            <tbody>
              {auditLogs.map((a) => (
                <tr key={a.auditId}>
                  <td>{new Date(a.createdAt).toLocaleString()}</td>
                  <td>{a.userId || '-'}</td>
                  <td><span className="sf-badge badge-todo">{a.action}</span></td>
                  <td>{a.entityType} {a.entityId ? `#${a.entityId}` : ''}</td>
                  <td>{a.ipAddress || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modals */}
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

      {showAddClient && (
        <div className="sf-modal-overlay" onClick={() => setShowAddClient(false)}>
          <div className="sf-modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="sf-modal-header">
              <h2>Add Client</h2>
              <button className="sf-icon-btn" onClick={() => setShowAddClient(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleAddClient} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div><label className="sf-label">Client Name *</label><input className="sf-input" value={clientForm.clientName} onChange={(e) => setClientForm({ ...clientForm, clientName: e.target.value })} required /></div>
              <div><label className="sf-label">Address</label><input className="sf-input" value={clientForm.address} onChange={(e) => setClientForm({ ...clientForm, address: e.target.value })} /></div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="sf-btn sf-btn-secondary" onClick={() => setShowAddClient(false)}>Cancel</button>
                <button type="submit" className="sf-btn sf-btn-primary">Save Client</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAddUser && (
        <div className="sf-modal-overlay" onClick={() => setShowAddUser(false)}>
          <div className="sf-modal" style={{ maxWidth: 500 }} onClick={(e) => e.stopPropagation()}>
            <div className="sf-modal-header">
              <h2>Create User</h2>
              <button className="sf-icon-btn" onClick={() => setShowAddUser(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleAddUser} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-grid-2">
                <div><label className="sf-label">Username *</label><input className="sf-input" value={userForm.username} onChange={(e) => setUserForm({ ...userForm, username: e.target.value })} required /></div>
                <div><label className="sf-label">Full Name *</label><input className="sf-input" value={userForm.fullName} onChange={(e) => setUserForm({ ...userForm, fullName: e.target.value })} required /></div>
              </div>
              <div className="form-grid-2">
                <div><label className="sf-label">Email *</label><input type="email" className="sf-input" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} required /></div>
                <div>
                  <label className="sf-label">Role *</label>
                  <select className="sf-select" value={userForm.roleName} onChange={(e) => setUserForm({ ...userForm, roleName: e.target.value })}>
                    <option value="Staff">Staff</option>
                    <option value="ProjectMaster">ProjectMaster</option>
                    <option value="Admin">Admin</option>
                    <option value="ClientViewer">ClientViewer</option>
                  </select>
                </div>
              </div>
              <div><label className="sf-label">Password * (min 8 chars, upper/lower/digit)</label><input type="password" className="sf-input" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} required /></div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="sf-btn sf-btn-secondary" onClick={() => setShowAddUser(false)}>Cancel</button>
                <button type="submit" className="sf-btn sf-btn-primary">Create User</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAddTenant && (
        <div className="sf-modal-overlay" onClick={() => setShowAddTenant(false)}>
          <div className="sf-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="sf-modal-header">
              <h2>Register Client Tenant DB</h2>
              <button className="sf-icon-btn" onClick={() => setShowAddTenant(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleAddTenant} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-grid-2">
                <div><label className="sf-label">Client Code *</label><input className="sf-input" value={tenantForm.clientCode} onChange={(e) => setTenantForm({ ...tenantForm, clientCode: e.target.value })} required /></div>
                <div><label className="sf-label">Database Name *</label><input className="sf-input" value={tenantForm.databaseName} onChange={(e) => setTenantForm({ ...tenantForm, databaseName: e.target.value })} required /></div>
              </div>
              <div><label className="sf-label">Client Name *</label><input className="sf-input" value={tenantForm.clientName} onChange={(e) => setTenantForm({ ...tenantForm, clientName: e.target.value })} required /></div>
              <div><label className="sf-label">Customer Logo URL</label><input className="sf-input" value={tenantForm.customerLogo} onChange={(e) => setTenantForm({ ...tenantForm, customerLogo: e.target.value })} /></div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="sf-btn sf-btn-secondary" onClick={() => setShowAddTenant(false)}>Cancel</button>
                <button type="submit" className="sf-btn sf-btn-primary">Register Tenant</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
