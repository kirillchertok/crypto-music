import storage from 'redux-persist/lib/storage';

export const clearPersistedAuth = async (): Promise<void> => {
  try {
    const raw = await storage.getItem('persist:root');
    if (raw) {
      const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
      // Remove auth tokens but keep the rest
      if (data.auth) {
        data.auth = JSON.stringify({ user: null, tokens: null, isAuthenticated: false, isLoading: false });
        await storage.setItem('persist:root', JSON.stringify(data));
      }
    }
  } catch {
    // ignore
  }
};
