import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Reports from '../Reports.jsx';
import { apiRequest } from '../../services/api';

vi.mock('../../services/api', () => ({
  apiRequest: vi.fn(),
}));

function todayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

describe('Reports page filtering and error handling', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads attendance reports and filters by department and search text', async () => {
    const today = todayKey();
    apiRequest.mockImplementation(async (url) => {
      if (url === '/api/students') {
        return [
          { id: 1, rollNumber: 'CS-101', fullName: 'Alice Sharma', department: 'CS', year: '3', section: 'A', active: true },
          { id: 2, rollNumber: 'EC-201', fullName: 'Bob Patel', department: 'ECE', year: '2', section: 'B', active: true },
        ];
      }
      if (url === '/api/attendance') {
        return [
          { id: 10, studentId: 1, date: today, status: 'PRESENT' },
          { id: 11, studentId: 2, date: today, status: 'ABSENT' },
        ];
      }
      return [];
    });

    render(
      <MemoryRouter>
        <Reports />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Alice Sharma')).toBeInTheDocument();
    });
    expect(screen.getByText('Bob Patel')).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText(/search/i);
    fireEvent.change(searchInput, { target: { value: 'Bob' } });
    expect(screen.queryByText('Alice Sharma')).not.toBeInTheDocument();
    expect(screen.getByText('Bob Patel')).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: '' } });
    const deptSelect = screen.getAllByRole('combobox').find((el) =>
      Array.from(el.options).some((opt) => opt.value === 'CS'),
    );
    expect(deptSelect).toBeTruthy();
    fireEvent.change(deptSelect, { target: { value: 'CS' } });
    expect(screen.getByText('Alice Sharma')).toBeInTheDocument();
    expect(screen.queryByText('Bob Patel')).not.toBeInTheDocument();
  });

  it('displays API error message cleanly when reports request is rejected (403)', async () => {
    const err = new Error("You don't have permission to perform this action.");
    err.status = 403;
    err.code = 'FORBIDDEN';
    apiRequest.mockRejectedValue(err);

    render(
      <MemoryRouter>
        <Reports />
      </MemoryRouter>,
    );

    expect(
      await screen.findByText("You don't have permission to perform this action."),
    ).toBeInTheDocument();
  });
});
