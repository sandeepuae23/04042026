import api from './axios';

// ── Auth ──────────────────────────────────────────────────────────────────────
export const authAPI = {
  login:    (email, password) => api.post('/auth/login', { email, password }),
  register: (data) => api.post('/auth/register', data),
  refresh:  ()     => api.post('/auth/refresh'),
  changePassword: (old_password, new_password) =>
    api.post('/auth/change-password', { old_password, new_password }),
  resetPassword: (user_id, new_password) =>
    api.post('/auth/reset-password', { user_id, new_password }),
};

// ── Users ─────────────────────────────────────────────────────────────────────
export const usersAPI = {
  list:   ()       => api.get('/users/'),
  me:     ()       => api.get('/users/me'),
  get:    (id)     => api.get(`/users/${id}`),
  create: (data)   => api.post('/users/', data),
  update: (id, d)  => api.put(`/users/${id}`, d),
  delete: (id)     => api.delete(`/users/${id}`),
};

// ── Sessions ──────────────────────────────────────────────────────────────────
export const sessionsAPI = {
  list:   (params) => api.get('/sessions/', { params }),
  get:    (id)     => api.get(`/sessions/${id}`),
  create: (data)   => api.post('/sessions/', data),
  update: (id, d)  => api.put(`/sessions/${id}`, d),
  delete: (id)     => api.delete(`/sessions/${id}`),
};

// ── Attendance ────────────────────────────────────────────────────────────────
export const attendanceAPI = {
  checkin:     (session_id) => api.post('/attendance/checkin',  { session_id }),
  checkout:    (session_id) => api.post('/attendance/checkout', { session_id }),
  my:          ()           => api.get('/attendance/my'),
  mySummary:   ()           => api.get('/attendance/summary/me'),
  forUser:     (uid)        => api.get(`/attendance/user/${uid}`),
};

// ── Tests ─────────────────────────────────────────────────────────────────────
export const testsAPI = {
  list:   ()        => api.get('/tests/'),
  get:    (id)      => api.get(`/tests/${id}`),
  create: (data)    => api.post('/tests/', data),
  submit: (data)    => api.post('/tests/submit', data),
};

// ── Results ───────────────────────────────────────────────────────────────────
export const resultsAPI = {
  my:      ()    => api.get('/results/me'),
  forUser: (uid) => api.get(`/results/user/${uid}`),
  all:     ()    => api.get('/results/all'),
  stats:   (uid) => api.get(`/results/stats/${uid}`),
};

// ── Feedback ──────────────────────────────────────────────────────────────────
export const feedbackAPI = {
  submit:  (data) => api.post('/feedback/', data),
  my:      ()     => api.get('/feedback/my'),
  all:     ()     => api.get('/feedback/all'),
  summary: (sid)  => api.get(`/feedback/summary/${sid}`),
};

// ── Enrollments ───────────────────────────────────────────────────────────────
export const enrollmentsAPI = {
  enroll:    (course_id) => api.post('/enrollments/', { course_id }),
  my:        ()          => api.get('/enrollments/my'),
  courses:   ()          => api.get('/enrollments/courses'),
  unenroll:  (id)        => api.delete(`/enrollments/${id}`),
  all:       ()          => api.get('/enrollments/all'),
};

// ── Notifications ─────────────────────────────────────────────────────────────
export const notificationsAPI = {
  my:          ()   => api.get('/notifications/my'),
  unreadCount: ()   => api.get('/notifications/unread-count'),
  markRead:    (id) => api.put(`/notifications/${id}/read`),
  markAllRead: ()   => api.put('/notifications/read-all'),
  delete:      (id) => api.delete(`/notifications/${id}`),
};

// ── Certificates ──────────────────────────────────────────────────────────────
export const certificatesAPI = {
  eligible: ()   => api.get('/certificates/eligible'),
  generate: (cid) => api.get(`/certificates/generate/${cid}`),
};

// ── Lessons / Course Content ──────────────────────────────────────────────────
export const lessonsAPI = {
  forCourse:      (courseId)  => api.get(`/lessons/course/${courseId}`),
  updateProgress: (data)     => api.post('/lessons/progress', data),
  markComplete:   (lessonId) => api.post(`/lessons/complete/${lessonId}`),
  create:         (data)     => api.post('/lessons/', data),
  update:         (id, data) => api.put(`/lessons/${id}`, data),
  delete:         (id)       => api.delete(`/lessons/${id}`),
};

