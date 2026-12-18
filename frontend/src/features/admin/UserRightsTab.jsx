import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Save, UserCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/axiosClient';

export default function UserRightsTab() {
  const qc = useQueryClient();
  const [mode, setMode] = useState('roles'); // 'roles' | 'users'
  const [selectedRoleId, setSelectedRoleId] = useState(null);
  const [rolePerms, setRolePerms] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [saving, setSaving] = useState(false);

  const { data: catalog = [] } = useQuery({
    queryKey: ['rights-catalog'],
    queryFn: async () => (await apiClient.get('/rights/catalog')).data,
  });

  const { data: roles = [] } = useQuery({
    queryKey: ['rights-roles'],
    queryFn: async () => (await apiClient.get('/rights/roles')).data,
  });

  const { data: users = [] } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => (await apiClient.get('/admin/users')).data,
  });

  const { data: userRights } = useQuery({
    queryKey: ['rights-user', selectedUserId],
    enabled: mode === 'users' && Boolean(selectedUserId),
    queryFn: async () => (await apiClient.get(`/rights/users/${selectedUserId}`)).data,
  });

  useEffect(() => {
    if (roles.length > 0 && !selectedRoleId) {
      setSelectedRoleId(roles[0].roleId);
      setRolePerms(roles[0].permissionCodes || []);
    }
  }, [roles, selectedRoleId]);

  const handleSelectRole = (role) => {
    setSelectedRoleId(role.roleId);
    setRolePerms(role.permissionCodes || []);
  };

  const groupedCatalog = useMemo(() => {
    return catalog.reduce((acc, p) => {
      acc[p.module] = acc[p.module] || [];
      acc[p.module].push(p);
      return acc;
    }, {});
  }, [catalog]);

  const toggleRolePerm = (code) => {
    setRolePerms((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]));
  };

  const handleSaveRole = async () => {
    if (!selectedRoleId) return;
    setSaving(true);
    try {
      await apiClient.put(`/rights/roles/${selectedRoleId}`, { permissionCodes: rolePerms });
      toast.success('Role permissions saved & applied immediately.');
      qc.invalidateQueries({ queryKey: ['rights-roles'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save role permissions.');
    } finally {
      setSaving(false);
    }
  };

  const handleUserOverride = async (permissionCode, effect) => {
    if (!selectedUserId) return;
    try {
      await apiClient.put(`/rights/users/${selectedUserId}`, { permissionCode, effect });
      toast.success(`Updated ${permissionCode} → ${effect}`);
      qc.invalidateQueries({ queryKey: ['rights-user', selectedUserId] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update override.');
    }
  };

  const overrideMap = useMemo(() => {
    const m = {};
    (userRights?.overrides || []).forEach((o) => {
      m[o.permissionCode] = o.effect;
    });
    return m;
  }, [userRights]);

  return (
    <div className="page-stack">
      <div className="sf-card toolbar-row">
        <div style={{ display: 'flex', gap: 8 }}>
          <button className={`sf-btn sf-btn-sm ${mode === 'roles' ? 'sf-btn-primary' : 'sf-btn-secondary'}`} onClick={() => setMode('roles')}>
            <KeyRound size={14} /> Role Permission Matrix
          </button>
          <button className={`sf-btn sf-btn-sm ${mode === 'users' ? 'sf-btn-primary' : 'sf-btn-secondary'}`} onClick={() => setMode('users')}>
            <UserCheck size={14} /> Per-User Overrides
          </button>
        </div>

        {mode === 'roles' && (
          <button className="sf-btn sf-btn-primary sf-btn-sm" onClick={handleSaveRole} disabled={saving || !selectedRoleId}>
            <Save size={14} /> {saving ? 'Saving...' : 'Save Role Rights'}
          </button>
        )}
      </div>

      {mode === 'roles' ? (
        <div className="split-2-col" style={{ gridTemplateColumns: 'minmax(220px, 280px) 1fr' }}>
          {/* Role selector */}
          <div className="sf-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="sf-label" style={{ padding: '0 4px' }}>System Roles</div>
            {roles.map((r) => (
              <button
                key={r.roleId}
                type="button"
                onClick={() => handleSelectRole(r)}
                style={{
                  textAlign: 'left',
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: selectedRoleId === r.roleId ? '1.5px solid #71BD43' : '1px solid var(--border)',
                  background: selectedRoleId === r.roleId ? 'rgba(113,189,67,0.10)' : 'var(--bg-card)',
                  cursor: 'pointer',
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--text-primary)' }}>{r.roleName}</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                  {(r.permissionCodes || []).length} rights · {r.description}
                </div>
              </button>
            ))}
          </div>

          {/* Permission checkboxes grouped by module */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: 14 }}>
            {Object.entries(groupedCatalog).map(([module, perms]) => (
              <div key={module} className="sf-card" style={{ padding: 16 }}>
                <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 10, color: 'var(--fida-green)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  {module}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {perms.map((p) => (
                    <label key={p.permissionCode} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, cursor: 'pointer', fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={rolePerms.includes(p.permissionCode)}
                        onChange={() => toggleRolePerm(p.permissionCode)}
                        style={{ marginTop: 3 }}
                      />
                      <div>
                        <div style={{ fontWeight: 600 }}>{p.displayName}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{p.permissionCode}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="sf-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ maxWidth: 360 }}>
            <label className="sf-label">Select User for Custom Allow / Deny Overrides</label>
            <select className="sf-select" value={selectedUserId} onChange={(e) => setSelectedUserId(e.target.value)}>
              <option value="">-- Choose a User --</option>
              {users.map((u) => (
                <option key={u.userId} value={u.userId}>{u.fullName} (@{u.username}) — {u.roleName}</option>
              ))}
            </select>
          </div>

          {selectedUserId && userRights && (
            <div className="sf-table-wrap">
              <table className="sf-table">
                <thead>
                  <tr><th>Module</th><th>Permission</th><th>Effective</th><th>Override (Inherit / Allow / Deny)</th></tr>
                </thead>
                <tbody>
                  {catalog.map((p) => {
                    const effective = (userRights.effectivePermissions || []).includes(p.permissionCode);
                    const currentEffect = overrideMap[p.permissionCode] || 'INHERIT';
                    return (
                      <tr key={p.permissionCode}>
                        <td><strong>{p.module}</strong></td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{p.displayName}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{p.permissionCode}</div>
                        </td>
                        <td>
                          <span className={`sf-badge ${effective ? 'badge-done' : 'badge-high'}`}>
                            {effective ? 'Allowed' : 'Denied'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            {['INHERIT', 'ALLOW', 'DENY'].map((eff) => (
                              <button
                                key={eff}
                                type="button"
                                className={`sf-btn sf-btn-sm ${currentEffect === eff ? 'sf-btn-primary' : 'sf-btn-secondary'}`}
                                onClick={() => handleUserOverride(p.permissionCode, eff)}
                              >
                                {eff}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
