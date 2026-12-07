export const API_BASE = window.URBANFIX_API_BASE || '/api';

export async function api(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(method);
  const csrfHeader =
    isMutation && typeof window !== 'undefined' && window.URBANFIX_CSRF
      ? { 'X-CSRF-Token': window.URBANFIX_CSRF }
      : {};

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      credentials: 'same-origin',
      ...options,
      headers: {
        ...(options.headers || {}),
        ...csrfHeader,
      },
    });
  } catch (networkErr) {
    if (networkErr?.name === 'AbortError') {
      throw networkErr;
    }
    const err = new Error(
      'Unable to connect to the server. Please check your internet connection and retry.'
    );
    err.status = 0;
    err.isNetworkError = true;
    throw err;
  }

  let body = {};
  try {
    body = await response.json();
  } catch {
    body = {};
  }

  if (!response.ok) {
    const detail = Array.isArray(body?.detail)
      ? body.detail.map((item) => item.msg || item.message || String(item)).join(' · ')
      : body?.detail;
    const error = new Error(detail || `Request failed (${response.status})`);
    error.status = response.status;
    error.body = body;
    throw error;
  }

  return body;
}
