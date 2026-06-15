import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';

import { useCallback, useEffect, useState } from 'react';
import { useToast } from '../../components/ui/Toast/ToastContext';
import { useLoader } from '../../components/ui/Loader/GlobalLoader';
import { Link } from 'react-router-dom';

import { adminApi, type AdminUser } from '../../api/admin';
import AdminsSkeleton from '../../components/AdminsSkeleton/AdminsSkeleton';
import { buildAddAdminTransaction } from '../../services/contract';
import { Button } from '../../components/ui';

import { ROUTES } from '../../constants/routes';
import styles from '../AdminPage/AdminPage.module.scss';

const AdminAdminsPage: React.FC = () => {
    const { connection } = useConnection();
    const { connected, publicKey, sendTransaction, signTransaction } = useWallet();

    const [admins, setAdmins] = useState<AdminUser[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<AdminUser[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const toast = useToast();
    const loader = useLoader();

    const loadAdmins = useCallback(async () => {
        setIsLoading(true);
        loader.show();
        try {
            const result = await adminApi.getUsers({ role: 'ADMIN', limit: 50 });
            setAdmins(result.items);
        } catch (err) {
            console.error('Ошибка загрузки админов:', err);
            toast.showToast('error', 'Не удалось загрузить список администраторов');
        } finally {
            setIsLoading(false);
            loader.hide();
        }
    }, []);

    useEffect(() => {
        void loadAdmins();
    }, [loadAdmins]);

    const handleSearch = useCallback(async () => {
        const query = searchQuery.trim();
        if (!query) {
            setSearchResults([]);
            return;
        }

        setIsLoading(true);
        loader.show();
        // clear toasts implicitly

        try {
            const result = await adminApi.getUsers({ query, role: 'USER', limit: 20 });
            setSearchResults(result.items);
        } catch (err) {
            console.error('Ошибка поиска пользователей:', err);
            toast.showToast('error', 'Не удалось выполнить поиск пользователя');
        } finally {
            setIsLoading(false);
            loader.hide();
        }
    }, [searchQuery]);

    const handleAddAdmin = useCallback(
        async (user: AdminUser) => {
            if (!connected || !publicKey || !sendTransaction) {
                toast.showToast('error', 'Подключите Phantom Wallet для подтверждения транзакции');
                return;
            }

            setIsLoading(true);
            loader.show();

            try {
                const prepare = await adminApi.prepareAdminAddition(user.id);
                // Real contract call disabled — skip building and sending transaction
                // const transaction = await buildAddAdminTransaction(
                //     connection,
                //     {
                //         publicKey,
                //         signTransaction: signTransaction as never,
                //     },
                //     prepare.walletAddress
                // );

                // const signature = await sendTransaction(transaction, connection);
                // await connection.confirmTransaction(signature, 'confirmed');

                // Use mock signature to allow server-side confirm to proceed without on-chain tx
                const signature = `mock_add_admin_${Date.now()}`;
                await adminApi.confirmAdminAddition(prepare.walletAddress, signature);

                toast.showToast(
                    'success',
                    `Пользователь ${user.username} стал администратором (mock)`
                );
                setSearchResults([]);
                setSearchQuery('');
                void loadAdmins();
            } catch (err) {
                console.error('Ошибка добавления администратора:', err);
                toast.showToast(
                    'error',
                    'Не удалось добавить администратора. Проверьте транзакцию.'
                );
            } finally {
                setIsLoading(false);
                loader.hide();
            }
        },
        [connected, publicKey, sendTransaction, connection, loadAdmins]
    );

    return (
        <div className={styles.container}>
            <Link
                to={ROUTES.ADMIN}
                className={styles.backLink}
            >
                ← Назад в админ-панель
            </Link>

            <div className={styles.headerRow}>
                <h1 className={styles.title}>Управление администраторами</h1>
                <div className={styles.headerActions}>
                    <WalletMultiButton />
                </div>
            </div>

            {/* Notifications handled by ToastProvider */}

            <div className={styles.filters}>
                <input
                    type='text'
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder='Поиск по email или username'
                    className={`${styles.filterSelect} ${styles.filterWide}`}
                />
                <Button
                    variant='primary'
                    size='sm'
                    onClick={handleSearch}
                    disabled={!searchQuery.trim() || isLoading}
                >
                    Найти пользователя
                </Button>
            </div>

            <section className={styles.sectionSpacing}>
                <h2>Текущие администраторы</h2>
                <div className={styles.content}>
                    {isLoading ? (
                        <AdminsSkeleton count={6} />
                    ) : (
                        <table className={styles.table}>
                            <thead>
                                <tr>
                                    <th>Email</th>
                                    <th>Username</th>
                                    <th>Wallet</th>
                                    <th>Дата</th>
                                </tr>
                            </thead>
                            <tbody>
                                {admins.map(admin => (
                                    <tr key={admin.id}>
                                        <td>{admin.email}</td>
                                        <td>{admin.username}</td>
                                        <td>{admin.walletAddress || '—'}</td>
                                        <td>
                                            {new Date(admin.createdAt).toLocaleDateString('ru-RU')}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </section>

            <section>
                <h2>Результаты поиска</h2>
                {searchResults.length === 0 ? (
                    <div className={styles.empty}>
                        Введите email или username и нажмите «Найти пользователя».
                    </div>
                ) : (
                    <div className={styles.content}>
                        <table className={styles.table}>
                            <thead>
                                <tr>
                                    <th>Email</th>
                                    <th>Username</th>
                                    <th>Wallet</th>
                                    <th>Действие</th>
                                </tr>
                            </thead>
                            <tbody>
                                {searchResults.map(user => (
                                    <tr key={user.id}>
                                        <td>{user.email}</td>
                                        <td>{user.username}</td>
                                        <td>{user.walletAddress || '—'}</td>
                                        <td>
                                            <Button
                                                variant='primary'
                                                size='sm'
                                                onClick={() => handleAddAdmin(user)}
                                                disabled={!user.walletAddress || isLoading}
                                            >
                                                Добавить администратора
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
};

export default AdminAdminsPage;
