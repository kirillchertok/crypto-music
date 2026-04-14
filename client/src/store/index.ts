import { combineReducers,configureStore } from '@reduxjs/toolkit';
import {
  FLUSH,
  PAUSE,
  PERSIST,
  persistReducer,
  persistStore,
  PURGE,
  REGISTER,
  REHYDRATE,
} from 'redux-persist';
import storage from 'redux-persist/lib/storage';

import albumsReducer from './slices/albumsSlice';
import authReducer from './slices/authSlice';
import entitiesReducer from './slices/entitiesSlice';
import playerReducer from './slices/playerSlice';
import playlistsReducer from './slices/playlistsSlice';
import tracksReducer from './slices/tracksSlice';

const persistConfig = {
  key: 'root',
  storage,
  whitelist: ['auth', 'player'],
};

const rootReducer = combineReducers({
  auth: authReducer,
  entities: entitiesReducer,
  tracks: tracksReducer,
  albums: albumsReducer,
  playlists: playlistsReducer,
  player: playerReducer,
});

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
});

export const persistor = persistStore(store);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
