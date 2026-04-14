import type { Track } from './track';

export interface PlayerState {
  currentTrack: Track | null;
  isPlaying: boolean;
  queue: Track[];
  queueIndex: number;
  shuffle: boolean;
  repeat: 'none' | 'all' | 'one';
  volume: number;
  currentTime: number;
  duration: number;
  listeningId: string | null;
}

export interface QueueState {
  tracks: Track[];
  currentIndex: number;
  shuffle: boolean;
}
