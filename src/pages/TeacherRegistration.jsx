import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UserPlus,
  Mail,
  ShieldCheck,
  ArrowLeft,
  CheckCircle,
  UserRound,
  Building2,
  Send,
  LoaderCircle,
  CircleAlert,
  ArrowRight,
  GraduationCap,
  RefreshCw,
  Check,
  LockKeyhole,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { assignmentKey } from '../utils/assignmentUtils';

const initialForm = {
  name: '',
  email: '',
  department: '',
};

const departments = [
  { value: 'CSE', label: 'Computer Science (CSE)' },
  { value: 'ECE', label: 'Electronics & Communication (ECE)' },
  { value: 'CIVIL', label: 'Civil Engineering (CIVIL)' },
  { value: 'MECH', label: 'Mechanical Engineering (MECH)' },
  { value: 'Electrical', label: 'Electrical Engineering' },
  { value: 'ISE', label: 'Information Science (ISE)' },
  { value: 'AIML', label: 'AI & Machine Learning (AIML)' },
];

const years = ['1st Year', '2nd Year', '3rd Year', '4th Year'];
const sections = ['A', 'B', 'C', 'D'];

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-blue-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10';

function FormField({ label, icon: Icon, children }) {
  return (
    <div className="min-w-0">
      <label className="mb-1.5 block text-sm font-semibold text-slate-700">
        {label} <span className="text-rose-500">*</span>
      </label>
      <div className="relative">
        <Icon
          size={18}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
        />
        {children}
      </div>
    </div>
  );
}

