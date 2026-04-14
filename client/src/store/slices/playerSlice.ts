import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';

import type { PlayerState } from '../../types/player';
import type { Track } from '../../types/track';

const initialState: PlayerState = {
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
};

const playerSlice = createSlice({
  name: 'player',
  initialState,
  reducers: {
    play: (state, action: PayloadAction<{ track: Track; queue?: Track[] }>) => {
      const { track, queue } = action.payload;

      state.currentTrack = track;
      state.isPlaying = true;

      if (queue && queue.length > 0) {
        state.queue = queue;
        state.queueIndex = queue.findIndex((t) => t.id === track.id);
      } else if (state.queue.length === 0) {
        state.queue = [track];
        state.queueIndex = 0;
      }
    },

    pause: (state) => {
      state.isPlaying = false;
    },

    resume: (state) => {
      state.isPlaying = true;
    },

    stop: (state) => {
      state.isPlaying = false;
      state.currentTrack = null;
      state.listeningId = null;
      state.currentTime = 0;
      state.duration = 0;
    },

    next: (state) => {
      if (state.queue.length === 0) return;

      if (state.repeat === 'one') {
        // Повторяем текущий трек — просто сбрасываем время
        state.currentTime = 0;
        return;
      }

      let nextIndex: number;

      if (state.shuffle) {
        nextIndex = Math.floor(Math.random() * state.queue.length);
      } else {
        nextIndex = state.queueIndex + 1;

        if (nextIndex >= state.queue.length) {
          if (state.repeat === 'all') {
            nextIndex = 0;
          } else {
            state.isPlaying = false;
            return;
          }
        }
      }

      state.queueIndex = nextIndex;
      state.currentTrack = state.queue[nextIndex] ?? null;
      state.currentTime = 0;
    },

    prev: (state) => {
      if (state.queue.length === 0) return;

      // Если прошло больше 3 секунд — начинаем трек заново
      if (state.currentTime > 3) {
        state.currentTime = 0;
        return;
      }

      let prevIndex = state.queueIndex - 1;

      if (prevIndex < 0) {
        if (state.repeat === 'all') {
          prevIndex = state.queue.length - 1;
        } else {
          state.currentTime = 0;
          return;
        }
      }

      state.queueIndex = prevIndex;
      state.currentTrack = state.queue[prevIndex] ?? null;
      state.currentTime = 0;
    },

    toggleShuffle: (state) => {
      state.shuffle = !state.shuffle;
    },

    toggleRepeat: (state) => {
      const modes: Array<'none' | 'all' | 'one'> = ['none', 'all', 'one'];
      const currentIndex = modes.indexOf(state.repeat);
      state.repeat = modes[(currentIndex + 1) % modes.length];
    },

    setVolume: (state, action: PayloadAction<number>) => {
      state.volume = Math.max(0, Math.min(1, action.payload));
    },

    setTime: (state, action: PayloadAction<{ currentTime: number; duration?: number }>) => {
      state.currentTime = action.payload.currentTime;
      if (action.payload.duration !== undefined) {
        state.duration = action.payload.duration;
      }
    },

    setListeningId: (state, action: PayloadAction<string | null>) => {
      state.listeningId = action.payload;
    },

    addToQueue: (state, action: PayloadAction<Track>) => {
      state.queue.push(action.payload);
    },

    removeFromQueue: (state, action: PayloadAction<number>) => {
      const index = action.payload;
      state.queue.splice(index, 1);

      if (index < state.queueIndex) {
        state.queueIndex -= 1;
      } else if (index === state.queueIndex) {
        state.currentTrack = state.queue[state.queueIndex] ?? null;
      }
    },

    clearQueue: (state) => {
      state.queue = [];
      state.queueIndex = -1;
    },
  },
});

export const {
  play,
  pause,
  resume,
  stop,
  next,
  prev,
  toggleShuffle,
  toggleRepeat,
  setVolume,
  setTime,
  setListeningId,
  addToQueue,
  removeFromQueue,
  clearQueue,
} = playerSlice.actions;

export default playerSlice.reducer;
