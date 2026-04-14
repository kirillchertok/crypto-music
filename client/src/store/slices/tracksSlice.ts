import type { PayloadAction } from '@reduxjs/toolkit';
import { createAsyncThunk,createSlice } from '@reduxjs/toolkit';

import { tracksApi, type TracksQueryParams } from '../../api/tracks';
import type { Track,TracksState } from '../../types/track';

const initialState: TracksState = {
  ids: [],
  entities: {},
  pagination: null,
  isLoading: false,
  error: null,
};

export const fetchTracks = createAsyncThunk(
  'tracks/fetchTracks',
  async (params: TracksQueryParams) => {
    const response = await tracksApi.getAll(params);
    return response;
  },
);

export const createTrack = createAsyncThunk(
  'tracks/createTrack',
  async (formData: FormData) => {
    const track = await tracksApi.create(formData);
    return track;
  },
);

export const deleteTrack = createAsyncThunk(
  'tracks/deleteTrack',
  async (id: string) => {
    await tracksApi.delete(id);
    return id;
  },
);

const tracksSlice = createSlice({
  name: 'tracks',
  initialState,
  reducers: {
    clearTracks: (state) => {
      state.ids = [];
      state.entities = {};
      state.pagination = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchTracks
      .addCase(fetchTracks.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchTracks.fulfilled, (state, action) => {
        const { tracks, pagination } = action.payload;

        // Заменяем список треков (для пагинации)
        state.ids = tracks.map((track) => track.id);
        tracks.forEach((track) => {
          state.entities[track.id] = track;
        });

        state.pagination = pagination;
        state.isLoading = false;
      })
      .addCase(fetchTracks.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'Ошибка загрузки треков';
      })
      // createTrack
      .addCase(createTrack.fulfilled, (state, action: PayloadAction<Track>) => {
        const track = action.payload;
        if (!state.entities[track.id]) {
          state.ids.unshift(track.id);
        }
        state.entities[track.id] = track;
      })
      // deleteTrack
      .addCase(deleteTrack.fulfilled, (state, action: PayloadAction<string>) => {
        const id = action.payload;
        state.ids = state.ids.filter((trackId) => trackId !== id);
        delete state.entities[id];
      });
  },
});

export const { clearTracks } = tracksSlice.actions;
export default tracksSlice.reducer;
