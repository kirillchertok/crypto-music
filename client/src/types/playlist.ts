export interface Playlist {
  id: string;
  title: string;
  userId: string;
  coverPath: string | null;
  isDefault: boolean;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
  isFavorited?: boolean;
  owner?: {
    id: string;
    username: string;
  };
  _count?: {
    tracks: number;
  };
  tracks?: {
    id: string;
    order: number;
    track: {
      id: string;
      title: string;
      duration: number;
      playsCount: number;
      coverPath: string;
      genre: string | null;
      artist: {
        id: string;
        artistName: string;
        isVerified: boolean;
      };
      album?: {
        id: string;
        title: string;
      };
    };
  }[];
}

export interface PlaylistsState {
  ids: string[];
  entities: Record<string, Playlist>;
  currentPlaylist: Playlist | null;
  isLoading: boolean;
  error: string | null;
}
