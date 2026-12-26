
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import StudentRegistration from './pages/StudentRegistration';
import TeacherRegistration from './pages/TeacherRegistration';
import TeacherDashboard from './pages/TeacherDashboard';
import StudentDashboard from './pages/StudentDashboard';
import AttendanceHistory from './pages/AttendanceHistory';
import Students from './pages/Students';
import Attendance from './pages/Attendance';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import ActivateAccount from './pages/ActivateAccount';


import { getRoleFromToken } from './services/authService.js';

function getDashboardPath(role) {
  switch (role) {
    case 'ADMIN':
      return '/dashboard';
    case 'TEACHER':
      return '/teacher-dashboard';
    case 'STUDENT':
      return '/student-dashboard';
    default:
      return '/login';
  }
}

function ProtectedRoute({ children, allowedRoles }) {
  const token = sessionStorage.getItem('jwtToken');

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  const role = getRoleFromToken();

  if (!role) {
    sessionStorage.removeItem('jwtToken');
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={getDashboardPath(role)} replace />;
  }

  return children;
}

function RoleDashboardRedirect() {
  const token = sessionStorage.getItem('jwtToken');

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  const role = getRoleFromToken();

  if (!role) {
    sessionStorage.removeItem('jwtToken');
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={getDashboardPath(role)} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Login */}
        <Route path="/login" element={<Login />} />

        {/* Redirect users to their role-specific dashboard */}
        <Route path="/" element={<RoleDashboardRedirect />} />

        {/* Admin dashboard */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        {/* Teacher dashboard */}
        <Route
          path="/teacher-dashboard"
          element={
            <ProtectedRoute allowedRoles={['TEACHER']}>
              <TeacherDashboard />
            </ProtectedRoute>
          }
        />

        {/* Student dashboard */}
        <Route
          path="/student-dashboard"
          element={
            <ProtectedRoute allowedRoles={['STUDENT']}>
              <StudentDashboard />
            </ProtectedRoute>
          }
        />

        {/* Admin: student management */}
        <Route
          path="/students"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <Students />
            </ProtectedRoute>
          }
        />

        <Route
          path="/students/register"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <StudentRegistration />
            </ProtectedRoute>
          }
        />

        {/* Admin: teacher registration */}
        <Route
          path="/teachers/register"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <TeacherRegistration />
            </ProtectedRoute>
          }
        />

        {/* Attendance history */}
        <Route
          path="/attendance-history/:studentId"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'TEACHER', 'STUDENT']}>
              <AttendanceHistory />
            </ProtectedRoute>
          }
        />

        {/* Admin and teacher attendance */}
        <Route
          path="/attendance"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'TEACHER']}>
              <Attendance />
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'TEACHER']}>
              <Reports />
            </ProtectedRoute>
          }
        />

        {/* Admin settings */}
        <Route
          path="/settings"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <Settings />
            </ProtectedRoute>
          }
        />

        {/* Public account activation */}
        <Route
          path="/activate-account"
          element={<ActivateAccount />}
        />

        {/* Unknown routes */}
        <Route path="*" element={<RoleDashboardRedirect />} />
      </Routes>
    </BrowserRouter>
  );
}
