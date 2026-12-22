
import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, ScanFace, CheckCircle, AlertCircle } from 'lucide-react';
import { recognizeAndMarkAttendance } from '../services/faceAttendanceService';

export default function FaceAttendanceCamera({
  onAttendanceMarked,
  students = [],
}) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [studentId, setStudentId] = useState(null);

  // Stop the camera when this component is closed or unmounted.
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  async function startCamera() {
    setMessage('');
    setStudentId(null);

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          'Camera access is unavailable. Open the app on localhost or use HTTPS.'
        );
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraActive(true);
      }
    } catch (error) {
      setMessage(error.message || 'Unable to access the camera.');
      setMessageType('error');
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

  async function scanFace() {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas || video.readyState < 2) {
      setMessage('Wait for the camera to start before scanning.');
      setMessageType('error');
      return;
    }

    setScanning(true);
    setMessage('Recognizing face and checking attendance...');
    setMessageType('info');
    setStudentId(null);

    try {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const context = canvas.getContext('2d');

      if (!context) {
        throw new Error('Unable to capture the camera image.');
      }

      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      const imageBlob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error('Could not capture the camera image.'));
            }
          },
          'image/jpeg',
          0.9
        );
      });

      const imageFile = new File(
        [imageBlob],
        'student-face.jpg',
        { type: 'image/jpeg' }
      );

      const result = await recognizeAndMarkAttendance(imageFile);


      if (!result.success) {
        setStudentId(result.studentId ?? null);
        setMessage(result.message);

        if (result.type === 'ALREADY_MARKED') {
          setMessageType('info');
        } else {
          setMessageType('error');
        }

        return;
      }

      setStudentId(result.studentId);

      const matchedStudent = students.find(
        student => String(student.id) === String(result.studentId)
      );

      setMessage(
        `Attendance marked successfully for ${matchedStudent?.fullName || 'Student'
        }`
      );
      setMessageType('success');
      setMessage(result.message);
      setMessageType('success');

      if (onAttendanceMarked) {
        await onAttendanceMarked();
      }

    } catch (error) {
      setMessage(
        error.message || 'Something went wrong while marking attendance.'
      );
      setMessageType('error');
    } finally {
      setScanning(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5">
        <h2 className="text-xl font-bold text-slate-800">
          Face Recognition Attendance
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Position one registered student's face in front of the camera.
        </p>
      </div>

      <div className="overflow-hidden rounded-xl bg-slate-950">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="block aspect-video w-full object-cover"
        />
      </div>

      <canvas ref={canvasRef} className="hidden" />

      <div className="mt-4 flex flex-wrap gap-3">
        {!cameraActive ? (
          <button
            type="button"
            onClick={startCamera}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-700"
          >
            <Camera size={18} />
            Start Camera
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={scanFace}
              disabled={scanning}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <ScanFace size={18} />
              {scanning ? 'Scanning...' : 'Scan Face'}
            </button>

            <button
              type="button"
              onClick={stopCamera}
              disabled={scanning}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-5 py-3 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60"
            >
              <CameraOff size={18} />
              Stop Camera
            </button>
          </>
        )}
      </div>

      {message && (
        <div
          className={`mt-5 flex items-start gap-3 rounded-lg p-4 ${messageType === 'success'
            ? 'bg-emerald-50 text-emerald-800'
            : messageType === 'info'
              ? 'bg-amber-50 text-amber-800'
              : messageType === 'error'
                ? 'bg-red-50 text-red-800'
                : 'bg-blue-50 text-blue-800'
            }`}
        >
          {messageType === 'success' ? (
            <CheckCircle className="mt-0.5 shrink-0" size={20} />
          ) : (
            <AlertCircle className="mt-0.5 shrink-0" size={20} />
          )}


          <div>
            <p className="font-medium">{message}</p>

            {studentId !== null && (
              <div className="mt-2 space-y-1 text-sm">
                <p>
                  Student ID: {studentId}
                </p>

                <p>
                  Student Name:{' '}
                  {students.find(
                    student => String(student.id) === String(studentId)
                  )?.fullName || 'Student not found'}
                </p>

                <p>
                  Roll Number:{' '}
                  {students.find(
                    student => String(student.id) === String(studentId)
                  )?.rollNumber || 'Not available'}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      <p className="mt-4 text-xs leading-5 text-slate-500">
        Attendance is requested only when you click Scan Face. Recognition
        can make mistakes, so verify the result during testing.
      </p>
    </div>
  );
}
