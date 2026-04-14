import type { PayloadAction } from '@reduxjs/toolkit';
import { createAsyncThunk,createSlice } from '@reduxjs/toolkit';

import { playlistsApi } from '../../api/playlists';
import type { Playlist,PlaylistsState } from '../../types/playlist';

const initialState: PlaylistsState = {
  ids: [],
  entities: {},
  currentPlaylist: null,
  isLoading: false,
  error: null,
};

export const fetchMyPlaylists = createAsyncThunk(
  'playlists/fetchMyPlaylists',
  async () => {
    const response = await playlistsApi.getMyPlaylists();
    return response;
  },
);

export const fetchPlaylist = createAsyncThunk(
  'playlists/fetchPlaylist',
  async (id: string) => {
    const playlist = await playlistsApi.getOne(id);
    return playlist;
  },
);

export const createPlaylist = createAsyncThunk(
  'playlists/createPlaylist',
  async (formData: FormData) => {
    const playlist = await playlistsApi.create(formData);
    return playlist;
  },
);

export const addTrackToPlaylist = createAsyncThunk(
  'playlists/addTrackToPlaylist',
  async ({ playlistId, trackId }: { playlistId: string; trackId: string }) => {
    await playlistsApi.addTrack(playlistId, trackId);
    return { playlistId, trackId };
  },
);

export const removeTrackFromPlaylist = createAsyncThunk(
  'playlists/removeTrackFromPlaylist',
  async ({ playlistId, trackId }: { playlistId: string; trackId: string }) => {
    await playlistsApi.removeTrack(playlistId, trackId);
    return { playlistId, trackId };
  },
);

const playlistsSlice = createSlice({
  name: 'playlists',
  initialState,
  reducers: {
    clearPlaylists: (state) => {
      state.ids = [];
      state.entities = {};
      state.currentPlaylist = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchMyPlaylists
      .addCase(fetchMyPlaylists.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchMyPlaylists.fulfilled, (state, action) => {
        const { own, favorites } = action.payload;
        const allPlaylists = [...own, ...favorites];

        allPlaylists.forEach((playlist) => {
          if (!state.entities[playlist.id]) {
            state.ids.push(playlist.id);
          }
          state.entities[playlist.id] = playlist;
        });

        state.isLoading = false;
      })
      .addCase(fetchMyPlaylists.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'Ошибка загрузки плейлистов';
      })
      // fetchPlaylist
      .addCase(fetchPlaylist.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchPlaylist.fulfilled, (state, action: PayloadAction<Playlist>) => {
        const playlist = action.payload;
        state.currentPlaylist = playlist;

        if (!state.entities[playlist.id]) {
          state.ids.push(playlist.id);
        }
        state.entities[playlist.id] = playlist;
        state.isLoading = false;
      })
      .addCase(fetchPlaylist.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'Ошибка загрузки плейлиста';
      })
      // createPlaylist
      .addCase(createPlaylist.fulfilled, (state, action: PayloadAction<Playlist>) => {
        const playlist = action.payload;
        state.ids.unshift(playlist.id);
        state.entities[playlist.id] = playlist;
      })
      // addTrackToPlaylist
      .addCase(
        addTrackToPlaylist.fulfilled,
        (state, action: PayloadAction<{ playlistId: string; trackId: string }>) => {
          const { playlistId } = action.payload;
          if (state.entities[playlistId]) {
            // Перезагрузим плейлист при следующей возможности
            state.currentPlaylist = null;
          }
        },
      )
      // removeTrackFromPlaylist
      .addCase(
        removeTrackFromPlaylist.fulfilled,
        (state, action: PayloadAction<{ playlistId: string; trackId: string }>) => {
          const { playlistId, trackId } = action.payload;
          // Удаляем трек из текущего плейлиста
          if (state.currentPlaylist && state.currentPlaylist.id === playlistId) {
            state.currentPlaylist.tracks = state.currentPlaylist.tracks?.filter(
              pt => pt.track.id !== trackId
            );
          }
          // Удаляем из entities если есть
          if (state.entities[playlistId] && state.entities[playlistId].tracks) {
            state.entities[playlistId].tracks = state.entities[playlistId].tracks?.filter(
              pt => pt.track.id !== trackId
            );
          }
        },
      );
  },
});

export const { clearPlaylists } = playlistsSlice.actions;
export default playlistsSlice.reducer;
