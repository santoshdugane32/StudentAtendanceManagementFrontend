import { apiRequest } from './api.js';

export async function recognizeAndMarkAttendance(imageFile) {
  const formData = new FormData();
  formData.append('file', imageFile);

  try {
    // Authenticated Spring Boot endpoint calls FastAPI server-to-server
    // and enforces the one-attendance-per-student-per-day rule.
    const attendanceResult = await apiRequest('/api/attendance/face', {
      method: 'POST',
      body: formData,
    });

    return {
      success: true,
      type: 'MARKED',
      studentId: attendanceResult?.studentId ?? null,
      attendance: attendanceResult,
      message: 'Attendance marked successfully.',
    };
  } catch (error) {
    const code = error?.code || '';
    const message = error?.message || '';
    const lower = message.toLowerCase();

    if (
      code === 'ATTENDANCE_ALREADY_EXISTS' ||
      error?.status === 409 ||
      lower.includes('attendance already exists')
    ) {
      return {
        success: false,
        type: 'ALREADY_MARKED',
        message: 'This student has already been marked present today.',
      };
    }

    // Only treat genuine recognition misses as NOT_RECOGNIZED.
    // Timeouts, DB failures, invalid images, and 5xx errors propagate as thrown errors.
    if (
      code === 'FACE_NOT_RECOGNIZED' ||
      lower.includes('face not recognized') ||
      lower.includes('could not be recognized') ||
      lower.includes('no matching student') ||
      lower.includes('no student faces registered')
    ) {
      return {
        success: false,
        type: 'NOT_RECOGNIZED',
        message:
          message ||
          'Face not recognized. Please try again or contact your administrator.',
      };
    }

    throw error;
  }
}
