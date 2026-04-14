import { useCallback, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';

import TracksSkeleton from '../../components/TracksSkeleton/TracksSkeleton';
import { ROUTES } from '../../constants/routes';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { play } from '../../store/slices/playerSlice';
import { fetchAlbum } from '../../store/slices/albumsSlice';
import styles from './AlbumPage.module.scss';

const formatDuration = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;
    return `${minutes}:${remaining.toString().padStart(2, '0')}`;
};

const declOfNum = (value: number, titles: [string, string, string]): string => {
    const cases = [2, 0, 1, 1, 1, 2];
    return titles[value % 100 > 4 && value % 100 < 20 ? 2 : cases[value % 10 < 5 ? value % 10 : 5]];
};

const AlbumPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const dispatch = useAppDispatch();
    const { currentAlbum, isLoading, error } = useAppSelector(state => state.albums);

    useEffect(() => {
        if (id) {
            dispatch(fetchAlbum(id));
        }
    }, [dispatch, id]);

    const handlePlayTrack = useCallback(
        (trackId: string) => {
            if (!currentAlbum?.tracks) return;

            const trackIdx = currentAlbum.tracks.findIndex(t => t.id === trackId);
            const track = currentAlbum.tracks[trackIdx];
            if (!track) return;

            const queue = currentAlbum.tracks.map(t => ({
                id: t.id,
                title: t.title,
                artistId: currentAlbum.artistId,
                albumId: currentAlbum.id,
                genre: null,
                duration: t.duration || 0,
                filePath: t.filePath || '',
                coverPath: currentAlbum.coverPath || null,
                fileSize: 0,
                mimeType: 'audio/mpeg',
                playsCount: t.playsCount || 0,
                isActive: true,
                createdAt: '',
                updatedAt: '',
                artist: currentAlbum.artist,
                album: {
                    id: currentAlbum.id,
                    title: currentAlbum.title,
                    coverPath: currentAlbum.coverPath || undefined,
                },
            }));

            dispatch(
                play({
                    track: {
                        ...queue[trackIdx],
                    },
                    queue,
                })
            );
        },
        [currentAlbum, dispatch]
    );

    if (isLoading) {
        return (
            <div className={styles.container}>
                <div className={styles.headerSkeleton}>
                    <div className={`${styles.coverSkeleton} pulse`} />
                    <div className={styles.infoSkeleton}>
                        <div className={`${styles.lineSkeleton} ${styles.titleSkeleton} pulse`} />
                        <div className={`${styles.lineSkeleton} ${styles.artistSkeleton} pulse`} />
                    </div>
                </div>
                <TracksSkeleton count={5} />
            </div>
        );
    }

    if (error || !currentAlbum) {
        return (
            <div className={styles.container}>
                <Link
                    to={ROUTES.HOME}
                    className={styles.backLink}
                >
                    ← Назад к каталогу
                </Link>
                <div className={styles.error}>
                    <p>Альбом не найден</p>
                </div>
            </div>
        );
    }

    const totalDuration = currentAlbum.tracks?.reduce((acc, track) => acc + track.duration, 0) || 0;
    const trackCount = currentAlbum.tracks?.length || 0;
    const totalPlays =
        currentAlbum.tracks?.reduce((acc, track) => acc + (track.playsCount || 0), 0) || 0;

    return (
        <div className={styles.container}>
            <Link
                to={ROUTES.HOME}
                className={styles.backLink}
            >
                ← Назад к каталогу
            </Link>

            <div className={styles.header}>
                <div className={styles.coverWrapper}>
                    {currentAlbum.coverPath ? (
                        <img
                            src={`/uploads/${currentAlbum.coverPath}`}
                            alt={currentAlbum.title}
                        />
                    ) : (
                        <div className={styles.coverPlaceholder}>🎵</div>
                    )}
                </div>

                <div className={styles.info}>
                    <span className={styles.type}>Альбом</span>
                    <h1 className={styles.title}>{currentAlbum.title}</h1>
                    <Link
                        to={`/artist/${currentAlbum.artist.id}`}
                        className={styles.artist}
                    >
                        {currentAlbum.artist.artistName}
                        {currentAlbum.artist.isVerified && (
                            <span className={styles.verified}>✓</span>
                        )}
                    </Link>
                    <div className={styles.meta}>
                        <span>{new Date(currentAlbum.releaseDate).getFullYear()}</span>
                        <span>•</span>
                        <span>
                            {trackCount} {declOfNum(trackCount, ['трек', 'трека', 'треков'])}
                        </span>
                        <span>•</span>
                        <span>{formatDuration(totalDuration)}</span>
                    </div>
                </div>
            </div>

            {currentAlbum.tracks && currentAlbum.tracks.length > 0 ? (
                <div className={styles.trackList}>
                    {currentAlbum.tracks.map((track, index) => (
                        <div
                            key={track.id}
                            className={styles.trackRow}
                            onClick={() => handlePlayTrack(track.id)}
                        >
                            <span className={styles.trackNumber}>{index + 1}</span>
                            <div className={styles.trackInfo}>
                                <h3 className={styles.trackTitle}>{track.title}</h3>
                            </div>
                            <span className={styles.trackPlays}>
                                {track.playsCount ? track.playsCount.toLocaleString('ru-RU') : 0}{' '}
                                прослушиваний
                            </span>
                            <span className={styles.trackDuration}>
                                {formatDuration(track.duration)}
                            </span>
                        </div>
                    ))}
                    {/* Общее число прослушиваний */}
                    <div className={styles.totalPlays}>
                        <span>
                            {totalPlays.toLocaleString('ru-RU')}{' '}
                            {declOfNum(totalPlays, [
                                'прослушивание',
                                'прослушивания',
                                'прослушиваний',
                            ])}
                        </span>
                    </div>
                </div>
            ) : (
                <div className={styles.empty}>
                    <p>В этом альбоме пока нет треков</p>
                </div>
            )}
        </div>
    );
};

export default AlbumPage;

