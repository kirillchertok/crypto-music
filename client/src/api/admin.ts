import { api } from '../api/instance';

export interface AdminUser {
  id: string;
  email: string;
  username: string;
  role: string;
  isArtist: boolean;
  isBanned: boolean;
  walletAddress: string | null;
  tokenVersion: number;
  createdAt: string;
}

export interface AdminArtist {
  id: string;
  email: string;
  username: string;
  isArtist: boolean;
  isBanned: boolean;
  walletAddress: string | null;
  createdAt: string;
  artistProfile: {
    artistName: string;
    isVerified: boolean;
  };
}

export interface AdminTrack {
  id: string;
  title: string;
  genre: string | null;
  playsCount: number;
  isActive: boolean;
  createdAt: string;
  artist: {
    artistName: string;
    user: { email: string };
  };
}

export interface AdminLog {
  id: string;
  entity: string;
  entityId: string;
  action: string;
  oldData: unknown;
  newData: unknown;
  userId: string | null;
  createdAt: string;
}

export interface PaginationResult<T> {
  items: T[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface PrepareAdminAdditionResponse {
  userId: string;
  walletAddress: string;
  programId: string;
}

export interface ConfirmAdminAdditionResponse {
  message: string;
  walletAddress: string;
  txSignature: string;
  userId: string;
}

export interface ConfirmAdminAdditionResponse {
  message: string;
  walletAddress: string;
  txSignature: string;
  userId: string;
}

export const adminApi = {
  getUsers: async (params?: Record<string, unknown>): Promise<PaginationResult<AdminUser>> => {
    const { data } = await api.get('/admin/users', { params });
    return { items: data.users, pagination: data.pagination };
  },

  getArtists: async (params?: Record<string, unknown>): Promise<PaginationResult<AdminArtist>> => {
    const { data } = await api.get('/admin/artists', { params });
    return { items: data.artists, pagination: data.pagination };
  },

  getTracks: async (params?: Record<string, unknown>): Promise<PaginationResult<AdminTrack>> => {
    const { data } = await api.get('/admin/tracks', { params });
    return { items: data.tracks, pagination: data.pagination };
  },

  getLogs: async (params?: Record<string, unknown>): Promise<PaginationResult<AdminLog>> => {
    const { data } = await api.get('/admin/logs', { params });
    return { items: data.logs, pagination: data.pagination };
  },

  prepareAdminAddition: async (userId: string): Promise<PrepareAdminAdditionResponse> => {
    const { data } = await api.post('/admin/admins/add', { userId });
    return data;
  },

  confirmAdminAddition: async (
    walletAddress: string,
    txSignature: string,
  ): Promise<ConfirmAdminAdditionResponse> => {
    const { data } = await api.post('/admin/admins/confirm', { walletAddress, txSignature });
    return data;
  },

  banUser: async (userId: string, reason?: string) => {
    const { data } = await api.post(`/admin/users/${userId}/ban`, { reason });
    return data;
  },

  unbanUser: async (userId: string) => {
    const { data } = await api.post(`/admin/users/${userId}/unban`);
    return data;
  },

  deleteTrack: async (trackId: string, reason?: string) => {
    const { data } = await api.delete(`/admin/tracks/${trackId}`, { data: { reason } });
    return data;
  },

  cleanupOrphaned: async () => {
    const { data } = await api.post('/admin/files/cleanup');
    return data;
  },
};
