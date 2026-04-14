import type { PlayerState } from '../../types/player';
import type { Track } from '../../types/track';
import reducer, {
  addToQueue,
  clearQueue,
  next,
  pause,
  play,
  prev,
  removeFromQueue,
  resume,
  setListeningId,
  setTime,
  setVolume,
  stop,
  toggleRepeat,
  toggleShuffle,
} from './playerSlice';

describe('playerSlice', () => {
  const mockTrack1: Track = {
    id: 'track-1',
    title: 'Track 1',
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
      artistName: 'Artist 1',
      isVerified: true,
    },
  };

  const mockTrack2: Track = {
    id: 'track-2',
    title: 'Track 2',
    artistId: 'artist-2',
    albumId: null,
    genre: 'Rock',
    duration: 200,
    filePath: 'tracks/track-2.mp3',
    coverPath: 'covers/track-2.jpg',
    fileSize: 6000000,
    mimeType: 'audio/mpeg',
    playsCount: 200,
    isActive: true,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    artist: {
      id: 'artist-2',
      artistName: 'Artist 2',
      isVerified: false,
    },
  };

  const mockTrack3: Track = {
    id: 'track-3',
    title: 'Track 3',
    artistId: 'artist-3',
    albumId: null,
    genre: 'Jazz',
    duration: 220,
    filePath: 'tracks/track-3.mp3',
    coverPath: 'covers/track-3.jpg',
    fileSize: 7000000,
    mimeType: 'audio/mpeg',
    playsCount: 300,
    isActive: true,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    artist: {
      id: 'artist-3',
      artistName: 'Artist 3',
      isVerified: true,
    },
  };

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

  describe('initial state', () => {
    it('должен возвращать начальное состояние при undefined state', () => {
      expect(reducer(undefined, { type: 'unknown' })).toEqual(initialState);
    });
  });

  describe('play', () => {
    it('должен устанавливать текущий трек и isPlaying в true', () => {
      const state = reducer(initialState, play({ track: mockTrack1 }));

      expect(state.currentTrack).toEqual(mockTrack1);
      expect(state.isPlaying).toBe(true);
    });

    it('должен устанавливать очередь когда передана queue', () => {
      const queue = [mockTrack1, mockTrack2, mockTrack3];
      const state = reducer(initialState, play({ track: mockTrack2, queue }));

      expect(state.currentTrack).toEqual(mockTrack2);
      expect(state.queue).toEqual(queue);
      expect(state.queueIndex).toBe(1);
    });

    it('должен создавать очередь из одного трека если queue не передана', () => {
      const state = reducer(initialState, play({ track: mockTrack1 }));

      expect(state.queue).toEqual([mockTrack1]);
      expect(state.queueIndex).toBe(0);
    });
  });

  describe('pause', () => {
    it('должен устанавливать isPlaying в false', () => {
      const playingState: PlayerState = { ...initialState, isPlaying: true };
      const state = reducer(playingState, pause());

      expect(state.isPlaying).toBe(false);
    });
  });

  describe('resume', () => {
    it('должен устанавливать isPlaying в true', () => {
      const pausedState: PlayerState = { ...initialState, isPlaying: false };
      const state = reducer(pausedState, resume());

      expect(state.isPlaying).toBe(true);
    });
  });

  describe('stop', () => {
    it('должен сбрасывать все связанные с воспроизведением поля', () => {
      const activeState: PlayerState = {
        currentTrack: mockTrack1,
        isPlaying: true,
        queue: [mockTrack1, mockTrack2],
        queueIndex: 0,
        shuffle: false,
        repeat: 'none',
        volume: 0.5,
        currentTime: 60,
        duration: 180,
        listeningId: 'listening-123',
      };

      const state = reducer(activeState, stop());

      expect(state.currentTrack).toBeNull();
      expect(state.isPlaying).toBe(false);
      expect(state.listeningId).toBeNull();
      expect(state.currentTime).toBe(0);
      expect(state.duration).toBe(0);
      // Очередь сохраняется
      expect(state.queue).toEqual([mockTrack1, mockTrack2]);
    });
  });

  describe('next', () => {
    it('должен переключать на следующий трек в очереди', () => {
      const state: PlayerState = {
        ...initialState,
        queue: [mockTrack1, mockTrack2, mockTrack3],
        queueIndex: 0,
        currentTrack: mockTrack1,
        isPlaying: true,
        currentTime: 60,
      };

      const result = reducer(state, next());

      expect(result.currentTrack).toEqual(mockTrack2);
      expect(result.queueIndex).toBe(1);
      expect(result.currentTime).toBe(0);
    });

    it('должен устанавливать isPlaying в false когда очередь закончилась (repeat: none)', () => {
      const state: PlayerState = {
        ...initialState,
        queue: [mockTrack1],
        queueIndex: 0,
        currentTrack: mockTrack1,
        repeat: 'none',
      };

      const result = reducer(state, next());

      expect(result.isPlaying).toBe(false);
    });

    it('должен переходить к началу очереди когда repeat: all', () => {
      const state: PlayerState = {
        ...initialState,
        queue: [mockTrack1, mockTrack2],
        queueIndex: 1,
        currentTrack: mockTrack2,
        repeat: 'all',
      };

      const result = reducer(state, next());

      expect(result.currentTrack).toEqual(mockTrack1);
      expect(result.queueIndex).toBe(0);
    });

    it('должен сбрасывать время когда repeat: one', () => {
      const state: PlayerState = {
        ...initialState,
        queue: [mockTrack1],
        queueIndex: 0,
        currentTrack: mockTrack1,
        repeat: 'one',
        currentTime: 90,
      };

      const result = reducer(state, next());

      expect(result.currentTrack).toEqual(mockTrack1);
      expect(result.currentTime).toBe(0);
    });

    it('должен выбирать случайный трек когда shuffle: true', () => {
      const state: PlayerState = {
        ...initialState,
        queue: [mockTrack1, mockTrack2, mockTrack3],
        queueIndex: 0,
        currentTrack: mockTrack1,
        shuffle: true,
      };

      const result = reducer(state, next());

      expect(result.currentTrack).toBeTruthy();
      expect(state.queue.map(t => t.id)).toContain(result.currentTrack!.id);
    });

    it('не должен ничего делать когда очередь пуста', () => {
      const state = reducer(initialState, next());
      expect(state.currentTrack).toBeNull();
    });
  });

  describe('prev', () => {
    it('должен сбрасывать время трека если прошло больше 3 секунд', () => {
      const state: PlayerState = {
        ...initialState,
        queue: [mockTrack1, mockTrack2],
        queueIndex: 1,
        currentTrack: mockTrack2,
        currentTime: 5,
      };

      const result = reducer(state, prev());

      expect(result.currentTrack).toEqual(mockTrack2);
      expect(result.currentTime).toBe(0);
    });

    it('должен переключать на предыдущий трек если прошло меньше 3 секунд', () => {
      const state: PlayerState = {
        ...initialState,
        queue: [mockTrack1, mockTrack2, mockTrack3],
        queueIndex: 2,
        currentTrack: mockTrack3,
        currentTime: 2,
      };

      const result = reducer(state, prev());

      expect(result.currentTrack).toEqual(mockTrack2);
      expect(result.queueIndex).toBe(1);
      expect(result.currentTime).toBe(0);
    });

    it('должен переходить к последнему треку когда repeat: all', () => {
      const state: PlayerState = {
        ...initialState,
        queue: [mockTrack1, mockTrack2],
        queueIndex: 0,
        currentTrack: mockTrack1,
        repeat: 'all',
        currentTime: 0,
      };

      const result = reducer(state, prev());

      expect(result.currentTrack).toEqual(mockTrack2);
      expect(result.queueIndex).toBe(1);
    });

    it('не должен переключать трек когда repeat: none и первый трек', () => {
      const state: PlayerState = {
        ...initialState,
        queue: [mockTrack1, mockTrack2],
        queueIndex: 0,
        currentTrack: mockTrack1,
        repeat: 'none',
        currentTime: 0,
      };

      const result = reducer(state, prev());

      expect(result.currentTrack).toEqual(mockTrack1);
    });

    it('не должен ничего делать когда очередь пуста', () => {
      const state = reducer(initialState, prev());
      expect(state.currentTrack).toBeNull();
    });
  });

  describe('toggleShuffle', () => {
    it('должен переключать shuffle с false на true', () => {
      const state = reducer(initialState, toggleShuffle());
      expect(state.shuffle).toBe(true);
    });

    it('должен переключать shuffle с true на false', () => {
      const stateWithShuffle: PlayerState = { ...initialState, shuffle: true };
      const state = reducer(stateWithShuffle, toggleShuffle());
      expect(state.shuffle).toBe(false);
    });
  });

  describe('toggleRepeat', () => {
    it('должен циклически переключать режимы repeat: none -> all -> one -> none', () => {
      let state = reducer(initialState, toggleRepeat());
      expect(state.repeat).toBe('all');

      state = reducer(state, toggleRepeat());
      expect(state.repeat).toBe('one');

      state = reducer(state, toggleRepeat());
      expect(state.repeat).toBe('none');
    });
  });

  describe('setVolume', () => {
    it('должен устанавливать громкость', () => {
      const state = reducer(initialState, setVolume(0.5));
      expect(state.volume).toBe(0.5);
    });

    it('должен ограничивать громкость максимумом 1', () => {
      const state = reducer(initialState, setVolume(1.5));
      expect(state.volume).toBe(1);
    });

    it('должен ограничивать громкость минимумом 0', () => {
      const state = reducer(initialState, setVolume(-0.5));
      expect(state.volume).toBe(0);
    });
  });

  describe('setTime', () => {
    it('должен устанавливать currentTime', () => {
      const state = reducer(initialState, setTime({ currentTime: 45 }));
      expect(state.currentTime).toBe(45);
    });

    it('должен устанавливать duration когда передан', () => {
      const state = reducer(initialState, setTime({ currentTime: 45, duration: 180 }));
      expect(state.currentTime).toBe(45);
      expect(state.duration).toBe(180);
    });

    it('не должен изменять duration когда не передан', () => {
      const stateWithDuration: PlayerState = { ...initialState, duration: 200 };
      const state = reducer(stateWithDuration, setTime({ currentTime: 45 }));
      expect(state.duration).toBe(200);
    });
  });

  describe('setListeningId', () => {
    it('должен устанавливать listeningId', () => {
      const state = reducer(initialState, setListeningId('listening-123'));
      expect(state.listeningId).toBe('listening-123');
    });

    it('должен очищать listeningId', () => {
      const stateWithId: PlayerState = { ...initialState, listeningId: 'listening-123' };
      const state = reducer(stateWithId, setListeningId(null));
      expect(state.listeningId).toBeNull();
    });
  });

  describe('addToQueue', () => {
    it('должен добавлять трек в очередь', () => {
      const state: PlayerState = {
        ...initialState,
        queue: [mockTrack1],
      };

      const result = reducer(state, addToQueue(mockTrack2));

      expect(result.queue).toEqual([mockTrack1, mockTrack2]);
    });
  });

  describe('removeFromQueue', () => {
    it('должен удалять трек из очереди по индексу', () => {
      const state: PlayerState = {
        ...initialState,
        queue: [mockTrack1, mockTrack2, mockTrack3],
        queueIndex: 1,
        currentTrack: mockTrack2,
      };

      const result = reducer(state, removeFromQueue(0));

      expect(result.queue).toEqual([mockTrack2, mockTrack3]);
      expect(result.queueIndex).toBe(0);
    });

    it('должен уменьшать queueIndex когда удалён трек перед текущим', () => {
      const state: PlayerState = {
        ...initialState,
        queue: [mockTrack1, mockTrack2, mockTrack3],
        queueIndex: 2,
        currentTrack: mockTrack3,
      };

      const result = reducer(state, removeFromQueue(0));

      expect(result.queueIndex).toBe(1);
    });

    it('должен обновлять currentTrack когда удалён текущий трек', () => {
      const state: PlayerState = {
        ...initialState,
        queue: [mockTrack1, mockTrack2, mockTrack3],
        queueIndex: 1,
        currentTrack: mockTrack2,
      };

      const result = reducer(state, removeFromQueue(1));

      expect(result.currentTrack).toEqual(mockTrack3);
    });
  });

  describe('clearQueue', () => {
    it('должен очищать очередь', () => {
      const state: PlayerState = {
        ...initialState,
        queue: [mockTrack1, mockTrack2],
        queueIndex: 0,
        currentTrack: mockTrack1,
      };

      const result = reducer(state, clearQueue());

      expect(result.queue).toEqual([]);
      expect(result.queueIndex).toBe(-1);
    });
  });
});
