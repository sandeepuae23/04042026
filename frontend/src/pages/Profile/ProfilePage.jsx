import React, { useEffect, useState, useRef } from 'react';
import { usersAPI, uploadsAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';

export default function ProfilePage() {
  const { user: authUser, login } = useAuth();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const fileRef = useRef(null);

  useEffect(() => {
    usersAPI.me().then(r => {
      setProfile(r.data);
      setForm({ name: r.data.name, bio: r.data.bio || '', avatar_url: r.data.avatar_url || '' });
    }).finally(() => setLoading(false));
  }, []);

  const handleAvatar = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { data } = await uploadsAPI.file(file);
      const baseUrl = process.env.REACT_APP_API_URL || 'http://192.168.1.179:8000';
      setForm(f => ({ ...f, avatar_url: `${baseUrl}${data.url}` }));
    } catch { setMsg('error:Avatar upload failed'); setTimeout(() => setMsg(''), 3000); }
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await usersAPI.update(profile.id, form);
      setProfile(data);
      // Update localStorage
      const u = JSON.parse(localStorage.getItem('user') || '{}');
      u.name = data.name;
      localStorage.setItem('user', JSON.stringify(u));
      setMsg('success:Profile updated!');
    } catch (e) {
      setMsg('error:' + (e.response?.data?.detail || 'Update failed'));
    } finally { setSaving(false); setTimeout(() => setMsg(''), 3000); }
  };

  if (loading) return <div className="loading-center"><div className="spinner"/></div>;

  const initials = profile?.name?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'U';
  const [msgType, msgText] = msg.startsWith('error:') ? ['error', msg.slice(6)]
    : msg.startsWith('success:') ? ['success', msg.slice(8)] : ['', ''];

  return (
    <div style={{ maxWidth: 600, margin: '0 auto' }}>
      {msg && <div className={`alert ${msgType === 'error' ? 'alert-error' : 'alert-success'}`}>{msgText}</div>}

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header"><span className="card-title">My Profile</span></div>
        <div className="card-body">
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 24 }}>
            <div style={{ position: 'relative' }}>
              {form.avatar_url ? (
                <img src={form.avatar_url} alt="Avatar"
                  style={{ width: 80, height: 80, borderRadius: '50%', objectFit: 'cover' }} />
              ) : (
                <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'var(--primary-light)',
                              color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                              fontSize: 24, fontWeight: 700 }}>
                  {initials}
                </div>
              )}
              <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatar} />
              <button className="btn btn-secondary btn-sm"
                style={{ position: 'absolute', bottom: -4, right: -4, padding: '2px 6px', fontSize: 10, borderRadius: '50%' }}
                onClick={() => fileRef.current?.click()}>
                📷
              </button>
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 600 }}>{profile.name}</div>
              <div style={{ fontSize: 13, color: 'var(--gray-400)' }}>{profile.email}</div>
              <span className={`badge ${profile.role === 'admin' ? 'badge-blue' : profile.role === 'instructor' ? 'badge-yellow' : 'badge-green'}`}
                style={{ marginTop: 4 }}>{profile.role}</span>
            </div>
          </div>

          <form onSubmit={save}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-control" required value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Bio</label>
              <textarea className="form-control" value={form.bio}
                onChange={e => setForm(f => ({ ...f, bio: e.target.value }))}
                placeholder="Tell us about yourself..." />
            </div>
            <div className="form-group">
              <label className="form-label">Avatar URL</label>
              <input className="form-control" value={form.avatar_url}
                onChange={e => setForm(f => ({ ...f, avatar_url: e.target.value }))}
                placeholder="https://... or upload above" />
            </div>
            <button type="submit" className="btn btn-primary" disabled={saving}
              style={{ width: '100%', justifyContent: 'center' }}>
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><span className="card-title">Account Info</span></div>
        <div className="card-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
            <span style={{ fontSize: 13, color: 'var(--gray-500)' }}>Email</span>
            <span style={{ fontSize: 13, fontWeight: 500 }}>{profile.email}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
            <span style={{ fontSize: 13, color: 'var(--gray-500)' }}>Role</span>
            <span style={{ fontSize: 13, fontWeight: 500, textTransform: 'capitalize' }}>{profile.role}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, color: 'var(--gray-500)' }}>Joined</span>
            <span style={{ fontSize: 13, fontWeight: 500 }}>
              {new Date(profile.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
