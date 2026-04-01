import axios, { AxiosHeaders } from 'axios';

import { useAuthStore } from '../auth/authStore';

if (!import.meta.env.VITE_API_BASE_URL) {
  throw new Error('API base URL not defined');
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
});

const isFirstLoginRequiredError = (error: unknown) => {
  if (!axios.isAxiosError(error) || error.response?.status !== 403) {
    return false;
  }

  const payload = error.response.data;

  if (!payload || typeof payload !== 'object') {
    return false;
  }

  const record = payload as Record<string, unknown>;
  const marker = record.error ?? record.message ?? record.code;

  return (
    typeof marker === 'string' &&
    marker.trim().toUpperCase().replace(/\s+/g, '_') === 'FIRST_LOGIN_REQUIRED'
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
    if (isFirstLoginRequiredError(error)) {
      const authState = useAuthStore.getState();

      if (authState.token) {
        authState.requirePasswordChange();

        if (window.location.pathname !== '/change-password') {
          window.location.assign('/change-password');
        }
      }

      return Promise.reject(error);
    }

    if (axios.isAxiosError(error) && error.response?.status === 401) {
      useAuthStore.getState().clearAuth();

      if (window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    }

    return Promise.reject(error);
  },
);

export default api;
