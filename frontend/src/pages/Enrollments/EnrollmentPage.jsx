import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { enrollmentsAPI } from '../../api';
import api from '../../api/axios';
import ConfirmModal from '../../components/ConfirmModal';

export default function EnrollmentPage() {
  const [enrollments, setEnrollments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [confirmModal, setConfirmModal] = useState(null);

  const load = () =>
    Promise.all([enrollmentsAPI.my(), enrollmentsAPI.courses()])
      .then(([e, c]) => { setEnrollments(e.data); setCourses(c.data); })
      .finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const enroll = async (courseId) => {
    try {
      await enrollmentsAPI.enroll(courseId);
      setMsg('success:Enrolled successfully!');
      load();
    } catch (e) {
      setMsg('error:' + (e.response?.data?.detail || 'Enrollment failed'));
    }
    setTimeout(() => setMsg(''), 3000);
  };

  const unenroll = (id) => {
    setConfirmModal({
      title: 'Unenroll from Course',
      message: 'Are you sure you want to unenroll from this course? Your progress will be lost.',
      confirmText: 'Unenroll',
      onConfirm: async () => {
        setConfirmModal(null);
        try {
          await enrollmentsAPI.unenroll(id);
          setMsg('success:Unenrolled successfully');
          load();
        } catch (e) {
          setMsg('error:' + (e.response?.data?.detail || 'Failed'));
        }
        setTimeout(() => setMsg(''), 3000);
      },
    });
  };

  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');

  if (loading) return <div className="loading-center"><div className="spinner"/></div>;
  const categories = [...new Set(courses.map(c => c.category).filter(Boolean))];
  const enrolledIds = new Set(enrollments.map(e => e.course_id));
  const available = courses.filter(c => !enrolledIds.has(c.id))
    .filter(c => !search || c.title.toLowerCase().includes(search.toLowerCase()))
    .filter(c => !catFilter || c.category === catFilter);
  const [msgType, msgText] = msg.startsWith('error:') ? ['error', msg.slice(6)]
    : msg.startsWith('success:') ? ['success', msg.slice(8)] : ['',''];

  return (
    <div>
      {msg && <div className={`alert ${msgType === 'error' ? 'alert-error' : 'alert-success'}`}>{msgText}</div>}

      <div className="metrics-grid" style={{ gridTemplateColumns:'repeat(3,1fr)', marginBottom:20 }}>
        <div className="metric-card">
          <div className="metric-label">Enrolled Courses</div>
          <div className="metric-value">{enrollments.length}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Completed</div>
          <div className="metric-value metric-pos">{enrollments.filter(e => e.completed).length}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Available Courses</div>
          <div className="metric-value">{available.length}</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header"><span className="card-title">My Enrollments</span></div>
          <div className="card-body">
            {enrollments.length === 0 && (
              <p style={{ color:'var(--gray-400)', fontSize:13 }}>Not enrolled in any courses yet.</p>
            )}
            {enrollments.map(e => (
              <div key={e.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center',
                                       padding:'12px 14px', background:'var(--gray-50)', borderRadius:8,
                                       marginBottom:10, border:'1px solid var(--gray-200)' }}>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:14, fontWeight:500 }}>{e.course_title}</div>
                  <div style={{ fontSize:11, color:'var(--gray-400)', marginTop:2, display:'flex', alignItems:'center', gap:8 }}>
                    {(() => { const c = courses.find(c => c.id === e.course_id); return c?.category ? <span className="badge badge-blue" style={{ fontSize:9 }}>{c.category}</span> : null; })()}
                    {(() => { const c = courses.find(c => c.id === e.course_id); return c?.lesson_count ? <span>{c.lesson_count} lessons</span> : null; })()}
                    <span>Enrolled {new Date(e.enrolled_at).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})}</span>
                  </div>
                  {(() => { const c = courses.find(c => c.id === e.course_id); return c?.description ? <div style={{ fontSize:11, color:'var(--gray-400)', marginTop:3, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', maxWidth:300 }}>{c.description}</div> : null; })()}
                  <div className="progress-wrap" style={{ height:4, marginTop:6 }}>
                    <div className="progress-bar" style={{ width:`${e.completion_pct || 0}%` }}/>
                  </div>
                  <div style={{ fontSize:10, color:'var(--gray-400)', marginTop:2 }}>{e.completion_pct || 0}% complete</div>
                </div>
                <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                  <span className={`badge ${e.completed ? 'badge-green' : 'badge-blue'}`}>
                    {e.completed ? 'Completed' : 'In Progress'}
                  </span>
                  <button className="btn btn-primary btn-sm"
                    onClick={() => navigate(`/courses/${e.course_id}`)}>
                    Continue
                  </button>
                  <button className="btn btn-secondary btn-sm" onClick={() => unenroll(e.id)}
                    style={{ fontSize:11, padding:'3px 8px' }}>Drop</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">Available Courses</span>
          </div>
          <div style={{ padding:'12px 18px', borderBottom:'1px solid var(--gray-100)', display:'flex', gap:8 }}>
            <input className="form-control" style={{ flex:1, padding:'6px 10px' }}
              placeholder="Search courses..." value={search}
              onChange={e => setSearch(e.target.value)} />
            <select className="form-control" style={{ width:140, padding:'6px 10px' }}
              value={catFilter} onChange={e => setCatFilter(e.target.value)}>
              <option value="">All Categories</option>
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="card-body">
            {available.length === 0 && (
              <p style={{ color:'var(--gray-400)', fontSize:13 }}>No courses match your search.</p>
            )}
            {available.map(c => (
              <div key={c.id} style={{ display:'flex', alignItems:'center', gap:14,
                                       padding:'12px 14px', background:'var(--gray-50)', borderRadius:8,
                                       marginBottom:10, border:'1px solid var(--gray-200)' }}>
                {c.thumbnail_url ? (
                  <img src={c.thumbnail_url} alt="" style={{ width:60, height:42, borderRadius:6, objectFit:'cover', flexShrink:0 }} />
                ) : (
                  <div style={{ width:60, height:42, borderRadius:6, background:'var(--primary-light)',
                                display:'flex', alignItems:'center', justifyContent:'center',
                                flexShrink:0, fontSize:18 }}>📚</div>
                )}
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:14, fontWeight:500 }}>{c.title}</div>
                  <div style={{ fontSize:11, color:'var(--gray-400)', marginTop:2, display:'flex', gap:10 }}>
                    {c.category && <span className="badge badge-blue" style={{ fontSize:9 }}>{c.category}</span>}
                    <span>{c.lesson_count || 0} lessons</span>
                    {c.total_duration_min > 0 && <span>{c.total_duration_min}m</span>}
                  </div>
                </div>
                <button className="btn btn-secondary btn-sm" style={{ padding:'5px 8px', fontSize:14 }}
                  onClick={() => api.post(`/wishlist/${c.id}`)
                    .then(() => { setMsg('success:Added to wishlist!'); setTimeout(() => setMsg(''), 3000); })
                    .catch(() => { setMsg('error:Failed to add to wishlist'); setTimeout(() => setMsg(''), 3000); })
                  } title="Add to wishlist">❤️</button>
                <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/course-overview/${c.id}`)}>View</button>
                <button className="btn btn-primary btn-sm" onClick={() => enroll(c.id)}>Enroll</button>
              </div>
            ))}
          </div>
        </div>
      </div>
      {confirmModal && <ConfirmModal {...confirmModal} onCancel={() => setConfirmModal(null)} danger />}
    </div>
  );
}
