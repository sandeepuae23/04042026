import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usersAPI, sessionsAPI, resultsAPI } from '../../api';

function MetricCard({ label, value, sub, subType }) {
  return (
    <div className="metric-card">
      <div className="metric-label">{label}</div>
      <div className="metric-value">{value}</div>
      {sub && <div className={`metric-sub ${subType === 'pos' ? 'metric-pos' : subType === 'neg' ? 'metric-neg' : ''}`}>{sub}</div>}
    </div>
  );
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [users, setUsers]       = useState([]);
  const [sessions, setSessions] = useState([]);
  const [results, setResults]   = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    Promise.all([usersAPI.list(), sessionsAPI.list(), resultsAPI.all()])
      .then(([u, s, r]) => { setUsers(u.data); setSessions(s.data); setResults(r.data); })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-center"><div className="spinner"/></div>;

  const activeCount    = sessions.filter(s => s.status === 'active').length;
  const completedCount = sessions.filter(s => s.status === 'completed').length;
  const passRate       = results.length ? Math.round(results.filter(r => r.passed).length / results.length * 100) : 0;
  const students       = users.filter(u => u.role === 'student');

  const statusBadge = s => {
    if (s === 'completed') return <span className="badge badge-green">Completed</span>;
    if (s === 'active')    return <span className="badge badge-blue">Active</span>;
    if (s === 'upcoming')  return <span className="badge badge-yellow">Upcoming</span>;
    return <span className="badge badge-gray">{s}</span>;
  };

  return (
    <div>
      <div className="metrics-grid">
        <MetricCard label="Total Students" value={students.length} sub="Enrolled users" />
        <MetricCard label="Active Sessions"   value={activeCount}    sub={`${completedCount} completed`} subType="pos" />
        <MetricCard label="Total Sessions"    value={sessions.length} sub="All time" />
        <MetricCard label="Overall Pass Rate" value={`${passRate}%`} sub={`${results.length} attempts`} subType={passRate >= 60 ? 'pos' : 'neg'} />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <span className="card-title">Recent Sessions</span>
            <button className="btn btn-secondary btn-sm" onClick={() => navigate('/sessions')}>View All</button>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Session</th><th>Instructor</th><th>Status</th></tr></thead>
              <tbody>
                {sessions.slice(0,5).map(s => (
                  <tr key={s.id}>
                    <td style={{ maxWidth:180, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{s.title}</td>
                    <td>{s.instructor || '—'}</td>
                    <td>{statusBadge(s.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">Student Overview</span>
            <button className="btn btn-secondary btn-sm" onClick={() => navigate('/users')}>Manage</button>
          </div>
          <div className="card-body">
            {students.slice(0,4).map(u => {
              const userResults = results.filter(r => r.user_id === u.id);
              const avg = userResults.length ? Math.round(userResults.reduce((a,r) => a + Number(r.percentage), 0) / userResults.length) : 0;
              return (
                <div key={u.id} style={{ display:'flex', alignItems:'center', gap:12, marginBottom:14 }}>
                  <div className="avatar" style={{ fontSize:11 }}>{u.name.split(' ').map(w=>w[0]).join('').slice(0,2)}</div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:13, fontWeight:500 }}>{u.name}</div>
                    <div style={{ fontSize:11, color:'var(--gray-400)' }}>{u.email}</div>
                  </div>
                  <div style={{ textAlign:'right' }}>
                    <div style={{ fontSize:13, fontWeight:600, color: avg >= 60 ? 'var(--success)' : 'var(--danger)' }}>{avg}%</div>
                    <div style={{ fontSize:10, color:'var(--gray-400)' }}>avg score</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
