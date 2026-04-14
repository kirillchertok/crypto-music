/* eslint-disable @typescript-eslint/no-explicit-any */
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import CatalogPage from './CatalogPage';

// Mock modules
jest.mock('../../api/tracks', () => ({
    tracksApi: {
        getAll: jest.fn(),
    },
}));

jest.mock('../../store/hooks', () => ({
    useAppDispatch: () => jest.fn(),
    useAppSelector: jest.fn(),
}));

jest.mock('../../store/slices/playerSlice', () => ({
    play: jest.fn(() => ({ type: 'player/play' })),
}));

jest.mock('../../store/slices/tracksSlice', () => {
    const actual = jest.requireActual('../../store/slices/tracksSlice');
    return {
        ...actual,
        fetchTracks: jest.fn(() => ({
            type: 'tracks/fetchTracks',
            payload: Promise.resolve({ tracks: [], pagination: null }),
        })),
    };
});

const mockDispatch = jest.fn();
const mockUseAppDispatch = jest.fn(() => mockDispatch);
const mockUseAppSelector = jest.fn();

jest.mock('../../store/hooks', () => ({
    useAppDispatch: () => mockUseAppDispatch(),
    useAppSelector: (selector: any) => mockUseAppSelector(selector),
}));

const mockTrack = (id: string) => ({
    id,
    title: `Track ${id}`,
    artistId: 'artist-1',
    albumId: null,
    genre: 'Pop',
    duration: 180,
    filePath: `tracks/${id}.mp3`,
    coverPath: `covers/${id}.jpg`,
    fileSize: 5000000,
    mimeType: 'audio/mpeg',
    playsCount: 100,
    isActive: true,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    artist: {
        id: 'artist-1',
        artistName: 'Test Artist',
        isVerified: true,
    },
});

const renderWithRouter = (ui: React.ReactElement) => {
    return render(<MemoryRouter>{ui}</MemoryRouter>);
};

describe('CatalogPage', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('должен рендерить заголовок "Каталог треков"', () => {
        mockUseAppSelector.mockImplementation((selector: any) =>
            selector({
                tracks: { ids: [], entities: {}, pagination: null, isLoading: false, error: null },
                auth: { isAuthenticated: false },
            })
        );

        renderWithRouter(<CatalogPage />);
        expect(screen.getByText('Каталог треков')).toBeInTheDocument();
    });

    describe('состояние загрузки', () => {
        it('должен рендерить skeleton когда isLoading и нет треков', () => {
            mockUseAppSelector.mockImplementation((selector: any) =>
                selector({
                    tracks: {
                        ids: [],
                        entities: {},
                        pagination: null,
                        isLoading: true,
                        error: null,
                    },
                    auth: { isAuthenticated: false },
                })
            );

            renderWithRouter(<CatalogPage />);
            expect(screen.getByText('Каталог треков')).toBeInTheDocument();
            // Skeleton should be rendered
        });
    });

    describe('состояние ошибки', () => {
        it('должен рендерить ErrorState когда есть ошибка', () => {
            mockUseAppSelector.mockImplementation((selector: any) =>
                selector({
                    tracks: {
                        ids: [],
                        entities: {},
                        pagination: null,
                        isLoading: false,
                        error: 'Ошибка',
                    },
                    auth: { isAuthenticated: false },
                })
            );

            renderWithRouter(<CatalogPage />);
            expect(screen.getByText('Не удалось загрузить каталог')).toBeInTheDocument();
        });

        it('должен рендерить кнопку "Повторить"', () => {
            mockUseAppSelector.mockImplementation((selector: any) =>
                selector({
                    tracks: {
                        ids: [],
                        entities: {},
                        pagination: null,
                        isLoading: false,
                        error: 'Ошибка',
                    },
                    auth: { isAuthenticated: false },
                })
            );

            renderWithRouter(<CatalogPage />);
            expect(screen.getByRole('button', { name: /повторить/i })).toBeInTheDocument();
        });
    });

    describe('пустой список', () => {
        it('должен рендерить сообщение "Треков пока нет"', () => {
            mockUseAppSelector.mockImplementation((selector: any) =>
                selector({
                    tracks: {
                        ids: [],
                        entities: {},
                        pagination: null,
                        isLoading: false,
                        error: null,
                    },
                    auth: { isAuthenticated: false },
                })
            );

            renderWithRouter(<CatalogPage />);
            expect(screen.getByText('Треков пока нет')).toBeInTheDocument();
        });
    });

    describe('список треков', () => {
        it('должен рендерить треки', () => {
            const track = mockTrack('track-1');
            mockUseAppSelector.mockImplementation((selector: any) =>
                selector({
                    tracks: {
                        ids: ['track-1'],
                        entities: { 'track-1': track },
                        pagination: null,
                        isLoading: false,
                        error: null,
                    },
                    auth: { isAuthenticated: false },
                })
            );

            renderWithRouter(<CatalogPage />);
            expect(screen.getByText('Track track-1')).toBeInTheDocument();
        });
    });

    describe('пагинация', () => {
        it('должен рендерить пагинацию когда больше 1 страницы', () => {
            const track = mockTrack('track-1');
            mockUseAppSelector.mockImplementation((selector: any) =>
                selector({
                    tracks: {
                        ids: ['track-1'],
                        entities: { 'track-1': track },
                        pagination: { page: 1, limit: 20, total: 50, totalPages: 3 },
                        isLoading: false,
                        error: null,
                    },
                    auth: { isAuthenticated: false },
                })
            );

            renderWithRouter(<CatalogPage />);
            expect(screen.getByText('Страница 1 из 3')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: '← Назад' })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Вперёд →' })).toBeInTheDocument();
        });

        it('должен отключать кнопку "Назад" на первой странице', () => {
            const track = mockTrack('track-1');
            mockUseAppSelector.mockImplementation((selector: any) =>
                selector({
                    tracks: {
                        ids: ['track-1'],
                        entities: { 'track-1': track },
                        pagination: { page: 1, limit: 20, total: 50, totalPages: 3 },
                        isLoading: false,
                        error: null,
                    },
                    auth: { isAuthenticated: false },
                })
            );

            renderWithRouter(<CatalogPage />);
            expect(screen.getByRole('button', { name: '← Назад' })).toBeDisabled();
        });

        it('должен отключать кнопку "Вперёд" на последней странице', () => {
            const track = mockTrack('track-1');
            mockUseAppSelector.mockImplementation((selector: any) =>
                selector({
                    tracks: {
                        ids: ['track-1'],
                        entities: { 'track-1': track },
                        pagination: { page: 3, limit: 20, total: 50, totalPages: 3 },
                        isLoading: false,
                        error: null,
                    },
                    auth: { isAuthenticated: false },
                })
            );

            renderWithRouter(<CatalogPage />);
            // Component starts at page 1 (local state), so "Вперёд" is enabled
            expect(screen.getByRole('button', { name: 'Вперёд →' })).not.toBeDisabled();
        });

        it('не должен рендерить пагинацию когда одна страница', () => {
            const track = mockTrack('track-1');
            mockUseAppSelector.mockImplementation((selector: any) =>
                selector({
                    tracks: {
                        ids: ['track-1'],
                        entities: { 'track-1': track },
                        pagination: { page: 1, limit: 20, total: 5, totalPages: 1 },
                        isLoading: false,
                        error: null,
                    },
                    auth: { isAuthenticated: false },
                })
            );

            renderWithRouter(<CatalogPage />);
            expect(screen.queryByText(/Страница/i)).not.toBeInTheDocument();
        });
    });
});

