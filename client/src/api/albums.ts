/* eslint-disable @typescript-eslint/no-explicit-any */
import { api } from '../api/instance';

export const AVAILABLE_GENRES = [
  'Поп', 'Рок', 'Хип-хоп', 'Электроника', 'Джаз', 'Классика',
  'R&B', 'Метал', 'Инди', 'Фолк', 'Соул', 'Регги', 'Панк', 'Блюз', 'Кантри', 'Латино',
];

export interface Album {
  id: string;
  title: string;
  artistId: string;
  coverPath: string | null;
  genres: string[];
  releaseDate: string;
  createdAt: string;
  artist: {
    id: string;
    artistName: string;
    isVerified: boolean;
  };
  tracks?: {
    id: string;
    title: string;
    duration: number;
    playsCount: number;
    filePath: string;
    coverPath: string;
    genre: string | null;
  }[];
  _count?: {
    tracks: number;
  };
}

export interface AlbumsState {
  ids: string[];
  entities: Record<string, Album>;
  currentAlbum: Album | null;
  pagination: { page: number; limit: number; total: number; totalPages: number } | null;
  isLoading: boolean;
  error: string | null;
}

export const albumsApi = {
  getAll: async (params?: Record<string, unknown>) => {
    const { data } = await api.get('/albums', { params });
    return data;
  },

  getOne: async (id: string): Promise<Album> => {
    const { data } = await api.get(`/albums/${id}`);
    return data;
  },

  createAlbum: async (formData: FormData): Promise<any> => {
    const { data } = await api.post('/albums', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  update: async (id: string, data: { title?: string; genres?: string[] }) => {
    const { data: response } = await api.put(`/albums/${id}`, data);
    return response;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/albums/${id}`);
  },

  addTrack: async (albumId: string, trackId: string) => {
    await api.post(`/albums/${albumId}/tracks`, { trackId });
  },

  updateTrackOrder: async (albumId: string, trackIds: string[]) => {
    await api.put(`/albums/${albumId}/tracks/order`, { trackIds });
  },
};
