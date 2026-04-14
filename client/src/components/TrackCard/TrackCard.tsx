import { useCallback, useEffect, useState } from 'react';
import { FaCheck, FaPlay, FaPlus } from 'react-icons/fa';
import { MdPlaylistAdd } from 'react-icons/md';
import { Link } from 'react-router-dom';

import { playlistsApi } from '../../api/playlists';
import type { Playlist } from '../../types/playlist';
import type { Track } from '../../types/track';
import styles from './TrackCard.module.scss';

interface TrackCardProps {
    track: Track;
    onPlay?: (trackId: string) => void;
    showAlbum?: boolean;
    isAuthenticated?: boolean;
}

const TrackCard: React.FC<TrackCardProps> = ({ track, onPlay, showAlbum, isAuthenticated }) => {
    const [showMenu, setShowMenu] = useState(false);
    const [playlists, setPlaylists] = useState<Playlist[]>([]);
    const [isInFavorites, setIsInFavorites] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [loadingFavorites, setLoadingFavorites] = useState(true);

    // Проверяем, есть ли трек в любимых при монтировании
    useEffect(() => {
        if (!isAuthenticated) return;
        setLoadingFavorites(true);
        playlistsApi
            .getMyPlaylists()
            .then(res => {
                const favPlaylist = [...res.own, ...res.favorites].find(p => p.isDefault);
                if (favPlaylist) {
                    return playlistsApi.getOne(favPlaylist.id).then(pl => {
                        const hasTrack = pl.tracks?.some(pt => pt.track.id === track.id);
                        setIsInFavorites(!!hasTrack);
                    });
                }
            })
            .catch(() => {})
            .finally(() => setLoadingFavorites(false));
    }, [track.id, isAuthenticated]);

    const loadPlaylists = useCallback(async () => {
        if (!isAuthenticated) return;
        try {
            const response = await playlistsApi.getMyPlaylists();
            const allPlaylists = [...response.own, ...response.favorites];
            setPlaylists(allPlaylists);
        } catch {
            // ignore
        }
    }, [isAuthenticated]);

    useEffect(() => {
        if (showMenu) {
            loadPlaylists();
        }
    }, [showMenu, loadPlaylists]);

    const handlePlay = useCallback(() => {
        if (onPlay) {
            onPlay(track.id);
        }
    }, [onPlay, track.id]);

    const handleAddToPlaylist = useCallback(
        async (playlistId: string) => {
            setIsLoading(true);
            try {
                await playlistsApi.addTrack(playlistId, track.id);
            } catch {
                // ignore
            } finally {
                setIsLoading(false);
                setShowMenu(false);
            }
        },
        [track.id]
    );

    const toggleFavorite = useCallback(async () => {
        if (loadingFavorites) return;
        setIsLoading(true);
        try {
            if (isInFavorites) {
                // Удаляем из любимых
                const res = await playlistsApi.getMyPlaylists();
                const favPlaylist = [...res.own, ...res.favorites].find(p => p.isDefault);
                if (favPlaylist) {
                    await playlistsApi.removeTrack(favPlaylist.id, track.id);
                    setIsInFavorites(false);
                }
            } else {
                // Добавляем в любимые
                await playlistsApi.addToFavorite(track.id);
                setIsInFavorites(true);
            }
        } catch {
            // ignore
        } finally {
            setIsLoading(false);
        }
    }, [track.id, isInFavorites, loadingFavorites]);

    return (
        <div className={styles.card}>
            <div className={styles.coverWrapper}>
                {track.coverPath ? (
                    <img
                        src={`/uploads/${track.coverPath}`}
                        alt={track.title}
                        className={styles.cover}
                        loading='lazy'
                    />
                ) : (
                    <div className={styles.coverPlaceholder}>🎵</div>
                )}
                <button
                    type='button'
                    className={styles.playButton}
                    onClick={handlePlay}
                    aria-label={`Воспроизвести ${track.title}`}
                >
                    <FaPlay />
                </button>
            </div>

            <div className={styles.info}>
                <h3 className={styles.title}>{track.title}</h3>
                <p className={styles.artist}>
                    {showAlbum && track.album ? (
                        <>
                            <Link
                                to={`/artist/${track.artist.id}`}
                                className={styles.artistName}
                            >
                                {track.artist.artistName}
                            </Link>
                            {' • '}
                            <Link
                                to={`/albums/${track.album.id}`}
                                className={styles.album}
                            >
                                {track.album.title}
                            </Link>
                        </>
                    ) : (
                        <>
                            <Link
                                to={`/artist/${track.artist.id}`}
                                className={styles.artistName}
                            >
                                {track.artist.artistName}
                            </Link>
                            {track.artist.isVerified && <FaCheck className={styles.verified} />}
                        </>
                    )}
                </p>
                {track.genre && <span className={styles.genre}>{track.genre}</span>}
            </div>

            <div className={styles.meta}>
                <span className={styles.duration}>
                    {track.duration
                        ? `${Math.floor(track.duration / 60)}:${(track.duration % 60).toString().padStart(2, '0')}`
                        : '0:00'}
                </span>
                <span className={styles.plays}>
                    {track.playsCount
                        ? `${track.playsCount >= 1000000 ? (track.playsCount / 1000000).toFixed(1) + ' млн' : track.playsCount >= 1000 ? (track.playsCount / 1000).toFixed(1) + ' тыс' : track.playsCount} прослушиваний`
                        : ''}
                </span>
            </div>

            {isAuthenticated && (
                <div className={styles.actions}>
                    {/* Кнопка добавить/убрать из любимых */}
                    <button
                        type='button'
                        className={`${styles.quickAddBtn} ${isInFavorites ? styles.quickAddBtnActive : ''}`}
                        onClick={toggleFavorite}
                        disabled={isLoading || loadingFavorites}
                        title={
                            isInFavorites ? 'Удалить из любимых треков' : 'Добавить в любимые треки'
                        }
                    >
                        {isInFavorites ? <FaCheck /> : <FaPlus />}
                    </button>

                    {/* Dropdown с плейлистами */}
                    <div className={styles.menuWrapper}>
                        <button
                            type='button'
                            className={styles.menuBtn}
                            onClick={() => setShowMenu(!showMenu)}
                            aria-label='Добавить в плейлист'
                        >
                            <MdPlaylistAdd />
                        </button>
                        {showMenu && (
                            <>
                                <div
                                    className={styles.menuBackdrop}
                                    onClick={() => setShowMenu(false)}
                                />
                                <div className={styles.menuDropdown}>
                                    <h4 className={styles.menuTitle}>Добавить в плейлист</h4>
                                    {playlists.length > 0 ? (
                                        <ul className={styles.menuList}>
                                            {playlists.map(pl => (
                                                <li key={pl.id}>
                                                    <button
                                                        type='button'
                                                        className={styles.menuItem}
                                                        onClick={() => handleAddToPlaylist(pl.id)}
                                                    >
                                                        <span>{pl.isDefault ? '❤️' : '🎵'}</span>
                                                        <span className={styles.menuItemText}>
                                                            {pl.title}
                                                        </span>
                                                        {pl._count && (
                                                            <span className={styles.menuItemCount}>
                                                                {pl._count.tracks}
                                                            </span>
                                                        )}
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className={styles.menuEmpty}>
                                            У вас пока нет плейлистов
                                        </p>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default TrackCard;

