import axios, { AxiosHeaders } from 'axios';

import { useAuthStore } from '../auth/authStore';

if (!import.meta.env.VITE_API_BASE_URL) {
  throw new Error('API base URL not defined');
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
});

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
