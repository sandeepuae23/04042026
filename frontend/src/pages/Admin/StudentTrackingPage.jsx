import React, { useEffect, useState } from 'react';
import { timeTrackingAPI, enrollmentsAPI } from '../../api';

export default function StudentTrackingPage() {
  const [students, setStudents] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userDetail, setUserDetail] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      timeTrackingAPI.adminAll(),
      enrollmentsAPI.all(),
    ]).then(([s, e]) => {
      setStudents(s.data);
      setEnrollments(e.data);
    }).finally(() => setLoading(false));
  }, []);

  const viewDetail = async (userId) => {
    setSelectedUser(userId);
    try {
      const { data } = await timeTrackingAPI.adminUser(userId);
      setUserDetail(data);
    } catch { setUserDetail(null); }
  };

  if (loading) return <div className="loading-center"><div className="spinner" /></div>;

  const totalLoginHrs = students.reduce((a, s) => a + s.total_login_hours, 0);
  const totalCourseHrs = students.reduce((a, s) => a + s.total_course_hours, 0);
  const activeStudents = students.filter(s => s.last_login).length;

  // Course completion stats
  const courseMap = {};
  enrollments.forEach(e => {
    if (!courseMap[e.course_title]) courseMap[e.course_title] = { enrolled: 0, completed: 0 };
    courseMap[e.course_title].enrolled++;
    if (e.completed) courseMap[e.course_title].completed++;
  });

  const student = selectedUser ? students.find(s => s.user_id === selectedUser) : null;

  return (
    <div>
      {/* Summary Metrics */}
      <div className="metrics-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 20 }}>
        <div className="metric-card">
          <div className="metric-label">Total Students</div>
          <div className="metric-value">{students.length}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Active (Logged In)</div>
          <div className="metric-value metric-pos">{activeStudents}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Total Login Hours</div>
          <div className="metric-value">{totalLoginHrs.toFixed(1)}<span style={{ fontSize: 14, color: 'var(--gray-400)' }}>h</span></div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Total Course Hours</div>
          <div className="metric-value">{totalCourseHrs.toFixed(1)}<span style={{ fontSize: 14, color: 'var(--gray-400)' }}>h</span></div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        {/* Course Completion Summary */}
        <div className="card">
          <div className="card-header"><span className="card-title">Course Completion (All Students)</span></div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Course</th><th>Enrolled</th><th>Completed</th><th>Rate</th></tr></thead>
              <tbody>
                {Object.entries(courseMap).map(([title, stats]) => {
                  const rate = stats.enrolled ? Math.round(stats.completed / stats.enrolled * 100) : 0;
                  return (
                    <tr key={title}>
                      <td style={{ fontWeight: 500 }}>{title}</td>
                      <td>{stats.enrolled}</td>
                      <td style={{ color: 'var(--success)', fontWeight: 600 }}>{stats.completed}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <div className="progress-wrap" style={{ flex: 1, height: 5 }}>
                            <div className="progress-bar" style={{ width: `${rate}%`, background: rate >= 70 ? 'var(--success)' : rate >= 40 ? '#f59e0b' : 'var(--danger)' }} />
                          </div>
                          <span style={{ fontSize: 11, fontWeight: 600, minWidth: 30 }}>{rate}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Student Enrollment Detail */}
        {selectedUser && userDetail ? (
          <div className="card">
            <div className="card-header">
              <span className="card-title">{student?.name} — Detail</span>
              <button className="btn btn-secondary btn-sm" onClick={() => { setSelectedUser(null); setUserDetail(null); }}>Close</button>
            </div>
            <div className="card-body">
              <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
                <div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--primary)' }}>{student?.total_login_hours}h</div>
                  <div style={{ fontSize: 10, color: 'var(--gray-400)' }}>Login Time</div>
                </div>
                <div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--success)' }}>{student?.total_course_hours}h</div>
                  <div style={{ fontSize: 10, color: 'var(--gray-400)' }}>Course Time</div>
                </div>
                <div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: '#f59e0b' }}>{student?.session_count}</div>
                  <div style={{ fontSize: 10, color: 'var(--gray-400)' }}>Sessions</div>
                </div>
              </div>

              {userDetail.course_times?.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--gray-500)', marginBottom: 8 }}>Course Time Breakdown</div>
                  {userDetail.course_times.map((ct, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--gray-100)', fontSize: 12 }}>
                      <span>{ct.course_title}</span>
                      <span style={{ fontWeight: 600 }}>{ct.total_hours}h ({ct.view_count} views)</span>
                    </div>
                  ))}
                </div>
              )}

              {userDetail.login_sessions?.length > 0 && (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--gray-500)', marginBottom: 8 }}>Recent Login Sessions</div>
                  {userDetail.login_sessions.slice(0, 10).map((ls, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid var(--gray-100)', fontSize: 11 }}>
                      <span>{ls.login_at ? new Date(ls.login_at).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'}</span>
                      <span>{ls.logout_at ? new Date(ls.logout_at).toLocaleString('en-GB', { hour: '2-digit', minute: '2-digit' }) : 'Active'}</span>
                      <span style={{ fontWeight: 600 }}>{ls.duration_minutes}m</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="card">
            <div className="card-body" style={{ textAlign: 'center', padding: 40, color: 'var(--gray-400)' }}>
              Click a student row to see detailed tracking
            </div>
          </div>
        )}
      </div>

      {/* All Students Table */}
      <div className="card">
        <div className="card-header"><span className="card-title">Student Activity Tracking</span></div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Student</th><th>Email</th><th>Login Hours</th><th>Course Hours</th>
                <th>Sessions</th><th>Last Login</th><th>Last Logout</th><th>Action</th>
              </tr>
            </thead>
            <tbody>
              {students.map(s => (
                <tr key={s.user_id} style={{ background: selectedUser === s.user_id ? 'var(--primary-light)' : 'transparent', cursor: 'pointer' }}
                  onClick={() => viewDetail(s.user_id)}>
                  <td style={{ fontWeight: 500 }}>{s.name}</td>
                  <td style={{ fontSize: 12, color: 'var(--gray-400)' }}>{s.email}</td>
                  <td style={{ fontWeight: 600, color: 'var(--primary)' }}>{s.total_login_hours}h</td>
                  <td style={{ fontWeight: 600, color: 'var(--success)' }}>{s.total_course_hours}h</td>
                  <td>{s.session_count}</td>
                  <td style={{ fontSize: 11 }}>{s.last_login ? new Date(s.last_login).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                  <td style={{ fontSize: 11 }}>{s.last_logout ? new Date(s.last_logout).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                  <td><button className="btn btn-secondary btn-sm" onClick={(e) => { e.stopPropagation(); viewDetail(s.user_id); }}>View</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
