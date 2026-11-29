export const API_BASE = import.meta.env.VITE_API_URL || '';
export const TOKEN_KEY = 'studyroom.accessToken';

export class ApiError extends Error {
  constructor(message, status = 0, payload = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
  }
}

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
    window.dispatchEvent(new CustomEvent('studyroom:token-refreshed', { detail: token || null }));
  } catch {}
}

export function clearStoredToken() {
  setStoredToken(null);
}

function notifyAuthExpired() {
  window.dispatchEvent(new Event('studyroom:auth-expired'));
}

let refreshPromise = null;

async function parseResponse(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const response = await fetch(`${API_BASE}/api/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { Accept: 'application/json' },
      });
      const payload = await parseResponse(response);
      if (!response.ok || payload?.success === false || !payload?.data?.accessToken) {
        throw new ApiError(payload?.message || 'Your session has expired.', response.status, payload);
      }
      setStoredToken(payload.data.accessToken);
      return payload.data.accessToken;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

async function request(path, { body, method = 'GET', skipAuth = false, skipRefresh = false, signal } = {}) {
  const headers = { Accept: 'application/json' };
  const token = getStoredToken();
  if (!skipAuth && token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';

  const send = async () => {
    const response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      credentials: 'include',
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
      signal,
    });
    const payload = await parseResponse(response);

    if (response.status === 401 && !skipRefresh) {
      clearStoredToken();
      try {
        const accessToken = await refreshAccessToken();
        headers.Authorization = `Bearer ${accessToken}`;
        const retried = await fetch(`${API_BASE}${path}`, {
          method,
          headers,
          credentials: 'include',
          body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
          signal,
        });
        const retriedPayload = await parseResponse(retried);
        if (!retried.ok || retriedPayload?.success === false) {
          throw new ApiError(retriedPayload?.message || 'Request failed.', retried.status, retriedPayload);
        }
        return retriedPayload?.data;
      } catch (error) {
        clearStoredToken();
        if (!skipAuth) notifyAuthExpired();
        throw error;
      }
    }

    if (!response.ok || payload?.success === false) {
      throw new ApiError(payload?.message || 'Something went wrong. Please try again.', response.status, payload);
    }

    return payload?.data;
  };

  return send();
}

export const api = {
  auth: {
    register: (values) => request('/api/auth/register', { method: 'POST', body: values, skipAuth: true, skipRefresh: true }),
    login: (values) => request('/api/auth/login', { method: 'POST', body: values, skipAuth: true, skipRefresh: true }),
    refresh: () => refreshAccessToken(),
    logout: () => request('/api/auth/logout', { method: 'POST', skipRefresh: true }),
    me: async () => {
      const data = await request('/api/auth/me');
      return data.user;
    },
    updateProfile: async (values) => {
      const data = await request('/api/auth/profile', { method: 'PATCH', body: values });
      return data.user;
    },
  },
  rooms: {
    list: () => request('/api/rooms'),
    create: (values) => request('/api/rooms', { method: 'POST', body: values }),
    join: (code) => request('/api/rooms/join', { method: 'POST', body: { code } }),
    get: (id) => request(`/api/rooms/${encodeURIComponent(id)}`),
    leave: (id) => request(`/api/rooms/${encodeURIComponent(id)}/leave`, { method: 'POST', skipRefresh: true }),
  },
  messages: {
    list: (roomId) => request(`/api/rooms/${encodeURIComponent(roomId)}/messages`),
  },
  leaderboard: {
    get: (roomId) => request(`/api/rooms/${encodeURIComponent(roomId)}/leaderboard`),
  },
  timer: {
    start: (roomId, values) => request(`/api/rooms/${encodeURIComponent(roomId)}/timer/start`, { method: 'POST', body: values }),
    stop: (roomId) => request(`/api/rooms/${encodeURIComponent(roomId)}/timer/stop`, { method: 'POST' }),
  },
  study: {
    history: () => request('/api/study/history'),
    stats: () => request('/api/study/stats'),
  },
};
