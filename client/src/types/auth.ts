export interface User {
  id: string;
  email: string;
  username: string;
  role: 'USER' | 'ADMIN';
  isArtist: boolean;
  avatarPath: string | null;
  firstName: string | null;
  lastName: string | null;
  location: string | null;
  phone: string | null;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthState {
  user: User | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}
