import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';

export default function WishlistPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const navigate = useNavigate();

  const load = () => api.get('/wishlist/').then(r => setItems(r.data)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const remove = async (courseId) => {
    await api.delete(`/wishlist/${courseId}`);
    load();
  };

  const enroll = async (courseId) => {
    try {
      await api.post('/enrollments/', { course_id: courseId });
      await api.delete(`/wishlist/${courseId}`);
      setMsg('success:Enrolled successfully!');
      load();
    } catch {
      setMsg('error:Enrollment failed');
    }
    setTimeout(() => setMsg(''), 3000);
  };

  if (loading) return <div className="loading-center"><div className="spinner"/></div>;

  const [msgType, msgText] = msg.startsWith('error:') ? ['error', msg.slice(6)]
    : msg.startsWith('success:') ? ['success', msg.slice(8)] : ['',''];

  return (
    <div>
      {msg && <div className={`alert ${msgType === 'error' ? 'alert-error' : 'alert-success'}`}>{msgText}</div>}
      <div className="metrics-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)', marginBottom: 20 }}>
        <div className="metric-card">
          <div className="metric-label">Saved Courses</div>
          <div className="metric-value">{items.length}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Categories</div>
          <div className="metric-value">{new Set(items.map(i => i.category).filter(Boolean)).size}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><span className="card-title">My Wishlist</span></div>
        <div className="card-body">
          {items.length === 0 && (
            <div style={{ textAlign: 'center', padding: 40, color: 'var(--gray-400)' }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>❤️</div>
              <p>Your wishlist is empty. Browse courses to add some!</p>
              <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => navigate('/enrollments')}>
                Browse Courses
              </button>
            </div>
          )}
          {items.map(w => (
            <div key={w.id} style={{
              display: 'flex', alignItems: 'center', gap: 14,
              padding: '14px', borderBottom: '1px solid var(--gray-100)',
            }}>
              {w.thumbnail_url ? (
                <img src={w.thumbnail_url} alt="" style={{ width: 70, height: 48, borderRadius: 6, objectFit: 'cover', flexShrink: 0 }} />
              ) : (
                <div style={{ width: 70, height: 48, borderRadius: 6, background: 'var(--primary-light)',
                              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 20 }}>
                  📚
                </div>
              )}
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 500 }}>{w.course_title}</div>
                <div style={{ fontSize: 11, color: 'var(--gray-400)', marginTop: 2 }}>
                  {w.category && <span className="badge badge-blue" style={{ fontSize: 9, marginRight: 8 }}>{w.category}</span>}
                  Added {new Date(w.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button className="btn btn-primary btn-sm" onClick={() => enroll(w.course_id)}>Enroll</button>
                <button className="btn btn-secondary btn-sm" style={{ color: 'var(--danger)' }} onClick={() => remove(w.course_id)}>Remove</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
