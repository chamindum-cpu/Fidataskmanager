import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Users, Clock, AlertTriangle, CheckCircle2, Flame, Search } from 'lucide-react';
import { apiClient } from '../../api/axiosClient';

export default function WorkloadPage() {
  const [weeklyCapacity, setWeeklyCapacity] = useState(40);
  const [search, setSearch] = useState('');
  const [bandFilter, setBandFilter] = useState('all');

  const { data: members = [], isLoading } = useQuery({
    queryKey: ['team-workload'],
    queryFn: async () => (await apiClient.get('/workload')).data,
  });

  const enriched = useMemo(() => {
    const cap = Math.max(8, Number(weeklyCapacity) || 40);
    return members.map((m) => {
      const est = Number(m.activeEstimatedHours || 0);
      const utilPct = Math.round((est / cap) * 100);
      const status = utilPct > 100 ? 'overloaded' : utilPct >= 70 ? 'busy' : est > 0 ? 'optimal' : 'available';
      return { ...m, est, utilPct, status };
    });
  }, [members, weeklyCapacity]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched.filter((m) => {
      if (bandFilter !== 'all' && m.status !== bandFilter) return false;
      if (!q) return true;
      return (m.fullName || '').toLowerCase().includes(q) || (m.username || '').toLowerCase().includes(q);
    });
  }, [enriched, search, bandFilter]);

  const totalActiveTasks = enriched.reduce((s, m) => s + (m.activeSubTasks || 0), 0);
  const totalEstHours = enriched.reduce((s, m) => s + m.est, 0);
  const totalLoggedHours = enriched.reduce((s, m) => s + Number(m.totalLoggedHours || 0), 0);
  const overloadedCount = enriched.filter((m) => m.status === 'overloaded').length;

  const bandColor = (status) => {
    if (status === 'overloaded') return '#E34422';
    if (status === 'busy') return '#F5C518';
    if (status === 'optimal') return '#71BD43';
    return '#18A5DD';
  };

  const bandLabel = (status) => {
    if (status === 'overloaded') return 'Overloaded';
    if (status === 'busy') return 'Near Capacity';
    if (status === 'optimal') return 'Optimal Load';
    return 'Available';
  };

  return (
    <div className="page-stack">
      <div className="sf-card-glass page-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Team Workload &amp; Resource Capacity</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            Balance active subtasks, estimated hours, sprint points, and logged time across every team member
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)' }}>Weekly Capacity (hrs):</span>
          <input
            type="number"
            min="8"
            max="80"
            className="sf-input"
            style={{ width: 84 }}
            value={weeklyCapacity}
            onChange={(e) => setWeeklyCapacity(e.target.value)}
          />
        </div>
      </div>

      {/* KPI Summary */}
      <div className="kpi-grid">
        <div className="sf-card kpi-card">
          <div>
            <div className="kpi-label">Team Members</div>
            <div className="kpi-value">{enriched.length}</div>
            <div className="kpi-sub">{totalActiveTasks} active assigned tasks</div>
          </div>
          <div className="kpi-icon" style={{ background: 'rgba(24,165,221,0.14)', color: '#18A5DD' }}>
            <Users size={22} />
          </div>
        </div>

        <div className="sf-card kpi-card">
          <div>
            <div className="kpi-label">Active Est. Workload</div>
            <div className="kpi-value" style={{ color: '#71BD43' }}>{totalEstHours.toFixed(1)}h</div>
            <div className="kpi-sub">Planned open task effort</div>
          </div>
          <div className="kpi-icon" style={{ background: 'rgba(113,189,67,0.14)', color: '#71BD43' }}>
            <CheckCircle2 size={22} />
          </div>
        </div>

        <div className="sf-card kpi-card">
          <div>
            <div className="kpi-label">Total Logged Time</div>
            <div className="kpi-value" style={{ color: '#18A5DD' }}>{totalLoggedHours.toFixed(1)}h</div>
            <div className="kpi-sub">Recorded stopwatch sessions</div>
          </div>
          <div className="kpi-icon" style={{ background: 'rgba(24,165,221,0.14)', color: '#18A5DD' }}>
            <Clock size={22} />
          </div>
        </div>

        <div className="sf-card kpi-card">
          <div>
            <div className="kpi-label">Overloaded Members</div>
            <div className="kpi-value" style={{ color: overloadedCount > 0 ? '#E34422' : '#71BD43' }}>{overloadedCount}</div>
            <div className="kpi-sub">Exceeding {weeklyCapacity}h threshold</div>
          </div>
          <div className="kpi-icon" style={{ background: 'rgba(227,68,34,0.14)', color: '#E34422' }}>
            <AlertTriangle size={22} />
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="sf-card toolbar-row">
        <div className="tabs-scroll">
          {[
            { id: 'all', label: 'All Members' },
            { id: 'overloaded', label: 'Overloaded' },
            { id: 'busy', label: 'Near Capacity' },
            { id: 'optimal', label: 'Optimal' },
            { id: 'available', label: 'Available' },
          ].map((b) => (
            <button
              key={b.id}
              type="button"
              className={`sf-btn sf-btn-sm ${bandFilter === b.id ? 'sf-btn-primary' : 'sf-btn-secondary'}`}
              onClick={() => setBandFilter(b.id)}
            >
              {b.label}
            </button>
          ))}
        </div>

        <div style={{ position: 'relative', width: 260 }}>
          <Search size={15} style={{ position: 'absolute', left: 11, top: 11, color: 'var(--text-muted)' }} />
          <input
            className="sf-input"
            style={{ paddingLeft: 34 }}
            placeholder="Filter teammate..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Member Capacity Cards */}
      {isLoading ? (
        <div className="sf-card" style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
          Calculating team workload...
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 14 }}>
          {filtered.map((m) => {
            const color = bandColor(m.status);
            return (
              <div key={m.userId} className="sf-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #71BD43, #18A5DD)',
                        color: '#fff',
                        display: 'grid',
                        placeItems: 'center',
                        fontWeight: 800,
                        fontSize: 14,
                        flexShrink: 0,
                      }}
                    >
                      {(m.fullName || m.username || 'U')[0].toUpperCase()}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 13.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {m.fullName}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>@{m.username}</div>
                    </div>
                  </div>

                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '3px 9px',
                      borderRadius: 999,
                      background: `${color}1F`,
                      color,
                    }}
                  >
                    {bandLabel(m.status)}
                  </span>
                </div>

                {/* Capacity Bar */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>
                      <strong>{m.est.toFixed(1)}h</strong> / {weeklyCapacity}h capacity
                    </span>
                    <strong style={{ color }}>{m.utilPct}%</strong>
                  </div>
                  <div style={{ height: 8, borderRadius: 99, background: 'var(--bg-disabled)', overflow: 'hidden', border: '1px solid var(--border)' }}>
                    <div
                      style={{
                        width: `${Math.min(100, m.utilPct)}%`,
                        height: '100%',
                        background: color,
                        transition: 'width 0.3s ease',
                      }}
                    />
                  </div>
                </div>

                {/* Metrics Strip */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, textAlign: 'center', fontSize: 11.5 }}>
                  <div style={{ padding: '6px 4px', borderRadius: 8, background: 'var(--bg-disabled)' }}>
                    <div style={{ fontWeight: 800, fontSize: 13.5 }}>{m.activeSubTasks}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: 10.5 }}>Active</div>
                  </div>
                  <div style={{ padding: '6px 4px', borderRadius: 8, background: 'var(--bg-disabled)' }}>
                    <div style={{ fontWeight: 800, fontSize: 13.5, color: '#71BD43' }}>{m.completedSubTasks}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: 10.5 }}>Done</div>
                  </div>
                  <div style={{ padding: '6px 4px', borderRadius: 8, background: 'var(--bg-disabled)' }}>
                    <div style={{ fontWeight: 800, fontSize: 13.5, color: m.overdueSubTasks > 0 ? '#E34422' : 'inherit' }}>
                      {m.overdueSubTasks}
                    </div>
                    <div style={{ color: 'var(--text-muted)', fontSize: 10.5 }}>Overdue</div>
                  </div>
                  <div style={{ padding: '6px 4px', borderRadius: 8, background: 'var(--bg-disabled)' }}>
                    <div style={{ fontWeight: 800, fontSize: 13.5, display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                      <Flame size={11} color="#E34422" /> {m.totalSprintPoints}
                    </div>
                    <div style={{ color: 'var(--text-muted)', fontSize: 10.5 }}>Points</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
