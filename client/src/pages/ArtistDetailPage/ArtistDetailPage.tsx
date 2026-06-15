/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useState } from 'react';
import { useToast } from '../../components/ui/Toast/ToastContext';
import { useLoader } from '../../components/ui/Loader/GlobalLoader';
import { FiPlay } from 'react-icons/fi';
import { Link, useParams } from 'react-router-dom';

import { type ArtistDetail, artistsApi } from '../../api/artists';
import { tracksApi } from '../../api/tracks';
import ErrorState from '../../components/ErrorState/ErrorState';
import TrackCard from '../../components/TrackCard/TrackCard';
import TracksSkeleton from '../../components/TracksSkeleton/TracksSkeleton';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { play } from '../../store/slices/playerSlice';
import styles from './ArtistDetailPage.module.scss';

const ArtistDetailPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const [artist, setArtist] = useState<ArtistDetail | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const toast = useToast();
    const loader = useLoader();
    const [activeTab, setActiveTab] = useState<'top' | 'all' | 'albums'>('top');
    const dispatch = useAppDispatch();
    const user = useAppSelector(state => state.auth.user);

    useEffect(() => {
        if (!id) {
            setError('ID артиста не указан в URL');
            toast.showToast('error', 'ID артиста не указан в URL');
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        setError(null);
        loader.show();

        artistsApi
            .getDetail(id)
            .then(setArtist)
            .catch(err => {
                console.error(err);
                setError('Не удалось загрузить информацию об артисте');
                toast.showToast('error', 'Не удалось загрузить информацию об артисте');
            })
            .finally(() => {
                setIsLoading(false);
                loader.hide();
            });
    }, [id]);

    const handlePlayRandom = useCallback(async () => {
        if (!artist?.topTracks?.length && !artist?.allTracks?.length) return;

        // Берём случайный трек из topTracks или allTracks
        const tracks = artist.topTracks.length > 0 ? artist.topTracks : artist.allTracks;
        const randomTrack = tracks[Math.floor(Math.random() * tracks.length)];

        try {
            await playTrackFromList(tracks, randomTrack.id);
        } catch (err) {
            console.error('Ошибка воспроизведения:', err);
        }
    }, [artist, dispatch]);

    const playTrackFromList = useCallback(
        async (tracks: any[], trackId: string) => {
            if (!artist) return;

            const trackIdx = tracks.findIndex(t => t.id === trackId);
            const track = tracks[trackIdx];
            if (!track) return;

            // Загружаем полный трек с filePath
            const fullTrack = await tracksApi.getOne(trackId);

            const queue = tracks.map(t => ({
                id: t.id,
                title: t.title,
                artistId: artist.id,
                albumId: null,
                genre: null,
                duration: t.duration || 0,
                filePath: '',
                coverPath: t.coverPath || null,
                fileSize: 0,
                mimeType: 'audio/mpeg',
                playsCount: t.playsCount || 0,
                isActive: true,
                createdAt: '',
                updatedAt: '',
                artist: {
                    id: artist.id,
                    artistName: artist.artistName,
                    isVerified: artist.isVerified,
                },
            }));

            dispatch(
                play({
                    track: {
                        ...fullTrack,
                        artist: {
                            id: artist.id,
                            artistName: artist.artistName,
                            isVerified: artist.isVerified,
                        },
                    },
                    queue,
                })
            );
        },
        [artist, dispatch]
    );

    if (isLoading) {
        return (
            <div className={styles.container}>
                <TracksSkeleton count={5} />
            </div>
        );
    }

    if (error || !artist) {
        return (
            <div className={styles.container}>
                <ErrorState
                    title={error || 'Артист не найден'}
                    onRetry={() => {
                        if (id) {
                            setError(null);
                            setIsLoading(true);
                            artistsApi
                                .getDetail(id)
                                .then(setArtist)
                                .catch(err => {
                                    console.error(err);
                                    setError('Не удалось загрузить информацию об артисте');
                                    toast.showToast(
                                        'error',
                                        'Не удалось загрузить информацию об артисте'
                                    );
                                })
                                .finally(() => setIsLoading(false));
                        }
                    }}
                />
            </div>
        );
    }

    return (
        <div className={styles.container}>
            {/* Header */}
            <div className={styles.header}>
                <div className={styles.avatarSection}>
                    {artist.avatarPath ? (
                        <img
                            src={`/uploads/${artist.avatarPath}`}
                            alt={artist.artistName}
                            className={styles.avatar}
                        />
                    ) : (
                        <div className={styles.avatarPlaceholder}>
                            {artist.artistName.charAt(0).toUpperCase()}
                        </div>
                    )}
                    <div className={styles.artistInfo}>
                        <h1 className={styles.artistName}>{artist.artistName}</h1>
                        {artist.genres.length > 0 && (
                            <div className={styles.genres}>
                                {artist.genres.map(g => (
                                    <span
                                        key={g.id}
                                        className={styles.genre}
                                    >
                                        {g.name}
                                    </span>
                                ))}
                            </div>
                        )}
                        <button
                            type='button'
                            className={styles.playBtn}
                            onClick={handlePlayRandom}
                        >
                            <FiPlay />
                            <span>Слушать</span>
                        </button>
                    </div>
                </div>
                {artist.bio && <p className={styles.bio}>{artist.bio}</p>}
            </div>

            {/* Tabs */}
            <div className={styles.tabs}>
                <button
                    type='button'
                    className={`${styles.tab} ${activeTab === 'top' ? styles.tabActive : ''}`}
                    onClick={() => setActiveTab('top')}
                >
                    Популярные
                </button>
                {artist.albums.length > 0 && (
                    <button
                        type='button'
                        className={`${styles.tab} ${activeTab === 'albums' ? styles.tabActive : ''}`}
                        onClick={() => setActiveTab('albums')}
                    >
                        Альбомы ({artist.albums.length})
                    </button>
                )}
                <button
                    type='button'
                    className={`${styles.tab} ${activeTab === 'all' ? styles.tabActive : ''}`}
                    onClick={() => setActiveTab('all')}
                >
                    Все треки
                </button>
            </div>

            {/* Content */}
            {activeTab === 'top' && artist.topTracks.length > 0 && (
                <div className={styles.list}>
                    {artist.topTracks.map((track: any) => (
                        <TrackCard
                            key={track.id}
                            track={{
                                ...track,
                                coverPath: track.coverPath?.replace(/\\/g, '/') ?? null,
                                artist: {
                                    artistName: artist.artistName,
                                    isVerified: artist.isVerified,
                                    id: artist.id,
                                },
                            }}
                            onPlay={() => playTrackFromList(artist.topTracks, track.id)}
                            isAuthenticated={!!user?.isAuthenticated}
                        />
                    ))}
                </div>
            )}

            {activeTab === 'albums' && artist.albums.length > 0 && (
                <div className={styles.albumsGrid}>
                    {artist.albums.map((album: any) => (
                        <Link
                            key={album.id}
                            to={`/albums/${album.id}`}
                            className={styles.albumCard}
                        >
                            {album.coverPath ? (
                                <img
                                    src={`/uploads/${album.coverPath.replace(/\\/g, '/')}`}
                                    alt={album.title}
                                    className={styles.albumCover}
                                />
                            ) : (
                                <div className={styles.albumCoverPlaceholder}>💿</div>
                            )}
                            <h3 className={styles.albumTitle}>{album.title}</h3>
                            <span className={styles.albumMeta}>
                                {album._count?.tracks || 0}{' '}
                                {(album._count?.tracks || 0) === 1
                                    ? 'трек'
                                    : (album._count?.tracks || 0) < 5
                                      ? 'трека'
                                      : 'треков'}
                            </span>
                        </Link>
                    ))}
                </div>
            )}

            {activeTab === 'all' && artist.allTracks.length > 0 && (
                <div className={styles.list}>
                    {artist.allTracks.map((track: any) => (
                        <TrackCard
                            key={track.id}
                            track={{
                                ...track,
                                coverPath: track.coverPath?.replace(/\\/g, '/') ?? null,
                                artist: {
                                    artistName: artist.artistName,
                                    isVerified: artist.isVerified,
                                    id: artist.id,
                                },
                            }}
                            onPlay={() => playTrackFromList(artist.allTracks, track.id)}
                            isAuthenticated={!!user?.isAuthenticated}
                        />
                    ))}
                </div>
            )}

            {(activeTab === 'top' && artist.topTracks.length === 0) ||
            (activeTab === 'all' && artist.allTracks.length === 0) ? (
                <div className={styles.empty}>
                    <p>У этого артиста пока нет треков</p>
                </div>
            ) : null}

            {activeTab === 'albums' && artist.albums.length === 0 && (
                <div className={styles.empty}>
                    <p>У этого артиста пока нет альбомов</p>
                </div>
            )}

            {/* Recommendations */}
            {artist.recommendedArtists.length > 0 && (
                <section className={styles.recommendations}>
                    <h2 className={styles.sectionTitle}>Возможно вам понравится</h2>
                    <div className={styles.recommendedArtists}>
                        {artist.recommendedArtists.map(a => (
                            <Link
                                key={a.id}
                                to={`/artist/${a.id}`}
                                className={styles.recommendedArtist}
                            >
                                <div className={styles.recommendedAvatar}>
                                    {a.artistName.charAt(0).toUpperCase()}
                                </div>
                                <span className={styles.recommendedName}>{a.artistName}</span>
                            </Link>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
};

export default ArtistDetailPage;

