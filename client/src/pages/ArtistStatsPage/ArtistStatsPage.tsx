import { useCallback,useEffect, useState } from 'react';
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

import { artistBalanceApi } from '../../api/listenings';
import { Button } from '../../components/ui';
import { ROUTES } from '../../constants/routes';
import { useAppSelector } from '../../store/hooks';
import styles from './ArtistStatsPage.module.scss';

interface DailyStat {
    date: string;
    count: number;
}

interface TopTrack {
    id: string;
    title: string;
    playsCount: number;
    duration: number;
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

const ArtistStatsPage: React.FC = () => {
    const isAuthenticated = useAppSelector(state => state.auth.isAuthenticated);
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

    const loadStats = useCallback(async () => {
        setIsLoading(true);
        try {
            const [balanceData, statsData, topTracksData, uniqueData] = await Promise.all([
                artistBalanceApi.getMyBalance(),
                artistBalanceApi.getStats(daysRange),
                artistBalanceApi.getTopTracks(10),
                artistBalanceApi.getUniqueListeners(),
            ]);

            setBalance(balanceData);
            setStats(statsData);
            setTopTracks(topTracksData);
            setUniqueListeners(uniqueData.total);
        } catch (error) {
            console.error('Ошибка загрузки статистики:', error);
        } finally {
            setIsLoading(false);
        }
    }, [daysRange]);

    useEffect(() => {
        loadStats();
    }, [loadStats]);

    if (!isAuthenticated) {
        return (
            <div className={styles.container}>
                <p className={styles.error}>Для просмотра статистики необходимо войти</p>
                <Link to={ROUTES.LOGIN}>
                    <Button variant='primary'>Войти</Button>
                </Link>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className={styles.container}>
                <h1 className={styles.title}>Статистика</h1>
                <div className={styles.loading}>Загрузка...</div>
            </div>
        );
    }

    const totalPlays = stats.reduce((sum, s) => sum + s.count, 0);

    return (
        <div className={styles.container}>
            <Link
                to={ROUTES.HOME}
                className={styles.backLink}
            >
                ← Назад к каталогу
            </Link>

            <h1 className={styles.title}>Статистика</h1>

            {/* Сводка */}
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
                    <span className={styles.summaryValue}>{totalPlays}</span>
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
        </div>
    );
};

export default ArtistStatsPage;

