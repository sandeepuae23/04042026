import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm]     = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState('');

  const demos = [
    { label: 'Admin',   email: 'admin@lms.com',  pw: 'admin123' },
    { label: 'Student', email: 'sarah@lms.com',  pw: 'student123' },
  ];

  const handle = async e => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      await login(form.email, form.password);
      navigate('/dashboard');
    } catch {
      setError('Invalid email or password.');
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center',
                  justifyContent:'center', background:'var(--gray-50)' }}>
      <div style={{ width:'100%', maxWidth:420 }}>
        <div style={{ textAlign:'center', marginBottom:28 }}>
          <div style={{ fontSize:28, marginBottom:6 }}>🎓</div>
          <h1 style={{ fontSize:22, fontWeight:700, color:'var(--gray-900)' }}>LMS</h1>
          <p style={{ color:'var(--gray-500)', marginTop:4, fontSize:14 }}>Offline Learning Management System</p>
        </div>

        <div className="card">
          <div className="card-body" style={{ padding:28 }}>
            <h2 style={{ fontSize:17, fontWeight:600, marginBottom:20 }}>Sign In</h2>

            {error && <div className="alert alert-error">{error}</div>}

            <form onSubmit={handle}>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input className="form-control" type="email" required
                  value={form.email} onChange={e => setForm(f => ({...f, email:e.target.value}))}
                  placeholder="you@example.com" />
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <input className="form-control" type="password" required
                  value={form.password} onChange={e => setForm(f => ({...f, password:e.target.value}))}
                  placeholder="••••••••" />
              </div>
              <button className="btn btn-primary" type="submit" disabled={loading}
                style={{ width:'100%', justifyContent:'center', padding:'10px', marginTop:8, fontSize:14 }}>
                {loading ? 'Signing in…' : 'Sign In'}
              </button>
            </form>

            <div style={{ marginTop:20, paddingTop:18, borderTop:'1px solid var(--gray-100)' }}>
              <p style={{ fontSize:12, color:'var(--gray-400)', marginBottom:10, textAlign:'center' }}>
                Quick demo access
              </p>
              <div style={{ display:'flex', gap:8 }}>
                {demos.map(d => (
                  <button key={d.label} className="btn btn-secondary"
                    style={{ flex:1, justifyContent:'center', fontSize:12 }}
                    onClick={() => setForm({ email:d.email, password:d.pw })}>
                    {d.label} Demo
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
