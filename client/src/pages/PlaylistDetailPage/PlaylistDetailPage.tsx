import { useCallback, useEffect, useState } from 'react';
import { FiHeart } from 'react-icons/fi';
import { Link, useParams } from 'react-router-dom';

import { playlistsApi } from '../../api/playlists';
import { tracksApi } from '../../api/tracks';
import TrackCard from '../../components/TrackCard/TrackCard';
import TracksSkeleton from '../../components/TracksSkeleton/TracksSkeleton';
import { ROUTES } from '../../constants/routes';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { play } from '../../store/slices/playerSlice';
import { fetchPlaylist, removeTrackFromPlaylist } from '../../store/slices/playlistsSlice';
import styles from './PlaylistDetailPage.module.scss';

const PlaylistDetailPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const dispatch = useAppDispatch();
    const { currentPlaylist, isLoading, error } = useAppSelector(state => state.playlists);
    const userId = useAppSelector(state => state.auth.user?.id);
    const [isFavorited, setIsFavorited] = useState(false);
    const [isFavLoading, setIsFavLoading] = useState(false);

    useEffect(() => {
        if (id) {
            dispatch(fetchPlaylist(id));
        }
    }, [dispatch, id]);

    // Проверяем статус избранного
    useEffect(() => {
        if (!id || !userId || !currentPlaylist) return;
        const isOwn = currentPlaylist.userId === userId;
        if (isOwn) {
            setIsFavorited(false);
            return;
        }
        setIsFavLoading(true);
        playlistsApi
            .isFavorite(id)
            .then(res => setIsFavorited(res.isFavorited))
            .catch(() => setIsFavorited(false))
            .finally(() => setIsFavLoading(false));
    }, [id, userId, currentPlaylist]);

    const handleToggleFavorite = useCallback(async () => {
        if (!id) return;
        setIsFavLoading(true);
        try {
            const res = await playlistsApi.toggleFavorite(id);
            setIsFavorited(res.isFavorited);
        } catch {
            // ignore
        } finally {
            setIsFavLoading(false);
        }
    }, [id]);

    const handleRemoveTrack = useCallback(
        (trackId: string) => {
            if (id) {
                dispatch(removeTrackFromPlaylist({ playlistId: id, trackId }));
            }
        },
        [dispatch, id]
    );

    const handlePlay = useCallback(
        async (trackId: string) => {
            if (!currentPlaylist?.tracks) return;

            // Находим трек в плейлисте
            const pt = currentPlaylist.tracks.find(p => p.track.id === trackId);
            if (!pt) return;

            // Загружаем полный трек с filePath
            try {
                const fullTrack = await tracksApi.getOne(trackId);
                const queue = currentPlaylist.tracks
                    .filter(p => p.track.id)
                    .map(p => ({
                        id: p.track.id,
                        title: p.track.title,
                        artistId: p.track.artist.id,
                        albumId: null,
                        genre: p.track.genre,
                        duration: p.track.duration,
                        filePath: '', // Будет заполнено при загрузке
                        coverPath: p.track.coverPath,
                        fileSize: 0,
                        mimeType: 'audio/mpeg',
                        playsCount: p.track.playsCount,
                        isActive: true,
                        createdAt: '',
                        updatedAt: '',
                        artist: p.track.artist,
                        album: p.track.album,
                    }));

                dispatch(
                    play({
                        track: {
                            ...fullTrack,
                            artist: fullTrack.artist || pt.track.artist,
                        },
                        queue,
                    })
                );
            } catch {
                console.error('Не удалось загрузить трек:', trackId);
            }
        },
        [currentPlaylist, dispatch]
    );

    if (isLoading) {
        return (
            <div className={styles.container}>
                <div className={styles.headerSkeleton}>
                    <div className={`${styles.iconSkeleton} pulse`} />
                    <div className={styles.infoSkeleton}>
                        <div className={`${styles.lineSkeleton} ${styles.titleSkeleton} pulse`} />
                        <div className={`${styles.lineSkeleton} ${styles.metaSkeleton} pulse`} />
                    </div>
                </div>
                <TracksSkeleton count={5} />
            </div>
        );
    }

    if (error || !currentPlaylist) {
        return (
            <div className={styles.container}>
                <Link
                    to={ROUTES.PLAYLISTS}
                    className={styles.backLink}
                >
                    ← Мои плейлисты
                </Link>
                <div className={styles.error}>
                    <p>Плейлист не найден</p>
                </div>
            </div>
        );
    }

    const trackCount = currentPlaylist.tracks?.length ?? 0;

    return (
        <div className={styles.container}>
            <Link
                to={ROUTES.PLAYLISTS}
                className={styles.backLink}
            >
                ← Мои плейлисты
            </Link>

            <header className={styles.header}>
                <div className={styles.icon}>{currentPlaylist.isDefault ? '❤️' : '🎵'}</div>
                <div className={styles.info}>
                    <span className={styles.type}>Плейлист</span>
                    <div className={styles.titleRow}>
                        <h1 className={styles.title}>{currentPlaylist.title}</h1>
                        {currentPlaylist.userId !== userId && (
                            <button
                                type='button'
                                className={`${styles.favBtn} ${isFavorited ? styles.favBtnActive : ''}`}
                                onClick={handleToggleFavorite}
                                disabled={isFavLoading}
                                title={
                                    isFavorited ? 'Удалить из избранного' : 'Добавить в избранное'
                                }
                            >
                                <FiHeart />
                            </button>
                        )}
                    </div>
                    <div className={styles.meta}>
                        <span>
                            {trackCount}{' '}
                            {trackCount === 1 ? 'трек' : trackCount < 5 ? 'трека' : 'треков'}
                        </span>
                        {currentPlaylist.isPublic && <span>• Публичный</span>}
                        {currentPlaylist.isDefault && <span>• По умолчанию</span>}
                    </div>
                </div>
            </header>

            {currentPlaylist.tracks && currentPlaylist.tracks.length > 0 ? (
                <div className={styles.trackList}>
                    {currentPlaylist.tracks.map(pt => (
                        <div
                            key={pt.id}
                            className={styles.trackRow}
                        >
                            <span className={styles.trackNumber}>{pt.order}</span>
                            <div className={styles.trackCardWrapper}>
                                <TrackCard
                                    track={{
                                        ...pt.track,
                                        artistId: pt.track.artist.id,
                                        albumId: null,
                                        filePath: '',
                                        fileSize: 0,
                                        mimeType: 'audio/mpeg',
                                        isActive: true,
                                        createdAt: '',
                                        updatedAt: '',
                                        artist: pt.track.artist,
                                        album: pt.track.album,
                                    }}
                                    onPlay={handlePlay}
                                    isAuthenticated={!!userId}
                                />
                            </div>
                            <div className={styles.trackActions}>
                                {!currentPlaylist.isDefault && (
                                    <button
                                        type='button'
                                        className={styles.removeButton}
                                        onClick={() => handleRemoveTrack(pt.track.id)}
                                        title='Удалить из плейлиста'
                                    >
                                        ✕
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className={styles.empty}>
                    <p>В этом плейлисте пока нет треков</p>
                    <Link
                        to={ROUTES.HOME}
                        className={styles.emptyLink}
                    >
                        Перейти в каталог
                    </Link>
                </div>
            )}
        </div>
    );
};

export default PlaylistDetailPage;

