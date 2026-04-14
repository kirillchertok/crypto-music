import type { Album } from '../types/album';
import type { AuthTokens,User } from '../types/auth';
import type { Playlist } from '../types/playlist';
import type { Track } from '../types/track';

export const mockUser: User = {
  id: 'user-1',
  email: 'test@example.com',
  username: 'testuser',
  role: 'USER',
  isArtist: false,
  avatarPath: null,
};

export const mockAdminUser: User = {
  id: 'admin-1',
  email: 'admin@example.com',
  username: 'adminuser',
  role: 'ADMIN',
  isArtist: false,
  avatarPath: null,
};

export const mockArtistUser: User = {
  id: 'artist-1',
  email: 'artist@example.com',
  username: 'artistuser',
  role: 'USER',
  isArtist: true,
  avatarPath: null,
};

export const mockTokens: AuthTokens = {
  accessToken: 'mock-access-token',
  refreshToken: 'mock-refresh-token',
};

export const mockTrack = (overrides?: Partial<Track>): Track => ({
  id: 'track-1',
  title: 'Test Track',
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
    artistName: 'Test Artist',
    isVerified: true,
  },
  ...overrides,
});

export const mockAlbum = (overrides?: Partial<Album>): Album => ({
  id: 'album-1',
  title: 'Test Album',
  artistId: 'artist-1',
  coverPath: 'covers/album-1.jpg',
  releaseDate: '2024-01-01',
  createdAt: '2024-01-01T00:00:00Z',
  artist: {
    id: 'artist-1',
    artistName: 'Test Artist',
    isVerified: true,
  },
  tracks: [],
  ...overrides,
});

export const mockPlaylist = (overrides?: Partial<Playlist>): Playlist => ({
  id: 'playlist-1',
  title: 'Test Playlist',
  userId: 'user-1',
  coverPath: null,
  isDefault: false,
  isPublic: true,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  ...overrides,
});

export const mockTracks = (count: number): Track[] =>
  Array.from({ length: count }, (_, i) =>
    mockTrack({
      id: `track-${i + 1}`,
      title: `Track ${i + 1}`,
      playsCount: Math.floor(Math.random() * 1000),
    }),
  );

export const mockPlaylists = (count: number): Playlist[] =>
  Array.from({ length: count }, (_, i) =>
    mockPlaylist({
      id: `playlist-${i + 1}`,
      title: `Playlist ${i + 1}`,
    }),
  );
