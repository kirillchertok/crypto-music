import { useCallback, useEffect, useState } from 'react';
import { useToast } from '../../components/ui/Toast/ToastContext';
import { useLoader } from '../../components/ui/Loader/GlobalLoader';
import { Link, useSearchParams } from 'react-router-dom';

import { searchApi, type SearchResult, type SearchType } from '../../api/search';
import ErrorState from '../../components/ErrorState/ErrorState';
import SearchBar from '../../components/SearchBar/SearchBar';
import TracksSkeleton from '../../components/TracksSkeleton/TracksSkeleton';
import { ROUTES } from '../../constants/routes';
import { useAppDispatch } from '../../store/hooks';
import { play } from '../../store/slices/playerSlice';
import styles from './SearchResultsPage.module.scss';

const SearchResultsPage: React.FC = () => {
    const [searchParams] = useSearchParams();
    const query = searchParams.get('q') || '';
    const [activeTab, setActiveTab] = useState<SearchType>('all');
    const [results, setResults] = useState<SearchResult | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const toast = useToast();
    const loader = useLoader();
    const dispatch = useAppDispatch();

    const fetchResults = useCallback(async (searchQuery: string, searchType: SearchType) => {
        if (!searchQuery.trim()) {
            setResults(null);
            return;
        }

        setIsLoading(true);
        setError(null);
        loader.show();
        try {
            const data = await searchApi.search(searchQuery, searchType, 50);
            setResults(data);
        } catch (err) {
            console.error('Ошибка поиска:', err);
            toast.showToast('error', 'Произошла ошибка при поиске');
            setError('Произошла ошибка при поиске');
        } finally {
            setIsLoading(false);
            loader.hide();
        }
    }, []);

    useEffect(() => {
        fetchResults(query, activeTab);
    }, [query, activeTab, fetchResults]);

    const handleSearchResults = useCallback((newResults: SearchResult) => {
        setResults(newResults);
    }, []);

    const handlePlayTrack = useCallback(
        (trackId: string) => {
            const track = results?.tracks?.find(t => t.id === trackId);
            if (!track) return;
            const trackData = {
                id: track.id,
                title: track.title,
                artistId: '',
                albumId: null,
                genre: null,
                duration: track.duration,
                filePath: '',
                coverPath: track.coverPath,
                fileSize: 0,
                mimeType: 'audio/mpeg',
                playsCount: track.playsCount,
                isActive: true,
                createdAt: '',
                updatedAt: '',
                artist: { id: '', artistName: track.artist.artistName, isVerified: false },
            };
            dispatch(play({ track: trackData, queue: [trackData] }));
        },
        [results, dispatch]
    );

    const trackCount = results?.tracks?.length ?? 0;
    const artistCount = results?.artists?.length ?? 0;
    const playlistCount = results?.playlists?.length ?? 0;
    const albumCount = results?.albums?.length ?? 0;

    if (!query) {
        return (
            <div className={styles.container}>
                <h1 className={styles.title}>Поиск</h1>
                <div className={styles.searchWrapper}>
                    <SearchBar onSearch={handleSearchResults} />
                </div>
                <p className={styles.hint}>Введите запрос для поиска</p>
            </div>
        );
    }

    if (error && !results) {
        return (
            <div className={styles.container}>
                <ErrorState
                    title='Ошибка поиска'
                    message={error}
                    onRetry={() => fetchResults(query, activeTab)}
                />
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <Link
                to={ROUTES.HOME}
                className={styles.backLink}
            >
                ← Назад
            </Link>

            <h1 className={styles.title}>Результаты поиска: «{query}»</h1>

            <div className={styles.searchWrapper}>
                <SearchBar onSearch={handleSearchResults} />
            </div>

            {/* Вкладки */}
            <div className={styles.tabs}>
                <button
                    type='button'
                    className={`${styles.tab} ${activeTab === 'all' ? styles.tabActive : ''}`}
                    onClick={() => setActiveTab('all')}
                >
                    Всё
                </button>
                <button
                    type='button'
                    className={`${styles.tab} ${activeTab === 'tracks' ? styles.tabActive : ''}`}
                    onClick={() => setActiveTab('tracks')}
                >
                    Треки ({trackCount})
                </button>
                <button
                    type='button'
                    className={`${styles.tab} ${activeTab === 'artists' ? styles.tabActive : ''}`}
                    onClick={() => setActiveTab('artists')}
                >
                    Артисты ({artistCount})
                </button>
                <button
                    type='button'
                    className={`${styles.tab} ${activeTab === 'albums' ? styles.tabActive : ''}`}
                    onClick={() => setActiveTab('albums')}
                >
                    Альбомы ({albumCount})
                </button>
                <button
                    type='button'
                    className={`${styles.tab} ${activeTab === 'playlists' ? styles.tabActive : ''}`}
                    onClick={() => setActiveTab('playlists')}
                >
                    Плейлисты ({playlistCount})
                </button>
            </div>

            {/* Результаты */}
            {isLoading ? (
                <TracksSkeleton count={5} />
            ) : (
                <div className={styles.results}>
                    {/* Треки */}
                    {(activeTab === 'all' || activeTab === 'tracks') &&
                        results?.tracks &&
                        results.tracks.length > 0 && (
                            <section className={styles.section}>
                                <h2 className={styles.sectionTitle}>Треки</h2>
                                <div className={styles.trackList}>
                                    {results.tracks.map(track => (
                                        <button
                                            key={track.id}
                                            type='button'
                                            className={styles.trackRow}
                                            onClick={() => handlePlayTrack(track.id)}
                                        >
                                            <img
                                                src={`/uploads/${track.coverPath}`}
                                                alt={track.title}
                                                className={styles.trackCover}
                                            />
                                            <div className={styles.trackInfo}>
                                                <h3 className={styles.trackTitle}>{track.title}</h3>
                                                <Link
                                                    to={`/artist/${track.artist.id}`}
                                                    className={styles.trackArtist}
                                                    onClick={e => e.stopPropagation()}
                                                >
                                                    {track.artist.artistName}
                                                </Link>
                                            </div>
                                            <span className={styles.trackPlays}>
                                                {track.playsCount.toLocaleString('ru-RU')}{' '}
                                                прослушиваний
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </section>
                        )}

                    {/* Артисты */}
                    {(activeTab === 'all' || activeTab === 'artists') &&
                        results?.artists &&
                        results.artists.length > 0 && (
                            <section className={styles.section}>
                                <h2 className={styles.sectionTitle}>Артисты</h2>
                                <div className={styles.artistList}>
                                    {results.artists.map(artist => (
                                        <Link
                                            key={artist.id}
                                            to={`/artist/${artist.id}`}
                                            className={styles.artistRow}
                                        >
                                            <div className={styles.artistAvatar}>
                                                {artist.avatarPath ? (
                                                    <img
                                                        src={`/uploads/${artist.avatarPath}`}
                                                        alt={artist.artistName}
                                                        className={styles.artistAvatarImg}
                                                    />
                                                ) : (
                                                    artist.artistName.charAt(0).toUpperCase()
                                                )}
                                            </div>
                                            <div className={styles.artistInfo}>
                                                <h3 className={styles.artistName}>
                                                    {artist.artistName}
                                                    {artist.isVerified && (
                                                        <span className={styles.verified}>✓</span>
                                                    )}
                                                </h3>
                                                {artist.bio && (
                                                    <p className={styles.artistBio}>{artist.bio}</p>
                                                )}
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            </section>
                        )}

                    {/* Альбомы */}
                    {(activeTab === 'all' || activeTab === 'albums') &&
                        results?.albums &&
                        results.albums.length > 0 && (
                            <section className={styles.section}>
                                <h2 className={styles.sectionTitle}>Альбомы</h2>
                                <div className={styles.albumList}>
                                    {results.albums.map(album => (
                                        <div
                                            key={album.id}
                                            className={styles.albumRow}
                                            onClick={() => {
                                                window.location.href = `/albums/${album.id}`;
                                            }}
                                        >
                                            {album.coverPath ? (
                                                <img
                                                    src={`/uploads/${album.coverPath}`}
                                                    alt={album.title}
                                                    className={styles.albumCoverImg}
                                                />
                                            ) : (
                                                <div className={styles.albumCover}>🎵</div>
                                            )}
                                            <div className={styles.albumInfo}>
                                                <h3 className={styles.albumName}>{album.title}</h3>
                                                <p className={styles.albumMeta}>
                                                    <span
                                                        className={styles.albumArtist}
                                                        onClick={e => {
                                                            e.stopPropagation();
                                                            window.location.href = `/artist/${album.artist.id}`;
                                                        }}
                                                    >
                                                        {album.artist.artistName}
                                                    </span>
                                                    {' • '}
                                                    {album._count.tracks}{' '}
                                                    {album._count.tracks === 1
                                                        ? 'трек'
                                                        : album._count.tracks < 5
                                                          ? 'трека'
                                                          : 'треков'}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        )}

                    {/* Плейлисты */}
                    {(activeTab === 'all' || activeTab === 'playlists') &&
                        results?.playlists &&
                        results.playlists.length > 0 && (
                            <section className={styles.section}>
                                <h2 className={styles.sectionTitle}>Плейлисты</h2>
                                <div className={styles.playlistList}>
                                    {results.playlists.map(playlist => (
                                        <Link
                                            key={playlist.id}
                                            to={`/playlists/${playlist.id}`}
                                            className={styles.playlistRow}
                                        >
                                            <div className={styles.playlistCover}>🎵</div>
                                            <div className={styles.playlistInfo}>
                                                <h3 className={styles.playlistName}>
                                                    {playlist.title}
                                                </h3>
                                                <p className={styles.playlistMeta}>
                                                    {playlist._count.tracks} треков
                                                    {playlist.isPublic && ' • Публичный'}
                                                </p>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            </section>
                        )}

                    {/* Нет результатов */}
                    {trackCount === 0 &&
                        artistCount === 0 &&
                        playlistCount === 0 &&
                        albumCount === 0 && (
                            <div className={styles.empty}>
                                <p>Ничего не найдено по запросу «{query}»</p>
                                <p className={styles.emptyHint}>Попробуйте изменить запрос</p>
                            </div>
                        )}
                </div>
            )}
        </div>
    );
};

export default SearchResultsPage;

