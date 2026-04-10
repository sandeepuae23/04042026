import React, { useEffect, useState } from 'react';
import { timeTrackingAPI, attendanceAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';

function DayCell({ day, isToday }) {
  if (!day) return <div />;
  const bg = day.present ? '#1a56db' : 'var(--gray-100)';
  const color = day.present ? '#fff' : 'var(--gray-400)';
  const d = new Date(day.date);
  return (
    <div title={day.present ? `${d.toLocaleDateString('en-GB', { day:'2-digit', month:'short' })}: ${day.login_minutes}m login, ${day.course_minutes}m courses` : d.toLocaleDateString('en-GB', { day:'2-digit', month:'short' }) + ': Absent'}
      style={{ height: 32, borderRadius: 4, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 10, color, fontWeight: isToday ? 700 : 500, border: isToday ? '2px solid var(--primary)' : 'none' }}>
      {d.getDate()}
    </div>
  );
}

function MonthCalendar({ dailyData }) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();

  const dayMap = {};
  dailyData.forEach(d => {
    const dt = new Date(d.date);
    if (dt.getMonth() === month && dt.getFullYear() === year) dayMap[dt.getDate()] = d;
  });

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(<div key={`e-${i}`} />);
  for (let d = 1; d <= daysInMonth; d++) {
    const data = dayMap[d] || { date: `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`, present: false, login_minutes: 0, course_minutes: 0 };
    cells.push(<DayCell key={d} day={data} isToday={d === now.getDate()} />);
  }

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 4, marginBottom: 6 }}>
        {['Su','Mo','Tu','We','Th','Fr','Sa'].map(d => (
          <div key={d} style={{ fontSize: 10, color: 'var(--gray-400)', textAlign: 'center', fontWeight: 600 }}>{d}</div>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 4 }}>{cells}</div>
      <div style={{ display: 'flex', gap: 16, marginTop: 12 }}>
        {[['#1a56db','Present'],['var(--gray-100)','Absent']].map(([c,l]) => (
          <div key={l} style={{ display:'flex', alignItems:'center', gap:6, fontSize:12, color:'var(--gray-500)' }}>
            <div style={{ width:12, height:12, background:c, borderRadius:2 }} />{l}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Student Attendance View ──────────────────────────────────────
function StudentAttendance() {
  const [daily, setDaily] = useState([]);
  const [summary, setSummary] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      timeTrackingAPI.myDaily(30),
      timeTrackingAPI.myStats(),
      attendanceAPI.my(),
    ]).then(([d, s, r]) => {
      setDaily(d.data);
      setSummary(s.data);
      setRecords(r.data);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-center"><div className="spinner" /></div>;

  const presentDays = daily.filter(d => d.present).length;
  const totalLoginMin = daily.reduce((a, d) => a + d.login_minutes, 0);
  const totalCourseMin = daily.reduce((a, d) => a + d.course_minutes, 0);

  // This week
  const now = new Date();
  const weekStart = new Date(now); weekStart.setDate(now.getDate() - now.getDay());
  const thisWeek = daily.filter(d => new Date(d.date) >= weekStart);
  const weekPresent = thisWeek.filter(d => d.present).length;

  return (
    <div>
      <div className="metrics-grid" style={{ gridTemplateColumns: 'repeat(4,1fr)', marginBottom: 20 }}>
        <div className="metric-card">
          <div className="metric-label">Days Present (30d)</div>
          <div className="metric-value">{presentDays}</div>
          <div className="metric-sub">{Math.round(presentDays / 30 * 100)}% attendance</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">This Week</div>
          <div className="metric-value metric-pos">{weekPresent}<span style={{ fontSize: 14, color: 'var(--gray-400)' }}> / {thisWeek.length} days</span></div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Total Login Time</div>
          <div className="metric-value">{Math.round(totalLoginMin / 60)}<span style={{ fontSize: 14, color: 'var(--gray-400)' }}>h</span></div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Course Study Time</div>
          <div className="metric-value">{Math.round(totalCourseMin / 60)}<span style={{ fontSize: 14, color: 'var(--gray-400)' }}>h</span></div>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <div className="card-header">
            <span className="card-title">Monthly Attendance — {now.toLocaleString('default', { month: 'long', year: 'numeric' })}</span>
          </div>
          <div className="card-body"><MonthCalendar dailyData={daily} /></div>
        </div>

        <div className="card">
          <div className="card-header"><span className="card-title">Daily Log (Last 14 Days)</span></div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date</th><th>Status</th><th>Login</th><th>Courses</th></tr></thead>
              <tbody>
                {daily.slice(0, 14).map(d => (
                  <tr key={d.date}>
                    <td style={{ fontSize: 12 }}>{new Date(d.date).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' })}</td>
                    <td><span className={`badge ${d.present ? 'badge-green' : 'badge-red'}`}>{d.present ? 'Present' : 'Absent'}</span></td>
                    <td style={{ fontSize: 12 }}>{d.login_minutes}m</td>
                    <td style={{ fontSize: 12 }}>{d.course_minutes}m</td>
                  </tr>
                ))}
                {daily.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center', color: 'var(--gray-400)', padding: 20 }}>No activity recorded yet. Login daily to build attendance.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Session attendance */}
      {records.length > 0 && (
        <div className="card">
          <div className="card-header"><span className="card-title">Session Check-in Log</span></div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Session</th><th>Check In</th><th>Check Out</th><th>Hours</th><th>Status</th></tr></thead>
              <tbody>
                {records.map(r => (
                  <tr key={r.id}>
                    <td>Session #{r.session_id}</td>
                    <td style={{ fontSize: 12 }}>{r.check_in ? new Date(r.check_in).toLocaleString() : '—'}</td>
                    <td style={{ fontSize: 12 }}>{r.check_out ? new Date(r.check_out).toLocaleString() : '—'}</td>
                    <td>{r.hours_spent ? `${r.hours_spent}h` : '—'}</td>
                    <td><span className={`badge ${r.status==='present'?'badge-green':r.status==='partial'?'badge-yellow':'badge-red'}`}>{r.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Admin Attendance View ────────────────────────────────────────
function AdminAttendance() {
  const [data, setData] = useState(null);
  const [period, setPeriod] = useState(7);
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentDetail, setStudentDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const load = () => {
    setLoading(true);
    timeTrackingAPI.adminDaily(period).then(r => setData(r.data)).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, [period]);

  const showDetail = async (student) => {
    if (selectedStudent?.user_id === student.user_id) {
      setSelectedStudent(null); setStudentDetail(null); return;
    }
    setSelectedStudent(student);
    setDetailLoading(true);
    try {
      const { data } = await timeTrackingAPI.adminUser(student.user_id);
      setStudentDetail(data);
    } catch { setStudentDetail(null); }
    finally { setDetailLoading(false); }
  };

  if (loading) return <div className="loading-center"><div className="spinner" /></div>;
  if (!data) return <div style={{ padding: 24, color: 'var(--gray-400)' }}>No data</div>;

  const { dates, students } = data;
  const totalPresent = students.reduce((a, s) => a + s.present_days, 0);
  const avgRate = students.length ? Math.round(students.reduce((a, s) => a + s.attendance_rate, 0) / students.length) : 0;

  return (
    <div>
      <div className="metrics-grid" style={{ gridTemplateColumns: 'repeat(4,1fr)', marginBottom: 20 }}>
        <div className="metric-card">
          <div className="metric-label">Students</div>
          <div className="metric-value">{students.length}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Period</div>
          <div className="metric-value">{period}<span style={{ fontSize: 14, color: 'var(--gray-400)' }}> days</span></div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Total Present Days</div>
          <div className="metric-value metric-pos">{totalPresent}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Avg Attendance Rate</div>
          <div className="metric-value" style={{ color: avgRate >= 70 ? 'var(--success)' : 'var(--danger)' }}>{avgRate}%</div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <span className="card-title">Daily Attendance Grid</span>
          <div style={{ display: 'flex', gap: 6 }}>
            {[7, 14, 30].map(d => (
              <button key={d} className={`btn btn-sm ${period === d ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setPeriod(d)}>{d === 7 ? 'Week' : d === 14 ? '2 Weeks' : 'Month'}</button>
            ))}
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ minWidth: dates.length * 40 + 250 }}>
            <thead>
              <tr>
                <th style={{ position: 'sticky', left: 0, background: '#fff', zIndex: 1, minWidth: 150 }}>Student</th>
                <th style={{ position: 'sticky', left: 150, background: '#fff', zIndex: 1, minWidth: 60 }}>Rate</th>
                {dates.map(d => {
                  const dt = new Date(d);
                  return <th key={d} style={{ textAlign: 'center', fontSize: 10, padding: '6px 2px', minWidth: 36 }}>
                    <div>{dt.toLocaleDateString('en-GB', { weekday: 'short' }).charAt(0)}</div>
                    <div>{dt.getDate()}</div>
                  </th>;
                })}
              </tr>
            </thead>
            <tbody>
              {students.map(s => (
                <tr key={s.user_id} onClick={() => showDetail(s)}
                  style={{ cursor: 'pointer', background: selectedStudent?.user_id === s.user_id ? 'var(--primary-light)' : 'transparent' }}>
                  <td style={{ position: 'sticky', left: 0, background: selectedStudent?.user_id === s.user_id ? 'var(--primary-light)' : '#fff', zIndex: 1, fontWeight: 500, fontSize: 12, color: selectedStudent?.user_id === s.user_id ? 'var(--primary)' : 'inherit' }}>
                    {s.name}
                  </td>
                  <td style={{ position: 'sticky', left: 150, background: selectedStudent?.user_id === s.user_id ? 'var(--primary-light)' : '#fff', zIndex: 1 }}>
                    <span style={{ fontSize: 11, fontWeight: 600, color: s.attendance_rate >= 70 ? 'var(--success)' : s.attendance_rate >= 40 ? '#f59e0b' : 'var(--danger)' }}>
                      {s.attendance_rate}%
                    </span>
                  </td>
                  {s.days.map(d => (
                    <td key={d.date} style={{ textAlign: 'center', padding: 2 }}>
                      <div title={d.present ? `${d.login_minutes}m login, ${d.course_minutes}m courses` : 'Absent'}
                        style={{
                          width: 28, height: 28, borderRadius: 4, margin: '0 auto',
                          background: d.present ? '#1a56db' : 'var(--gray-100)',
                          color: d.present ? '#fff' : 'var(--gray-300)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 10, fontWeight: 600,
                        }}>
                        {d.present ? '✓' : '·'}
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ padding: '10px 18px', borderTop: '1px solid var(--gray-100)', display: 'flex', gap: 16 }}>
          {[['#1a56db','Present (logged in)'],['var(--gray-100)','Absent']].map(([c,l]) => (
            <div key={l} style={{ display:'flex', alignItems:'center', gap:6, fontSize:11, color:'var(--gray-500)' }}>
              <div style={{ width:14, height:14, background:c, borderRadius:3 }} />{l}
            </div>
          ))}
        </div>
      </div>

      {/* Student Detail Panel */}
      {selectedStudent && (
        <div className="card">
          <div className="card-header">
            <span className="card-title">{selectedStudent.name} — Attendance History</span>
            <button className="btn btn-secondary btn-sm" onClick={() => { setSelectedStudent(null); setStudentDetail(null); }}>Close</button>
          </div>
          <div className="card-body">
            {detailLoading ? (
              <div className="loading-center"><div className="spinner" /></div>
            ) : (
              <div>
                {/* Summary stats */}
                <div className="metrics-grid" style={{ gridTemplateColumns: 'repeat(4,1fr)', marginBottom: 20 }}>
                  <div className="metric-card" style={{ padding: 12 }}>
                    <div className="metric-label" style={{ fontSize: 10 }}>Present Days</div>
                    <div className="metric-value" style={{ fontSize: 20 }}>{selectedStudent.present_days}<span style={{ fontSize: 12, color: 'var(--gray-400)' }}> / {selectedStudent.total_days}</span></div>
                  </div>
                  <div className="metric-card" style={{ padding: 12 }}>
                    <div className="metric-label" style={{ fontSize: 10 }}>Attendance Rate</div>
                    <div className="metric-value" style={{ fontSize: 20, color: selectedStudent.attendance_rate >= 70 ? 'var(--success)' : 'var(--danger)' }}>{selectedStudent.attendance_rate}%</div>
                  </div>
                  <div className="metric-card" style={{ padding: 12 }}>
                    <div className="metric-label" style={{ fontSize: 10 }}>Email</div>
                    <div style={{ fontSize: 12, color: 'var(--gray-500)', marginTop: 4 }}>{selectedStudent.email}</div>
                  </div>
                  <div className="metric-card" style={{ padding: 12 }}>
                    <div className="metric-label" style={{ fontSize: 10 }}>Streak</div>
                    <div className="metric-value" style={{ fontSize: 20 }}>
                      {(() => {
                        let streak = 0;
                        const days = [...selectedStudent.days].reverse();
                        for (const d of days) { if (d.present) streak++; else break; }
                        return streak;
                      })()}
                      <span style={{ fontSize: 12, color: 'var(--gray-400)' }}> days</span>
                    </div>
                  </div>
                </div>

                {/* Day-by-day detail */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--gray-700)', marginBottom: 10 }}>Daily Breakdown</div>
                    <div className="table-wrap">
                      <table>
                        <thead><tr><th>Date</th><th>Status</th><th>Login</th><th>Courses</th></tr></thead>
                        <tbody>
                          {[...selectedStudent.days].reverse().map(d => (
                            <tr key={d.date}>
                              <td style={{ fontSize: 11 }}>{new Date(d.date).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' })}</td>
                              <td><span className={`badge ${d.present ? 'badge-green' : 'badge-red'}`} style={{ fontSize: 10 }}>{d.present ? 'Present' : 'Absent'}</span></td>
                              <td style={{ fontSize: 11 }}>{d.login_minutes > 0 ? `${d.login_minutes}m` : '—'}</td>
                              <td style={{ fontSize: 11 }}>{d.course_minutes > 0 ? `${d.course_minutes}m` : '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div>
                    {/* Login sessions */}
                    {studentDetail?.login_sessions?.length > 0 && (
                      <div style={{ marginBottom: 16 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--gray-700)', marginBottom: 10 }}>Login Sessions</div>
                        <div className="table-wrap">
                          <table>
                            <thead><tr><th>Login</th><th>Logout</th><th>Duration</th><th>IP</th></tr></thead>
                            <tbody>
                              {studentDetail.login_sessions.slice(0, 20).map((ls, i) => (
                                <tr key={i}>
                                  <td style={{ fontSize: 11 }}>{ls.login_at ? new Date(ls.login_at).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                                  <td style={{ fontSize: 11 }}>{ls.logout_at ? new Date(ls.logout_at).toLocaleString('en-GB', { hour: '2-digit', minute: '2-digit' }) : <span className="badge badge-green" style={{ fontSize: 9 }}>Active</span>}</td>
                                  <td style={{ fontSize: 11, fontWeight: 600 }}>{ls.duration_minutes}m</td>
                                  <td style={{ fontSize: 10, color: 'var(--gray-400)' }}>{ls.ip_address || '—'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* Course time */}
                    {studentDetail?.course_times?.length > 0 && (
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--gray-700)', marginBottom: 10 }}>Course Time Breakdown</div>
                        {studentDetail.course_times.map((ct, i) => (
                          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', background: 'var(--gray-50)', borderRadius: 6, marginBottom: 6 }}>
                            <span style={{ fontSize: 12, fontWeight: 500 }}>{ct.course_title}</span>
                            <div style={{ textAlign: 'right' }}>
                              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--primary)' }}>{ct.total_hours}h</div>
                              <div style={{ fontSize: 10, color: 'var(--gray-400)' }}>{ct.view_count} views</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {!studentDetail?.login_sessions?.length && !studentDetail?.course_times?.length && (
                      <div style={{ textAlign: 'center', padding: 30, color: 'var(--gray-400)', fontSize: 13 }}>
                        No detailed activity data yet
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main component ───────────────────────────────────────────────
export default function AttendanceLog() {
  const { isAdmin } = useAuth();
  return isAdmin ? <AdminAttendance /> : <StudentAttendance />;
}
