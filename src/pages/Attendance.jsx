import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  Users,
  CheckCircle,
  XCircle,
  Clock,
  LoaderCircle,
  AlertCircle,
  Search,
} from 'lucide-react';
import { apiRequest } from '../services/api';

function getLocalDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export default function Attendance() {
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [selectedDate, setSelectedDate] = useState(getLocalDate());
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadAttendance() {
    try {
      setLoading(true);
      setError('');

      const [studentData, attendanceData] = await Promise.all([
        apiRequest('/api/students'),
        apiRequest('/api/attendance'),
      ]);

      if (
        !Array.isArray(studentData) ||
        !Array.isArray(attendanceData)
      ) {
        throw new Error('The backend returned an unexpected response.');
      }

      setStudents(studentData);
      setAttendance(attendanceData);
    } catch (err) {
      setError(err.message || 'Failed to load attendance.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function fetchInitial() {
      try {
        const [studentData, attendanceData] = await Promise.all([
          apiRequest('/api/students'),
          apiRequest('/api/attendance'),
        ]);

        if (cancelled) return;

        if (
          !Array.isArray(studentData) ||
          !Array.isArray(attendanceData)
        ) {
          throw new Error('The backend returned an unexpected response.');
        }

        setStudents(studentData);
        setAttendance(attendanceData);
        setError('');
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Failed to load attendance.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchInitial();

    return () => {
      cancelled = true;
    };
  }, []);

  const dailyRecords = attendance.filter(
    (record) => record.date === selectedDate
  );

  const rows = students.map((student) => {
    const record = dailyRecords.find(
      (item) => String(item.studentId) === String(student.id)
    );

    return {
      ...student,
      attendanceStatus: record?.status ?? 'NOT_MARKED',
      markedAt: record?.markedAt ?? null,
    };
  });

  const filteredRows = rows.filter((student) => {
    const query = search.toLowerCase();

    return (
      String(student.rollNumber ?? '').toLowerCase().includes(query) ||
      String(student.fullName ?? '').toLowerCase().includes(query) ||
      String(student.department ?? '').toLowerCase().includes(query)
    );
  });

  const presentCount = rows.filter(
    (student) => student.attendanceStatus === 'PRESENT'
  ).length;

  const absentCount = rows.filter(
    (student) => student.attendanceStatus === 'ABSENT'
  ).length;

  const notMarkedCount = rows.filter(
    (student) => student.attendanceStatus === 'NOT_MARKED'
  ).length;

  function getStatusStyle(status) {
    if (status === 'PRESENT') {
      return 'bg-green-50 text-green-700';
    }

    if (status === 'ABSENT') {
      return 'bg-red-50 text-red-700';
    }

    return 'bg-amber-50 text-amber-700';
  }

  function getStatusIcon(status) {
    if (status === 'PRESENT') return <CheckCircle size={15} />;
    if (status === 'ABSENT') return <XCircle size={15} />;

    return <Clock size={15} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 p-5 text-slate-800 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-800"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold">Daily Attendance</h1>
            <p className="mt-1 text-sm text-slate-500">
              Review student attendance for a selected date.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
            <CalendarDays size={20} className="text-blue-600" />

            <label htmlFor="attendance-date" className="text-sm font-medium">
              Date
            </label>

            <input
              id="attendance-date"
              type="date"
              value={selectedDate}
              max={getLocalDate()}
              onChange={(event) => setSelectedDate(event.target.value)}
              className="min-w-0 rounded-lg border border-slate-300 px-2 py-1.5 text-sm outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-3 rounded-lg bg-red-50 p-4 text-red-700">
            <AlertCircle size={20} className="mt-0.5 shrink-0" />

            <div className="flex-1">
              <p className="font-semibold">Attendance operation failed</p>
              <p className="mt-1 break-words text-sm">{error}</p>
            </div>

            <button
              type="button"
              onClick={loadAttendance}
              className="text-sm font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">Total Students</p>
              <Users className="text-blue-600" size={22} />
            </div>
            <p className="mt-3 text-3xl font-bold">{students.length}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">Present</p>
              <CheckCircle className="text-green-600" size={22} />
            </div>
            <p className="mt-3 text-3xl font-bold text-green-700">
              {presentCount}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">Absent</p>
              <XCircle className="text-red-600" size={22} />
            </div>
            <p className="mt-3 text-3xl font-bold text-red-700">
              {absentCount}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">Not Marked</p>
              <Clock className="text-amber-600" size={22} />
            </div>
            <p className="mt-3 text-3xl font-bold text-amber-700">
              {notMarkedCount}
            </p>
          </div>
        </div>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-semibold">Student Attendance Records</h2>
              <p className="mt-1 text-sm text-slate-500">
                Attendance for {selectedDate}
              </p>
            </div>

            <div className="relative w-full sm:max-w-xs">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search students..."
                className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-slate-500">
              <LoaderCircle size={20} className="animate-spin" />
              Loading attendance...
            </div>
          ) : !error && filteredRows.length === 0 ? (
            <div className="py-12 text-center text-slate-500">
              No students match your search.
            </div>
          ) : !error ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead>
                  <tr className="border-y border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
                    <th className="px-5 py-3">ID</th>
                    <th className="px-5 py-3">Roll Number</th>
                    <th className="px-5 py-3">Student Name</th>
                    <th className="px-5 py-3">Department</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Marked At</th>
                    <th className="px-5 py-3">History</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredRows.map((student) => (
                    <tr
                      key={student.id}
                      className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                    >
                      <td className="px-5 py-4">{student.id}</td>

                      <td className="px-5 py-4 font-medium">
                        {student.rollNumber}
                      </td>

                      <td className="px-5 py-4">
                        <div className="font-medium">{student.fullName}</div>
                        <div className="mt-1 text-xs text-slate-500">
                          {student.email}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        {student.department || '—'}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                            student.attendanceStatus
                          )}`}
                        >
                          {getStatusIcon(student.attendanceStatus)}
                          {student.attendanceStatus === 'NOT_MARKED'
                            ? 'Not Marked'
                            : student.attendanceStatus}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-slate-500">
                        {student.markedAt
                          ? new Date(student.markedAt).toLocaleString()
                          : '—'}
                      </td>

                      <td className="px-5 py-4">
                        <Link
                          to={`/attendance-history/${student.id}`}
                          className="whitespace-nowrap font-medium text-blue-600 hover:text-blue-800"
                        >
                          View History
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
