import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  GraduationCap,
  LockKeyhole,
  Eye,
  EyeOff,
  CheckCircle,
  ShieldCheck,
  LoaderCircle,
} from 'lucide-react';
import { apiRequest } from '../services/api';

export default function ActivateAccount() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get('token');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();

    setError('');
    setSuccess('');

    if (!token) {
      setError('The activation link is missing its token.');
      return;
    }

    if (password.length < 8 || password.length > 72) {
      setError('Password must contain between 8 and 72 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const response = await apiRequest('/api/auth/activate', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      });

      setSuccess(
        response?.message || 'Account activated successfully.'
      );

      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setShowConfirmPassword(false);
    } catch (err) {
      setError(err.message || 'Unable to activate your account.');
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
              Secure Account Setup
            </p>

            <h2 className="text-4xl font-bold leading-tight">
              One step closer to your teaching dashboard.
            </h2>

            <p className="mt-5 leading-7 text-blue-100">
              Create a secure password to activate your teacher account
              and access your attendance management portal.
            </p>
          </div>

          <p className="text-sm text-blue-200">
            Student Attendance Management System
          </p>
        </div>

        {/* Activation form */}
        <div className="p-6 sm:p-10 lg:p-12">
          {/* Mobile branding */}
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
            TEACHER ACCOUNT
          </p>

          <h2 className="mt-2 text-3xl font-bold text-slate-900">
            Activate Account
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Create a password to activate your teacher account and
            securely access your dashboard.
          </p>

          {!token && (
            <div
              role="alert"
              className="mt-6 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              The activation link is invalid or missing its token.
              Please use the complete link from your email.
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-6 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {error}
            </div>
          )}

          {success ? (
            <div className="mt-8">
              <div className="flex items-start gap-3 rounded-xl bg-emerald-50 p-4">
                <CheckCircle
                  size={23}
                  className="mt-0.5 shrink-0 text-emerald-600"
                />

                <div>
                  <h3 className="font-semibold text-emerald-800">
                    Account Activated
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-emerald-700">
                    {success}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate('/login', { replace: true })}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 font-semibold text-white transition hover:bg-blue-700"
              >
                Go to Login
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              {/* New Password */}
              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  New Password
                </label>

                <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">
                  <LockKeyhole
                    size={19}
                    className="shrink-0 text-slate-400"
                  />

                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    minLength={8}
                    maxLength={72}
                    required
                    placeholder="Create a password"
                    className="w-full py-3.5 text-sm outline-none"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword((previous) => !previous)
                    }
                    className="shrink-0 text-slate-400 hover:text-slate-700"
                    aria-label={
                      showPassword ? 'Hide password' : 'Show password'
                    }
                    aria-pressed={showPassword}
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>

                <p className="mt-2 text-xs text-slate-400">
                  Use between 8 and 72 characters.
                </p>
              </div>

              {/* Confirm Password */}
              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Confirm Password
                </label>

                <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">
                  <ShieldCheck
                    size={19}
                    className="shrink-0 text-slate-400"
                  />

                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) =>
                      setConfirmPassword(event.target.value)
                    }
                    minLength={8}
                    maxLength={72}
                    required
                    placeholder="Confirm your password"
                    className="w-full py-3.5 text-sm outline-none"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword((previous) => !previous)
                    }
                    className="shrink-0 text-slate-400 hover:text-slate-700"
                    aria-label={
                      showConfirmPassword
                        ? 'Hide confirm password'
                        : 'Show confirm password'
                    }
                    aria-pressed={showConfirmPassword}
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              {/* Submit button */}
              <button
                type="submit"
                disabled={loading || !token}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading && (
                  <LoaderCircle size={19} className="animate-spin" />
                )}

                {loading
                  ? 'Activating Account...'
                  : 'Set Password & Activate'}
              </button>
            </form>
          )}

          <p className="mt-8 text-center text-xs leading-5 text-slate-400">
            Secure access for authorized teachers. Keep your password
            confidential.
          </p>
        </div>
      </div>
    </div>
  );
}
