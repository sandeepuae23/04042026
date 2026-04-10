import React, { useState, useRef, useEffect } from 'react';
import { aiAPI, enrollmentsAPI, lessonsAPI } from '../api';

const TIPS = [
  { text: "Active recall and spaced repetition can improve retention by up to 80%!", followup: "How does spaced repetition work?" },
  { text: "Teaching others is one of the most effective ways to solidify your understanding!", followup: "What are the best techniques for peer teaching?" },
  { text: "Taking breaks using the Pomodoro technique (25 min focus, 5 min break) boosts productivity!", followup: "How do I implement the Pomodoro technique?" },
  { text: "Writing notes by hand improves memory retention compared to typing!", followup: "What are the best note-taking strategies?" },
  { text: "Connecting new concepts to things you already know creates stronger memory pathways!", followup: "How can I build better mental models?" },
];

function SimpleMarkdown({ text }) {
  if (!text) return null;
  return (
    <div>{text.split('\n').map((line, i) => {
      if (line.startsWith('```')) return null;
      let html = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
      html = html.replace(/`([^`]+)`/g, '<code style="background:rgba(124,58,237,0.08);padding:1px 5px;border-radius:3px;font-size:12px;color:#7c3aed">$1</code>');
      if (html.match(/^[\s]*[-*]\s/)) {
        html = html.replace(/^[\s]*[-*]\s/, '');
        return <div key={i} style={{ paddingLeft: 18, position: 'relative', marginBottom: 3 }}><span style={{ position: 'absolute', left: 4, color: '#7c3aed' }}>&#8226;</span><span dangerouslySetInnerHTML={{ __html: html }} /></div>;
      }
      if (html.match(/^[\s]*\d+\.\s/)) return <div key={i} style={{ paddingLeft: 18, marginBottom: 3 }} dangerouslySetInnerHTML={{ __html: html }} />;
      if (!html.trim()) return <div key={i} style={{ height: 8 }} />;
      return <div key={i} style={{ marginBottom: 3 }} dangerouslySetInnerHTML={{ __html: html }} />;
    })}</div>
  );
}

export default function AIAssistant() {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [courseLessons, setCourseLessons] = useState({});
  const [tipIdx, setTipIdx] = useState(0);
  const [search, setSearch] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Load courses on first open
  useEffect(() => {
    if (open && courses.length === 0) {
      enrollmentsAPI.my().then(r => setCourses(r.data)).catch(() => {});
    }
  }, [open]);

  // Load suggestions
  useEffect(() => {
    if (open) {
      aiAPI.suggest({ course_id: selectedCourse?.course_id || null })
        .then(r => setSuggestions(r.data.suggestions)).catch(() => {});
    }
  }, [open, selectedCourse]);

  // Load lessons for course
  const loadLessons = async (courseId) => {
    if (courseLessons[courseId]) return;
    try {
      const { data } = await lessonsAPI.forCourse(courseId);
      setCourseLessons(prev => ({ ...prev, [courseId]: data }));
    } catch {}
  };

  // Auto-scroll & focus
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, loading]);
  useEffect(() => { if (open) setTimeout(() => inputRef.current?.focus(), 150); }, [open]);

  // Rotate tips
  useEffect(() => {
    const t = setInterval(() => setTipIdx(i => (i + 1) % TIPS.length), 8000);
    return () => clearInterval(t);
  }, []);

  // Welcome on first open
  useEffect(() => {
    if (open && messages.length === 0) {
      setMessages([{
        role: 'assistant',
        content: `Hey there! I'm your **AI Learning Assistant**. I'm here to help you understand course material, explain concepts, and guide your studies.\n\n**Did you know?** ${TIPS[0].text}\n\nWhat would you like to learn about today?`,
        time: new Date(),
        followups: [],
      }]);
    }
  }, [open]);

  const sendMessage = async (text) => {
    const msg = text || input.trim();
    if (!msg || loading) return;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: msg, time: new Date() }]);
    setLoading(true);
    try {
      const history = messages.map(m => ({ role: m.role, content: m.content }));
      const { data } = await aiAPI.chat({ message: msg, course_id: selectedCourse?.course_id || null, history });
      setMessages(prev => [...prev, { role: 'assistant', content: data.reply, time: new Date(), followups: data.followups || [] }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: 'assistant', content: e.response?.data?.detail || 'Failed to get response.', time: new Date(), error: true, followups: [] }]);
    } finally { setLoading(false); }
  };

  const handleKeyDown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } };
  const formatTime = (d) => new Date(d).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  const quickTabs = selectedCourse
    ? [{ icon: '📊', label: 'Explain Topic' }, { icon: '🧪', label: 'Practice Exercise' }, { icon: '💡', label: 'Study Tips' }, { icon: '❓', label: 'Quiz Me' }]
    : [{ icon: '📊', label: 'Study Tips' }, { icon: '🧪', label: 'Recommend Course' }, { icon: '💡', label: 'Learning Strategies' }, { icon: '❓', label: 'FAQ' }];

  const tip = TIPS[tipIdx];
  const filteredCourses = courses.filter(c => !search || c.course_title?.toLowerCase().includes(search.toLowerCase()));

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="ai-fab">
        <span className="ai-fab-icon">AI</span>
        <span className="ai-fab-label">Ask AI</span>
      </button>
    );
  }

  return (
    <div className={`ai-modal-overlay`} onClick={() => setOpen(false)}>
      <div className={`ai-modal ${expanded ? 'ai-modal-expanded' : ''}`} onClick={e => e.stopPropagation()}>

        {/* ── Header ──────────────────────────────── */}
        <div className="ai-m-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="ai-m-logo">AI</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>AI Learning Assistant</div>
              <div style={{ fontSize: 11, opacity: 0.75 }}>
                {selectedCourse ? selectedCourse.course_title : 'Your AI-powered learning companion'}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="ai-m-hbtn" onClick={() => setExpanded(e => !e)} title={expanded ? 'Collapse' : 'Expand'}>
              {expanded ? '⊡' : '⊞'}
            </button>
            <button className="ai-m-hbtn" onClick={() => setOpen(false)} title="Close">✕</button>
          </div>
        </div>

        <div className="ai-m-body">
          {/* ── Left: Chat ──────────────────────────── */}
          <div className="ai-m-chat">
            {/* Quick tabs */}
            <div className="ai-m-tabs">
              {quickTabs.map((t, i) => (
                <button key={i} className="ai-m-tab" onClick={() => sendMessage(t.label)} disabled={loading}>
                  <span>{t.icon}</span> {t.label}
                </button>
              ))}
            </div>

            {/* Messages */}
            <div className="ai-m-messages">
              {messages.map((m, i) => (
                <div key={i} className={`ai-m-msg ${m.role === 'user' ? 'ai-m-msg-user' : ''}`}>
                  {m.role === 'assistant' && <div className="ai-m-avatar">AI</div>}
                  <div className={`ai-m-bubble ${m.role === 'user' ? 'ai-m-bubble-user' : 'ai-m-bubble-bot'} ${m.error ? 'ai-m-bubble-error' : ''}`}>
                    {m.role === 'assistant' ? <SimpleMarkdown text={m.content} /> : m.content}
                    <div className="ai-m-time">{formatTime(m.time)}</div>
                  </div>
                </div>
              ))}

              {/* Follow-ups after last bot message */}
              {!loading && messages.length > 0 && messages[messages.length - 1].role === 'assistant' && (
                <div style={{ padding: '0 42px' }}>
                  {messages[messages.length - 1].followups?.length > 0 && (
                    <div style={{ marginBottom: 8 }}>
                      <div className="ai-m-explore-label">Keep Exploring</div>
                      {messages[messages.length - 1].followups.map((fq, fi) => (
                        <button key={fi} className="ai-m-followup" onClick={() => sendMessage(fq)} disabled={loading}>{fq}</button>
                      ))}
                    </div>
                  )}
                  {messages.length === 1 && suggestions.length > 0 && (
                    <div>
                      <div className="ai-m-explore-label">Suggested Questions</div>
                      {suggestions.map((s, i) => (
                        <button key={i} className="ai-m-followup" onClick={() => sendMessage(s)}>{s}</button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {loading && (
                <div className="ai-m-msg">
                  <div className="ai-m-avatar">AI</div>
                  <div className="ai-m-bubble ai-m-bubble-bot">
                    <div className="ai-typing"><span></span><span></span><span></span></div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="ai-m-input-area">
              <textarea ref={inputRef} className="ai-m-input" value={input}
                onChange={e => setInput(e.target.value)} onKeyDown={handleKeyDown}
                placeholder={selectedCourse ? `Ask about ${selectedCourse.course_title}... (Shift+Enter for new line)` : 'Ask me anything about your courses... (Shift+Enter for new line)'}
                rows={1} />
              <button className="ai-m-send" onClick={() => sendMessage()} disabled={!input.trim() || loading}>&#9654;</button>
            </div>
          </div>

          {/* ── Right: Learning Paths ──────────────── */}
          <div className="ai-m-sidebar">
            <div style={{ padding: '14px 16px 10px' }}>
              <input className="form-control" placeholder="Search topics, questions..."
                value={search} onChange={e => setSearch(e.target.value)}
                style={{ fontSize: 12, borderRadius: 10, padding: '8px 12px' }} />
            </div>
            <div style={{ padding: '0 16px 6px' }}>
              <div className="ai-m-section-label">My Courses</div>
            </div>

            <div className="ai-m-course-list">
              {filteredCourses.length === 0 && (
                <div style={{ textAlign: 'center', padding: 20, color: 'var(--gray-400)', fontSize: 12 }}>
                  {search ? 'No matching courses' : 'Enroll in courses to see them here'}
                </div>
              )}
              {filteredCourses.map(c => {
                const isActive = selectedCourse?.course_id === c.course_id;
                const lessons = courseLessons[c.course_id];
                return (
                  <div key={c.id} className={`ai-m-course ${isActive ? 'ai-m-course-active' : ''}`}
                    onClick={() => { setSelectedCourse(isActive ? null : c); if (!isActive) loadLessons(c.course_id); }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div className="ai-m-course-icon">{c.course_title?.[0] || '?'}</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: isActive ? '#7c3aed' : 'var(--gray-800)',
                          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {c.course_title}
                        </div>
                        <div style={{ fontSize: 10, color: 'var(--gray-400)', marginTop: 1 }}>
                          {c.completed ? 'Completed' : 'In Progress'}
                        </div>
                      </div>
                      <span style={{ fontSize: 10, color: 'var(--gray-400)' }}>
                        {lessons ? `${lessons.total_lessons} topics` : '›'}
                      </span>
                    </div>
                    {isActive && lessons && (
                      <div style={{ marginTop: 8, paddingLeft: 6, borderLeft: '2px solid #e0d4f7', marginLeft: 16 }}>
                        {lessons.lessons?.slice(0, 5).map(l => (
                          <div key={l.id} className="ai-m-lesson"
                            onClick={(e) => { e.stopPropagation(); sendMessage(`Explain "${l.title}" in simple terms`); }}>
                            <span style={{ color: l.completed ? 'var(--success)' : 'var(--gray-300)', fontSize: 10 }}>
                              {l.completed ? '✓' : '○'}
                            </span>
                            {l.title}
                          </div>
                        ))}
                        {lessons.lessons?.length > 5 && (
                          <div style={{ fontSize: 10, color: 'var(--gray-400)', padding: '3px 0 0 16px' }}>
                            +{lessons.lessons.length - 5} more
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Did you know card */}
            <div style={{ padding: '10px 16px', borderTop: '1px solid var(--gray-100)', marginTop: 'auto' }}>
              <div className="ai-m-tip">
                <div style={{ fontSize: 11, fontWeight: 700, color: '#d97706', marginBottom: 4 }}>
                  💡 Did you know?
                </div>
                <div style={{ fontSize: 11, color: 'var(--gray-600)', lineHeight: 1.5, marginBottom: 6 }}>
                  {tip.text}
                </div>
                <button className="ai-m-tip-followup" onClick={() => sendMessage(tip.followup)}>
                  💬 {tip.followup}
                </button>
                <div style={{ display: 'flex', gap: 4, marginTop: 8, justifyContent: 'center' }}>
                  {TIPS.map((_, i) => (
                    <div key={i} onClick={() => setTipIdx(i)} style={{
                      width: 5, height: 5, borderRadius: '50%', cursor: 'pointer',
                      background: i === tipIdx ? '#d97706' : 'var(--gray-200)',
                    }} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
