import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, FolderKanban, ExternalLink } from 'lucide-react';
import { apiClient } from '../../api/axiosClient';

const PROJECT_COLORS = [
  { bg: 'rgba(24, 165, 221, 0.16)', border: '#18A5DD', text: '#0C749E' },
  { bg: 'rgba(113, 189, 67, 0.18)', border: '#71BD43', text: '#3D7A1B' },
  { bg: 'rgba(245, 197, 24, 0.22)', border: '#F5C518', text: '#9A7200' },
  { bg: 'rgba(227, 68, 34, 0.15)', border: '#E34422', text: '#B92E10' },
  { bg: 'rgba(139, 92, 246, 0.16)', border: '#8B5CF6', text: '#6D28D9' },
  { bg: 'rgba(20, 184, 166, 0.16)', border: '#14B8A6', text: '#0F766E' },
];

const toLocalDay = (val) => {
  const d = new Date(val);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

const toLocalKey = (d) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export default function SchedulePage() {
  const navigate = useNavigate();
  const [cursor, setCursor] = useState(() => new Date());
  const [hoveredKey, setHoveredKey] = useState(null);
  const [selectedProjectId, setSelectedProjectId] = useState('');

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const todayKey = toLocalKey(new Date());

  const { data: projects = [] } = useQuery({
    queryKey: ['projects-schedule'],
    queryFn: async () => (await apiClient.get('/projects')).data,
  });

  const { data: holidays = [] } = useQuery({
    queryKey: ['holidays'],
    queryFn: async () => (await apiClient.get('/holidays')).data,
  });

  const visibleProjects = useMemo(() => {
    const list = selectedProjectId
      ? projects.filter((p) => String(p.taskId) === String(selectedProjectId))
      : projects;

    return list.map((p, idx) => {
      const start = toLocalDay(p.startDate || p.endDate);
      const endRaw = toLocalDay(p.endDate || p.startDate);
      const end = endRaw < start ? start : endRaw;
      return {
        ...p,
        startDay: start,
        endDay: end,
        startMs: start.getTime(),
        endMs: end.getTime(),
        color: PROJECT_COLORS[idx % PROJECT_COLORS.length],
      };
    });
  }, [projects, selectedProjectId]);

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));

  const monthLabel = cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header */}
      <div className="sf-card-glass page-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
            <CalendarIcon size={21} color="#18A5DD" /> Project &amp; Task Schedule
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            {monthLabel} — Full start-to-end date spans. Hover any date to inspect all active projects &amp; holidays.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <select
            className="sf-select"
            style={{ width: 230 }}
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
          >
            <option value="">All Projects ({projects.length})</option>
            {projects.map((p) => (
              <option key={p.taskId} value={p.taskId}>{p.taskName}</option>
            ))}
          </select>

          <div style={{ display: 'flex', gap: 6 }}>
            <button className="sf-icon-btn" onClick={() => setCursor(new Date(year, month - 1, 1))} title="Previous Month">
              <ChevronLeft size={16} />
            </button>
            <button className="sf-btn sf-btn-secondary sf-btn-sm" onClick={() => setCursor(new Date())}>
              Today
            </button>
            <button className="sf-icon-btn" onClick={() => setCursor(new Date(year, month + 1, 1))} title="Next Month">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Legend */}
      {visibleProjects.length > 0 && (
        <div className="sf-card" style={{ padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Active Projects:
          </span>
          {visibleProjects.slice(0, 8).map((p) => (
            <button
              key={p.taskId}
              type="button"
              onClick={() => navigate(`/projects/${p.taskId}/subtasks`)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '3px 10px',
                borderRadius: 999,
                border: `1px solid ${p.color.border}`,
                background: p.color.bg,
                fontSize: 11.5,
                fontWeight: 600,
                cursor: 'pointer',
                color: 'var(--text-primary)',
              }}
              title={`${p.startDay.toLocaleDateString()} → ${p.endDay.toLocaleDateString()}`}
            >
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: p.color.border }} />
              {p.taskName}
            </button>
          ))}
          {visibleProjects.length > 8 && (
            <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>+{visibleProjects.length - 8} more</span>
          )}
        </div>
      )}

      {/* Calendar Grid */}
      <div className="sf-card" style={{ padding: 16, overflow: 'visible' }}>
        <div style={{ overflowX: 'auto' }}>
          <div style={{ minWidth: 740 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8, marginBottom: 8 }}>
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} style={{ textAlign: 'center', fontWeight: 700, fontSize: 12, color: 'var(--text-muted)' }}>
                  {d}
                </div>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8 }}>
              {cells.map((date, idx) => {
                if (!date) return <div key={`empty-${idx}`} style={{ minHeight: 112, borderRadius: 10, background: 'var(--bg-disabled)', opacity: 0.4 }} />;

                const key = toLocalKey(date);
                const dayMs = date.getTime();
                const isToday = key === todayKey;
                const colIdx = idx % 7;

                const dayHolidays = holidays.filter((h) => toLocalKey(toLocalDay(h.holidayDate)) === key);
                const dayProjects = visibleProjects.filter((p) => dayMs >= p.startMs && dayMs <= p.endMs);
                const isHovered = hoveredKey === key && (dayProjects.length > 0 || dayHolidays.length > 0);

                return (
                  <div
                    key={key}
                    onMouseEnter={() => setHoveredKey(key)}
                    onMouseLeave={() => setHoveredKey((curr) => (curr === key ? null : curr))}
                    style={{
                      position: 'relative',
                      minHeight: 116,
                      padding: 7,
                      borderRadius: 10,
                      border: isToday ? '2px solid #71BD43' : dayProjects.length > 0 ? '1px solid var(--border-strong)' : '1px solid var(--border)',
                      background: isToday ? 'rgba(113, 189, 67, 0.06)' : 'var(--bg-card)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                      transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
                      boxShadow: isHovered ? '0 8px 24px rgba(0,0,0,0.12)' : 'none',
                      zIndex: isHovered ? 40 : 1,
                    }}
                  >
                    {/* Date Number & Active Count Dots */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span
                        style={{
                          fontWeight: 800,
                          fontSize: 12.5,
                          color: isToday ? '#71BD43' : 'var(--text-primary)',
                        }}
                      >
                        {date.getDate()}
                      </span>
                      {dayProjects.length > 0 && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                          {dayProjects.slice(0, 4).map((p) => (
                            <span
                              key={p.taskId}
                              style={{ width: 6, height: 6, borderRadius: '50%', background: p.color.border }}
                            />
                          ))}
                          {dayProjects.length > 4 && (
                            <span style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--text-muted)' }}>
                              +{dayProjects.length - 4}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Holidays */}
                    {dayHolidays.map((h) => (
                      <div
                        key={h.holidayId}
                        className="sf-badge badge-high"
                        style={{ fontSize: 10, padding: '2px 6px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                      >
                        🎉 {h.name}
                      </div>
                    ))}

                    {/* Project Start -> End Range Bars */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                      {dayProjects.slice(0, 3).map((p) => {
                        const isStart = dayMs === p.startMs;
                        const isEnd = dayMs === p.endMs;
                        return (
                          <div
                            key={p.taskId}
                            onClick={() => navigate(`/projects/${p.taskId}/subtasks`)}
                            style={{
                              fontSize: 10.5,
                              fontWeight: 600,
                              padding: '2px 6px',
                              cursor: 'pointer',
                              background: p.color.bg,
                              borderLeft: isStart ? `3px solid ${p.color.border}` : `2px solid ${p.color.border}`,
                              borderRadius: `${isStart ? 6 : 2}px ${isEnd ? 6 : 2}px ${isEnd ? 6 : 2}px ${isStart ? 6 : 2}px`,
                              color: 'var(--text-primary)',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {isStart ? '▶ ' : isEnd ? '■ ' : ''}{p.taskName}
                          </div>
                        );
                      })}
                      {dayProjects.length > 3 && (
                        <div style={{ fontSize: 10, fontWeight: 700, color: '#18A5DD', paddingLeft: 4 }}>
                          +{dayProjects.length - 3} more projects
                        </div>
                      )}
                    </div>

                    {/* Hover Popover Showing ALL Active Tasks/Projects for This Date */}
                    {isHovered && (
                      <div
                        className="sf-card"
                        style={{
                          position: 'absolute',
                          top: 'calc(100% + 6px)',
                          ...(colIdx >= 4 ? { right: 0 } : { left: 0 }),
                          width: 300,
                          maxHeight: 280,
                          overflowY: 'auto',
                          padding: 12,
                          zIndex: 120,
                          boxShadow: '0 16px 40px rgba(0,0,0,0.22)',
                          border: '1px solid var(--border-strong)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: 6 }}>
                          <strong style={{ fontSize: 12.5 }}>
                            {date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                          </strong>
                          <span className="sf-badge badge-progress" style={{ fontSize: 10 }}>
                            {dayProjects.length} active
                          </span>
                        </div>

                        {dayHolidays.map((h) => (
                          <div key={h.holidayId} className="sf-badge badge-high" style={{ fontSize: 11 }}>
                            Holiday: {h.name}
                          </div>
                        ))}

                        {dayProjects.map((p) => (
                          <div
                            key={p.taskId}
                            onClick={() => navigate(`/projects/${p.taskId}/subtasks`)}
                            style={{
                              padding: '7px 9px',
                              borderRadius: 8,
                              border: '1px solid var(--border)',
                              borderLeft: `4px solid ${p.color.border}`,
                              background: 'var(--bg-disabled)',
                              cursor: 'pointer',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 3,
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                              <span style={{ fontWeight: 700, fontSize: 12, display: 'flex', alignItems: 'center', gap: 5 }}>
                                <FolderKanban size={12} color={p.color.border} />
                                {p.taskName}
                              </span>
                              <ExternalLink size={11} color="var(--text-muted)" />
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                              {p.startDay.toLocaleDateString()} → {p.endDay.toLocaleDateString()} · <strong>{p.statusName || 'Open'}</strong>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
