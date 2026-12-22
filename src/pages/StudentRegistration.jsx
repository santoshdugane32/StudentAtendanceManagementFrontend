
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../services/api';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarDays,
  Camera,
  Check,
  CheckCircle,
  CircleAlert,
  CircleCheck,
  GraduationCap,
  Hash,
  LoaderCircle,
  Mail,
  RotateCcw,
  ScanFace,
  Send,
  ShieldCheck,
  UserPlus,
  UserRound,
  Users,
  Video,
  X,
} from 'lucide-react';

const FACE_API_URL = 'http://localhost:8000';

const initialForm = {
  rollNumber: '',
  fullName: '',
  email: '',
  department: '',
  year: '',
  section: '',
};

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-50';

function Field({ label, icon: Icon, children, complete = false }) {
  return (
    <div className="min-w-0">
      <label className="mb-1.5 flex items-center justify-between gap-2 text-xs font-semibold text-slate-700 sm:text-sm">
        <span>
          {label} <span className="text-rose-500">*</span>
        </span>

        {complete && (
          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600">
            <Check size={12} />
            Completed
          </span>
        )}
      </label>

      <div className="relative">
        <Icon
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        {children}
      </div>
    </div>
  );
}

function StepIndicator({ currentStep }) {
  const steps = [
    { title: 'Student details', description: 'Basic information' },
    { title: 'Email verification', description: 'Verify your email' },
    { title: 'Face registration', description: 'Camera verification' },
  ];

  return (
    <div className="mb-6">
      <div className="flex items-center">
        {steps.map((step, index) => {
          const number = index + 1;
          const active = currentStep === number;
          const completed = currentStep > number;

          return (
            <div
              key={step.title}
              className={`flex min-w-0 items-center ${
                index < steps.length - 1 ? 'flex-1' : 'shrink-0'
              }`}
            >
              <div className="flex shrink-0 flex-col items-center">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition-all duration-300 ${
                    completed
                      ? 'border-emerald-500 bg-emerald-500 text-white'
                      : active
                        ? 'border-blue-600 bg-blue-600 text-white shadow-lg shadow-blue-200'
                        : 'border-slate-200 bg-white text-slate-400'
                  }`}
                >
                  {completed ? (
                    <Check size={17} />
                  ) : number === 1 ? (
                    <UserRound size={16} />
                  ) : number === 2 ? (
                    <Mail size={16} />
                  ) : (
                    <ScanFace size={17} />
                  )}
                </div>

                <p
                  className={`mt-2 max-w-[100px] text-center text-[10px] font-semibold sm:max-w-none sm:text-xs ${
                    active
                      ? 'text-blue-700'
                      : completed
                        ? 'text-emerald-700'
                        : 'text-slate-400'
                  }`}
                >
                  {step.title}
                </p>
              </div>

              {index < steps.length - 1 && (
                <div
                  className={`mx-2 mb-5 h-0.5 flex-1 rounded-full transition-colors sm:mx-4 ${
                    completed ? 'bg-emerald-500' : 'bg-slate-200'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AlertMessage({ type, children, onClose }) {
  if (!children) return null;

  const success = type === 'success';
  const Icon = success ? CircleCheck : CircleAlert;

  return (
    <div
      role={success ? 'status' : 'alert'}
      className={`flex items-start gap-2.5 rounded-xl border p-3 text-sm ${
        success
          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
          : 'border-rose-200 bg-rose-50 text-rose-800'
      }`}
    >
      <Icon size={18} className="mt-0.5 shrink-0" />

      <div className="min-w-0 flex-1 break-words">{children}</div>

      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss message"
          className="shrink-0 rounded-md p-1 opacity-70 hover:bg-black/5 hover:opacity-100"
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}

function LoadingButton({ loading, icon: Icon, children, ...props }) {
  return (
    <button {...props}>
      {loading ? (
        <LoaderCircle size={18} className="animate-spin" />
      ) : (
        <Icon size={18} />
      )}
      {children}
    </button>
  );
}

export default function StudentRegistration() {
  const navigate = useNavigate();

  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [form, setForm] = useState(initialForm);
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [verifiedEmail, setVerifiedEmail] = useState('');

  const [student, setStudent] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [registeringFace, setRegisteringFace] = useState(false);
  const [faceRegistered, setFaceRegistered] = useState(false);

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const currentStep = faceRegistered ? 3 : student ? 3 : emailVerified ? 2 : 1;

  const filledFields = [
    form.rollNumber.trim(),
    form.fullName.trim(),
    form.email.trim(),
    form.department,
    form.year,
    form.section,
  ].filter(Boolean).length;

  const formProgress = Math.round((filledFields / 6) * 100);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  function clearMessages() {
    setMessage('');
    setError('');
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    clearMessages();

    if (name === 'email') {
      setEmailVerified(false);
      setVerifiedEmail('');
      setOtpSent(false);
      setOtp('');
    }
  }

  async function sendOtp() {
    const email = form.email.trim();

    if (!email) {
      setError('Please enter the student email address first.');
      return;
    }

    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (!validEmail) {
      setError('Please enter a valid email address.');
      return;
    }

    setSendingOtp(true);
    clearMessages();

    try {
      const result = await apiRequest('/api/email-verification/send-otp', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });

      setOtpSent(true);
      setEmailVerified(false);
      setVerifiedEmail('');
      setOtp('');

      setMessage(
        result?.message || 'OTP sent successfully. Please check your email.'
      );
    } catch (err) {
      setError(err.message || 'Could not send OTP. Please try again.');
    } finally {
      setSendingOtp(false);
    }
  }

  async function verifyOtp() {
    const email = form.email.trim();

    if (!otpSent) {
      setError('Please request an OTP first.');
      return;
    }

    if (otp.length !== 6) {
      setError('Please enter the complete 6-digit OTP.');
      return;
    }

    setVerifyingOtp(true);
    clearMessages();

    try {
      const result = await apiRequest('/api/email-verification/verify-otp', {
        method: 'POST',
        body: JSON.stringify({
          email,
          otp: otp.trim(),
        }),
      });

      setEmailVerified(true);
      setVerifiedEmail(email);
      setOtpSent(false);
      setOtp('');

      setMessage(result?.message || 'Email verified successfully.');
    } catch (err) {
      setError(err.message || 'OTP verification failed. Please try again.');
    } finally {
      setVerifyingOtp(false);
    }
  }

  async function handleStudentSubmit(event) {
    event.preventDefault();
    clearMessages();

    if (!emailVerified || verifiedEmail !== form.email.trim()) {
      setError('Please verify the current student email address first.');
      return;
    }

    if (
      !form.rollNumber.trim() ||
      !form.fullName.trim() ||
      !form.department ||
      !form.year ||
      !form.section
    ) {
      setError('Please complete all the required student details.');
      return;
    }

    setSaving(true);

    try {
      const createdStudent = await apiRequest('/api/students', {
        method: 'POST',
        body: JSON.stringify({
          rollNumber: form.rollNumber.trim(),
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          department: form.department,
          year: form.year,
          section: form.section,
          active: true,
        }),
      });

      setStudent(createdStudent);
      setMessage(
        'Student details saved successfully. Start the camera to register the face.'
      );
    } catch (err) {
      setError(
        err.message ||
          'Could not create student. Check the details and your login session.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function startCamera() {
    clearMessages();

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera access is unavailable. Use localhost or HTTPS.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });

      streamRef.current = stream;

      if (!videoRef.current) {
        throw new Error('Camera preview could not be initialized.');
      }

      videoRef.current.srcObject = stream;
      await videoRef.current.play();

      setCameraActive(true);
      setMessage('Camera started. Position one face in the guide.');
    } catch (err) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      setCameraActive(false);

      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }

      setError(
        err.name === 'NotAllowedError'
          ? 'Camera permission denied. Allow camera access in your browser settings.'
          : err.name === 'NotFoundError'
            ? 'No camera was found on this device.'
            : err.message || 'Could not access the camera.'
      );
    }
  }

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraActive(false);
  }

  async function registerStudentFace() {
    if (!student?.id || !videoRef.current) {
      setError('Student information is missing. Please check the saved student.');
      return;
    }

    const video = videoRef.current;

    if (
      video.readyState < 2 ||
      !video.videoWidth ||
      !video.videoHeight
    ) {
      setError('Wait for the camera preview to become ready.');
      return;
    }

    setRegisteringFace(true);
    clearMessages();

    try {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const context = canvas.getContext('2d');

      if (!context) {
        throw new Error('Could not prepare the camera image.');
      }

      // Capture the original video frame.
      // The mirrored preview is only a visual effect.
      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      const imageBlob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error('Could not capture the image.'));
            }
          },
          'image/jpeg',
          0.92
        );
      });

      const imageFile = new File([imageBlob], 'student-face.jpg', {
        type: 'image/jpeg',
      });

      const formData = new FormData();
      formData.append('student_id', String(student.id));
      formData.append('file', imageFile);

      const response = await fetch(`${FACE_API_URL}/register-face`, {
        method: 'POST',
        body: formData,
      });

      const responseText = await response.text();

      let result = {};

      try {
        result = responseText ? JSON.parse(responseText) : {};
      } catch {
        result = { detail: responseText };
      }

      if (!response.ok) {
        throw new Error(
          result.detail ||
            result.message ||
            `Face registration failed (HTTP ${response.status}).`
        );
      }

      setFaceRegistered(true);
      setMessage(`Face registration completed for ${student.fullName}.`);
      stopCamera();
    } catch (err) {
      setError(
        err.message ||
          'Face registration failed. Check that the Python service is running.'
      );
    } finally {
      setRegisteringFace(false);
    }
  }

  function resetRegistration() {
    stopCamera();

    setForm({ ...initialForm });
    setOtp('');
    setOtpSent(false);
    setEmailVerified(false);
    setVerifiedEmail('');
    setStudent(null);
    setFaceRegistered(false);

    clearMessages();

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  }

  const selectClass = `${inputClass} appearance-none pl-10 pr-9`;

  return (
    <div className="min-h-screen bg-slate-100 px-2 py-3 sm:px-5 sm:py-5">
      <div className="mx-auto max-w-7xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-200/70">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-7">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-200">
              <GraduationCap size={26} />
            </div>

            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
                AttendEase
              </h1>
              <p className="text-xs text-slate-500">
                Student Attendance Management
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 sm:text-sm"
          >
            <ArrowLeft size={16} />
            Dashboard
          </button>
        </header>

        {/* Main layout */}
        <div className="grid lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.5fr)]">
          {/* Left information panel */}
          <aside className="relative overflow-hidden bg-gradient-to-br from-blue-700 via-blue-700 to-indigo-800 px-5 py-6 text-white sm:px-7 sm:py-8 lg:px-8">
            <div className="pointer-events-none absolute -right-20 -top-16 h-60 w-60 rounded-full border-[35px] border-white/[0.06]" />
            <div className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-blue-400/10" />

            <div className="relative">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold tracking-[0.16em] text-blue-100">
                <ShieldCheck size={14} />
                SECURE REGISTRATION
              </span>

              <h2 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
                Your journey
                <br />
                starts here.
              </h2>

              <p className="mt-3 max-w-md text-sm leading-6 text-blue-100">
                Register your student details, verify your email, and complete
                face registration in one place.
              </p>

              {!student && (
                <div className="mt-7 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs text-blue-100">
                        Form completion
                      </p>
                      <p className="mt-1 text-2xl font-extrabold">
                        {formProgress}%
                      </p>
                    </div>

                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
                      <UserPlus size={25} />
                    </div>
                  </div>

                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/20">
                    <div
                      className="h-full rounded-full bg-emerald-300 transition-all duration-300"
                      style={{ width: `${formProgress}%` }}
                    />
                  </div>

                  <p className="mt-2 text-[11px] text-blue-100">
                    {filledFields} of 6 required fields completed
                  </p>
                </div>
              )}

              <div className="mt-6 space-y-3">
                {[
                  {
                    icon: UserRound,
                    title: 'Student details',
                    detail: 'Add your academic information',
                    complete: Boolean(student),
                    active: !student,
                  },
                  {
                    icon: Mail,
                    title: 'Email verification',
                    detail: 'Confirm your email with OTP',
                    complete: emailVerified || Boolean(student),
                    active: !emailVerified && !student,
                  },
                  {
                    icon: ScanFace,
                    title: 'Face registration',
                    detail: 'Capture your face securely',
                    complete: faceRegistered,
                    active: Boolean(student) && !faceRegistered,
                  },
                ].map((item) => {
                  const Icon = item.icon;

                  return (
                    <div
                      key={item.title}
                      className={`flex items-center gap-3 rounded-xl border p-3 transition ${
                        item.active
                          ? 'border-white/30 bg-white/15'
                          : 'border-white/10 bg-white/[0.05]'
                      }`}
                    >
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          item.complete
                            ? 'bg-emerald-400/20 text-emerald-200'
                            : 'bg-white/10 text-white'
                        }`}
                      >
                        {item.complete ? (
                          <CheckCircle size={21} />
                        ) : (
                          <Icon size={21} />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold">{item.title}</p>
                        <p className="mt-0.5 text-xs text-blue-100">
                          {item.detail}
                        </p>
                      </div>

                      {item.complete && (
                        <Check size={17} className="shrink-0 text-emerald-300" />
                      )}
                    </div>
                  );
                })}
              </div>

              {student && (
                <div className="mt-6 rounded-xl border border-white/20 bg-white/10 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">
                    Current student
                  </p>

                  <p className="mt-2 break-words font-bold">
                    {student.fullName}
                  </p>

                  <p className="mt-1 text-xs text-blue-100">
                    Roll number: {student.rollNumber}
                  </p>

                  <p className="mt-1 text-xs text-blue-100">
                    Student ID: {student.id}
                  </p>
                </div>
              )}

              <div className="mt-7 border-t border-white/15 pt-4 text-xs leading-5 text-blue-100">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={16} />
                  <span>Keep your account and verification details secure.</span>
                </div>
              </div>
            </div>
          </aside>

          {/* Right content */}
          <main className="min-w-0 px-4 py-6 sm:px-7 sm:py-8 lg:px-9">
            <StepIndicator currentStep={currentStep} />

            {/* Student details and OTP */}
            {!student && (
              <form onSubmit={handleStudentSubmit} className="space-y-5">
                <div>
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                      <UserPlus size={22} />
                    </div>

                    <div>
                      <h2 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                        Student details
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                        Fill in the information below to get started.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
                  <Field
                    label="Roll number"
                    icon={Hash}
                    complete={Boolean(form.rollNumber.trim())}
                  >
                    <input
                      name="rollNumber"
                      value={form.rollNumber}
                      onChange={handleChange}
                      required
                      maxLength={50}
                      autoComplete="off"
                      placeholder="e.g. CSE001"
                      className={`${inputClass} pl-10`}
                    />
                  </Field>

                  <Field
                    label="Full name"
                    icon={UserRound}
                    complete={Boolean(form.fullName.trim())}
                  >
                    <input
                      name="fullName"
                      value={form.fullName}
                      onChange={handleChange}
                      required
                      maxLength={100}
                      autoComplete="name"
                      placeholder="Enter full name"
                      className={`${inputClass} pl-10`}
                    />
                  </Field>

                  <div className="sm:col-span-2">
                    <Field
                      label="Email address"
                      icon={Mail}
                      complete={
                        emailVerified &&
                        verifiedEmail === form.email.trim()
                      }
                    >
                      <div className="relative">
                        <input
                          type="email"
                          name="email"
                          value={form.email}
                          onChange={handleChange}
                          required
                          maxLength={255}
                          autoComplete="email"
                          placeholder="student@example.com"
                          className={`${inputClass} min-h-[43px] pl-10 pr-28 sm:pr-36`}
                        />

                        {emailVerified &&
                        verifiedEmail === form.email.trim() ? (
                          <span className="absolute right-2 top-1/2 inline-flex -translate-y-1/2 items-center gap-1 rounded-lg bg-emerald-50 px-2 py-2 text-xs font-bold text-emerald-700">
                            <CircleCheck size={15} />
                            Verified
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={sendOtp}
                            disabled={sendingOtp || !form.email.trim()}
                            className="absolute right-1 top-1/2 inline-flex -translate-y-1/2 items-center gap-1.5 rounded-lg bg-blue-600 px-2.5 py-2 text-xs font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:px-3"
                          >
                            {sendingOtp ? (
                              <LoaderCircle size={14} className="animate-spin" />
                            ) : (
                              <Send size={14} />
                            )}
                            {sendingOtp
                              ? 'Sending'
                              : otpSent
                                ? 'Resend OTP'
                                : 'Send OTP'}
                          </button>
                        )}
                      </div>
                    </Field>
                  </div>

                  <Field
                    label="Department"
                    icon={Building2}
                    complete={Boolean(form.department)}
                  >
                    <select
                      name="department"
                      value={form.department}
                      onChange={handleChange}
                      required
                      className={selectClass}
                    >
                      <option value="">Select department</option>
                      <option value="CSE">Computer Science (CSE)</option>
                      <option value="ECE">
                        Electronics &amp; Communication (ECE)
                      </option>
                      <option value="Civil">Civil Engineering</option>
                      <option value="Mechanical">Mechanical Engineering</option>
                      <option value="Electrical">Electrical Engineering</option>
                      <option value="ISE">Information Science (ISE)</option>
                      <option value="AIML">AI &amp; Machine Learning (AIML)</option>
                    </select>

                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                      ▾
                    </span>
                  </Field>

                  <Field
                    label="Academic year"
                    icon={CalendarDays}
                    complete={Boolean(form.year)}
                  >
                    <select
                      name="year"
                      value={form.year}
                      onChange={handleChange}
                      required
                      className={selectClass}
                    >
                      <option value="">Select year</option>
                      <option value="1st Year">1st Year</option>
                      <option value="2nd Year">2nd Year</option>
                      <option value="3rd Year">3rd Year</option>
                      <option value="4th Year">4th Year</option>
                    </select>

                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                      ▾
                    </span>
                  </Field>

                  <Field
                    label="Section"
                    icon={Users}
                    complete={Boolean(form.section)}
                  >
                    <select
                      name="section"
                      value={form.section}
                      onChange={handleChange}
                      required
                      className={selectClass}
                    >
                      <option value="">Select section</option>
                      <option value="A">Section A</option>
                      <option value="B">Section B</option>
                      <option value="C">Section C</option>
                      <option value="D">Section D</option>
                    </select>

                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                      ▾
                    </span>
                  </Field>
                </div>

                {/* OTP verification panel */}
                <section
                  className={`rounded-2xl border p-4 transition-colors ${
                    emailVerified &&
                    verifiedEmail === form.email.trim()
                      ? 'border-emerald-200 bg-emerald-50/70'
                      : 'border-blue-100 bg-blue-50/70'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        emailVerified &&
                        verifiedEmail === form.email.trim()
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {emailVerified &&
                      verifiedEmail === form.email.trim() ? (
                        <CheckCircle size={21} />
                      ) : (
                        <ShieldCheck size={21} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-slate-900">
                        {emailVerified &&
                        verifiedEmail === form.email.trim()
                          ? 'Email verified successfully'
                          : otpSent
                            ? 'Verify your email address'
                            : 'Email verification required'}
                      </h3>

                      <p className="mt-1 break-words text-xs leading-5 text-slate-600">
                        {emailVerified &&
                        verifiedEmail === form.email.trim()
                          ? `Your email ${verifiedEmail} has been verified.`
                          : otpSent
                            ? `Enter the 6-digit code sent to ${form.email.trim()}.`
                            : 'Send an OTP to your email and enter it here to verify your address.'}
                      </p>
                    </div>
                  </div>

                  {otpSent &&
                    !emailVerified && (
                      <div className="mt-4">
                        <label
                          htmlFor="student-otp"
                          className="mb-1.5 block text-xs font-semibold text-slate-700"
                        >
                          Six-digit verification code
                        </label>

                        <div className="flex flex-col gap-2 sm:flex-row">
                          <input
                            id="student-otp"
                            type="text"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            maxLength={6}
                            value={otp}
                            onChange={(event) => {
                              setOtp(
                                event.target.value.replace(/\D/g, '').slice(0, 6)
                              );
                              clearMessages();
                            }}
                            placeholder="Enter 6-digit OTP"
                            className={`${inputClass} text-center text-base font-bold tracking-[0.35em] sm:flex-1`}
                          />

                          <button
                            type="button"
                            onClick={verifyOtp}
                            disabled={verifyingOtp || otp.length !== 6}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {verifyingOtp ? (
                              <LoaderCircle
                                size={17}
                                className="animate-spin"
                              />
                            ) : (
                              <ShieldCheck size={17} />
                            )}
                            {verifyingOtp ? 'Verifying...' : 'Verify OTP'}
                          </button>
                        </div>

                        <p className="mt-2 text-[11px] text-slate-500">
                          Enter the code before it expires. Your backend
                          currently sets the OTP validity period.
                        </p>
                      </div>
                    )}

                  {emailVerified &&
                    verifiedEmail === form.email.trim() && (
                      <div className="mt-3 flex items-center gap-2 text-xs font-medium text-emerald-700">
                        <CheckCircle size={15} />
                        You can now save the student details.
                      </div>
                    )}
                </section>

                <AlertMessage
                  type="error"
                  onClose={() => setError('')}
                >
                  {error}
                </AlertMessage>

                <AlertMessage
                  type="success"
                  onClose={() => setMessage('')}
                >
                  {message}
                </AlertMessage>

                <button
                  type="submit"
                  disabled={
                    saving ||
                    !emailVerified ||
                    verifiedEmail !== form.email.trim()
                  }
                  className="group inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-200 transition hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-lg active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                >
                  {saving ? (
                    <LoaderCircle size={19} className="animate-spin" />
                  ) : (
                    <UserPlus size={19} />
                  )}

                  {saving ? 'Saving student...' : 'Save Student & Continue'}

                  {!saving && (
                    <ArrowRight
                      size={18}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  )}
                </button>

                {!emailVerified && (
                  <p className="text-center text-xs text-slate-400">
                    Verify your email to enable student registration.
                  </p>
                )}
              </form>
            )}

            {/* Face registration stage */}
            {student && (
              <section className="space-y-5">
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                      faceRegistered
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-blue-100 text-blue-700'
                    }`}
                  >
                    {faceRegistered ? (
                      <CheckCircle size={26} />
                    ) : (
                      <ScanFace size={26} />
                    )}
                  </div>

                  <div>
                    <h2 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                      {faceRegistered
                        ? 'Registration complete!'
                        : 'Register your face'}
                    </h2>

                    <p className="mt-1 text-sm leading-5 text-slate-500">
                      {faceRegistered
                        ? 'The face-registration service accepted the request.'
                        : 'Start the camera and capture a clear image to finish registration.'}
                    </p>
                  </div>
                </div>

                {/* Student summary */}
                <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">Student name</p>
                    <p className="mt-1 break-words text-sm font-bold text-slate-800">
                      {student.fullName}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">Roll number</p>
                    <p className="mt-1 break-words text-sm font-bold text-slate-800">
                      {student.rollNumber}
                    </p>
                  </div>

                  <div className="col-span-2 min-w-0 sm:col-span-1">
                    <p className="text-xs text-slate-500">Student ID</p>
                    <p className="mt-1 break-words text-sm font-bold text-slate-800">
                      {student.id}
                    </p>
                  </div>
                </div>

                {faceRegistered ? (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                        <CheckCircle size={29} />
                      </div>

                      <div>
                        <h3 className="font-bold text-emerald-900">
                          Student registration successful
                        </h3>
                        <p className="mt-1 text-xs leading-5 text-emerald-800">
                          Student details have been saved and the face service
                          accepted the registration request.
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 rounded-xl border border-emerald-200 bg-white p-3">
                      <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
                        <CheckCircle size={17} />
                        Registration request completed
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={resetRegistration}
                      className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 active:scale-[0.99]"
                    >
                      <RotateCcw size={17} />
                      Register Another Student
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Camera preview */}
                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 shadow-lg">
                      <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-slate-900 px-4 py-3">
                        <div className="flex items-center gap-2 text-sm font-semibold text-white">
                          <Video size={17} />
                          Live camera preview
                        </div>

                        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-white">
                          <span
                            className={`h-2 w-2 rounded-full ${
                              cameraActive
                                ? 'animate-pulse bg-emerald-400'
                                : 'bg-slate-400'
                            }`}
                          />
                          {cameraActive ? 'LIVE' : 'OFFLINE'}
                        </span>
                      </div>

                      <div className="relative">
                        <video
                          ref={videoRef}
                          autoPlay
                          muted
                          playsInline
                          className={`block aspect-video w-full object-cover ${
                            cameraActive ? 'scale-x-[-1]' : 'opacity-20'
                          }`}
                        />

                        {!cameraActive ? (
                          <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center text-white">
                            <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/15 bg-white/10">
                              <Camera size={31} />
                            </div>

                            <p className="text-sm font-bold">
                              Camera is ready to start
                            </p>

                            <p className="mt-1 text-xs text-slate-300">
                              Click Start Camera and allow browser access.
                            </p>
                          </div>
                        ) : (
                          <>
                            {/* Visual guide only; actual face detection is server-side. */}
                            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                              <div className="relative h-[72%] w-[42%] max-w-44 rounded-[48%] border-2 border-dashed border-emerald-300/90">
                                <span className="absolute -left-1 -top-1 h-6 w-6 rounded-tl-lg border-l-4 border-t-4 border-emerald-400" />
                                <span className="absolute -right-1 -top-1 h-6 w-6 rounded-tr-lg border-r-4 border-t-4 border-emerald-400" />
                                <span className="absolute -bottom-1 -left-1 h-6 w-6 rounded-bl-lg border-b-4 border-l-4 border-emerald-400" />
                                <span className="absolute -bottom-1 -right-1 h-6 w-6 rounded-br-lg border-b-4 border-r-4 border-emerald-400" />

                                <div className="absolute inset-x-1 top-1/2 h-0.5 animate-pulse bg-emerald-300 shadow-[0_0_12px_#34d399]" />
                              </div>
                            </div>

                            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/70 px-3 py-2 text-[10px] font-semibold text-white backdrop-blur sm:text-xs">
                              <span className="mr-2 inline-block h-2 w-2 rounded-full bg-emerald-400" />
                              Keep your face inside the frame
                            </div>
                          </>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 bg-slate-900 px-4 py-3">
                        <span className="text-xs text-slate-400">
                          {cameraActive
                            ? 'Ensure your face is clearly visible.'
                            : 'Your browser may ask for camera permission.'}
                        </span>

                        {cameraActive && (
                          <span className="shrink-0 text-[10px] font-semibold text-emerald-300">
                            Camera connected
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Camera actions */}
                    {!cameraActive ? (
                      <LoadingButton
                        type="button"
                        icon={Camera}
                        loading={false}
                        onClick={startCamera}
                        className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-200 transition hover:-translate-y-0.5 hover:bg-blue-700 active:translate-y-0"
                      >
                        Start Camera
                      </LoadingButton>
                    ) : (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
                        <LoadingButton
                          type="button"
                          icon={ScanFace}
                          loading={registeringFace}
                          onClick={registerStudentFace}
                          disabled={registeringFace}
                          className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-200 transition hover:bg-blue-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {registeringFace
                            ? 'Registering face...'
                            : 'Capture & Register Face'}
                        </LoadingButton>

                        <button
                          type="button"
                          onClick={stopCamera}
                          disabled={registeringFace}
                          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <X size={17} />
                          Stop camera
                        </button>
                      </div>
                    )}

                    <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                      <div className="flex items-start gap-3">
                        <ShieldCheck
                          size={21}
                          className="mt-0.5 shrink-0 text-blue-700"
                        />

                        <div>
                          <h3 className="text-sm font-bold text-blue-900">
                            Tips for a successful capture
                          </h3>

                          <ul className="mt-2 space-y-1.5 text-xs leading-5 text-blue-800">
                            <li>
                              <Check size={14} className="mr-1 inline" />
                              Obtain the student's consent before capture.
                            </li>
                            <li>
                              <Check size={14} className="mr-1 inline" />
                              Use good lighting and keep the face clearly visible.
                            </li>
                            <li>
                              <Check size={14} className="mr-1 inline" />
                              Keep only one face in the camera frame.
                            </li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                <AlertMessage
                  type="error"
                  onClose={() => setError('')}
                >
                  {error}
                </AlertMessage>

                <AlertMessage
                  type="success"
                  onClose={() => setMessage('')}
                >
                  {message}
                </AlertMessage>
              </section>
            )}

            <footer className="mt-7 border-t border-slate-100 pt-4 text-center text-[11px] text-slate-400">
              AttendEase · Student Attendance Management System
            </footer>
          </main>
        </div>
      </div>
    </div>
  );
}
