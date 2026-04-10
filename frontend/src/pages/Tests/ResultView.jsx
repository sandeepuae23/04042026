import React, { useEffect, useState } from 'react';
import { resultsAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';

export default function Results() {
  const { isAdmin } = useAuth();
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fn = isAdmin ? resultsAPI.all : resultsAPI.my;
    fn().then(r => setResults(r.data)).finally(() => setLoading(false));
  }, [isAdmin]);

  if (loading) return <div className="loading-center"><div className="spinner"/></div>;

  const avg     = results.length ? Math.round(results.reduce((a,r) => a + Number(r.percentage), 0) / results.length) : 0;
  const passed  = results.filter(r => r.passed).length;
  const passRate = results.length ? Math.round(passed / results.length * 100) : 0;

  const grade = pct => {
    if (pct >= 90) return { g:'A+', cls:'badge-green' };
    if (pct >= 80) return { g:'A',  cls:'badge-green' };
    if (pct >= 70) return { g:'B',  cls:'badge-blue' };
    if (pct >= 60) return { g:'C',  cls:'badge-yellow' };
    return                 { g:'F',  cls:'badge-red' };
  };

  return (
    <div>
      <div className="metrics-grid" style={{ gridTemplateColumns:'repeat(3,1fr)' }}>
        <div className="metric-card">
          <div className="metric-label">Total Attempts</div>
          <div className="metric-value">{results.length}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Average Score</div>
          <div className="metric-value" style={{ color: avg >= 60 ? 'var(--success)' : 'var(--danger)' }}>{avg}%</div>
          <div className={`metric-sub ${avg >= 60 ? 'metric-pos' : 'metric-neg'}`}>
            {avg >= 60 ? 'Above pass mark' : 'Below pass mark'}
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Pass Rate</div>
          <div className="metric-value">{passRate}%</div>
          <div className="metric-sub">{passed} passed · {results.length - passed} failed</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">{isAdmin ? 'All Test Results' : 'My Test Results'}</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {isAdmin && <th>Student ID</th>}
                <th>Test</th><th>Attempt</th><th>Score</th><th>Percentage</th><th>Grade</th><th>Status</th><th>Date</th>
              </tr>
            </thead>
            <tbody>
              {results.length === 0 && (
                <tr><td colSpan={8} style={{ textAlign:'center', color:'var(--gray-400)', padding:24 }}>No results yet.</td></tr>
              )}
              {results.map(r => {
                const { g, cls } = grade(Number(r.percentage));
                return (
                  <tr key={r.id}>
                    {isAdmin && <td style={{ fontSize:12, color:'var(--gray-400)' }}>User #{r.user_id}</td>}
                    <td><span style={{ fontWeight:500 }}>{r.test_title || `Test #${r.test_id}`}</span></td>
                    <td><span className="badge badge-gray">#{r.attempt_no}</span></td>
                    <td>{r.score} / {r.total_marks}</td>
                    <td>
                      <span style={{ fontWeight:600, color: r.passed ? 'var(--success)' : 'var(--danger)' }}>
                        {r.percentage}%
                      </span>
                    </td>
                    <td><span className={`badge ${cls}`}>{g}</span></td>
                    <td><span className={`badge ${r.passed ? 'badge-green' : 'badge-red'}`}>{r.passed ? 'Pass' : 'Fail'}</span></td>
                    <td style={{ fontSize:12, color:'var(--gray-400)' }}>
                      {new Date(r.taken_at).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})}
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
