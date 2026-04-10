import React, { useEffect, useState } from 'react';
import { announcementsAPI, enrollmentsAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import ConfirmModal from '../../components/ConfirmModal';

export default function AnnouncementPage() {
  const { isAdmin, isInstructor } = useAuth();
  const canPost = isAdmin || isInstructor;
  const [announcements, setAnnouncements] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', course_id: '', is_pinned: false });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [confirmModal, setConfirmModal] = useState(null);

  const load = () =>
    Promise.all([announcementsAPI.list(), enrollmentsAPI.courses()])
      .then(([a, c]) => { setAnnouncements(a.data); setCourses(c.data); })
      .finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      await announcementsAPI.create({
        ...form,
        course_id: form.course_id ? Number(form.course_id) : null,
      });
      setMsg('success:Announcement posted!');
      setForm({ title: '', content: '', course_id: '', is_pinned: false });
      setShowForm(false);
      load();
    } catch (e) {
      setMsg('error:' + (e.response?.data?.detail || 'Post failed'));
    } finally { setSaving(false); setTimeout(() => setMsg(''), 3000); }
  };

  const deleteAnn = (id) => {
    setConfirmModal({
      title: 'Delete Announcement',
      message: 'Are you sure you want to delete this announcement? This action cannot be undone.',
      confirmText: 'Delete',
      onConfirm: async () => {
        setConfirmModal(null);
        await announcementsAPI.delete(id);
        load();
      },
    });
  };

  if (loading) return <div className="loading-center"><div className="spinner"/></div>;

  const [msgType, msgText] = msg.startsWith('error:') ? ['error', msg.slice(6)]
    : msg.startsWith('success:') ? ['success', msg.slice(8)] : ['', ''];

  return (
    <div>
      {msg && <div className={`alert ${msgType === 'error' ? 'alert-error' : 'alert-success'}`}>{msgText}</div>}

      {canPost && !showForm && (
        <div style={{ marginBottom: 16 }}>
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ New Announcement</button>
        </div>
      )}

      {showForm && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-header">
            <span className="card-title">New Announcement</span>
            <button className="btn btn-secondary btn-sm" onClick={() => setShowForm(false)}>✕</button>
          </div>
          <div className="card-body">
            <form onSubmit={submit}>
              <div className="form-group">
                <label className="form-label">Title</label>
                <input className="form-control" required value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Content</label>
                <textarea className="form-control" required value={form.content}
                  onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
                  placeholder="Write your announcement..." />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Course (optional)</label>
                  <select className="form-control" value={form.course_id}
                    onChange={e => setForm(f => ({ ...f, course_id: e.target.value }))}>
                    <option value="">Global (all students)</option>
                    {courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Pin to top</label>
                  <select className="form-control" value={form.is_pinned ? 'yes' : 'no'}
                    onChange={e => setForm(f => ({ ...f, is_pinned: e.target.value === 'yes' }))}>
                    <option value="no">No</option>
                    <option value="yes">Yes</option>
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Posting...' : 'Post Announcement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {announcements.length === 0 ? (
        <div className="card">
          <div className="card-body" style={{ textAlign: 'center', padding: 40, color: 'var(--gray-400)' }}>
            No announcements yet.
          </div>
        </div>
      ) : (
        announcements.map(a => (
          <div key={a.id} className="card" style={{ marginBottom: 14 }}>
            <div className="card-body" style={{ padding: '16px 20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    {a.is_pinned && <span style={{ fontSize: 14 }}>📌</span>}
                    <h3 style={{ fontSize: 15, fontWeight: 600, color: 'var(--gray-900)' }}>{a.title}</h3>
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--gray-600)', lineHeight: 1.6, marginBottom: 10 }}>
                    {a.content}
                  </p>
                  <div style={{ display: 'flex', gap: 12, fontSize: 11, color: 'var(--gray-400)' }}>
                    <span>By {a.author_name}</span>
                    <span>{a.course_title || 'Global'}</span>
                    <span>{new Date(a.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                  </div>
                </div>
                {canPost && (
                  <button className="btn btn-secondary btn-sm" style={{ color: 'var(--danger)', fontSize: 11 }}
                    onClick={() => deleteAnn(a.id)}>Delete</button>
                )}
              </div>
            </div>
          </div>
        ))
      )}
      {confirmModal && <ConfirmModal {...confirmModal} onCancel={() => setConfirmModal(null)} danger />}
    </div>
  );
}
