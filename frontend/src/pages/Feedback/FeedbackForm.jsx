import React, { useEffect, useState } from 'react';
import { feedbackAPI, sessionsAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';

function StarRating({ value, onChange, readonly }) {
  return (
    <div className="star-rating">
      {[1,2,3,4,5].map(n => (
        <span key={n} className={`star ${n <= value ? 'filled' : ''}`}
          onClick={() => !readonly && onChange && onChange(n)}
          style={{ cursor: readonly ? 'default' : 'pointer' }}>★</span>
      ))}
      {value > 0 && <span style={{ fontSize:12, color:'var(--gray-500)', marginLeft:6, alignSelf:'center' }}>{value}/5</span>}
    </div>
  );
}

export default function Feedback() {
  const { isAdmin } = useAuth();
  const [sessions,    setSessions]    = useState([]);
  const [allFeedback, setAllFeedback] = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [form,        setForm]        = useState({ session_id:'', overall_rating:0, instructor_rating:0, content_rating:0, pace_rating:0, comments:'' });
  const [saving,      setSaving]      = useState(false);
  const [msg,         setMsg]         = useState('');

  const load = () =>
    Promise.all([sessionsAPI.list(), feedbackAPI.all()])
      .then(([s, f]) => { setSessions(s.data); setAllFeedback(f.data); })
      .finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const submit = async e => {
    e.preventDefault();
    if (!form.session_id || form.overall_rating === 0) { setMsg('error:Please select a session and give an overall rating.'); return; }
    setSaving(true);
    try {
      await feedbackAPI.submit({ ...form, session_id: Number(form.session_id) });
      setMsg('success:Feedback submitted! Thank you.');
      setForm({ session_id:'', overall_rating:0, instructor_rating:0, content_rating:0, pace_rating:0, comments:'' });
      load();
    } catch (e) {
      setMsg('error:' + (e.response?.data?.detail || 'Submission failed'));
    } finally { setSaving(false); setTimeout(() => setMsg(''), 4000); }
  };

  if (loading) return <div className="loading-center"><div className="spinner"/></div>;

  const avgRating = field => {
    const vals = allFeedback.map(f => f[field]).filter(v => v);
    return vals.length ? (vals.reduce((a,b) => a+b, 0) / vals.length).toFixed(1) : '—';
  };

  const [msgType, msgText] = msg.startsWith('error:') ? ['error', msg.slice(6)]
                           : msg.startsWith('success:') ? ['success', msg.slice(8)] : ['',''];

  return (
    <div>
      {msg && <div className={`alert ${msgType === 'error' ? 'alert-error' : 'alert-success'}`}>{msgText}</div>}

      <div className="grid-2" style={{ marginBottom:20 }}>
        {!isAdmin && (
          <div className="card">
            <div className="card-header"><span className="card-title">Submit Feedback</span></div>
            <div className="card-body">
              <form onSubmit={submit}>
                <div className="form-group">
                  <label className="form-label">Session</label>
                  <select className="form-control" value={form.session_id}
                    onChange={e => setForm(f=>({...f,session_id:e.target.value}))}>
                    <option value="">— Select a session —</option>
                    {sessions.filter(s => s.status === 'completed').map(s => (
                      <option key={s.id} value={s.id}>{s.title}</option>
                    ))}
                  </select>
                </div>
                {[
                  { key:'overall_rating',    label:'Overall Rating' },
                  { key:'instructor_rating', label:'Instructor Rating' },
                  { key:'content_rating',    label:'Content Quality' },
                  { key:'pace_rating',       label:'Pace & Difficulty' },
                ].map(({ key, label }) => (
                  <div className="form-group" key={key}>
                    <label className="form-label">{label}</label>
                    <StarRating value={form[key]} onChange={v => setForm(f=>({...f,[key]:v}))} />
                  </div>
                ))}
                <div className="form-group">
                  <label className="form-label">Comments</label>
                  <textarea className="form-control" placeholder="Share your thoughts…"
                    value={form.comments} onChange={e => setForm(f=>({...f,comments:e.target.value}))} />
                </div>
                <button type="submit" className="btn btn-primary" style={{ width:'100%', justifyContent:'center' }} disabled={saving}>
                  {saving ? 'Submitting…' : 'Submit Feedback'}
                </button>
              </form>
            </div>
          </div>
        )}

        <div className={`card ${isAdmin ? '' : ''}`}>
          <div className="card-header"><span className="card-title">Feedback Summary</span></div>
          <div className="card-body">
            <div style={{ fontSize:13, color:'var(--gray-500)', marginBottom:16 }}>
              {allFeedback.length} total response{allFeedback.length !== 1 ? 's' : ''} collected
            </div>
            {[
              { label:'Overall Rating',    field:'overall_rating' },
              { label:'Instructor Rating', field:'instructor_rating' },
              { label:'Content Quality',   field:'content_rating' },
              { label:'Pace & Difficulty', field:'pace_rating' },
            ].map(({ label, field }) => {
              const avg = parseFloat(avgRating(field));
              const pct = isNaN(avg) ? 0 : avg / 5 * 100;
              return (
                <div key={field} style={{ marginBottom:16 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:6 }}>
                    <span style={{ fontSize:13 }}>{label}</span>
                    <span style={{ fontSize:13, fontWeight:600 }}>{isNaN(avg) ? '—' : avg}/5</span>
                  </div>
                  <div className="progress-wrap">
                    <div className="progress-bar" style={{ width:`${pct}%`, background: pct>=80?'var(--success)':pct>=60?'#f59e0b':'var(--danger)' }}/>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><span className="card-title">All Feedback</span></div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Session ID</th><th>Overall</th><th>Instructor</th><th>Content</th><th>Pace</th><th>Comments</th><th>Date</th></tr>
            </thead>
            <tbody>
              {allFeedback.length === 0 && (
                <tr><td colSpan={7} style={{ textAlign:'center', color:'var(--gray-400)', padding:24 }}>No feedback yet.</td></tr>
              )}
              {allFeedback.map(f => (
                <tr key={f.id}>
                  <td>Session #{f.session_id}</td>
                  <td><StarRating value={f.overall_rating} readonly /></td>
                  <td>{f.instructor_rating || '—'}</td>
                  <td>{f.content_rating || '—'}</td>
                  <td>{f.pace_rating || '—'}</td>
                  <td style={{ maxWidth:200, fontSize:12, color:'var(--gray-500)' }}>
                    {f.comments ? (f.comments.length > 60 ? f.comments.slice(0,60)+'…' : f.comments) : '—'}
                  </td>
                  <td style={{ fontSize:12, color:'var(--gray-400)' }}>
                    {new Date(f.submitted_at).toLocaleDateString('en-GB',{day:'2-digit',month:'short'})}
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
