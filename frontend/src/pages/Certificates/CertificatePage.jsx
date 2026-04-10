import React, { useEffect, useState } from 'react';
import { certificatesAPI } from '../../api';

export default function CertificatePage() {
  const [courses, setCourses] = useState([]);
  const [cert, setCert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(null);

  useEffect(() => {
    certificatesAPI.eligible()
      .then(r => setCourses(r.data))
      .finally(() => setLoading(false));
  }, []);

  const generate = async (courseId) => {
    setGenerating(courseId);
    try {
      const { data } = await certificatesAPI.generate(courseId);
      setCert(data);
    } catch (e) {
      alert(e.response?.data?.detail || 'Certificate generation failed');
    } finally { setGenerating(null); }
  };

  const printCert = () => {
    const w = window.open('', '_blank');
    w.document.write(`
      <html><head><title>Certificate - ${cert.course_title}</title>
      <style>
        body { font-family: Georgia, serif; text-align: center; padding: 60px; }
        .cert { border: 8px double #1a56db; padding: 60px; max-width: 700px; margin: auto; }
        .cert h1 { color: #1a56db; font-size: 32px; margin-bottom: 10px; }
        .cert h2 { font-size: 24px; color: #333; margin: 30px 0 10px; }
        .cert .name { font-size: 28px; color: #1a56db; font-style: italic; margin: 20px 0; }
        .cert .details { font-size: 14px; color: #666; margin-top: 30px; }
        .cert .id { font-size: 11px; color: #999; margin-top: 20px; }
        @media print { body { padding: 0; } }
      </style></head><body>
      <div class="cert">
        <h1>Certificate of Completion</h1>
        <p>This is to certify that</p>
        <div class="name">${cert.student_name}</div>
        <p>has successfully completed the course</p>
        <h2>${cert.course_title}</h2>
        <div class="details">
          <p>Attendance Rate: ${cert.attendance_rate} · Sessions: ${cert.sessions_completed}</p>
          <p>Date of Completion: ${cert.completion_date}</p>
          <p>Issued by: ${cert.issued_by}</p>
        </div>
        <div class="id">Certificate ID: ${cert.certificate_id}</div>
      </div>
      <script>window.print();</script>
      </body></html>
    `);
  };

  if (loading) return <div className="loading-center"><div className="spinner"/></div>;

  if (cert) return (
    <div>
      <button className="btn btn-secondary btn-sm" style={{ marginBottom:16 }}
        onClick={() => setCert(null)}>← Back</button>
      <div className="card">
        <div className="card-body" style={{ textAlign:'center', padding:40 }}>
          <div style={{ fontSize:48, marginBottom:16 }}>🎓</div>
          <h2 style={{ fontSize:22, fontWeight:700, color:'var(--primary)', marginBottom:8 }}>
            Certificate of Completion
          </h2>
          <p style={{ fontSize:14, color:'var(--gray-500)', marginBottom:4 }}>Awarded to</p>
          <h3 style={{ fontSize:20, fontWeight:600, marginBottom:16 }}>{cert.student_name}</h3>
          <p style={{ fontSize:14, color:'var(--gray-500)' }}>for completing</p>
          <h3 style={{ fontSize:18, fontWeight:600, color:'var(--primary)', margin:'8px 0 24px' }}>
            {cert.course_title}
          </h3>
          <div style={{ display:'flex', justifyContent:'center', gap:24, marginBottom:24, flexWrap:'wrap' }}>
            <div><span style={{ fontSize:12, color:'var(--gray-400)' }}>Attendance</span>
              <div style={{ fontSize:15, fontWeight:600 }}>{cert.attendance_rate}</div></div>
            <div><span style={{ fontSize:12, color:'var(--gray-400)' }}>Sessions</span>
              <div style={{ fontSize:15, fontWeight:600 }}>{cert.sessions_completed}</div></div>
            <div><span style={{ fontSize:12, color:'var(--gray-400)' }}>Date</span>
              <div style={{ fontSize:15, fontWeight:600 }}>{cert.completion_date}</div></div>
          </div>
          <p style={{ fontSize:11, color:'var(--gray-400)', marginBottom:20 }}>
            Certificate ID: {cert.certificate_id}
          </p>
          <button className="btn btn-primary" onClick={printCert}>Print Certificate</button>
        </div>
      </div>
    </div>
  );

  const eligible = courses.filter(c => c.is_eligible);
  const inProgress = courses.filter(c => !c.is_eligible);

  return (
    <div>
      <div className="metrics-grid" style={{ gridTemplateColumns:'repeat(3,1fr)', marginBottom:20 }}>
        <div className="metric-card">
          <div className="metric-label">Total Courses</div>
          <div className="metric-value">{courses.length}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Eligible</div>
          <div className="metric-value metric-pos">{eligible.length}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">In Progress</div>
          <div className="metric-value">{inProgress.length}</div>
        </div>
      </div>

      {eligible.length > 0 && (
        <div className="card" style={{ marginBottom:20 }}>
          <div className="card-header">
            <span className="card-title">Ready for Certificate</span>
          </div>
          <div className="card-body">
            {eligible.map(c => (
              <div key={c.course_id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center',
                                               padding:'14px', background:'var(--success-light)', borderRadius:8,
                                               marginBottom:10, border:'1px solid #6ee7b7' }}>
                <div>
                  <div style={{ fontSize:14, fontWeight:600, color:'var(--success)' }}>{c.course_title}</div>
                  <div style={{ fontSize:12, color:'var(--gray-500)', marginTop:4 }}>
                    Attendance: {c.attendance_pct}% · Sessions: {c.sessions_attended}/{c.total_sessions}
                    {c.passed_test && ` · Test: ${c.best_score}%`}
                  </div>
                </div>
                <button className="btn btn-primary btn-sm"
                  disabled={generating === c.course_id}
                  onClick={() => generate(c.course_id)}>
                  {generating === c.course_id ? 'Generating...' : 'Get Certificate'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header"><span className="card-title">Course Progress</span></div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Course</th><th>Attendance</th><th>Sessions</th><th>Test Passed</th><th>Status</th></tr>
            </thead>
            <tbody>
              {courses.length === 0 && (
                <tr><td colSpan={5} style={{ textAlign:'center', color:'var(--gray-400)', padding:24 }}>
                  Enroll in courses to track certificate progress.</td></tr>
              )}
              {courses.map(c => (
                <tr key={c.course_id}>
                  <td style={{ fontWeight:500 }}>{c.course_title}</td>
                  <td>
                    <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                      <div className="progress-wrap" style={{ flex:1 }}>
                        <div className="progress-bar" style={{
                          width:`${c.attendance_pct}%`,
                          background: c.attendance_pct >= 70 ? 'var(--success)' : 'var(--danger)'
                        }}/>
                      </div>
                      <span style={{ fontSize:12, fontWeight:600 }}>{c.attendance_pct}%</span>
                    </div>
                  </td>
                  <td>{c.sessions_attended}/{c.total_sessions}</td>
                  <td>
                    {c.passed_test
                      ? <span className="badge badge-green">{c.best_score}%</span>
                      : <span className="badge badge-gray">Not yet</span>}
                  </td>
                  <td>
                    {c.is_eligible
                      ? <span className="badge badge-green">Eligible</span>
                      : <span className="badge badge-yellow">In Progress</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
