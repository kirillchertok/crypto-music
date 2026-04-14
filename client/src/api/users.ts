/* eslint-disable @typescript-eslint/no-explicit-any */
import { api } from '../api/instance';
import type { User } from '../types/auth';

export interface UpdateProfileData {
  username?: string;
  firstName?: string;
  lastName?: string;
  location?: string;
  phone?: string;
}

export const usersApi = {
  updateProfile: async (data: UpdateProfileData): Promise<{ message: string; user: User }> => {
    const { data: response } = await api.patch('/users/profile', data);
    return response;
  },

  uploadAvatar: async (file: File): Promise<{ message: string; avatarPath: string }> => {
    const formData = new FormData();
    formData.append('avatar', file);

    const { data } = await api.put('/users/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  becomeArtist: async (formData: FormData): Promise<any> => {
    const { data } = await api.post('/users/become-artist', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
};

export const AVAILABLE_GENRES = [
  'Поп', 'Рок', 'Хип-хоп', 'Электроника', 'Джаз', 'Классика',
  'R&B', 'Метал', 'Инди', 'Фолк', 'Соул', 'Регги', 'Панк', 'Блюз', 'Кантри', 'Латино',
];