// ── Uploads ───────────────────────────────────────────────────────────────────
export const uploadsAPI = {
  video: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post('/uploads/video', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  file: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post('/uploads/file', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
};

// ── Course Import (DOCX) ──────────────────────────────────────────────────────
export const courseImportAPI = {
  preview: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post('/course-import/preview', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  import: (file, title, description, category) => {
    const fd = new FormData();
    fd.append('file', file);
    if (title) fd.append('course_title', title);
    if (description) fd.append('course_description', description);
    if (category) fd.append('category', category);
    return api.post('/course-import/import', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  importToExisting: (courseId, file) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post(`/course-import/import-to-existing/${courseId}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
};

// ── AI Assistant ──────────────────────────────────────────────────────────────
export const aiAPI = {
  chat:    (data) => api.post('/ai/chat', data),
  suggest: (data) => api.post('/ai/suggest', data),
  generateCourseMeta: (data) => api.post('/ai/generate-course-meta', data),
  parseDocument: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post('/ai/parse-document', fd);
  },
};

// ── Time Tracking ─────────────────────────────────────────────────────────────
export const timeTrackingAPI = {
  recordLogin:    ()     => api.post('/time-tracking/login'),
  recordLogout:   ()     => api.post('/time-tracking/logout'),
  startView:      (data) => api.post('/time-tracking/course-view/start', data),
  endView:        (data) => api.post('/time-tracking/course-view/end', data),
  heartbeat:      (data) => api.post('/time-tracking/heartbeat', data),
  myStats:        ()     => api.get('/time-tracking/my-stats'),
  myDaily:        (days) => api.get('/time-tracking/daily-attendance/me', { params: { days: days || 30 } }),
  adminAll:       ()     => api.get('/time-tracking/admin/all'),
  adminUser:      (id)   => api.get(`/time-tracking/admin/user/${id}`),
  adminDaily:     (days) => api.get('/time-tracking/admin/daily-attendance', { params: { days: days || 7 } }),
};

// ── Course Detail ─────────────────────────────────────────────────
export const courseDetailAPI = {
  get: (id) => api.get(`/enrollments/courses/${id}/detail`),
};

// ── Approvals ─────────────────────────────────────────────────────────────────
export const approvalsAPI = {
  request: (data) => api.post('/approvals/request', data),
  pending: () => api.get('/approvals/pending'),
  history: () => api.get('/approvals/history'),
  my: () => api.get('/approvals/my'),
  approve: (id) => api.put(`/approvals/${id}/approve`),
  reject: (id, comments) => api.put(`/approvals/${id}/reject`, { comments }),
};

// ── Admin Courses ─────────────────────────────────────────────────────────────
export const adminCoursesAPI = {
  list:   ()          => api.get('/enrollments/admin/courses'),
  create: (data)      => api.post('/enrollments/admin/courses', data),
  update: (id, data)  => api.put(`/enrollments/admin/courses/${id}`, data),
  delete: (id)        => api.delete(`/enrollments/admin/courses/${id}`),
};

// ── Discussions ───────────────────────────────────────────────────────────────
export const discussionsAPI = {
  forLesson: (lessonId) => api.get(`/discussions/lesson/${lessonId}`),
  create:    (data)     => api.post('/discussions/', data),
  markAnswer:(id)       => api.put(`/discussions/${id}/mark-answer`),
  delete:    (id)       => api.delete(`/discussions/${id}`),
};

// ── Assignments ───────────────────────────────────────────────────────────────
export const assignmentsAPI = {
  forCourse:      (cid) => api.get(`/assignments/course/${cid}`),
  all:            ()    => api.get('/assignments/all'),
  create:         (data)=> api.post('/assignments/', data),
  update:         (id, data) => api.put(`/assignments/${id}`, data),
  delete:         (id)  => api.delete(`/assignments/${id}`),
  submit:         (data)=> api.post('/assignments/submit', data),
  mySubmissions:  ()    => api.get('/assignments/my-submissions'),
  submissions:    (aid) => api.get(`/assignments/submissions/${aid}`),
  grade:          (sid, data) => api.put(`/assignments/grade/${sid}`, data),
};

// ── Notes ─────────────────────────────────────────────────────────────────────
export const notesAPI = {
  forLesson: (lid) => api.get(`/notes/lesson/${lid}`),
  my:        ()    => api.get('/notes/my'),
  bookmarks: ()    => api.get('/notes/bookmarks'),
  create:    (data)=> api.post('/notes/', data),
  update:    (id, data) => api.put(`/notes/${id}`, data),
  delete:    (id)  => api.delete(`/notes/${id}`),
};

// ── Search ───────────────────────────────────────────────────────────────────
export const searchAPI = {
  search: (q) => api.get('/search', { params: { q } }),
};

// ── Announcements ─────────────────────────────────────────────────────────────
export const announcementsAPI = {
  list:     ()     => api.get('/announcements/'),
  forCourse:(cid)  => api.get(`/announcements/course/${cid}`),
  create:   (data) => api.post('/announcements/', data),
  delete:   (id)   => api.delete(`/announcements/${id}`),
};
