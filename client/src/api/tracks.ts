import { api } from '../api/instance';
import type { PaginationResponse,Track } from '../types/track';

export interface TracksQueryParams {
  page?: number;
  limit?: number;
  genre?: string;
  artistId?: string;
}

export const tracksApi = {
  getAll: async (params?: TracksQueryParams): Promise<{ tracks: Track[]; pagination: PaginationResponse }> => {
    const { data } = await api.get('/tracks', { params });
    return data;
  },

  getOne: async (id: string): Promise<Track> => {
    const { data } = await api.get(`/tracks/${id}`);
    return data;
  },

  create: async (formData: FormData): Promise<Track> => {
    const { data } = await api.post('/tracks', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/tracks/${id}`);
  },

  update: async (id: string, formData: FormData): Promise<Track> => {
    const { data } = await api.put(`/tracks/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return data;
  },
};
