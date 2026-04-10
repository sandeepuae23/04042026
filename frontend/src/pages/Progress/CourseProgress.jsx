import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { enrollmentsAPI, timeTrackingAPI } from '../../api';

export default function CourseProgress() {
  const navigate = useNavigate();
  const [enrollments, setEnrollments] = useState([]);
  const [timeStats, setTimeStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      enrollmentsAPI.my(),
      timeTrackingAPI.myStats().catch(() => ({ data: null })),
    ]).then(([e, t]) => {
      setEnrollments(e.data);
      setTimeStats(t.data);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-center"><div className="spinner" /></div>;

  const total = enrollments.length;
  const completed = enrollments.filter(e => e.completed || e.completion_pct >= 100).length;
  const inProgress = enrollments.filter(e => !e.completed && e.completion_pct > 0 && e.completion_pct < 100).length;
  const notStarted = enrollments.filter(e => !e.completed && (e.completion_pct || 0) === 0).length;
  const overallPct = total ? Math.round(enrollments.reduce((a, e) => a + (e.completion_pct || 0), 0) / total) : 0;

  // Time stats per course
  const timeMap = {};
  if (timeStats?.courses) {
    timeStats.courses.forEach(c => { timeMap[c.course_id] = c; });
  }

  return (
    <div>
      {/* Summary metrics */}
      <div className="metrics-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 20 }}>
        <div className="metric-card">
          <div className="metric-label">Total Courses</div>
          <div className="metric-value">{total}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Completed</div>
          <div className="metric-value metric-pos">{completed}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">In Progress</div>
          <div className="metric-value" style={{ color: '#f59e0b' }}>{inProgress}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Not Started</div>
          <div className="metric-value" style={{ color: 'var(--gray-400)' }}>{notStarted}</div>
        </div>
      </div>

      {/* Overall progress ring */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-body" style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          <div style={{ position: 'relative', width: 110, height: 110, flexShrink: 0 }}>
            <svg width="110" height="110" viewBox="0 0 110 110">
              <circle cx="55" cy="55" r="46" fill="none" stroke="var(--gray-200)" strokeWidth="10" />
              <circle cx="55" cy="55" r="46" fill="none" stroke="var(--primary)" strokeWidth="10"
                strokeDasharray={`${2 * Math.PI * 46 * overallPct / 100} ${2 * Math.PI * 46}`}
                strokeLinecap="round" transform="rotate(-90 55 55)" />
            </svg>
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
              <span style={{ fontSize: 20, fontWeight: 700, color: 'var(--gray-900)' }}>{overallPct}%</span>
              <span style={{ fontSize: 10, color: 'var(--gray-400)' }}>average</span>
            </div>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>Overall Learning Progress</div>
            <div style={{ display: 'flex', gap: 20 }}>
              {timeStats && (
                <>
                  <div>
                    <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--primary)' }}>{timeStats.total_login_hours}h</div>
                    <div style={{ fontSize: 11, color: 'var(--gray-400)' }}>Total Login Time</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--success)' }}>{timeStats.total_course_hours}h</div>
                    <div style={{ fontSize: 11, color: 'var(--gray-400)' }}>Course Study Time</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 20, fontWeight: 700, color: '#f59e0b' }}>{timeStats.session_count}</div>
                    <div style={{ fontSize: 11, color: 'var(--gray-400)' }}>Login Sessions</div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Course-wise progress table */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">Course Progress ({total})</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Course</th>
                <th>Status</th>
                <th>Progress</th>
                <th>Time Spent</th>
                <th>Started</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {enrollments.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--gray-400)', padding: 24 }}>No courses enrolled.</td></tr>
              )}
              {enrollments.map(e => {
                const pct = e.completion_pct || 0;
                const isDone = e.completed || pct >= 100;
                const isStarted = pct > 0;
                const ct = timeMap[e.course_id];
                return (
                  <tr key={e.id}>
                    <td>
                      <div style={{ fontWeight: 500 }}>{e.course_title}</div>
                    </td>
                    <td>
                      <span className={`badge ${isDone ? 'badge-green' : isStarted ? 'badge-blue' : 'badge-gray'}`}>
                        {isDone ? 'Completed' : isStarted ? 'In Progress' : 'Not Started'}
                      </span>
                    </td>
                    <td style={{ minWidth: 140 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="progress-wrap" style={{ flex: 1, height: 6 }}>
                          <div className="progress-bar" style={{
                            width: `${pct}%`,
                            background: isDone ? 'var(--success)' : pct > 50 ? 'var(--primary)' : '#f59e0b',
                          }} />
                        </div>
                        <span style={{ fontSize: 12, fontWeight: 600, color: isDone ? 'var(--success)' : 'var(--gray-600)', minWidth: 36 }}>
                          {pct}%
                        </span>
                      </div>
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--gray-500)' }}>
                      {ct ? `${ct.total_hours}h (${ct.view_count} views)` : '—'}
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--gray-400)' }}>
                      {e.enrolled_at ? new Date(e.enrolled_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                    </td>
                    <td>
                      <button className="btn btn-primary btn-sm" onClick={() => navigate(`/courses/${e.course_id}`)}>
                        {isDone ? 'Review' : isStarted ? 'Continue' : 'Start'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
