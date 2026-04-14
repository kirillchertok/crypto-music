/* eslint-disable @typescript-eslint/no-explicit-any */
import { api } from '../api/instance';

export interface ArtistProfile {
  id: string;
  userId: string;
  artistName: string;
  bio: string | null;
  isVerified: boolean;
}

export interface ArtistSearchResult {
  id: string;
  artistName: string;
  isVerified: boolean;
}

export interface ArtistDetail {
  id: string;
  artistName: string;
  bio: string | null;
  isVerified: boolean;
  userId: string;
  username: string;
  avatarPath: string | null;
  genres: { id: string; name: string; slug: string }[];
  topTracks: any[];
  albums: any[];
  allTracks: any[];
  recommendedArtists: any[];
}

export const artistsApi = {
  getMyProfile: async (): Promise<ArtistProfile | null> => {
    try {
      const { data } = await api.get('/artists/me');
      return data;
    } catch {
      return null;
    }
  },

  searchByName: async (q: string): Promise<ArtistSearchResult[]> => {
    if (q.length < 2) return [];
    const { data } = await api.get('/artists/search', { params: { q } });
    return data;
  },

  getDetail: async (id: string): Promise<ArtistDetail> => {
    const { data } = await api.get(`/artists/${id}`);
    return data;
  },
};