function RegistrationSteps({ step }) {
  const steps = [
    'Teacher Details',
    'Verify Email',
    'Complete Registration',
  ];

  return (
    <div className="mb-7 flex items-start">
      {steps.map((label, index) => {
        const number = index + 1;
        const completed = step > number;
        const active = step === number;

        return (
          <div key={label} className="relative flex-1">
            {index < steps.length - 1 && (
              <div
                className={`absolute left-[calc(50%+17px)] right-[-2px] top-4 h-0.5 ${
                  completed ? 'bg-blue-600' : 'bg-slate-200'
                }`}
              />
            )}

            <div className="relative flex flex-col items-center">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition ${
                  completed || active
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-500'
                }`}
              >
                {completed ? (
                  <Check size={16} />
                ) : (
                  <span className="text-xs font-bold">{number}</span>
                )}
              </div>

              <span
                className={`mt-2 px-1 text-center text-[10px] font-medium sm:text-xs ${
                  active || completed
                    ? 'text-blue-700'
                    : 'text-slate-500'
                }`}
              >
                {label}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function TeacherRegistration() {
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);

  const [saving, setSaving] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [createdTeacher, setCreatedTeacher] = useState(null);

  const [newAssignments, setNewAssignments] = useState([]);
  const [draftYear, setDraftYear] = useState('1st Year');
  const [draftSection, setDraftSection] = useState('A');

  const [teachersList, setTeachersList] = useState([]);
  const [teachersLoading, setTeachersLoading] = useState(true);
  const [teachersError, setTeachersError] = useState('');
  const [teachersLoaded, setTeachersLoaded] = useState(false);
  const teachersRequestInFlightRef = useRef(false);
  const isMountedRef = useRef(true);
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [editAssignments, setEditAssignments] = useState([]);
  const [editDept, setEditDept] = useState('CSE');
  const [editYear, setEditYear] = useState('1st Year');
  const [editSection, setEditSection] = useState('A');
  const [assignSaving, setAssignSaving] = useState(false);
  const [assignMessage, setAssignMessage] = useState('');
  const [assignError, setAssignError] = useState('');

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadTeachers = useCallback(async () => {
    if (teachersRequestInFlightRef.current) {
      return;
    }
    teachersRequestInFlightRef.current = true;
    setTeachersLoading(true);
    setTeachersError('');

    try {
      const list = await apiRequest('/api/teachers');
      if (!Array.isArray(list)) {
        throw new Error('The server returned an unexpected teacher list format.');
      }
      if (!isMountedRef.current) return;
      setTeachersList(list);
      setTeachersLoaded(true);
      setTeachersError('');
    } catch (err) {
      if (!isMountedRef.current) return;
      const detail = err?.message ? ` ${err.message}` : '';
      setTeachersError(
        `Existing teachers could not be loaded.${detail}`
      );
    } finally {
      teachersRequestInFlightRef.current = false;
      if (isMountedRef.current) {
        setTeachersLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchTeachers() {
      if (teachersRequestInFlightRef.current) {
        return;
      }
      teachersRequestInFlightRef.current = true;
      try {
        const list = await apiRequest('/api/teachers');
        if (!Array.isArray(list)) {
          throw new Error('The server returned an unexpected teacher list format.');
        }
        if (cancelled) return;
        setTeachersList(list);
        setTeachersLoaded(true);
        setTeachersError('');
      } catch (err) {
        if (cancelled) return;
        const detail = err?.message ? ` ${err.message}` : '';
        setTeachersError(`Existing teachers could not be loaded.${detail}`);
      } finally {
        teachersRequestInFlightRef.current = false;
        if (!cancelled) {
          setTeachersLoading(false);
        }
      }
    }

    fetchTeachers();

    return () => {
      cancelled = true;
    };
  }, [createdTeacher]);

  function addInitialAssignment() {
    if (!form.department) {
      setError('Select a department before adding a class assignment.');
      return;
    }
    const candidate = {
      department: form.department,
      year: draftYear,
      section: draftSection,
    };
    const candidateKey = assignmentKey(candidate);
    const exists = newAssignments.some((a) => assignmentKey(a) === candidateKey);
    if (exists) return;
    setNewAssignments((prev) => [...prev, candidate]);
    setError('');
  }

  function handleSelectTeacher(teacherId) {
    setSelectedTeacherId(teacherId);
    setAssignMessage('');
    setAssignError('');
    const match = teachersList.find((t) => String(t.id) === String(teacherId));
    setEditAssignments(Array.isArray(match?.assignments) ? match.assignments : []);
  }

  function addEditAssignment() {
    const candidate = {
      department: editDept,
      year: editYear,
      section: editSection,
    };
    const candidateKey = assignmentKey(candidate);
    const exists = editAssignments.some((a) => assignmentKey(a) === candidateKey);
    if (exists) return;
    setEditAssignments((prev) => [...prev, candidate]);
  }

  async function saveTeacherAssignments() {
    if (!selectedTeacherId) return;
    setAssignSaving(true);
    setAssignMessage('');
    setAssignError('');
    try {
      const updated = await apiRequest(`/api/teachers/${selectedTeacherId}/assignments`, {
        method: 'PUT',
        body: JSON.stringify(
          editAssignments.map((a) => ({
            department: a.department,
            year: a.year,
            section: a.section,
          }))
        ),
      });
      setEditAssignments(Array.isArray(updated) ? updated : []);
      setTeachersList((prev) =>
        prev.map((t) =>
          String(t.id) === String(selectedTeacherId) ? { ...t, assignments: updated } : t
        )
      );
      setAssignMessage('Teaching assignments saved successfully.');
    } catch (err) {
      setAssignError(err.message || 'Unable to save teaching assignments.');
    } finally {
      setAssignSaving(false);
    }
  }

  const currentStep = createdTeacher ? 3 : emailVerified ? 3 : otpSent ? 2 : 1;

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    if (name === 'email') {
      setEmailVerified(false);
      setOtpSent(false);
      setOtp('');
    }

    setError('');
    setMessage('');
  }

  async function sendOtp() {
    const email = form.email.trim();

    if (!email) {
      setError('Please enter the teacher email address.');
      return;
    }

    setSendingOtp(true);
    setError('');
    setMessage('');

    try {
      const result = await apiRequest(
        '/api/email-verification/send-otp',
        {
          method: 'POST',
          body: JSON.stringify({ email }),
        }
      );

      setOtpSent(true);
      setEmailVerified(false);
      setOtp('');

      setMessage(
        result?.message || 'OTP sent successfully. Please check your email.'
      );
    } catch (err) {
      setError(err.message || 'Could not send OTP.');
    } finally {
      setSendingOtp(false);
    }
  }

  async function verifyOtp() {
    if (!form.email.trim()) {
      setError('Please enter the teacher email address.');
      return;
    }

    if (otp.length !== 6) {
      setError('Please enter the complete 6-digit OTP.');
      return;
    }

    setVerifyingOtp(true);
    setError('');
    setMessage('');

    try {
      const result = await apiRequest(
        '/api/email-verification/verify-otp',
        {
          method: 'POST',
          body: JSON.stringify({
            email: form.email.trim(),
            otp: otp.trim(),
          }),
        }
      );

      setEmailVerified(true);
      setOtpSent(false);
      setOtp('');

      setMessage(
        result?.message || 'Teacher email verified successfully.'
      );
    } catch (err) {
      setError(err.message || 'OTP verification failed.');
    } finally {
      setVerifyingOtp(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setMessage('');

    if (!emailVerified) {
      setError('Please verify the teacher email first.');
      return;
    }

    setSaving(true);

    try {
      const result = await apiRequest('/api/teachers', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          department: form.department,
          assignments: newAssignments,
        }),
      });

      setCreatedTeacher(result);
      setMessage(
        'Teacher registered successfully. An activation email should be sent if email delivery succeeded.'
      );
    } catch (err) {
      setError(err.message || 'Could not register teacher.');
    } finally {
      setSaving(false);
    }
  }

  function resetForm() {
    setForm(initialForm);
    setNewAssignments([]);
    setOtp('');
    setOtpSent(false);
    setEmailVerified(false);
    setCreatedTeacher(null);
    setMessage('');
    setError('');
  }

  return (
    <div className="min-h-full bg-gradient-to-br from-blue-50 via-white to-indigo-50 px-3 py-4 sm:px-6 sm:py-6">
      <div className="mx-auto max-w-5xl">
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="mb-4 inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-white hover:text-blue-700"
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </button>

        <div className="grid overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_16px_50px_rgba(30,64,175,0.10)] md:grid-cols-[34%_66%]">
          {/* Compact branding panel */}
          <aside className="relative isolate flex flex-col overflow-hidden bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-600 p-6 text-white sm:p-8">
            <div className="pointer-events-none absolute -right-14 -top-12 -z-10 h-48 w-48 rounded-full border-[28px] border-white/10" />
            <div className="pointer-events-none absolute -bottom-16 -left-10 -z-10 h-44 w-44 rounded-full bg-blue-400/20" />

            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
                <GraduationCap size={30} />
              </div>
              <div>
                <h1 className="text-xl font-extrabold tracking-tight">
                  AttendEase
                </h1>
                <p className="text-xs text-blue-100">
                  Attendance Management
                </p>
              </div>
            </div>

            <div className="mt-8 sm:mt-12">
              <p className="text-[10px] font-bold tracking-[0.25em] text-blue-100 sm:text-xs">
                ADMINISTRATION
              </p>
              <h2 className="mt-3 text-2xl font-extrabold leading-tight sm:text-3xl">
                Add your
                <br />
                teaching team.
              </h2>
              <p className="mt-3 text-sm leading-6 text-blue-50">
                Register teachers securely using their verified email
                addresses.
              </p>
            </div>

            <div className="mt-7 space-y-3">
              <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 p-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15">
                  <ShieldCheck size={19} />
                </div>
                <div>
                  <p className="text-sm font-semibold">Email verification</p>
                  <p className="text-xs text-blue-100">
                    Confirm the teacher's email
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 p-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15">
                  <LockKeyhole size={19} />
                </div>
                <div>
                  <p className="text-sm font-semibold">Secure activation</p>
                  <p className="text-xs text-blue-100">
                    Teacher sets their own password
                  </p>
                </div>
              </div>
            </div>

            <p className="mt-auto hidden pt-8 text-[11px] text-blue-100/80 md:block">
              AttendEase · Student Attendance Management System
            </p>
          </aside>

          {/* Registration form */}
          <main className="min-w-0 p-5 sm:p-8">
            <RegistrationSteps step={currentStep} />

            {!createdTeacher ? (
              <>
                <div className="mb-5">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                      <UserPlus size={22} />
                    </div>
                    <div>
                      <h2 className="text-xl font-extrabold tracking-tight text-slate-800">
                        Teacher Registration
                      </h2>
                      <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                        Enter teacher details and verify the email.
                      </p>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <FormField label="Full Name" icon={UserRound}>
                    <input
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      required
                      maxLength={100}
                      autoComplete="name"
                      className={inputClass}
                      placeholder="Enter teacher's full name"
                    />
                  </FormField>

                  <FormField label="Email Address" icon={Mail}>
                    <div className="relative">
                      <input
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={handleChange}
                        required
                        maxLength={255}
                        autoComplete="email"
                        className={`${inputClass} pr-28 sm:pr-32`}
                        placeholder="teacher@example.com"
                      />

                      {emailVerified ? (
                        <span className="absolute right-2 top-1/2 inline-flex -translate-y-1/2 items-center gap-1 rounded-lg bg-emerald-50 px-2 py-2 text-xs font-semibold text-emerald-700">
                          <CheckCircle size={15} />
                          Verified
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={sendOtp}
                          disabled={sendingOtp || !form.email.trim()}
                          className="absolute right-1 top-1/2 inline-flex -translate-y-1/2 items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-2.5 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                        >
                          {sendingOtp ? (
                            <LoaderCircle size={15} className="animate-spin" />
                          ) : otpSent ? (
                            <RefreshCw size={14} />
                          ) : (
                            <Send size={14} />
                          )}
                          {sendingOtp
                            ? 'Sending'
                            : otpSent
                              ? 'Resend'
                              : 'Send OTP'}
                        </button>
                      )}
                    </div>
                  </FormField>

                  {otpSent && !emailVerified && (
                    <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                      <div className="flex items-start gap-2.5">
                        <Mail size={19} className="mt-0.5 shrink-0 text-blue-600" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-slate-800">
                            Verify your email
                          </p>
                          <p className="mt-1 break-words text-xs text-slate-500">
                            Enter the 6-digit code sent to {form.email.trim()}.
                          </p>

                          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                            <input
                              type="text"
                              inputMode="numeric"
                              autoComplete="one-time-code"
                              maxLength={6}
                              value={otp}
                              onChange={(event) => {
                                setOtp(event.target.value.replace(/\D/g, ''));
                                setError('');
                              }}
                              placeholder="Enter 6-digit OTP"
                              aria-label="Email verification OTP"
                              className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm tracking-[0.2em] outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                            />

                            <button
                              type="button"
                              onClick={verifyOtp}
                              disabled={verifyingOtp || otp.length !== 6}
                              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {verifyingOtp ? (
                                <LoaderCircle size={17} className="animate-spin" />
                              ) : (
                                <ShieldCheck size={17} />
                              )}
                              {verifyingOtp ? 'Verifying' : 'Verify OTP'}
                            </button>
                          </div>

                          <p className="mt-2 text-[11px] text-slate-500">
                            The OTP expires after 5 minutes.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {emailVerified && (
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800">
                      <CheckCircle size={18} className="shrink-0" />
                      <span className="font-medium">
                        Email verified successfully.
                      </span>
                    </div>
                  )}

                  <FormField label="Department" icon={Building2}>
                    <select
                      name="department"
                      value={form.department}
                      onChange={handleChange}
                      required
                      className={`${inputClass} appearance-none`}
                    >
                      <option value="">Select department</option>
                      {departments.map((department) => (
                        <option
                          key={department.value}
                          value={department.value}
                        >
                          {department.label}
                        </option>
                      ))}
                    </select>
                    <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">
                      ▾
                    </span>
                  </FormField>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <p className="mb-2 text-xs font-semibold text-slate-700">
                      Initial Class Assignments <span className="font-normal text-slate-400">(optional)</span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <select
                        value={draftYear}
                        onChange={(e) => setDraftYear(e.target.value)}
                        aria-label="Assignment year"
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700"
                      >
                        {years.map((y) => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </select>
                      <select
                        value={draftSection}
                        onChange={(e) => setDraftSection(e.target.value)}
                        aria-label="Assignment section"
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700"
                      >
                        {sections.map((s) => (
                          <option key={s} value={s}>Sec {s}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={addInitialAssignment}
                        className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                      >
                        Add Class
                      </button>
                    </div>
                    {newAssignments.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {newAssignments.map((a, idx) => (
                          <span
                            key={assignmentKey(a)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700"
                          >
                            {a.department} · {a.year} · Sec {a.section}
                            <button
                              type="button"
                              onClick={() =>
                                setNewAssignments((prev) => prev.filter((_, i) => i !== idx))
                              }
                              aria-label="Remove assignment"
                              className="text-blue-500 hover:text-blue-800"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={saving || !emailVerified}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 hover:shadow-md focus:outline-none focus:ring-4 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? (
                      <LoaderCircle size={19} className="animate-spin" />
                    ) : (
                      <UserPlus size={19} />
                    )}
                    {saving ? 'Registering Teacher...' : 'Register Teacher'}
                    {!saving && <ArrowRight size={17} />}
                  </button>

                  {!emailVerified && (
                    <p className="text-center text-xs text-slate-400">
                      Verify the email address before registering the teacher.
                    </p>
                  )}
                </form>
              </>
            ) : (
              <section className="py-2">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <CheckCircle size={38} />
                </div>

                <h2 className="mt-4 text-center text-2xl font-extrabold text-slate-800">
                  Teacher Registered!
                </h2>
                <p className="mt-2 text-center text-sm leading-6 text-slate-500">
                  The teacher account was created. The teacher can set a password
                  using the activation link sent by email, if email delivery
                  succeeded.
                </p>

                <div className="mt-6 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div>
                    <p className="text-xs text-slate-500">Full Name</p>
                    <p className="mt-1 break-words text-sm font-semibold text-slate-800">
                      {form.name}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Email Address</p>
                    <p className="mt-1 break-words text-sm font-semibold text-slate-800">
                      {form.email}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Department</p>
                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {departments.find(
                        (item) => item.value === form.department
                      )?.label || form.department}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={resetForm}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-3 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
                >
                  <UserPlus size={18} />
                  Register Another Teacher
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  Back to Dashboard
                  <ArrowRight size={17} />
                </button>
              </section>
            )}

            {message && !createdTeacher && (
              <div
                role="status"
                className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
              >
                <CheckCircle size={18} className="mt-0.5 shrink-0" />
                <p>{message}</p>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
              >
                <CircleAlert size={18} className="mt-0.5 shrink-0" />
                <p>{error}</p>
              </div>
            )}
          </main>
        </div>

        {/* Admin workflow: assign/update classes for existing teachers */}
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h3 className="text-lg font-bold text-slate-900">
            Manage Existing Teacher Assignments
          </h3>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Teachers without assigned classes cannot view students or mark attendance.
          </p>

          <div className="mt-4">
            {teachersLoading && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-600"
              >
                <LoaderCircle size={17} className="animate-spin text-blue-600" />
                Loading existing teachers...
              </div>
            )}

            {!teachersLoading && teachersError && (
              <div
                role="alert"
                className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-2">
                  <CircleAlert size={18} className="mt-0.5 shrink-0" />
                  <p>{teachersError}</p>
                </div>
                <button
                  type="button"
                  onClick={loadTeachers}
                  disabled={teachersLoading}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RefreshCw size={14} />
                  Retry
                </button>
              </div>
            )}

            {!teachersLoading && !teachersError && teachersLoaded && teachersList.length === 0 && (
              <p
                role="status"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-600"
              >
                No teachers found yet. Register a teacher above to assign classes.
              </p>
            )}

            {!teachersLoading && !teachersError && teachersList.length > 0 && (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <select
                  value={selectedTeacherId}
                  onChange={(e) => handleSelectTeacher(e.target.value)}
                  aria-label="Select teacher to manage"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 sm:min-w-[260px]"
                >
                  <option value="">Select a teacher...</option>
                  {teachersList.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.email}) — {t.assignments?.length || 0} class(es)
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {selectedTeacherId && (
            <div className="mt-4 space-y-3">
              <div className="flex flex-wrap gap-2">
                <select
                  value={editDept}
                  onChange={(e) => setEditDept(e.target.value)}
                  aria-label="Edit assignment department"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
                >
                  {departments.map((d) => (
                    <option key={d.value} value={d.value}>{d.label}</option>
                  ))}
                </select>
                <select
                  value={editYear}
                  onChange={(e) => setEditYear(e.target.value)}
                  aria-label="Edit assignment year"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
                >
                  {years.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
                <select
                  value={editSection}
                  onChange={(e) => setEditSection(e.target.value)}
                  aria-label="Edit assignment section"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
                >
                  {sections.map((s) => (
                    <option key={s} value={s}>Sec {s}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={addEditAssignment}
                  className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                >
                  Add Class
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {editAssignments.length === 0 ? (
                  <p className="text-xs text-amber-700">No classes assigned (fail-closed: zero access).</p>
                ) : (
                  editAssignments.map((a, idx) => (
                    <span
                      key={assignmentKey(a)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700"
                    >
                      {a.department} · {a.year} · Sec {a.section}
                      <button
                        type="button"
                        onClick={() =>
                          setEditAssignments((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="Remove existing assignment"
                        className="text-blue-500 hover:text-blue-800"
                      >
                        ×
                      </button>
                    </span>
                  ))
                )}
              </div>

              <button
                type="button"
                onClick={saveTeacherAssignments}
                disabled={assignSaving}
                className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {assignSaving ? 'Saving...' : 'Save Assignments'}
              </button>
            </div>
          )}

          {assignMessage && (
            <p role="status" className="mt-3 text-sm text-emerald-700">
              {assignMessage}
            </p>
          )}
          {assignError && (
            <p role="alert" className="mt-3 text-sm text-rose-700">
              {assignError}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
