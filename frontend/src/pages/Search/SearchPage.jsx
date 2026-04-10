import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { searchAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';

export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  const [results, setResults] = useState({ courses: [], lessons: [], users: [] });
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('courses');

  useEffect(() => {
    if (!q) return;
    setLoading(true);
    searchAPI.search(q)
      .then(r => setResults(r.data))
      .catch(() => setResults({ courses: [], lessons: [], users: [] }))
      .finally(() => setLoading(false));
  }, [q]);

  const tabs = [
    { key: 'courses', label: `Courses (${results.courses.length})` },
    { key: 'lessons', label: `Lessons (${results.lessons.length})` },
    ...(isAdmin ? [{ key: 'users', label: `Users (${results.users.length})` }] : []),
  ];

  const totalResults = results.courses.length + results.lessons.length + results.users.length;

  return (
    <div>
      <div style={{ padding: 24 }}>
        <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 4, color: 'var(--gray-900)' }}>
          Search Results
        </h2>
        <p style={{ fontSize: 13, color: 'var(--gray-500)', marginBottom: 20 }}>
          {q ? `Showing results for "${q}"` : 'Enter a search term'}
          {!loading && q && ` - ${totalResults} result${totalResults !== 1 ? 's' : ''} found`}
        </p>

        {loading && (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
            <div className="spinner" style={{
              width: 36, height: 36, border: '3px solid var(--gray-200)',
              borderTopColor: 'var(--primary)', borderRadius: '50%',
              animation: 'spin 0.8s linear infinite'
            }} />
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          </div>
        )}

        {!loading && q && (
          <>
            {/* Tabs */}
            <div style={{ display: 'flex', gap: 0, borderBottom: '2px solid var(--gray-100)', marginBottom: 20 }}>
              {tabs.map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  style={{
                    padding: '10px 20px', fontSize: 13, fontWeight: 500,
                    border: 'none', background: 'none', cursor: 'pointer',
                    color: activeTab === tab.key ? 'var(--primary)' : 'var(--gray-500)',
                    borderBottom: activeTab === tab.key ? '2px solid var(--primary)' : '2px solid transparent',
                    marginBottom: -2,
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Courses Tab */}
            {activeTab === 'courses' && (
              <div>
                {results.courses.length === 0 && (
                  <div style={{ textAlign: 'center', padding: 40, color: 'var(--gray-400)', fontSize: 14 }}>
                    No courses found for "{q}"
                  </div>
                )}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
                  {results.courses.map(course => (
                    <div
                      key={course.id}
                      className="card"
                      onClick={() => navigate(`/course-overview/${course.id}`)}
                      style={{ padding: 16, cursor: 'pointer', transition: 'box-shadow 0.2s' }}
                      onMouseEnter={e => e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)'}
                      onMouseLeave={e => e.currentTarget.style.boxShadow = ''}
                    >
                      <h3 style={{ fontSize: 15, fontWeight: 600, color: 'var(--gray-900)', marginBottom: 6 }}>
                        {course.title}
                      </h3>
                      {course.category && (
                        <span style={{
                          fontSize: 11, background: 'var(--primary-light)', color: 'var(--primary)',
                          padding: '2px 8px', borderRadius: 99, fontWeight: 500, marginBottom: 8, display: 'inline-block'
                        }}>
                          {course.category}
                        </span>
                      )}
                      <p style={{ fontSize: 12, color: 'var(--gray-500)', marginTop: 6, lineHeight: 1.5 }}>
                        {course.description ? course.description.slice(0, 120) + (course.description.length > 120 ? '...' : '') : 'No description'}
                      </p>
                      <div style={{ fontSize: 11, color: 'var(--gray-400)', marginTop: 10 }}>
                        {course.lesson_count} lesson{course.lesson_count !== 1 ? 's' : ''}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Lessons Tab */}
            {activeTab === 'lessons' && (
              <div>
                {results.lessons.length === 0 && (
                  <div style={{ textAlign: 'center', padding: 40, color: 'var(--gray-400)', fontSize: 14 }}>
                    No lessons found for "{q}"
                  </div>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {results.lessons.map(lesson => (
                    <div key={lesson.id} className="card" style={{ padding: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--gray-900)' }}>
                            {lesson.title}
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--gray-500)', marginTop: 2 }}>
                            {lesson.course_title}
                          </div>
                          {lesson.description && (
                            <p style={{ fontSize: 12, color: 'var(--gray-400)', marginTop: 4, lineHeight: 1.4 }}>
                              {lesson.description.slice(0, 100) + (lesson.description.length > 100 ? '...' : '')}
                            </p>
                          )}
                        </div>
                        <span style={{
                          fontSize: 11, background: 'var(--gray-100)', color: 'var(--gray-600)',
                          padding: '3px 10px', borderRadius: 99, textTransform: 'capitalize', flexShrink: 0
                        }}>
                          {lesson.content_type}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Users Tab (admin only) */}
            {activeTab === 'users' && isAdmin && (
              <div>
                {results.users.length === 0 && (
                  <div style={{ textAlign: 'center', padding: 40, color: 'var(--gray-400)', fontSize: 14 }}>
                    No users found for "{q}"
                  </div>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {results.users.map(user => (
                    <div key={user.id} className="card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div className="avatar" style={{ width: 36, height: 36, fontSize: 13 }}>
                        {user.name?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--gray-900)' }}>
                          {user.name}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--gray-500)' }}>
                          {user.email}
                        </div>
                      </div>
                      <span style={{
                        fontSize: 11, background: 'var(--gray-100)', color: 'var(--gray-600)',
                        padding: '3px 10px', borderRadius: 99, textTransform: 'capitalize'
                      }}>
                        {user.role}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {!loading && !q && (
          <div style={{ textAlign: 'center', padding: 60, color: 'var(--gray-400)', fontSize: 14 }}>
            Use the search bar in the top navigation to search for courses, lessons, and more.
          </div>
        )}
      </div>
    </div>
  );
}
