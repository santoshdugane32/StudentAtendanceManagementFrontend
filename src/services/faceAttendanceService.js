
import { apiRequest } from './api';

const FACE_API_URL = 'http://localhost:8000';

// Get today's date in local time: YYYY-MM-DD.
function getTodayDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export async function recognizeAndMarkAttendance(imageFile) {
  // Step 1: Send the captured image to Python.
  const formData = new FormData();
  formData.append('file', imageFile);

  const faceResponse = await fetch(
    `${FACE_API_URL}/recognize-face`,
    {
      method: 'POST',
      body: formData,
    }
  );

  let faceResult;

  try {
    faceResult = await faceResponse.json();
  } catch {
    throw new Error('The face recognition service returned an invalid response.');
  }

  if (!faceResponse.ok) {
    throw new Error(
      faceResult.detail || 'Face recognition failed.'
    );
  }

  // Step 2: Stop if the face is not recognized.
  if (!faceResult.recognized) {
    return {
      success: false,
      type: 'NOT_RECOGNIZED',
      message: faceResult.message || 'No registered student was recognized.',
    };
  }

  // Step 3: Request attendance from Spring Boot.
  const attendanceData = {
    studentId: faceResult.student_id,
    date: getTodayDate(),
    status: 'PRESENT',
  };

  try {
    const attendanceResult = await apiRequest('/api/attendance', {
      method: 'POST',
      body: JSON.stringify(attendanceData),
    });

    return {
      success: true,
      type: 'MARKED',
      studentId: faceResult.student_id,
      similarity: faceResult.similarity,
      attendance: attendanceResult,
      message: 'Attendance marked successfully.',
    };
  } catch (error) {
    // Spring Boot rejects attendance already recorded for today.
    if (
      error.message?.toLowerCase().includes('attendance already exists')
    ) {
      return {
        success: false,
        type: 'ALREADY_MARKED',
        studentId: faceResult.student_id,
        message: 'This student has already been marked present today.',
      };
    }

    // Preserve authentication and other backend errors.
    throw error;
  }
}
