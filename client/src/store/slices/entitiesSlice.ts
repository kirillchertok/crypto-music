import { createSlice } from '@reduxjs/toolkit';

export interface EntitiesState {
  users: Record<string, unknown>;
  tracks: Record<string, unknown>;
  albums: Record<string, unknown>;
  playlists: Record<string, unknown>;
}

const initialState: EntitiesState = {
  users: {},
  tracks: {},
  albums: {},
  playlists: {},
};

const entitiesSlice = createSlice({
  name: 'entities',
  initialState,
  reducers: {},
});

export default entitiesSlice.reducer;
