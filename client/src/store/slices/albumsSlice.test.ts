/* eslint-disable @typescript-eslint/no-explicit-any */
import type { AlbumsState } from '../../types/album';
import reducer, { clearAlbums,createAlbum, fetchAlbum, fetchAlbums } from './albumsSlice';

describe('albumsSlice', () => {
  const mockAlbum = {
    id: 'album-1',
    title: 'Test Album',
    artistId: 'artist-1',
    coverPath: 'covers/album-1.jpg',
    genres: ['Pop'] as string[],
    releaseDate: '2024-01-01',
    createdAt: '2024-01-01T00:00:00Z',
    artist: {
      id: 'artist-1',
      artistName: 'Test Artist',
      isVerified: true,
    },
    tracks: [],
  };

  const initialState: AlbumsState = {
    ids: [],
    entities: {},
    currentAlbum: null,
    pagination: null,
    isLoading: false,
    error: null,
  };

  describe('initial state', () => {
    it('должен возвращать начальное состояние', () => {
      expect(reducer(undefined, { type: 'unknown' })).toEqual(initialState);
    });
  });

  describe('clearAlbums', () => {
    it('должен очищать все данные альбомов', () => {
      const stateWithAlbums: AlbumsState = {
        ids: ['album-1'],
        entities: { 'album-1': mockAlbum } as any,
        currentAlbum: mockAlbum as any,
        pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
        isLoading: false,
        error: null,
      };

      const state = reducer(stateWithAlbums, clearAlbums());

      expect(state.ids).toEqual([]);
      expect(state.entities).toEqual({});
      expect(state.currentAlbum).toBeNull();
      expect(state.pagination).toBeNull();
    });
  });

  describe('fetchAlbums', () => {
    it('должен устанавливать isLoading в true при pending', () => {
      const action = fetchAlbums.pending('requestId', undefined);
      const state = reducer(initialState, action);

      expect(state.isLoading).toBe(true);
      expect(state.error).toBeNull();
    });

    it('должен сохранять альбомы и пагинацию при fulfilled', () => {
      const albums = [mockAlbum];
      const pagination = { page: 1, limit: 20, total: 1, totalPages: 1 };

      const action = fetchAlbums.fulfilled({ albums, pagination }, 'requestId', undefined);
      const state = reducer(initialState, action);

      expect(state.ids).toEqual(['album-1']);
      expect(state.entities['album-1']).toEqual(mockAlbum);
      expect(state.pagination).toEqual(pagination);
      expect(state.isLoading).toBe(false);
    });

    it('должен устанавливать ошибку при rejected', () => {
      const action = fetchAlbums.rejected(new Error('Ошибка загрузки альбомов'), 'requestId', undefined);
      const state = reducer(initialState, action);

      expect(state.isLoading).toBe(false);
      expect(state.error).toBe('Ошибка загрузки альбомов');
    });
  });

  describe('fetchAlbum', () => {
    it('должен устанавливать isLoading в true при pending', () => {
      const action = fetchAlbum.pending('requestId', 'album-1');
      const state = reducer(initialState, action);

      expect(state.isLoading).toBe(true);
    });

    it('должен сохранять альбом и currentAlbum при fulfilled', () => {
      const action = fetchAlbum.fulfilled(mockAlbum as any, 'requestId', 'album-1');
      const state = reducer(initialState, action);

      expect(state.currentAlbum).toEqual(mockAlbum);
      expect(state.ids).toContain('album-1');
      expect(state.entities['album-1']).toEqual(mockAlbum);
      expect(state.isLoading).toBe(false);
    });

    it('должен устанавливать ошибку при rejected', () => {
      const action = fetchAlbum.rejected(new Error('Ошибка загрузки альбома'), 'requestId', 'album-1');
      const state = reducer(initialState, action);

      expect(state.isLoading).toBe(false);
      expect(state.error).toBe('Ошибка загрузки альбома');
    });
  });

  describe('createAlbum', () => {
    it('должен добавлять новый альбом в начало списка', () => {
      const action = createAlbum.fulfilled({ album: mockAlbum, tracks: [] }, 'requestId', new FormData());
      const state = reducer(initialState, action);

      expect(state.ids).toEqual(['album-1']);
      expect(state.entities['album-1']).toEqual(mockAlbum);
    });

    it('не должен падать если album отсутствует в ответе', () => {
      const action = createAlbum.fulfilled({ album: null, tracks: [] }, 'requestId', new FormData());
      const state = reducer(initialState, action);

      expect(state.ids).toEqual([]);
      expect(state.entities).toEqual({});
    });
  });
});
