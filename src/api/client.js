const DEFAULT_PROD_API = 'https://quanlydrlsinhvienbe.onrender.com';
const TOKEN_STORAGE_KEY = 'drl_session_token';

const rawApiOrigin =
  import.meta.env.VITE_API_URL || (import.meta.env.PROD ? DEFAULT_PROD_API : '');

const API_BASE = rawApiOrigin
  ? `${rawApiOrigin.replace(/\/$/, '')}/api`
  : '/api';

export function setSessionToken(token) {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Bỏ qua nếu trình duyệt chặn sessionStorage
  }
}

export function getSessionToken() {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function clearSessionToken() {
  setSessionToken('');
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, headers = {}, timeoutMs = 0 } = options;
  const token = getSessionToken();

  const controller = timeoutMs > 0 ? new AbortController() : null;
  const timerId = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  const config = {
    method,
    credentials: 'include',
    cache: 'no-store',
    ...(controller ? { signal: controller.signal } : {}),
    headers: {
      'X-Requested-With': 'XMLHttpRequest',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
  };

  if (body !== undefined) {
    config.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, config);
  } catch (fetchErr) {
    if (fetchErr?.name === 'AbortError') {
      const timeoutError = new Error('Máy chủ đang khởi động hoặc phản hồi chậm. Vui lòng thử lại.');
      timeoutError.code = 'TIMEOUT';
      throw timeoutError;
    }
    throw fetchErr;
  } finally {
    if (timerId) clearTimeout(timerId);
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && path !== '/auth/login' && path !== '/auth/register') {
      clearSessionToken();
    }
    const error = new Error(data.message || 'Có lỗi xảy ra khi kết nối máy chủ.');
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const api = {
  get: (path, options) => apiRequest(path, { ...options, method: 'GET' }),
  post: (path, body, options) => apiRequest(path, { ...options, method: 'POST', body }),
  put: (path, body, options) => apiRequest(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options) => apiRequest(path, { ...options, method: 'PATCH', body }),
  delete: (path, options) => apiRequest(path, { ...options, method: 'DELETE' }),
};
