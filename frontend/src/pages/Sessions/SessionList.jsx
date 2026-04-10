import React, { useEffect, useState } from 'react';
import { sessionsAPI, attendanceAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import ConfirmModal from '../../components/ConfirmModal';

const STATUS_BADGE = { completed:'badge-green', active:'badge-blue', upcoming:'badge-yellow', cancelled:'badge-gray' };

function SessionModal({ session, onClose, onSave }) {
  const [form, setForm] = useState(session || {
    title:'', instructor:'', description:'', status:'upcoming',
    start_time: new Date().toISOString().slice(0,16),
    end_time:   new Date(Date.now()+3600000).toISOString().slice(0,16),
  });
  const [saving, setSaving] = useState(false);

  const submit = async e => {
    e.preventDefault(); setSaving(true);
    try {
      if (session?.id) await sessionsAPI.update(session.id, form);
      else             await sessionsAPI.create(form);
      onSave();
    } finally { setSaving(false); }
  };

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.45)', display:'flex',
                  alignItems:'center', justifyContent:'center', zIndex:1000 }}>
      <div className="card" style={{ width:'100%', maxWidth:520, maxHeight:'90vh', overflowY:'auto' }}>
        <div className="card-header">
          <span className="card-title">{session?.id ? 'Edit Session' : 'New Session'}</span>
          <button className="btn btn-secondary btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="card-body">
          <form onSubmit={submit}>
            <div className="form-group">
              <label className="form-label">Title</label>
              <input className="form-control" required value={form.title}
                onChange={e => setForm(f=>({...f,title:e.target.value}))} />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Instructor</label>
                <input className="form-control" value={form.instructor||''}
                  onChange={e => setForm(f=>({...f,instructor:e.target.value}))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-control" value={form.status}
                  onChange={e => setForm(f=>({...f,status:e.target.value}))}>
                  <option value="upcoming">Upcoming</option>
                  <option value="active">Active</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Start Time</label>
                <input type="datetime-local" className="form-control" required value={form.start_time?.slice(0,16)||''}
                  onChange={e => setForm(f=>({...f,start_time:e.target.value}))} />
              </div>
              <div className="form-group">
                <label className="form-label">End Time</label>
                <input type="datetime-local" className="form-control" required value={form.end_time?.slice(0,16)||''}
                  onChange={e => setForm(f=>({...f,end_time:e.target.value}))} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-control" value={form.description||''}
                onChange={e => setForm(f=>({...f,description:e.target.value}))} />
            </div>
            <div style={{ display:'flex', gap:8, justifyContent:'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save Session'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function Sessions() {
  const { isAdmin, user } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [modal, setModal]       = useState(null); // null | {} | session obj
  const [msg, setMsg]           = useState('');
  const [confirmModal, setConfirmModal] = useState(null);

  const load = () => sessionsAPI.list().then(r => setSessions(r.data)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const deleteSession = (id) => {
    setConfirmModal({
      title: 'Delete Session',
      message: 'Are you sure you want to delete this session? This action cannot be undone.',
      confirmText: 'Delete',
      onConfirm: async () => {
        setConfirmModal(null);
        await sessionsAPI.delete(id);
        load();
      },
    });
  };

  const checkIn = async id => {
    try { await attendanceAPI.checkin(id); setMsg('✅ Checked in successfully!'); }
    catch (e) { setMsg('⚠️ ' + (e.response?.data?.detail || 'Check-in failed')); }
    setTimeout(() => setMsg(''), 3000);
  };

  const checkOut = async id => {
    try { await attendanceAPI.checkout(id); setMsg('✅ Checked out successfully!'); }
    catch (e) { setMsg('⚠️ ' + (e.response?.data?.detail || 'Check-out failed')); }
    setTimeout(() => setMsg(''), 3000);
  };

  if (loading) return <div className="loading-center"><div className="spinner"/></div>;

  return (
    <div>
      {msg && <div className={`alert ${msg.startsWith('✅') ? 'alert-success' : 'alert-error'}`}>{msg}</div>}
      <div className="card">
        <div className="card-header">
          <span className="card-title">Training Sessions ({sessions.length})</span>
          {isAdmin && (
            <button className="btn btn-primary btn-sm" onClick={() => setModal({})}>+ New Session</button>
          )}
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Session Title</th><th>Instructor</th>
                <th>Start</th><th>Duration</th>
                <th>Status</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map(s => (
                <tr key={s.id}>
                  <td>
                    <div style={{ fontWeight:500 }}>{s.title}</div>
                    {s.description && <div style={{ fontSize:11, color:'var(--gray-400)', marginTop:2 }}>{s.description.slice(0,60)}…</div>}
                  </td>
                  <td>{s.instructor || '—'}</td>
                  <td style={{ fontSize:12 }}>{new Date(s.start_time).toLocaleString('en-GB',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}</td>
                  <td>{s.duration_hrs ? `${s.duration_hrs}h` : '—'}</td>
                  <td><span className={`badge ${STATUS_BADGE[s.status] || 'badge-gray'}`}>{s.status}</span></td>
                  <td>
                    <div style={{ display:'flex', gap:6 }}>
                      {isAdmin ? (
                        <>
                          <button className="btn btn-secondary btn-sm" onClick={() => setModal(s)}>Edit</button>
                          <button className="btn btn-secondary btn-sm" style={{ color:'var(--danger)' }}
                            onClick={() => deleteSession(s.id)}>Delete</button>
                        </>
                      ) : (
                        (s.status === 'active' || s.status === 'completed') ? (
                          <>
                            <button className="btn btn-primary btn-sm" onClick={() => checkIn(s.id)}>Check In</button>
                            <button className="btn btn-secondary btn-sm" onClick={() => checkOut(s.id)}>Check Out</button>
                          </>
                        ) : (
                          <span style={{ fontSize:12, color:'var(--gray-400)' }}>
                            {s.status === 'upcoming' ? 'Not started' : s.status}
                          </span>
                        )
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {modal !== null && (
        <SessionModal
          session={modal.id ? modal : null}
          onClose={() => setModal(null)}
          onSave={() => { setModal(null); load(); }}
        />
      )}
      {confirmModal && <ConfirmModal {...confirmModal} onCancel={() => setConfirmModal(null)} danger />}
    </div>
  );
}
