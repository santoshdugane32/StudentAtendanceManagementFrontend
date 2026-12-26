
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  Users,
  UserCheck,
  UserX,
  ClipboardCheck,
  FileText,
  RefreshCw,
  LogOut,
  CalendarDays,
  AlertCircle,
} from 'lucide-react';

import { apiRequest } from '../services/api';
import { getTodayInKolkata } from '../utils/dateUtils';
import {
  assignmentKey,
  matchesAssignment,
} from '../utils/assignmentUtils';

async function fetchTeacherDashboardData() {
  const [teacherData, studentsData, attendanceData] = await Promise.all([
    apiRequest('/api/teachers/me'),
    apiRequest('/api/students'),
    apiRequest('/api/attendance'),
  ]);

  if (!Array.isArray(studentsData) || !Array.isArray(attendanceData)) {
    throw new Error('The server returned an unexpected data format.');
  }

  return {
    teacherProfile: teacherData && typeof teacherData === 'object' ? teacherData : null,
    activeStudents: studentsData.filter((student) => student.active !== false),
    attendanceRecords: attendanceData,
  };
}

function StatCard({ title, value, description, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {value}
          </p>
          <p className="mt-2 text-xs text-slate-500">{description}</p>
        </div>

        <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
          <Icon size={23} />
        </div>
      </div>
    </div>
  );
}

