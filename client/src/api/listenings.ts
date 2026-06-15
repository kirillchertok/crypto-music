import { api } from '../api/instance';

export interface StartListeningResponse {
  listeningId: string;
}

export interface HeartbeatResponse {
  listeningId: string;
  heartbeats: number;
  status: string;
  isCompleted: boolean;
}

export interface EndListeningResponse {
  message: string;
}

export interface DailyStat {
  date: string;
  count: number;
}

export interface TopTrack {
  id: string;
  title: string;
  playsCount: number;
  duration: number;
  coverPath: string | null;
  filePath: string | null;
  createdAt: string;
}

export interface UniqueListenersResult {
  total: number;
}

export const listeningsApi = {
  start: async (trackId: string): Promise<StartListeningResponse> => {
    const { data } = await api.post('/listenings/start', { trackId });
    return data;
  },

  heartbeat: async (listeningId: string): Promise<HeartbeatResponse> => {
    const { data } = await api.post('/listenings/heartbeat', { listeningId });
    return data;
  },

  end: async (listeningId: string): Promise<EndListeningResponse> => {
    const { data } = await api.post('/listenings/end', { listeningId });
    return data;
  },
};

export interface UserBalanceResponse {
  userId: string;
  totalEarned: number;
  totalPaid: number;
  availableBalance: number;
}

export const userBalanceApi = {
  getMyBalance: async (): Promise<UserBalanceResponse> => {
    const { data } = await api.get('/user-balance/my');
    return data;
  },
};

export const artistBalanceApi = {
  getMyBalance: async () => {
    const { data } = await api.get('/artist-balance/my');
    return data;
  },

  getStats: async (days: number = 30): Promise<DailyStat[]> => {
    const { data } = await api.get('/artist-balance/my/stats', { params: { days } });
    return data;
  },

  getTopTracks: async (limit: number = 10): Promise<TopTrack[]> => {
    const { data } = await api.get('/artist-balance/my/top-tracks', { params: { limit } });
    return data;
  },

  getUniqueListeners: async (): Promise<UniqueListenersResult> => {
    const { data } = await api.get('/artist-balance/my/unique-listeners');
    return data;
  },
};
