import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { courseDetailAPI, enrollmentsAPI } from '../../api';

function formatDuration(totalMin) {
  const hours = Math.floor(totalMin / 60);
  const minutes = totalMin % 60;
  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h`;
  return `${minutes}m`;
}

function formatLessonTime(durationMin) {
  const mins = Math.floor(durationMin);
  const secs = Math.round((durationMin - mins) * 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function contentTypeIcon(type) {
  if (type === 'video') return '\uD83C\uDFAC';
  if (type === 'article') return '\uD83D\uDCC4';
  if (type === 'quiz') return '\uD83D\uDCDD';
  return '\uD83C\uDFAC';
}

export default function CourseOverview() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [enrolling, setEnrolling] = useState(false);
  const [enrolled, setEnrolled] = useState(false);
  const [enrollMsg, setEnrollMsg] = useState('');
  const [expandedSections, setExpandedSections] = useState(new Set());
  const [hoveredSection, setHoveredSection] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    courseDetailAPI.get(courseId)
      .then(r => {
        setCourse(r.data);
      })
      .catch(err => {
        if (err.response && err.response.status === 404) {
          setError('not_found');
        } else {
          setError('unknown');
        }
      })
      .finally(() => setLoading(false));
  }, [courseId]);

  useEffect(() => {
    enrollmentsAPI.my()
      .then(r => {
        const found = r.data.some(e => String(e.course_id) === String(courseId));
        setEnrolled(found);
      })
      .catch(() => {});
  }, [courseId]);

  const handleEnroll = async () => {
    setEnrolling(true);
    try {
      await enrollmentsAPI.enroll(courseId);
      setEnrolled(true);
      setEnrollMsg('Enrolled successfully! Redirecting...');
      setTimeout(() => {
        setEnrollMsg('');
        navigate(`/courses/${courseId}`);
      }, 1000);
    } catch (err) {
      alert('Failed to enroll. Please try again.');
    } finally {
      setEnrolling(false);
    }
  };

  const toggleSection = (sectionId) => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      if (next.has(sectionId)) {
        next.delete(sectionId);
      } else {
        next.add(sectionId);
      }
      return next;
    });
  };

  const toggleAllSections = () => {
    if (!course || !course.sections) return;
    const allIds = course.sections.map(s => s.id);
    const allExpanded = allIds.every(id => expandedSections.has(id));
    if (allExpanded) {
      setExpandedSections(new Set());
    } else {
      setExpandedSections(new Set(allIds));
    }
  };

  const allExpanded = course && course.sections && course.sections.length > 0 &&
    course.sections.every(s => expandedSections.has(s.id));

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <div className="spinner" />
      </div>
    );
  }

  if (error === 'not_found' || (!course && !loading)) {
    return (
      <div style={{ padding: 48, textAlign: 'center' }}>
        <div style={{ fontSize: 64, marginBottom: 16 }}>404</div>
        <h2 style={{ fontSize: 20, fontWeight: 600, color: 'var(--gray-800)', marginBottom: 8 }}>
          Course not found
        </h2>
        <p style={{ fontSize: 14, color: 'var(--gray-400)', marginBottom: 24 }}>
          The course you are looking for does not exist or has been removed.
        </p>
        <button className="btn btn-primary" onClick={() => navigate('/enrollments')}>
          Browse Courses
        </button>
      </div>
    );
  }

  if (error === 'unknown') {
    return (
      <div style={{ padding: 48, textAlign: 'center' }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>&#9888;&#65039;</div>
        <h2 style={{ fontSize: 20, fontWeight: 600, color: 'var(--gray-800)', marginBottom: 8 }}>
          Something went wrong
        </h2>
        <p style={{ fontSize: 14, color: 'var(--gray-400)', marginBottom: 24 }}>
          Unable to load course details. Please try again later.
        </p>
        <button className="btn btn-primary" onClick={() => window.location.reload()}>
          Retry
        </button>
      </div>
    );
  }

  const totalHours = course.total_hours || 0;
  const totalDurationFormatted = formatDuration(course.total_duration_min || 0);
  const sections = course.sections || [];
  const learningOutcomes = course.learning_outcomes || [];
  const requirements = course.requirements || [];
  const tags = course.tags || [];
  const relatedCourses = course.related_courses || [];

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>

      {/* ====== 1. Hero Header ====== */}
      <div style={{
        background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
        borderRadius: 12,
        padding: '32px 36px',
        marginBottom: 28,
        color: '#fff',
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 12 }}>
          {course.category && (
            <span style={{
              display: 'inline-block',
              padding: '4px 12px',
              borderRadius: 20,
              fontSize: 11,
              fontWeight: 600,
              background: 'rgba(167, 139, 250, 0.25)',
              color: '#c4b5fd',
              border: '1px solid rgba(167, 139, 250, 0.4)',
            }}>
              {course.category}
            </span>
          )}
        </div>

        <h1 style={{
          fontSize: 24,
          fontWeight: 700,
          color: '#fff',
          marginBottom: 16,
          lineHeight: 1.3,
        }}>
          {course.title}
        </h1>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          fontSize: 13,
          color: 'rgba(255,255,255,0.7)',
          marginBottom: 24,
          flexWrap: 'wrap',
        }}>
          <span>{course.enrollment_count || 0} enrolled</span>
          <span style={{ color: 'rgba(255,255,255,0.3)' }}>&middot;</span>
          <span>{course.total_lessons || 0} lessons</span>
          <span style={{ color: 'rgba(255,255,255,0.3)' }}>&middot;</span>
          <span>{totalHours}h total</span>
        </div>

        {enrolled ? (
          <button
            className="btn btn-primary"
            onClick={() => navigate(`/courses/${courseId}`)}
            style={{
              padding: '12px 32px',
              fontSize: 15,
              fontWeight: 600,
              borderRadius: 8,
              minWidth: 160,
            }}
          >
            Go to Course
          </button>
        ) : (
          <button
            className="btn btn-primary"
            onClick={handleEnroll}
            disabled={enrolling}
            style={{
              padding: '12px 32px',
              fontSize: 15,
              fontWeight: 600,
              borderRadius: 8,
              minWidth: 160,
            }}
          >
            {enrolling ? 'Enrolling...' : 'Enroll Now'}
          </button>
        )}
        {enrollMsg && (
          <div style={{
            marginTop: 14,
            padding: '10px 18px',
            borderRadius: 8,
            background: 'rgba(34,197,94,0.2)',
            color: '#4ade80',
            fontSize: 14,
            fontWeight: 500,
          }}>
            {enrollMsg}
          </div>
        )}
      </div>

      {/* ====== 2. What you'll learn ====== */}
      {learningOutcomes.length > 0 && (
        <div className="card" style={{ marginBottom: 28 }}>
          <div className="card-body" style={{ padding: 24 }}>
            <h2 style={{
              fontSize: 18,
              fontWeight: 700,
              color: 'var(--gray-900)',
              marginBottom: 20,
            }}>
              What you'll learn
            </h2>
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '12px 24px',
            }}>
              {learningOutcomes.map((outcome, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    background: 'rgba(139, 92, 246, 0.12)',
                    color: '#7c3aed',
                    fontSize: 12,
                    fontWeight: 700,
                    flexShrink: 0,
                    marginTop: 1,
                  }}>
                    &#10003;
                  </span>
                  <span style={{ fontSize: 13, color: 'var(--gray-700)', lineHeight: 1.5 }}>
                    {outcome}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ====== 3. Explore related topics (Tags) ====== */}
      {tags.length > 0 && (
        <div style={{ marginBottom: 28 }}>
          <h2 style={{
            fontSize: 18,
            fontWeight: 700,
            color: 'var(--gray-900)',
            marginBottom: 14,
          }}>
            Explore related topics
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {tags.map((tag, idx) => (
              <span key={idx} style={{
                display: 'inline-block',
                padding: '6px 16px',
                borderRadius: 20,
                fontSize: 13,
                fontWeight: 500,
                color: 'var(--gray-700)',
                border: '1px solid var(--gray-200)',
                background: 'var(--gray-50)',
                cursor: 'default',
              }}>
                {tag}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* ====== 4. This course includes ====== */}
      <div className="card" style={{ marginBottom: 28 }}>
        <div className="card-body" style={{ padding: 24 }}>
          <h2 style={{
            fontSize: 18,
            fontWeight: 700,
            color: 'var(--gray-900)',
            marginBottom: 20,
          }}>
            This course includes
          </h2>
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '14px 32px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 18 }}>{'\uD83C\uDFA5'}</span>
              <span style={{ fontSize: 13, color: 'var(--gray-700)' }}>
                {totalHours} hours on-demand video
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 18 }}>{'\uD83D\uDCC4'}</span>
              <span style={{ fontSize: 13, color: 'var(--gray-700)' }}>
                {course.total_articles || 0} articles
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 18 }}>{'\uD83D\uDCBB'}</span>
              <span style={{ fontSize: 13, color: 'var(--gray-700)' }}>
                {course.total_exercises || 0} coding exercises
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 18 }}>{'\uD83D\uDCC1'}</span>
              <span style={{ fontSize: 13, color: 'var(--gray-700)' }}>
                {course.total_resources || 0} downloadable resources
              </span>
            </div>
            {course.has_certificate && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 18 }}>{'\uD83C\uDFC6'}</span>
                <span style={{ fontSize: 13, color: 'var(--gray-700)' }}>
                  Certificate of completion
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ====== 5. Course content (Accordion) ====== */}
      {sections.length > 0 && (
        <div style={{ marginBottom: 28 }}>
          <h2 style={{
            fontSize: 18,
            fontWeight: 700,
            color: 'var(--gray-900)',
            marginBottom: 14,
          }}>
            Course content
          </h2>

          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 12,
          }}>
            <span style={{ fontSize: 13, color: 'var(--gray-500)' }}>
              {course.total_sections || sections.length} sections &middot; {course.total_lessons || 0} lectures &middot; {totalDurationFormatted} total length
            </span>
            <button
              onClick={toggleAllSections}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 600,
                color: '#7c3aed',
                padding: '4px 0',
              }}
            >
              {allExpanded ? 'Collapse all sections' : 'Expand all sections'}
            </button>
          </div>

          <div style={{
            border: '1px solid var(--gray-200)',
            borderRadius: 8,
            overflow: 'hidden',
          }}>
            {sections.map((section, sIdx) => {
              const isExpanded = expandedSections.has(section.id);
              const isHovered = hoveredSection === section.id;
              const sectionLessons = section.lessons || [];

              return (
                <div key={section.id}>
                  {/* Section Header */}
                  <div
                    onClick={() => toggleSection(section.id)}
                    onMouseEnter={() => setHoveredSection(section.id)}
                    onMouseLeave={() => setHoveredSection(null)}
                    style={{
                      padding: '16px 18px',
                      borderBottom: '1px solid var(--gray-200)',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      background: isHovered ? 'var(--gray-50)' : (isExpanded ? '#faf5ff' : '#fff'),
                      transition: 'background 0.15s ease',
                      userSelect: 'none',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                      <span style={{
                        fontSize: 10,
                        color: 'var(--gray-500)',
                        transition: 'transform 0.2s ease',
                        display: 'inline-block',
                        transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)',
                      }}>
                        &#9660;
                      </span>
                      <span style={{
                        fontSize: 14,
                        fontWeight: 600,
                        color: 'var(--gray-900)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}>
                        {section.title}
                      </span>
                    </div>
                    <span style={{
                      fontSize: 12,
                      color: 'var(--gray-400)',
                      flexShrink: 0,
                      marginLeft: 12,
                    }}>
                      {section.lecture_count || sectionLessons.length} lectures &middot; {section.duration_min || 0}min
                    </span>
                  </div>

                  {/* Section Lessons */}
                  {isExpanded && (
                    <div style={{
                      background: '#fff',
                      borderBottom: '1px solid var(--gray-200)',
                    }}>
                      {sectionLessons.length === 0 && (
                        <div style={{ padding: '12px 18px 12px 44px', fontSize: 13, color: 'var(--gray-400)' }}>
                          No lectures in this section.
                        </div>
                      )}
                      {sectionLessons.map((lesson) => (
                        <div
                          key={lesson.id}
                          style={{
                            padding: '10px 18px 10px 44px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            borderBottom: '1px solid var(--gray-100)',
                            fontSize: 13,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
                            <span style={{ fontSize: 14 }}>
                              {contentTypeIcon(lesson.content_type)}
                            </span>
                            <span style={{
                              color: 'var(--gray-700)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}>
                              {lesson.title}
                            </span>
                            {lesson.is_free && (
                              <span style={{
                                fontSize: 11,
                                fontWeight: 600,
                                color: '#7c3aed',
                                marginLeft: 4,
                                flexShrink: 0,
                              }}>
                                Preview
                              </span>
                            )}
                          </div>
                          <span style={{
                            fontSize: 12,
                            color: 'var(--gray-400)',
                            flexShrink: 0,
                            marginLeft: 12,
                          }}>
                            {formatLessonTime(lesson.duration_min || 0)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ====== 6. Requirements ====== */}
      {requirements.length > 0 && (
        <div style={{ marginBottom: 28 }}>
          <h2 style={{
            fontSize: 18,
            fontWeight: 700,
            color: 'var(--gray-900)',
            marginBottom: 14,
          }}>
            Requirements
          </h2>
          <ul style={{ margin: 0, paddingLeft: 0, listStyle: 'none' }}>
            {requirements.map((req, idx) => (
              <li key={idx} style={{
                fontSize: 13,
                color: 'var(--gray-700)',
                lineHeight: 1.6,
                paddingLeft: 18,
                position: 'relative',
                marginBottom: 6,
              }}>
                <span style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  color: 'var(--gray-400)',
                  fontSize: 14,
                }}>
                  &bull;
                </span>
                {req}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* ====== 7. Description ====== */}
      {course.description && (
        <div style={{ marginBottom: 28 }}>
          <h2 style={{
            fontSize: 18,
            fontWeight: 700,
            color: 'var(--gray-900)',
            marginBottom: 14,
          }}>
            Description
          </h2>
          <p style={{
            fontSize: 14,
            color: 'var(--gray-600)',
            lineHeight: 1.7,
            whiteSpace: 'pre-wrap',
            margin: 0,
          }}>
            {course.description}
          </p>
        </div>
      )}

      {/* ====== 8. More Courses ====== */}
      {relatedCourses.length > 0 && (
        <div style={{ marginBottom: 40 }}>
          <h2 style={{
            fontSize: 18,
            fontWeight: 700,
            color: 'var(--gray-900)',
            marginBottom: 14,
          }}>
            More Courses
          </h2>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 16,
          }}>
            {relatedCourses.map((rc) => (
              <div
                key={rc.id}
                className="card"
                onClick={() => navigate(`/course-overview/${rc.id}`)}
                style={{
                  cursor: 'pointer',
                  transition: 'box-shadow 0.2s ease, transform 0.2s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,0.1)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = '';
                  e.currentTarget.style.transform = '';
                }}
              >
                <div className="card-body" style={{ padding: 18 }}>
                  <h3 style={{
                    fontSize: 14,
                    fontWeight: 600,
                    color: 'var(--gray-900)',
                    marginBottom: 10,
                    lineHeight: 1.4,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                  }}>
                    {rc.title}
                  </h3>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    {rc.category && (
                      <span className="badge" style={{
                        fontSize: 10,
                        padding: '3px 8px',
                        borderRadius: 12,
                        background: 'rgba(139, 92, 246, 0.1)',
                        color: '#7c3aed',
                        fontWeight: 600,
                      }}>
                        {rc.category}
                      </span>
                    )}
                    <span style={{ fontSize: 11, color: 'var(--gray-400)' }}>
                      {rc.lesson_count || 0} lessons
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
