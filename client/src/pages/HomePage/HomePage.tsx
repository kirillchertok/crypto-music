/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useState } from 'react';
import { FiChevronRight } from 'react-icons/fi';
import { Link } from 'react-router-dom';

import { statsApi } from '../../api/stats';
import AlbumCardMini from '../../components/AlbumCardMini/AlbumCardMini';
import ArtistCardMini from '../../components/ArtistCardMini/ArtistCardMini';
import ErrorState from '../../components/ErrorState/ErrorState';
import TrackCardMini from '../../components/TrackCardMini/TrackCardMini';
import { ROUTES } from '../../constants/routes';
import { useDragScroll } from '../../hooks/useDragScroll';
import { useAppDispatch } from '../../store/hooks';
import { play } from '../../store/slices/playerSlice';
import styles from './HomePage.module.scss';
import { useToast } from '../../components/ui/Toast/ToastContext';
import { useLoader } from '../../components/ui/Loader/GlobalLoader';

const HomePage: React.FC = () => {
    const [stats, setStats] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const toast = useToast();
    const loader = useLoader();
    const dispatch = useAppDispatch();
    const artistsScroll = useDragScroll();
    const albumsScroll = useDragScroll();

    const handlePlayTrack = useCallback(
        (trackId: string) => {
            const allTracks = [
                ...(stats?.recentlyListened || []),
                ...(stats?.recommendations || []),
                ...(stats?.latestTracks || []),
            ];
            const track = allTracks.find((t: any) => t.id === trackId);
            if (!track) return;

            const trackData = {
                id: track.id,
                title: track.title,
                artistId: track.artistId || '',
                albumId: track.albumId || null,
                genre: track.genre || null,
                duration: track.duration || 0,
                filePath: track.filePath || '',
                coverPath: track.coverPath,
                fileSize: track.fileSize || 0,
                mimeType: track.mimeType || 'audio/mpeg',
                playsCount: track.playsCount || 0,
                isActive: true,
                createdAt: '',
                updatedAt: '',
                artist: {
                    id: track.artist?.id || '',
                    artistName: track.artist?.artistName || '',
                    isVerified: track.artist?.isVerified || false,
                },
            };
            dispatch(
                play({
                    track: trackData,
                    queue: allTracks.map((t: any) => ({ ...trackData, id: t.id, title: t.title })),
                })
            );
        },
        [stats, dispatch]
    );

    const loadStats = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        loader.show();
        try {
            const data = await statsApi.getHomeStats();
            setStats(data);
        } catch (err) {
            console.error('Error loading stats:', err);
            toast.showToast('error', 'Не удалось загрузить контент');
            setError('Failed to load content');
        } finally {
            setIsLoading(false);
            loader.hide();
        }
    }, []);

    useEffect(() => {
        loadStats();
    }, [loadStats]);

    if (isLoading) {
        return <div className={styles.loading}>Loading...</div>;
    }

    if (error) {
        return (
            <ErrorState
                title='Не удалось загрузить контент'
                message='Произошла ошибка при загрузке данных. Попробуйте обновить страницу.'
                onRetry={loadStats}
            />
        );
    }

    return (
        <div className={styles.container}>
            {/* Recently Listened */}
            {stats?.recentlyListened?.length > 0 && (
                <section className={styles.section}>
                    <div className={styles.header}>
                        <h2 className={styles.title}>Недавно прослушанное</h2>
                        {stats.recentlyListened.length > 10 && (
                            <Link
                                to='/history'
                                className={styles.moreLink}
                            >
                                Еще <FiChevronRight />
                            </Link>
                        )}
                    </div>
                    <div className={styles.grid}>
                        {stats.recentlyListened.slice(0, 10).map((track: any) => (
                            <TrackCardMini
                                key={track.id}
                                track={track}
                                onPlay={handlePlayTrack}
                            />
                        ))}
                    </div>
                </section>
            )}

            {/* Popular Artists */}
            {stats?.popularArtists?.length > 0 && (
                <section className={styles.section}>
                    <div className={styles.header}>
                        <h2 className={styles.title}>Популярные исполнители</h2>
                        {stats.popularArtists.length > 10 && (
                            <Link
                                to='/artists'
                                className={styles.moreLink}
                            >
                                Еще <FiChevronRight />
                            </Link>
                        )}
                    </div>
                    <div
                        className={styles.list}
                        ref={artistsScroll.ref}
                    >
                        {stats.popularArtists.slice(0, 10).map((artist: any) => (
                            <ArtistCardMini
                                key={artist.id}
                                artist={artist}
                            />
                        ))}
                    </div>
                </section>
            )}

            {/* Popular Albums */}
            {stats?.popularAlbums?.length > 0 && (
                <section className={styles.section}>
                    <div className={styles.header}>
                        <h2 className={styles.title}>Популярные альбомы</h2>
                        {stats.popularAlbums.length > 10 && (
                            <Link
                                to='/albums'
                                className={styles.moreLink}
                            >
                                Еще <FiChevronRight />
                            </Link>
                        )}
                    </div>
                    <div
                        className={styles.list}
                        ref={albumsScroll.ref}
                    >
                        {stats.popularAlbums.slice(0, 10).map((album: any) => (
                            <AlbumCardMini
                                key={album.id}
                                album={album}
                            />
                        ))}
                    </div>
                </section>
            )}

            {/* Recommendations */}
            {stats?.recommendations?.length > 0 && (
                <section className={styles.section}>
                    <div className={styles.header}>
                        <h2 className={styles.title}>Рекомендации</h2>
                    </div>
                    <div className={styles.grid}>
                        {stats.recommendations.slice(0, 20).map((track: any) => (
                            <TrackCardMini
                                key={track.id}
                                track={track}
                                onPlay={handlePlayTrack}
                            />
                        ))}
                    </div>
                </section>
            )}

            {/* Catalog (Latest) */}
            {stats?.latestTracks?.length > 0 && (
                <section className={styles.section}>
                    <div className={styles.header}>
                        <h2 className={styles.title}>Каталог</h2>
                        <Link
                            to={ROUTES.CATALOG}
                            className={styles.moreLink}
                        >
                            Еще <FiChevronRight />
                        </Link>
                    </div>
                    <div className={styles.grid}>
                        {stats.latestTracks.slice(0, 10).map((track: any) => (
                            <TrackCardMini
                                key={track.id}
                                track={track}
                                onPlay={handlePlayTrack}
                            />
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
};

export default HomePage;

