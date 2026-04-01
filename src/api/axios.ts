import axios, { AxiosHeaders } from 'axios';

import { useAuthStore } from '../auth/authStore';

if (!import.meta.env.VITE_API_BASE_URL) {
  throw new Error('API base URL not defined');
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
});

const FIRST_LOGIN_REQUIRED_MARKERS = [
  'FIRST_LOGIN_REQUIRED',
  'PASSWORD_CHANGE_IS_REQUIRED_BEFORE_ACCESSING_THIS_RESOURCE',
];

const normalizeErrorMarker = (value: unknown) => {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim().toUpperCase().replace(/\s+/g, '_');
  return normalized || null;
};

const hasFirstLoginRequiredMarker = (value: unknown) => {
  const marker = normalizeErrorMarker(value);
  return marker ? FIRST_LOGIN_REQUIRED_MARKERS.includes(marker) : false;
};

const isFirstLoginRequiredError = (error: unknown) => {
  if (!axios.isAxiosError(error) || error.response?.status !== 403) {
    return false;
  }

  const payload = error.response.data;

  if (typeof payload === 'string' && hasFirstLoginRequiredMarker(payload)) {
    return true;
  }

  if (!payload || typeof payload !== 'object') {
    return hasFirstLoginRequiredMarker(error.response.statusText);
  }

  const record = payload as Record<string, unknown>;
  return (
    hasFirstLoginRequiredMarker(record.error) ||
    hasFirstLoginRequiredMarker(record.message) ||
    hasFirstLoginRequiredMarker(record.code) ||
    hasFirstLoginRequiredMarker(error.response.statusText)
  );
};

api.interceptors.request.use((config) => {
  const headers = AxiosHeaders.from(config.headers);
  const token = useAuthStore.getState().token;

  if (token) {
    headers.set(
      'Authorization',
      /^Bearer\s+/i.test(token) ? token : `Bearer ${token}`,
    );
  }

  if (config.data instanceof FormData) {
    headers.delete('Content-Type');
  } else if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  config.headers = headers;

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const authState = useAuthStore.getState();
    const shouldForcePasswordChange =
      isFirstLoginRequiredError(error) ||
      (axios.isAxiosError(error) &&
        error.response?.status === 403 &&
        authState.mustChangePassword);

    if (shouldForcePasswordChange) {
      if (authState.token) {
        authState.requirePasswordChange();

        if (window.location.pathname !== '/change-password') {
          window.location.assign('/change-password');
        }
      }

      return Promise.reject(error);
    }

    if (axios.isAxiosError(error) && error.response?.status === 401) {
      authState.clearAuth();

      if (window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    }

    return Promise.reject(error);
  },
);

export default api;
