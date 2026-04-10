import React, { useEffect, useState } from 'react';
import { testsAPI, resultsAPI, enrollmentsAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';

/* ─── Create Test Modal (Admin) ──────────────────────────────────────────── */
function CreateTestModal({ onClose, onCreated }) {
  const [title, setTitle]         = useState('');
  const [courseId, setCourseId]   = useState('');
  const [passMark, setPassMark]   = useState(60);
  const [duration, setDuration]   = useState(30);
  const [courses, setCourses]     = useState([]);
  const [questions, setQuestions] = useState([]);
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState('');

  // Current question being edited before adding
  const emptyQ = { body: '', option_a: '', option_b: '', option_c: '', option_d: '', correct_opt: 'A', marks: 1 };
  const [currentQ, setCurrentQ] = useState({ ...emptyQ });

  useEffect(() => {
    enrollmentsAPI.courses()
      .then(res => setCourses(res.data))
      .catch(() => setCourses([]));
  }, []);

  const addQuestion = () => {
    if (!currentQ.body.trim()) { setError('Question body is required.'); return; }
    if (!currentQ.option_a.trim() || !currentQ.option_b.trim() ||
        !currentQ.option_c.trim() || !currentQ.option_d.trim()) {
      setError('All four options are required.'); return;
    }
    setError('');
    setQuestions(prev => [...prev, { ...currentQ }]);
    setCurrentQ({ ...emptyQ });
  };

  const removeQuestion = idx => setQuestions(prev => prev.filter((_, i) => i !== idx));

  const handleSave = async () => {
    if (!title.trim()) { setError('Test title is required.'); return; }
    if (!courseId) { setError('Please select a course.'); return; }
    if (questions.length === 0) { setError('Add at least one question.'); return; }
    setError('');
    setSaving(true);
    try {
      await testsAPI.create({
        title: title.trim(),
        course_id: Number(courseId),
        pass_mark: Number(passMark),
        duration_min: Number(duration),
        questions,
      });
      onCreated();
    } catch (e) {
      setError(e?.response?.data?.detail || 'Failed to create test.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.45)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000 }}>
      <div className="card" style={{ width:680, maxHeight:'90vh', overflowY:'auto' }}>
        <div className="card-header">
          <span className="card-title">Create Test</span>
          <button className="btn btn-secondary btn-sm" onClick={onClose}>Close</button>
        </div>
        <div className="card-body">
          {error && <div style={{ background:'var(--danger-light, #fee)', color:'var(--danger, #c00)', padding:'8px 12px', borderRadius:6, marginBottom:16, fontSize:13 }}>{error}</div>}

          {/* ── Test Details ── */}
          <div className="form-group">
            <label className="form-label">Test Title</label>
            <input className="form-control" value={title} onChange={e => setTitle(e.target.value)} placeholder="Enter test title" />
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Course</label>
              <select className="form-control" value={courseId} onChange={e => setCourseId(e.target.value)}>
                <option value="">-- Select Course --</option>
                {courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Pass Mark (%)</label>
              <input className="form-control" type="number" min={0} max={100} value={passMark} onChange={e => setPassMark(e.target.value)} />
            </div>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Duration (minutes)</label>
              <input className="form-control" type="number" min={1} value={duration} onChange={e => setDuration(e.target.value)} />
            </div>
            <div className="form-group" style={{ display:'flex', alignItems:'flex-end' }}>
              <span style={{ fontSize:13, color:'var(--gray-500)' }}>
                {questions.length} question{questions.length !== 1 ? 's' : ''} added
              </span>
            </div>
          </div>

          <hr style={{ margin:'20px 0', borderColor:'var(--gray-200)' }} />

          {/* ── Added Questions List ── */}
          {questions.length > 0 && (
            <div style={{ marginBottom:20 }}>
              <label className="form-label" style={{ marginBottom:8 }}>Questions</label>
              {questions.map((q, i) => (
                <div key={i} style={{ display:'flex', alignItems:'center', gap:10, padding:'8px 12px', background:'var(--gray-50, #f9fafb)', borderRadius:6, marginBottom:6 }}>
                  <span style={{ fontWeight:600, fontSize:13, minWidth:24, color:'var(--gray-500)' }}>{i + 1}.</span>
                  <span style={{ flex:1, fontSize:13, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{q.body}</span>
                  <span className="badge badge-blue" style={{ fontSize:11 }}>Ans: {q.correct_opt}</span>
                  <span style={{ fontSize:12, color:'var(--gray-400)' }}>{q.marks} mk{q.marks !== 1 ? 's' : ''}</span>
                  <button className="btn btn-secondary btn-sm" style={{ padding:'2px 8px', fontSize:11 }} onClick={() => removeQuestion(i)}>Remove</button>
                </div>
              ))}
            </div>
          )}

          {/* ── Add Question Form ── */}
          <div style={{ background:'var(--gray-50, #f9fafb)', borderRadius:8, padding:16, marginBottom:20 }}>
            <label className="form-label" style={{ marginBottom:12, fontWeight:600 }}>Add a Question</label>

            <div className="form-group">
              <label className="form-label">Question Body</label>
              <input className="form-control" value={currentQ.body} onChange={e => setCurrentQ(q => ({ ...q, body: e.target.value }))} placeholder="Enter question text" />
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Option A</label>
                <input className="form-control" value={currentQ.option_a} onChange={e => setCurrentQ(q => ({ ...q, option_a: e.target.value }))} placeholder="Option A" />
              </div>
              <div className="form-group">
                <label className="form-label">Option B</label>
                <input className="form-control" value={currentQ.option_b} onChange={e => setCurrentQ(q => ({ ...q, option_b: e.target.value }))} placeholder="Option B" />
              </div>
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Option C</label>
                <input className="form-control" value={currentQ.option_c} onChange={e => setCurrentQ(q => ({ ...q, option_c: e.target.value }))} placeholder="Option C" />
              </div>
              <div className="form-group">
                <label className="form-label">Option D</label>
                <input className="form-control" value={currentQ.option_d} onChange={e => setCurrentQ(q => ({ ...q, option_d: e.target.value }))} placeholder="Option D" />
              </div>
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Correct Answer</label>
                <select className="form-control" value={currentQ.correct_opt} onChange={e => setCurrentQ(q => ({ ...q, correct_opt: e.target.value }))}>
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                  <option value="D">D</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Marks</label>
                <input className="form-control" type="number" min={1} value={currentQ.marks} onChange={e => setCurrentQ(q => ({ ...q, marks: Number(e.target.value) }))} />
              </div>
            </div>

            <button className="btn btn-secondary" onClick={addQuestion}>+ Add Question</button>
          </div>

          {/* ── Actions ── */}
          <div style={{ display:'flex', gap:8, justifyContent:'flex-end' }}>
            <button className="btn btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : 'Save Test'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Quiz Runner (Student) ──────────────────────────────────────────────── */
function QuizRunner({ test, onFinish }) {
  const [answers, setAnswers] = useState({});
  const [current, setCurrent] = useState(0);
  const [result,  setResult]  = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [timeLeft, setTimeLeft] = useState(test.duration_min * 60);
  const qs = test.questions || [];

  // Timer
  useEffect(() => {
    if (timeLeft <= 0 || result) return;
    const t = setTimeout(() => setTimeLeft(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [timeLeft, result]);

  const formatTime = s => `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;

  const select = (qid, opt) => setAnswers(a => ({ ...a, [qid]: opt }));

  const submit = async () => {
    setSubmitting(true);
    try {
      // Transform {qid: 'A'} to [{question_id, chosen_opt}]
      const formatted = Object.entries(answers).map(([qid, opt]) => ({
        question_id: Number(qid),
        chosen_opt: opt,
      }));
      const { data } = await testsAPI.submit({
        test_id: test.id,
        answers: formatted,
      });
      setResult(data);
    } finally { setSubmitting(false); }
  };

  // Auto-submit when time runs out
  useEffect(() => {
    if (timeLeft <= 0 && !result && !submitting && Object.keys(answers).length > 0) {
      submit();
    }
  }, [timeLeft]);

  if (result) return (
    <div>
      <button className="btn btn-secondary btn-sm" style={{ marginBottom:16 }} onClick={onFinish}>← Back to Tests</button>
      <div className="card">
        <div className="card-body" style={{ textAlign:'center', padding:40 }}>
          <div style={{ fontSize:48, marginBottom:12 }}>{result.passed ? '🎉' : '😔'}</div>
          <h2 style={{ fontSize:24, fontWeight:700, marginBottom:8 }}>{result.percentage}%</h2>
          <p style={{ fontSize:16, color:'var(--gray-500)', marginBottom:16 }}>
            Score: {result.score} / {result.total_marks}
          </p>
          <span className={`badge ${result.passed ? 'badge-green' : 'badge-red'}`} style={{ fontSize:14, padding:'6px 18px' }}>
            {result.passed ? 'Passed' : 'Failed'}
          </span>
          <p style={{ marginTop:16, fontSize:13, color:'var(--gray-400)' }}>
            Pass mark: {test.pass_mark}% · Attempt #{result.attempt_no}
          </p>
          <button className="btn btn-primary" style={{ marginTop:20 }} onClick={onFinish}>View All Results</button>
        </div>
      </div>
    </div>
  );

  const q = qs[current];
  const opts = [['A', q?.option_a], ['B', q?.option_b], ['C', q?.option_c], ['D', q?.option_d]];
  const answered = Object.keys(answers).length;

  return (
    <div>
      <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:20 }}>
        <button className="btn btn-secondary btn-sm" onClick={onFinish}>← Back</button>
        <div>
          <div style={{ fontSize:15, fontWeight:600 }}>{test.title}</div>
          <div style={{ fontSize:12, color:'var(--gray-400)' }}>{test.duration_min} min · Pass: {test.pass_mark}%</div>
        </div>
        <div style={{ marginLeft:'auto', display:'flex', alignItems:'center', gap:12 }}>
          <span style={{ fontSize:13, color:'var(--gray-500)' }}>
            {answered} / {qs.length} answered
          </span>
          <span className={`badge ${timeLeft < 60 ? 'badge-red' : timeLeft < 300 ? 'badge-yellow' : 'badge-blue'}`}
                style={{ fontSize:13, padding:'4px 12px' }}>
            {formatTime(timeLeft)}
          </span>
        </div>
      </div>

      <div style={{ display:'flex', gap:6, flexWrap:'wrap', marginBottom:20 }}>
        {qs.map((q, i) => (
          <button key={q.id}
            style={{ width:32, height:32, borderRadius:6, border:'1px solid',
                     borderColor: answers[q.id] ? 'var(--primary)' : 'var(--gray-300)',
                     background: i === current ? 'var(--primary)' : answers[q.id] ? 'var(--primary-light)' : '#fff',
                     color: i === current ? '#fff' : answers[q.id] ? 'var(--primary)' : 'var(--gray-600)',
                     fontWeight:500, fontSize:12, cursor:'pointer' }}
            onClick={() => setCurrent(i)}>{i + 1}</button>
        ))}
      </div>

      {q && (
        <div className="card" style={{ marginBottom:16 }}>
          <div className="card-body">
            <div style={{ fontSize:12, color:'var(--gray-400)', marginBottom:10 }}>
              Question {current + 1} of {qs.length} · {q.marks} mark{q.marks !== 1 ? 's' : ''}
            </div>
            <div style={{ fontSize:16, fontWeight:500, marginBottom:20, lineHeight:1.5 }}>{q.body}</div>
            {opts.map(([letter, text]) => (
              <button key={letter}
                className={`quiz-option ${answers[q.id] === letter ? 'selected' : ''}`}
                onClick={() => select(q.id, letter)}>
                <div className="opt-letter">{letter}</div>
                {text}
              </button>
            ))}
          </div>
        </div>
      )}

      <div style={{ display:'flex', gap:8 }}>
        <button className="btn btn-secondary" disabled={current === 0} onClick={() => setCurrent(c => c - 1)}>← Previous</button>
        {current < qs.length - 1
          ? <button className="btn btn-primary" onClick={() => setCurrent(c => c + 1)}>Next →</button>
          : <button className="btn btn-primary" disabled={submitting || answered < qs.length} onClick={submit}>
              {submitting ? 'Submitting…' : `Submit Test (${answered}/${qs.length})`}
            </button>
        }
      </div>
    </div>
  );
}

/* ─── Main Tests Page ────────────────────────────────────────────────────── */
export default function Tests() {
  const { isAdmin } = useAuth();
  const [tests,   setTests]   = useState([]);
  const [myResults, setMyResults] = useState([]);
  const [active,  setActive]  = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const load = () =>
    Promise.all([testsAPI.list(), resultsAPI.my()])
      .then(([t, r]) => { setTests(t.data); setMyResults(r.data); })
      .finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const startTest = async id => {
    const { data } = await testsAPI.get(id);
    setActive(data);
  };

  if (loading) return <div className="loading-center"><div className="spinner"/></div>;
  if (active)  return <QuizRunner test={active} onFinish={() => { setActive(null); load(); }} />;

  const bestScore = tid => {
    const tr = myResults.filter(r => r.test_id === tid);
    return tr.length ? Math.max(...tr.map(r => Number(r.percentage))) : null;
  };
  const hasPassed = tid => myResults.some(r => r.test_id === tid && r.passed);

  return (
    <div>
      {showCreate && (
        <CreateTestModal
          onClose={() => setShowCreate(false)}
          onCreated={() => { setShowCreate(false); load(); }}
        />
      )}

      <div className="card">
        <div className="card-header">
          <span className="card-title">Available Tests ({tests.length})</span>
          {isAdmin && (
            <button className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}>+ Create Test</button>
          )}
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Test Name</th><th>Questions</th><th>Duration</th><th>Pass Mark</th><th>Best Score</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              {tests.length === 0 && (
                <tr><td colSpan={7} style={{ textAlign:'center', color:'var(--gray-400)', padding:24 }}>No tests available.</td></tr>
              )}
              {tests.map(t => {
                const best = bestScore(t.id);
                const passed = hasPassed(t.id);
                return (
                  <tr key={t.id}>
                    <td><div style={{ fontWeight:500 }}>{t.title}</div></td>
                    <td>{t.question_count}</td>
                    <td>{t.duration_min} min</td>
                    <td>{t.pass_mark}%</td>
                    <td>
                      {best !== null
                        ? <span style={{ fontWeight:600, color: best >= t.pass_mark ? 'var(--success)' : 'var(--danger)' }}>{best}%</span>
                        : <span style={{ color:'var(--gray-400)' }}>—</span>}
                    </td>
                    <td>
                      {best === null ? <span className="badge badge-gray">Not attempted</span>
                        : passed ? <span className="badge badge-green">Passed</span>
                        : <span className="badge badge-red">Failed</span>}
                    </td>
                    <td>
                      <button className="btn btn-primary btn-sm" onClick={() => startTest(t.id)}
                        disabled={t.question_count === 0}>
                        {best !== null ? 'Retry' : 'Start'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
