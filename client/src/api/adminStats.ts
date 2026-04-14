import { api } from '../api/instance';

export const adminStatsApi = {
  getOverview: async () => {
    const { data } = await api.get('/admin/stats/overview');
    return data;
  },
};
