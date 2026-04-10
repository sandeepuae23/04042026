import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '../context/AuthContext';
import ProtectedRoute from '../components/layout/ProtectedRoute';

import Login              from '../pages/Auth/Login';
import AdminDashboard     from '../pages/Dashboard/AdminDashboard';
import UserDashboard      from '../pages/Dashboard/UserDashboard';
import InstructorDashboard from '../pages/Dashboard/InstructorDashboard';
import SessionList        from '../pages/Sessions/SessionList';
import AttendanceLog      from '../pages/Attendance/AttendanceLog';
import CourseProgress     from '../pages/Progress/CourseProgress';
import TestList           from '../pages/Tests/TestList';
import ResultView         from '../pages/Tests/ResultView';
import FeedbackForm       from '../pages/Feedback/FeedbackForm';
import Users              from '../pages/Dashboard/Users';
import Reports            from '../pages/Dashboard/Reports';
import EnrollmentPage     from '../pages/Enrollments/EnrollmentPage';
import CertificatePage    from '../pages/Certificates/CertificatePage';
import CourseDetail       from '../pages/Courses/CourseDetail';
import CourseManagement   from '../pages/Admin/CourseManagement';
import ProfilePage        from '../pages/Profile/ProfilePage';
import AssignmentPage     from '../pages/Assignments/AssignmentPage';
import AnnouncementPage   from '../pages/Announcements/AnnouncementPage';
import CalendarPage       from '../pages/Calendar/CalendarPage';
import AnalyticsPage      from '../pages/Analytics/AnalyticsPage';
import WishlistPage       from '../pages/Wishlist/WishlistPage';
import LearningPathPage   from '../pages/LearningPaths/LearningPathPage';
import AuditLogPage       from '../pages/Admin/AuditLogPage';
import ApprovalsPage      from '../pages/Admin/ApprovalsPage';
import StudentTrackingPage from '../pages/Admin/StudentTrackingPage';
import AIAssistantPage    from '../pages/AI/AIAssistantPage';
import CourseOverview     from '../pages/Courses/CourseOverview';
import SearchPage         from '../pages/Search/SearchPage';

function DashboardRoute() {
  const { isAdmin, isInstructor } = useAuth();
  if (isAdmin) return <AdminDashboard />;
  if (isInstructor) return <InstructorDashboard />;
  return <UserDashboard />;
}

export default function AppRouter() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          <Route path="/dashboard" element={
            <ProtectedRoute><DashboardRoute /></ProtectedRoute>
          }/>
          <Route path="/sessions" element={
            <ProtectedRoute><SessionList /></ProtectedRoute>
          }/>
          <Route path="/attendance" element={
            <ProtectedRoute><AttendanceLog /></ProtectedRoute>
          }/>
          <Route path="/progress" element={
            <ProtectedRoute><CourseProgress /></ProtectedRoute>
          }/>
          <Route path="/tests" element={
            <ProtectedRoute><TestList /></ProtectedRoute>
          }/>
          <Route path="/results" element={
            <ProtectedRoute><ResultView /></ProtectedRoute>
          }/>
          <Route path="/feedback" element={
            <ProtectedRoute><FeedbackForm /></ProtectedRoute>
          }/>
          <Route path="/enrollments" element={
            <ProtectedRoute><EnrollmentPage /></ProtectedRoute>
          }/>
          <Route path="/certificates" element={
            <ProtectedRoute><CertificatePage /></ProtectedRoute>
          }/>
          <Route path="/courses/:courseId" element={
            <ProtectedRoute><CourseDetail /></ProtectedRoute>
          }/>
          <Route path="/course-overview/:courseId" element={
            <ProtectedRoute><CourseOverview /></ProtectedRoute>
          }/>
          <Route path="/calendar" element={
            <ProtectedRoute><CalendarPage /></ProtectedRoute>
          }/>
          <Route path="/wishlist" element={
            <ProtectedRoute><WishlistPage /></ProtectedRoute>
          }/>
          <Route path="/learning-paths" element={
            <ProtectedRoute><LearningPathPage /></ProtectedRoute>
          }/>
          <Route path="/profile" element={
            <ProtectedRoute><ProfilePage /></ProtectedRoute>
          }/>
          <Route path="/assignments" element={
            <ProtectedRoute><AssignmentPage /></ProtectedRoute>
          }/>
          <Route path="/announcements" element={
            <ProtectedRoute><AnnouncementPage /></ProtectedRoute>
          }/>
          <Route path="/users" element={
            <ProtectedRoute adminOnly><Users /></ProtectedRoute>
          }/>
          <Route path="/reports" element={
            <ProtectedRoute adminOnly><Reports /></ProtectedRoute>
          }/>
          <Route path="/course-content" element={
            <ProtectedRoute><CourseManagement /></ProtectedRoute>
          }/>
          <Route path="/analytics" element={
            <ProtectedRoute adminOnly><AnalyticsPage /></ProtectedRoute>
          }/>
          <Route path="/audit-logs" element={
            <ProtectedRoute adminOnly><AuditLogPage /></ProtectedRoute>
          }/>

          <Route path="/approvals" element={
            <ProtectedRoute adminOnly><ApprovalsPage /></ProtectedRoute>
          }/>
          <Route path="/student-tracking" element={
            <ProtectedRoute adminOnly><StudentTrackingPage /></ProtectedRoute>
          }/>
          <Route path="/search" element={
            <ProtectedRoute><SearchPage /></ProtectedRoute>
          }/>
          <Route path="/ai-assistant" element={
            <ProtectedRoute><AIAssistantPage /></ProtectedRoute>
          }/>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
