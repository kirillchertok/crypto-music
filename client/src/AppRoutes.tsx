import { lazy, Suspense } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';

import AudioPlayer from './components/AudioPlayer/AudioPlayer';
import Footer from './components/Footer/Footer';
import GuestRoute from './components/GuestRoute/GuestRoute';
import Header from './components/Header/Header';
import RequireAdmin from './components/RequireAdmin/RequireAdmin';
import RequireAuth from './components/RequireAuth/RequireAuth';
import { ROUTES } from './constants/routes';

const LoginPage = lazy(() => import('./pages/LoginPage/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage/RegisterPage'));
const HomePage = lazy(() => import('./pages/HomePage/HomePage'));
const CatalogPage = lazy(() => import('./pages/CatalogPage/CatalogPage'));
const AlbumPage = lazy(() => import('./pages/AlbumPage/AlbumPage'));
const UploadTrackPage = lazy(() => import('./pages/UploadTrackPage/UploadTrackPage'));
const PlaylistsPage = lazy(() => import('./pages/PlaylistsPage/PlaylistsPage'));
const PlaylistDetailPage = lazy(() => import('./pages/PlaylistDetailPage/PlaylistDetailPage'));
const WalletPage = lazy(() => import('./pages/WalletPage/WalletPage'));
const SubscriptionPage = lazy(() => import('./pages/SubscriptionPage/SubscriptionPage'));
const SearchResultsPage = lazy(() => import('./pages/SearchResultsPage/SearchResultsPage'));
const AdminPage = lazy(() => import('./pages/AdminPage/AdminPage'));
const AdminPayoutsPage = lazy(() => import('./pages/AdminPayoutsPage/AdminPayoutsPage'));
const AdminAdminsPage = lazy(() => import('./pages/AdminAdminsPage/AdminAdminsPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage/ProfilePage'));
const ProfileSettingsPage = lazy(() => import('./pages/ProfileSettingsPage/ProfileSettingsPage'));
const BecomeArtistPage = lazy(() => import('./pages/BecomeArtistPage/BecomeArtistPage'));
const ArtistDashboardPage = lazy(() => import('./pages/ArtistDashboardPage/ArtistDashboardPage'));
const UploadAlbumPage = lazy(() => import('./pages/UploadAlbumPage/UploadAlbumPage'));
const ArtistDetailPage = lazy(() => import('./pages/ArtistDetailPage/ArtistDetailPage'));
const AboutPage = lazy(() => import('./pages/AboutPage/AboutPage'));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage/PrivacyPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage/NotFoundPage'));

const LoadingFallback: React.FC = () => (
    <div className='loading-fallback'>
        <span className='loading-fallback__spinner' />
    </div>
);

const AudioPlayerWrapper: React.FC = () => {
    const location = useLocation();
    const isAuthPage = location.pathname === ROUTES.LOGIN || location.pathname === ROUTES.REGISTER;

    if (isAuthPage) {
        return null;
    }

    return <AudioPlayer />;
};

const AppRoutes: React.FC = () => {
    return (
        <div className='app-layout'>
            <Header />
            <main className='app-main'>
                <Suspense fallback={<LoadingFallback />}>
                    <Routes>
                        {/* Публичные роуты */}
                        <Route
                            path={ROUTES.HOME}
                            element={<HomePage />}
                        />
                        <Route
                            path={ROUTES.CATALOG}
                            element={<CatalogPage />}
                        />
                        <Route
                            path={ROUTES.SEARCH}
                            element={<SearchResultsPage />}
                        />
                        <Route
                            path={ROUTES.ALBUM_DETAIL}
                            element={<AlbumPage />}
                        />
                        <Route
                            path={ROUTES.ARTIST_PROFILE}
                            element={<ArtistDetailPage />}
                        />
                        <Route
                            path='/about'
                            element={<AboutPage />}
                        />
                        <Route
                            path='/privacy'
                            element={<PrivacyPage />}
                        />

                        {/* Роуты только для неавторизованных */}
                        <Route
                            path={ROUTES.LOGIN}
                            element={
                                <GuestRoute>
                                    <LoginPage />
                                </GuestRoute>
                            }
                        />
                        <Route
                            path={ROUTES.REGISTER}
                            element={
                                <GuestRoute>
                                    <RegisterPage />
                                </GuestRoute>
                            }
                        />

                        {/* Приватные роуты */}
                        <Route
                            path={ROUTES.UPLOAD_TRACK}
                            element={
                                <RequireAuth>
                                    <UploadTrackPage />
                                </RequireAuth>
                            }
                        />
                        <Route
                            path={ROUTES.PLAYLISTS}
                            element={
                                <RequireAuth>
                                    <PlaylistsPage />
                                </RequireAuth>
                            }
                        />
                        <Route
                            path={ROUTES.PLAYLIST_DETAIL}
                            element={
                                <RequireAuth>
                                    <PlaylistDetailPage />
                                </RequireAuth>
                            }
                        />
                        <Route
                            path={ROUTES.LINK_WALLET}
                            element={
                                <RequireAuth>
                                    <WalletPage />
                                </RequireAuth>
                            }
                        />
                        <Route
                            path={ROUTES.SUBSCRIPTION}
                            element={
                                <RequireAuth>
                                    <SubscriptionPage />
                                </RequireAuth>
                            }
                        />
                        <Route
                            path={ROUTES.ADMIN}
                            element={
                                <RequireAdmin>
                                    <AdminPage />
                                </RequireAdmin>
                            }
                        />
                        <Route
                            path={ROUTES.ADMIN_PAYOUTS}
                            element={
                                <RequireAdmin>
                                    <AdminPayoutsPage />
                                </RequireAdmin>
                            }
                        />
                        <Route
                            path={ROUTES.ADMIN_ADMINS}
                            element={
                                <RequireAdmin>
                                    <AdminAdminsPage />
                                </RequireAdmin>
                            }
                        />
                        <Route
                            path='/profile'
                            element={
                                <RequireAuth>
                                    <ProfilePage />
                                </RequireAuth>
                            }
                        />
                        <Route
                            path='/profile/settings'
                            element={
                                <RequireAuth>
                                    <ProfileSettingsPage />
                                </RequireAuth>
                            }
                        />
                        <Route
                            path='/become-artist'
                            element={
                                <RequireAuth>
                                    <BecomeArtistPage />
                                </RequireAuth>
                            }
                        />
                        <Route
                            path={ROUTES.ARTIST_DASHBOARD}
                            element={
                                <RequireAuth>
                                    <ArtistDashboardPage />
                                </RequireAuth>
                            }
                        />
                        <Route
                            path='/artist/upload-album'
                            element={
                                <RequireAuth>
                                    <UploadAlbumPage />
                                </RequireAuth>
                            }
                        />

                        {/* 404 — должен быть последним */}
                        <Route
                            path='*'
                            element={<NotFoundPage />}
                        />
                    </Routes>
                </Suspense>
            </main>
            <AudioPlayerWrapper />
            <Footer />
        </div>
    );
};

export default AppRoutes;

