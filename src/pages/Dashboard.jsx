
import { useEffect, useMemo, useState } from 'react'
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  ClipboardList,
  Settings,
  LogOut,
  GraduationCap,
  Bell,
  Search,
  TrendingUp,
  Clock,
  CheckCircle2,
  XCircle,
  Menu,
} from 'lucide-react'

import FaceAttendanceCamera from '../components/FaceAttendanceCamera'
import { apiRequest } from '../services/api'
import { Link } from 'react-router-dom';

function getDateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function getWeekDates() {
  const today = new Date()
  const dayOfWeek = today.getDay()
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek

  const monday = new Date(today)
  monday.setDate(today.getDate() + mondayOffset)

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday)
    date.setDate(monday.getDate() + index)
    return date
  }).filter(date => date <= today)
}

function isPresent(record) {
  return String(record.status).toUpperCase() === 'PRESENT'
}

export default function Dashboard() {

  const [students, setStudents] = useState([])
  const [attendance, setAttendance] = useState([])
  const [todayPresentCount, setTodayPresentCount] = useState(null)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadDashboard() {
    try {
      setLoading(true)
      setError('')

      const [studentsData, attendanceData, summaryData] =
        await Promise.all([
          apiRequest('/api/students'),
          apiRequest('/api/attendance'),
          apiRequest('/api/attendance/summary/today'),
        ])

      setStudents(studentsData)
      setAttendance(attendanceData)
      setTodayPresentCount(summaryData.present)
    } catch (error) {
      setError(error.message || 'Failed to load dashboard data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false

    async function fetchInitial() {
      try {
        const [studentsData, attendanceData, summaryData] =
          await Promise.all([
            apiRequest('/api/students'),
            apiRequest('/api/attendance'),
            apiRequest('/api/attendance/summary/today'),
          ])

        if (cancelled) return

        setStudents(studentsData)
        setAttendance(attendanceData)
        setTodayPresentCount(summaryData.present)
        setError('')
      } catch (error) {
        if (!cancelled) {
          setError(error.message || 'Failed to load dashboard data.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    fetchInitial()

    return () => {
      cancelled = true
    }
  }, [])


  const today = getDateKey()

  const activeStudents = useMemo(
    () => students.filter(student => student.active !== false),
    [students]
  )

  const todayRecords = useMemo(
    () => attendance.filter(record => record.date === today),
    [attendance, today]
  )

  // Count each student only once, even if duplicate records exist.
  const presentStudentIds = useMemo(() => {
    return new Set(
      todayRecords
        .filter(isPresent)
        .map(record => String(record.studentId))
    )
  }, [todayRecords])

  const totalStudents = activeStudents.length

  const presentToday =
    todayPresentCount ?? presentStudentIds.size

  const notMarkedPresent = Math.max(
    0,
    totalStudents - presentToday
  )
  const attendanceRate = totalStudents > 0
    ? (presentToday / totalStudents) * 100
    : 0

  const weeklyAttendance = useMemo(() => {
    return getWeekDates().map(date => {
      const dateKey = getDateKey(date)

      const presentIds = new Set(
        attendance
          .filter(record => record.date === dateKey && isPresent(record))
          .map(record => String(record.studentId))
      )

      return {
        day: date.toLocaleDateString('en-IN', { weekday: 'short' }),
        date: dateKey,
        value: totalStudents > 0
          ? (presentIds.size / totalStudents) * 100
          : 0,
      }
    })
  }, [attendance, totalStudents])


  const recentAttendance = useMemo(() => {
    const studentById = new Map(
      students.map(student => [String(student.id), student])
    )

    return todayRecords
      .map(record => {
        const student = studentById.get(String(record.studentId))

        return {
          ...record,
          name: record.studentName || student?.fullName || 'Unknown student',
          roll: student?.rollNumber || '—',
          department: student?.department || '—',
        }
      })
      .filter(record => {
        const searchText = search.toLowerCase()

        return (
          record.name.toLowerCase().includes(searchText) ||
          record.roll.toLowerCase().includes(searchText) ||
          record.department.toLowerCase().includes(searchText)
        )
      })
      .sort((a, b) =>
        String(b.markedAt || '').localeCompare(String(a.markedAt || ''))
      )
      .slice(0, 5)
  }, [todayRecords, students, search])

  function handleLogout() {
    sessionStorage.removeItem('jwtToken')
    window.location.href = '/login'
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
            <p className="text-xs text-slate-400">Attendance Management</p>
          </div>
        </div>

        <nav className="flex-1 space-y-2 px-4 py-6">
          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Main menu
          </p>

          <a href="/dashboard" className="flex items-center gap-3 rounded-xl bg-blue-600 px-4 py-3 font-medium">
            <LayoutDashboard size={19} /> Dashboard
          </a>
          <a href="/students" className="flex items-center gap-3 rounded-xl px-4 py-3 text-slate-300 hover:bg-white/10">
            <Users size={19} /> Students
          </a>
          
          <a href="/attendance" className="flex items-center gap-3 rounded-xl px-4 py-3 text-slate-300 hover:bg-white/10">
            <CalendarCheck size={19} /> Attendance
          </a>
          <a href="/reports" className="flex items-center gap-3 rounded-xl px-4 py-3 text-slate-300 hover:bg-white/10">
            <ClipboardList size={19} /> Reports
          </a>
          <a href="/settings" className="flex items-center gap-3 rounded-xl px-4 py-3 text-slate-300 hover:bg-white/10">
            <Settings size={19} /> Settings
          </a>
        </nav>

        <button onClick={handleLogout} className="m-4 flex items-center gap-3 rounded-xl px-4 py-3 text-slate-300 hover:bg-white/10">
          <LogOut size={19} /> Logout
        </button>
      </aside>

      <main className="min-h-screen lg:ml-64">
        <header className="sticky top-0 z-10 flex h-20 items-center justify-between border-b border-slate-200 bg-white/90 px-5 backdrop-blur md:px-8">
          <div className="flex items-center gap-3">
            <Menu className="text-slate-500 lg:hidden" />
            <div>
              <p className="text-sm text-slate-500">Welcome back</p>
              <h2 className="text-xl font-bold text-slate-900">Dashboard Overview</h2>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button aria-label="Notifications" className="relative rounded-xl border border-slate-200 p-2.5">
              <Bell size={19} />
            </button>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">
                A
              </div>
              <div className="hidden sm:block">
                <p className="text-sm font-semibold">Administrator</p>
                <p className="text-xs text-slate-500">College Admin</p>
              </div>
            </div>
          </div>
        </header>

        <div className="space-y-7 p-5 md:p-8">
         
<div className="flex flex-wrap items-center justify-between gap-4">
  <div>
    <h3 className="text-2xl font-bold text-slate-900">
      College Overview
    </h3>
    <p className="mt-1 text-sm text-slate-500">
      Monitor students and daily attendance.
    </p>
  </div>

  <div className="flex flex-wrap items-center gap-3">
    <Link
      to="/students/register"
      className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
    >
      <Users size={18} />
      Register Student
    </Link>

    <Link
      to="/teachers/register"
      className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800"
    >
      <GraduationCap size={18} />
      Register Teacher
    </Link>

    <p className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
      {new Date().toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })}
    </p>
  </div>
</div>


          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <p>{error}</p>
              <button onClick={loadDashboard} className="mt-2 font-semibold underline">
                Try again
              </button>
            </div>
          )}

          {loading ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500">
              Loading real dashboard data...
            </div>
          ) : !error && (
            <>
              <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard title="Total Students" value={totalStudents.toLocaleString('en-IN')} change="Active student records" icon={<Users size={22} />} color="blue" />
                <StatCard title="Present Today" value={presentToday.toLocaleString('en-IN')} change={`${attendanceRate.toFixed(1)}% of active students`} icon={<CheckCircle2 size={22} />} color="green" />
                <StatCard title="Not Marked Present" value={notMarkedPresent.toLocaleString('en-IN')} change="Includes students without a record" icon={<XCircle size={22} />} color="red" />
                <StatCard title="Attendance Rate" value={`${attendanceRate.toFixed(1)}%`} change="Based on active students" icon={<TrendingUp size={22} />} color="purple" />
              </section>

              <section className="grid gap-6 xl:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 xl:col-span-2">
                  <div className="mb-6 flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-slate-900">Weekly Attendance</h3>
                      <p className="mt-1 text-sm text-slate-500">
                        Percentage of active students marked present each day
                      </p>
                    </div>
                    <span className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700">
                      This week
                    </span>
                  </div>

                  {weeklyAttendance.length === 0 ? (
                    <p className="py-12 text-center text-sm text-slate-500">No weekly data available.</p>
                  ) : (
                    <div className="flex h-56 items-end justify-around gap-4 border-b border-slate-100 pb-2">
                      {weeklyAttendance.map(item => (
                        <div key={item.date} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                          <span className="text-xs font-semibold text-slate-500">
                            {item.value.toFixed(0)}%
                          </span>
                          <div className="flex h-[75%] w-full max-w-12 items-end">
                            <div
                              className="w-full rounded-t-lg bg-blue-500 transition hover:bg-blue-700"
                              style={{ height: `${Math.min(100, item.value)}%` }}
                              title={`${item.date}: ${item.value.toFixed(1)}%`}
                            />
                          </div>
                          <span className="text-xs text-slate-500">{item.day}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                  <div className="mb-5 flex items-center gap-3">
                    <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                      <Clock size={22} />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">Attendance Summary</h3>
                      <p className="text-sm text-slate-500">Today's actual records</p>
                    </div>
                  </div>

                  <div className="space-y-5">
                    <SummaryRow label="Present" value={`${attendanceRate.toFixed(1)}%`} color="bg-green-500" width={`${attendanceRate}%`} />
                    <SummaryRow label="Not marked present" value={`${(100 - attendanceRate).toFixed(1)}%`} color="bg-red-500" width={`${100 - attendanceRate}%`} />
                  </div>

                  {todayRecords.length === 0 && (
                    <p className="mt-6 rounded-xl bg-blue-50 p-4 text-sm leading-6 text-blue-800">
                      No attendance records have been found for today.
                    </p>
                  )}
                </div>
              </section>

              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-6">
                  <div>
                    <h3 className="font-bold text-slate-900">Today's Attendance</h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Actual attendance records from your backend
                    </p>
                  </div>

                  <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">
                    <Search size={17} className="text-slate-400" />
                    <input
                      aria-label="Search students"
                      value={search}
                      onChange={event => setSearch(event.target.value)}
                      placeholder="Search students..."
                      className="w-36 text-sm outline-none sm:w-48"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-6 py-4 font-semibold">Student</th>
                        <th className="px-6 py-4 font-semibold">Roll Number</th>
                        <th className="px-6 py-4 font-semibold">Department</th>
                        <th className="px-6 py-4 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {recentAttendance.map(record => (
                        <tr key={record.id} className="hover:bg-slate-50">
                          <td className="whitespace-nowrap px-6 py-4 font-medium text-slate-900">{record.name}</td>
                          <td className="px-6 py-4 text-slate-500">{record.roll}</td>
                          <td className="px-6 py-4 text-slate-500">{record.department}</td>
                          <td className="px-6 py-4">
                            <StatusBadge status={record.status} />
                          </td>
                        </tr>
                      ))}
                      {recentAttendance.length === 0 && (
                        <tr>
                          <td colSpan="4" className="px-6 py-10 text-center text-slate-500">
                            {search ? 'No matching students found.' : 'No attendance records found for today.'}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <p className="border-t border-slate-100 px-6 py-4 text-xs text-slate-400">
                  Data loaded from your Spring Boot APIs.
                </p>
              </section>
            </>
          )}

          <FaceAttendanceCamera
            onAttendanceMarked={loadDashboard}
            students={students}
          />
        </div>
      </main>
    </div>
  )
}

function StatCard({ title, value, change, icon, color }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    red: 'bg-red-50 text-red-600',
    purple: 'bg-purple-50 text-purple-600',
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`rounded-xl p-3 ${colors[color]}`}>{icon}</div>
      </div>
      <p className="mt-5 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
      <p className="mt-2 text-xs text-slate-500">{change}</p>
    </div>
  )
}

function SummaryRow({ label, value, color, width }) {
  return (
    <div>
      <div className="mb-2 flex justify-between gap-2 text-sm">
        <span className="text-slate-600">{label}</span>
        <span className="font-semibold text-slate-900">{value}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${color}`} style={{ width }} />
      </div>
    </div>
  )
}

function StatusBadge({ status }) {
  const normalized = String(status || '').toUpperCase()

  const styles = {
    PRESENT: 'bg-green-50 text-green-700',
    ABSENT: 'bg-red-50 text-red-700',
    LATE: 'bg-amber-50 text-amber-700',
  }

  const label = normalized
    ? normalized.charAt(0) + normalized.slice(1).toLowerCase()
    : 'Unknown'

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${styles[normalized] || 'bg-slate-100 text-slate-700'}`}>
      {label}
    </span>
  )
}
