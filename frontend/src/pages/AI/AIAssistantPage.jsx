import React, { useState, useRef, useEffect } from 'react';
import { aiAPI, enrollmentsAPI, lessonsAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';

const TIPS = [
  { title: "Did you know?", text: "Active recall and spaced repetition can improve retention by up to 80%!" },
  { title: "Did you know?", text: "Teaching others is one of the most effective ways to learn — try explaining concepts to a friend!" },
  { title: "Did you know?", text: "Taking breaks using the Pomodoro technique (25 min focus, 5 min break) boosts productivity!" },
  { title: "Did you know?", text: "Writing notes by hand improves memory retention compared to typing!" },
  { title: "Did you know?", text: "Connecting new concepts to things you already know creates stronger memory pathways!" },
];

function SimpleMarkdown({ text }) {
  if (!text) return null;
  const lines = text.split('\n');
  return (
    <div>
      {lines.map((line, i) => {
        if (line.startsWith('```')) return null;
        let html = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        html = html.replace(/`([^`]+)`/g, '<code style="background:rgba(124,58,237,0.08);padding:1px 5px;border-radius:3px;font-size:12px;color:#7c3aed">$1</code>');
        if (html.match(/^[\s]*[-*]\s/)) {
          html = html.replace(/^[\s]*[-*]\s/, '');
          return <div key={i} style={{ paddingLeft: 18, position: 'relative', marginBottom: 3 }}><span style={{ position: 'absolute', left: 4, color: '#7c3aed' }}>&#8226;</span><span dangerouslySetInnerHTML={{ __html: html }} /></div>;
        }
        if (html.match(/^[\s]*\d+\.\s/)) {
          return <div key={i} style={{ paddingLeft: 18, marginBottom: 3 }}><span dangerouslySetInnerHTML={{ __html: html }} /></div>;
        }
        if (!html.trim()) return <div key={i} style={{ height: 8 }} />;
        return <div key={i} style={{ marginBottom: 3 }} dangerouslySetInnerHTML={{ __html: html }} />;
      })}
    </div>
  );
}

export default function AIAssistantPage() {
  const { user } = useAuth();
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

  // Load enrolled courses
  useEffect(() => {
    enrollmentsAPI.my().then(r => setCourses(r.data)).catch(() => {});
  }, []);

  // Load suggestions when course changes
  useEffect(() => {
    aiAPI.suggest({ course_id: selectedCourse?.course_id || null })
      .then(r => setSuggestions(r.data.suggestions)).catch(() => {});
  }, [selectedCourse]);

  // Load lessons for a course
  const loadLessons = async (courseId) => {
    if (courseLessons[courseId]) return;
    try {
      const { data } = await lessonsAPI.forCourse(courseId);
      setCourseLessons(prev => ({ ...prev, [courseId]: data }));
    } catch {}
  };

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // Welcome message on mount
  useEffect(() => {
    setMessages([{
      role: 'assistant',
      content: `Hey there! I'm your **AI Learning Assistant**. I'm here to help you understand your course material, explain concepts, and guide your studies.\n\n**Did you know?** ${TIPS[0].text}\n\nWhat would you like to learn about today?`,
      time: new Date(),
    }]);
  }, []);

  // Rotate tips
  useEffect(() => {
    const t = setInterval(() => setTipIdx(i => (i + 1) % TIPS.length), 8000);
    return () => clearInterval(t);
  }, []);

  const sendMessage = async (text) => {
    const msg = text || input.trim();
    if (!msg || loading) return;
    setInput('');

    const userMsg = { role: 'user', content: msg, time: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    try {
      const history = messages.map(m => ({ role: m.role, content: m.content }));
      const { data } = await aiAPI.chat({
        message: msg,
        course_id: selectedCourse?.course_id || null,
        history,
      });
      setMessages(prev => [...prev, { role: 'assistant', content: data.reply, time: new Date(), followups: data.followups || [] }]);
    } catch (e) {
      const errMsg = e.response?.data?.detail || 'Failed to get response. Please try again.';
      setMessages(prev => [...prev, { role: 'assistant', content: errMsg, time: new Date(), error: true }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const quickTabs = selectedCourse
    ? [
        { icon: '📊', label: 'Explain Topic' },
        { icon: '🧪', label: 'Practice Exercise' },
        { icon: '💡', label: 'Study Tips' },
        { icon: '❓', label: 'Quiz Me' },
      ]
    : [
        { icon: '📊', label: 'Study Tips' },
        { icon: '🧪', label: 'Recommend Course' },
        { icon: '💡', label: 'Learning Strategies' },
        { icon: '❓', label: 'FAQ' },
      ];

  const formatTime = (d) => new Date(d).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  const filteredCourses = courses.filter(c =>
    !search || c.course_title?.toLowerCase().includes(search.toLowerCase())
  );

  const tip = TIPS[tipIdx];

  return (
    <div className="ai-page">
      {/* ── LEFT: Chat ──────────────────────────────── */}
      <div className="ai-page-chat">
        {/* Header */}
        <div className="ai-page-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="ai-page-logo">AI</div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#fff' }}>AI Learning Assistant</div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)' }}>Your AI-powered learning companion</div>
            </div>
          </div>
          {selectedCourse && (
            <div className="ai-page-course-badge">
              {selectedCourse.course_title}
              <button onClick={() => setSelectedCourse(null)}
                style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', marginLeft: 6, fontSize: 12 }}>✕</button>
            </div>
          )}
        </div>

        {/* Quick action tabs */}
        <div className="ai-page-tabs">
          {quickTabs.map((t, i) => (
            <button key={i} className="ai-page-tab"
              onClick={() => sendMessage(t.label)} disabled={loading}>
              <span>{t.icon}</span> {t.label}
            </button>
          ))}
        </div>

        {/* Messages */}
        <div className="ai-page-messages">
          {messages.map((m, i) => (
            <div key={i} className={`ai-page-msg ${m.role === 'user' ? 'ai-page-msg-user' : ''}`}>
              {m.role === 'assistant' && (
                <div className="ai-page-msg-avatar">AI</div>
              )}
              <div className={`ai-page-msg-content ${m.role === 'user' ? 'ai-page-bubble-user' : 'ai-page-bubble-bot'} ${m.error ? 'ai-page-bubble-error' : ''}`}>
                {m.role === 'assistant' ? <SimpleMarkdown text={m.content} /> : m.content}
                <div className="ai-page-msg-time">{formatTime(m.time)}</div>
                {m.followups?.length > 0 && i === messages.length - 1 && (
                  <div style={{ marginTop: 10, borderTop: '1px solid var(--gray-200)', paddingTop: 8 }}>
                    <div style={{ fontSize: 10, color: 'var(--gray-400)', marginBottom: 6, fontWeight: 600, textTransform: 'uppercase' }}>Follow-up questions</div>
                    {m.followups.map((fq, fi) => (
                      <button key={fi} className="ai-page-followup" onClick={() => sendMessage(fq)} disabled={loading}>
                        {fq}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="ai-page-msg">
              <div className="ai-page-msg-avatar">AI</div>
              <div className="ai-page-bubble-bot ai-page-msg-content">
                <div className="ai-typing"><span></span><span></span><span></span></div>
              </div>
            </div>
          )}

          {/* Suggestions after welcome */}
          {messages.length === 1 && suggestions.length > 0 && (
            <div style={{ padding: '0 8px' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 }}>
                Keep Exploring
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {suggestions.map((s, i) => (
                  <button key={i} className="ai-page-suggestion" onClick={() => sendMessage(s)}>{s}</button>
                ))}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div className="ai-page-input-area">
          <textarea
            ref={inputRef}
            className="ai-page-input"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={selectedCourse
              ? `Ask about ${selectedCourse.course_title}...`
              : 'Ask me anything about your courses... (Shift+Enter for new line)'}
            rows={1}
          />
          <button className="ai-page-send" onClick={() => sendMessage()} disabled={!input.trim() || loading}>
            &#9654;
          </button>
        </div>
      </div>

      {/* ── RIGHT: Learning Paths ──────────────────── */}
      <div className="ai-page-sidebar">
        <div style={{ padding: '16px 18px 12px' }}>
          <input
            className="form-control"
            placeholder="Search topics, questions..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ fontSize: 13, borderRadius: 10, padding: '9px 14px' }}
          />
        </div>

        <div style={{ padding: '0 18px 8px' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: 1 }}>
            My Courses
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '0 10px' }}>
          {filteredCourses.length === 0 && (
            <div style={{ textAlign: 'center', padding: 24, color: 'var(--gray-400)', fontSize: 13 }}>
              {search ? 'No matching courses' : 'Enroll in courses to see them here'}
            </div>
          )}
          {filteredCourses.map(c => {
            const isActive = selectedCourse?.course_id === c.course_id;
            const lessons = courseLessons[c.course_id];
            return (
              <div key={c.id} className={`ai-page-course ${isActive ? 'ai-page-course-active' : ''}`}
                onClick={() => { setSelectedCourse(c); loadLessons(c.course_id); }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div className="ai-page-course-icon">
                    {c.course_title?.[0] || '?'}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: isActive ? '#7c3aed' : 'var(--gray-800)',
                      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {c.course_title}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--gray-400)', marginTop: 2 }}>
                      {c.completed ? 'Completed' : 'In Progress'}
                    </div>
                  </div>
                </div>
                {/* Show lessons when expanded */}
                {isActive && lessons && (
                  <div style={{ marginTop: 10, paddingLeft: 8 }}>
                    {lessons.lessons?.slice(0, 6).map(l => (
                      <div key={l.id} style={{ fontSize: 11, color: 'var(--gray-500)', padding: '4px 0',
                        display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}
                        onClick={(e) => { e.stopPropagation(); sendMessage(`Explain "${l.title}" in simple terms`); }}>
                        <span style={{ color: l.completed ? 'var(--success)' : 'var(--gray-300)' }}>
                          {l.completed ? '&#10003;' : '&#9675;'}
                        </span>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {l.title}
                        </span>
                      </div>
                    ))}
                    {lessons.lessons?.length > 6 && (
                      <div style={{ fontSize: 10, color: 'var(--gray-400)', padding: '4px 0' }}>
                        +{lessons.lessons.length - 6} more lessons
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Did you know card */}
        <div style={{ padding: '12px 18px', borderTop: '1px solid var(--gray-100)' }}>
          <div className="ai-page-tip">
            <div style={{ fontSize: 12, fontWeight: 700, color: '#d97706', marginBottom: 4 }}>
              {tip.title}
            </div>
            <div style={{ fontSize: 12, color: 'var(--gray-600)', lineHeight: 1.5 }}>
              {tip.text}
            </div>
            <div style={{ display: 'flex', gap: 4, marginTop: 8, justifyContent: 'center' }}>
              {TIPS.map((_, i) => (
                <div key={i} style={{
                  width: 6, height: 6, borderRadius: '50%',
                  background: i === tipIdx ? '#d97706' : 'var(--gray-200)',
                  cursor: 'pointer',
                }} onClick={() => setTipIdx(i)} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
