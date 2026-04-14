import { api } from '../api/instance';
import type { AuthTokens, User } from '../types/auth';

export interface RegisterPayload {
  email?: string;
  phone?: string;
  username: string;
  password: string;
  firstName?: string;
  lastName?: string;
  location?: string;
}

export interface LoginPayload {
  identifier: string;
  password: string;
}

export interface LoginResponse extends AuthTokens {
  user: User;
}

export const authApi = {
  register: async (data: RegisterPayload): Promise<AuthTokens> => {
    const { data: response } = await api.post<AuthTokens>('/auth/register', data);
    console.log(response);
    return response;
  },

  login: async (data: LoginPayload): Promise<LoginResponse> => {
    const { data: response } = await api.post<LoginResponse>('/auth/login', data);
    return response;
  },

  refresh: async (refreshToken: string): Promise<AuthTokens> => {
    const { data: response } = await api.post<AuthTokens>('/auth/refresh', undefined, {
      headers: {
        Authorization: `Bearer ${refreshToken}`,
      },
    });
    return response;
  },

  logout: async (refreshToken: string): Promise<void> => {
    await api.post('/auth/logout', undefined, {
      headers: {
        Authorization: `Bearer ${refreshToken}`,
      },
    });
  },
};
