import { api } from '../api/instance';
import type { Playlist } from '../types/playlist';

export interface PlaylistsResponse {
  own: Playlist[];
  favorites: Playlist[];
}

export const playlistsApi = {
  getMyPlaylists: async (): Promise<PlaylistsResponse> => {
    const { data } = await api.get('/playlists');
    return data;
  },

  getOne: async (id: string): Promise<Playlist> => {
    const { data } = await api.get(`/playlists/${id}`);
    return data;
  },

  create: async (formData: FormData): Promise<Playlist> => {
    const { data } = await api.post('/playlists', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  update: async (id: string, formData: FormData): Promise<Playlist> => {
    const { data } = await api.put(`/playlists/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/playlists/${id}`);
  },

  addTrack: async (playlistId: string, trackId: string): Promise<void> => {
    await api.post(`/playlists/${playlistId}/tracks`, { trackId });
  },

  removeTrack: async (playlistId: string, trackId: string): Promise<void> => {
    await api.delete(`/playlists/${playlistId}/tracks/${trackId}`);
  },

  getFavoritePlaylist: async (): Promise<Playlist | null> => {
    const response = await playlistsApi.getMyPlaylists();
    const allPlaylists = [...response.own, ...response.favorites];
    return allPlaylists.find(p => p.isDefault) || null;
  },

  addToFavorite: async (trackId: string): Promise<void> => {
    const response = await playlistsApi.getMyPlaylists();
    const allPlaylists = [...response.own, ...response.favorites];
    const fav = allPlaylists.find(p => p.isDefault);
    if (!fav) throw new Error('Плейлист «Любимые треки» не найден');
    await api.post(`/playlists/${fav.id}/tracks`, { trackId });
  },

  toggleFavorite: async (playlistId: string): Promise<{ isFavorited: boolean }> => {
    const { data } = await api.post(`/playlists/${playlistId}/favorite`);
    return data;
  },

  isFavorite: async (playlistId: string): Promise<{ isFavorited: boolean }> => {
    const { data } = await api.get(`/playlists/${playlistId}/is-favorite`);
    return data;
  },
};

export const AVAILABLE_GENRES = [
  'Поп', 'Рок', 'Хип-хоп', 'Электроника', 'Джаз', 'Классика',
  'R&B', 'Метал', 'Инди', 'Фолк', 'Соул', 'Регги', 'Панк', 'Блюз', 'Кантри', 'Латино',
];
