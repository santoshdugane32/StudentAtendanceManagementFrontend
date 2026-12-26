import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Login from '../Login.jsx';
import { loginUser } from '../../services/authService.js';

vi.mock('../../services/authService.js', () => ({
  loginUser: vi.fn(),
}));

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<div>Admin Dashboard Page</div>} />
        <Route path="/teacher-dashboard" element={<div>Teacher Dashboard Page</div>} />
        <Route path="/student-dashboard" element={<div>Student Dashboard Page</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('Login component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
  });

  it('enforces required email and password attributes and blocks empty click submission', () => {
    renderLogin();

    const emailInput = screen.getByLabelText(/email address/i);
    const passwordInput = screen.getByLabelText(/^password$/i);
    const form = emailInput.closest('form');

    expect(emailInput).toBeRequired();
    expect(emailInput).toHaveAttribute('type', 'email');
    expect(passwordInput).toBeRequired();
    expect(passwordInput).toHaveAttribute('type', 'password');
    expect(form.checkValidity()).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(loginUser).not.toHaveBeenCalled();
  });

  it('toggles password visibility via the eye button', () => {
    renderLogin();

    const passwordInput = screen.getByLabelText(/^password$/i);
    const toggleButton = screen.getByRole('button', { name: /show password/i });

    expect(passwordInput).toHaveAttribute('type', 'password');

    fireEvent.click(toggleButton);
    expect(passwordInput).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: /hide password/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /hide password/i }));
    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  it('shows loading state while authenticating and clears it after failure', async () => {
    let rejectLogin;
    loginUser.mockImplementation(
      () =>
        new Promise((_, reject) => {
          rejectLogin = reject;
        }),
    );

    renderLogin();

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'user@test.local' },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: 'Secret123!' },
    });
    fireEvent.submit(screen.getByRole('button', { name: /sign in/i }).closest('form'));

    const loadingButton = screen.getByRole('button', { name: /signing in/i });
    expect(loadingButton).toBeDisabled();

    rejectLogin(new Error('Invalid email or password.'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.');
    expect(screen.getByRole('button', { name: /sign in/i })).toBeEnabled();
    expect(sessionStorage.getItem('jwtToken')).toBeNull();
  });

  it('displays rate-limit error message and removes any stored token', async () => {
    sessionStorage.setItem('jwtToken', 'stale-token');
    const rateLimitError = new Error('Too many login attempts. Please try again later.');
    rateLimitError.status = 429;
    rateLimitError.code = 'RATE_LIMITED';
    loginUser.mockRejectedValue(rateLimitError);

    renderLogin();

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'user@test.local' },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: 'Wrong123!' },
    });
    fireEvent.submit(screen.getByRole('button', { name: /sign in/i }).closest('form'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Too many login attempts. Please try again later.',
    );
    expect(sessionStorage.getItem('jwtToken')).toBeNull();
  });

  it('rejects unknown role returned by loginUser', async () => {
    loginUser.mockResolvedValue({ token: 'fake-token', role: 'GUEST' });

    renderLogin();

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'guest@test.local' },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: 'GuestPass123!' },
    });
    fireEvent.submit(screen.getByRole('button', { name: /sign in/i }).closest('form'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Unknown user role. Please contact the administrator.',
    );
    expect(sessionStorage.getItem('jwtToken')).toBeNull();
  });

  it.each([
    ['ADMIN', 'Admin Dashboard Page'],
    ['TEACHER', 'Teacher Dashboard Page'],
    ['STUDENT', 'Student Dashboard Page'],
  ])('navigates %s to the expected dashboard and stores jwtToken', async (role, headingText) => {
    loginUser.mockResolvedValue({ token: `token-${role}`, role });

    renderLogin();

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: `${role.toLowerCase()}@test.local` },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: 'ValidPass123!' },
    });
    fireEvent.submit(screen.getByRole('button', { name: /sign in/i }).closest('form'));

    await waitFor(() => {
      expect(screen.getByText(headingText)).toBeInTheDocument();
    });
    expect(sessionStorage.getItem('jwtToken')).toBe(`token-${role}`);
  });
});
