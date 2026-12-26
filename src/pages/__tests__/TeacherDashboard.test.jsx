import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import TeacherDashboard from '../TeacherDashboard.jsx';
import { apiRequest } from '../../services/api';

vi.mock('../../services/api', () => ({
  apiRequest: vi.fn(),
}));

describe('TeacherDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // 2026-12-25 19:00 UTC === 2026-12-26 00:30 Asia/Kolkata
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-12-25T19:00:00Z'));
    sessionStorage.setItem('jwtToken', 'teacher-token');
  });

  afterEach(() => {
    vi.useRealTimers();
    sessionStorage.clear();
  });

  it('uses Asia/Kolkata today, excludes inactive students from today counts, and filters assigned classes', async () => {
    apiRequest.mockImplementation(async (path) => {
      if (path === '/api/teachers/me') {
        return {
          id: 5,
          name: 'Prof. Rao',
          email: 'rao@test.local',
          enabled: true,
          assignments: [
            { id: 1, department: 'Civil', year: '1st Year', section: 'A' },
            { id: 2, department: 'CSE', year: '3rd Year', section: 'A' },
          ],
        };
      }
      if (path === '/api/students') {
        return [
          { id: 1, fullName: 'Active One', department: 'CIVIL', year: '1st Year', section: 'A', active: true },
          { id: 2, fullName: 'Active Two', department: 'CSE', year: '3rd Year', section: 'A', active: true },
          { id: 3, fullName: 'Inactive Three', department: 'CIVIL', year: '1st Year', section: 'A', active: false },
        ];
      }
      if (path === '/api/attendance') {
        return [
          { id: 10, studentId: 1, studentName: 'Active One', date: '2026-12-26', status: 'PRESENT' },
          // Inactive student's record must NOT inflate presentCount or push percentage over 50%.
          { id: 11, studentId: 3, studentName: 'Inactive Three', date: '2026-12-26', status: 'PRESENT' },
          // Previous IST day must NOT count toward today.
          { id: 12, studentId: 2, studentName: 'Active Two', date: '2026-12-25', status: 'ABSENT' },
        ];
      }
      return [];
    });

    render(
      <MemoryRouter>
        <TeacherDashboard />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('50%')).toBeInTheDocument();
    });

    expect(screen.getByText('Welcome, Prof. Rao!')).toBeInTheDocument();
    expect(screen.getAllByText('2026-12-26').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('1 present')).toBeInTheDocument();
    expect(screen.getByText('0 absent')).toBeInTheDocument();
    expect(screen.getByText('1 not marked')).toBeInTheDocument();

    // Ensure no unused token arg was passed and initial mount made 3 API calls.
    expect(apiRequest).toHaveBeenCalledTimes(3);
    expect(apiRequest).toHaveBeenNthCalledWith(1, '/api/teachers/me');
    expect(apiRequest).toHaveBeenNthCalledWith(2, '/api/students');
    expect(apiRequest).toHaveBeenNthCalledWith(3, '/api/attendance');

    // Filter to Civil 1st Year A -> matches student 1 ("CIVIL") via alias -> 100%.
    fireEvent.change(screen.getByLabelText(/class:/i), {
      target: { value: 'civil|1st year|a' },
    });
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByText('0 not marked')).toBeInTheDocument();

    // Refresh data re-fetches all 3 endpoints once without extra arguments.
    fireEvent.click(screen.getByRole('button', { name: /refresh data/i }));
    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledTimes(6);
    });
  });

  it('shows an unassigned-classes notice when the teacher has no assignments', async () => {
    apiRequest.mockImplementation(async (path) => {
      if (path === '/api/teachers/me') {
        return { id: 6, name: 'New Teacher', email: 'new@test.local', enabled: true, assignments: [] };
      }
      return [];
    });

    render(
      <MemoryRouter>
        <TeacherDashboard />
      </MemoryRouter>,
    );

    expect(await screen.findByText('No classes assigned yet')).toBeInTheDocument();
    expect(screen.queryByLabelText(/class:/i)).not.toBeInTheDocument();
  });
});
