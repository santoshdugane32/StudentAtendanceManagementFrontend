import { createApiError, parseApiError } from './api';

const API_BASE_URL = (
  import.meta.env?.VITE_API_BASE_URL || 'http://localhost:8081'
).replace(/\/+$/, '');

function decodeTokenRole(token) {
  try {
    const payload = token.split('.')[1];
    const base64 = payload
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    const decoded = atob(base64);
    const bytes = Uint8Array.from(
      decoded,
      character => character.charCodeAt(0)
    );

    const claims = JSON.parse(
      new TextDecoder().decode(bytes)
    );

    return String(claims.role || '')
      .replace(/^ROLE_/, '')
      .toUpperCase();
  } catch {
    throw new Error('Unable to read the role from the login token.');
  }
}

export function getRoleFromToken() {
  const token = sessionStorage.getItem('jwtToken');

  if (!token) {
    return null;
  }

  try {
    return decodeTokenRole(token);
  } catch {
    return null;
  }
}

export async function loginUser(email, password) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });
  } catch {
    throw createApiError({
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the server. Please check your connection and try again.',
      fieldErrors: [],
      validationErrors: null,
    });
  }

  const data = await response.text();

  if (!response.ok) {
    throw createApiError(parseApiError(data, response.status));
  }

  const token = data.trim();

  if (!token) {
    throw new Error('Login succeeded, but the server returned no token.');
  }

  const role = decodeTokenRole(token);

  if (!['ADMIN', 'TEACHER', 'STUDENT'].includes(role)) {
    throw new Error(`Unsupported account role: ${role || 'unknown'}`);
  }

  return { token, role };
}
