import React, { useEffect, useState } from 'react';
import api from '../../api/axios';

export default function CalendarPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(new Date().getMonth());
  const [year, setYear] = useState(new Date().getFullYear());

  useEffect(() => {
    api.get('/calendar/events')
      .then(r => setEvents(r.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-center"><div className="spinner"/></div>;

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();
  const monthName = new Date(year, month).toLocaleString('default', { month: 'long', year: 'numeric' });

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear(y => y - 1); }
    else setMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear(y => y + 1); }
    else setMonth(m => m + 1);
  };

  const getEventsForDay = (day) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return events.filter(e => e.start && e.start.startsWith(dateStr));
  };

  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(<div key={`e-${i}`} />);
  for (let d = 1; d <= daysInMonth; d++) {
    const dayEvents = getEventsForDay(d);
    const isToday = d === new Date().getDate() && month === new Date().getMonth() && year === new Date().getFullYear();
    cells.push(
      <div key={d} style={{
        minHeight: 80, padding: '4px 6px',
        background: isToday ? 'var(--primary-light)' : 'var(--bg-primary)',
        border: '1px solid var(--gray-200)',
        borderRadius: 4,
      }}>
        <div style={{ fontSize: 11, fontWeight: isToday ? 700 : 400, color: isToday ? 'var(--primary)' : 'var(--gray-600)', marginBottom: 4 }}>
          {d}
        </div>
        {dayEvents.slice(0, 3).map(e => (
          <div key={e.id} style={{
            fontSize: 10, padding: '2px 4px', borderRadius: 3,
            background: e.color || 'var(--primary)', color: '#fff',
            marginBottom: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>
            {e.title}
          </div>
        ))}
        {dayEvents.length > 3 && (
          <div style={{ fontSize: 9, color: 'var(--gray-400)' }}>+{dayEvents.length - 3} more</div>
        )}
      </div>
    );
  }

  // Upcoming events list
  const now = new Date();
  const upcoming = events
    .filter(e => e.start && new Date(e.start) >= now)
    .sort((a, b) => new Date(a.start) - new Date(b.start))
    .slice(0, 8);

  return (
    <div>
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <button className="btn btn-secondary btn-sm" onClick={prevMonth}>←</button>
          <span className="card-title">{monthName}</span>
          <button className="btn btn-secondary btn-sm" onClick={nextMonth}>→</button>
        </div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, marginBottom: 6 }}>
            {days.map(d => <div key={d} style={{ fontSize: 11, fontWeight: 600, color: 'var(--gray-400)', textAlign: 'center', padding: '4px 0' }}>{d}</div>)}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
            {cells}
          </div>
          <div style={{ display: 'flex', gap: 16, marginTop: 12 }}>
            {[['#1a56db', 'Sessions'], ['#c81e1e', 'Deadlines'], ['#0e7c40', 'Completed']].map(([c, l]) => (
              <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--gray-500)' }}>
                <div style={{ width: 12, height: 12, background: c, borderRadius: 2 }} />
                {l}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><span className="card-title">Upcoming Events</span></div>
        <div className="card-body">
          {upcoming.length === 0 && <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>No upcoming events.</p>}
          {upcoming.map(e => (
            <div key={e.id} style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '10px 0', borderBottom: '1px solid var(--gray-100)',
            }}>
              <div style={{
                width: 8, height: 8, borderRadius: '50%',
                background: e.color || 'var(--primary)', flexShrink: 0,
              }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{e.title}</div>
                <div style={{ fontSize: 11, color: 'var(--gray-400)' }}>
                  {new Date(e.start).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  {e.instructor && ` · ${e.instructor}`}
                  {e.course && ` · ${e.course}`}
                </div>
              </div>
              <span className={`badge ${e.type === 'session' ? 'badge-blue' : 'badge-red'}`}>
                {e.type}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
