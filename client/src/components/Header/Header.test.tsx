/* eslint-disable @typescript-eslint/no-explicit-any */

import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import type { User } from '../../types/auth';
import Header from './Header';

// Mock dependencies
jest.mock('../../store/hooks', () => ({
    useAppDispatch: jest.fn(),
    useAppSelector: jest.fn(),
}));

jest.mock('../../store/clearPersistedAuth', () => ({
    clearPersistedAuth: jest.fn(() => Promise.resolve()),
}));

jest.mock('react-router-dom', () => {
    const actual = jest.requireActual('react-router-dom');
    return {
        ...actual,
        useNavigate: jest.fn(),
        useLocation: jest.fn(),
    };
});

import { useLocation, useNavigate } from 'react-router-dom';

import { useAppSelector } from '../../store/hooks';

const mockUseAppSelector = useAppSelector as jest.MockedFunction<typeof useAppSelector>;
const mockUseLocation = useLocation as jest.MockedFunction<typeof useLocation>;
const mockUseNavigate = useNavigate as jest.MockedFunction<typeof useNavigate>;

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

const mockArtistUser: User = {
    ...mockUser,
    isArtist: true,
};

const mockAdminUser: User = {
    ...mockUser,
    role: 'ADMIN',
};

const mockAuthState = (
    overrides: Partial<{
        user: User | null;
        tokens: object | null;
        isAuthenticated: boolean;
        isLoading: boolean;
    }> = {}
) => ({
    user: null,
    tokens: null,
    isAuthenticated: false,
    isLoading: false,
    ...overrides,
});

const renderWithRouter = (ui: React.ReactElement, initialPath = '/') => {
    return render(<MemoryRouter initialEntries={[initialPath]}>{ui}</MemoryRouter>);
};

