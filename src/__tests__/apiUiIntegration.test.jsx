import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Login from '../pages/Login.jsx';
import ActivateAccount from '../pages/ActivateAccount.jsx';
import { apiRequest } from '../services/api.js';

function jsonResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  };
}

describe('UI + API error handling integration (mocked fetch only)', () => {
  let fetchSpy;

  beforeEach(() => {
    sessionStorage.clear();
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it('surfaces 401 INVALID_CREDENTIALS JSON cleanly in Login UI', async () => {
    fetchSpy.mockResolvedValueOnce(
      jsonResponse(401, {
        status: 401,
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password.',
      }),
    );

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<Login />} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'student@test.local' },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: 'wrong-pass' },
    });
    fireEvent.submit(screen.getByRole('button', { name: /sign in/i }).closest('form'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.');
    expect(sessionStorage.getItem('jwtToken')).toBeNull();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/auth\/login$/),
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('surfaces 429 RATE_LIMITED JSON cleanly in Login UI', async () => {
    fetchSpy.mockResolvedValueOnce(
      jsonResponse(429, {
        status: 429,
        code: 'RATE_LIMITED',
        message: 'Too many login attempts. Please try again later.',
      }),
    );

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<Login />} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'student@test.local' },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: 'wrong-pass' },
    });
    fireEvent.submit(screen.getByRole('button', { name: /sign in/i }).closest('form'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Too many login attempts. Please try again later.',
    );
    expect(sessionStorage.getItem('jwtToken')).toBeNull();
  });

  it('clears token and throws SESSION_EXPIRED on 401 from authenticated apiRequest', async () => {
    sessionStorage.setItem('jwtToken', 'expired-jwt');
    window.history.pushState({}, '', '/login');

    fetchSpy.mockResolvedValueOnce(
      jsonResponse(401, {
        status: 401,
        code: 'SESSION_EXPIRED',
        message: 'Your session has expired. Please log in again.',
      }),
    );

    await expect(apiRequest('/api/students')).rejects.toMatchObject({
      status: 401,
      code: 'SESSION_EXPIRED',
      message: 'Your session has expired. Please log in again.',
    });
    expect(sessionStorage.getItem('jwtToken')).toBeNull();
  });

  it('surfaces expired-token API error cleanly in ActivateAccount UI', async () => {
    fetchSpy.mockResolvedValueOnce(
      jsonResponse(400, {
        status: 400,
        code: 'INVALID_ACTIVATION_TOKEN',
        message: 'Activation token has expired.',
      }),
    );

    render(
      <MemoryRouter initialEntries={['/activate-account?token=old-token']}>
        <Routes>
          <Route path="/activate-account" element={<ActivateAccount />} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/^new password$/i), {
      target: { value: 'NewValidPass123!' },
    });
    fireEvent.change(screen.getByLabelText(/^confirm password$/i), {
      target: { value: 'NewValidPass123!' },
    });
    fireEvent.submit(screen.getByRole('button', { name: /set password & activate/i }).closest('form'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Activation token has expired.');
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/auth\/activate$/),
      expect.objectContaining({ method: 'POST' }),
    );
  });
});
