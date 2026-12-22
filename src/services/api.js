
const API_BASE_URL = 'http://localhost:8081';

export async function apiRequest(endpoint, options = {}) {
  const token = sessionStorage.getItem('jwtToken');

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  const responseText = await response.text();

  if (response.status === 401 && token) {
    // The token is invalid or expired.
    sessionStorage.removeItem('jwtToken');

    // Redirect to login unless already on the login page.
    if (window.location.pathname !== '/login') {
      window.location.replace('/login');
    }

    throw new Error('Your session has expired. Please log in again.');
  }

  if (!response.ok) {
    throw new Error(
      responseText || `Request failed with status ${response.status}`
    );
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
