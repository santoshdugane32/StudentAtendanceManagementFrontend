import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';

vi.mock('../pages/Login', () => ({ default: () => <div>STUB: Login</div> }));
vi.mock('../pages/Dashboard', () => ({ default: () => <div>STUB: Admin Dashboard</div> }));
vi.mock('../pages/TeacherDashboard', () => ({ default: () => <div>STUB: Teacher Dashboard</div> }));
vi.mock('../pages/StudentDashboard', () => ({ default: () => <div>STUB: Student Dashboard</div> }));
vi.mock('../pages/Students', () => ({ default: () => <div>STUB: Students</div> }));
vi.mock('../pages/StudentRegistration', () => ({
  default: () => <div>STUB: Student Registration</div>,
}));
vi.mock('../pages/TeacherRegistration', () => ({
  default: () => <div>STUB: Teacher Registration</div>,
}));
vi.mock('../pages/Attendance', () => ({ default: () => <div>STUB: Attendance</div> }));
vi.mock('../pages/AttendanceHistory', () => ({
  default: () => <div>STUB: Attendance History</div>,
}));
vi.mock('../pages/Reports', () => ({ default: () => <div>STUB: Reports</div> }));
vi.mock('../pages/Settings', () => ({ default: () => <div>STUB: Settings</div> }));
vi.mock('../pages/ActivateAccount', () => ({ default: () => <div>STUB: Activate Account</div> }));

function makeFakeJwt(role) {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(JSON.stringify({ sub: 'user@test.local', role }))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `${header}.${payload}.signature`;
}

function renderAt(path) {
  window.history.pushState({}, '', path);
  return render(<App />);
}

describe('App protected routes and role redirects', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it.each([
    '/',
    '/dashboard',
    '/teacher-dashboard',
    '/student-dashboard',
    '/students',
    '/students/register',
    '/teachers/register',
    '/attendance',
    '/attendance-history/1',
    '/reports',
    '/settings',
    '/nonexistent-route',
  ])('redirects unauthenticated access to %s to /login', (path) => {
    renderAt(path);

    expect(screen.getByText('STUB: Login')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/login');
  });

  it('clears malformed token without a readable role and redirects to /login', () => {
    sessionStorage.setItem('jwtToken', 'not-a-valid-jwt');
    renderAt('/dashboard');

    expect(screen.getByText('STUB: Login')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/login');
    expect(sessionStorage.getItem('jwtToken')).toBeNull();
  });

  it('allows public access to /activate-account without authentication', () => {
    renderAt('/activate-account?token=abc');

    expect(screen.getByText('STUB: Activate Account')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/activate-account');
  });

  it('redirects ADMIN from / to /dashboard and allows admin routes while blocking other dashboards', () => {
    sessionStorage.setItem('jwtToken', makeFakeJwt('ADMIN'));

    const { unmount } = renderAt('/');
    expect(screen.getByText('STUB: Admin Dashboard')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/dashboard');
    unmount();

    for (const [path, expected] of [
      ['/dashboard', 'STUB: Admin Dashboard'],
      ['/students', 'STUB: Students'],
      ['/students/register', 'STUB: Student Registration'],
      ['/teachers/register', 'STUB: Teacher Registration'],
      ['/attendance', 'STUB: Attendance'],
      ['/reports', 'STUB: Reports'],
      ['/settings', 'STUB: Settings'],
      ['/attendance-history/42', 'STUB: Attendance History'],
      ['/teacher-dashboard', 'STUB: Admin Dashboard'],
      ['/student-dashboard', 'STUB: Admin Dashboard'],
    ]) {
      const view = renderAt(path);
      expect(screen.getByText(expected)).toBeInTheDocument();
      view.unmount();
    }
  });

  it('accepts ROLE_ADMIN claim prefix identically to ADMIN', () => {
    sessionStorage.setItem('jwtToken', makeFakeJwt('ROLE_ADMIN'));
    renderAt('/settings');

    expect(screen.getByText('STUB: Settings')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/settings');
  });

  it('enforces TEACHER route access and redirects unauthorized routes to /teacher-dashboard', () => {
    sessionStorage.setItem('jwtToken', makeFakeJwt('TEACHER'));

    const { unmount } = renderAt('/');
    expect(screen.getByText('STUB: Teacher Dashboard')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/teacher-dashboard');
    unmount();

    for (const [path, expected] of [
      ['/teacher-dashboard', 'STUB: Teacher Dashboard'],
      ['/attendance', 'STUB: Attendance'],
      ['/reports', 'STUB: Reports'],
      ['/attendance-history/42', 'STUB: Attendance History'],
      ['/dashboard', 'STUB: Teacher Dashboard'],
      ['/students', 'STUB: Teacher Dashboard'],
      ['/students/register', 'STUB: Teacher Dashboard'],
      ['/teachers/register', 'STUB: Teacher Dashboard'],
      ['/settings', 'STUB: Teacher Dashboard'],
      ['/student-dashboard', 'STUB: Teacher Dashboard'],
    ]) {
      const view = renderAt(path);
      expect(screen.getByText(expected)).toBeInTheDocument();
      view.unmount();
    }
  });

  it('enforces STUDENT route access and redirects unauthorized routes to /student-dashboard', () => {
    sessionStorage.setItem('jwtToken', makeFakeJwt('STUDENT'));

    const { unmount } = renderAt('/');
    expect(screen.getByText('STUB: Student Dashboard')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/student-dashboard');
    unmount();

    for (const [path, expected] of [
      ['/student-dashboard', 'STUB: Student Dashboard'],
      ['/attendance-history/42', 'STUB: Attendance History'],
      ['/dashboard', 'STUB: Student Dashboard'],
      ['/teacher-dashboard', 'STUB: Student Dashboard'],
      ['/students', 'STUB: Student Dashboard'],
      ['/attendance', 'STUB: Student Dashboard'],
      ['/reports', 'STUB: Student Dashboard'],
      ['/settings', 'STUB: Student Dashboard'],
    ]) {
      const view = renderAt(path);
      expect(screen.getByText(expected)).toBeInTheDocument();
      view.unmount();
    }
  });
});