export default function TeacherDashboard() {
  const navigate = useNavigate();

  const [teacher, setTeacher] = useState(null);
  const [selectedAssignmentKey, setSelectedAssignmentKey] = useState('ALL');
  const [students, setStudents] = useState([]);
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
      const { teacherProfile, activeStudents, attendanceRecords } = await fetchTeacherDashboardData();
      setTeacher(teacherProfile);
      setStudents(activeStudents);
      setAttendance(attendanceRecords);
    } catch (err) {
      setError(err.message || 'Unable to load dashboard data.');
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
        const { teacherProfile, activeStudents, attendanceRecords } = await fetchTeacherDashboardData();

        if (cancelled) return;

        setTeacher(teacherProfile);
        setStudents(activeStudents);
        setAttendance(attendanceRecords);
        setError('');
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load dashboard data.');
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

  const assignments = Array.isArray(teacher?.assignments) ? teacher.assignments : [];
  const activeAssignment =
    selectedAssignmentKey === 'ALL'
      ? null
      : assignments.find((a) => assignmentKey(a) === selectedAssignmentKey) || null;

  const visibleStudents = activeAssignment
    ? students.filter((student) => matchesAssignment(student, activeAssignment))
    : students;

  const today = getTodayInKolkata();
  const visibleStudentIds = new Set(
    visibleStudents.map((student) => String(student.id))
  );

  // Filter attendance to the selected assigned class (display convenience only; backend enforces scope).
  const visibleAttendance = activeAssignment
    ? attendance.filter((record) => visibleStudentIds.has(String(record.studentId)))
    : attendance;

  // Restrict today's counts to active visible students so the numerator and denominator match.
  const todayAttendance = visibleAttendance.filter((record) => {
    const recordDate = String(record.date || '').slice(0, 10);
    return recordDate === today && visibleStudentIds.has(String(record.studentId));
  });

  // Count one attendance record per active student for today.
  const latestByStudent = new Map();

  todayAttendance.forEach((record) => {
    latestByStudent.set(String(record.studentId), record);
  });

  const todayRecords = Array.from(latestByStudent.values());
  const presentCount = todayRecords.filter(
    (record) => record.status === 'PRESENT'
  ).length;
  const absentCount = todayRecords.filter(
    (record) => record.status === 'ABSENT'
  ).length;
  const markedCount = presentCount + absentCount;
  const attendancePercentage =
    visibleStudents.length > 0
      ? Math.min(100, Math.max(0, Math.round((presentCount / visibleStudents.length) * 100)))
      : 0;

  const recentAttendance = [...visibleAttendance]
    .sort((a, b) => {
      const dateA = new Date(a.markedAt || a.date).getTime();
      const dateB = new Date(b.markedAt || b.date).getTime();
      return dateB - dateA;
    })
    .slice(0, 8);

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
                Teacher Dashboard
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
        {/* Welcome section */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-blue-600">
              TEACHER PORTAL
            </p>
            <h2 className="mt-1 text-3xl font-bold text-slate-900">
              Welcome{teacher?.name ? `, ${teacher.name}` : ' back'}!
            </h2>
            <p className="mt-2 text-slate-500">
              Monitor student attendance and manage your daily activities.
            </p>
            {!loading && assignments.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <label htmlFor="assigned-class-filter" className="text-xs font-semibold text-slate-500">
                  Class:
                </label>
                <select
                  id="assigned-class-filter"
                  value={selectedAssignmentKey}
                  onChange={(e) => setSelectedAssignmentKey(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-blue-500"
                >
                  <option value="ALL">All assigned classes ({assignments.length})</option>
                  {assignments.map((a) => (
                    <option key={a.id ?? assignmentKey(a)} value={assignmentKey(a)}>
                      {a.department} · {a.year} · Sec {a.section}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <button
            onClick={loadDashboard}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <RefreshCw size={17} className={loading ? 'animate-spin' : ''} />
            Refresh data
          </button>
        </div>

        {/* Unassigned teacher notice */}
        {!loading && !error && assignments.length === 0 && (
          <div
            role="status"
            className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
          >
            <AlertCircle size={20} className="shrink-0" />
            <div>
              <p className="font-semibold">No classes assigned yet</p>
              <p className="mt-1">
                No department, year, or section is assigned to your account.
                Please contact your administrator to assign your teaching classes.
              </p>
            </div>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
          >
            <AlertCircle size={20} className="shrink-0" />
            <div>
              <p className="font-semibold">Unable to load dashboard</p>
              <p className="mt-1">{error}</p>
              <p className="mt-1">
                Check that the backend is running and the account has access
                to both APIs.
              </p>
            </div>
          </div>
        )}

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Active Students"
            value={loading ? '—' : visibleStudents.length}
            description="Currently active student records"
            icon={Users}
          />

          <StatCard
            title="Present Today"
            value={loading ? '—' : presentCount}
            description="Students marked present today"
            icon={UserCheck}
          />

          <StatCard
            title="Absent Today"
            value={loading ? '—' : absentCount}
            description="Students marked absent today"
            icon={UserX}
          />

          <StatCard
            title="Attendance Rate"
            value={loading ? '—' : `${attendancePercentage}%`}
            description="Present students divided by active students"
            icon={ClipboardCheck}
          />
        </div>

        {/* Quick actions */}
        <section className="mt-8">
          <h3 className="mb-4 text-lg font-bold text-slate-900">
            Quick Actions
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <button
              onClick={() => navigate('/attendance')}
              className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-blue-300 hover:shadow-md"
            >
              <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                <ClipboardCheck size={25} />
              </div>

              <div>
                <p className="font-semibold text-slate-900">
                  Attendance
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Open the attendance page and mark attendance.
                </p>
              </div>
            </button>

            <button
              onClick={() => navigate('/reports')}
              className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-blue-300 hover:shadow-md"
            >
              <div className="rounded-xl bg-purple-50 p-3 text-purple-600">
                <FileText size={25} />
              </div>

              <div>
                <p className="font-semibold text-slate-900">
                  Attendance Reports
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Review daily, weekly, and monthly attendance.
                </p>
              </div>
            </button>
          </div>
        </section>

        {/* Today's summary */}
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-3">
            <CalendarDays size={22} className="text-blue-600" />
            <div>
              <h3 className="font-bold text-slate-900">
                Today's Attendance Summary
              </h3>
              <p className="text-sm text-slate-500">{today}</p>
            </div>
          </div>

          <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{
                width: `${Math.min(attendancePercentage, 100)}%`,
              }}
            />
          </div>

          <div className="mt-3 flex flex-wrap justify-between gap-2 text-sm text-slate-600">
            <span>{presentCount} present</span>
            <span>{absentCount} absent</span>
            <span>{Math.max(visibleStudents.length - markedCount, 0)} not marked</span>
          </div>
        </section>

        {/* Recent attendance */}
        <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5 sm:px-6">
            <div>
              <h3 className="font-bold text-slate-900">
                Recent Attendance
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Latest attendance records from the system
              </p>
            </div>

            <button
              onClick={() => navigate('/attendance')}
              className="text-sm font-semibold text-blue-600 hover:text-blue-800"
            >
              Open attendance
            </button>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Loading attendance records...
            </div>
          ) : recentAttendance.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No attendance records found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Student</th>
                    <th className="px-6 py-3 font-semibold">Date</th>
                    <th className="px-6 py-3 font-semibold">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {recentAttendance.map((record, index) => (
                    <tr
                      key={record.id ?? `${record.studentId}-${record.date}-${index}`}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-6 py-4">
                        <p className="font-medium text-slate-900">
                          {record.studentName || `Student ${record.studentId}`}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          ID: {record.studentId ?? '—'}
                        </p>
                      </td>

                      <td className="px-6 py-4 text-slate-600">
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
