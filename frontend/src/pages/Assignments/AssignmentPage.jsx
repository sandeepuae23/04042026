import React, { useEffect, useState } from 'react';
import { assignmentsAPI, uploadsAPI, enrollmentsAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import ConfirmModal from '../../components/ConfirmModal';

function SubmitModal({ assignment, onClose, onSave }) {
  const [form, setForm] = useState({ assignment_id: assignment.id, file_url: '', comments: '' });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { data } = await uploadsAPI.file(file);
      setForm(f => ({ ...f, file_url: data.url }));
    } catch {} finally { setUploading(false); }
  };

  const submit = async (e) => {
    e.preventDefault(); setSaving(true);
    try { await assignmentsAPI.submit(form); onSave(); }
    finally { setSaving(false); }
  };

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.45)', display:'flex',
                  alignItems:'center', justifyContent:'center', zIndex:1000 }}>
      <div className="card" style={{ width:'100%', maxWidth:500 }}>
        <div className="card-header">
          <span className="card-title">Submit: {assignment.title}</span>
          <button className="btn btn-secondary btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="card-body">
          {assignment.description && (
            <div style={{ fontSize:13, color:'var(--gray-600)', marginBottom:14, padding:'10px 12px',
                          background:'var(--gray-50)', borderRadius:6, border:'1px solid var(--gray-200)', lineHeight:1.5 }}>
              {assignment.description}
            </div>
          )}
          {assignment.file_url && (
            <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:14, padding:'10px 12px',
                          background:'var(--gray-50)', borderRadius:6, border:'1px solid var(--gray-200)' }}>
              <span style={{ fontSize:18 }}>
                {assignment.file_name?.endsWith('.pdf') ? '\uD83D\uDCC4' :
                 assignment.file_name?.match(/\.(ppt|pptx)$/i) ? '\uD83D\uDCCA' :
                 assignment.file_name?.match(/\.(png|jpg|jpeg|gif)$/i) ? '\uD83D\uDDBC\uFE0F' : '\uD83D\uDCCE'}
              </span>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:13, fontWeight:500 }}>{assignment.file_name || 'Assignment file'}</div>
                <div style={{ fontSize:11, color:'var(--gray-400)' }}>Instructor attachment</div>
              </div>
              <a href={assignment.file_url} target="_blank" rel="noreferrer"
                className="btn btn-secondary btn-sm" style={{ fontSize:11 }}>Download</a>
            </div>
          )}
          <form onSubmit={submit}>
            <div className="form-group">
              <label className="form-label">Upload File</label>
              <input type="file" className="form-control" onChange={handleFile} />
              {uploading && <div style={{ fontSize:12, color:'var(--primary)', marginTop:4 }}>Uploading...</div>}
              {form.file_url && <div style={{ fontSize:12, color:'var(--success)', marginTop:4 }}>File uploaded</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Comments</label>
              <textarea className="form-control" value={form.comments}
                onChange={e => setForm(f => ({...f, comments: e.target.value}))}
                placeholder="Any notes about your submission..." />
            </div>
            <div style={{ display:'flex', gap:8, justifyContent:'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving || uploading}>
                {saving ? 'Submitting...' : 'Submit Assignment'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function GradeModal({ submission, maxScore, onClose, onSave }) {
  const [form, setForm] = useState({ score: submission.score || 0, feedback: submission.feedback || '' });
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setSaving(true);
    try { await assignmentsAPI.grade(submission.id, form); onSave(); }
    finally { setSaving(false); }
  };

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.45)', display:'flex',
                  alignItems:'center', justifyContent:'center', zIndex:1000 }}>
      <div className="card" style={{ width:'100%', maxWidth:420 }}>
        <div className="card-header">
          <span className="card-title">Grade: {submission.student_name}</span>
          <button className="btn btn-secondary btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="card-body">
          {submission.file_url && (
            <div style={{ marginBottom:12 }}>
              <a href={submission.file_url} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                View Submitted File
              </a>
            </div>
          )}
          {submission.comments && (
            <div style={{ fontSize:13, color:'var(--gray-600)', marginBottom:16, padding:10, background:'var(--gray-50)', borderRadius:6 }}>
              {submission.comments}
            </div>
          )}
          <form onSubmit={submit}>
            <div className="form-group">
              <label className="form-label">Score (out of {maxScore})</label>
              <input type="number" className="form-control" min="0" max={maxScore} value={form.score}
                onChange={e => setForm(f => ({...f, score: Number(e.target.value)}))} />
            </div>
            <div className="form-group">
              <label className="form-label">Feedback</label>
              <textarea className="form-control" value={form.feedback}
                onChange={e => setForm(f => ({...f, feedback: e.target.value}))}
                placeholder="Feedback for the student..." />
            </div>
            <div style={{ display:'flex', gap:8, justifyContent:'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Grade'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function AssignmentModal({ assignment, onClose, onSave }) {
  const isEdit = !!assignment;
  const [courses, setCourses] = useState([]);
  const [form, setForm] = useState({
    course_id: assignment?.course_id || '',
    title: assignment?.title || '',
    description: assignment?.description || '',
    due_date: assignment?.due_date ? assignment.due_date.slice(0, 10) : '',
    max_score: assignment?.max_score ?? 100,
    file_url: assignment?.file_url || '',
    file_name: assignment?.file_name || '',
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    enrollmentsAPI.courses().then(r => setCourses(r.data)).catch(() => {});
  }, []);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { data } = await uploadsAPI.file(file);
      setForm(f => ({ ...f, file_url: data.url, file_name: file.name }));
    } catch {} finally { setUploading(false); }
  };

  const removeFile = () => {
    setForm(f => ({ ...f, file_url: '', file_name: '' }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        course_id: Number(form.course_id),
        max_score: Number(form.max_score),
        due_date: form.due_date || null,
        file_url: form.file_url || null,
        file_name: form.file_name || null,
      };
      if (isEdit) {
        await assignmentsAPI.update(assignment.id, payload);
      } else {
        await assignmentsAPI.create(payload);
      }
      onSave();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.45)', display:'flex',
                  alignItems:'center', justifyContent:'center', zIndex:1000 }}>
      <div className="card" style={{ width:'100%', maxWidth:520, maxHeight:'90vh', overflowY:'auto' }}>
        <div className="card-header">
          <span className="card-title">{isEdit ? 'Edit Assignment' : 'New Assignment'}</span>
          <button className="btn btn-secondary btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="card-body">
          <form onSubmit={submit}>
            <div className="form-group">
              <label className="form-label">Title</label>
              <input type="text" className="form-control" required value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                placeholder="Assignment title" />
            </div>
            <div className="form-group">
              <label className="form-label">Course</label>
              <select className="form-control" required value={form.course_id}
                onChange={e => setForm(f => ({ ...f, course_id: e.target.value }))}>
                <option value="">Select a course...</option>
                {courses.map(c => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-control" value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                placeholder="Assignment description..." rows={3} />
            </div>
            <div className="form-group">
              <label className="form-label">Attachment (instructions, rubric, etc.)</label>
              {form.file_url ? (
                <div style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 12px',
                              background:'var(--gray-50)', borderRadius:6, border:'1px solid var(--gray-200)' }}>
                  <span style={{ fontSize:18 }}>
                    {form.file_name?.endsWith('.pdf') ? '\uD83D\uDCC4' :
                     form.file_name?.match(/\.(ppt|pptx)$/i) ? '\uD83D\uDCCA' :
                     form.file_name?.match(/\.(png|jpg|jpeg|gif)$/i) ? '\uD83D\uDDBC\uFE0F' : '\uD83D\uDCCE'}
                  </span>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontSize:13, fontWeight:500, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                      {form.file_name || 'Uploaded file'}
                    </div>
                    <div style={{ fontSize:11, color:'var(--success)' }}>File attached</div>
                  </div>
                  <a href={form.file_url} target="_blank" rel="noreferrer"
                    className="btn btn-secondary btn-sm" style={{ fontSize:11, padding:'3px 8px' }}>View</a>
                  <button type="button" className="btn btn-secondary btn-sm"
                    style={{ fontSize:11, padding:'3px 8px', color:'var(--danger)' }}
                    onClick={removeFile}>Remove</button>
                </div>
              ) : (
                <div>
                  <input type="file" className="form-control" onChange={handleFile}
                    accept=".pdf,.ppt,.pptx,.png,.jpg,.jpeg,.gif" />
                  {uploading && <div style={{ fontSize:12, color:'var(--primary)', marginTop:4 }}>Uploading...</div>}
                </div>
              )}
            </div>
            <div style={{ display:'flex', gap:12 }}>
              <div className="form-group" style={{ flex:1 }}>
                <label className="form-label">Due Date</label>
                <input type="date" className="form-control" value={form.due_date}
                  onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
              </div>
              <div className="form-group" style={{ flex:1 }}>
                <label className="form-label">Max Score</label>
                <input type="number" className="form-control" min="1" value={form.max_score}
                  onChange={e => setForm(f => ({ ...f, max_score: e.target.value }))} />
              </div>
            </div>
            <div style={{ display:'flex', gap:8, justifyContent:'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving || uploading}>
                {saving ? 'Saving...' : (isEdit ? 'Update Assignment' : 'Create Assignment')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function AssignmentPage() {
  const { isAdmin, isInstructor } = useAuth();
  const canGrade = isAdmin || isInstructor;
  const [assignments, setAssignments] = useState([]);
  const [mySubmissions, setMySubmissions] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [selectedAid, setSelectedAid] = useState(null);
  const [submitModal, setSubmitModal] = useState(null);
  const [gradeModal, setGradeModal] = useState(null);
  const [assignmentModal, setAssignmentModal] = useState(false);
  const [editAssignment, setEditAssignment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirmModal, setConfirmModal] = useState(null);

  const load = () =>
    Promise.all([
      assignmentsAPI.all(),
      canGrade ? Promise.resolve({ data: [] }) : assignmentsAPI.mySubmissions(),
    ]).then(([a, s]) => {
      setAssignments(a.data);
      setMySubmissions(s.data);
    }).finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const viewSubmissions = async (aid) => {
    setSelectedAid(aid);
    const { data } = await assignmentsAPI.submissions(aid);
    setSubmissions(data);
  };

  const handleDelete = (id) => {
    setConfirmModal({
      title: 'Delete Assignment',
      message: 'Are you sure you want to delete this assignment? This action cannot be undone.',
      confirmText: 'Delete',
      onConfirm: async () => {
        setConfirmModal(null);
        await assignmentsAPI.delete(id);
        if (selectedAid === id) {
          setSelectedAid(null);
          setSubmissions([]);
        }
        load();
      },
    });
  };

  if (loading) return <div className="loading-center"><div className="spinner"/></div>;

  const subMap = {};
  mySubmissions.forEach(s => { subMap[s.assignment_id] = s; });

  return (
    <div>
      <div className="card" style={{ marginBottom:20 }}>
        <div className="card-header">
          <span className="card-title">Assignments ({assignments.length})</span>
          {canGrade && (
            <button className="btn btn-primary btn-sm"
              onClick={() => { setEditAssignment(null); setAssignmentModal(true); }}>
              + New Assignment
            </button>
          )}
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Title</th><th>Course</th><th>Due Date</th><th>Max Score</th>
                <th>Attachment</th>
                {!canGrade && <th>My Submission</th>}
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {assignments.length === 0 && (
                <tr><td colSpan={canGrade ? 6 : 7} style={{ textAlign:'center', color:'var(--gray-400)', padding:24 }}>No assignments.</td></tr>
              )}
              {assignments.map(a => {
                const sub = subMap[a.id];
                const overdue = a.due_date && new Date(a.due_date) < new Date();
                return (
                  <tr key={a.id}>
                    <td style={{ fontWeight:500 }}>{a.title}</td>
                    <td style={{ fontSize:12, color:'var(--gray-400)' }}>{a.course_title}</td>
                    <td>
                      {a.due_date ? (
                        <span style={{ color: overdue ? 'var(--danger)' : 'var(--gray-600)', fontSize:12 }}>
                          {new Date(a.due_date).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})}
                          {overdue && ' (overdue)'}
                        </span>
                      ) : <span style={{ color:'var(--gray-400)', fontSize:12 }}>No deadline</span>}
                    </td>
                    <td>{a.max_score}</td>
                    <td>
                      {a.file_url ? (
                        <a href={a.file_url} target="_blank" rel="noreferrer"
                          style={{ display:'inline-flex', alignItems:'center', gap:4, fontSize:12,
                                   color:'var(--primary)', textDecoration:'none' }}>
                          <span>{a.file_name?.endsWith('.pdf') ? '\uD83D\uDCC4' :
                                 a.file_name?.match(/\.(ppt|pptx)$/i) ? '\uD83D\uDCCA' :
                                 a.file_name?.match(/\.(png|jpg|jpeg|gif)$/i) ? '\uD83D\uDDBC\uFE0F' : '\uD83D\uDCCE'}</span>
                          <span style={{ maxWidth:120, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                            {a.file_name || 'View file'}
                          </span>
                        </a>
                      ) : <span style={{ color:'var(--gray-300)', fontSize:12 }}>—</span>}
                    </td>
                    {!canGrade && (
                      <td>
                        {sub ? (
                          sub.graded
                            ? <span className={`badge ${sub.score >= a.max_score * 0.6 ? 'badge-green' : 'badge-red'}`}>{sub.score}/{a.max_score}</span>
                            : <span className="badge badge-yellow">Submitted</span>
                        ) : <span className="badge badge-gray">Not submitted</span>}
                      </td>
                    )}
                    <td>
                      {canGrade ? (
                        <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
                          <button className="btn btn-secondary btn-sm" onClick={() => viewSubmissions(a.id)}>
                            View Submissions
                          </button>
                          <button className="btn btn-secondary btn-sm"
                            onClick={() => { setEditAssignment(a); setAssignmentModal(true); }}>
                            Edit
                          </button>
                          <button className="btn btn-secondary btn-sm" style={{ color:'var(--danger)' }}
                            onClick={() => handleDelete(a.id)}>
                            Delete
                          </button>
                        </div>
                      ) : (
                        <button className="btn btn-primary btn-sm" onClick={() => setSubmitModal(a)}
                          disabled={sub?.graded}>
                          {sub ? 'Resubmit' : 'Submit'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Submissions panel for admin/instructor */}
      {canGrade && selectedAid && (
        <div className="card">
          <div className="card-header">
            <span className="card-title">
              Submissions for: {assignments.find(a => a.id === selectedAid)?.title}
            </span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Student</th><th>Submitted</th><th>File</th><th>Score</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {submissions.length === 0 && (
                  <tr><td colSpan={6} style={{ textAlign:'center', color:'var(--gray-400)', padding:24 }}>No submissions yet.</td></tr>
                )}
                {submissions.map(s => (
                  <tr key={s.id}>
                    <td style={{ fontWeight:500 }}>{s.student_name}</td>
                    <td style={{ fontSize:12 }}>{new Date(s.submitted_at).toLocaleString('en-GB',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}</td>
                    <td>{s.file_url ? <a href={s.file_url} target="_blank" rel="noreferrer" style={{ fontSize:12 }}>View file</a> : '—'}</td>
                    <td>{s.graded ? `${s.score}/${assignments.find(a=>a.id===selectedAid)?.max_score}` : '—'}</td>
                    <td><span className={`badge ${s.graded ? 'badge-green' : 'badge-yellow'}`}>{s.graded ? 'Graded' : 'Pending'}</span></td>
                    <td>
                      <button className="btn btn-primary btn-sm"
                        onClick={() => setGradeModal(s)}>
                        {s.graded ? 'Edit Grade' : 'Grade'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {submitModal && (
        <SubmitModal assignment={submitModal}
          onClose={() => setSubmitModal(null)}
          onSave={() => { setSubmitModal(null); load(); }} />
      )}
      {gradeModal && (
        <GradeModal submission={gradeModal}
          maxScore={assignments.find(a => a.id === selectedAid)?.max_score || 100}
          onClose={() => setGradeModal(null)}
          onSave={() => { setGradeModal(null); viewSubmissions(selectedAid); }} />
      )}
      {assignmentModal && (
        <AssignmentModal
          assignment={editAssignment}
          onClose={() => { setAssignmentModal(false); setEditAssignment(null); }}
          onSave={() => { setAssignmentModal(false); setEditAssignment(null); load(); }} />
      )}
      {confirmModal && <ConfirmModal {...confirmModal} onCancel={() => setConfirmModal(null)} danger />}
    </div>
  );
}
