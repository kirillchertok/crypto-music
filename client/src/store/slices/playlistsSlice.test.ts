import type { Playlist,PlaylistsState } from '../../types/playlist';
import reducer, {
  addTrackToPlaylist,
  clearPlaylists,
  createPlaylist,
  fetchMyPlaylists,
  fetchPlaylist,
} from './playlistsSlice';

describe('playlistsSlice', () => {
  const mockPlaylist: Playlist = {
    id: 'playlist-1',
    title: 'Test Playlist',
    userId: 'user-1',
    coverPath: null,
    isDefault: false,
    isPublic: true,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  };

  const initialState: PlaylistsState = {
    ids: [],
    entities: {},
    currentPlaylist: null,
    isLoading: false,
    error: null,
  };

  describe('initial state', () => {
    it('должен возвращать начальное состояние', () => {
      expect(reducer(undefined, { type: 'unknown' })).toEqual(initialState);
    });
  });

  describe('clearPlaylists', () => {
    it('должен очищать все данные плейлистов', () => {
      const stateWithPlaylists: PlaylistsState = {
        ids: ['playlist-1'],
        entities: { 'playlist-1': mockPlaylist },
        currentPlaylist: mockPlaylist,
        isLoading: false,
        error: null,
      };

      const state = reducer(stateWithPlaylists, clearPlaylists());

      expect(state.ids).toEqual([]);
      expect(state.entities).toEqual({});
      expect(state.currentPlaylist).toBeNull();
    });
  });

  describe('fetchMyPlaylists', () => {
    it('должен устанавливать isLoading в true при pending', () => {
      const action = fetchMyPlaylists.pending('requestId', undefined);
      const state = reducer(initialState, action);

      expect(state.isLoading).toBe(true);
      expect(state.error).toBeNull();
    });

    it('должен сохранять плейлисты при fulfilled', () => {
      const ownPlaylists = [mockPlaylist];
      const favPlaylists = [{ ...mockPlaylist, id: 'playlist-fav', title: 'Любимые треки', isDefault: true }];

      const payload = { own: ownPlaylists, favorites: favPlaylists };
      const action = fetchMyPlaylists.fulfilled(payload, 'requestId', undefined);
      const state = reducer(initialState, action);

      expect(state.ids).toContain('playlist-1');
      expect(state.ids).toContain('playlist-fav');
      expect(state.entities['playlist-1']).toEqual(mockPlaylist);
      expect(state.isLoading).toBe(false);
    });

    it('должен устанавливать ошибку при rejected', () => {
      const action = fetchMyPlaylists.rejected(new Error('Ошибка загрузки плейлистов'), 'requestId', undefined);
      const state = reducer(initialState, action);

      expect(state.isLoading).toBe(false);
      expect(state.error).toBe('Ошибка загрузки плейлистов');
    });
  });

  describe('fetchPlaylist', () => {
    it('должен устанавливать isLoading в true при pending', () => {
      const action = fetchPlaylist.pending('requestId', 'playlist-1');
      const state = reducer(initialState, action);

      expect(state.isLoading).toBe(true);
    });

    it('должен сохранять плейлист и currentPlaylist при fulfilled', () => {
      const action = fetchPlaylist.fulfilled(mockPlaylist, 'requestId', 'playlist-1');
      const state = reducer(initialState, action);

      expect(state.currentPlaylist).toEqual(mockPlaylist);
      expect(state.ids).toContain('playlist-1');
      expect(state.entities['playlist-1']).toEqual(mockPlaylist);
      expect(state.isLoading).toBe(false);
    });

    it('должен устанавливать ошибку при rejected', () => {
      const action = fetchPlaylist.rejected(new Error('Ошибка загрузки плейлиста'), 'requestId', 'playlist-1');
      const state = reducer(initialState, action);

      expect(state.isLoading).toBe(false);
      expect(state.error).toBe('Ошибка загрузки плейлиста');
    });
  });

  describe('createPlaylist', () => {
    it('должен добавлять новый плейлист в начало списка', () => {
      const action = createPlaylist.fulfilled(mockPlaylist, 'requestId', new FormData());
      const state = reducer(initialState, action);

      expect(state.ids).toEqual(['playlist-1']);
      expect(state.entities['playlist-1']).toEqual(mockPlaylist);
    });
  });

  describe('addTrackToPlaylist', () => {
    it('должен создавать fulfilled action с правильным payload', () => {
      const action = addTrackToPlaylist.fulfilled({ playlistId: 'playlist-1', trackId: 'track-1' }, 'requestId', { playlistId: 'playlist-1', trackId: 'track-1' });
      
      expect(action.payload).toEqual({ playlistId: 'playlist-1', trackId: 'track-1' });
    });
  });
});
