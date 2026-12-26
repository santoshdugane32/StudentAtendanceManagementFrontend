
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  CalendarDays,
  ClipboardCheck,
  UserCheck,
  UserX,
  LogOut,
  RefreshCw,
  AlertCircle,
  Clock,
} from 'lucide-react';

import { apiRequest } from '../services/api';
import { getTodayInKolkata } from '../utils/dateUtils';

async function fetchStudentDashboardData() {
  const studentData = await apiRequest('/api/students/me');

  if (!studentData?.id) {
    throw new Error('Your student profile could not be found.');
  }

  const attendanceData = await apiRequest(
    `/api/attendance/student/${studentData.id}`
  );

  if (!Array.isArray(attendanceData)) {
    throw new Error('Unexpected attendance response from the server.');
  }

  return { studentData, attendanceData };
}

function StatCard({ title, value, description, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
          <p className="mt-2 text-xs text-slate-500">{description}</p>
        </div>

        <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
          <Icon size={23} />
        </div>
      </div>
    </div>
  );
}

export default function StudentDashboard() {
  const navigate = useNavigate();

  const [student, setStudent] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadDashboard() {
    if (!sessionStorage.getItem('jwtToken')) {
      navigate('/login', { replace: true });
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { studentData, attendanceData } = await fetchStudentDashboardData();
      setStudent(studentData);
      setAttendance(attendanceData);
    } catch (err) {
      setError(err.message || 'Unable to load your dashboard.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!sessionStorage.getItem('jwtToken')) {
      navigate('/login', { replace: true });
      return;
    }

    let cancelled = false;

    async function fetchInitial() {
      try {
        const { studentData, attendanceData } = await fetchStudentDashboardData();

        if (cancelled) return;

        setStudent(studentData);
        setAttendance(attendanceData);
        setError('');
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load your dashboard.');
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
  }, [navigate]);

  function handleLogout() {
    sessionStorage.removeItem('jwtToken');
    navigate('/login', { replace: true });
  }

  const today = getTodayInKolkata();

  const sortedAttendance = [...attendance].sort((a, b) =>
    String(b.date || '').localeCompare(String(a.date || ''))
  );

  const presentCount = attendance.filter(
    (record) => record.status === 'PRESENT'
  ).length;

  const absentCount = attendance.filter(
    (record) => record.status === 'ABSENT'
  ).length;

  const markedCount = presentCount + absentCount;

  const attendancePercentage =
    markedCount > 0
      ? Math.round((presentCount / markedCount) * 100)
      : 0;

  const todayRecord = attendance.find(
    (record) => String(record.date || '').slice(0, 10) === today
  );

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-600 p-3 text-white">
              <GraduationCap size={25} />
            </div>

            <div>
              <h1 className="text-xl font-bold text-slate-900">
                AttendEase
              </h1>
              <p className="text-sm text-slate-500">
                Student Dashboard
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <LogOut size={17} />
            Logout
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Welcome */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-blue-600">
              STUDENT PORTAL
            </p>

            <h2 className="mt-1 text-3xl font-bold text-slate-900">
              Welcome{student?.fullName ? `, ${student.fullName}` : ' back'}!
            </h2>

            <p className="mt-2 text-slate-500">
              Check your attendance and keep track of your progress.
            </p>
          </div>

          <button
            onClick={loadDashboard}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <RefreshCw
              size={17}
              className={loading ? 'animate-spin' : ''}
            />
            Refresh
          </button>
        </div>

        {/* Error */}
        {error && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
          >
            <AlertCircle size={20} className="shrink-0" />
            <div>
              <p className="font-semibold">
                Unable to load student information
              </p>
              <p className="mt-1">{error}</p>
            </div>
          </div>
        )}

        {/* Profile */}
        {student && (
          <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h3 className="font-bold text-slate-900">My Profile</h3>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-xs text-slate-500">Full Name</p>
                <p className="mt-1 font-semibold text-slate-800">
                  {student.fullName || '—'}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Roll Number</p>
                <p className="mt-1 font-semibold text-slate-800">
                  {student.rollNumber || '—'}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Department</p>
                <p className="mt-1 font-semibold text-slate-800">
                  {student.department || '—'}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Year / Section</p>
                <p className="mt-1 font-semibold text-slate-800">
                  {[student.year, student.section].filter(Boolean).join(' / ') || '—'}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Attendance Percentage"
            value={loading ? '—' : `${attendancePercentage}%`}
            description="Based on recorded attendance"
            icon={ClipboardCheck}
          />

          <StatCard
            title="Days Present"
            value={loading ? '—' : presentCount}
            description="Recorded present days"
            icon={UserCheck}
          />

          <StatCard
            title="Days Absent"
            value={loading ? '—' : absentCount}
            description="Recorded absent days"
            icon={UserX}
          />

          <StatCard
            title="Recorded Days"
            value={loading ? '—' : markedCount}
            description="Days with a recorded status"
            icon={CalendarDays}
          />
        </div>

        {/* Today's status */}
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-3">
            <Clock size={22} className="text-blue-600" />

            <div>
              <h3 className="font-bold text-slate-900">
                Today's Attendance
              </h3>
              <p className="text-sm text-slate-500">{today}</p>
            </div>
          </div>

          <div className="mt-4">
            {loading ? (
              <p className="text-sm text-slate-500">
                Loading today's status...
              </p>
            ) : todayRecord ? (
              <span
                className={`inline-flex rounded-full px-4 py-2 text-sm font-semibold ${
                  todayRecord.status === 'PRESENT'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                {todayRecord.status}
              </span>
            ) : (
              <span className="inline-flex rounded-full bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-700">
                Not recorded yet
              </span>
            )}
          </div>
        </section>

        {/* Attendance history */}
        <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 p-5 sm:px-6">
            <h3 className="font-bold text-slate-900">
              My Attendance History
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Your latest attendance records
            </p>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Loading attendance history...
            </div>
          ) : sortedAttendance.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No attendance records found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[500px] text-left text-sm">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Date</th>
                    <th className="px-6 py-3 font-semibold">Status</th>
                    <th className="px-6 py-3 font-semibold">Recorded At</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {sortedAttendance.slice(0, 10).map((record, index) => (
                    <tr
                      key={record.id ?? `${record.date}-${index}`}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-6 py-4 text-slate-700">
                        {String(record.date || '').slice(0, 10) || '—'}
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                            record.status === 'PRESENT'
                              ? 'bg-emerald-50 text-emerald-700'
                              : record.status === 'ABSENT'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {record.status || 'UNKNOWN'}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-slate-600">
                        {record.markedAt
                          ? new Date(record.markedAt).toLocaleString()
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
