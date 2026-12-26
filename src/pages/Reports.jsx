
import { useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  ClipboardList,
  Settings,
  LogOut,
  GraduationCap,
  Download,
  Search,
  RefreshCw,
  FileBarChart,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../services/api';

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function mondayOf(date) {
  const result = new Date(date);
  const day = result.getDay();

  result.setDate(result.getDate() + (day === 0 ? -6 : 1 - day));
  result.setHours(0, 0, 0, 0);

  return result;
}

function isPresent(record) {
  return String(record.status).toUpperCase() === 'PRESENT';
}

function isAbsent(record) {
  return String(record.status).toUpperCase() === 'ABSENT';
}

function formatDate(date) {
  if (!date) return 'Invalid date';

  return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatRange(start, end) {
  if (!start || !end) return 'Select a valid date range';

  return `${formatDate(start)} – ${formatDate(end)}`;
}

function getMonthLabel(month) {
  if (!month) return '';

  const [year, monthNumber] = month.split('-').map(Number);

  return new Date(year, monthNumber - 1, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
}

function getDistinctValues(students, field) {
  return [
    ...new Set(
      students
        .map(student => String(student[field] ?? '').trim())
        .filter(Boolean)
    ),
  ].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

function normalize(value) {
  return String(value ?? '').trim().toLowerCase();
}

export default function Reports() {
  const today = dateKey(new Date());
  const currentMonth = today.slice(0, 7);

  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState([]);

  const [period, setPeriod] = useState('daily');

  const [selectedDate, setSelectedDate] = useState(today);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);

  const [rangeStart, setRangeStart] = useState(`${currentMonth}-01`);
  const [rangeEnd, setRangeEnd] = useState(today);

  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [selectedYear, setSelectedYear] = useState('all');
  const [selectedSection, setSelectedSection] = useState('all');

  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadReports() {
    try {
      setLoading(true);
      setError('');

      const [studentsData, attendanceData] = await Promise.all([
        apiRequest('/api/students'),
        apiRequest('/api/attendance'),
      ]);

      setStudents(Array.isArray(studentsData) ? studentsData : []);
      setAttendance(Array.isArray(attendanceData) ? attendanceData : []);
    } catch (err) {
      setError(err.message || 'Unable to load attendance reports.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function fetchInitial() {
      try {
        const [studentsData, attendanceData] = await Promise.all([
          apiRequest('/api/students'),
          apiRequest('/api/attendance'),
        ]);

        if (cancelled) return;

        setStudents(Array.isArray(studentsData) ? studentsData : []);
        setAttendance(Array.isArray(attendanceData) ? attendanceData : []);
        setError('');
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load attendance reports.');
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

  // Dropdown options come from actual student records.
  const departments = useMemo(
    () => getDistinctValues(students, 'department'),
    [students]
  );

  const years = useMemo(
    () => getDistinctValues(students, 'year'),
    [students]
  );

  const sections = useMemo(
    () => getDistinctValues(students, 'section'),
    [students]
  );

  // Only active students are included in attendance reports.
  const activeStudents = useMemo(
    () => students.filter(student => student.active !== false),
    [students]
  );

  // Apply department, year, and section filters before calculating reports.
  const filteredStudents = useMemo(() => {
    return activeStudents.filter(student => {
      const matchesDepartment =
        selectedDepartment === 'all' ||
        normalize(student.department) === normalize(selectedDepartment);

      const matchesYear =
        selectedYear === 'all' ||
        normalize(student.year) === normalize(selectedYear);

      const matchesSection =
        selectedSection === 'all' ||
        normalize(student.section) === normalize(selectedSection);

      return matchesDepartment && matchesYear && matchesSection;
    });
  }, [
    activeStudents,
    selectedDepartment,
    selectedYear,
    selectedSection,
  ]);

  // Generate dates included in the selected report.
  const reportDates = useMemo(() => {
    const currentDate = dateKey(new Date());

    if (period === 'daily') {
      return selectedDate && selectedDate <= currentDate
        ? [selectedDate]
        : [];
    }

    // Weekly: Monday to Saturday, excluding future dates.
    if (period === 'weekly') {
      if (!selectedDate || selectedDate > currentDate) {
        return [];
      }

      const monday = mondayOf(new Date(`${selectedDate}T00:00:00`));

      return Array.from({ length: 6 }, (_, index) => {
        const date = new Date(monday);
        date.setDate(monday.getDate() + index);
        return dateKey(date);
      }).filter(date => date <= currentDate);
    }

    // Monthly: exclude Sundays and future dates.
    if (period === 'monthly') {
      if (!selectedMonth) return [];

      const [year, month] = selectedMonth.split('-').map(Number);
      const dates = [];

      for (
        let date = new Date(year, month - 1, 1);
        date.getMonth() === month - 1;
        date.setDate(date.getDate() + 1)
      ) {
        const key = dateKey(date);

        if (date.getDay() !== 0 && key <= currentDate) {
          dates.push(key);
        }
      }

      return dates;
    }

    // Custom range: any valid range, including a semester.
    if (
      !rangeStart ||
      !rangeEnd ||
      rangeStart > rangeEnd ||
      rangeStart > currentDate
    ) {
      return [];
    }

    const lastDate = rangeEnd > currentDate ? currentDate : rangeEnd;
    const dates = [];

    for (
      let date = new Date(`${rangeStart}T00:00:00`);
      dateKey(date) <= lastDate;
      date.setDate(date.getDate() + 1)
    ) {
      if (date.getDay() !== 0) {
        dates.push(dateKey(date));
      }
    }

    return dates;
  }, [
    period,
    selectedDate,
    selectedMonth,
    rangeStart,
    rangeEnd,
  ]);

  const reportRows = useMemo(() => {
    const searchText = normalize(search);

    return filteredStudents
      .map(student => {
        const records = attendance.filter(record =>
          String(record.studentId) === String(student.id) &&
          reportDates.includes(String(record.date).slice(0, 10))
        );

        const present = records.filter(isPresent).length;
        const absent = records.filter(isAbsent).length;
        const marked = present + absent;

        const percentage = marked > 0
          ? (present / marked) * 100
          : 0;

        let dailyStatus = 'NOT MARKED';

        if (period === 'daily') {
          const record = records.find(
            item => String(item.date).slice(0, 10) === selectedDate
          );

          dailyStatus = record
            ? String(record.status).toUpperCase()
            : 'NOT MARKED';
        }

        return {
          id: student.id,
          name: student.fullName || 'Unknown',
          rollNumber: student.rollNumber || '—',
          department: student.department || '—',
          year: student.year || '—',
          section: student.section || '—',
          present,
          absent,
          marked,
          percentage,
          dailyStatus,
        };
      })
      .filter(row =>
        normalize(row.name).includes(searchText) ||
        normalize(row.rollNumber).includes(searchText) ||
        normalize(row.department).includes(searchText) ||
        normalize(row.year).includes(searchText) ||
        normalize(row.section).includes(searchText)
      );
  }, [
    filteredStudents,
    attendance,
    reportDates,
    period,
    selectedDate,
    search,
  ]);

  // All daily summary figures use the selected student group.
  const summary = useMemo(() => {
    if (period === 'daily') {
      const selectedStudentIds = new Set(
        filteredStudents.map(student => String(student.id))
      );

      const records = attendance.filter(record =>
        String(record.date).slice(0, 10) === selectedDate &&
        selectedStudentIds.has(String(record.studentId))
      );

      const present = records.filter(isPresent).length;
      const absent = records.filter(isAbsent).length;

      const markedStudentIds = new Set(
        records.map(record => String(record.studentId))
      );

      const notMarked = filteredStudents.filter(
        student => !markedStudentIds.has(String(student.id))
      ).length;

      return {
        present,
        absent,
        notMarked,
        percentage: filteredStudents.length
          ? (present / filteredStudents.length) * 100
          : 0,
      };
    }

    const present = reportRows.reduce(
      (sum, row) => sum + row.present,
      0
    );

    const absent = reportRows.reduce(
      (sum, row) => sum + row.absent,
      0
    );

    return {
      present,
      absent,
      notMarked: 0,
      percentage: present + absent > 0
        ? (present / (present + absent)) * 100
        : 0,
    };
  }, [period, attendance, selectedDate, filteredStudents, reportRows]);

  const reportTitle = useMemo(() => {
    if (period === 'daily') {
      return `Daily Report — ${formatDate(selectedDate)}`;
    }

    if (period === 'weekly') {
      if (reportDates.length === 0) {
        return 'Weekly Attendance Report';
      }

      return `Weekly Attendance Report — ${formatRange(
        reportDates[0],
        reportDates[reportDates.length - 1]
      )}`;
    }

    if (period === 'monthly') {
      return `Monthly Report — ${getMonthLabel(selectedMonth)}`;
    }

    return `Custom Range Report — ${formatRange(
      rangeStart,
      rangeEnd > today ? today : rangeEnd
    )}`;
  }, [
    period,
    selectedDate,
    selectedMonth,
    rangeStart,
    rangeEnd,
    reportDates,
    today,
  ]);

  const filterDescription = [
    selectedDepartment !== 'all' ? selectedDepartment : null,
    selectedYear !== 'all' ? selectedYear : null,
    selectedSection !== 'all' ? `Section ${selectedSection}` : null,
  ].filter(Boolean).join(' · ') || 'All departments, years and sections';

  function exportCSV() {
    const headers = period === 'daily'
      ? [
          'Student ID',
          'Student Name',
          'Roll Number',
          'Department',
          'Year',
          'Section',
          'Date',
          'Status',
        ]
      : [
          'Student ID',
          'Student Name',
          'Roll Number',
          'Department',
          'Year',
          'Section',
          'From Date',
          'To Date',
          'Present Days',
          'Absent Days',
          'Marked Days',
          'Attendance Percentage',
        ];

    const reportStart = reportDates[0] || '';
    const reportEnd = reportDates[reportDates.length - 1] || '';

    const rows = reportRows.map(row =>
      period === 'daily'
        ? [
            row.id,
            row.name,
            row.rollNumber,
            row.department,
            row.year,
            row.section,
            selectedDate,
            row.dailyStatus,
          ]
        : [
            row.id,
            row.name,
            row.rollNumber,
            row.department,
            row.year,
            row.section,
            reportStart,
            reportEnd,
            row.present,
            row.absent,
            row.marked,
            `${row.percentage.toFixed(2)}%`,
          ]
    );

    const escapeCSV = value =>
      `"${String(value ?? '').replace(/"/g, '""')}"`;

    const csv = [headers, ...rows]
      .map(row => row.map(escapeCSV).join(','))
      .join('\r\n');

    const blob = new Blob(['\uFEFF' + csv], {
      type: 'text/csv;charset=utf-8;',
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    const filenamePeriod = period === 'custom'
      ? `${rangeStart}-to-${rangeEnd}`
      : period === 'monthly'
        ? selectedMonth
        : selectedDate;

    const safeGroup = [
      selectedDepartment,
      selectedYear,
      selectedSection,
    ].filter(value => value !== 'all')
      .join('-')
      .replace(/[^a-zA-Z0-9_-]/g, '-');

    link.href = url;
    link.download =
      `attendance-${period}-${filenamePeriod}${safeGroup ? `-${safeGroup}` : ''}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function handleLogout() {
    sessionStorage.removeItem('jwtToken');
    window.location.href = '/login';
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col bg-slate-950 text-white lg:flex">
        <div className="flex h-20 items-center gap-3 border-b border-white/10 px-6">
          <div className="rounded-xl bg-blue-600 p-2">
            <GraduationCap size={25} />
          </div>

          <div>
            <h1 className="text-lg font-bold">AttendEase</h1>
            <p className="text-xs text-slate-400">
              Attendance Management
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-2 px-4 py-6">
          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Main menu
          </p>

          <NavItem to="/dashboard" icon={<LayoutDashboard size={19} />}>
            Dashboard
          </NavItem>

          <NavItem to="/students" icon={<Users size={19} />}>
            Students
          </NavItem>

          <NavItem to="/attendance" icon={<CalendarCheck size={19} />}>
            Attendance
          </NavItem>

          <NavItem to="/reports" active icon={<ClipboardList size={19} />}>
            Reports
          </NavItem>

          <NavItem to="/settings" icon={<Settings size={19} />}>
            Settings
          </NavItem>
        </nav>

        <button
          onClick={handleLogout}
          className="m-4 flex items-center gap-3 rounded-xl px-4 py-3 text-slate-300 hover:bg-white/10"
        >
          <LogOut size={19} />
          Logout
        </button>
      </aside>

      <main className="min-h-screen lg:ml-64">
        <header className="flex h-20 items-center justify-between border-b border-slate-200 bg-white px-5 md:px-8">
          <div>
            <p className="text-sm text-slate-500">
              AttendEase / Reports
            </p>
            <h2 className="text-xl font-bold text-slate-900">
              Attendance Reports
            </h2>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50"
          >
            <LogOut size={17} />
            Logout
          </button>
        </header>

        <div className="space-y-7 p-5 md:p-8">
          <section className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-2xl font-bold text-slate-900">
                Report Center
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Review attendance by period, department, year and section.
              </p>
            </div>

            <button
              onClick={loadReports}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={17} />
              Refresh
            </button>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 md:p-6">
            <div className="mb-5 flex flex-wrap gap-2">
              {[
                { value: 'daily', label: 'Daily Report' },
                { value: 'weekly', label: 'Weekly Report' },
                { value: 'monthly', label: 'Monthly Report' },
                { value: 'custom', label: 'Custom Range' },
              ].map(item => (
                <button
                  key={item.value}
                  onClick={() => setPeriod(item.value)}
                  className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${
                    period === item.value
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Department, year and section filters */}
            <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <SelectField
                label="Department"
                value={selectedDepartment}
                onChange={setSelectedDepartment}
                options={departments}
              />

              <SelectField
                label="Year of Study"
                value={selectedYear}
                onChange={setSelectedYear}
                options={years}
              />

              <SelectField
                label="Section"
                value={selectedSection}
                onChange={setSelectedSection}
                options={sections}
              />
            </div>

            <div className="flex flex-wrap items-end gap-4">
              {period === 'daily' && (
                <DateField
                  label="Select date"
                  value={selectedDate}
                  max={today}
                  onChange={setSelectedDate}
                />
              )}

              {period === 'weekly' && (
                <DateField
                  label="Select a date in the required week"
                  value={selectedDate}
                  max={today}
                  onChange={setSelectedDate}
                />
              )}

              {period === 'monthly' && (
                <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                  Select month
                  <input
                    type="month"
                    value={selectedMonth}
                    max={currentMonth}
                    onChange={event => setSelectedMonth(event.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2.5"
                  />
                </label>
              )}

              {period === 'custom' && (
                <>
                  <DateField
                    label="From date"
                    value={rangeStart}
                    max={today}
                    onChange={setRangeStart}
                  />

                  <DateField
                    label="To date"
                    value={rangeEnd}
                    min={rangeStart}
                    max={today}
                    onChange={setRangeEnd}
                  />
                </>
              )}

              <div className="flex min-w-56 items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5">
                <Search size={17} className="text-slate-400" />
                <input
                  value={search}
                  onChange={event => setSearch(event.target.value)}
                  placeholder="Search students..."
                  className="w-full text-sm outline-none"
                />
              </div>

              <button
                onClick={exportCSV}
                disabled={
                  loading ||
                  error !== '' ||
                  reportRows.length === 0 ||
                  reportDates.length === 0
                }
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download size={17} />
                Export CSV
              </button>
            </div>

            <p className="mt-4 text-sm font-medium text-blue-700">
              Selected group: {filterDescription}
            </p>

            {period === 'weekly' && (
              <p className="mt-2 text-sm text-slate-500">
                Monday to Saturday. Select any date to view its week.
                Future dates are excluded.
              </p>
            )}

            {period === 'monthly' && (
              <p className="mt-2 text-sm text-slate-500">
                Sundays and future dates are excluded. Unmarked days are
                not counted as absences.
              </p>
            )}

            {period === 'custom' && (
              <p className="mt-2 text-sm text-slate-500">
                Select any start and end dates, including a full semester.
                Sundays and future dates are excluded. Unmarked days are not
                counted as absences.
              </p>
            )}

            {period === 'custom' && rangeStart && rangeEnd && rangeStart > rangeEnd && (
              <p className="mt-3 text-sm font-medium text-red-600">
                The From date must be on or before the To date.
              </p>
            )}
          </section>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <p>{error}</p>
              <button
                onClick={loadReports}
                className="mt-2 font-semibold underline"
              >
                Try again
              </button>
            </div>
          )}

          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-slate-500">
              Loading attendance report...
            </div>
          ) : !error && (
            <>
              <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  title="Active Students"
                  value={filteredStudents.length}
                />

                <StatCard
                  title="Present Records"
                  value={summary.present}
                />

                <StatCard
                  title="Absent Records"
                  value={summary.absent}
                />

                <StatCard
                  title={period === 'daily' ? 'Not Marked' : 'Attendance Rate'}
                  value={period === 'daily'
                    ? summary.notMarked
                    : `${summary.percentage.toFixed(1)}%`}
                />
              </section>

              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="flex items-center gap-3 border-b border-slate-100 p-6">
                  <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                    <FileBarChart size={22} />
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-900">
                      {reportTitle}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      {filterDescription} · Showing {reportRows.length} student records
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-5 py-4">Student</th>
                        <th className="px-5 py-4">Roll Number</th>
                        <th className="px-5 py-4">Department</th>
                        <th className="px-5 py-4">Year</th>
                        <th className="px-5 py-4">Section</th>

                        {period === 'daily' ? (
                          <th className="px-5 py-4">Status</th>
                        ) : (
                          <>
                            <th className="px-5 py-4">Present</th>
                            <th className="px-5 py-4">Absent</th>
                            <th className="px-5 py-4">Marked Days</th>
                            <th className="px-5 py-4">Attendance %</th>
                          </>
                        )}
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {reportRows.map(row => (
                        <tr key={row.id} className="hover:bg-slate-50">
                          <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-900">
                            {row.name}
                          </td>

                          <td className="px-5 py-4 text-slate-600">
                            {row.rollNumber}
                          </td>

                          <td className="px-5 py-4 text-slate-600">
                            {row.department}
                          </td>

                          <td className="px-5 py-4 text-slate-600">
                            {row.year}
                          </td>

                          <td className="px-5 py-4 text-slate-600">
                            {row.section}
                          </td>

                          {period === 'daily' ? (
                            <td className="px-5 py-4">
                              <StatusBadge status={row.dailyStatus} />
                            </td>
                          ) : (
                            <>
                              <td className="px-5 py-4 text-green-700">
                                {row.present}
                              </td>

                              <td className="px-5 py-4 text-red-700">
                                {row.absent}
                              </td>

                              <td className="px-5 py-4">
                                {row.marked}
                              </td>

                              <td className="px-5 py-4 font-semibold">
                                {row.marked > 0
                                  ? `${row.percentage.toFixed(1)}%`
                                  : '—'}
                              </td>
                            </>
                          )}
                        </tr>
                      ))}

                      {reportRows.length === 0 && (
                        <tr>
                          <td
                            colSpan={period === 'daily' ? 6 : 10}
                            className="px-5 py-12 text-center text-slate-500"
                          >
                            {period === 'custom' && rangeStart > rangeEnd
                              ? 'Choose a valid date range.'
                              : reportDates.length === 0
                                ? 'No report dates are available for this selection.'
                                : 'No students match the selected filters or search.'}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="border-t border-slate-100 px-6 py-4 text-xs text-slate-400">
                  Reports use student and attendance API data. Attendance
                  percentage uses recorded PRESENT and ABSENT days only.
                </div>
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

function SelectField({ label, value, onChange, options }) {
  return (
    <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
      {label}
      <select
        value={value}
        onChange={event => onChange(event.target.value)}
        className="rounded-xl border border-slate-200 bg-white px-4 py-2.5"
      >
        <option value="all">All {label === 'Year of Study' ? 'Years' : `${label}s`}</option>

        {options.map(option => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function DateField({ label, value, min, max, onChange }) {
  return (
    <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
      {label}
      <input
        type="date"
        value={value}
        min={min}
        max={max}
        onChange={event => onChange(event.target.value)}
        className="rounded-xl border border-slate-200 bg-white px-4 py-2.5"
      />
    </label>
  );
}

function NavItem({ to, icon, children, active = false }) {
  return (
    <Link
      to={to}
      className={`flex items-center gap-3 rounded-xl px-4 py-3 font-medium ${
        active
          ? 'bg-blue-600 text-white'
          : 'text-slate-300 hover:bg-white/10'
      }`}
    >
      {icon}
      {children}
    </Link>
  );
}

function StatCard({ title, value }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <p className="text-sm font-medium text-slate-500">{title}</p>
      <p className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
        {value}
      </p>
    </div>
  );
}

function StatusBadge({ status }) {
  const normalized = String(status || '').toUpperCase();

  const styles = {
    PRESENT: 'bg-green-50 text-green-700',
    ABSENT: 'bg-red-50 text-red-700',
    'NOT MARKED': 'bg-amber-50 text-amber-700',
    LATE: 'bg-orange-50 text-orange-700',
  };

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${
        styles[normalized] || 'bg-slate-100 text-slate-700'
      }`}
    >
      {normalized === 'NOT MARKED'
        ? 'Not Marked'
        : normalized
          ? normalized.charAt(0) + normalized.slice(1).toLowerCase()
          : 'Unknown'}
    </span>
  );
}
