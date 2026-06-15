import { api } from '../api/instance';

// Actual response shape from server: each item has top-level metadata and nested `user` object
export interface PayoutEligibleUser {
  id: string;
  userId: string;
  totalEarned: number;
  totalPaid: number;
  availableBalance: number;
  updatedAt: string;
  user: {
    id: string;
    email: string;
    username: string;
    walletAddress: string | null;
  };
}

export interface PayoutInitiateResponse {
  payoutRequestId: string;
  programId: string;
  tokenMint: string;
  treasuryTokenAccount: string;
  recipients: string[];
  amounts: number[];
  payouts: Array<{
    userId: string;
    username: string;
    walletAddress: string | null;
    amount: number;
  }>;
  totalAmount: number;
  adminId: string;
}

export interface PayoutConfirmResponse {
  message: string;
  txSignature: string;
  payoutRequestId: string;
  count: number;
}

export const payoutsApi = {
  getEligible: async (minBalance: number = 10): Promise<PayoutEligibleUser[]> => {
    const { data } = await api.get('/admin/payouts/eligible', { params: { minBalance } });
    return data;
  },

  initiate: async (userIds: string[]): Promise<PayoutInitiateResponse> => {
    const { data } = await api.post('/admin/payouts/initiate', { userIds });
    return data;
  },

  confirm: async (txSignature: string, payoutRequestId: string): Promise<PayoutConfirmResponse> => {
    const { data } = await api.post('/admin/payouts/confirm', { txSignature, payoutRequestId });
    return data;
  },
};
