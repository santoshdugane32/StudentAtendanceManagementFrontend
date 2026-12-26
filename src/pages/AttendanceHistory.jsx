
import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, CalendarCheck, LoaderCircle } from 'lucide-react';
import { apiRequest } from '../services/api';
import { getRoleFromToken } from '../services/authService.js';

export default function AttendanceHistory() {
  const { studentId } = useParams();
  const role = getRoleFromToken();
  const backLink =
    role === 'ADMIN'
      ? { to: '/students', label: 'Back to Students' }
      : role === 'TEACHER'
        ? { to: '/teacher-dashboard', label: 'Back to Dashboard' }
        : { to: '/student-dashboard', label: 'Back to Dashboard' };

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadAttendanceHistory() {
      try {
        setLoading(true);
        setError('');

        const data = await apiRequest(
          `/api/attendance/student/${studentId}`
        );

        setRecords(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(err.message || 'Could not load attendance history.');
      } finally {
        setLoading(false);
      }
    }

    loadAttendanceHistory();
  }, [studentId]);

  return (
    <div className="min-h-screen bg-slate-50 p-5 text-slate-800 md:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <Link
          to={backLink.to}
          className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-800"
        >
          <ArrowLeft size={18} />
          {backLink.label}
        </Link>

        <div>
          <h1 className="text-2xl font-bold">Attendance History</h1>
          <p className="mt-1 text-sm text-slate-500">
            Attendance records for student ID: {studentId}
          </p>
        </div>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center gap-3 border-b border-slate-100 p-5">
            <CalendarCheck className="text-blue-600" size={23} />
            <h2 className="font-semibold">Attendance Records</h2>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 p-10 text-slate-500">
              <LoaderCircle size={20} className="animate-spin" />
              Loading attendance history...
            </div>
          ) : error ? (
            <p className="p-6 text-sm text-red-700">{error}</p>
          ) : records.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">
              No attendance records found for this student.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Date</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Marked At</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {records.map((record) => (
                    <tr key={record.id}>
                      <td className="px-5 py-4">
                        {record.date || '—'}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            String(record.status).toUpperCase() === 'PRESENT'
                              ? 'bg-green-50 text-green-700'
                              : 'bg-red-50 text-red-700'
                          }`}
                        >
                          {record.status || 'Unknown'}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-slate-500">
                        {record.markedAt
                          ? new Date(record.markedAt).toLocaleString('en-IN')
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
