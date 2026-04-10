import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';

export default function LearningPathPage() {
  const [paths, setPaths] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const load = () => api.get('/learning-paths/').then(r => setPaths(r.data)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const enroll = async (pathId) => {
    try {
      await api.post(`/learning-paths/enroll/${pathId}`);
      load();
    } catch (e) {
      alert(e.response?.data?.detail || 'Enrollment failed');
    }
  };

  if (loading) return <div className="loading-center"><div className="spinner"/></div>;

  return (
    <div>
      <div className="metrics-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)', marginBottom: 20 }}>
        <div className="metric-card">
          <div className="metric-label">Available Paths</div>
          <div className="metric-value">{paths.length}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Enrolled</div>
          <div className="metric-value metric-pos">{paths.filter(p => p.enrolled).length}</div>
        </div>
      </div>

      {paths.length === 0 ? (
        <div className="card">
          <div className="card-body" style={{ textAlign: 'center', padding: 40, color: 'var(--gray-400)' }}>
            No learning paths available yet.
          </div>
        </div>
      ) : (
        paths.map(p => (
          <div key={p.id} className="card" style={{ marginBottom: 16 }}>
            <div className="card-body" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--gray-900)' }}>{p.title}</h3>
                  <p style={{ fontSize: 13, color: 'var(--gray-500)', marginTop: 4 }}>{p.description}</p>
                  <div style={{ fontSize: 12, color: 'var(--gray-400)', marginTop: 6 }}>
                    {p.course_count} courses
                  </div>
                </div>
                {p.enrolled ? (
                  <span className="badge badge-green" style={{ fontSize: 12, padding: '4px 12px' }}>Enrolled</span>
                ) : (
                  <button className="btn btn-primary btn-sm" onClick={() => enroll(p.id)}>Enroll in Path</button>
                )}
              </div>
              {/* Course list */}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {p.courses.map((c, i) => (
                  <div key={c.id} style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    padding: '8px 12px', background: 'var(--gray-50)', borderRadius: 6,
                    border: '1px solid var(--gray-200)', fontSize: 12,
                  }}>
                    <span style={{
                      width: 20, height: 20, borderRadius: '50%',
                      background: 'var(--primary)', color: '#fff',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 10, fontWeight: 700, flexShrink: 0,
                    }}>{i + 1}</span>
                    <span style={{ fontWeight: 500 }}>{c.title}</span>
                    {i < p.courses.length - 1 && <span style={{ color: 'var(--gray-300)' }}>→</span>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
