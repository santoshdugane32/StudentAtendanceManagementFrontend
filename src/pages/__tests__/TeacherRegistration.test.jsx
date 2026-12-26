import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import TeacherRegistration from '../TeacherRegistration.jsx';
import { apiRequest } from '../../services/api';

vi.mock('../../services/api', () => ({
  apiRequest: vi.fn(),
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <TeacherRegistration />
    </MemoryRouter>,
  );
}

describe('TeacherRegistration existing teacher list loading', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows loading state, displays visible error on failure, and retries successfully', async () => {
    let rejectFirst;
    apiRequest
      .mockImplementationOnce(
        () =>
          new Promise((_, reject) => {
            rejectFirst = reject;
          }),
      )
      .mockResolvedValueOnce([
        {
          id: 10,
          name: 'Prof. Mehta',
          email: 'mehta@test.local',
          enabled: true,
          assignments: [{ id: 1, department: 'CSE', year: '3rd Year', section: 'A' }],
        },
        {
          id: 11,
          name: 'Prof. Nair',
          email: 'nair@test.local',
          enabled: true,
          assignments: [],
        },
      ]);

    renderPage();

    expect(screen.getByText(/loading existing teachers/i)).toBeInTheDocument();
    expect(apiRequest).toHaveBeenCalledTimes(1);
    expect(apiRequest).toHaveBeenCalledWith('/api/teachers');

    rejectFirst(new Error('Service unavailable'));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/existing teachers could not be loaded/i);
    expect(alert).toHaveTextContent(/service unavailable/i);

    const retryBtn = screen.getByRole('button', { name: /retry/i });
    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(screen.getByLabelText(/select teacher to manage/i)).toBeInTheDocument();
    });
    expect(apiRequest).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByText(/Prof\. Mehta \(mehta@test\.local\) — 1 class\(es\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Prof\. Nair \(nair@test\.local\) — 0 class\(es\)/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/select teacher to manage/i), {
      target: { value: '11' },
    });
    expect(screen.getByText(/no classes assigned/i)).toBeInTheDocument();
  });

  it('shows a clear empty-state message when zero teachers are returned', async () => {
    apiRequest.mockResolvedValueOnce([]);

    renderPage();

    expect(await screen.findByText(/no teachers found yet/i)).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/select teacher to manage/i)).not.toBeInTheDocument();
  });

  it('prevents duplicate GET /api/teachers requests while one is in progress', async () => {
    let resolveList;
    apiRequest.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveList = resolve;
        }),
    );

    renderPage();
    expect(screen.getByText(/loading existing teachers/i)).toBeInTheDocument();
    expect(apiRequest).toHaveBeenCalledTimes(1);

    resolveList([]);
    expect(await screen.findByText(/no teachers found yet/i)).toBeInTheDocument();
    expect(apiRequest).toHaveBeenCalledTimes(1);
  });

  it('sends OTP successfully and handles OTP send failure', async () => {
    apiRequest.mockImplementation(async (path) => {
      if (path === '/api/teachers') return [];
      if (path === '/api/email-verification/send-otp') {
        return { message: 'OTP sent successfully. Check your email.' };
      }
      return {};
    });

    renderPage();
    await screen.findByText(/no teachers found yet/i);

    fireEvent.change(screen.getByPlaceholderText('teacher@example.com'), {
      target: { value: 'newteacher@test.local' },
    });
    fireEvent.click(screen.getByRole('button', { name: /send otp/i }));

    expect(
      await screen.findByText('OTP sent successfully. Check your email.'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/email verification otp/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /resend/i })).toBeInTheDocument();

    // OTP send failure displays visible alert.
    apiRequest.mockRejectedValueOnce(new Error('Please wait before requesting another OTP.'));
    fireEvent.click(screen.getByRole('button', { name: /resend/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Please wait before requesting another OTP.',
    );
  });

  it('rejects invalid/expired OTP, verifies valid OTP, and blocks registration until verified', async () => {
    apiRequest.mockImplementation(async (path, options) => {
      if (path === '/api/teachers' && !options?.method) return [];
      if (path === '/api/email-verification/send-otp') {
        return { message: 'OTP sent.' };
      }
      if (path === '/api/email-verification/verify-otp') {
        const body = JSON.parse(options.body);
        if (body.otp === '123456') {
          return { message: 'Email verified successfully.' };
        }
        throw new Error('Invalid or expired OTP. Request a new OTP if necessary.');
      }
      return {};
    });

    renderPage();
    await screen.findByText(/no teachers found yet/i);

    const submitBtn = screen.getByRole('button', { name: /register teacher/i });
    expect(submitBtn).toBeDisabled();

    // Submitting form directly before verification shows error and never calls POST /api/teachers.
    fireEvent.submit(submitBtn.closest('form'));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Please verify the teacher email first.',
    );
    expect(
      apiRequest.mock.calls.filter(([p, o]) => p === '/api/teachers' && o?.method === 'POST'),
    ).toHaveLength(0);

    fireEvent.change(screen.getByPlaceholderText('teacher@example.com'), {
      target: { value: 'verify@test.local' },
    });
    fireEvent.click(screen.getByRole('button', { name: /send otp/i }));
    const otpInput = await screen.findByLabelText(/email verification otp/i);

    // Invalid / expired OTP.
    fireEvent.change(otpInput, { target: { value: '000000' } });
    fireEvent.click(screen.getByRole('button', { name: /verify otp/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/invalid or expired otp/i);
    expect(submitBtn).toBeDisabled();

    // Valid OTP enables registration.
    fireEvent.change(otpInput, { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: /verify otp/i }));
    expect(
      (await screen.findAllByText('Email verified successfully.')).length,
    ).toBeGreaterThanOrEqual(1);
    expect(submitBtn).toBeEnabled();
  });

  it('adds, deduplicates, and removes initial class assignments and prevents duplicate submit', async () => {
    let resolveRegister;
    apiRequest.mockImplementation(async (path, options) => {
      if (path === '/api/teachers' && !options?.method) return [];
      if (path === '/api/email-verification/send-otp') return { message: 'OTP sent.' };
      if (path === '/api/email-verification/verify-otp') return { message: 'Verified.' };
      if (path === '/api/teachers' && options?.method === 'POST') {
        return new Promise((resolve) => {
          resolveRegister = resolve;
        });
      }
      return {};
    });

    renderPage();
    await screen.findByText(/no teachers found yet/i);

    fireEvent.change(screen.getByPlaceholderText(/enter teacher's full name/i), {
      target: { value: 'Ada Lovelace' },
    });
    fireEvent.change(screen.getByPlaceholderText('teacher@example.com'), {
      target: { value: 'ada@test.local' },
    });
    fireEvent.click(screen.getByRole('button', { name: /send otp/i }));
    fireEvent.change(await screen.findByLabelText(/email verification otp/i), {
      target: { value: '654321' },
    });
    fireEvent.click(screen.getByRole('button', { name: /verify otp/i }));
    await screen.findByText('Email verified successfully.');

    const deptSelect = screen.getByRole('combobox', { name: '' });
    fireEvent.change(deptSelect, { target: { value: 'CSE' } });
    fireEvent.change(screen.getByLabelText(/assignment year/i), {
      target: { value: '2nd Year' },
    });
    fireEvent.change(screen.getByLabelText(/assignment section/i), {
      target: { value: 'B' },
    });

    const addButtons = screen.getAllByRole('button', { name: /add class/i });
    fireEvent.click(addButtons[0]);
    fireEvent.click(addButtons[0]); // duplicate click must not add a second chip
    expect(screen.getAllByText('CSE · 2nd Year · Sec B')).toHaveLength(1);

    // Add a second class, then remove the first.
    fireEvent.change(screen.getByLabelText(/assignment section/i), {
      target: { value: 'C' },
    });
    fireEvent.click(addButtons[0]);
    expect(screen.getByText('CSE · 2nd Year · Sec C')).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /^remove assignment$/i })[0]);
    expect(screen.queryByText('CSE · 2nd Year · Sec B')).not.toBeInTheDocument();

    // Submit and verify button disables while saving (prevents duplicate submission).
    const submitBtn = screen.getByRole('button', { name: /register teacher/i });
    fireEvent.submit(submitBtn.closest('form'));
    expect(screen.getByRole('button', { name: /registering teacher/i })).toBeDisabled();

    const postCall = apiRequest.mock.calls.find(
      ([p, o]) => p === '/api/teachers' && o?.method === 'POST',
    );
    expect(JSON.parse(postCall[1].body)).toEqual({
      name: 'Ada Lovelace',
      email: 'ada@test.local',
      department: 'CSE',
      assignments: [{ department: 'CSE', year: '2nd Year', section: 'C' }],
    });

    resolveRegister({ message: 'Teacher account created.' });
    expect(await screen.findByText('Teacher Registered!')).toBeInTheDocument();
  });

  it('displays duplicate teacher email error clearly on 409', async () => {
    apiRequest.mockImplementation(async (path, options) => {
      if (path === '/api/teachers' && !options?.method) return [];
      if (path === '/api/email-verification/send-otp') return { message: 'OTP sent.' };
      if (path === '/api/email-verification/verify-otp') return { message: 'Verified.' };
      if (path === '/api/teachers' && options?.method === 'POST') {
        const err = new Error('This email is already registered.');
        err.status = 409;
        throw err;
      }
      return {};
    });

    renderPage();
    await screen.findByText(/no teachers found yet/i);

    fireEvent.change(screen.getByPlaceholderText(/enter teacher's full name/i), {
      target: { value: 'Dup Teacher' },
    });
    fireEvent.change(screen.getByPlaceholderText('teacher@example.com'), {
      target: { value: 'dup@test.local' },
    });
    fireEvent.click(screen.getByRole('button', { name: /send otp/i }));
    fireEvent.change(await screen.findByLabelText(/email verification otp/i), {
      target: { value: '111111' },
    });
    fireEvent.click(screen.getByRole('button', { name: /verify otp/i }));
    await screen.findByText('Email verified successfully.');

    const deptSelect = screen.getByRole('combobox', { name: '' });
    fireEvent.change(deptSelect, { target: { value: 'ECE' } });
    fireEvent.submit(screen.getByRole('button', { name: /register teacher/i }).closest('form'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This email is already registered.',
    );
    expect(screen.queryByText('Teacher Registered!')).not.toBeInTheDocument();
  });

  it('saves assignments for an existing teacher, prevents duplicate save click, and handles save failure', async () => {
    let resolveSave;
    apiRequest.mockImplementation(async (path, options) => {
      if (path === '/api/teachers' && !options?.method) {
        return [
          { id: 10, name: 'Prof. Mehta', email: 'mehta@test.local', enabled: true, assignments: [] },
        ];
      }
      if (path === '/api/teachers/10/assignments' && options?.method === 'PUT') {
        return new Promise((resolve) => {
          resolveSave = resolve;
        });
      }
      return [];
    });

    renderPage();
    const select = await screen.findByLabelText(/select teacher to manage/i);
    fireEvent.change(select, { target: { value: '10' } });

    fireEvent.change(screen.getByLabelText(/edit assignment department/i), {
      target: { value: 'CIVIL' },
    });
    fireEvent.change(screen.getByLabelText(/edit assignment year/i), {
      target: { value: '1st Year' },
    });
    fireEvent.change(screen.getByLabelText(/edit assignment section/i), {
      target: { value: 'A' },
    });

    const addButtons = screen.getAllByRole('button', { name: /add class/i });
    fireEvent.click(addButtons[1]);

    const saveBtn = screen.getByRole('button', { name: /save assignments/i });
    fireEvent.click(saveBtn);
    expect(screen.getByRole('button', { name: /saving\.\.\./i })).toBeDisabled();

    resolveSave([{ id: 55, department: 'CIVIL', year: '1st Year', section: 'A' }]);
    expect(await screen.findByText('Teaching assignments saved successfully.')).toBeInTheDocument();
    expect(screen.getByText(/Prof\. Mehta \(mehta@test\.local\) — 1 class\(es\)/i)).toBeInTheDocument();

    // Save failure displays visible error alert.
    apiRequest.mockRejectedValueOnce(new Error('Failed to save assignments.'));
    fireEvent.click(screen.getByRole('button', { name: /save assignments/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to save assignments.');
  });

  it('prevents duplicate assignment chip when an equivalent department alias is already assigned', async () => {
    apiRequest.mockImplementation(async (path, options) => {
      if (path === '/api/teachers' && !options?.method) {
        return [
          {
            id: 12,
            name: 'Prof. Ali',
            email: 'ali@test.local',
            enabled: true,
            assignments: [{ id: 1, department: 'Mechanical', year: '2nd Year', section: 'A' }],
          },
        ];
      }
      return [];
    });

    renderPage();
    const select = await screen.findByLabelText(/select teacher to manage/i);
    fireEvent.change(select, { target: { value: '12' } });
    expect(screen.getByText('Mechanical · 2nd Year · Sec A')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/edit assignment department/i), {
      target: { value: 'MECH' },
    });
    fireEvent.change(screen.getByLabelText(/edit assignment year/i), {
      target: { value: '2nd Year' },
    });
    fireEvent.change(screen.getByLabelText(/edit assignment section/i), {
      target: { value: 'A' },
    });
    fireEvent.click(screen.getAllByRole('button', { name: /add class/i })[1]);

    // Equivalent alias must not add a second chip.
    expect(screen.getByText('Mechanical · 2nd Year · Sec A')).toBeInTheDocument();
    expect(screen.queryByText('MECH · 2nd Year · Sec A')).not.toBeInTheDocument();
  });
});
