import React, { useEffect, useState } from 'react';
import { usersAPI, sessionsAPI, resultsAPI } from '../../api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

export default function Reports() {
  const [users,    setUsers]    = useState([]);
  const [sessions, setSessions] = useState([]);
  const [results,  setResults]  = useState([]);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    Promise.all([usersAPI.list(), sessionsAPI.list(), resultsAPI.all()])
      .then(([u, s, r]) => { setUsers(u.data); setSessions(s.data); setResults(r.data); })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-center"><div className="spinner"/></div>;

  const students   = users.filter(u => u.role === 'student');
  const instructors = users.filter(u => u.role === 'instructor');
  const completed  = sessions.filter(s => s.status === 'completed');
  const passRate   = results.length ? Math.round(results.filter(r => r.passed).length / results.length * 100) : 0;
  const avgScore   = results.length ? Math.round(results.reduce((a,r) => a + Number(r.percentage), 0) / results.length) : 0;

  const scoresByTest = {};
  results.forEach(r => {
    const key = r.test_title || `Test #${r.test_id}`;
    if (!scoresByTest[key]) scoresByTest[key] = [];
    scoresByTest[key].push(Number(r.percentage));
  });
  const chartData = Object.entries(scoresByTest).map(([name, scores]) => ({
    name: name.length > 20 ? name.slice(0,18)+'...' : name,
    avg: Math.round(scores.reduce((a,b)=>a+b,0) / scores.length),
    attempts: scores.length,
  }));

  const statusCount = { upcoming:0, active:0, completed:0, cancelled:0 };
  sessions.forEach(s => { if (statusCount[s.status] !== undefined) statusCount[s.status]++; });

  const exportCSV = () => {
    const headers = ['Name','Email','Role','Active','Tests Taken','Avg Score (%)','Pass Rate (%)','Tests Passed','Tests Failed'];
    const rows = students.map(u => {
      const ur = results.filter(r => r.user_id === u.id);
      const uAvg = ur.length ? Math.round(ur.reduce((a,r) => a+Number(r.percentage),0)/ur.length) : 0;
      const uPassed = ur.filter(r=>r.passed).length;
      const uPass = ur.length ? Math.round(uPassed/ur.length*100) : 0;
      return [u.name, u.email, u.role, u.is_active, ur.length, uAvg, uPass, uPassed, ur.length - uPassed];
    });
    const csv = [headers, ...rows].map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lms_report_${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="metrics-grid">
        <div className="metric-card"><div className="metric-label">Total Students</div><div className="metric-value">{students.length}</div>{instructors.length > 0 && <div className="metric-sub">{instructors.length} instructor{instructors.length !== 1 ? 's' : ''}</div>}</div>
        <div className="metric-card"><div className="metric-label">Completed Sessions</div><div className="metric-value">{completed.length}</div><div className="metric-sub">of {sessions.length} total</div></div>
        <div className="metric-card"><div className="metric-label">Overall Pass Rate</div><div className="metric-value metric-pos">{passRate}%</div></div>
        <div className="metric-card"><div className="metric-label">Average Test Score</div><div className="metric-value">{avgScore}%</div></div>
      </div>

      <div className="grid-2" style={{ marginBottom:20 }}>
        <div className="card">
          <div className="card-header"><span className="card-title">Average Score by Test</span></div>
          <div className="card-body">
            {chartData.length === 0
              ? <p style={{ color:'var(--gray-400)', fontSize:13 }}>No test data available.</p>
              : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={chartData} margin={{ top:4, right:8, bottom:20, left:0 }}>
                    <XAxis dataKey="name" tick={{ fontSize:11 }} angle={-20} textAnchor="end" interval={0} />
                    <YAxis domain={[0,100]} tick={{ fontSize:11 }} />
                    <Tooltip formatter={(v) => [`${v}%`, 'Avg Score']} />
                    <Bar dataKey="avg" radius={[4,4,0,0]}>
                      {chartData.map((e, i) => (
                        <Cell key={i} fill={e.avg >= 60 ? '#1a56db' : '#e02424'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
          </div>
        </div>

        <div className="card">
          <div className="card-header"><span className="card-title">Session Status Breakdown</span></div>
          <div className="card-body">
            {Object.entries(statusCount).map(([status, count]) => {
              const colors = { upcoming:'#f59e0b', active:'var(--primary)', completed:'var(--success)', cancelled:'var(--gray-400)' };
              const pct = sessions.length ? Math.round(count / sessions.length * 100) : 0;
              return (
                <div key={status} style={{ marginBottom:14 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:5 }}>
                    <span style={{ fontSize:13, textTransform:'capitalize' }}>{status}</span>
                    <span style={{ fontSize:13, fontWeight:600, color:colors[status] }}>{count} ({pct}%)</span>
                  </div>
                  <div className="progress-wrap">
                    <div className="progress-bar" style={{ width:`${pct}%`, background:colors[status] }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Student Performance Summary</span>
          <button className="btn btn-primary btn-sm" onClick={exportCSV}>Export CSV</button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Student</th><th>Email</th><th>Tests Taken</th><th>Avg Score</th><th>Pass Rate</th><th>Status</th></tr>
            </thead>
            <tbody>
              {students.map(u => {
                const ur = results.filter(r => r.user_id === u.id);
                const uAvg = ur.length ? Math.round(ur.reduce((a,r) => a+Number(r.percentage),0)/ur.length) : 0;
                const uPass = ur.length ? Math.round(ur.filter(r=>r.passed).length/ur.length*100) : 0;
                return (
                  <tr key={u.id}>
                    <td>
                      <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                        <div className="avatar" style={{ fontSize:11 }}>{u.name.split(' ').map(w=>w[0]).join('').slice(0,2)}</div>
                        {u.name}
                      </div>
                    </td>
                    <td style={{ fontSize:12, color:'var(--gray-400)' }}>{u.email}</td>
                    <td>{ur.length}</td>
                    <td><span style={{ fontWeight:600, color: uAvg>=60?'var(--success)':'var(--danger)' }}>{uAvg || '—'}{uAvg?'%':''}</span></td>
                    <td>{ur.length ? `${uPass}%` : '—'}</td>
                    <td><span className={`badge ${u.is_active?'badge-green':'badge-red'}`}>{u.is_active?'Active':'Inactive'}</span></td>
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
