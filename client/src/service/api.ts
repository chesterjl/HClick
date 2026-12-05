// client/src/service/api.ts

import axios, { AxiosError } from 'axios';

export const TOKEN_KEY = 'hclick_token';
export const USER_KEY = 'hclick_user';
export const LOGOUT_EVENT = 'hclick:logout';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
  headers: import.meta.env.DEV ? { 'ngrok-skip-browser-warning': 'true' } : {},
});

// Attach the JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle expired tokens and required password changes
api.interceptors.response.use(
  (res) => res,
  (error: AxiosError) => {
    const url = error.config?.url ?? '';
    const isAuthCall = url.startsWith('/login');

    if (error.response?.status === 401 && !isAuthCall) {
      window.dispatchEvent(new Event(LOGOUT_EVENT));
    }

    const data = error.response?.data as { code?: string } | undefined;

    if (error.response?.status === 403 && data?.code === 'PASSWORD_CHANGE_REQUIRED') {
      try {
        const u = JSON.parse(localStorage.getItem(USER_KEY) ?? 'null');

        if (u) {
          localStorage.setItem(
            USER_KEY,
            JSON.stringify({ ...u, mustChangePassword: true })
          );
        }
      } catch {
        // Ignore localStorage or JSON parsing errors
      }

      if (window.location.pathname !== '/change-password') {
        window.location.assign('/change-password');
      }
    }

    return Promise.reject(error);
  }
);

// Prefer the backend's own `message` (see errorHandler.js); fall back to a generic one
export const getErrorMessage = (err: unknown): string => {
  if (axios.isAxiosError(err)) {
    const message = (err.response?.data as { message?: string } | undefined)?.message;
    if (message) return message;
    if (!err.response) return 'Cannot reach the server. Check your connection and try again.';
  }
  return err instanceof Error ? err.message : 'Something went wrong.';
};