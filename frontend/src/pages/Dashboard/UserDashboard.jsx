import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { attendanceAPI, resultsAPI, sessionsAPI, enrollmentsAPI, timeTrackingAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';

export default function UserDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [summary,  setSummary]  = useState(null);
  const [results,  setResults]  = useState([]);
  const [sessions, setSessions] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [timeStats, setTimeStats] = useState(null);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    Promise.all([
      attendanceAPI.mySummary(),
      resultsAPI.my(),
      sessionsAPI.list(),
      enrollmentsAPI.my(),
      timeTrackingAPI.myStats().catch(() => ({ data: null })),
    ])
      .then(([s, r, sess, enr, ts]) => {
        setSummary(s.data); setResults(r.data); setSessions(sess.data); setEnrollments(enr.data); setTimeStats(ts.data);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-center"><div className="spinner"/></div>;

  const avgScore = results.length
    ? Math.round(results.reduce((a, r) => a + Number(r.percentage), 0) / results.length)
    : 0;
  const upcoming = sessions.filter(s => s.status === 'upcoming' || s.status === 'active').slice(0, 3);

  return (
    <div>
      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-label">Hours Attended</div>
          <div className="metric-value">{Math.round(summary?.total_hours || 0)}<span style={{ fontSize:14, color:'var(--gray-400)' }}>h</span></div>
          <div className="metric-sub">Total this term</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Sessions Attended</div>
          <div className="metric-value">{summary?.attended || 0}<span style={{ fontSize:14, color:'var(--gray-400)' }}>/{summary?.total_sessions || 0}</span></div>
          <div className={`metric-sub ${(summary?.attendance_rate || 0) >= 75 ? 'metric-pos' : 'metric-neg'}`}>
            {summary?.attendance_rate || 0}% attendance rate
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Avg Test Score</div>
          <div className="metric-value">{avgScore}<span style={{ fontSize:14, color:'var(--gray-400)' }}>%</span></div>
          <div className={`metric-sub ${avgScore >= 60 ? 'metric-pos' : 'metric-neg'}`}>
            {results.length} test{results.length !== 1 ? 's' : ''} taken
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Tests Passed</div>
          <div className="metric-value">{results.filter(r => r.passed).length}<span style={{ fontSize:14, color:'var(--gray-400)' }}>/{results.length}</span></div>
          <div className="metric-sub metric-pos">
            {results.length ? Math.round(results.filter(r=>r.passed).length / results.length * 100) : 0}% pass rate
          </div>
        </div>
        {timeStats && (
          <>
            <div className="metric-card">
              <div className="metric-label">Login Hours</div>
              <div className="metric-value">{Math.round(timeStats.total_login_hours || 0)}<span style={{ fontSize:14, color:'var(--gray-400)' }}>h</span></div>
              <div className="metric-sub">Total time logged in</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Course Hours</div>
              <div className="metric-value">{Math.round(timeStats.total_course_hours || 0)}<span style={{ fontSize:14, color:'var(--gray-400)' }}>h</span></div>
              <div className="metric-sub">Time spent on courses</div>
            </div>
          </>
        )}
      </div>

      {/* Continue Learning */}
      {enrollments.length > 0 && (
        <div className="card" style={{ marginBottom:20 }}>
          <div className="card-header">
            <span className="card-title">Continue Learning</span>
            <button className="btn btn-secondary btn-sm" onClick={() => navigate('/enrollments')}>All Courses</button>
          </div>
          <div className="card-body" style={{ display:'flex', gap:14, overflowX:'auto', padding:'14px 18px' }}>
            {enrollments.slice(0, 4).map(e => {
              const pct = e.completion_pct || 0;
              const started = pct > 0 || e.completed;
              return (
                <div key={e.id} onClick={() => navigate(`/courses/${e.course_id}`)}
                  style={{ minWidth:200, padding:'14px', background:'var(--gray-50)', borderRadius:10,
                           border:'1px solid var(--gray-200)', cursor:'pointer', flexShrink:0 }}>
                  <div style={{ fontSize:13, fontWeight:600, marginBottom:6, color:'var(--gray-800)' }}>
                    {e.course_title}
                  </div>
                  <div className="progress-wrap" style={{ height:5, marginBottom:4 }}>
                    <div className="progress-bar" style={{ width: e.completed ? '100%' : `${pct}%`,
                      background: e.completed ? 'var(--success)' : 'var(--primary)' }}/>
                  </div>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                    <span style={{ fontSize:11, color:'var(--gray-400)' }}>
                      {e.completed ? 'Completed' : `${pct}% complete`}
                    </span>
                    <span style={{ fontSize:11, fontWeight:600, color:'var(--primary)' }}>
                      {e.completed ? 'Review' : started ? 'Continue' : 'Start'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <span className="card-title">Upcoming Sessions</span>
            <button className="btn btn-secondary btn-sm" onClick={() => navigate('/sessions')}>All Sessions</button>
          </div>
          <div className="card-body">
            {upcoming.length === 0 && <p style={{ color:'var(--gray-400)', fontSize:13 }}>No upcoming sessions.</p>}
            {upcoming.map(s => (
              <div key={s.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center',
                                       padding:'10px 12px', background:'var(--gray-50)', borderRadius:8,
                                       marginBottom:10, border:'1px solid var(--gray-200)' }}>
                <div>
                  <div style={{ fontSize:13, fontWeight:500 }}>{s.title}</div>
                  <div style={{ fontSize:11, color:'var(--gray-400)', marginTop:2 }}>
                    {s.instructor} · {s.duration_hrs}h
                  </div>
                </div>
                <span className={`badge ${s.status === 'active' ? 'badge-green' : 'badge-yellow'}`}>
                  {s.status === 'active' ? 'Live' : 'Upcoming'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">Recent Test Results</span>
            <button className="btn btn-secondary btn-sm" onClick={() => navigate('/results')}>All Results</button>
          </div>
          <div className="card-body">
            {results.length === 0 && <p style={{ color:'var(--gray-400)', fontSize:13 }}>No test results yet.</p>}
            {results.slice(0,4).map(r => (
              <div key={r.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
                <div>
                  <div style={{ fontSize:13, fontWeight:500 }}>{r.test_title}</div>
                  <div style={{ fontSize:11, color:'var(--gray-400)' }}>Attempt #{r.attempt_no}</div>
                </div>
                <div style={{ textAlign:'right' }}>
                  <div style={{ fontSize:15, fontWeight:700, color: r.passed ? 'var(--success)' : 'var(--danger)' }}>
                    {r.percentage}%
                  </div>
                  <span className={`badge ${r.passed ? 'badge-green' : 'badge-red'}`}>
                    {r.passed ? 'Pass' : 'Fail'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
