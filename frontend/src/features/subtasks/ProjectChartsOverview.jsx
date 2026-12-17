import { BarChart3, PieChart, Activity, AlertCircle } from 'lucide-react';

export default function ProjectChartsOverview({ subtasks = [] }) {
  const now = new Date();
  const nextWeek = new Date(now.getTime() + 7 * 86_400_000);

  const total = subtasks.length;
  const completed = subtasks.filter((s) => s.isComplete || s.completionPercentage === 100).length;
  const inProgress = subtasks.filter((s) => !s.isComplete && s.completionPercentage > 0 && s.completionPercentage < 100).length;
  const notStarted = Math.max(0, total - completed - inProgress);
  const overdue = subtasks.filter((s) => !s.isComplete && s.completionPercentage < 100 && new Date(s.endDate) < now).length;
  const dueSoon = subtasks.filter((s) => {
    if (s.isComplete || s.completionPercentage === 100) return false;
    const end = new Date(s.endDate);
    return end >= now && end <= nextWeek;
  }).length;
  const onTrack = Math.max(0, total - completed - overdue - dueSoon);

  const totalWeight = subtasks.reduce((acc, s) => acc + Number(s.weightageValue || 1), 0);
  const weightedPct = totalWeight
    ? Math.round(subtasks.reduce((acc, s) => acc + Number(s.weightageValue || 1) * (s.completionPercentage || 0), 0) / totalWeight)
    : 0;

  // Priority breakdown
  const high = subtasks.filter((s) => s.priorityId === 3).length;
  const medium = subtasks.filter((s) => s.priorityId === 2 || !s.priorityId).length;
  const low = subtasks.filter((s) => s.priorityId === 1).length;

  // Donut SVG math
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const doneLen = (total ? completed / total : 0) * circumference;
  const progLen = (total ? inProgress / total : 0) * circumference;

  const scheduleCols = [
    { label: 'Completed', value: completed, color: '#71BD43' },
    { label: 'On Track', value: onTrack, color: '#18A5DD' },
    { label: 'Due ≤7d', value: dueSoon, color: '#F5C518' },
    { label: 'Overdue', value: overdue, color: '#E34422' },
  ];
  const maxCol = Math.max(1, ...scheduleCols.map((c) => c.value));

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 16 }}>
      {/* Chart 1: Completion & Weighted Progress Donut */}
      <div className="sf-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13.5 }}>
            <PieChart size={16} color="#71BD43" /> Completion Overview
          </div>
          <span className="sf-badge badge-done">{weightedPct}% Weighted</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
          <svg width="130" height="130" viewBox="0 0 132 132" style={{ flexShrink: 0 }}>
            <circle cx="66" cy="66" r={radius} fill="none" stroke="var(--border-strong)" strokeWidth="14" opacity="0.35" />
            {progLen > 0 && (
              <circle
                cx="66" cy="66" r={radius} fill="none" stroke="#18A5DD" strokeWidth="14"
                strokeDasharray={`${progLen} ${circumference}`} strokeDashoffset={-doneLen}
                transform="rotate(-90 66 66)"
              />
            )}
            {doneLen > 0 && (
              <circle
                cx="66" cy="66" r={radius} fill="none" stroke="#71BD43" strokeWidth="14"
                strokeDasharray={`${doneLen} ${circumference}`}
                transform="rotate(-90 66 66)"
              />
            )}
            <text x="66" y="63" textAnchor="middle" fill="var(--text-primary)" fontSize="22" fontWeight="800" fontFamily="Poppins, sans-serif">
              {weightedPct}%
            </text>
            <text x="66" y="80" textAnchor="middle" fill="var(--text-muted)" fontSize="10" fontWeight="600" fontFamily="Poppins, sans-serif">
              WEIGHTED
            </text>
          </svg>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minWidth: 120 }}>
            {[
              { label: 'Completed', count: completed, color: '#71BD43' },
              { label: 'In Progress', count: inProgress, color: '#18A5DD' },
              { label: 'Not Started', count: notStarted, color: 'var(--text-muted)' },
            ].map((item) => (
              <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: 'var(--text-secondary)' }}>
                  <span style={{ width: 9, height: 9, borderRadius: 3, background: item.color }} />
                  {item.label}
                </span>
                <strong>{item.count}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Chart 2: Priority Breakdown */}
      <div className="sf-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13.5 }}>
            <Activity size={16} color="#18A5DD" /> Priority Distribution
          </div>
          <span className="sf-badge badge-todo">{total} Tasks</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 13, marginTop: 4 }}>
          {[
            { label: 'High Priority', count: high, color: '#E34422' },
            { label: 'Medium Priority', count: medium, color: '#F5C518' },
            { label: 'Low Priority', count: low, color: '#71BD43' },
          ].map((p) => {
            const pct = total ? Math.round((p.count / total) * 100) : 0;
            return (
              <div key={p.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{p.label}</span>
                  <span style={{ color: 'var(--text-muted)' }}><strong>{p.count}</strong> ({pct}%)</span>
                </div>
                <div style={{ height: 8, borderRadius: 99, background: 'var(--bg-disabled)', overflow: 'hidden', border: '1px solid var(--border)' }}>
                  <div style={{ width: `${pct}%`, height: '100%', background: p.color, borderRadius: 99, transition: 'width 0.35s ease' }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Chart 3: Schedule Health Vertical Bar Chart */}
      <div className="sf-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13.5 }}>
            <BarChart3 size={16} color="#F5C518" /> Schedule Health
          </div>
          {overdue > 0 ? (
            <span className="sf-badge badge-high"><AlertCircle size={12} /> {overdue} Overdue</span>
          ) : (
            <span className="sf-badge badge-done">All On Track</span>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, alignItems: 'end', height: 130, paddingTop: 12 }}>
          {scheduleCols.map((col) => {
            const barH = col.value === 0 ? 6 : Math.max(16, Math.round((col.value / maxCol) * 86));
            return (
              <div key={col.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: col.value > 0 ? col.color : 'var(--text-muted)' }}>
                  {col.value}
                </span>
                <div
                  style={{
                    width: '100%',
                    maxWidth: 38,
                    height: barH,
                    borderRadius: '8px 8px 4px 4px',
                    background: col.value > 0 ? col.color : 'var(--border-strong)',
                    opacity: col.value > 0 ? 1 : 0.35,
                    transition: 'height 0.35s ease',
                  }}
                />
                <span style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--text-muted)', textAlign: 'center', whiteSpace: 'nowrap' }}>
                  {col.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
