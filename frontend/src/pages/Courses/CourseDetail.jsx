import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { lessonsAPI, discussionsAPI, notesAPI, timeTrackingAPI, enrollmentsAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';

function VideoPlayer({ lesson, onComplete, onProgress }) {
  const videoRef = useRef(null);
  const ytRef = useRef(null);
  const ytTimerRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [autoCompleted, setAutoCompleted] = useState(false);

  useEffect(() => {
    if (videoRef.current && lesson.last_position > 0) {
      videoRef.current.currentTime = lesson.last_position;
    }
    setAutoCompleted(false);
  }, [lesson.id]);

  // Auto-mark complete helper
  const autoMarkComplete = () => {
    if (!lesson.completed && !autoCompleted) {
      setAutoCompleted(true);
      onComplete(lesson.id);
    }
  };

  const handleTimeUpdate = () => {
    const v = videoRef.current;
    if (!v) return;
    const pct = Math.round((v.currentTime / v.duration) * 100) || 0;
    if (Math.round(v.currentTime) % 10 === 0 && pct > 0) {
      onProgress(lesson.id, pct, Math.round(v.currentTime));
    }
    // Auto-complete at 90%+
    if (pct >= 90) autoMarkComplete();
  };

  const handleEnded = () => {
    setPlaying(false);
    autoMarkComplete();
  };

  // YouTube: use postMessage API to detect video end
  useEffect(() => {
    const url = lesson.video_url || '';
    const ytMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    if (!ytMatch) return;

    const handleMessage = (event) => {
      try {
        const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (data.event === 'onStateChange' && data.info === 0) {
          // YouTube state 0 = ended
          autoMarkComplete();
        }
      } catch {}
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [lesson.id, lesson.completed, autoCompleted]);

  if (!lesson.video_url) {
    return (
      <div style={{ background:'var(--gray-900)', borderRadius:8, padding:60,
                    display:'flex', flexDirection:'column', alignItems:'center',
                    justifyContent:'center', minHeight:300 }}>
        <div style={{ fontSize:48, marginBottom:16 }}>📄</div>
        <h3 style={{ color:'#fff', fontSize:16, marginBottom:8 }}>{lesson.title}</h3>
        <p style={{ color:'var(--gray-400)', fontSize:13, textAlign:'center', maxWidth:400 }}>
          {lesson.description || 'This is a text-based lesson. Read the content below and mark as complete when finished.'}
        </p>
        {!lesson.completed && (
          <button className="btn btn-primary" style={{ marginTop:20 }}
            onClick={() => onComplete(lesson.id)}>
            Mark as Complete
          </button>
        )}
        {lesson.completed && (
          <span className="badge badge-green" style={{ marginTop:20, fontSize:13, padding:'6px 16px' }}>
            Completed
          </span>
        )}
      </div>
    );
  }

  // Detect YouTube URLs
  const url = lesson.video_url || '';
  const ytMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);

  if (ytMatch) {
    return (
      <div>
        <div style={{ borderRadius:8, overflow:'hidden', background:'#000', position:'relative', paddingBottom:'56.25%', height:0 }}>
          <iframe
            ref={ytRef}
            src={`https://www.youtube.com/embed/${ytMatch[1]}?enablejsapi=1`}
            title={lesson.title}
            style={{ position:'absolute', top:0, left:0, width:'100%', height:'100%', border:'none' }}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
        {/* Auto-complete status bar */}
        {(lesson.completed || autoCompleted) ? (
          <div style={{ textAlign:'center', padding:'10px', background:'var(--success-light)', borderRadius:'0 0 8px 8px' }}>
            <span className="badge badge-green" style={{ fontSize:12, padding:'4px 14px' }}>✓ Lesson Completed</span>
          </div>
        ) : (
          <div style={{ textAlign:'center', padding:'10px', background:'var(--gray-50)', borderRadius:'0 0 8px 8px', fontSize:12, color:'var(--gray-400)' }}>
            Watch the video to auto-complete, or <button style={{ background:'none', border:'none', color:'var(--primary)', cursor:'pointer', fontSize:12, textDecoration:'underline' }} onClick={() => onComplete(lesson.id)}>mark complete manually</button>
          </div>
        )}
      </div>
    );
  }

  const videoSrc = url.startsWith('/') ? `${process.env.REACT_APP_API_URL || 'http://192.168.1.179:8000'}${url}` : url;
  const fullUrl = videoSrc;

  // PDF viewer
  if (url.toLowerCase().endsWith('.pdf')) {
    return (
      <div>
        <iframe src={fullUrl} title={lesson.title}
          style={{ width:'100%', height:500, border:'none', borderRadius:8 }} />
        <div style={{ textAlign:'center', marginTop:8 }}>
          <a href={fullUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
            Download PDF
          </a>
        </div>
        {!lesson.completed && (
          <div style={{ textAlign:'center', padding:'10px', background:'var(--gray-50)', borderRadius:'0 0 8px 8px', marginTop:8 }}>
            <button className="btn btn-primary btn-sm" onClick={() => onComplete(lesson.id)}>Mark as Complete</button>
          </div>
        )}
        {lesson.completed && (
          <div style={{ textAlign:'center', padding:'10px', background:'var(--success-light)', borderRadius:'0 0 8px 8px', marginTop:8 }}>
            <span className="badge badge-green" style={{ fontSize:12, padding:'4px 14px' }}>Completed</span>
          </div>
        )}
      </div>
    );
  }

  // PPT/PPTX download card
  if (url.toLowerCase().endsWith('.ppt') || url.toLowerCase().endsWith('.pptx')) {
    return (
      <div>
        <div style={{ background:'var(--gray-50)', borderRadius:8, padding:40,
                      display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
                      border:'1px solid var(--gray-200)', minHeight:250 }}>
          <div style={{ fontSize:48, marginBottom:16 }}>📊</div>
          <h3 style={{ fontSize:16, fontWeight:600, color:'var(--gray-900)', marginBottom:8 }}>{lesson.title}</h3>
          <p style={{ fontSize:13, color:'var(--gray-400)', marginBottom:16 }}>PowerPoint presentation</p>
          <a href={fullUrl} target="_blank" rel="noreferrer" className="btn btn-primary">
            Download Slides
          </a>
        </div>
        {!lesson.completed && (
          <div style={{ textAlign:'center', padding:'10px', background:'var(--gray-50)', borderRadius:'0 0 8px 8px', marginTop:8 }}>
            <button className="btn btn-primary btn-sm" onClick={() => onComplete(lesson.id)}>Mark as Complete</button>
          </div>
        )}
        {lesson.completed && (
          <div style={{ textAlign:'center', padding:'10px', background:'var(--success-light)', borderRadius:'0 0 8px 8px', marginTop:8 }}>
            <span className="badge badge-green" style={{ fontSize:12, padding:'4px 14px' }}>Completed</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <div style={{ borderRadius:8, overflow:'hidden', background:'#000' }}>
        <video
          ref={videoRef}
          src={videoSrc}
          controls
          style={{ width:'100%', maxHeight:460, display:'block' }}
          onTimeUpdate={handleTimeUpdate}
          onEnded={handleEnded}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        />
      </div>
      {/* Auto-complete status bar */}
      {(lesson.completed || autoCompleted) ? (
        <div style={{ textAlign:'center', padding:'10px', background:'var(--success-light)', borderRadius:'0 0 8px 8px' }}>
          <span className="badge badge-green" style={{ fontSize:12, padding:'4px 14px' }}>✓ Lesson Auto-Completed</span>
        </div>
      ) : (
        <div style={{ textAlign:'center', padding:'10px', background:'var(--gray-50)', borderRadius:'0 0 8px 8px', fontSize:12, color:'var(--gray-400)' }}>
          Video will auto-complete at 90% or when finished
        </div>
      )}
    </div>
  );
}

function DiscussionPanel({ lessonId }) {
  const { user, isAdmin, isInstructor } = useAuth();
  const [posts, setPosts] = useState([]);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = () => discussionsAPI.forLesson(lessonId).then(r => setPosts(r.data)).finally(() => setLoading(false));
  useEffect(() => { load(); }, [lessonId]);

  const submit = async () => {
    if (!text.trim()) return;
    await discussionsAPI.create({ lesson_id: lessonId, content: text, parent_id: replyTo });
    setText(''); setReplyTo(null); load();
  };

  const renderPost = (p, depth = 0) => (
    <div key={p.id} style={{ marginLeft: depth * 24, marginBottom: 12 }}>
      <div style={{ padding:'10px 14px', background: p.is_answer ? 'var(--success-light)' : 'var(--gray-50)',
                    borderRadius:8, border: p.is_answer ? '1px solid #6ee7b7' : '1px solid var(--gray-200)' }}>
        <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
          <span style={{ fontSize:12, fontWeight:600, color:'var(--gray-800)' }}>
            {p.author_name} {p.is_answer && <span className="badge badge-green" style={{ fontSize:9, marginLeft:4 }}>Answer</span>}
          </span>
          <div style={{ display:'flex', gap:6 }}>
            {(isAdmin || isInstructor) && (
              <button style={{ fontSize:10, color:'var(--primary)', background:'none', border:'none', cursor:'pointer' }}
                onClick={() => discussionsAPI.markAnswer(p.id).then(load)}>
                {p.is_answer ? 'Unmark' : 'Mark answer'}
              </button>
            )}
            <span style={{ fontSize:10, color:'var(--gray-400)' }}>
              {new Date(p.created_at).toLocaleDateString('en-GB',{day:'2-digit',month:'short'})}
            </span>
          </div>
        </div>
        <p style={{ fontSize:13, color:'var(--gray-700)', lineHeight:1.5, margin:0 }}>{p.content}</p>
        <button style={{ fontSize:11, color:'var(--primary)', background:'none', border:'none', cursor:'pointer', marginTop:4, padding:0 }}
          onClick={() => setReplyTo(p.id)}>Reply</button>
      </div>
      {p.replies?.map(r => renderPost(r, depth + 1))}
    </div>
  );

  if (loading) return <div style={{ padding:12, fontSize:13, color:'var(--gray-400)' }}>Loading...</div>;

  return (
    <div>
      {posts.length === 0 && <p style={{ fontSize:13, color:'var(--gray-400)', marginBottom:12 }}>No discussions yet. Start a conversation!</p>}
      {posts.map(p => renderPost(p))}
      <div style={{ marginTop:12 }}>
        {replyTo && <div style={{ fontSize:11, color:'var(--primary)', marginBottom:4 }}>Replying to comment... <button style={{ fontSize:11, color:'var(--danger)', background:'none', border:'none', cursor:'pointer' }} onClick={() => setReplyTo(null)}>Cancel</button></div>}
        <div style={{ display:'flex', gap:8 }}>
          <input className="form-control" value={text} onChange={e => setText(e.target.value)}
            placeholder="Ask a question or share your thoughts..."
            onKeyDown={e => e.key === 'Enter' && submit()}
            style={{ flex:1 }} />
          <button className="btn btn-primary btn-sm" onClick={submit} disabled={!text.trim()}>Post</button>
        </div>
      </div>
    </div>
  );
}

function NotesPanel({ lessonId }) {
  const [notes, setNotes] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => notesAPI.forLesson(lessonId).then(r => setNotes(r.data)).finally(() => setLoading(false));
  useEffect(() => { load(); }, [lessonId]);

  const addNote = async () => {
    if (!text.trim()) return;
    await notesAPI.create({ lesson_id: lessonId, content: text });
    setText(''); load();
  };

  const toggleBookmark = async (note) => {
    await notesAPI.update(note.id, { is_bookmark: !note.is_bookmark });
    load();
  };

  const deleteNote = async (id) => {
    await notesAPI.delete(id);
    load();
  };

  if (loading) return <div style={{ padding:12, fontSize:13, color:'var(--gray-400)' }}>Loading...</div>;

  return (
    <div>
      {notes.length === 0 && <p style={{ fontSize:13, color:'var(--gray-400)', marginBottom:12 }}>No notes yet.</p>}
      {notes.map(n => (
        <div key={n.id} style={{ padding:'10px 12px', background:'var(--gray-50)', borderRadius:6,
                                  marginBottom:8, border:'1px solid var(--gray-200)' }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
            <p style={{ fontSize:13, color:'var(--gray-700)', margin:0, flex:1 }}>{n.content}</p>
            <div style={{ display:'flex', gap:4, flexShrink:0 }}>
              <button style={{ fontSize:14, background:'none', border:'none', cursor:'pointer' }}
                onClick={() => toggleBookmark(n)} title={n.is_bookmark ? 'Remove bookmark' : 'Bookmark'}>
                {n.is_bookmark ? '🔖' : '📎'}
              </button>
              <button style={{ fontSize:12, color:'var(--danger)', background:'none', border:'none', cursor:'pointer' }}
                onClick={() => deleteNote(n.id)}>✕</button>
            </div>
          </div>
          {n.video_timestamp > 0 && (
            <span style={{ fontSize:10, color:'var(--primary)', marginTop:4, display:'inline-block' }}>
              at {Math.floor(n.video_timestamp/60)}:{String(n.video_timestamp%60).padStart(2,'0')}
            </span>
          )}
        </div>
      ))}
      <div style={{ display:'flex', gap:8, marginTop:8 }}>
        <input className="form-control" value={text} onChange={e => setText(e.target.value)}
          placeholder="Add a note..." onKeyDown={e => e.key === 'Enter' && addNote()}
          style={{ flex:1 }} />
        <button className="btn btn-primary btn-sm" onClick={addNote} disabled={!text.trim()}>Add</button>
      </div>
    </div>
  );
}

export default function CourseDetail() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [activeLesson, setActiveLesson] = useState(null);
  const [activeTab, setActiveTab] = useState('description');
  const [loading, setLoading] = useState(true);
  const [enrolledCheck, setEnrolledCheck] = useState({ loading: true, enrolled: false });
  const viewIdRef = useRef(null);

  // Check enrollment status
  useEffect(() => {
    enrollmentsAPI.my()
      .then(r => {
        const found = r.data.some(e => String(e.course_id) === String(courseId));
        setEnrolledCheck({ loading: false, enrolled: found });
      })
      .catch(() => setEnrolledCheck({ loading: false, enrolled: false }));
  }, [courseId]);

  // Track course view time
  useEffect(() => {
    let heartbeatTimer = null;
    const startTracking = async () => {
      try {
        const { data } = await timeTrackingAPI.startView({ course_id: Number(courseId), lesson_id: activeLesson?.id || null });
        viewIdRef.current = data.view_id;
        // Heartbeat every 60s
        heartbeatTimer = setInterval(() => {
          if (viewIdRef.current) {
            timeTrackingAPI.heartbeat({ view_id: viewIdRef.current }).catch(() => {});
          }
        }, 60000);
      } catch {}
    };
    startTracking();
    return () => {
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      if (viewIdRef.current) {
        timeTrackingAPI.endView({ view_id: viewIdRef.current }).catch(() => {});
        viewIdRef.current = null;
      }
    };
  }, [courseId]);

  const load = () =>
    lessonsAPI.forCourse(courseId)
      .then(r => {
        setData(r.data);
        if (!activeLesson && r.data.lessons.length > 0) {
          // Auto-select first incomplete lesson or first lesson
          const firstIncomplete = r.data.lessons.find(l => !l.completed);
          setActiveLesson(firstIncomplete || r.data.lessons[0]);
        }
      })
      .finally(() => setLoading(false));

  useEffect(() => { load(); }, [courseId]);

  const markComplete = async (lessonId) => {
    try {
      await lessonsAPI.markComplete(lessonId);
      // Update local state
      setData(prev => ({
        ...prev,
        completed_lessons: prev.completed_lessons + 1,
        completion_pct: Math.round((prev.completed_lessons + 1) / prev.total_lessons * 100),
        lessons: prev.lessons.map(l =>
          l.id === lessonId ? { ...l, completed: true, progress_pct: 100 } : l
        ),
      }));
      if (activeLesson?.id === lessonId) {
        setActiveLesson(prev => ({ ...prev, completed: true, progress_pct: 100 }));
      }
    } catch {}
  };

  const saveProgress = async (lessonId, pct, position) => {
    try {
      await lessonsAPI.updateProgress({
        lesson_id: lessonId,
        progress_pct: pct,
        last_position: position,
        completed: pct >= 95,
      });
      if (pct >= 95) {
        setData(prev => ({
          ...prev,
          lessons: prev.lessons.map(l =>
            l.id === lessonId ? { ...l, completed: true, progress_pct: 100 } : l
          ),
        }));
      }
    } catch {}
  };

  if (loading || enrolledCheck.loading) return <div className="loading-center"><div className="spinner"/></div>;
  if (!data) return <div style={{ padding:24, color:'var(--gray-400)' }}>Course not found.</div>;

  if (!enrolledCheck.enrolled) {
    return (
      <div style={{ display:'flex', justifyContent:'center', alignItems:'center', minHeight:400 }}>
        <div className="card" style={{ maxWidth:480, width:'100%', textAlign:'center' }}>
          <div className="card-body" style={{ padding:40 }}>
            <div style={{ fontSize:48, marginBottom:16 }}>🔒</div>
            <h2 style={{ fontSize:20, fontWeight:600, color:'var(--gray-800)', marginBottom:8 }}>
              Enrollment Required
            </h2>
            <p style={{ fontSize:14, color:'var(--gray-500)', marginBottom:24 }}>
              You need to enroll to access this course.
            </p>
            <button
              className="btn btn-primary"
              onClick={async () => {
                try {
                  await enrollmentsAPI.enroll(courseId);
                  setEnrolledCheck({ loading: false, enrolled: true });
                } catch (err) {
                  alert('Failed to enroll. Please try again.');
                }
              }}
              style={{ marginRight:12 }}
            >
              Enroll Now
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => navigate(`/course-overview/${courseId}`)}
            >
              View Course Overview
            </button>
          </div>
        </div>
      </div>
    );
  }

  const { course, total_lessons, completed_lessons, completion_pct, lessons } = data;

  return (
    <div>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:20 }}>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate('/enrollments')}>
          ← My Courses
        </button>
        <div style={{ flex:1 }}>
          <h2 style={{ fontSize:18, fontWeight:600, color:'var(--gray-900)' }}>{course.title}</h2>
          <p style={{ fontSize:12, color:'var(--gray-400)', marginTop:2 }}>{course.description}</p>
        </div>
        <div style={{ textAlign:'right' }}>
          <div style={{ fontSize:22, fontWeight:700, color:'var(--primary)' }}>{completion_pct}%</div>
          <div style={{ fontSize:11, color:'var(--gray-400)' }}>{completed_lessons}/{total_lessons} lessons</div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="progress-wrap" style={{ height:8, marginBottom:20 }}>
        <div className="progress-bar" style={{
          width: `${completion_pct}%`,
          background: completion_pct === 100 ? 'var(--success)' : 'var(--primary)',
        }}/>
      </div>

      {lessons.length === 0 ? (
        <div className="card">
          <div className="card-body" style={{ textAlign:'center', padding:60 }}>
            <div style={{ fontSize:48, marginBottom:16 }}>📚</div>
            <h3 style={{ fontSize:16, fontWeight:600, marginBottom:8, color:'var(--gray-800)' }}>
              No lessons yet
            </h3>
            <p style={{ color:'var(--gray-400)', fontSize:13 }}>
              Course content is being prepared. Check back soon!
            </p>
          </div>
        </div>
      ) : (
        <div style={{ display:'grid', gridTemplateColumns:'1fr 300px', gap:20 }}>
          {/* Video / Content area */}
          <div>
            {activeLesson && (
              <>
                <VideoPlayer
                  key={activeLesson.id}
                  lesson={activeLesson}
                  onComplete={markComplete}
                  onProgress={saveProgress}
                />
                <div className="card" style={{ marginTop:16 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center',
                                padding:'10px 18px', borderBottom:'1px solid var(--gray-100)' }}>
                    <div style={{ display:'flex', gap:0 }}>
                      {['description','discussion','notes'].map(tab => (
                        <button key={tab} onClick={() => setActiveTab(tab)}
                          style={{ padding:'8px 16px', fontSize:12, fontWeight: activeTab === tab ? 600 : 400,
                                   color: activeTab === tab ? 'var(--primary)' : 'var(--gray-500)',
                                   borderBottom: activeTab === tab ? '2px solid var(--primary)' : '2px solid transparent',
                                   background:'none', border:'none', cursor:'pointer', textTransform:'capitalize' }}>
                          {tab === 'discussion' ? 'Q&A' : tab}
                        </button>
                      ))}
                    </div>
                    {!activeLesson.completed && (
                      <button className="btn btn-primary btn-sm"
                        onClick={() => markComplete(activeLesson.id)}>Mark Complete</button>
                    )}
                  </div>
                  <div className="card-body">
                    {activeTab === 'description' && (
                      <div>
                        <h3 style={{ fontSize:16, fontWeight:600, color:'var(--gray-900)', marginBottom:4 }}>
                          {activeLesson.title}
                        </h3>
                        <div style={{ fontSize:12, color:'var(--gray-400)', marginBottom:12, display:'flex', gap:12 }}>
                          <span>{activeLesson.content_type === 'video' ? '🎬 Video' : '📄 Article'}</span>
                          {activeLesson.duration_min > 0 && <span>{activeLesson.duration_min} min</span>}
                          {activeLesson.completed && <span className="badge badge-green">Completed</span>}
                        </div>
                        {activeLesson.description && (
                          <p style={{ fontSize:13, color:'var(--gray-600)', lineHeight:1.6 }}>
                            {activeLesson.description}
                          </p>
                        )}
                        {activeLesson.attachment_url && (
                          <div style={{ marginTop:16, padding:'12px 14px', background:'var(--gray-50)',
                                        borderRadius:8, border:'1px solid var(--gray-200)', display:'flex',
                                        alignItems:'center', justifyContent:'space-between' }}>
                            <div>
                              <div style={{ fontSize:13, fontWeight:500 }}>📎 {activeLesson.attachment_name || 'Attachment'}</div>
                              <div style={{ fontSize:11, color:'var(--gray-400)' }}>Downloadable resource</div>
                            </div>
                            <a href={activeLesson.attachment_url?.startsWith('/') ? `${process.env.REACT_APP_API_URL || 'http://192.168.1.179:8000'}${activeLesson.attachment_url}` : activeLesson.attachment_url} target="_blank" rel="noreferrer"
                              className="btn btn-secondary btn-sm">Download</a>
                          </div>
                        )}
                      </div>
                    )}
                    {activeTab === 'discussion' && <DiscussionPanel lessonId={activeLesson.id} />}
                    {activeTab === 'notes' && <NotesPanel lessonId={activeLesson.id} />}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Lesson sidebar */}
          <div className="card" style={{ alignSelf:'flex-start', position:'sticky', top:20 }}>
            <div className="card-header">
              <span className="card-title">Lessons ({total_lessons})</span>
            </div>
            <div style={{ maxHeight:500, overflowY:'auto' }}>
              {lessons.map((l, idx) => {
                const isActive = activeLesson?.id === l.id;
                return (
                  <div key={l.id}
                    onClick={() => setActiveLesson(l)}
                    style={{
                      padding:'12px 14px',
                      cursor:'pointer',
                      background: isActive ? 'var(--primary-light)' : 'transparent',
                      borderBottom:'1px solid var(--gray-100)',
                      borderLeft: isActive ? '3px solid var(--primary)' : '3px solid transparent',
                      transition:'all 0.15s',
                    }}>
                    <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                      {/* Lesson number / status */}
                      <div style={{
                        width:28, height:28, borderRadius:'50%', flexShrink:0,
                        display:'flex', alignItems:'center', justifyContent:'center',
                        fontSize:11, fontWeight:700,
                        background: l.completed ? 'var(--success)' : isActive ? 'var(--primary)' : 'var(--gray-200)',
                        color: l.completed || isActive ? '#fff' : 'var(--gray-600)',
                      }}>
                        {l.completed ? '✓' : idx + 1}
                      </div>
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{
                          fontSize:12, fontWeight: isActive ? 600 : 400,
                          color: isActive ? 'var(--primary)' : 'var(--gray-800)',
                          whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis',
                        }}>
                          {l.title}
                        </div>
                        <div style={{ fontSize:10, color:'var(--gray-400)', marginTop:2, display:'flex', gap:8 }}>
                          <span>{l.content_type === 'video' ? '🎬' : '📄'} {l.duration_min}m</span>
                          {l.progress_pct > 0 && l.progress_pct < 100 && (
                            <span>{l.progress_pct}%</span>
                          )}
                        </div>
                      </div>
                    </div>
                    {/* Mini progress bar */}
                    {l.progress_pct > 0 && l.progress_pct < 100 && (
                      <div className="progress-wrap" style={{ height:3, marginTop:6 }}>
                        <div className="progress-bar" style={{ width:`${l.progress_pct}%` }}/>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
