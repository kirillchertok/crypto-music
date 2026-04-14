import type { AxiosError,InternalAxiosRequestConfig } from 'axios';

import { authApi } from '../api/auth';
import { api } from '../api/instance';
import { store } from '../store';
import { clearPersistedAuth } from '../store/clearPersistedAuth';
import { logout, setTokens } from '../store/slices/authSlice';

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: AxiosError | null, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });

  failedQueue = [];
};

const forceLogout = async () => {
  store.dispatch(logout());
  await clearPersistedAuth();
  if (window.location.pathname !== '/login') {
    window.location.href = '/login';
  }
};

export const setupInterceptors = () => {
  api.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
      const tokens = store.getState().auth.tokens;
      if (tokens?.accessToken) {
        config.headers.Authorization = `Bearer ${tokens.accessToken}`;
      }
      return config;
    },
    (error: AxiosError) => Promise.reject(error)
  );

  api.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

      if (error.response?.status === 401 && !originalRequest._retry) {
        // Если это запрос на auth (login/register/refresh) — не пытаемся refresh
        if (
          originalRequest.url?.includes('/auth/login') ||
          originalRequest.url?.includes('/auth/register') ||
          originalRequest.url?.includes('/auth/refresh')
        ) {
          return Promise.reject(error);
        }

        if (isRefreshing) {
          return new Promise((resolve, reject) => {
            failedQueue.push({ resolve, reject });
          })
            .then((token) => {
              originalRequest.headers.Authorization = `Bearer ${token}`;
              return api(originalRequest);
            })
            .catch((err) => Promise.reject(err));
        }

        originalRequest._retry = true;
        isRefreshing = true;

        const refreshToken = store.getState().auth.tokens?.refreshToken;

        if (!refreshToken) {
          await forceLogout();
          return Promise.reject(error);
        }

        try {
          const response = await authApi.refresh(refreshToken);
          store.dispatch(setTokens(response));
          processQueue(null, response.accessToken);
          originalRequest.headers.Authorization = `Bearer ${response.accessToken}`;
          return api(originalRequest);
        } catch (refreshError) {
          processQueue(error, null);
          // Проверяем, что это действительно ошибка аутентификации (401)
          const refreshStatus = (refreshError as { response?: { status?: number } })?.response?.status;
          if (refreshStatus === 401) {
            await forceLogout();
          }
          // Если это сетевая ошибкация — не выходим, просто отклоняем запрос
          return Promise.reject(refreshError);
        } finally {
          isRefreshing = false;
        }
      }

      return Promise.reject(error);
    }
  );
};
