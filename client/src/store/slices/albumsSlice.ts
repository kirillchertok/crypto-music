/* eslint-disable @typescript-eslint/no-explicit-any */
import type { PayloadAction } from '@reduxjs/toolkit';
import { createAsyncThunk,createSlice } from '@reduxjs/toolkit';

import { albumsApi } from '../../api/albums';
import type { Album,AlbumsState } from '../../types/album';

const initialState: AlbumsState = {
  ids: [],
  entities: {},
  currentAlbum: null,
  pagination: null,
  isLoading: false,
  error: null,
};

export const fetchAlbums = createAsyncThunk(
  'albums/fetchAlbums',
  async (params?: Record<string, unknown>) => {
    const response = await albumsApi.getAll(params);
    return response;
  },
);

export const fetchAlbum = createAsyncThunk(
  'albums/fetchAlbum',
  async (id: string) => {
    const album = await albumsApi.getOne(id);
    return album;
  },
);

export const createAlbum = createAsyncThunk(
  'albums/createAlbum',
  async (formData: FormData) => {
    const result = await albumsApi.createAlbum(formData);
    return result;
  },
);

const albumsSlice = createSlice({
  name: 'albums',
  initialState,
  reducers: {
    clearAlbums: (state) => {
      state.ids = [];
      state.entities = {};
      state.currentAlbum = null;
      state.pagination = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAlbums.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchAlbums.fulfilled, (state, action) => {
        const { albums, pagination } = action.payload;

        state.ids = albums.map((album: Album) => album.id);
        albums.forEach((album: Album) => {
          state.entities[album.id] = album;
        });

        state.pagination = pagination;
        state.isLoading = false;
      })
      .addCase(fetchAlbums.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'Ошибка загрузки альбомов';
      })
      .addCase(fetchAlbum.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchAlbum.fulfilled, (state, action: PayloadAction<Album>) => {
        const album = action.payload;
        state.currentAlbum = album;

        if (!state.entities[album.id]) {
          state.ids.push(album.id);
        }
        state.entities[album.id] = album;
        state.isLoading = false;
      })
      .addCase(fetchAlbum.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'Ошибка загрузки альбома';
      })
      .addCase(createAlbum.fulfilled, (state, action: PayloadAction<any>) => {
        const album = action.payload.album;
        if (album) {
          state.ids.unshift(album.id);
          state.entities[album.id] = album;
        }
      });
  },
});

export const { clearAlbums } = albumsSlice.actions;
export default albumsSlice.reducer;
