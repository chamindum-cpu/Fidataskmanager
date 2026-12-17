import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { apiClient } from '../../api/axiosClient';

export default function SchedulePage() {
  const [cursor, setCursor] = useState(() => new Date());
  const year = cursor.getFullYear();
  const month = cursor.getMonth();

  const { data: projects = [] } = useQuery({
    queryKey: ['projects-schedule'],
    queryFn: async () => (await apiClient.get('/projects')).data,
  });

  const { data: holidays = [] } = useQuery({
    queryKey: ['holidays'],
    queryFn: async () => (await apiClient.get('/holidays')).data,
  });

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));

  const monthLabel = cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="sf-card-glass" style={{ padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Task Schedule</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>{monthLabel} — Project deadlines &amp; holidays</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="sf-icon-btn" onClick={() => setCursor(new Date(year, month - 1, 1))}><ChevronLeft size={16} /></button>
          <button className="sf-btn sf-btn-secondary sf-btn-sm" onClick={() => setCursor(new Date())}>Today</button>
          <button className="sf-icon-btn" onClick={() => setCursor(new Date(year, month + 1, 1))}><ChevronRight size={16} /></button>
        </div>
      </div>

      <div className="sf-card" style={{ padding: 16, overflowX: 'auto' }}>
        <div style={{ minWidth: 680 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8, marginBottom: 8 }}>
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} style={{ textAlign: 'center', fontWeight: 700, fontSize: 12, color: 'var(--text-muted)' }}>{d}</div>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8 }}>
          {cells.map((date, idx) => {
            if (!date) return <div key={`empty-${idx}`} />;
            const iso = date.toISOString().slice(0, 10);
            const dayHolidays = holidays.filter((h) => String(h.holidayDate).slice(0, 10) === iso);
            const dayProjects = projects.filter((p) => String(p.endDate).slice(0, 10) === iso);
            return (
              <div
                key={iso}
                style={{
                  minHeight: 94,
                  padding: 8,
                  borderRadius: 10,
                  border: '1px solid var(--border)',
                  background: 'var(--bg-disabled)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 12 }}>{date.getDate()}</div>
                {dayHolidays.map((h) => (
                  <div key={h.holidayId} className="sf-badge badge-high" style={{ fontSize: 10.5, padding: '2px 6px' }}>{h.name}</div>
                ))}
                {dayProjects.slice(0, 2).map((p) => (
                  <div key={p.taskId} className="sf-badge badge-progress" style={{ fontSize: 10.5, padding: '2px 6px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {p.taskName}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
        </div>
      </div>
    </div>
  );
}
