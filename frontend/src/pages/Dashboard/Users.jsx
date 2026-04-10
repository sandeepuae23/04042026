import React, { useEffect, useState } from 'react';
import { usersAPI } from '../../api';

function UserModal({ user, onClose, onSave }) {
  const [form, setForm] = useState(user || { name:'', email:'', password:'', role:'student' });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const submit = async e => {
    e.preventDefault(); setSaving(true); setErr('');
    try {
      if (user?.id) await usersAPI.update(user.id, { name:form.name, role:form.role, is_active:form.is_active });
      else          await usersAPI.create(form);
      onSave();
    } catch (e) {
      setErr(e.response?.data?.detail || 'Save failed');
    } finally { setSaving(false); }
  };

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.45)', display:'flex',
                  alignItems:'center', justifyContent:'center', zIndex:1000 }}>
      <div className="card" style={{ width:'100%', maxWidth:420 }}>
        <div className="card-header">
          <span className="card-title">{user?.id ? 'Edit User' : 'Add User'}</span>
          <button className="btn btn-secondary btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="card-body">
          {err && <div className="alert alert-error">{err}</div>}
          <form onSubmit={submit}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-control" required value={form.name}
                onChange={e => setForm(f=>({...f,name:e.target.value}))} />
            </div>
            {!user?.id && (
              <>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input type="email" className="form-control" required value={form.email}
                    onChange={e => setForm(f=>({...f,email:e.target.value}))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Password</label>
                  <input type="password" className="form-control" required value={form.password}
                    onChange={e => setForm(f=>({...f,password:e.target.value}))} />
                </div>
              </>
            )}
            <div className="form-group">
              <label className="form-label">Role</label>
              <select className="form-control" value={form.role}
                onChange={e => setForm(f=>({...f,role:e.target.value}))}>
                <option value="student">Student</option>
                <option value="instructor">Instructor</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            {user?.id && (
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-control" value={form.is_active ? 'active' : 'inactive'}
                  onChange={e => setForm(f=>({...f,is_active:e.target.value==='active'}))}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            )}
            <div style={{ display:'flex', gap:8, justifyContent:'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save User'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function Users() {
  const [users,   setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal,   setModal]   = useState(null);
  const [search,  setSearch]  = useState('');

  const load = () => usersAPI.list().then(r => setUsers(r.data)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const filtered = users.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="loading-center"><div className="spinner"/></div>;

  return (
    <div>
      <div className="metrics-grid" style={{ gridTemplateColumns:'repeat(3,1fr)', marginBottom:20 }}>
        <div className="metric-card"><div className="metric-label">Total Users</div><div className="metric-value">{users.length}</div></div>
        <div className="metric-card"><div className="metric-label">Students</div><div className="metric-value">{users.filter(u=>u.role==='student').length}</div></div>
        <div className="metric-card"><div className="metric-label">Active</div><div className="metric-value">{users.filter(u=>u.is_active).length}</div></div>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">All Users ({filtered.length})</span>
          <div style={{ display:'flex', gap:8 }}>
            <input className="form-control" style={{ width:200, padding:'5px 10px' }}
              placeholder="Search users…" value={search} onChange={e => setSearch(e.target.value)} />
            <button className="btn btn-primary btn-sm" onClick={() => setModal({})}>+ Add User</button>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Joined</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {filtered.map(u => (
                <tr key={u.id}>
                  <td>
                    <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                      <div className="avatar" style={{ fontSize:11 }}>
                        {u.name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase()}
                      </div>
                      <span style={{ fontWeight:500 }}>{u.name}</span>
                    </div>
                  </td>
                  <td style={{ color:'var(--gray-500)', fontSize:13 }}>{u.email}</td>
                  <td><span className={`badge ${u.role==='admin'?'badge-blue':'badge-gray'}`}>{u.role}</span></td>
                  <td><span className={`badge ${u.is_active?'badge-green':'badge-red'}`}>{u.is_active ? 'Active' : 'Inactive'}</span></td>
                  <td style={{ fontSize:12, color:'var(--gray-400)' }}>
                    {new Date(u.created_at).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})}
                  </td>
                  <td>
                    <button className="btn btn-secondary btn-sm" onClick={() => setModal(u)}>Edit</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modal !== null && (
        <UserModal user={modal.id ? modal : null} onClose={() => setModal(null)} onSave={() => { setModal(null); load(); }} />
      )}
    </div>
  );
}