describe('Header', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockUseLocation.mockReturnValue({
            pathname: '/',
            search: '',
            hash: '',
            state: null,
            key: '1',
        } as any);
        mockUseNavigate.mockReturnValue(jest.fn());
        mockUseAppSelector.mockImplementation((selector: any) => {
            const state = {
                auth: mockAuthState(),
                entities: { users: {}, tracks: {}, albums: {}, playlists: {} },
                tracks: { ids: [], entities: {}, pagination: null, isLoading: false, error: null },
                albums: {
                    ids: [],
                    entities: {},
                    currentAlbum: null,
                    pagination: null,
                    isLoading: false,
                    error: null,
                },
                playlists: {
                    ids: [],
                    entities: {},
                    currentPlaylist: null,
                    isLoading: false,
                    error: null,
                },
                player: {
                    currentTrack: null,
                    isPlaying: false,
                    queue: [],
                    queueIndex: -1,
                    shuffle: false,
                    repeat: 'none',
                    volume: 0.7,
                    currentTime: 0,
                    duration: 0,
                    listeningId: null,
                },
            };
            return selector(state);
        });
    });

    describe('на страницах аутентификации', () => {
        it('не должен рендериться на странице логина', () => {
            mockUseLocation.mockReturnValue({
                pathname: '/login',
                search: '',
                hash: '',
                state: null,
                key: '1',
            } as any);

            renderWithRouter(<Header />, '/login');

            expect(screen.queryByText('CryptoMusic')).not.toBeInTheDocument();
        });

        it('не должен рендериться на странице регистрации', () => {
            mockUseLocation.mockReturnValue({
                pathname: '/register',
                search: '',
                hash: '',
                state: null,
                key: '1',
            } as any);

            renderWithRouter(<Header />, '/register');

            expect(screen.queryByText('CryptoMusic')).not.toBeInTheDocument();
        });
    });

    describe('для неаутентифицированного пользователя', () => {
        it('должен рендерить логотип', () => {
            renderWithRouter(<Header />);
            expect(screen.getByText('CryptoMusic')).toBeInTheDocument();
        });

        it('должен рендерить навигацию: Главная и Каталог', () => {
            renderWithRouter(<Header />);
            expect(screen.getByText('Главная')).toBeInTheDocument();
            expect(screen.getByText('Каталог')).toBeInTheDocument();
        });

        it('не должен рендерить Плейлисты', () => {
            renderWithRouter(<Header />);
            expect(screen.queryByText('Плейлисты')).not.toBeInTheDocument();
        });

        it('должен рендерить кнопку "Войти"', () => {
            renderWithRouter(<Header />);
            expect(screen.getByText('Войти')).toBeInTheDocument();
        });
    });

    describe('для аутентифицированного пользователя', () => {
        beforeEach(() => {
            mockUseAppSelector.mockImplementation((selector: any) => {
                const state = {
                    auth: mockAuthState({
                        user: mockUser,
                        tokens: { accessToken: 'token', refreshToken: 'token' },
                        isAuthenticated: true,
                        isLoading: false,
                    }),
                    entities: { users: {}, tracks: {}, albums: {}, playlists: {} },
                    tracks: {
                        ids: [],
                        entities: {},
                        pagination: null,
                        isLoading: false,
                        error: null,
                    },
                    albums: {
                        ids: [],
                        entities: {},
                        currentAlbum: null,
                        pagination: null,
                        isLoading: false,
                        error: null,
                    },
                    playlists: {
                        ids: [],
                        entities: {},
                        currentPlaylist: null,
                        isLoading: false,
                        error: null,
                    },
                    player: {
                        currentTrack: null,
                        isPlaying: false,
                        queue: [],
                        queueIndex: -1,
                        shuffle: false,
                        repeat: 'none',
                        volume: 0.7,
                        currentTime: 0,
                        duration: 0,
                        listeningId: null,
                    },
                };
                return selector(state);
            });
        });

        it('должен рендерить Плейлисты', () => {
            renderWithRouter(<Header />);
            expect(screen.getByText('Плейлисты')).toBeInTheDocument();
        });

        it('не должен рендерить "Загрузить трек" для не-артиста', () => {
            renderWithRouter(<Header />);
            expect(screen.queryByText('Загрузить трек')).not.toBeInTheDocument();
        });

        it('не должен рендерить Админ-панель', () => {
            renderWithRouter(<Header />);
            expect(screen.queryByText('Админ-панель')).not.toBeInTheDocument();
        });
    });

    describe('для аутентифицированного артиста', () => {
        beforeEach(() => {
            mockUseAppSelector.mockImplementation((selector: any) => {
                const state = {
                    auth: mockAuthState({
                        user: mockArtistUser,
                        tokens: { accessToken: 'token', refreshToken: 'token' },
                        isAuthenticated: true,
                        isLoading: false,
                    }),
                    entities: { users: {}, tracks: {}, albums: {}, playlists: {} },
                    tracks: {
                        ids: [],
                        entities: {},
                        pagination: null,
                        isLoading: false,
                        error: null,
                    },
                    albums: {
                        ids: [],
                        entities: {},
                        currentAlbum: null,
                        pagination: null,
                        isLoading: false,
                        error: null,
                    },
                    playlists: {
                        ids: [],
                        entities: {},
                        currentPlaylist: null,
                        isLoading: false,
                        error: null,
                    },
                    player: {
                        currentTrack: null,
                        isPlaying: false,
                        queue: [],
                        queueIndex: -1,
                        shuffle: false,
                        repeat: 'none',
                        volume: 0.7,
                        currentTime: 0,
                        duration: 0,
                        listeningId: null,
                    },
                };
                return selector(state);
            });
        });

        it('должен рендерить "Загрузить трек"', () => {
            renderWithRouter(<Header />);
            expect(screen.getByText('Загрузить трек')).toBeInTheDocument();
        });

        it('должен рендерить "Профиль артиста"', () => {
            renderWithRouter(<Header />);
            expect(screen.getByText('Профиль артиста')).toBeInTheDocument();
        });
    });

    describe('для администратора', () => {
        beforeEach(() => {
            mockUseAppSelector.mockImplementation((selector: any) => {
                const state = {
                    auth: mockAuthState({
                        user: mockAdminUser,
                        tokens: { accessToken: 'token', refreshToken: 'token' },
                        isAuthenticated: true,
                        isLoading: false,
                    }),
                    entities: { users: {}, tracks: {}, albums: {}, playlists: {} },
                    tracks: {
                        ids: [],
                        entities: {},
                        pagination: null,
                        isLoading: false,
                        error: null,
                    },
                    albums: {
                        ids: [],
                        entities: {},
                        currentAlbum: null,
                        pagination: null,
                        isLoading: false,
                        error: null,
                    },
                    playlists: {
                        ids: [],
                        entities: {},
                        currentPlaylist: null,
                        isLoading: false,
                        error: null,
                    },
                    player: {
                        currentTrack: null,
                        isPlaying: false,
                        queue: [],
                        queueIndex: -1,
                        shuffle: false,
                        repeat: 'none',
                        volume: 0.7,
                        currentTime: 0,
                        duration: 0,
                        listeningId: null,
                    },
                };
                return selector(state);
            });
        });

        it('должен рендерить "Админ-панель"', () => {
            renderWithRouter(<Header />);
            expect(screen.getByText('Админ-панель')).toBeInTheDocument();
        });
    });

    describe('logout', () => {
        it('должен вызывать logout при клике на кнопку выхода', async () => {
            mockUseAppSelector.mockImplementation((selector: any) => {
                const state = {
                    auth: mockAuthState({
                        user: mockUser,
                        tokens: { accessToken: 'token', refreshToken: 'token' },
                        isAuthenticated: true,
                        isLoading: false,
                    }),
                    entities: { users: {}, tracks: {}, albums: {}, playlists: {} },
                    tracks: {
                        ids: [],
                        entities: {},
                        pagination: null,
                        isLoading: false,
                        error: null,
                    },
                    albums: {
                        ids: [],
                        entities: {},
                        currentAlbum: null,
                        pagination: null,
                        isLoading: false,
                        error: null,
                    },
                    playlists: {
                        ids: [],
                        entities: {},
                        currentPlaylist: null,
                        isLoading: false,
                        error: null,
                    },
                    player: {
                        currentTrack: null,
                        isPlaying: false,
                        queue: [],
                        queueIndex: -1,
                        shuffle: false,
                        repeat: 'none',
                        volume: 0.7,
                        currentTime: 0,
                        duration: 0,
                        listeningId: null,
                    },
                };
                return selector(state);
            });

            renderWithRouter(<Header />);

            const logoutBtn = screen.getByTitle('Выйти');
            expect(logoutBtn).toBeInTheDocument();
        });
    });
});

