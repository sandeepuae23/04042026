import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { sessionsAPI, assignmentsAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';

export default function InstructorDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get(`/analytics/instructor/${user.id}`),
      sessionsAPI.list(),
      assignmentsAPI.all(),
    ]).then(([s, sess, assign]) => {
      setStats(s.data);
      setSessions(sess.data);
    }).finally(() => setLoading(false));
  }, [user.id]);

  if (loading) return <div className="loading-center"><div className="spinner"/></div>;

  const recentSessions = sessions.filter(s => s.status === 'completed').slice(0, 5);
  const upcomingSessions = sessions.filter(s => s.status === 'upcoming' || s.status === 'active').slice(0, 5);

  return (
    <div>
      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-label">My Sessions</div>
          <div className="metric-value">{stats?.total_sessions || 0}</div>
          <div className="metric-sub">{stats?.completed_sessions || 0} completed</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Total Attendance</div>
          <div className="metric-value">{stats?.total_attendance || 0}</div>
          <div className="metric-sub">Students attended</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Pending Grading</div>
          <div className="metric-value" style={{ color: stats?.pending_submissions > 0 ? 'var(--danger)' : 'var(--success)' }}>
            {stats?.pending_submissions || 0}
          </div>
          <div className="metric-sub">Submissions to grade</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Upcoming</div>
          <div className="metric-value">{upcomingSessions.length}</div>
          <div className="metric-sub">Sessions scheduled</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <span className="card-title">Upcoming Sessions</span>
            <button className="btn btn-secondary btn-sm" onClick={() => navigate('/sessions')}>View All</button>
          </div>
          <div className="card-body">
            {upcomingSessions.length === 0 && <p style={{ color:'var(--gray-400)', fontSize:13 }}>No upcoming sessions.</p>}
            {upcomingSessions.map(s => (
              <div key={s.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center',
                                       padding:'10px 12px', background:'var(--gray-50)', borderRadius:8,
                                       marginBottom:8, border:'1px solid var(--gray-200)' }}>
                <div>
                  <div style={{ fontSize:13, fontWeight:500 }}>{s.title}</div>
                  <div style={{ fontSize:11, color:'var(--gray-400)', marginTop:2 }}>
                    {new Date(s.start_time).toLocaleDateString('en-GB',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}
                    {' · '}{s.duration_hrs}h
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
            <span className="card-title">Recent Sessions</span>
          </div>
          <div className="card-body">
            {recentSessions.length === 0 && <p style={{ color:'var(--gray-400)', fontSize:13 }}>No completed sessions yet.</p>}
            {recentSessions.map(s => (
              <div key={s.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center',
                                       padding:'10px 12px', background:'var(--gray-50)', borderRadius:8,
                                       marginBottom:8, border:'1px solid var(--gray-200)' }}>
                <div>
                  <div style={{ fontSize:13, fontWeight:500 }}>{s.title}</div>
                  <div style={{ fontSize:11, color:'var(--gray-400)', marginTop:2 }}>
                    {s.instructor} · {new Date(s.start_time).toLocaleDateString('en-GB',{day:'2-digit',month:'short'})}
                  </div>
                </div>
                <span className="badge badge-green">Completed</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {stats?.pending_submissions > 0 && (
        <div className="card" style={{ marginTop:20 }}>
          <div className="card-body" style={{ display:'flex', alignItems:'center', justifyContent:'space-between',
                                              padding:'16px 20px', background:'var(--warning-light)', borderRadius:8 }}>
            <div>
              <div style={{ fontWeight:600, color:'var(--warning)' }}>
                {stats.pending_submissions} submissions waiting for grading
              </div>
              <div style={{ fontSize:12, color:'var(--gray-500)', marginTop:2 }}>
                Review and grade student assignments
              </div>
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => navigate('/assignments')}>
              Go to Assignments
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
