import type { AuthState, AuthTokens,User } from '../../types/auth';
import reducer, {
  forceClear,
  login,
  logout,
  setLoading,
  setTokens,
  updateUser,
} from './authSlice';

describe('authSlice', () => {
  const mockUser: User = {
    id: 'user-1',
    email: 'test@example.com',
    username: 'testuser',
    role: 'USER',
    isArtist: false,
    avatarPath: null,
    firstName: null,
    lastName: null,
    location: null,
    phone: null,
  };

  const mockTokens: AuthTokens = {
    accessToken: 'access-token-123',
    refreshToken: 'refresh-token-456',
  };

  const initialState: AuthState = {
    user: null,
    tokens: null,
    isAuthenticated: false,
    isLoading: false,
  };

  describe('initial state', () => {
    it('должен возвращать начальное состояние при undefined state', () => {
      expect(reducer(undefined, { type: 'unknown' })).toEqual(initialState);
    });
  });

  describe('setLoading', () => {
    it('должен устанавливать isLoading в true', () => {
      const state = reducer(initialState, setLoading(true));
      expect(state.isLoading).toBe(true);
    });

    it('должен устанавливать isLoading в false', () => {
      const loadingState: AuthState = { ...initialState, isLoading: true };
      const state = reducer(loadingState, setLoading(false));
      expect(state.isLoading).toBe(false);
    });
  });

  describe('login', () => {
    it('должен устанавливать пользователя и токены', () => {
      const state = reducer(initialState, login({ user: mockUser, tokens: mockTokens }));

      expect(state.user).toEqual(mockUser);
      expect(state.tokens).toEqual(mockTokens);
      expect(state.isAuthenticated).toBe(true);
      expect(state.isLoading).toBe(false);
    });

    it('должен переходить из loading в authenticated', () => {
      const loadingState: AuthState = { ...initialState, isLoading: true };
      const state = reducer(loadingState, login({ user: mockUser, tokens: mockTokens }));

      expect(state.isAuthenticated).toBe(true);
      expect(state.isLoading).toBe(false);
    });
  });

  describe('logout', () => {
    it('должен очищать все данные аутентификации', () => {
      const authenticatedState: AuthState = {
        user: mockUser,
        tokens: mockTokens,
        isAuthenticated: true,
        isLoading: false,
      };

      const state = reducer(authenticatedState, logout());

      expect(state.user).toBeNull();
      expect(state.tokens).toBeNull();
      expect(state.isAuthenticated).toBe(false);
      expect(state.isLoading).toBe(false);
    });
  });

  describe('setTokens', () => {
    it('должен обновлять токены', () => {
      const stateWithTokens: AuthState = {
        ...initialState,
        tokens: { accessToken: 'old-access', refreshToken: 'old-refresh' },
      };

      const newTokens: AuthTokens = {
        accessToken: 'new-access',
        refreshToken: 'new-refresh',
      };

      const state = reducer(stateWithTokens, setTokens(newTokens));

      expect(state.tokens).toEqual(newTokens);
    });

    it('должен устанавливать токены когда их не было', () => {
      const state = reducer(initialState, setTokens(mockTokens));
      expect(state.tokens).toEqual(mockTokens);
    });
  });

  describe('updateUser', () => {
    it('должен обновлять поля пользователя', () => {
      const stateWithUser: AuthState = {
        ...initialState,
        user: mockUser,
      };

      const state = reducer(stateWithUser, updateUser({ username: 'newusername' }));

      expect(state.user?.username).toBe('newusername');
      expect(state.user?.email).toBe('test@example.com');
    });

    it('должен добавлять новые поля пользователю', () => {
      const stateWithUser: AuthState = {
        ...initialState,
        user: mockUser,
      };

      const state = reducer(stateWithUser, updateUser({ isArtist: true }));

      expect(state.user?.isArtist).toBe(true);
    });

    it('не должен изменять состояние если пользователь отсутствует', () => {
      const state = reducer(initialState, updateUser({ username: 'newusername' }));
      expect(state.user).toBeNull();
    });
  });

  describe('forceClear', () => {
    it('должен полностью очищать состояние аутентификации', () => {
      const authenticatedState: AuthState = {
        user: mockUser,
        tokens: mockTokens,
        isAuthenticated: true,
        isLoading: true,
      };

      const state = reducer(authenticatedState, forceClear());

      expect(state.user).toBeNull();
      expect(state.tokens).toBeNull();
      expect(state.isAuthenticated).toBe(false);
      expect(state.isLoading).toBe(false);
    });

    it('должен сбрасывать isLoading в false', () => {
      const loadingState: AuthState = { ...initialState, isLoading: true };
      const state = reducer(loadingState, forceClear());
      expect(state.isLoading).toBe(false);
    });
  });
});
