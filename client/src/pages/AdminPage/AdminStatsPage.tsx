/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useState } from 'react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';

import { adminStatsApi } from '../../api/adminStats';
import ErrorState from '../../components/ErrorState/ErrorState';
import styles from './AdminStatsPage.module.scss';

const COLORS = [
    '#1db954',
    '#1ed760',
    '#2ade70',
    '#3ee880',
    '#5ef090',
    '#7ef5a0',
    '#9ef8b0',
    '#befac0',
];

const AdminStatsPage: React.FC = () => {
    const [isLoading, setIsLoading] = useState(true);
    const [stats, setStats] = useState<any>(null);

    const loadStats = useCallback(async () => {
        setIsLoading(true);
        try {
            const data = await adminStatsApi.getOverview();
            setStats(data);
        } catch {
            // ignore
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        loadStats();
    }, [loadStats]);

    if (isLoading) {
        return <div className={styles.loading}>Загрузка статистики...</div>;
    }

    if (!stats) {
        return (
            <ErrorState
                title='Не удалось загрузить статистику'
                message='Произошла ошибка при загрузке данных'
                onRetry={loadStats}
            />
        );
    }

    return (
        <div className={styles.container}>
            <h2 className={styles.title}>Общая статистика</h2>

            {/* Сводка */}
            <div className={styles.summaryGrid}>
                <div className={styles.summaryCard}>
                    <span className={styles.summaryValue}>{stats.totalUsers ?? 0}</span>
                    <span className={styles.summaryLabel}>Пользователей</span>
                </div>
                <div className={styles.summaryCard}>
                    <span className={styles.summaryValue}>{stats.totalArtists ?? 0}</span>
                    <span className={styles.summaryLabel}>Артистов</span>
                </div>
                <div className={styles.summaryCard}>
                    <span className={styles.summaryValue}>{stats.totalTracks ?? 0}</span>
                    <span className={styles.summaryLabel}>Треков</span>
                </div>
                <div className={styles.summaryCard}>
                    <span className={styles.summaryValue}>{stats.totalPlaylists ?? 0}</span>
                    <span className={styles.summaryLabel}>Плейлистов</span>
                </div>
                <div className={styles.summaryCard}>
                    <span className={styles.summaryValue}>{stats.totalListenings ?? 0}</span>
                    <span className={styles.summaryLabel}>Прослушиваний</span>
                </div>
                <div className={styles.summaryCard}>
                    <span className={styles.summaryValue}>{stats.totalCompletions ?? 0}</span>
                    <span className={styles.summaryLabel}>Завершённых</span>
                </div>
            </div>

            {/* График: прослушивания по дням */}
            {stats.listeningsByDay && stats.listeningsByDay.length > 0 && (
                <div className={styles.chartSection}>
                    <h3 className={styles.chartTitle}>Прослушивания по дням (30 дней)</h3>
                    <ResponsiveContainer
                        width='100%'
                        height={300}
                    >
                        <BarChart data={stats.listeningsByDay}>
                            <CartesianGrid
                                strokeDasharray='3 3'
                                stroke='#333'
                            />
                            <XAxis
                                dataKey='date'
                                stroke='#6a6a6a'
                                tick={{ fontSize: 11 }}
                            />
                            <YAxis
                                stroke='#6a6a6a'
                                tick={{ fontSize: 11 }}
                                allowDecimals={false}
                            />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: '#181818',
                                    border: '1px solid #333',
                                    borderRadius: '8px',
                                    color: '#fff',
                                }}
                            />
                            <Bar
                                dataKey='count'
                                fill='#1db954'
                                radius={[4, 4, 0, 0]}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            )}

            {/* График: треки по жанрам */}
            {stats.tracksByGenre && stats.tracksByGenre.length > 0 && (
                <div className={styles.chartSection}>
                    <h3 className={styles.chartTitle}>Треки по жанрам</h3>
                    <ResponsiveContainer
                        width='100%'
                        height={300}
                    >
                        <BarChart
                            data={stats.tracksByGenre}
                            layout='vertical'
                        >
                            <CartesianGrid
                                strokeDasharray='3 3'
                                stroke='#333'
                            />
                            <XAxis
                                type='number'
                                stroke='#6a6a6a'
                                tick={{ fontSize: 11 }}
                                allowDecimals={false}
                            />
                            <YAxis
                                type='category'
                                dataKey='genre'
                                stroke='#6a6a6a'
                                tick={{ fontSize: 11 }}
                                width={100}
                            />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: '#181818',
                                    border: '1px solid #333',
                                    borderRadius: '8px',
                                    color: '#fff',
                                }}
                            />
                            <Bar
                                dataKey='count'
                                radius={[0, 4, 4, 0]}
                            >
                                {stats.tracksByGenre.map((_entry: any, index: number) => (
                                    <Cell
                                        key={index}
                                        fill={COLORS[index % COLORS.length]}
                                    />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            )}

            {/* График: топ артистов по прослушиваниям */}
            {stats.topArtistsByPlays && stats.topArtistsByPlays.length > 0 && (
                <div className={styles.chartSection}>
                    <h3 className={styles.chartTitle}>Топ артистов по прослушиваниям</h3>
                    <ResponsiveContainer
                        width='100%'
                        height={300}
                    >
                        <BarChart data={stats.topArtistsByPlays}>
                            <CartesianGrid
                                strokeDasharray='3 3'
                                stroke='#333'
                            />
                            <XAxis
                                dataKey='name'
                                stroke='#6a6a6a'
                                tick={{ fontSize: 10 }}
                                interval={0}
                                angle={-30}
                                textAnchor='end'
                                height={60}
                            />
                            <YAxis
                                stroke='#6a6a6a'
                                tick={{ fontSize: 11 }}
                                allowDecimals={false}
                            />
                            <Tooltip
                                formatter={(value: unknown) => [`${value} прослушиваний`, '']}
                                contentStyle={{
                                    backgroundColor: '#181818',
                                    border: '1px solid #333',
                                    borderRadius: '8px',
                                    color: '#fff',
                                }}
                            />
                            <Bar
                                dataKey='plays'
                                fill='#1db954'
                                radius={[4, 4, 0, 0]}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            )}

            {/* Pie: статусы прослушиваний */}
            {stats.listeningStatusDistribution && stats.listeningStatusDistribution.length > 0 && (
                <div className={styles.chartSection}>
                    <h3 className={styles.chartTitle}>Распределение статусов прослушиваний</h3>
                    <ResponsiveContainer
                        width='100%'
                        height={300}
                    >
                        <PieChart>
                            <Pie
                                data={stats.listeningStatusDistribution}
                                dataKey='count'
                                nameKey='status'
                                cx='50%'
                                cy='50%'
                                outerRadius={100}
                                label={({ status, count }: any) => `${status}: ${count}`}
                            >
                                {stats.listeningStatusDistribution.map(
                                    (_entry: any, index: number) => (
                                        <Cell
                                            key={index}
                                            fill={COLORS[index % COLORS.length]}
                                        />
                                    )
                                )}
                            </Pie>
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: '#181818',
                                    border: '1px solid #333',
                                    borderRadius: '8px',
                                    color: '#fff',
                                }}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            )}
        </div>
    );
};

export default AdminStatsPage;

