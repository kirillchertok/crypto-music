/* eslint-disable @typescript-eslint/no-explicit-any */
import { api } from '../api/instance';

export interface HomeStats {
  recentlyListened: any[];
  popularArtists: any[];
  popularAlbums: any[];
  recommendations: any[];
  latestTracks: any[];
}

export const statsApi = {
  getHomeStats: async (): Promise<HomeStats> => {
    const { data } = await api.get('/stats/home');
    return data;
  },
};
