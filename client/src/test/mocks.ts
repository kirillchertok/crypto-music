/**
 * Mock factory for authApi
 */
export const createMockAuthApi = () => ({
  register: jest.fn(),
  login: jest.fn(),
  refresh: jest.fn(),
  logout: jest.fn(),
});

/**
 * Mock factory for tracksApi
 */
export const createMockTracksApi = () => ({
  getAll: jest.fn(),
  getOne: jest.fn(),
  create: jest.fn(),
  delete: jest.fn(),
  update: jest.fn(),
});

/**
 * Mock factory for playlistsApi
 */
export const createMockPlaylistsApi = () => ({
  getMyPlaylists: jest.fn(),
  getOne: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  addTrack: jest.fn(),
  removeTrack: jest.fn(),
  getFavoritePlaylist: jest.fn(),
  addToFavorite: jest.fn(),
  toggleFavorite: jest.fn(),
  isFavorite: jest.fn(),
});

/**
 * Mock factory for albumsApi
 */
export const createMockAlbumsApi = () => ({
  getAll: jest.fn(),
  getOne: jest.fn(),
  createAlbum: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  addTrack: jest.fn(),
  updateTrackOrder: jest.fn(),
});

/**
 * Mock factory for searchApi
 */
export const createMockSearchApi = () => ({
  search: jest.fn(),
});

/**
 * Mock factory for artistsApi
 */
export const createMockArtistsApi = () => ({
  searchByName: jest.fn(),
  getDetail: jest.fn(),
});
