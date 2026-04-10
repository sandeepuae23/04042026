import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const adminNav = [
  { group: 'Overview', items: [
    { to: '/dashboard',  icon: '📊', label: 'Dashboard' },
    { to: '/calendar',   icon: '📅', label: 'Calendar' },
    { to: '/analytics',  icon: '📈', label: 'Analytics' },
  ]},
  { group: 'Management', items: [
    { to: '/course-content',  icon: '📚', label: 'Course Content' },
    { to: '/learning-paths',  icon: '🛤️', label: 'Learning Paths' },
    { to: '/sessions',        icon: '🎓', label: 'Sessions' },
    { to: '/assignments',     icon: '📋', label: 'Assignments' },
    { to: '/users',           icon: '👥', label: 'Users' },
    { to: '/approvals',         icon: '✅', label: 'Approvals' },
    { to: '/student-tracking', icon: '📊', label: 'Student Tracking' },
  ]},
  { group: 'Insights', items: [
    { to: '/attendance',    icon: '✅', label: 'Attendance' },
    { to: '/tests',         icon: '📝', label: 'Tests' },
    { to: '/results',       icon: '🏆', label: 'Results' },
    { to: '/feedback',      icon: '💬', label: 'Feedback' },
    { to: '/reports',       icon: '📊', label: 'Reports' },
    { to: '/announcements', icon: '📢', label: 'Announcements' },
    { to: '/audit-logs',    icon: '🔍', label: 'Audit Logs' },
  ]},
];

const instructorNav = [
  { group: 'Overview', items: [
    { to: '/dashboard', icon: '📊', label: 'Dashboard' },
    { to: '/calendar',  icon: '📅', label: 'Calendar' },
  ]},
  { group: 'Teaching', items: [
    { to: '/course-content', icon: '📚', label: 'Course Content' },
    { to: '/sessions',    icon: '🎓', label: 'My Sessions' },
    { to: '/assignments', icon: '📋', label: 'Assignments' },
    { to: '/tests',       icon: '📝', label: 'Tests' },
    { to: '/results',     icon: '🏆', label: 'Results' },
    { to: '/feedback',    icon: '💬', label: 'Feedback' },
    { to: '/announcements', icon: '📢', label: 'Announcements' },
  ]},
  { group: 'Tracking', items: [
    { to: '/attendance', icon: '✅', label: 'Attendance' },
  ]},
];

const userNav = [
  { group: 'Overview', items: [
    { to: '/dashboard',      icon: '🏠', label: 'Dashboard' },
    { to: '/calendar',       icon: '📅', label: 'Calendar' },
    { to: '/announcements',  icon: '📢', label: 'Announcements' },
  ]},
  { group: 'Learning', items: [
    { to: '/enrollments',    icon: '📚', label: 'My Courses' },
    { to: '/learning-paths', icon: '🛤️', label: 'Learning Paths' },
    { to: '/sessions',       icon: '🎓', label: 'Sessions' },
    { to: '/attendance',     icon: '✅', label: 'My Attendance' },
    { to: '/assignments',    icon: '📋', label: 'Assignments' },
    { to: '/progress',       icon: '📈', label: 'My Progress' },
  ]},
  { group: 'Assessment', items: [
    { to: '/tests',          icon: '📝', label: 'Tests & Quizzes' },
    { to: '/results',        icon: '🏆', label: 'My Results' },
    { to: '/certificates',   icon: '🎓', label: 'Certificates' },
    { to: '/feedback',       icon: '💬', label: 'Feedback' },
  ]},
  { group: 'Account', items: [
    { to: '/wishlist', icon: '❤️', label: 'Wishlist' },
    { to: '/profile',  icon: '👤', label: 'My Profile' },
  ]},
];

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const nav = isAdmin ? adminNav : user?.role === 'instructor' ? instructorNav : userNav;

  const initials = user?.name?.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase() || 'U';

  return (
    <>
      {isOpen && <div className="sidebar-overlay" onClick={onClose} />}
      <aside className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-logo">
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
            <div>
              <div className="logo-text">LMS</div>
              <div className="logo-sub">Offline Learning Platform</div>
            </div>
            <button className="sidebar-close-btn" onClick={onClose}>✕</button>
          </div>
        </div>

        <div style={{ padding: '12px 12px 0' }}>
          <div style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 4px',
                        borderBottom:'1px solid var(--gray-100)', marginBottom:4 }}>
            <div className="avatar">{initials}</div>
            <div>
              <div style={{ fontSize:13, fontWeight:600, color:'var(--gray-800)' }}>{user?.name}</div>
              <div style={{ fontSize:11, color:'var(--gray-400)', textTransform:'capitalize' }}>{user?.role}</div>
            </div>
          </div>
        </div>

        <nav style={{ flex:1, padding:'4px 0', overflowY:'auto' }}>
          {nav.map(section => (
            <div key={section.group} className="nav-section">
              <div className="nav-section-label">{section.group}</div>
              {section.items.map(item => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  onClick={onClose}
                >
                  <span className="nav-icon">{item.icon}</span>
                  {item.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div style={{ padding:'12px 16px', borderTop:'1px solid var(--gray-100)' }}>
          <button className="btn btn-secondary" style={{ width:'100%', justifyContent:'center' }}
            onClick={() => { logout(); navigate('/login'); }}>
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}
