import { mockStorageGetItem, mockStorageSetItem } from '../setupTests';
import { clearPersistedAuth } from './clearPersistedAuth';

describe('clearPersistedAuth', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('должен устанавливать auth в null при сохранении', async () => {
    const persistData = JSON.stringify({
      auth: JSON.stringify({ user: { id: '1' }, tokens: { accessToken: 'token', refreshToken: 'token' }, isAuthenticated: true, isLoading: false }),
      player: JSON.stringify({ volume: 0.7 }),
    });

    (mockStorageGetItem as jest.Mock).mockResolvedValue(persistData);

    await clearPersistedAuth();

    expect(mockStorageSetItem).toHaveBeenCalledTimes(1);
    const callArg = (mockStorageSetItem as jest.Mock).mock.calls[0][1];
    const parsed = JSON.parse(callArg);
    const parsedAuth = JSON.parse(parsed.auth);

    expect(parsedAuth).toEqual({
      user: null,
      tokens: null,
      isAuthenticated: false,
      isLoading: false,
    });
    expect(parsed.player).toBe('{"volume":0.7}');
  });

  it('не должен ничего делать когда storage пустой', async () => {
    (mockStorageGetItem as jest.Mock).mockResolvedValue(null);

    await clearPersistedAuth();

    expect(mockStorageSetItem).not.toHaveBeenCalled();
  });

  it('должен обрабатывать ошибки без выброса исключений', async () => {
    (mockStorageGetItem as jest.Mock).mockRejectedValue(new Error('Storage error'));

    await expect(clearPersistedAuth()).resolves.toBeUndefined();
  });

  it('должен обрабатывать невалидный JSON без выброса исключений', async () => {
    (mockStorageGetItem as jest.Mock).mockResolvedValue('invalid json');

    await expect(clearPersistedAuth()).resolves.toBeUndefined();
  });
});
