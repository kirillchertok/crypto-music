import { useCallback, useEffect, useState } from 'react';
import { useToast } from '../../components/ui/Toast/ToastContext';
import { useLoader } from '../../components/ui/Loader/GlobalLoader';
import { Link } from 'react-router-dom';

import { adminApi } from '../../api/admin';
import TracksSkeleton from '../../components/TracksSkeleton/TracksSkeleton';
import UsersSkeleton from '../../components/UsersSkeleton/UsersSkeleton';
import ArtistsSkeleton from '../../components/ArtistsSkeleton/ArtistsSkeleton';
import { Button } from '../../components/ui';
import DatePicker from '../../components/ui/DatePicker/DatePicker';
import { ROUTES } from '../../constants/routes';
import styles from './AdminPage.module.scss';
import AdminStatsPage from './AdminStatsPage';

type AdminTab = 'users' | 'artists' | 'tracks' | 'logs' | 'stats';

const AdminPage: React.FC = () => {
    const [activeTab, setActiveTab] = useState<AdminTab>('users');
    const [isLoading, setIsLoading] = useState(false);
    const toast = useToast();
    const loader = useLoader();

    const [users, setUsers] = useState<
        typeof adminApi.getUsers extends (...args: never[]) => Promise<infer R>
            ? Awaited<R> extends { items: (infer U)[] }
                ? U[]
                : never
            : never
    >([]);
    const [artists, setArtists] = useState<
        typeof adminApi.getArtists extends (...args: never[]) => Promise<infer R>
            ? Awaited<R> extends { items: (infer U)[] }
                ? U[]
                : never
            : never
    >([]);
    const [tracks, setTracks] = useState<
        typeof adminApi.getTracks extends (...args: never[]) => Promise<infer R>
            ? Awaited<R> extends { items: (infer U)[] }
                ? U[]
                : never
            : never
    >([]);
    const [logs, setLogs] = useState<
        typeof adminApi.getLogs extends (...args: never[]) => Promise<infer R>
            ? Awaited<R> extends { items: (infer U)[] }
                ? U[]
                : never
            : never
    >([]);

    const [filters, setFilters] = useState<Record<string, unknown>>({});
    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState<{ totalPages: number; total: number } | null>(
        null
    );

    // Фильтры для логов
    const [logEntity, setLogEntity] = useState('');
    const [logAction, setLogAction] = useState('');
    const [logDateFrom, setLogDateFrom] = useState('');
    const [logDateTo, setLogDateTo] = useState('');

    // Модалки
    const [showBanModal, setShowBanModal] = useState(false);
    const [banUserId, setBanUserId] = useState<string | null>(null);
    const [banReason, setBanReason] = useState('');

    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteTrackId, setDeleteTrackId] = useState<string | null>(null);
    const [deleteReason, setDeleteReason] = useState('');

    const [successMsg, setSuccessMsg] = useState<string | null>(null);

    const loadData = useCallback(async () => {
        if (activeTab === 'stats') {
            return;
        }
        setIsLoading(true);
        loader.show();
        try {
            switch (activeTab) {
                case 'users': {
                    const result = await adminApi.getUsers({ ...filters, page, limit: 20 });
                    setUsers(result.items);
                    setPagination({
                        totalPages: result.pagination.totalPages,
                        total: result.pagination.total,
                    });
                    break;
                }
                case 'artists': {
                    const result = await adminApi.getArtists({ ...filters, page, limit: 20 });
                    setArtists(result.items);
                    setPagination({
                        totalPages: result.pagination.totalPages,
                        total: result.pagination.total,
                    });
                    break;
                }
                case 'tracks': {
                    const result = await adminApi.getTracks({ ...filters, page, limit: 20 });
                    setTracks(result.items);
                    setPagination({
                        totalPages: result.pagination.totalPages,
                        total: result.pagination.total,
                    });
                    break;
                }
                case 'logs': {
                    const logFilters: Record<string, unknown> = { page, limit: 50 };
                    if (logEntity) logFilters.entity = logEntity;
                    if (logAction) logFilters.action = logAction;
                    if (logDateFrom) logFilters.dateFrom = logDateFrom;
                    if (logDateTo) logFilters.dateTo = logDateTo;
                    const result = await adminApi.getLogs(logFilters);
                    setLogs(result.items);
                    setPagination({
                        totalPages: result.pagination.totalPages,
                        total: result.pagination.total,
                    });
                    break;
                }
            }
        } catch (err) {
            console.error('Ошибка загрузки данных админки:', err);
            toast.showToast('error', 'Не удалось загрузить данные');
        } finally {
            setIsLoading(false);
            loader.hide();
        }
    }, [activeTab, filters, page, logEntity, logAction, logDateFrom, logDateTo]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const handleBanUser = useCallback(async () => {
        if (!banUserId) return;
        try {
            await adminApi.banUser(banUserId, banReason || undefined);
            toast.showToast('success', 'Пользователь заблокирован');
            setShowBanModal(false);
            setBanReason('');
            loadData();
        } catch (err) {
            console.error('Ошибка бана:', err);
            toast.showToast('error', 'Не удалось заблокировать пользователя');
        }
    }, [banUserId, banReason, loadData, toast]);

    const handleUnbanUser = useCallback(
        async (userId: string) => {
            try {
                await adminApi.unbanUser(userId);
                toast.showToast('success', 'Пользователь разблокирован');
                loadData();
            } catch (err) {
                console.error('Ошибка разбана:', err);
                toast.showToast('error', 'Не удалось разблокировать пользователя');
            }
        },
        [loadData, toast]
    );

    const handleDeleteTrack = useCallback(async () => {
        if (!deleteTrackId) return;
        try {
            await adminApi.deleteTrack(deleteTrackId, deleteReason || undefined);
            toast.showToast('success', 'Трек удалён');
            setShowDeleteModal(false);
            setDeleteReason('');
            loadData();
        } catch (err) {
            console.error('Ошибка удаления трека:', err);
            toast.showToast('error', 'Не удалось удалить трек');
        }
    }, [deleteTrackId, deleteReason, loadData, toast]);

    const handleCleanupOrphaned = useCallback(async () => {
        try {
            const result = await adminApi.cleanupOrphaned();
            toast.showToast('success', `Удалено ${result.count} orphaned файлов`);
        } catch (err) {
            console.error('Ошибка очистки:', err);
            toast.showToast('error', 'Не удалось очистить orphaned файлы');
        }
    }, [toast]);

    const tabs: { key: AdminTab; label: string }[] = [
        { key: 'users', label: 'Пользователи' },
        { key: 'artists', label: 'Артисты' },
        { key: 'tracks', label: 'Треки' },
        { key: 'logs', label: 'Логи' },
        { key: 'stats', label: 'Статистика' },
    ];

    return (
        <div className={styles.container}>
            <Link
                to={ROUTES.HOME}
                className={styles.backLink}
            >
                ← Назад к каталогу
            </Link>

            <div className={styles.headerRow}>
                <h1 className={styles.title}>Админ-панель</h1>
                <div className={styles.headerActions}>
                    <Link
                        to={ROUTES.ADMIN_ADMINS}
                        className={styles.linkButton}
                    >
                        Управление администраторами
                    </Link>
                    <Link
                        to={ROUTES.ADMIN_PAYOUTS}
                        className={styles.linkButton}
                    >
                        Выплаты пользователям
                    </Link>
                    <Button
                        variant='secondary'
                        size='sm'
                        onClick={handleCleanupOrphaned}
                    >
                        Очистить файлы
                    </Button>
                </div>
            </div>

            {/* Notifications handled by ToastProvider */}

            {/* Вкладки */}
            <div className={styles.tabs}>
                {tabs.map(tab => (
                    <button
                        key={tab.key}
                        type='button'
                        className={`${styles.tab} ${activeTab === tab.key ? styles.tabActive : ''}`}
                        onClick={() => {
                            setActiveTab(tab.key);
                            setFilters({});
                            setPage(1);
                            setPagination(null);
                        }}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Фильтры */}
            <div className={styles.filters}>
                {activeTab === 'users' && (
                    <>
                        <select
                            value={String(filters.isBanned ?? '')}
                            onChange={e =>
                                setFilters({
                                    isBanned: e.target.value
                                        ? e.target.value === 'true'
                                        : undefined,
                                })
                            }
                            className={styles.filterSelect}
                        >
                            <option value=''>Все</option>
                            <option value='true'>Заблокированные</option>
                            <option value='false'>Активные</option>
                        </select>
                        <select
                            value={String(filters.role ?? '')}
                            onChange={e => setFilters({ role: e.target.value || undefined })}
                            className={styles.filterSelect}
                        >
                            <option value=''>Все роли</option>
                            <option value='USER'>Пользователи</option>
                            <option value='ADMIN'>Администраторы</option>
                        </select>
                    </>
                )}

                {activeTab === 'tracks' && (
                    <select
                        value={String(filters.isActive ?? '')}
                        onChange={e =>
                            setFilters({
                                isActive: e.target.value ? e.target.value === 'true' : undefined,
                            })
                        }
                        className={styles.filterSelect}
                    >
                        <option value=''>Все</option>
                        <option value='true'>Активные</option>
                        <option value='false'>Неактивные</option>
                    </select>
                )}
            </div>

            {/* Контент */}
            {isLoading ? (
                activeTab === 'users' ? (
                    <UsersSkeleton count={8} />
                ) : activeTab === 'artists' ? (
                    <ArtistsSkeleton count={6} />
                ) : (
                    <TracksSkeleton count={5} />
                )
            ) : (
                <div className={styles.content}>
                    {/* Пользователи */}
                    {activeTab === 'users' && (
                        <table className={styles.table}>
                            <thead>
                                <tr>
                                    <th>Email</th>
                                    <th>Имя</th>
                                    <th>Роль</th>
                                    <th>Артист</th>
                                    <th>Статус</th>
                                    <th>Дата</th>
                                    <th>Действия</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.map(user => (
                                    <tr key={user.id}>
                                        <td>{user.email}</td>
                                        <td>{user.username}</td>
                                        <td>{user.role}</td>
                                        <td>{user.isArtist ? '✅' : '—'}</td>
                                        <td>
                                            {user.isBanned ? (
                                                <span className={styles.banned}>Заблокирован</span>
                                            ) : (
                                                <span className={styles.active}>Активен</span>
                                            )}
                                        </td>
                                        <td>
                                            {new Date(user.createdAt).toLocaleDateString('ru-RU')}
                                        </td>
                                        <td>
                                            {user.isBanned ? (
                                                <Button
                                                    variant='ghost'
                                                    size='sm'
                                                    onClick={() => handleUnbanUser(user.id)}
                                                >
                                                    Разбанить
                                                </Button>
                                            ) : (
                                                <Button
                                                    variant='ghost'
                                                    size='sm'
                                                    onClick={() => {
                                                        setBanUserId(user.id);
                                                        setShowBanModal(true);
                                                    }}
                                                >
                                                    Забанить
                                                </Button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}

                    {/* Артисты */}
                    {activeTab === 'artists' && (
                        <table className={styles.table}>
                            <thead>
                                <tr>
                                    <th>Имя артиста</th>
                                    <th>Email</th>
                                    <th>Username</th>
                                    <th>Верифицирован</th>
                                    <th>Статус</th>
                                    <th>Дата</th>
                                </tr>
                            </thead>
                            <tbody>
                                {artists.map(artist => (
                                    <tr key={artist.id}>
                                        <td>{artist.artistProfile.artistName}</td>
                                        <td>{artist.email}</td>
                                        <td>{artist.username}</td>
                                        <td>{artist.artistProfile.isVerified ? '✅' : '—'}</td>
                                        <td>
                                            {artist.isBanned ? (
                                                <span className={styles.banned}>Заблокирован</span>
                                            ) : (
                                                <span className={styles.active}>Активен</span>
                                            )}
                                        </td>
                                        <td>
                                            {new Date(artist.createdAt).toLocaleDateString('ru-RU')}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}

                    {/* Треки */}
                    {activeTab === 'tracks' && (
                        <table className={styles.table}>
                            <thead>
                                <tr>
                                    <th>Название</th>
                                    <th>Артист</th>
                                    <th>Жанр</th>
                                    <th>Прослушивания</th>
                                    <th>Статус</th>
                                    <th>Дата</th>
                                    <th>Действия</th>
                                </tr>
                            </thead>
                            <tbody>
                                {tracks.map(track => (
                                    <tr key={track.id}>
                                        <td>{track.title}</td>
                                        <td>{track.artist.artistName}</td>
                                        <td>{track.genre || '—'}</td>
                                        <td>{track.playsCount.toLocaleString('ru-RU')}</td>
                                        <td>
                                            {track.isActive ? (
                                                <span className={styles.active}>Активен</span>
                                            ) : (
                                                <span className={styles.inactive}>Неактивен</span>
                                            )}
                                        </td>
                                        <td>
                                            {new Date(track.createdAt).toLocaleDateString('ru-RU')}
                                        </td>
                                        <td>
                                            <Button
                                                variant='ghost'
                                                size='sm'
                                                onClick={() => {
                                                    setDeleteTrackId(track.id);
                                                    setShowDeleteModal(true);
                                                }}
                                            >
                                                Удалить
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}

                    {/* Логи */}
                    {activeTab === 'logs' && (
                        <>
                            <div className={styles.filtersRow}>
                                <select
                                    className={styles.filterSelect}
                                    value={logEntity}
                                    onChange={e => {
                                        setLogEntity(e.target.value);
                                        setPage(1);
                                    }}
                                >
                                    <option value=''>Все сущности</option>
                                    <option value='USER'>Пользователи</option>
                                    <option value='TRACK'>Треки</option>
                                    <option value='ALBUM'>Альбомы</option>
                                    <option value='PLAYLIST'>Плейлисты</option>
                                    <option value='LISTENING'>Прослушивания</option>
                                    <option value='SUBSCRIPTION'>Подписки</option>
                                </select>
                                <select
                                    className={styles.filterSelect}
                                    value={logAction}
                                    onChange={e => {
                                        setLogAction(e.target.value);
                                        setPage(1);
                                    }}
                                >
                                    <option value=''>Все действия</option>
                                    <option value='INSERT'>Создание</option>
                                    <option value='UPDATE'>Обновление</option>
                                    <option value='DELETE'>Удаление</option>
                                </select>
                                <DatePicker
                                    value={logDateFrom}
                                    onChange={date => {
                                        setLogDateFrom(date);
                                        setPage(1);
                                    }}
                                />
                                <DatePicker
                                    value={logDateTo}
                                    onChange={date => {
                                        setLogDateTo(date);
                                        setPage(1);
                                    }}
                                />
                                <Button
                                    variant='secondary'
                                    size='sm'
                                    onClick={() => {
                                        setLogEntity('');
                                        setLogAction('');
                                        setLogDateFrom('');
                                        setLogDateTo('');
                                        setPage(1);
                                    }}
                                >
                                    Сбросить
                                </Button>
                            </div>
                            <table className={styles.table}>
                                <thead>
                                    <tr>
                                        <th>Сущность</th>
                                        <th>Действие</th>
                                        <th>Пользователь</th>
                                        <th>Дата</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {logs.map(log => (
                                        <tr key={log.id}>
                                            <td>{log.entity}</td>
                                            <td>
                                                <span
                                                    className={`${styles.actionBadge} ${styles[`action${log.action}`] ?? ''}`}
                                                >
                                                    {log.action}
                                                </span>
                                            </td>
                                            <td>{log.userId || '—'}</td>
                                            <td>
                                                {new Date(log.createdAt).toLocaleString('ru-RU')}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </>
                    )}

                    {/* Статистика */}
                    {activeTab === 'stats' && <AdminStatsPage />}

                    {/* Пагинация (не для stats) */}
                    {activeTab !== 'stats' && pagination && pagination.totalPages > 1 && (
                        <div className={styles.pagination}>
                            <button
                                type='button'
                                className={styles.paginationBtn}
                                disabled={page <= 1}
                                onClick={() => {
                                    setPage(p => p - 1);
                                }}
                            >
                                ← Назад
                            </button>
                            <span className={styles.paginationInfo}>
                                Страница {page} из {pagination.totalPages} ({pagination.total}{' '}
                                записей)
                            </span>
                            <button
                                type='button'
                                className={styles.paginationBtn}
                                disabled={page >= pagination.totalPages}
                                onClick={() => {
                                    setPage(p => p + 1);
                                }}
                            >
                                Вперёд
                            </button>
                        </div>
                    )}

                    {/* Пустое состояние */}
                    {((activeTab === 'users' && users.length === 0) ||
                        (activeTab === 'artists' && artists.length === 0) ||
                        (activeTab === 'tracks' && tracks.length === 0) ||
                        (activeTab === 'logs' && logs.length === 0)) && (
                        <div className={styles.empty}>
                            <p>Нет данных</p>
                        </div>
                    )}
                </div>
            )}

            {/* Модалка бана */}
            {showBanModal && (
                <div
                    className={styles.modalOverlay}
                    onClick={() => setShowBanModal(false)}
                >
                    <div
                        className={styles.modal}
                        onClick={e => e.stopPropagation()}
                    >
                        <h2 className={styles.modalTitle}>Заблокировать пользователя</h2>
                        <textarea
                            className={styles.textarea}
                            placeholder='Причина бана (необязательно)'
                            value={banReason}
                            onChange={e => setBanReason(e.target.value)}
                        />
                        <div className={styles.modalActions}>
                            <Button
                                variant='secondary'
                                onClick={() => setShowBanModal(false)}
                            >
                                Отмена
                            </Button>
                            <Button
                                variant='primary'
                                onClick={handleBanUser}
                            >
                                Забанить
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Модалка удаления трека */}
            {showDeleteModal && (
                <div
                    className={styles.modalOverlay}
                    onClick={() => setShowDeleteModal(false)}
                >
                    <div
                        className={styles.modal}
                        onClick={e => e.stopPropagation()}
                    >
                        <h2 className={styles.modalTitle}>Удалить трек</h2>
                        <p className={styles.modalWarning}>
                            Это действие необратимо. Трек и все связанные файлы будут удалены.
                        </p>
                        <textarea
                            className={styles.textarea}
                            placeholder='Причина удаления (необязательно)'
                            value={deleteReason}
                            onChange={e => setDeleteReason(e.target.value)}
                        />
                        <div className={styles.modalActions}>
                            <Button
                                variant='secondary'
                                onClick={() => setShowDeleteModal(false)}
                            >
                                Отмена
                            </Button>
                            <Button
                                variant='primary'
                                onClick={handleDeleteTrack}
                            >
                                Удалить
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminPage;

