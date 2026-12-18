import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ShieldCheck,
  Users,
  Calendar,
  Building2,
  KeyRound,
  Plus,
  Mail,
  Trash2,
  Edit3,
  Flame,
  Zap,
  CheckCircle2,
  FolderKanban,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmContext';
import UserRightsTab from './UserRightsTab';

export default function AdminPage() {
  const { user, isAdmin } = useAuth();
  const { confirm } = useConfirm();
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

  // Holidays state
  const [holidayForm, setHolidayForm] = useState({ name: '', holidayDate: '' });
  const [holidayYear, setHolidayYear] = useState(() => String(new Date().getFullYear()));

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

  const highCount = matrix.reduce((s, r) => s + r.high.length, 0);
  const medCount = matrix.reduce((s, r) => s + r.medium.length, 0);
  const lowCount = matrix.reduce((s, r) => s + r.low.length, 0);
  const totalMatrixProjects = highCount + medCount + lowCount;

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
    const ok = await confirm({ title: 'Delete Client', message: `Delete client "${client.clientName}"?`, confirmText: 'Delete' });
    if (!ok) return;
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
    const ok = await confirm({ title: 'Remove Contact', message: 'Remove this contact?', confirmText: 'Remove' });
    if (!ok) return;
    try {
      await apiClient.delete(`/clients/contacts/${contactId}`);
      toast.success('Contact removed.');
      qc.invalidateQueries({ queryKey: ['client-contacts', selectedClient.clientId] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not remove contact.');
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
    const ok = await confirm({ title: 'Delete Holiday', message: 'Delete this holiday?', confirmText: 'Delete' });
    if (!ok) return;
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

  const handleToggleUserStatus = async (u) => {
    const nextActive = u.isActive === false;
    const actionLabel = nextActive ? 'activate' : 'deactivate';
    const ok = await confirm({
      title: nextActive ? 'Activate User' : 'Deactivate User',
      message: `Are you sure you want to ${actionLabel} @${u.username}?`,
      confirmText: nextActive ? 'Activate' : 'Deactivate',
      variant: nextActive ? 'primary' : 'danger',
    });
    if (!ok) return;
    try {
      await apiClient.patch(`/admin/users/${u.userId}/status`, { isActive: nextActive });
      toast.success(`User @${u.username} is now ${nextActive ? 'Active' : 'Inactive'}.`);
      qc.invalidateQueries({ queryKey: ['admin-users'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update user status.');
    }
  };

  const tabs = [
    { id: 'matrix', label: 'Task Matrix', icon: ShieldCheck, visible: true },
    { id: 'clients', label: 'Clients & Contacts', icon: Building2, visible: true },
    { id: 'holidays', label: 'Holidays', icon: Calendar, visible: true },
    { id: 'users', label: 'Users', icon: Users, visible: isAdmin },
    { id: 'rights', label: 'User Rights', icon: KeyRound, visible: isAdmin },
  ].filter((t) => t.visible);

  return (
    <div className="page-stack">
      {/* Unified Admin Header & Tabs */}
      <div className="sf-card-glass page-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Admin Management Hub</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            Manage Task Matrix, Clients &amp; Contacts, Holidays, Users, and User Rights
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
            <table className="sf-table" style={{ minWidth: 860 }}>
              <thead>
                <tr>
                  <th style={{ minWidth: 165 }}>Project Master</th>
                  <th style={{ minWidth: 100 }}>Tracking</th>
                  <th style={{ color: '#E34422', minWidth: 200 }}>High Priority</th>
                  <th style={{ color: '#B48A04', minWidth: 200 }}>Medium Priority</th>
                  <th style={{ color: '#4E8F28', minWidth: 200 }}>Low Priority</th>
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

      {/* TAB 3: HOLIDAYS (Filtered by Particular Year) */}
      {section === 'holidays' && (() => {
        const yearSet = new Set([
          String(new Date().getFullYear() - 1),
          String(new Date().getFullYear()),
          String(new Date().getFullYear() + 1),
          ...holidays.map((h) => String(new Date(h.holidayDate).getFullYear())),
        ]);
        const availableYears = Array.from(yearSet).sort();
        const visibleHolidays = holidayYear === 'all'
          ? holidays
          : holidays.filter((h) => String(new Date(h.holidayDate).getFullYear()) === holidayYear);

        return (
          <div className="sf-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-secondary)' }}>Filter Year:</span>
                <select
                  className="sf-select"
                  style={{ width: 150 }}
                  value={holidayYear}
                  onChange={(e) => setHolidayYear(e.target.value)}
                >
                  <option value="all">All Years ({holidays.length})</option>
                  {availableYears.map((yr) => (
                    <option key={yr} value={yr}>{yr}</option>
                  ))}
                </select>
              </div>
              <span className="sf-badge badge-progress">{visibleHolidays.length} holidays shown</span>
            </div>

            {isAdmin && (
              <form onSubmit={handleAddHoliday} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <input className="sf-input" style={{ flex: 1, minWidth: 180 }} placeholder="Holiday Name" value={holidayForm.name} onChange={(e) => setHolidayForm({ ...holidayForm, name: e.target.value })} required />
                <input type="date" className="sf-input" style={{ width: 180 }} value={holidayForm.holidayDate} onChange={(e) => setHolidayForm({ ...holidayForm, holidayDate: e.target.value })} required />
                <button type="submit" className="sf-btn sf-btn-primary sf-btn-sm"><Plus size={14} /> Add Holiday</button>
              </form>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 10 }}>
              {visibleHolidays.length === 0 ? (
                <div style={{ padding: 20, color: 'var(--text-muted)', fontSize: 13 }}>
                  No holidays recorded for {holidayYear === 'all' ? 'any year' : holidayYear}.
                </div>
              ) : (
                visibleHolidays.map((h) => (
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
                ))
              )}
            </div>
          </div>
        );
      })()}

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
                  <th>Status</th>
                  <th style={{ width: 210 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const active = u.isActive !== false;
                  const locked = (u.roleName === 'SuperAdmin' && !isSuperAdmin) || u.userId === user?.userId;
                  return (
                    <tr key={u.userId} style={{ opacity: active ? 1 : 0.65 }}>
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
                        <span className={`sf-badge ${active ? 'badge-done' : 'badge-high'}`}>
                          {active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            className="sf-btn sf-btn-secondary sf-btn-sm"
                            onClick={() => openEditUser(u)}
                            disabled={u.roleName === 'SuperAdmin' && !isSuperAdmin}
                            title={u.roleName === 'SuperAdmin' && !isSuperAdmin ? 'Only SuperAdmin can edit a SuperAdmin' : 'Edit User'}
                          >
                            <Edit3 size={13} /> Edit
                          </button>
                          <button
                            className={`sf-btn sf-btn-sm ${active ? 'sf-btn-danger' : 'sf-btn-primary'}`}
                            onClick={() => handleToggleUserStatus(u)}
                            disabled={locked}
                            title={u.userId === user?.userId ? 'Cannot deactivate yourself' : active ? 'Deactivate user' : 'Activate user'}
                          >
                            {active ? 'Deactivate' : 'Activate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: USER RIGHTS (RBAC Matrix & User Overrides) */}
      {section === 'rights' && isAdmin && <UserRightsTab />}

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
