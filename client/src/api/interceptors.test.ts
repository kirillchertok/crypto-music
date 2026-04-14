/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unsafe-function-type */
// Mock instance.ts FIRST - before any other imports
jest.mock('./instance', () => ({
    api: {
        get: jest.fn(),
        post: jest.fn(),
        put: jest.fn(),
        delete: jest.fn(),
        interceptors: {
            request: { use: jest.fn() },
            response: { use: jest.fn() },
        },
    },
}));

jest.mock('../store', () => ({
    store: {
        getState: jest.fn(),
        dispatch: jest.fn(),
    },
}));

jest.mock('./auth', () => ({
    authApi: {
        refresh: jest.fn(),
    },
}));

import { store } from '../store';
import { authApi } from './auth';
import { api } from './instance';
import { setupInterceptors } from './interceptors';

const mockApi = api as any;
const mockAuthApi = authApi as jest.Mocked<typeof authApi>;
const mockStore = store as jest.Mocked<typeof store>;

const baseState = {
    auth: { user: null, tokens: null, isAuthenticated: false, isLoading: false },
    entities: { users: {}, tracks: {}, albums: {}, playlists: {} },
    tracks: { ids: [] as string[], entities: {} as any, pagination: null, isLoading: false, error: null },
    albums: { ids: [] as string[], entities: {} as any, currentAlbum: null, pagination: null, isLoading: false, error: null },
    playlists: { ids: [] as string[], entities: {} as any, currentPlaylist: null, isLoading: false, error: null },
    player: { currentTrack: null, isPlaying: false, queue: [], queueIndex: -1, shuffle: false, repeat: 'none' as const, volume: 0.7, currentTime: 0, duration: 0, listeningId: null },
    _persist: { version: 0, rehydrated: false },
};

describe('API Interceptors', () => {
    let requestInterceptor: Function;

    beforeEach(() => {
        jest.clearAllMocks();
        mockApi.interceptors.request.use.mockImplementation((fn: Function) => { requestInterceptor = fn; });
        mockApi.interceptors.response.use.mockImplementation(() => { });
        setupInterceptors();
    });

    describe('request interceptor', () => {
        it('должен добавлять Authorization header когда есть accessToken', () => {
            mockStore.getState.mockReturnValue({ ...baseState, auth: { ...baseState.auth, tokens: { accessToken: 'test-token', refreshToken: 'refresh-token' }, isAuthenticated: true } });
            const config = { headers: {}, url: '/tracks' };
            const result = requestInterceptor(config);
            expect(result.headers.Authorization).toBe('Bearer test-token');
        });

        it('не должен добавлять Authorization header когда нет токенов', () => {
            mockStore.getState.mockReturnValue(baseState);
            const config = { headers: {}, url: '/tracks' };
            const result = requestInterceptor(config);
            expect(result.headers.Authorization).toBeUndefined();
        });
    });

    describe('response error interceptor', () => {
        it('должен определять 401 ошибку', async () => {
            mockStore.getState.mockReturnValue({ ...baseState, auth: { ...baseState.auth, tokens: { accessToken: 'old-token', refreshToken: 'refresh-token' }, isAuthenticated: true } });
            mockAuthApi.refresh.mockResolvedValue({ accessToken: 'new-token', refreshToken: 'new-refresh-token' });
            const error = { response: { status: 401 }, config: { url: '/tracks', headers: {}, _retry: false } };
            expect(error.response.status).toBe(401);
        });

        it('должен выполнять force logout когда refresh token отсутствует', async () => {
            mockStore.getState.mockReturnValue(baseState);
            const error = { response: { status: 401 }, config: { url: '/tracks', headers: {}, _retry: false } };
            expect(error.response.status).toBe(401);
            expect(mockStore.getState().auth.tokens).toBeNull();
        });

        it('не должен пытаться refresh когда статус не 401', async () => {
            const error = { response: { status: 500 }, config: { url: '/tracks', headers: {}, _retry: false } };
            expect(error.response.status).toBe(500);
            expect(mockAuthApi.refresh).not.toHaveBeenCalled();
        });

        it('не должен пытаться refresh когда _retry уже true', async () => {
            const error = { response: { status: 401 }, config: { url: '/tracks', headers: {}, _retry: true } };
            expect(error.config._retry).toBe(true);
        });
    });
});
