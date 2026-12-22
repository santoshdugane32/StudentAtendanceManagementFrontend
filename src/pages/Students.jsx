
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Search,
  ClipboardList,
  LoaderCircle,
  AlertCircle,
  ArrowLeft,
} from 'lucide-react';
import { apiRequest } from '../services/api';

export default function Students() {
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadStudents() {
      try {
        setLoading(true);
        setError('');

        const [studentData, attendanceData] = await Promise.all([
          apiRequest('/api/students'),
          apiRequest('/api/attendance'),
        ]);

        setStudents(Array.isArray(studentData) ? studentData : []);
        setAttendance(Array.isArray(attendanceData) ? attendanceData : []);
      } catch (err) {
        setError(err.message || 'Failed to load students or attendance.');
      } finally {
        setLoading(false);
      }
    }

    loadStudents();
  }, []);

  const filteredStudents = students.filter((student) => {
    const searchText = search.toLowerCase();

    return (
      String(student.rollNumber ?? '').toLowerCase().includes(searchText) ||
      String(student.fullName ?? '').toLowerCase().includes(searchText) ||
      String(student.department ?? '').toLowerCase().includes(searchText)
    );
  });

  function getStudentStats(studentId) {
    const records = attendance.filter(
      (record) => String(record.studentId) === String(studentId)
    );

    const presentDays = records.filter(
      (record) => record.status === 'PRESENT'
    ).length;

    const totalRecords = records.length;

    const percentage =
      totalRecords === 0
        ? 0
        : Math.round((presentDays / totalRecords) * 100);

    return { presentDays, totalRecords, percentage };
  }

  return (
    <div className="min-h-screen bg-slate-50 p-5 text-slate-800 md:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-800"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold">Students</h1>
            <p className="mt-1 text-sm text-slate-500">
              View registered students and their attendance history.
            </p>
          </div>

          <Link
            to="/students/register"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Users size={18} />
            Register Student
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-50 p-3">
                <Users size={23} className="text-blue-600" />
              </div>

              <div>
                <h2 className="font-semibold">Registered Students</h2>
                <p className="text-sm text-slate-500">
                  Total students: {students.length}
                </p>
              </div>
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
                placeholder="Search name, roll number..."
                className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-slate-500">
              <LoaderCircle size={20} className="animate-spin" />
              Loading students and attendance...
            </div>
          ) : error ? (
            <div className="flex items-start gap-3 rounded-lg bg-red-50 p-4 text-red-700">
              <AlertCircle size={20} className="mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold">Could not load data</p>
                <p className="mt-1 break-words text-sm">{error}</p>
              </div>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="py-12 text-center">
              <Users size={36} className="mx-auto mb-3 text-slate-300" />
              <p className="font-medium">No students found</p>
              <p className="mt-1 text-sm text-slate-500">
                Register a student or try a different search.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left text-sm">
                <thead>
                  <tr className="border-y border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
                    <th className="px-4 py-3">ID</th>
                    <th className="px-4 py-3">Roll Number</th>
                    <th className="px-4 py-3">Student Name</th>
                    <th className="px-4 py-3">Department</th>
                    <th className="px-4 py-3">Present Days</th>
                    <th className="px-4 py-3">Total Records</th>
                    <th className="px-4 py-3">Attendance %</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredStudents.map((student) => {
                    const {
                      presentDays,
                      totalRecords,
                      percentage,
                    } = getStudentStats(student.id);

                    return (
                      <tr
                        key={student.id}
                        className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                      >
                        <td className="px-4 py-4">{student.id}</td>
                        <td className="px-4 py-4 font-medium">
                          {student.rollNumber}
                        </td>
                        <td className="px-4 py-4">
                          <div className="font-medium">{student.fullName}</div>
                          <div className="mt-1 text-xs text-slate-500">
                            {student.email}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          {student.department || '—'}
                        </td>
                        <td className="px-4 py-4">{presentDays}</td>
                        <td className="px-4 py-4">{totalRecords}</td>
                        <td className="px-4 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              percentage >= 75
                                ? 'bg-green-50 text-green-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {percentage}%
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <Link
                            to={`/attendance-history/${student.id}`}
                            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-blue-200 px-3 py-2 font-medium text-blue-700 hover:bg-blue-50"
                          >
                            <ClipboardList size={16} />
                            View History
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
