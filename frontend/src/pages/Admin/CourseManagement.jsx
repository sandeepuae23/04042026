import React, { useEffect, useState, useRef } from 'react';
import { adminCoursesAPI, lessonsAPI, uploadsAPI, courseImportAPI, aiAPI } from '../../api';
import ConfirmModal from '../../components/ConfirmModal';

function CourseModal({ course, onClose, onSave }) {
  const [form, setForm] = useState(course || {
    title: '', description: '', is_active: true, category: '',
    tags: '', learning_outcomes: [], requirements: [],
    total_hours: 0, total_articles: 0, total_exercises: 0, total_resources: 0,
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [docxPreview, setDocxPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [docxFile, setDocxFile] = useState(null);
  const [newOutcome, setNewOutcome] = useState('');
  const [newReq, setNewReq] = useState('');
  const [generating, setGenerating] = useState(false);
  const docxRef = useRef(null);

  const handleDocUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDocxFile(file);
    setUploading(true); setErr('');
    try {
      // Send to LLM for intelligent parsing
      const { data } = await aiAPI.parseDocument(file);
      setDocxPreview(data);
      setForm(f => ({
        ...f,
        title: data.title || f.title || file.name.replace(/\.\w+$/, ''),
        description: data.description || f.description,
        category: data.category || f.category,
        tags: (data.tags || []).join(', ') || f.tags,
        learning_outcomes: data.learning_outcomes || f.learning_outcomes,
        requirements: data.requirements || f.requirements,
        total_hours: data.total_hours || f.total_hours,
        total_articles: data.total_articles || f.total_articles,
        total_exercises: data.total_exercises || f.total_exercises,
        total_resources: data.total_resources || f.total_resources,
      }));
    } catch (e) {
      setErr(e.response?.data?.detail || 'Failed to parse document. Try a different file or fill in manually.');
    } finally { setUploading(false); }
  };

  const generateWithAI = async () => {
    setGenerating(true); setErr('');
    try {
      const lessonTitles = docxPreview ? docxPreview.parsed.flat_lessons.map(l => l.title) : [];
      const { data } = await aiAPI.generateCourseMeta({
        title: form.title, description: form.description, lessons: lessonTitles,
      });
      setForm(f => ({
        ...f,
        learning_outcomes: data.learning_outcomes || f.learning_outcomes,
        requirements: data.requirements || f.requirements,
        tags: (data.tags || []).join(', ') || f.tags,
        category: data.category || f.category,
        total_hours: data.total_hours || f.total_hours,
        total_articles: data.total_articles || f.total_articles,
        total_exercises: data.total_exercises || f.total_exercises,
        total_resources: data.total_resources || f.total_resources,
      }));
    } catch (e) {
      setErr(e.response?.data?.detail || 'AI generation failed. You can fill in manually.');
    } finally { setGenerating(false); }
  };

  const addOutcome = () => {
    if (!newOutcome.trim()) return;
    setForm(f => ({ ...f, learning_outcomes: [...(f.learning_outcomes || []), newOutcome.trim()] }));
    setNewOutcome('');
  };
  const removeOutcome = (i) => setForm(f => ({ ...f, learning_outcomes: f.learning_outcomes.filter((_, idx) => idx !== i) }));

  const addReq = () => {
    if (!newReq.trim()) return;
    setForm(f => ({ ...f, requirements: [...(f.requirements || []), newReq.trim()] }));
    setNewReq('');
  };
  const removeReq = (i) => setForm(f => ({ ...f, requirements: f.requirements.filter((_, idx) => idx !== i) }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true); setErr('');
    try {
      let courseId;
      if (course?.id) {
        await adminCoursesAPI.update(course.id, form);
        courseId = course.id;
      } else {
        const { data } = await adminCoursesAPI.create(form);
        courseId = data.id;
      }
      // If AI-parsed document has sections/lessons, create them
      if (docxPreview?.sections && courseId && !course?.id) {
        try {
          for (const section of docxPreview.sections) {
            for (const lesson of (section.lessons || [])) {
              await lessonsAPI.create({
                course_id: courseId,
                title: lesson.title,
                description: lesson.description || '',
                content_type: lesson.content_type || 'article',
                duration_min: lesson.duration_min || 5,
                sort_order: lesson.sort_order || 0,
              });
            }
          }
        } catch {}
      }
      onSave();
    } catch (e) {
      setErr(e.response?.data?.detail || 'Save failed');
    } finally { setSaving(false); }
  };

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.45)', display:'flex',
                  alignItems:'center', justifyContent:'center', zIndex:1000 }}>
      <div className="card" style={{ width:'100%', maxWidth:640, maxHeight:'90vh', overflowY:'auto' }}>
        <div className="card-header">
          <span className="card-title">{course?.id ? 'Edit Course' : 'New Course'}</span>
          <button className="btn btn-secondary btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="card-body">
          {err && <div className="alert alert-error">{err}</div>}

          {/* DOCX Upload (only for new courses) */}
          {!course?.id && (
            <div className="form-group">
              <label className="form-label">Upload Course Content (any document)</label>
              <input ref={docxRef} type="file" accept=".docx,.doc,.txt,.md,.pdf" style={{ display:'none' }} onChange={handleDocUpload} />
              <div style={{ border:'2px dashed var(--gray-300)', borderRadius:10, padding:20,
                            textAlign:'center', cursor:'pointer', background:'var(--gray-50)' }}
                onClick={() => docxRef.current?.click()}>
                {uploading ? (
                  <div>
                    <div className="spinner" style={{ margin:'0 auto 8px', width:24, height:24 }}></div>
                    <div style={{ color:'var(--primary)', fontSize:13 }}>🤖 AI is analyzing your document...</div>
                    <div style={{ fontSize:11, color:'var(--gray-400)', marginTop:4 }}>Generating course structure, lessons, outcomes & tags</div>
                  </div>
                ) : docxPreview ? (
                  <div>
                    <div style={{ fontSize:13, fontWeight:600, color:'var(--success)' }}>
                      ✓ {docxPreview._filename} — {(docxPreview.sections || []).reduce((a, s) => a + (s.lessons?.length || 0), 0)} lessons generated by AI
                    </div>
                    <div style={{ fontSize:11, color:'var(--gray-400)', marginTop:4 }}>
                      All fields auto-filled. Review & edit below, then save. Click to upload a different file.
                    </div>
                  </div>
                ) : (
                  <div>
                    <div style={{ fontSize:24, marginBottom:6 }}>📄</div>
                    <div style={{ fontSize:13, fontWeight:500, color:'var(--gray-600)' }}>
                      Click to upload any document (.docx, .txt, .md, .pdf)
                    </div>
                    <div style={{ fontSize:11, color:'var(--gray-400)', marginTop:2 }}>
                      AI will analyze and auto-generate: title, description, sections, lessons, outcomes, tags & more
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* AI Auto-fill button */}
          {form.title && (
            <div style={{ marginBottom: 16 }}>
              <button type="button" className="btn btn-primary" disabled={generating || !form.title}
                onClick={generateWithAI}
                style={{ width:'100%', justifyContent:'center', background:'linear-gradient(135deg, #7c3aed, #6d28d9)', padding:'10px' }}>
                {generating ? '🤖 AI is generating course metadata...' : '🤖 Auto-fill with AI (Learning Outcomes, Tags, Features)'}
              </button>
            </div>
          )}

          <form onSubmit={submit}>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Course Title *</label>
                <input className="form-control" required value={form.title}
                  onChange={e => setForm(f => ({...f, title: e.target.value}))}
                  placeholder="e.g. Python Fundamentals" />
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <input className="form-control" value={form.category || ''}
                  onChange={e => setForm(f => ({...f, category: e.target.value}))}
                  placeholder="e.g. Programming" />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-control" rows={3} value={form.description || ''}
                onChange={e => setForm(f => ({...f, description: e.target.value}))}
                placeholder="Course overview — what will students learn?" />
            </div>

            <div className="form-group">
              <label className="form-label">Tags (comma-separated)</label>
              <input className="form-control" value={form.tags || ''}
                onChange={e => setForm(f => ({...f, tags: e.target.value}))}
                placeholder="e.g. AI, Python, Data Science" />
            </div>

            {/* What you'll learn */}
            <div className="form-group">
              <label className="form-label">What you'll learn</label>
              {(form.learning_outcomes || []).map((o, i) => (
                <div key={i} style={{ display:'flex', gap:6, alignItems:'center', marginBottom:4 }}>
                  <span style={{ color:'var(--success)', fontSize:14 }}>✓</span>
                  <span style={{ flex:1, fontSize:12 }}>{o}</span>
                  <button type="button" style={{ background:'none', border:'none', color:'var(--danger)', cursor:'pointer', fontSize:12 }}
                    onClick={() => removeOutcome(i)}>✕</button>
                </div>
              ))}
              <div style={{ display:'flex', gap:6 }}>
                <input className="form-control" style={{ flex:1 }} value={newOutcome}
                  onChange={e => setNewOutcome(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addOutcome(); } }}
                  placeholder="Add learning outcome..." />
                <button type="button" className="btn btn-secondary btn-sm" onClick={addOutcome}>Add</button>
              </div>
            </div>

            {/* Requirements */}
            <div className="form-group">
              <label className="form-label">Requirements</label>
              {(form.requirements || []).map((r, i) => (
                <div key={i} style={{ display:'flex', gap:6, alignItems:'center', marginBottom:4 }}>
                  <span style={{ fontSize:10 }}>●</span>
                  <span style={{ flex:1, fontSize:12 }}>{r}</span>
                  <button type="button" style={{ background:'none', border:'none', color:'var(--danger)', cursor:'pointer', fontSize:12 }}
                    onClick={() => removeReq(i)}>✕</button>
                </div>
              ))}
              <div style={{ display:'flex', gap:6 }}>
                <input className="form-control" style={{ flex:1 }} value={newReq}
                  onChange={e => setNewReq(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addReq(); } }}
                  placeholder="Add requirement..." />
                <button type="button" className="btn btn-secondary btn-sm" onClick={addReq}>Add</button>
              </div>
            </div>

            {/* Course includes */}
            <div className="form-group">
              <label className="form-label">This course includes</label>
              <div className="grid-2">
                <div style={{ display:'flex', gap:8, alignItems:'center', marginBottom:8 }}>
                  <span>🎥</span>
                  <input type="number" className="form-control" style={{ width:70 }} min="0" step="0.5"
                    value={form.total_hours || 0}
                    onChange={e => setForm(f => ({...f, total_hours: Number(e.target.value)}))} />
                  <span style={{ fontSize:12, color:'var(--gray-500)' }}>hours video</span>
                </div>
                <div style={{ display:'flex', gap:8, alignItems:'center', marginBottom:8 }}>
                  <span>📄</span>
                  <input type="number" className="form-control" style={{ width:70 }} min="0"
                    value={form.total_articles || 0}
                    onChange={e => setForm(f => ({...f, total_articles: Number(e.target.value)}))} />
                  <span style={{ fontSize:12, color:'var(--gray-500)' }}>articles</span>
                </div>
                <div style={{ display:'flex', gap:8, alignItems:'center', marginBottom:8 }}>
                  <span>💻</span>
                  <input type="number" className="form-control" style={{ width:70 }} min="0"
                    value={form.total_exercises || 0}
                    onChange={e => setForm(f => ({...f, total_exercises: Number(e.target.value)}))} />
                  <span style={{ fontSize:12, color:'var(--gray-500)' }}>exercises</span>
                </div>
                <div style={{ display:'flex', gap:8, alignItems:'center', marginBottom:8 }}>
                  <span>📁</span>
                  <input type="number" className="form-control" style={{ width:70 }} min="0"
                    value={form.total_resources || 0}
                    onChange={e => setForm(f => ({...f, total_resources: Number(e.target.value)}))} />
                  <span style={{ fontSize:12, color:'var(--gray-500)' }}>resources</span>
                </div>
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-control" value={form.is_active ? 'active' : 'inactive'}
                  onChange={e => setForm(f => ({...f, is_active: e.target.value === 'active'}))}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Certificate</label>
                <select className="form-control" value={form.has_certificate !== false ? 'yes' : 'no'}
                  onChange={e => setForm(f => ({...f, has_certificate: e.target.value === 'yes'}))}>
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                </select>
              </div>
            </div>

            {/* AI-generated lessons preview */}
            {docxPreview?.sections && (
              <div style={{ marginBottom:16, maxHeight:220, overflowY:'auto', border:'1px solid var(--gray-200)', borderRadius:8 }}>
                <div style={{ padding:'8px 12px', background:'var(--gray-50)', borderBottom:'1px solid var(--gray-200)', fontSize:11, fontWeight:600, color:'var(--gray-500)' }}>
                  AI-Generated Course Structure ({(docxPreview.sections || []).reduce((a, s) => a + (s.lessons?.length || 0), 0)} lessons in {docxPreview.sections.length} sections)
                </div>
                {docxPreview.sections.map((s, si) => (
                  <div key={si}>
                    <div style={{ padding:'6px 12px', background:'var(--primary-light)', borderBottom:'1px solid var(--gray-100)', fontSize:12, fontWeight:600, color:'var(--primary)' }}>
                      {s.title}
                    </div>
                    {(s.lessons || []).map((l, li) => (
                      <div key={li} style={{ padding:'5px 12px 5px 24px', borderBottom:'1px solid var(--gray-100)', fontSize:11, display:'flex', gap:6, alignItems:'center', color:'var(--gray-600)' }}>
                        <span style={{ fontSize:9 }}>●</span>
                        <span style={{ flex:1 }}>{l.title}</span>
                        {l.duration_min && <span style={{ fontSize:10, color:'var(--gray-400)' }}>{l.duration_min}m</span>}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}

            <div style={{ display:'flex', gap:8, justifyContent:'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving || uploading}>
                {saving ? 'Saving...' : course?.id ? 'Update Course' : docxPreview ? 'Create Course + AI Lessons' : 'Create Course'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function LessonModal({ lesson, courseId, onClose, onSave }) {
  const [form, setForm] = useState(lesson || {
    course_id: courseId,
    title: '', description: '', video_url: '', content_type: 'video',
    duration_min: 10, sort_order: 0, is_free: false,
    attachment_url: '', attachment_name: '',
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
  const [err, setErr] = useState('');
  const fileRef = useRef(null);
  const attachRef = useRef(null);

  const apiBase = process.env.REACT_APP_API_URL || 'http://192.168.1.179:8000';

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadPct(0);
    setErr('');
    try {
      const { data } = await uploadsAPI.video(file);
      setForm(f => ({ ...f, video_url: data.url }));
      setUploadPct(100);
    } catch (e) {
      setErr(e.response?.data?.detail || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleAttachmentUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAttachment(true);
    setErr('');
    try {
      const { data } = await uploadsAPI.file(file);
      setForm(f => ({ ...f, attachment_url: data.url, attachment_name: file.name }));
    } catch (e) {
      setErr(e.response?.data?.detail || 'Attachment upload failed');
    } finally {
      setUploadingAttachment(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true); setErr('');
    try {
      if (lesson?.id) {
        await lessonsAPI.update(lesson.id, form);
      } else {
        await lessonsAPI.create({ ...form, course_id: courseId });
      }
      onSave();
    } catch (e) {
      setErr(e.response?.data?.detail || 'Save failed');
    } finally { setSaving(false); }
  };

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.45)', display:'flex',
                  alignItems:'center', justifyContent:'center', zIndex:1000 }}>
      <div className="card" style={{ width:'100%', maxWidth:580, maxHeight:'90vh', overflowY:'auto' }}>
        <div className="card-header">
          <span className="card-title">{lesson?.id ? 'Edit Lesson' : 'Add Lesson'}</span>
          <button className="btn btn-secondary btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="card-body">
          {err && <div className="alert alert-error">{err}</div>}
          <form onSubmit={submit}>
            <div className="form-group">
              <label className="form-label">Lesson Title</label>
              <input className="form-control" required value={form.title}
                onChange={e => setForm(f => ({...f, title: e.target.value}))}
                placeholder="e.g. Introduction to Python" />
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Content Type</label>
                <select className="form-control" value={form.content_type}
                  onChange={e => setForm(f => ({...f, content_type: e.target.value}))}>
                  <option value="video">Video</option>
                  <option value="article">Article / Text</option>
                  <option value="pdf">PDF Document</option>
                  <option value="slides">Slides (PPT)</option>
                  <option value="quiz">Quiz</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Duration (minutes)</label>
                <input type="number" className="form-control" min="1" value={form.duration_min}
                  onChange={e => setForm(f => ({...f, duration_min: Number(e.target.value)}))} />
              </div>
            </div>

            <div className="form-group">
                <label className="form-label">Video</label>
                <div style={{ display:'flex', gap:8, marginBottom:8 }}>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="video/*"
                    style={{ display:'none' }}
                    onChange={handleUpload}
                  />
                  <button type="button" className="btn btn-secondary"
                    disabled={uploading}
                    onClick={() => fileRef.current?.click()}>
                    {uploading ? `Uploading... ${uploadPct}%` : 'Upload Video'}
                  </button>
                  <span style={{ fontSize:12, color:'var(--gray-400)', alignSelf:'center' }}>
                    or paste URL below
                  </span>
                </div>
                {uploading && (
                  <div className="progress-wrap" style={{ height:4, marginBottom:8 }}>
                    <div className="progress-bar" style={{ width:`${uploadPct}%` }}/>
                  </div>
                )}
                <input className="form-control" value={form.video_url || ''}
                  onChange={e => setForm(f => ({...f, video_url: e.target.value}))}
                  placeholder="https://example.com/video.mp4" />
                {form.video_url && (
                  <div style={{ marginTop:8, borderRadius:8, overflow:'hidden', background:'#000' }}>
                    <video src={form.video_url.startsWith('/') ? `${apiBase}${form.video_url}` : form.video_url} controls style={{ width:'100%', maxHeight:200 }} />
                  </div>
                )}
                {form.video_url && (
                  <div style={{ fontSize:11, color:'var(--gray-400)', marginTop:4, wordBreak:'break-all' }}>
                    Path: {form.video_url}
                  </div>
                )}
              </div>

            {/* Attachment upload */}
            <div className="form-group">
              <label className="form-label">Attachment (PDF, images, etc.)</label>
              <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                <input ref={attachRef} type="file" accept=".pdf,.png,.jpg,.jpeg,.gif,.mp4,.webm,.ogg,.mov,.avi"
                  style={{ display:'none' }} onChange={handleAttachmentUpload} />
                <button type="button" className="btn btn-secondary"
                  disabled={uploadingAttachment}
                  onClick={() => attachRef.current?.click()}>
                  {uploadingAttachment ? 'Uploading...' : 'Upload File'}
                </button>
                {form.attachment_name && (
                  <span style={{ fontSize:12, color:'var(--gray-600)' }}>
                    📎 {form.attachment_name}
                  </span>
                )}
              </div>
              {form.attachment_url && (
                <div style={{ fontSize:11, color:'var(--gray-400)', marginTop:4, wordBreak:'break-all' }}>
                  Path: {form.attachment_url}
                </div>
              )}
              {form.attachment_url && (
                <button type="button" style={{ fontSize:11, color:'var(--danger)', background:'none', border:'none', cursor:'pointer', marginTop:4, padding:0 }}
                  onClick={() => setForm(f => ({ ...f, attachment_url: '', attachment_name: '' }))}>
                  Remove attachment
                </button>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-control" value={form.description || ''}
                onChange={e => setForm(f => ({...f, description: e.target.value}))}
                placeholder="What will students learn in this lesson?" />
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Sort Order</label>
                <input type="number" className="form-control" min="0" value={form.sort_order}
                  onChange={e => setForm(f => ({...f, sort_order: Number(e.target.value)}))} />
              </div>
              <div className="form-group">
                <label className="form-label">Free Preview</label>
                <select className="form-control" value={form.is_free ? 'yes' : 'no'}
                  onChange={e => setForm(f => ({...f, is_free: e.target.value === 'yes'}))}>
                  <option value="no">No</option>
                  <option value="yes">Yes - Free preview</option>
                </select>
              </div>
            </div>

            <div style={{ display:'flex', gap:8, justifyContent:'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving || uploading}>
                {saving ? 'Saving...' : 'Save Lesson'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function CourseManagement() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [lessons, setLessons] = useState(null);  // {course, lessons, ...}
  const [lessonModal, setLessonModal] = useState(null);  // null | {} | lesson
  const [courseModal, setCourseModal] = useState(null);  // null | {} | course
  const [showDocxImport, setShowDocxImport] = useState(false);
  const [docxPreview, setDocxPreview] = useState(null);
  const [docxFile, setDocxFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [docxForm, setDocxForm] = useState({ title: '', description: '', category: '' });
  const docxRef = useRef(null);
  const [msg, setMsg] = useState('');
  const [confirmModal, setConfirmModal] = useState(null);

  const loadCourses = () =>
    adminCoursesAPI.list()
      .then(r => setCourses(r.data))
      .finally(() => setLoading(false));

  useEffect(() => { loadCourses(); }, []);

  const loadLessons = (courseId) => {
    setSelectedCourse(courseId);
    lessonsAPI.forCourse(courseId).then(r => setLessons(r.data));
  };

  const handleDocxUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDocxFile(file);
    try {
      const { data } = await courseImportAPI.preview(file);
      setDocxPreview(data);
      setDocxForm(f => ({
        ...f,
        title: data.parsed.title || file.name.replace('.docx', ''),
        description: data.parsed.description || '',
      }));
    } catch (err) {
      setMsg('error:' + (err.response?.data?.detail || 'Failed to parse DOCX'));
      setTimeout(() => setMsg(''), 4000);
    }
  };

  const importDocx = async () => {
    if (!docxFile) return;
    setImporting(true);
    try {
      const { data } = await courseImportAPI.import(
        docxFile, docxForm.title, docxForm.description, docxForm.category
      );
      setMsg(`success:${data.message}`);
      setShowDocxImport(false);
      setDocxPreview(null);
      setDocxFile(null);
      loadCourses();
    } catch (err) {
      setMsg('error:' + (err.response?.data?.detail || 'Import failed'));
    } finally { setImporting(false); setTimeout(() => setMsg(''), 5000); }
  };

  const importDocxToExisting = async () => {
    if (!docxFile || !selectedCourse) return;
    setImporting(true);
    try {
      const { data } = await courseImportAPI.importToExisting(selectedCourse, docxFile);
      setMsg(`success:${data.message}`);
      setShowDocxImport(false);
      setDocxPreview(null);
      setDocxFile(null);
      loadLessons(selectedCourse);
      loadCourses();
    } catch (err) {
      setMsg('error:' + (err.response?.data?.detail || 'Import failed'));
    } finally { setImporting(false); setTimeout(() => setMsg(''), 5000); }
  };

  const deleteCourse = (id) => {
    setConfirmModal({
      title: 'Delete Course',
      message: 'This will permanently delete the course and all its lessons. This action cannot be undone.',
      confirmText: 'Delete',
      onConfirm: async () => {
        setConfirmModal(null);
        try {
          await adminCoursesAPI.delete(id);
          setMsg('success:Course deleted');
          if (selectedCourse === id) { setSelectedCourse(null); setLessons(null); }
          loadCourses();
        } catch (e) {
          setMsg('error:' + (e.response?.data?.detail || 'Delete failed'));
        }
        setTimeout(() => setMsg(''), 3000);
      },
    });
  };

  const deleteLesson = (id) => {
    setConfirmModal({
      title: 'Delete Lesson',
      message: 'This will permanently delete this lesson. This action cannot be undone.',
      confirmText: 'Delete',
      onConfirm: async () => {
        setConfirmModal(null);
        try {
          await lessonsAPI.delete(id);
          setMsg('success:Lesson deleted');
          loadLessons(selectedCourse);
          loadCourses();
        } catch (e) {
          setMsg('error:' + (e.response?.data?.detail || 'Delete failed'));
        }
        setTimeout(() => setMsg(''), 3000);
      },
    });
  };

  if (loading) return <div className="loading-center"><div className="spinner"/></div>;

  const [msgType, msgText] = msg.startsWith('error:') ? ['error', msg.slice(6)]
    : msg.startsWith('success:') ? ['success', msg.slice(8)] : ['',''];

  return (
    <div>
      {msg && <div className={`alert ${msgType === 'error' ? 'alert-error' : 'alert-success'}`}>{msgText}</div>}

      <div className="metrics-grid" style={{ gridTemplateColumns:'repeat(3,1fr)', marginBottom:20 }}>
        <div className="metric-card">
          <div className="metric-label">Total Courses</div>
          <div className="metric-value">{courses.length}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Total Lessons</div>
          <div className="metric-value">{courses.reduce((a, c) => a + c.lesson_count, 0)}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Total Content</div>
          <div className="metric-value">
            {Math.round(courses.reduce((a, c) => a + c.total_duration_min, 0) / 60)}
            <span style={{ fontSize:14, color:'var(--gray-400)' }}>h</span>
          </div>
        </div>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'320px 1fr', gap:20 }}>
        {/* Course list */}
        <div className="card" style={{ alignSelf:'flex-start' }}>
          <div className="card-header">
            <span className="card-title">Courses</span>
            <div style={{ display:'flex', gap:6 }}>
              <button className="btn btn-primary btn-sm" onClick={() => setCourseModal({})}>
                + New Course
              </button>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowDocxImport(true)}>
                Import DOCX
              </button>
            </div>
          </div>
          <div>
            {courses.map(c => (
              <div key={c.id}
                style={{
                  padding:'14px 16px',
                  cursor:'pointer',
                  borderBottom:'1px solid var(--gray-100)',
                  background: selectedCourse === c.id ? 'var(--primary-light)' : 'transparent',
                  borderLeft: selectedCourse === c.id ? '3px solid var(--primary)' : '3px solid transparent',
                }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}
                     onClick={() => loadLessons(c.id)}>
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:13, fontWeight:600, color: selectedCourse === c.id ? 'var(--primary)' : 'var(--gray-800)', display:'flex', alignItems:'center', gap:6 }}>
                      {c.title}
                      {!c.is_active && <span className="badge badge-gray" style={{ fontSize:9 }}>Inactive</span>}
                    </div>
                    <div style={{ fontSize:11, color:'var(--gray-400)', marginTop:4, display:'flex', gap:12 }}>
                      <span>{c.lesson_count} lessons</span>
                      <span>{c.total_duration_min}m</span>
                      <span>{c.enrollment_count} enrolled</span>
                    </div>
                  </div>
                </div>
                {selectedCourse === c.id && (
                  <div style={{ display:'flex', gap:6, marginTop:8 }}>
                    <button className="btn btn-secondary btn-sm" style={{ fontSize:11 }}
                      onClick={(e) => { e.stopPropagation(); setCourseModal(c); }}>
                      Edit
                    </button>
                    <button className="btn btn-secondary btn-sm" style={{ fontSize:11, color:'var(--danger)' }}
                      onClick={(e) => { e.stopPropagation(); deleteCourse(c.id); }}>
                      Delete
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Lessons panel */}
        <div>
          {!selectedCourse ? (
            <div className="card">
              <div className="card-body" style={{ textAlign:'center', padding:60, color:'var(--gray-400)' }}>
                <div style={{ fontSize:40, marginBottom:12 }}>📚</div>
                <p style={{ fontSize:14 }}>Select a course to manage its content</p>
              </div>
            </div>
          ) : !lessons ? (
            <div className="loading-center"><div className="spinner"/></div>
          ) : (
            <div className="card">
              <div className="card-header">
                <div>
                  <span className="card-title">{lessons.course.title}</span>
                  <div style={{ fontSize:11, color:'var(--gray-400)', marginTop:2 }}>
                    {lessons.total_lessons} lessons · {lessons.course.description}
                  </div>
                </div>
                <button className="btn btn-primary btn-sm"
                  onClick={() => setLessonModal({})}>
                  + Add Lesson
                </button>
              </div>

              {lessons.lessons.length === 0 ? (
                <div className="card-body" style={{ textAlign:'center', padding:40 }}>
                  <p style={{ color:'var(--gray-400)', fontSize:13, marginBottom:12 }}>
                    No lessons yet. Add your first lesson to this course.
                  </p>
                  <button className="btn btn-primary" onClick={() => setLessonModal({})}>
                    + Add First Lesson
                  </button>
                </div>
              ) : (
                <div>
                  {lessons.lessons.map((l, idx) => (
                    <div key={l.id} style={{
                      display:'flex', alignItems:'center', gap:14,
                      padding:'14px 18px',
                      borderBottom:'1px solid var(--gray-100)',
                    }}>
                      {/* Lesson number */}
                      <div style={{
                        width:32, height:32, borderRadius:'50%', flexShrink:0,
                        background:'var(--primary-light)', color:'var(--primary)',
                        display:'flex', alignItems:'center', justifyContent:'center',
                        fontSize:12, fontWeight:700,
                      }}>
                        {idx + 1}
                      </div>

                      {/* Info */}
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{ fontSize:13, fontWeight:500, color:'var(--gray-800)' }}>
                          {l.title}
                        </div>
                        <div style={{ fontSize:11, color:'var(--gray-400)', marginTop:3, display:'flex', gap:10, flexWrap:'wrap' }}>
                          <span>{l.content_type === 'video' ? '🎬 Video' : l.content_type === 'article' ? '📄 Article' : '📝 Quiz'}</span>
                          <span>{l.duration_min} min</span>
                          {l.video_url && <span style={{ color:'var(--success)' }}>Has video</span>}
                          {!l.video_url && l.content_type === 'video' && <span style={{ color:'var(--danger)' }}>No video</span>}
                          {l.attachment_url && <span style={{ color:'var(--primary)' }}>📎 {l.attachment_name || 'Attachment'}</span>}
                          {l.is_free && <span className="badge badge-blue" style={{ fontSize:9 }}>FREE</span>}
                        </div>
                      </div>

                      {/* Actions */}
                      <div style={{ display:'flex', gap:6 }}>
                        <button className="btn btn-secondary btn-sm"
                          onClick={() => setLessonModal(l)}>Edit</button>
                        <button className="btn btn-secondary btn-sm"
                          style={{ color:'var(--danger)' }}
                          onClick={() => deleteLesson(l.id)}>Delete</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {lessonModal !== null && (
        <LessonModal
          lesson={lessonModal.id ? lessonModal : null}
          courseId={selectedCourse}
          onClose={() => setLessonModal(null)}
          onSave={() => {
            setLessonModal(null);
            loadLessons(selectedCourse);
            loadCourses();
          }}
        />
      )}

      {courseModal !== null && (
        <CourseModal
          course={courseModal.id ? courseModal : null}
          onClose={() => setCourseModal(null)}
          onSave={() => {
            setCourseModal(null);
            loadCourses();
          }}
        />
      )}

      {/* DOCX Import Modal */}
      {showDocxImport && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.45)', display:'flex',
                      alignItems:'center', justifyContent:'center', zIndex:1000 }}>
          <div className="card" style={{ width:'100%', maxWidth:650, maxHeight:'90vh', overflowY:'auto' }}>
            <div className="card-header">
              <span className="card-title">Import Course from DOCX</span>
              <button className="btn btn-secondary btn-sm"
                onClick={() => { setShowDocxImport(false); setDocxPreview(null); setDocxFile(null); }}>✕</button>
            </div>
            <div className="card-body">
              {!docxPreview ? (
                <div>
                  <p style={{ fontSize:13, color:'var(--gray-600)', marginBottom:16 }}>
                    Upload a .docx course guide. Headings will be extracted as lesson topics.
                    Each Heading 1 becomes a section, Heading 2 becomes a lesson.
                  </p>
                  <input ref={docxRef} type="file" accept=".docx" style={{ display:'none' }}
                    onChange={handleDocxUpload} />
                  <div style={{ border:'2px dashed var(--gray-300)', borderRadius:12, padding:40,
                                textAlign:'center', cursor:'pointer', background:'var(--gray-50)' }}
                    onClick={() => docxRef.current?.click()}>
                    <div style={{ fontSize:40, marginBottom:12 }}>📄</div>
                    <p style={{ fontSize:14, fontWeight:500, color:'var(--gray-700)' }}>
                      Click to select a .docx file
                    </p>
                    <p style={{ fontSize:12, color:'var(--gray-400)', marginTop:4 }}>
                      Supports Word documents with heading structure
                    </p>
                  </div>
                </div>
              ) : (
                <div>
                  {/* Preview header */}
                  <div style={{ padding:'12px 14px', background:'var(--success-light)', borderRadius:8,
                                marginBottom:16, border:'1px solid #6ee7b7' }}>
                    <div style={{ fontSize:13, fontWeight:600, color:'var(--success)' }}>
                      Parsed: {docxPreview.lesson_count} lessons from {docxPreview.section_count} sections
                    </div>
                    <div style={{ fontSize:11, color:'var(--gray-500)', marginTop:2 }}>
                      File: {docxPreview.filename}
                    </div>
                  </div>

                  {/* Course details form */}
                  <div className="form-group">
                    <label className="form-label">Course Title</label>
                    <input className="form-control" value={docxForm.title}
                      onChange={e => setDocxForm(f => ({...f, title: e.target.value}))} />
                  </div>
                  <div className="grid-2">
                    <div className="form-group">
                      <label className="form-label">Category</label>
                      <input className="form-control" value={docxForm.category}
                        onChange={e => setDocxForm(f => ({...f, category: e.target.value}))}
                        placeholder="e.g. Programming" />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Description</label>
                      <input className="form-control" value={docxForm.description}
                        onChange={e => setDocxForm(f => ({...f, description: e.target.value}))} />
                    </div>
                  </div>

                  {/* Preview extracted lessons */}
                  <div style={{ marginBottom:16 }}>
                    <label className="form-label">Extracted Lessons (Preview)</label>
                    <div style={{ maxHeight:250, overflowY:'auto', border:'1px solid var(--gray-200)',
                                  borderRadius:8 }}>
                      {docxPreview.parsed.flat_lessons.map((l, i) => (
                        <div key={i} style={{ display:'flex', alignItems:'center', gap:10,
                                              padding:'10px 14px', borderBottom:'1px solid var(--gray-100)' }}>
                          <div style={{ width:24, height:24, borderRadius:'50%', flexShrink:0,
                                        background:'var(--primary-light)', color:'var(--primary)',
                                        display:'flex', alignItems:'center', justifyContent:'center',
                                        fontSize:10, fontWeight:700 }}>
                            {l.sort_order}
                          </div>
                          <div style={{ flex:1, minWidth:0 }}>
                            <div style={{ fontSize:12, fontWeight:500, color:'var(--gray-800)' }}>{l.title}</div>
                            {l.description && (
                              <div style={{ fontSize:10, color:'var(--gray-400)', marginTop:2,
                                            whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
                                {l.description.slice(0, 100)}...
                              </div>
                            )}
                          </div>
                          <span className="badge badge-gray" style={{ fontSize:9 }}>Article</span>
                        </div>
                      ))}
                    </div>
                    <p style={{ fontSize:11, color:'var(--gray-400)', marginTop:6 }}>
                      After import, edit each lesson to add video content.
                    </p>
                  </div>

                  {/* Actions */}
                  <div style={{ display:'flex', gap:8, justifyContent:'flex-end' }}>
                    <button className="btn btn-secondary"
                      onClick={() => { setDocxPreview(null); setDocxFile(null); }}>
                      Choose Different File
                    </button>
                    {selectedCourse && (
                      <button className="btn btn-secondary" disabled={importing}
                        onClick={importDocxToExisting}>
                        {importing ? 'Importing...' : `Add to "${courses.find(c=>c.id===selectedCourse)?.title}"`}
                      </button>
                    )}
                    <button className="btn btn-primary" disabled={importing}
                      onClick={importDocx}>
                      {importing ? 'Creating Course...' : 'Create New Course'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {confirmModal && <ConfirmModal {...confirmModal} onCancel={() => setConfirmModal(null)} danger />}
    </div>
  );
}
