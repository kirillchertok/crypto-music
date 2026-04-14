export interface Track {
  id: string;
  title: string;
  artistId: string;
  albumId: string | null;
  genre: string | null;
  duration: number;
  filePath: string;
  coverPath: string;
  fileSize: number;
  mimeType: string;
  playsCount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  artist: {
    id: string;
    artistName: string;
    isVerified: boolean;
    bio?: string;
  };
  album?: {
    id: string;
    title: string;
    coverPath?: string;
  };
}

export interface PaginationResponse {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface TracksState {
  ids: string[];
  entities: Record<string, Track>;
  pagination: PaginationResponse | null;
  isLoading: boolean;
  error: string | null;
}
