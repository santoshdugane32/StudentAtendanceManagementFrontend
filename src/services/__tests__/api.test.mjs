import test from 'node:test';
import assert from 'node:assert/strict';

// Provide minimal browser globals before importing api.js
const storage = new Map();
globalThis.sessionStorage = {
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => storage.set(k, String(v)),
  removeItem: (k) => storage.delete(k),
};
globalThis.window = {
  location: {
    pathname: '/dashboard',
    replace() {},
  },
};

// Node.js does not populate import.meta.env outside Vite; load api.js with fallback URL.
const { parseApiError, getFriendlyErrorMessage, apiRequest } = await import('../api.js');
const { recognizeAndMarkAttendance } = await import('../faceAttendanceService.js');

test('parseApiError extracts standardized status, code, message, and fieldErrors', () => {
  const payload = JSON.stringify({
    status: 400,
    code: 'VALIDATION_ERROR',
    message: 'Validation failed for: email',
    fieldErrors: [{ field: 'email', message: 'Enter a valid email' }],
  });

  const parsed = parseApiError(payload, 400);
  assert.equal(parsed.status, 400);
  assert.equal(parsed.code, 'VALIDATION_ERROR');
  assert.equal(parsed.fieldErrors.length, 1);
  assert.equal(parsed.fieldErrors[0].field, 'email');
});

test('parseApiError hides raw HTML error pages and stack traces', () => {
  const html = parseApiError('<!doctype html><html><body>500 error</body></html>', 500);
  assert.equal(html.message, 'Something went wrong. Please try again later.');

  const trace = parseApiError('java.lang.NullPointerException\n\tat com.example.Foo(Foo.java:10)', 500);
  assert.equal(trace.message, 'Something went wrong. Please try again later.');
});

test('apiRequest handles 429 RATE_LIMITED and network failures cleanly', async () => {
  storage.clear();
  const origFetch = globalThis.fetch;

  try {
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          status: 429,
          code: 'RATE_LIMITED',
          message: 'Too many login attempts. Please try again later.',
        }),
        { status: 429, headers: { 'Content-Type': 'application/json' } }
      );

    await assert.rejects(
      () => apiRequest('/api/auth/login', { method: 'POST', body: '{}' }),
      (err) => err.status === 429 && err.code === 'RATE_LIMITED'
    );

    globalThis.fetch = async () => {
      throw new TypeError('Failed to fetch');
    };

    await assert.rejects(
      () => apiRequest('/api/students'),
      (err) => err.status === 0 && err.code === 'NETWORK_ERROR'
    );
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('apiRequest clears token on 401 and avoids repeated redirects', async () => {
  storage.set('jwtToken', 'fake-expired-token');
  let redirects = 0;
  globalThis.window.location.replace = () => {
    redirects += 1;
  };
  const origFetch = globalThis.fetch;

  try {
    globalThis.fetch = async () => new Response('', { status: 401 });
    await assert.rejects(
      () => apiRequest('/api/students'),
      (err) => err.status === 401 && err.code === 'SESSION_EXPIRED'
    );
    assert.equal(storage.has('jwtToken'), false);
    assert.equal(redirects, 1);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('recognizeAndMarkAttendance maps 409 to ALREADY_MARKED and rethrows 504 timeout', async () => {
  storage.set('jwtToken', 'valid-token');
  const origFetch = globalThis.fetch;

  try {
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          status: 409,
          code: 'ATTENDANCE_ALREADY_EXISTS',
          message: 'Attendance already exists for this student on this date',
        }),
        { status: 409 }
      );

    const dup = await recognizeAndMarkAttendance(new Blob(['img'], { type: 'image/jpeg' }));
    assert.equal(dup.success, false);
    assert.equal(dup.type, 'ALREADY_MARKED');

    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          status: 504,
          code: 'FACE_SERVICE_TIMEOUT',
          message: 'The face recognition service timed out. Please try again.',
        }),
        { status: 504 }
      );

    await assert.rejects(
      () => recognizeAndMarkAttendance(new Blob(['img'], { type: 'image/jpeg' })),
      (err) => err.status === 504 && err.code === 'FACE_SERVICE_TIMEOUT'
    );

    assert.equal(
      getFriendlyErrorMessage({ code: 'DUPLICATE_FACE' }),
      'This face is already registered. Please use the existing student record.'
    );
  } finally {
    globalThis.fetch = origFetch;
  }
});
