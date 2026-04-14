/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useState } from 'react';
import { FiBarChart2, FiEdit2, FiMusic, FiPlus, FiTrash2, FiUpload } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import {
    CartesianGrid,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';

import { albumsApi } from '../../api/albums';
import { artistsApi } from '../../api/artists';
import { artistBalanceApi } from '../../api/listenings';
import { tracksApi } from '../../api/tracks';
import EditAlbumModal from '../../components/EditAlbumModal/EditAlbumModal';
import EditTrackModal from '../../components/EditTrackModal/EditTrackModal';
import { Button } from '../../components/ui';
import { ROUTES } from '../../constants/routes';
import { useAppSelector } from '../../store/hooks';
import styles from './ArtistDashboardPage.module.scss';

interface DailyStat {
    date: string;
    count: number;
}

interface TopTrack {
    id: string;
    title: string;
    playsCount: number;
    duration: number;
    coverPath: string | null;
}

const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const formatDate = (dateStr: string): string => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
};

const ArtistDashboardPage: React.FC = () => {
    const user = useAppSelector(state => state.auth.user);
    const [artistId, setArtistId] = useState<string | null>(null);
    const [tracks, setTracks] = useState<any[]>([]);
    const [albums, setAlbums] = useState<any[]>([]);
    const [balance, setBalance] = useState<{
        totalEarned: number;
        availableBalance: number;
        totalPaid: number;
    } | null>(null);
    const [stats, setStats] = useState<DailyStat[]>([]);
    const [topTracks, setTopTracks] = useState<TopTrack[]>([]);
    const [uniqueListeners, setUniqueListeners] = useState<number>(0);
    const [isLoading, setIsLoading] = useState(true);
    const [daysRange, setDaysRange] = useState(30);

    // Модальные окна редактирования
    const [editTrackId, setEditTrackId] = useState<string | null>(null);
    const [editAlbumId, setEditAlbumId] = useState<string | null>(null);

    const loadArtistProfile = useCallback(async () => {
        const profile = await artistsApi.getMyProfile();
        if (profile) {
            setArtistId(profile.id);
            return profile.id;
        }
        setArtistId(null);
        return null;
    }, []);

    const loadData = useCallback(
        async (currentArtistId: string) => {
            setIsLoading(true);
            try {
                const [tracksRes, albumsRes, balanceData, statsData, topTracksData, uniqueData] =
                    await Promise.all([
                        tracksApi.getAll({ limit: 50 }),
                        albumsApi.getAll({ limit: 50 }),
                        artistBalanceApi.getMyBalance(),
                        artistBalanceApi.getStats(daysRange),
                        artistBalanceApi.getTopTracks(10),
                        artistBalanceApi.getUniqueListeners(),
                    ]);

                const myTracks = tracksRes.tracks.filter(
                    (t: any) => t.artistId === currentArtistId
                );
                const myAlbums = albumsRes.albums.filter(
                    (a: any) => a.artistId === currentArtistId
                );

                setTracks(myTracks);
                setAlbums(myAlbums);
                setBalance(balanceData);
                setStats(statsData);
                setTopTracks(topTracksData);
                setUniqueListeners(uniqueData.total);
            } catch (err) {
                console.error('Error loading dashboard:', err);
            } finally {
                setIsLoading(false);
            }
        },
        [daysRange]
    );

    useEffect(() => {
        const init = async () => {
            const id = await loadArtistProfile();
            if (id) {
                await loadData(id);
            } else {
                setIsLoading(false);
            }
        };

        if (user) {
            init();
        }
    }, [user, loadArtistProfile, loadData]);

    const totalPlays = tracks.reduce((sum, t) => sum + (t.playsCount || 0), 0);
    const statsTotalPlays = stats.reduce((sum, s) => sum + s.count, 0);

    if (isLoading) {
        return (
            <div className={styles.container}>
                <h1 className={styles.title}>Профиль артиста</h1>
                <div className={styles.loading}>Загрузка...</div>
            </div>
        );
    }

    if (!artistId) {
        return (
            <div className={styles.container}>
                <h1 className={styles.title}>Профиль артиста</h1>
                <div className={styles.empty}>
                    <p>Вы ещё не стали артистом</p>
                    <Link to='/become-artist'>
                        <Button variant='primary'>Стать артистом</Button>
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <div>
                    <h1 className={styles.title}>Профиль артиста</h1>
                    <p className={styles.subtitle}>
                        Управляйте своей музыкой и отслеживайте статистику
                    </p>
                </div>
                <div className={styles.actionButtons}>
                    <Link
                        to={ROUTES.UPLOAD_TRACK}
                        className={styles.actionBtn}
                    >
                        <FiUpload />
                        <span>Загрузить трек</span>
                    </Link>
                    <Link
                        to='/artist/upload-album'
                        className={styles.actionBtn}
                    >
                        <FiPlus />
                        <span>Загрузить альбом</span>
                    </Link>
                </div>
            </header>

            {/* Статистика — карточки */}
            <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                    <FiMusic className={styles.statIcon} />
                    <div className={styles.statInfo}>
                        <span className={styles.statValue}>{tracks.length}</span>
                        <span className={styles.statLabel}>Треков</span>
                    </div>
                </div>
                <div className={styles.statCard}>
                    <FiBarChart2 className={styles.statIcon} />
                    <div className={styles.statInfo}>
                        <span className={styles.statValue}>
                            {totalPlays.toLocaleString('ru-RU')}
                        </span>
                        <span className={styles.statLabel}>Прослушиваний</span>
                    </div>
                </div>
                <div className={styles.statCard}>
                    <FiPlus className={styles.statIcon} />
                    <div className={styles.statInfo}>
                        <span className={styles.statValue}>{albums.length}</span>
                        <span className={styles.statLabel}>Альбомов</span>
                    </div>
                </div>
            </div>

            {/* Сводка по балансу */}
            <div className={styles.summary}>
                <div className={styles.summaryCard}>
                    <span className={styles.summaryValue}>{balance?.totalEarned ?? 0}</span>
                    <span className={styles.summaryLabel}>Всего заработано</span>
                </div>
                <div className={styles.summaryCard}>
                    <span className={styles.summaryValue}>{balance?.availableBalance ?? 0}</span>
                    <span className={styles.summaryLabel}>Доступно к выплате</span>
                </div>
                <div className={styles.summaryCard}>
                    <span className={styles.summaryValue}>{balance?.totalPaid ?? 0}</span>
                    <span className={styles.summaryLabel}>Выплачено</span>
                </div>
                <div className={styles.summaryCard}>
                    <span className={styles.summaryValue}>{uniqueListeners}</span>
                    <span className={styles.summaryLabel}>Уникальных слушателей</span>
                </div>
                <div className={styles.summaryCard}>
                    <span className={styles.summaryValue}>{statsTotalPlays}</span>
                    <span className={styles.summaryLabel}>Прослушиваний за период</span>
                </div>
            </div>

            {/* График */}
            <div className={styles.chartSection}>
                <div className={styles.chartHeader}>
                    <h2 className={styles.chartTitle}>Прослушивания по дням</h2>
                    <div className={styles.daysSelector}>
                        {[7, 14, 30].map(days => (
                            <button
                                key={days}
                                type='button'
                                className={`${styles.daysBtn} ${daysRange === days ? styles.daysBtnActive : ''}`}
                                onClick={() => setDaysRange(days)}
                            >
                                {days} дн
                            </button>
                        ))}
                    </div>
                </div>

                {stats.length > 0 ? (
                    <div className={styles.chart}>
                        <ResponsiveContainer
                            width='100%'
                            height={300}
                        >
                            <LineChart data={stats}>
                                <CartesianGrid
                                    strokeDasharray='3 3'
                                    stroke='#333'
                                />
                                <XAxis
                                    dataKey='date'
                                    tickFormatter={formatDate}
                                    stroke='#6a6a6a'
                                    tick={{ fontSize: 12 }}
                                />
                                <YAxis
                                    stroke='#6a6a6a'
                                    tick={{ fontSize: 12 }}
                                    allowDecimals={false}
                                />
                                <Tooltip
                                    formatter={(value: unknown) => [`${value} прослушиваний`, '']}
                                    labelFormatter={(label: unknown) => formatDate(String(label))}
                                    contentStyle={{
                                        backgroundColor: '#181818',
                                        border: '1px solid #333',
                                        borderRadius: '8px',
                                        color: '#fff',
                                    }}
                                />
                                <Line
                                    type='monotone'
                                    dataKey='count'
                                    stroke='#1db954'
                                    strokeWidth={2}
                                    dot={false}
                                    activeDot={{ r: 6 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                ) : (
                    <div className={styles.chartEmpty}>
                        <p>Нет данных о прослушиваниях за выбранный период</p>
                    </div>
                )}
            </div>

            {/* Топ треков */}
            <div className={styles.topTracks}>
                <h2 className={styles.topTracksTitle}>Топ треков</h2>
                {topTracks.length > 0 ? (
                    <div className={styles.topTracksList}>
                        {topTracks.map((track, index) => (
                            <div
                                key={track.id}
                                className={styles.topTrackRow}
                            >
                                <span className={styles.topTrackRank}>{index + 1}</span>
                                {track.coverPath ? (
                                    <img
                                        src={`/uploads/${track.coverPath}`}
                                        alt={track.title}
                                        className={styles.topTrackCover}
                                    />
                                ) : (
                                    <div className={styles.topTrackPlaceholder}>🎵</div>
                                )}
                                <div className={styles.topTrackInfo}>
                                    <h3 className={styles.topTrackTitle}>{track.title}</h3>
                                    <span className={styles.topTrackDuration}>
                                        {formatDuration(track.duration)}
                                    </span>
                                </div>
                                <span className={styles.topTrackPlays}>
                                    {track.playsCount.toLocaleString('ru-RU')} прослушиваний
                                </span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className={styles.empty}>
                        <p>Треков пока нет</p>
                    </div>
                )}
            </div>

            {/* Треки */}
            <section className={styles.section}>
                <div className={styles.sectionHeader}>
                    <h2 className={styles.sectionTitle}>Мои треки</h2>
                    <Link
                        to={ROUTES.UPLOAD_TRACK}
                        className={styles.linkBtn}
                    >
                        + Добавить
                    </Link>
                </div>
                {tracks.length > 0 ? (
                    <div className={styles.list}>
                        {tracks.map(track => (
                            <div
                                key={track.id}
                                className={styles.listItem}
                            >
                                <div className={styles.itemContent}>
                                    {track.coverPath ? (
                                        <img
                                            src={`/uploads/${track.coverPath}`}
                                            alt={track.title}
                                            className={styles.listItemCover}
                                        />
                                    ) : (
                                        <div className={styles.listItemPlaceholder}>🎵</div>
                                    )}
                                    <div className={styles.itemInfo}>
                                        <h3 className={styles.itemTitle}>{track.title}</h3>
                                        <span className={styles.itemMeta}>
                                            {track.playsCount.toLocaleString('ru-RU')} прослушиваний
                                            {track.genre && ` • ${track.genre}`}
                                        </span>
                                    </div>
                                </div>
                                <div className={styles.itemActions}>
                                    <button
                                        type='button'
                                        className={styles.iconBtn}
                                        onClick={() => setEditTrackId(track.id)}
                                        title='Редактировать'
                                    >
                                        <FiEdit2 />
                                    </button>
                                    <button
                                        type='button'
                                        className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
                                        onClick={async () => {
                                            if (window.confirm(`Удалить трек "${track.title}"?`)) {
                                                try {
                                                    await tracksApi.delete(track.id);
                                                    setTracks(prev =>
                                                        prev.filter(t => t.id !== track.id)
                                                    );
                                                } catch {
                                                    alert('Не удалось удалить трек');
                                                }
                                            }
                                        }}
                                        title='Удалить'
                                    >
                                        <FiTrash2 />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className={styles.empty}>
                        <p>У вас пока нет треков</p>
                        <Link
                            to={ROUTES.UPLOAD_TRACK}
                            className={styles.emptyLink}
                        >
                            Загрузить первый трек
                        </Link>
                    </div>
                )}
            </section>

            {/* Альбомы */}
            <section className={styles.section}>
                <div className={styles.sectionHeader}>
                    <h2 className={styles.sectionTitle}>Мои альбомы</h2>
                    <Link
                        to='/artist/upload-album'
                        className={styles.linkBtn}
                    >
                        + Добавить
                    </Link>
                </div>
                {albums.length > 0 ? (
                    <div className={styles.list}>
                        {albums.map(album => (
                            <div
                                key={album.id}
                                className={styles.listItem}
                            >
                                {album.coverPath ? (
                                    <img
                                        src={`/uploads/${album.coverPath}`}
                                        alt={album.title}
                                        className={styles.listItemCover}
                                    />
                                ) : (
                                    <div className={styles.listItemPlaceholder}>💿</div>
                                )}
                                <Link
                                    to={`/albums/${album.id}`}
                                    className={styles.itemLink}
                                    onClick={e => e.stopPropagation()}
                                >
                                    <div className={styles.itemInfo}>
                                        <h3 className={styles.itemTitle}>{album.title}</h3>
                                        <span className={styles.itemMeta}>
                                            {album.releaseDate
                                                ? new Date(album.releaseDate).getFullYear()
                                                : ''}
                                        </span>
                                    </div>
                                </Link>
                                <div className={styles.itemActions}>
                                    <button
                                        type='button'
                                        className={styles.iconBtn}
                                        onClick={() => setEditAlbumId(album.id)}
                                        title='Редактировать'
                                    >
                                        <FiEdit2 />
                                    </button>
                                    <button
                                        type='button'
                                        className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
                                        onClick={async () => {
                                            if (
                                                window.confirm(`Удалить альбом "${album.title}"?`)
                                            ) {
                                                try {
                                                    await albumsApi.delete(album.id);
                                                    setAlbums(prev =>
                                                        prev.filter(a => a.id !== album.id)
                                                    );
                                                    setEditAlbumId(null);
                                                } catch {
                                                    alert('Не удалось удалить альбом');
                                                }
                                            }
                                        }}
                                        title='Удалить'
                                    >
                                        <FiTrash2 />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className={styles.empty}>
                        <p>У вас пока нет альбомов</p>
                        <Link
                            to='/artist/upload-album'
                            className={styles.emptyLink}
                        >
                            Создать первый альбом
                        </Link>
                    </div>
                )}
            </section>

            {/* Модалка редактирования трека */}
            {editTrackId && (
                <EditTrackModal
                    track={tracks.find(t => t.id === editTrackId)!}
                    onClose={() => setEditTrackId(null)}
                    onSuccess={async () => {
                        setEditTrackId(null);
                        if (artistId) await loadData(artistId);
                    }}
                />
            )}

            {/* Модалка редактирования альбома */}
            {editAlbumId && (
                <EditAlbumModal
                    album={albums.find(a => a.id === editAlbumId)!}
                    onClose={() => setEditAlbumId(null)}
                    onSuccess={async () => {
                        setEditAlbumId(null);
                        if (artistId) await loadData(artistId);
                    }}
                    onDelete={async () => {
                        if (!editAlbumId) return;
                        try {
                            await albumsApi.delete(editAlbumId);
                            setAlbums(prev => prev.filter(a => a.id !== editAlbumId));
                            setEditAlbumId(null);
                        } catch {
                            alert('Не удалось удалить альбом');
                        }
                    }}
                />
            )}
        </div>
    );
};

export default ArtistDashboardPage;

