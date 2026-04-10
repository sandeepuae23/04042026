import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

export default function AnalyticsPage() {
  const [overview, setOverview] = useState(null);
  const [completion, setCompletion] = useState([]);
  const [dropoff, setDropoff] = useState([]);
  const [quizData, setQuizData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/analytics/overview'),
      api.get('/analytics/course-completion'),
      api.get('/analytics/lesson-dropoff'),
      api.get('/analytics/quiz-analysis'),
    ]).then(([o, c, d, q]) => {
      setOverview(o.data);
      setCompletion(c.data);
      setDropoff(d.data);
      setQuizData(q.data);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-center"><div className="spinner"/></div>;

  return (
    <div>
      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-label">Total Students</div>
          <div className="metric-value">{overview?.total_students}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Enrollments</div>
          <div className="metric-value">{overview?.total_enrollments}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Lesson Completion</div>
          <div className="metric-value">{overview?.lesson_completion_rate}%</div>
          <div className="metric-sub">{overview?.completed_lessons}/{overview?.total_lessons} lessons</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Test Pass Rate</div>
          <div className="metric-value" style={{ color: overview?.pass_rate >= 60 ? 'var(--success)' : 'var(--danger)' }}>{overview?.pass_rate}%</div>
          <div className="metric-sub">Avg score: {overview?.avg_test_score}%</div>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <div className="card-header"><span className="card-title">Course Completion Rates</span></div>
          <div className="card-body">
            {completion.map(c => (
              <div key={c.course} style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                  <span style={{ fontSize: 13 }}>{c.course}</span>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{c.completion_rate}% ({c.enrolled} enrolled)</span>
                </div>
                <div className="progress-wrap">
                  <div className="progress-bar" style={{
                    width: `${c.completion_rate}%`,
                    background: c.completion_rate >= 70 ? 'var(--success)' : c.completion_rate >= 40 ? '#f59e0b' : 'var(--danger)',
                  }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header"><span className="card-title">Quiz Performance</span></div>
          <div className="card-body">
            {quizData.length === 0
              ? <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>No quiz data.</p>
              : (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={quizData} margin={{ top: 4, right: 8, bottom: 20, left: 0 }}>
                    <XAxis dataKey="test" tick={{ fontSize: 10 }} angle={-15} textAnchor="end" interval={0} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v) => [`${v}%`, 'Avg Score']} />
                    <Bar dataKey="avg_score" radius={[4, 4, 0, 0]}>
                      {quizData.map((e, i) => (
                        <Cell key={i} fill={e.avg_score >= 60 ? '#1a56db' : '#e02424'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
          </div>
        </div>
      </div>

      {/* Lesson Drop-off */}
      <div className="card">
        <div className="card-header"><span className="card-title">Lesson Drop-off Analysis</span></div>
        <div className="card-body">
          {dropoff.length === 0 && <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>No data.</p>}
          {dropoff.map(c => (
            <div key={c.course} style={{ marginBottom: 20 }}>
              <h4 style={{ fontSize: 13, fontWeight: 600, marginBottom: 8, color: 'var(--gray-800)' }}>{c.course}</h4>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {c.lessons.map((l, i) => {
                  const maxStarted = Math.max(...c.lessons.map(x => x.started), 1);
                  const pct = Math.round((l.completed / maxStarted) * 100) || 0;
                  return (
                    <div key={i} title={`${l.title}: ${l.completed} completed / ${l.started} started`}
                      style={{
                        flex: 1, minWidth: 40, textAlign: 'center',
                        padding: '8px 4px', borderRadius: 4,
                        background: `rgba(26, 86, 219, ${Math.max(pct / 100, 0.1)})`,
                        color: pct > 50 ? '#fff' : 'var(--gray-600)',
                        fontSize: 10, fontWeight: 500,
                      }}>
                      L{l.sort_order}
                      <div style={{ fontSize: 9, marginTop: 2 }}>{pct}%</div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
