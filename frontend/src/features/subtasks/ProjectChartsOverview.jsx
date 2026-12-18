import { BarChart3, PieChart, Activity, AlertCircle, Clock, Flame } from 'lucide-react';

export default function ProjectChartsOverview({ subtasks = [], metaList = [], showAgileCharts = false }) {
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

  // Priority breakdown (1=High or 3=High depending on legacy seed, check priorityName first)
  const high = subtasks.filter((s) => (s.priorityName || '').toLowerCase().includes('high') || s.priorityId === 1).length;
  const low = subtasks.filter((s) => (s.priorityName || '').toLowerCase().includes('low') || s.priorityId === 3).length;
  const medium = Math.max(0, total - high - low);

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

  // Agile Sprint Points & Time Estimates vs Tracked
  const metaMap = new Map(metaList.map((m) => [m.subTaskId, m]));
  let totalEstHours = 0;
  let totalTrackedHours = 0;
  let totalSprintPts = 0;
  let completedSprintPts = 0;
  const sprintBuckets = {};

  subtasks.forEach((s) => {
    const m = metaMap.get(s.subTaskId);
    if (!m) return;
    const est = Number(m.estimatedHours || 0);
    const trk = Number(m.trackedSeconds || 0) / 3600;
    const pts = Number(m.sprintPoints || 0);
    const isDone = s.isComplete || s.completionPercentage >= 100;

    totalEstHours += est;
    totalTrackedHours += trk;
    totalSprintPts += pts;
    if (isDone) completedSprintPts += pts;

    if (m.sprintName) {
      if (!sprintBuckets[m.sprintName]) sprintBuckets[m.sprintName] = { total: 0, done: 0 };
      sprintBuckets[m.sprintName].total += pts || 1;
      if (isDone) sprintBuckets[m.sprintName].done += pts || 1;
    }
  });

  const remainingPts = Math.max(0, totalSprintPts - completedSprintPts);
  const sprintEntries = Object.entries(sprintBuckets);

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

      {/* Chart 4: Time Estimated vs. Time Tracked */}
      {(showAgileCharts || totalEstHours > 0 || totalTrackedHours > 0) && (
        <div className="sf-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13.5 }}>
              <Clock size={16} color="#18A5DD" /> Time Estimate vs. Logged
            </div>
            {totalEstHours > 0 && totalTrackedHours > totalEstHours ? (
              <span className="sf-badge badge-high">Over Budget</span>
            ) : (
              <span className="sf-badge badge-progress">{totalTrackedHours.toFixed(1)}h Logged</span>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Estimated Budget</span>
                <strong>{totalEstHours.toFixed(1)} hrs</strong>
              </div>
              <div style={{ height: 9, borderRadius: 99, background: 'var(--bg-disabled)', overflow: 'hidden' }}>
                <div style={{ width: '100%', height: '100%', background: '#18A5DD' }} />
              </div>
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Actual Tracked Time</span>
                <strong>{totalTrackedHours.toFixed(2)} hrs</strong>
              </div>
              <div style={{ height: 9, borderRadius: 99, background: 'var(--bg-disabled)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${totalEstHours > 0 ? Math.min(100, Math.round((totalTrackedHours / totalEstHours) * 100)) : (totalTrackedHours > 0 ? 100 : 0)}%`,
                    height: '100%',
                    background: totalEstHours > 0 && totalTrackedHours > totalEstHours ? '#E34422' : '#71BD43',
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Chart 5: Agile Sprint Points & Burndown Velocity */}
      {(showAgileCharts || totalSprintPts > 0) && (
        <div className="sf-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13.5 }}>
              <Flame size={16} color="#E34422" /> Sprint Points &amp; Burndown
            </div>
            <span className="sf-badge badge-done">{completedSprintPts} / {totalSprintPts} pts</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, textAlign: 'center' }}>
            <div style={{ padding: 8, borderRadius: 10, background: 'var(--bg-disabled)' }}>
              <div style={{ fontSize: 16, fontWeight: 800 }}>{totalSprintPts}</div>
              <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Committed</div>
            </div>
            <div style={{ padding: 8, borderRadius: 10, background: 'rgba(113,189,67,0.12)' }}>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#71BD43' }}>{completedSprintPts}</div>
              <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Burned</div>
            </div>
            <div style={{ padding: 8, borderRadius: 10, background: 'rgba(245,197,24,0.14)' }}>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#D97706' }}>{remainingPts}</div>
              <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Remaining</div>
            </div>
          </div>

          {sprintEntries.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {sprintEntries.slice(0, 3).map(([sName, b]) => {
                const pct = b.total ? Math.round((b.done / b.total) * 100) : 0;
                return (
                  <div key={sName} style={{ fontSize: 11.5 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                      <span style={{ fontWeight: 600 }}>{sName}</span>
                      <span>{b.done}/{b.total} pts ({pct}%)</span>
                    </div>
                    <div style={{ height: 6, borderRadius: 99, background: 'var(--bg-disabled)', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: '#71BD43' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
