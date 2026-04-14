import { api } from '../api/instance';

export type SearchType = 'all' | 'tracks' | 'artists' | 'playlists' | 'albums';

export interface SearchResult {
  tracks?: {
    id: string;
    title: string;
    artist: { artistName: string };
    playsCount: number;
    coverPath: string;
    duration: number;
  }[];
  artists?: {
    id: string;
    artistName: string;
    bio: string | null;
    isVerified: boolean;
    avatarPath: string | null;
  }[];
  playlists?: {
    id: string;
    title: string;
    isPublic: boolean;
    _count: { tracks: number };
  }[];
  albums?: {
    id: string;
    title: string;
    artist: { id: string; artistName: string };
    _count: { tracks: number };
    coverPath: string | null;
  }[];
}

export const searchApi = {
  search: async (q: string, type: SearchType = 'all', limit: number = 20): Promise<SearchResult> => {
    const { data } = await api.get('/search', { params: { q, type, limit } });
    return data;
  },
};
