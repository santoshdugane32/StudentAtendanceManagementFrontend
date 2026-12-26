const API_BASE_URL = (
  import.meta.env?.VITE_API_BASE_URL || 'http://localhost:8081'
).replace(/\/+$/, '');

const ERROR_MESSAGES_BY_CODE = {
  SESSION_EXPIRED: 'Your session has expired. Please log in again.',
  FORBIDDEN: "You don't have permission to perform this action.",
  INVALID_CREDENTIALS: 'Invalid email or password.',
  ACCOUNT_NOT_ACTIVATED: 'Your account is not activated. Please activate it first.',
  DUPLICATE_FACE: 'This face is already registered. Please use the existing student record.',
  ATTENDANCE_ALREADY_EXISTS: 'This student has already been marked present today.',
  NO_FACE_DETECTED: 'No face detected. Please position your face clearly in front of the camera.',
  MULTIPLE_FACES_DETECTED: 'Multiple faces detected. Please ensure only one person is visible.',
  FACE_NOT_RECOGNIZED: 'Face not recognized. Please try again or contact your administrator.',
  FACE_SERVICE_UNAVAILABLE: 'The face recognition service is temporarily unavailable. Please try again later.',
  FACE_SERVICE_TIMEOUT: 'The face recognition service timed out. Please try again.',
  SERVICE_UNAVAILABLE: 'The service is temporarily unavailable. Please try again later.',
  SERVICE_TIMEOUT: 'The request timed out. Please try again.',
  EMAIL_SERVICE_UNAVAILABLE: 'Email service is temporarily unavailable. Please try again later.',
  RATE_LIMITED: 'Too many login attempts. Please try again later.',
  INTERNAL_ERROR: 'Something went wrong. Please try again later.',
  NETWORK_ERROR: 'Unable to reach the server. Please check your connection and try again.',
};

let isRedirectingToLogin = false;

function fallbackMessageForStatus(status) {
  if (status === 401) return ERROR_MESSAGES_BY_CODE.SESSION_EXPIRED;
  if (status === 403) return ERROR_MESSAGES_BY_CODE.FORBIDDEN;
  if (status === 404) return 'The requested record could not be found.';
  if (status === 409) return 'A conflicting record already exists.';
  if (status === 413) return 'Uploaded file exceeds the maximum allowed size.';
  if (status === 429) return ERROR_MESSAGES_BY_CODE.RATE_LIMITED;
  if (status === 502 || status === 503) return ERROR_MESSAGES_BY_CODE.SERVICE_UNAVAILABLE;
  if (status === 504) return ERROR_MESSAGES_BY_CODE.SERVICE_TIMEOUT;
  if (status >= 500) return ERROR_MESSAGES_BY_CODE.INTERNAL_ERROR;
  return `Request failed with status ${status}.`;
}

export function parseApiError(responseText, status) {
  const result = {
    status,
    code: null,
    message: fallbackMessageForStatus(status),
    fieldErrors: [],
    validationErrors: null,
  };

  if (!responseText || !responseText.trim()) {
    return result;
  }

  const trimmed = responseText.trim();

  // Never expose raw HTML error pages from servers/proxies.
  if (trimmed.startsWith('<')) {
    return result;
  }

  try {
    const parsed = JSON.parse(trimmed);
    if (typeof parsed?.code === 'string' && parsed.code.trim()) {
      result.code = parsed.code.trim();
    }
    if (Array.isArray(parsed?.fieldErrors)) {
      result.fieldErrors = parsed.fieldErrors;
    }
    if (parsed?.validationErrors && typeof parsed.validationErrors === 'object') {
      result.validationErrors = parsed.validationErrors;
      if (result.fieldErrors.length === 0) {
        result.fieldErrors = Object.entries(parsed.validationErrors).map(
          ([field, message]) => ({ field, message })
        );
      }
    }

    const rawMessage =
      (typeof parsed?.message === 'string' && parsed.message.trim()) ||
      (typeof parsed?.detail === 'string' && parsed.detail.trim()) ||
      (typeof parsed?.error === 'string' && parsed.error.trim()) ||
      '';

    if (rawMessage && !rawMessage.toLowerCase().startsWith('internal server error')) {
      result.message = rawMessage;
    } else if (result.code && ERROR_MESSAGES_BY_CODE[result.code]) {
      result.message = ERROR_MESSAGES_BY_CODE[result.code];
    }

    return result;
  } catch {
    // Plain-text response body (guard against excessively long stack traces).
    if (trimmed.length <= 300 && !trimmed.includes('\n\tat ')) {
      result.message = trimmed;
    }
    return result;
  }
}

export function createApiError(parsed) {
  const error = new Error(parsed.message);
  error.status = parsed.status;
  error.code = parsed.code;
  error.fieldErrors = parsed.fieldErrors || [];
  error.validationErrors = parsed.validationErrors || null;
  return error;
}

export function getFriendlyErrorMessage(error, fallback = ERROR_MESSAGES_BY_CODE.INTERNAL_ERROR) {
  if (!error) return fallback;
  if (error.code && ERROR_MESSAGES_BY_CODE[error.code]) {
    return ERROR_MESSAGES_BY_CODE[error.code];
  }
  if (typeof error.message === 'string' && error.message.trim()) {
    return error.message;
  }
  return fallback;
}

export async function apiRequest(endpoint, options = {}) {
  const token = sessionStorage.getItem('jwtToken');
  const isFormData =
    typeof FormData !== 'undefined' && options.body instanceof FormData;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
        ...options.headers,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
  } catch {
    throw createApiError({
      status: 0,
      code: 'NETWORK_ERROR',
      message: ERROR_MESSAGES_BY_CODE.NETWORK_ERROR,
      fieldErrors: [],
      validationErrors: null,
    });
  }

  const responseText = await response.text();

  if (response.status === 401 && token) {
    sessionStorage.removeItem('jwtToken');

    if (window.location.pathname !== '/login' && !isRedirectingToLogin) {
      isRedirectingToLogin = true;
      window.location.replace('/login');
    }

    throw createApiError({
      status: 401,
      code: 'SESSION_EXPIRED',
      message: ERROR_MESSAGES_BY_CODE.SESSION_EXPIRED,
      fieldErrors: [],
      validationErrors: null,
    });
  }

  if (response.ok) {
    isRedirectingToLogin = false;
  }

  if (!response.ok) {
    throw createApiError(parseApiError(responseText, response.status));
  }

  if (!responseText) {
    return null;
  }

  try {
    return JSON.parse(responseText);
  } catch {
    return responseText;
  }
}
