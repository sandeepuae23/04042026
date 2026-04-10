import React, { useEffect, useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { notificationsAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';

const titles = {
  '/dashboard':    'Dashboard',
  '/sessions':     'Sessions',
  '/users':        'User Management',
  '/attendance':   'Attendance',
  '/progress':     'My Progress',
  '/tests':        'Tests & Quizzes',
  '/results':      'Results',
  '/feedback':     'Feedback',
  '/reports':      'Reports',
  '/enrollments':  'My Courses',
  '/certificates':   'Certificates',
  '/course-content': 'Course Content',
  '/profile':        'My Profile',
  '/assignments':    'Assignments',
  '/announcements':  'Announcements',
  '/calendar':       'Calendar',
  '/analytics':      'Analytics',
  '/wishlist':       'Wishlist',
  '/learning-paths': 'Learning Paths',
  '/audit-logs':     'Audit Logs',
  '/approvals':         'Approvals',
  '/student-tracking':  'Student Tracking',
  '/ai-assistant':   'AI Learning Assistant',
};

export default function Topbar({ onToggleSidebar, darkMode, onToggleDark }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const title = titles[pathname] || 'LMS';
  const [searchQ, setSearchQ] = useState('');
  const handleSearch = (e) => {
    if (e.key === 'Enter' && searchQ.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQ.trim())}`);
    }
  };
  const today = new Date().toLocaleDateString('en-US', { weekday:'long', year:'numeric', month:'long', day:'numeric' });

  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [showPanel, setShowPanel] = useState(false);
  const panelRef = useRef(null);

  useEffect(() => {
    if (!user) return;
    notificationsAPI.unreadCount().then(r => setUnread(r.data.count)).catch(() => {});
  }, [pathname, user]);

  const openPanel = async () => {
    if (showPanel) { setShowPanel(false); return; }
    try {
      const r = await notificationsAPI.my();
      setNotifications(r.data);
    } catch {}
    setShowPanel(true);
  };

  const markRead = async (id) => {
    await notificationsAPI.markRead(id);
    setNotifications(ns => ns.map(n => n.id === id ? {...n, is_read: true} : n));
    setUnread(c => Math.max(0, c - 1));
  };

  const markAllRead = async () => {
    await notificationsAPI.markAllRead();
    setNotifications(ns => ns.map(n => ({...n, is_read: true})));
    setUnread(0);
  };

  // Close panel on outside click
  useEffect(() => {
    const handler = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) setShowPanel(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const typeIcon = { info:'ℹ️', success:'✅', warning:'⚠️', reminder:'🔔' };

  return (
    <header className="topbar">
      <div style={{ display:'flex', alignItems:'center', gap:12 }}>
        <button className="hamburger-btn" onClick={onToggleSidebar}>☰</button>
        <div>
          <h1 style={{ fontSize:17, fontWeight:600, color:'var(--gray-900)' }}>{title}</h1>
          <p style={{ fontSize:12, color:'var(--gray-400)', marginTop:1 }}>{today}</p>
        </div>
      </div>
      <div style={{ display:'flex', alignItems:'center', gap:10 }}>
        {/* Search bar */}
        <div style={{ position:'relative', display:'flex', alignItems:'center' }}>
          <span style={{ position:'absolute', left:8, fontSize:13, color:'var(--gray-400)', pointerEvents:'none' }}>
            &#128269;
          </span>
          <input
            type="text"
            placeholder="Search..."
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            onKeyDown={handleSearch}
            style={{
              width: 200, padding:'6px 10px 6px 30px', fontSize: 13,
              border:'1px solid var(--gray-200)', borderRadius:6,
              background:'var(--gray-50)', color:'var(--gray-800)',
              outline:'none',
            }}
          />
        </div>

        {/* Dark mode toggle */}
        <button className="btn btn-secondary btn-sm" onClick={onToggleDark}
          title={darkMode ? 'Light mode' : 'Dark mode'}
          style={{ padding:'6px 10px', fontSize:14 }}>
          {darkMode ? '☀️' : '🌙'}
        </button>

        {/* Notifications */}
        <div style={{ position:'relative' }} ref={panelRef}>
          <button className="btn btn-secondary btn-sm" onClick={openPanel}
            style={{ padding:'6px 10px', fontSize:14, position:'relative' }}>
            🔔
            {unread > 0 && (
              <span style={{ position:'absolute', top:-4, right:-4, background:'var(--danger)',
                             color:'#fff', fontSize:9, fontWeight:700, width:16, height:16,
                             borderRadius:'50%', display:'flex', alignItems:'center',
                             justifyContent:'center' }}>
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </button>

          {showPanel && (
            <div className="notification-panel">
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center',
                            padding:'12px 14px', borderBottom:'1px solid var(--gray-100)' }}>
                <span style={{ fontSize:14, fontWeight:600 }}>Notifications</span>
                {unread > 0 && (
                  <button className="btn btn-secondary btn-sm" style={{ fontSize:11, padding:'2px 8px' }}
                    onClick={markAllRead}>Mark all read</button>
                )}
              </div>
              <div style={{ maxHeight:350, overflowY:'auto' }}>
                {notifications.length === 0 && (
                  <div style={{ padding:24, textAlign:'center', color:'var(--gray-400)', fontSize:13 }}>
                    No notifications
                  </div>
                )}
                {notifications.map(n => (
                  <div key={n.id}
                    style={{ padding:'10px 14px', borderBottom:'1px solid var(--gray-50)',
                             background: n.is_read ? 'transparent' : 'var(--primary-light)',
                             cursor:'pointer' }}
                    onClick={() => !n.is_read && markRead(n.id)}>
                    <div style={{ display:'flex', gap:8, alignItems:'flex-start' }}>
                      <span style={{ fontSize:14 }}>{typeIcon[n.type] || '📌'}</span>
                      <div style={{ flex:1 }}>
                        <div style={{ fontSize:12, fontWeight: n.is_read ? 400 : 600 }}>{n.title}</div>
                        {n.message && (
                          <div style={{ fontSize:11, color:'var(--gray-500)', marginTop:2 }}>{n.message}</div>
                        )}
                        <div style={{ fontSize:10, color:'var(--gray-400)', marginTop:4 }}>
                          {new Date(n.created_at).toLocaleString('en-GB', {day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}
                        </div>
                      </div>
                      {!n.is_read && <div style={{ width:8, height:8, borderRadius:'50%', background:'var(--primary)', flexShrink:0, marginTop:4 }} />}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div style={{ fontSize:12, color:'var(--gray-500)',
                      background:'var(--gray-100)', padding:'4px 10px',
                      borderRadius:99, border:'1px solid var(--gray-200)' }}>
          🟢 API Connected
        </div>
      </div>
    </header>
  );
}
