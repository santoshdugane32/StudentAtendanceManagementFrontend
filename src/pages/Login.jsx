
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  LoaderCircle,
} from 'lucide-react';
import { loginUser } from '../services/authService.js';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();

    setError('');
    setLoading(true);

    try {
      // Authenticate the user and receive the JWT and role.
      const { token, role } = await loginUser(email, password);

      // Save the JWT for this browser tab's session.
      sessionStorage.setItem('jwtToken', token);

      // Redirect according to the user's role.
      if (role === 'ADMIN') {
        navigate('/dashboard', { replace: true });
      } else if (role === 'TEACHER') {
        navigate('/teacher-dashboard', { replace: true });
      } else if (role === 'STUDENT') {
        navigate('/student-dashboard', { replace: true });
      } else {
        sessionStorage.removeItem('jwtToken');
        setError('Unknown user role. Please contact the administrator.');
      }
    } catch (err) {
      sessionStorage.removeItem('jwtToken');
      setError(err.message || 'Unable to log in. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl md:grid-cols-2">

        {/* Left-side branding */}
        <div className="hidden flex-col justify-between bg-blue-700 p-10 text-white md:flex">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white/15 p-3">
              <GraduationCap size={30} />
            </div>

            <div>
              <h1 className="text-xl font-bold">AttendEase</h1>
              <p className="text-sm text-blue-100">
                Attendance Management
              </p>
            </div>
          </div>

          <div>
            <p className="mb-4 text-sm font-semibold uppercase tracking-widest text-blue-200">
              School & College Portal
            </p>

            <h2 className="text-4xl font-bold leading-tight">
              A smarter way to manage student attendance.
            </h2>

            <p className="mt-5 leading-7 text-blue-100">
              Manage student records, track daily attendance, and view
              reports from one central place.
            </p>
          </div>

          <p className="text-sm text-blue-200">
            Student Attendance Management System
          </p>
        </div>

        {/* Login form */}
        <div className="p-6 sm:p-10 lg:p-12">
          <div className="mb-8 md:hidden">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-600 p-3 text-white">
                <GraduationCap size={28} />
              </div>

              <div>
                <h1 className="text-xl font-bold text-slate-900">
                  AttendEase
                </h1>
                <p className="text-sm text-slate-500">
                  Attendance Management
                </p>
              </div>
            </div>
          </div>

          <p className="text-sm font-semibold text-blue-600">
            WELCOME BACK
          </p>

          <h2 className="mt-2 text-3xl font-bold text-slate-900">
            Sign in
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Enter your account details to continue.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Email address
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">
                <Mail size={19} className="shrink-0 text-slate-400" />

                <input
                  id="email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@institution.edu"
                  className="w-full py-3.5 text-sm outline-none"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Password
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">
                <LockKeyhole
                  size={19}
                  className="shrink-0 text-slate-400"
                />

                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  className="w-full py-3.5 text-sm outline-none"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((previous) => !previous)}
                  className="text-slate-400 hover:text-slate-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </div>

            {/* Error message */}
            {error && (
              <div
                role="alert"
                className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700"
              >
                {error}
              </div>
            )}

            {/* Submit button */}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading && (
                <LoaderCircle size={19} className="animate-spin" />
              )}

              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="mt-8 text-center text-xs leading-5 text-slate-400">
            Protected access for authorized school and college users.
          </p>
        </div>
      </div>
    </div>
  );
}
