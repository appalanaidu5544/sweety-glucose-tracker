import axios from 'axios';

const TOKEN_KEY = 'sweety_token';

// localStorage can throw (private mode, blocked storage), so every call is guarded
export const tokenStorage = {
  get: () => {
    try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
  },
  set: (token) => {
    try { localStorage.setItem(TOKEN_KEY, token); } catch { /* ignore */ }
  },
  clear: () => {
    try { localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
  },
};

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 15000,
});

// Attach the JWT to every request
api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Expired or invalid token: clear it and log the user out
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    const isAuthForm = url.includes('/auth/login') || url.includes('/auth/register');
    if (error.response?.status === 401 && !isAuthForm && tokenStorage.get()) {
      tokenStorage.clear();
      onUnauthorized();
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
};

export const readingsApi = {
  list: (date) => api.get('/readings', { params: date ? { date } : undefined }),
  create: (data) => api.post('/readings', data),
  update: (id, data) => api.put(`/readings/${id}`, data),
  remove: (id) => api.delete(`/readings/${id}`),
};

export const reportsApi = {
  daily: (date) => api.get('/reports/daily', { params: { date } }),
  monthToDate: (date) => api.get('/reports/month-to-date', { params: { date } }),
  monthly: (date) => api.get('/reports/monthly', { params: { date } }),
};

export function getErrorMessage(err) {
  if (err.response?.data?.message) return err.response.data.message;
  if (err.request) return 'Unable to reach the server. Please check your connection and try again.';
  return 'Something went wrong. Please try again.';
}

// Per-field messages from a 400 response, e.g. { value: '...' }
export function getFieldErrors(err) {
  return err.response?.data?.errors || {};
}