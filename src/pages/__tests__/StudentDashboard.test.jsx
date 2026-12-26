import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import StudentDashboard from '../StudentDashboard.jsx';
import { apiRequest } from '../../services/api';

vi.mock('../../services/api', () => ({
  apiRequest: vi.fn(),
}));

describe('StudentDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // 2026-12-25 19:00 UTC === 2026-12-26 00:30 Asia/Kolkata
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-12-25T19:00:00Z'));
    sessionStorage.setItem('jwtToken', 'student-token');
  });

  afterEach(() => {
    vi.useRealTimers();
    sessionStorage.clear();
  });

  it('uses Asia/Kolkata today and calls /api/students/me and attendance without unused args', async () => {
    apiRequest.mockImplementation(async (path) => {
      if (path === '/api/students/me') {
        return {
          id: 7,
          fullName: 'Asha Student',
          rollNumber: 'CS-007',
          department: 'CS',
          year: '3',
          section: 'A',
        };
      }
      if (path === '/api/attendance/student/7') {
        return [
          { id: 100, date: '2026-12-26', status: 'PRESENT', markedAt: '2026-12-26T00:10:00' },
          { id: 99, date: '2026-12-25', status: 'ABSENT', markedAt: '2026-12-25T17:15:00' },
        ];
      }
      return [];
    });

    render(
      <MemoryRouter>
        <StudentDashboard />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Welcome, Asha Student!')).toBeInTheDocument();
    });

    expect(screen.getByText('50%')).toBeInTheDocument();
    expect(screen.getAllByText('2026-12-26').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('PRESENT').length).toBeGreaterThanOrEqual(1);

    expect(apiRequest).toHaveBeenCalledTimes(2);
    expect(apiRequest).toHaveBeenNthCalledWith(1, '/api/students/me');
    expect(apiRequest).toHaveBeenNthCalledWith(2, '/api/attendance/student/7');

    fireEvent.click(screen.getByRole('button', { name: /^refresh$/i }));
    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledTimes(4);
    });
    expect(apiRequest).toHaveBeenNthCalledWith(3, '/api/students/me');
    expect(apiRequest).toHaveBeenNthCalledWith(4, '/api/attendance/student/7');
  });
});
