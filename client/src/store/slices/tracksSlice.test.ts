import type { PaginationResponse,Track, TracksState } from '../../types/track';
import reducer, { clearTracks,createTrack, deleteTrack, fetchTracks } from './tracksSlice';

describe('tracksSlice', () => {
  const mockTrack: Track = {
    id: 'track-1',
    title: 'Test Track',
    artistId: 'artist-1',
    albumId: null,
    genre: 'Pop',
    duration: 180,
    filePath: 'tracks/track-1.mp3',
    coverPath: 'covers/track-1.jpg',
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
  };

  const mockPagination: PaginationResponse = {
    page: 1,
    limit: 20,
    total: 1,
    totalPages: 1,
  };

  const initialState: TracksState = {
    ids: [],
    entities: {},
    pagination: null,
    isLoading: false,
    error: null,
  };

  describe('initial state', () => {
    it('должен возвращать начальное состояние', () => {
      expect(reducer(undefined, { type: 'unknown' })).toEqual(initialState);
    });
  });

  describe('clearTracks', () => {
    it('должен очищать все данные треков', () => {
      const stateWithTracks: TracksState = {
        ids: ['track-1'],
        entities: { 'track-1': mockTrack },
        pagination: mockPagination,
        isLoading: false,
        error: null,
      };

      const state = reducer(stateWithTracks, clearTracks());

      expect(state.ids).toEqual([]);
      expect(state.entities).toEqual({});
      expect(state.pagination).toBeNull();
    });
  });

  describe('fetchTracks', () => {
    it('должен устанавливать isLoading в true при pending', () => {
      const action = fetchTracks.pending('requestId', { page: 1, limit: 20 });
      const state = reducer(initialState, action);

      expect(state.isLoading).toBe(true);
      expect(state.error).toBeNull();
    });

    it('должен сохранять треки и пагинацию при fulfilled', () => {
      const tracks = [mockTrack];
      const action = fetchTracks.fulfilled({ tracks, pagination: mockPagination }, 'requestId', { page: 1, limit: 20 });
      const state = reducer(initialState, action);

      expect(state.ids).toEqual(['track-1']);
      expect(state.entities['track-1']).toEqual(mockTrack);
      expect(state.pagination).toEqual(mockPagination);
      expect(state.isLoading).toBe(false);
    });

    it('должен устанавливать ошибку при rejected', () => {
      const action = fetchTracks.rejected(new Error('Ошибка загрузки треков'), 'requestId', { page: 1, limit: 20 });
      const state = reducer(initialState, action);

      expect(state.isLoading).toBe(false);
      expect(state.error).toBe('Ошибка загрузки треков');
    });
  });

  describe('createTrack', () => {
    it('должен добавлять новый трек в начало списка', () => {
      const existingState: TracksState = {
        ids: ['track-2'],
        entities: {
          'track-2': { ...mockTrack, id: 'track-2', title: 'Track 2' },
        },
        pagination: null,
        isLoading: false,
        error: null,
      };

      const action = createTrack.fulfilled(mockTrack, 'requestId', new FormData());
      const state = reducer(existingState, action);

      expect(state.ids).toEqual(['track-1', 'track-2']);
      expect(state.entities['track-1']).toEqual(mockTrack);
    });

    it('не должен дублировать трек если он уже существует', () => {
      const existingState: TracksState = {
        ids: ['track-1'],
        entities: { 'track-1': mockTrack },
        pagination: null,
        isLoading: false,
        error: null,
      };

      const action = createTrack.fulfilled(mockTrack, 'requestId', new FormData());
      const state = reducer(existingState, action);

      expect(state.ids).toEqual(['track-1']);
    });
  });

  describe('deleteTrack', () => {
    it('должен удалять трек из списка', () => {
      const existingState: TracksState = {
        ids: ['track-1', 'track-2'],
        entities: {
          'track-1': mockTrack,
          'track-2': { ...mockTrack, id: 'track-2', title: 'Track 2' },
        },
        pagination: null,
        isLoading: false,
        error: null,
      };

      const action = deleteTrack.fulfilled('track-1', 'requestId', 'track-1');
      const state = reducer(existingState, action);

      expect(state.ids).toEqual(['track-2']);
      expect(state.entities['track-1']).toBeUndefined();
      expect(state.entities['track-2']).toBeDefined();
    });
  });
});
