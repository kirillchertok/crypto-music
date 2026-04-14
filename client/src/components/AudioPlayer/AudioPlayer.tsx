import { useCallback, useEffect, useRef, useState } from 'react';
import { FaCheck, FaPause, FaPlay, FaPlus } from 'react-icons/fa';
import {
    FiHeart,
    FiRepeat,
    FiShuffle,
    FiSkipBack,
    FiSkipForward,
    FiVolume2,
    FiVolumeX,
    FiX,
} from 'react-icons/fi';
import { MdPlaylistAdd } from 'react-icons/md';
import { Link } from 'react-router-dom';

import { playlistsApi } from '../../api/playlists';
import { type Playlist } from '../../types/playlist';
import { useHeartbeat } from '../../hooks/useHeartbeat';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
    next as nextTrack,
    pause,
    prev as prevTrack,
    resume,
    setTime,
    setVolume,
    stop as stopPlayer,
    toggleRepeat,
    toggleShuffle,
} from '../../store/slices/playerSlice';
import styles from './AudioPlayer.module.scss';

const formatTime = (seconds: number): string => {
    if (!seconds || isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const AudioPlayer: React.FC = () => {
    const dispatch = useAppDispatch();
    const { currentTrack, isPlaying, shuffle, repeat, volume, currentTime, duration } =
        useAppSelector(state => state.player);
    const isAuthenticated = useAppSelector(state => state.auth.isAuthenticated);

    const audioRef = useRef<HTMLAudioElement | null>(null);
    const prevTrackRef = useRef<typeof currentTrack>(null);
    const [isSeeking, setIsSeeking] = useState(false);
    const [localVolume, setLocalVolume] = useState(volume);
    const prevVolumeRef = useRef(volume);

    // Состояние для любимых треков
    const [isInFavorites, setIsInFavorites] = useState(false);
    const [favLoading, setFavLoading] = useState(false);

    // Состояние для плейлистов
    const [showPlaylistMenu, setShowPlaylistMenu] = useState(false);
    const [playlists, setPlaylists] = useState<Playlist[]>([]);
    const [addedToPlaylist, setAddedToPlaylist] = useState(false);
    const [playlistLoading, setPlaylistLoading] = useState(false);

    const { endHeartbeat } = useHeartbeat();

    // Загрузка плейлистов при открытии меню
    useEffect(() => {
        if (showPlaylistMenu && isAuthenticated) {
            playlistsApi
                .getMyPlaylists()
                .then(res => {
                    // Исключаем плейлист любимых треков (isDefault)
                    const all = [...res.own, ...res.favorites].filter(p => !p.isDefault);
                    setPlaylists(all);
                })
                .catch(() => setPlaylists([]));
        }
    }, [showPlaylistMenu, isAuthenticated]);

    // Проверка, есть ли трек в избранных
    useEffect(() => {
        if (!isAuthenticated || !currentTrack) return;
        playlistsApi
            .getMyPlaylists()
            .then(res => {
                const favPlaylist = [...res.own, ...res.favorites].find(p => p.isDefault);
                if (favPlaylist) {
                    // Проверяем есть ли трек в плейлисте
                    playlistsApi.getOne(favPlaylist.id).then(pl => {
                        const hasTrack = pl.tracks?.some(pt => pt.track.id === currentTrack.id);
                        setIsInFavorites(!!hasTrack);
                    });
                }
            })
            .catch(() => {});
    }, [currentTrack?.id, isAuthenticated]);

    // Инициализация audio элемента (один раз)
    useEffect(() => {
        if (!audioRef.current) {
            const audio = new Audio();
            audioRef.current = audio;
            audio.volume = volume;

            audio.addEventListener('timeupdate', () => {
                if (!isSeeking && audioRef.current) {
                    dispatch(
                        setTime({
                            currentTime: audioRef.current.currentTime,
                            duration: audioRef.current.duration || 0,
                        })
                    );
                }
            });

            audio.addEventListener('ended', () => {
                endHeartbeat();
                dispatch(nextTrack());
            });

            audio.addEventListener('error', e => {
                console.error('Audio error:', e);
                dispatch(pause());
            });

            audio.addEventListener('loadedmetadata', () => {
                if (audioRef.current) {
                    dispatch(
                        setTime({
                            currentTime: 0,
                            duration: audioRef.current.duration || 0,
                        })
                    );
                }
            });
        }

        return () => {
            // Не очищаем audioRef при размонтировании компонента
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Обновляем громкость из Redux
    useEffect(() => {
        if (audioRef.current) {
            audioRef.current.volume = volume;
            setLocalVolume(volume);
        }
    }, [volume]);

    // Смена трека
    useEffect(() => {
        if (!audioRef.current || !currentTrack) return;

        const audio = audioRef.current;
        const prevTrackPath = prevTrackRef.current?.filePath;
        const newTrackPath = currentTrack.filePath;

        if (prevTrackPath === newTrackPath) return;

        prevTrackRef.current = currentTrack;
        endHeartbeat();

        const audioUrl = `/uploads/${newTrackPath}`;
        audio.src = audioUrl;
        audio.load();

        if (isPlaying) {
            audio.play().catch(() => {
                dispatch(pause());
            });
        }
    }, [currentTrack, dispatch, isPlaying, endHeartbeat]);

    // Управление воспроизведением
    useEffect(() => {
        if (!audioRef.current || !currentTrack) return;

        const audio = audioRef.current;

        if (isPlaying) {
            audio.play().catch(() => {
                dispatch(pause());
            });
        } else {
            audio.pause();
        }
    }, [isPlaying, currentTrack, dispatch]);

    const handlePlayPause = useCallback(() => {
        if (isPlaying) {
            dispatch(pause());
        } else {
            dispatch(resume());
        }
    }, [isPlaying, dispatch]);

    const handleNext = useCallback(() => {
        endHeartbeat();
        dispatch(nextTrack());
    }, [dispatch, endHeartbeat]);

    const handlePrev = useCallback(() => {
        endHeartbeat();
        dispatch(prevTrack());
    }, [dispatch, endHeartbeat]);

    const toggleMute = useCallback(() => {
        if (!audioRef.current) return;

        if (volume > 0) {
            prevVolumeRef.current = volume;
            dispatch(setVolume(0));
        } else {
            dispatch(setVolume(prevVolumeRef.current || 0.7));
        }
    }, [volume, dispatch]);

    const handleVolumeChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const newVolume = parseFloat(e.target.value);
            setLocalVolume(newVolume);
            dispatch(setVolume(newVolume));
        },
        [dispatch]
    );

    const handleSeek = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const time = parseFloat(e.target.value);
            dispatch(setTime({ currentTime: time }));
        },
        [dispatch]
    );

    const handleSeekStart = useCallback(() => {
        setIsSeeking(true);
    }, []);

    const handleSeekEnd = useCallback(() => {
        setIsSeeking(false);
        if (audioRef.current && currentTime >= 0) {
            audioRef.current.currentTime = currentTime;
        }
    }, [currentTime]);

    const handleClose = useCallback(() => {
        endHeartbeat();
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.src = '';
        }
        dispatch(stopPlayer());
    }, [dispatch, endHeartbeat]);

    // Добавить/удалить из любимых
    const toggleFavorite = useCallback(async () => {
        if (!currentTrack || !isAuthenticated) return;
        setFavLoading(true);
        try {
            if (isInFavorites) {
                // Удаляем из любимых
                const res = await playlistsApi.getMyPlaylists();
                const favPlaylist = [...res.own, ...res.favorites].find(p => p.isDefault);
                if (favPlaylist) {
                    await playlistsApi.removeTrack(favPlaylist.id, currentTrack.id);
                    setIsInFavorites(false);
                }
            } else {
                // Добавляем в любимые
                await playlistsApi.addToFavorite(currentTrack.id);
                setIsInFavorites(true);
            }
        } catch (err) {
            console.error('Ошибка обновления избранного:', err);
        } finally {
            setFavLoading(false);
        }
    }, [currentTrack, isAuthenticated, isInFavorites]);

    // Добавить в плейлист
    const addToPlaylist = useCallback(
        async (playlistId: string) => {
            if (!currentTrack) return;
            setPlaylistLoading(true);
            try {
                await playlistsApi.addTrack(playlistId, currentTrack.id);
                setAddedToPlaylist(true);
                setTimeout(() => setAddedToPlaylist(false), 2000);
                setShowPlaylistMenu(false);
            } catch (err) {
                console.error('Ошибка добавления в плейлист:', err);
            } finally {
                setPlaylistLoading(false);
            }
        },
        [currentTrack]
    );

    if (!currentTrack) {
        return null;
    }

    const repeatTitle =
        repeat === 'one' ? 'Повтор трека' : repeat === 'all' ? 'Повтор всех' : 'Без повтора';

    return (
        <div className={styles.player}>
            {/* Информация о треке */}
            <div className={styles.trackInfo}>
                <img
                    src={`/uploads/${currentTrack.coverPath}`}
                    alt={currentTrack.title}
                    className={styles.cover}
                />
                <div className={styles.info}>
                    <h4 className={styles.title}>{currentTrack.title}</h4>
                    <Link
                        to={`/artist/${currentTrack.artist.id}`}
                        className={styles.artist}
                    >
                        {currentTrack.artist.artistName}
                    </Link>
                </div>
            </div>

            {/* Управление */}
            <div className={styles.controls}>
                <div className={styles.controlButtons}>
                    <button
                        type='button'
                        className={`${styles.controlBtn} ${shuffle ? styles.active : ''}`}
                        onClick={() => dispatch(toggleShuffle())}
                        title='Перемешать'
                    >
                        <FiShuffle />
                    </button>
                    <button
                        type='button'
                        className={styles.controlBtn}
                        onClick={handlePrev}
                        title='Предыдущий'
                    >
                        <FiSkipBack />
                    </button>
                    <button
                        type='button'
                        className={styles.playBtn}
                        onClick={handlePlayPause}
                        title={isPlaying ? 'Пауза' : 'Воспроизвести'}
                    >
                        {isPlaying ? <FaPause /> : <FaPlay />}
                    </button>
                    <button
                        type='button'
                        className={styles.controlBtn}
                        onClick={handleNext}
                        title='Следующий'
                    >
                        <FiSkipForward />
                    </button>
                    <button
                        type='button'
                        className={`${styles.controlBtn} ${repeat !== 'none' ? styles.active : ''}`}
                        onClick={() => dispatch(toggleRepeat())}
                        title={repeatTitle}
                    >
                        <FiRepeat />
                    </button>
                </div>

                {/* Прогресс */}
                <div className={styles.progress}>
                    <span className={styles.time}>{formatTime(currentTime)}</span>
                    <input
                        type='range'
                        className={styles.progressBar}
                        min={0}
                        max={duration || 100}
                        step={0.1}
                        value={currentTime}
                        onChange={handleSeek}
                        onMouseDown={handleSeekStart}
                        onMouseUp={handleSeekEnd}
                        onTouchStart={handleSeekStart}
                        onTouchEnd={handleSeekEnd}
                    />
                    <span className={styles.time}>{formatTime(duration)}</span>
                </div>
            </div>

            {/* Действия и громкость */}
            <div className={styles.rightSection}>
                {isAuthenticated && (
                    <div className={styles.actionButtons}>
                        {/* Любимые треки */}
                        <button
                            type='button'
                            className={`${styles.actionBtn} ${isInFavorites ? styles.actionBtnActive : ''}`}
                            onClick={toggleFavorite}
                            disabled={favLoading}
                            title={isInFavorites ? 'Удалить из любимых' : 'Добавить в любимые'}
                        >
                            {isInFavorites ? <FaCheck /> : <FaPlus />}
                        </button>

                        {/* Плейлисты */}
                        <div className={styles.playlistWrapper}>
                            <button
                                type='button'
                                className={`${styles.actionBtn} ${addedToPlaylist ? styles.actionBtnActive : ''}`}
                                onClick={() => setShowPlaylistMenu(!showPlaylistMenu)}
                                disabled={playlistLoading}
                                title='Добавить в плейлист'
                            >
                                <MdPlaylistAdd />
                            </button>
                            {showPlaylistMenu && (
                                <>
                                    <div
                                        className={styles.playlistBackdrop}
                                        onClick={() => setShowPlaylistMenu(false)}
                                    />
                                    <div className={styles.playlistDropdown}>
                                        <h4 className={styles.playlistTitle}>
                                            Добавить в плейлист
                                        </h4>
                                        {playlists.length > 0 ? (
                                            <ul className={styles.playlistList}>
                                                {playlists.map(pl => (
                                                    <li key={pl.id}>
                                                        <button
                                                            type='button'
                                                            className={styles.playlistItem}
                                                            onClick={() => addToPlaylist(pl.id)}
                                                        >
                                                            <span>🎵</span>
                                                            <span
                                                                className={styles.playlistItemText}
                                                            >
                                                                {pl.title}
                                                            </span>
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : (
                                            <p className={styles.playlistEmpty}>
                                                У вас пока нет плейлистов
                                            </p>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                )}

                {/* Громкость */}
                <div className={styles.volume}>
                    <button
                        type='button'
                        className={styles.volumeIcon}
                        onClick={toggleMute}
                        title={volume === 0 ? 'Включить звук' : 'Выключить звук'}
                    >
                        {volume === 0 ? <FiVolumeX /> : <FiVolume2 />}
                    </button>
                    <input
                        type='range'
                        className={styles.volumeBar}
                        min={0}
                        max={1}
                        step={0.01}
                        value={localVolume}
                        onChange={handleVolumeChange}
                    />
                </div>

                {/* Кнопка закрытия */}
                <button
                    type='button'
                    className={styles.closeBtn}
                    onClick={handleClose}
                    title='Закрыть плеер'
                >
                    <FiX />
                </button>
            </div>
        </div>
    );
};

export default AudioPlayer;

