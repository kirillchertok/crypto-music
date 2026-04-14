export interface Album {
  id: string;
  title: string;
  artistId: string;
  coverPath: string | null;
  releaseDate: string;
  createdAt: string;
  artist: {
    id: string;
    artistName: string;
    isVerified: boolean;
    bio?: string;
  };
  tracks?: {
    id: string;
    title: string;
    duration: number;
    playsCount: number;
    filePath: string;
    coverPath: string;
    genre: string | null;
  }[];
  _count?: {
    tracks: number;
  };
}

export interface PaginationResponse {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AlbumsState {
  ids: string[];
  entities: Record<string, Album>;
  currentAlbum: Album | null;
  pagination: PaginationResponse | null;
  isLoading: boolean;
  error: string | null;
}
