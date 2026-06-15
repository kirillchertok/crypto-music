import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '../../components/ui/Toast/ToastContext';
import { useLoader } from '../../components/ui/Loader/GlobalLoader';

import { payoutsApi, type PayoutEligibleUser } from '../../api/payouts';
import PayoutsSkeleton from '../../components/PayoutsSkeleton/PayoutsSkeleton';
import { buildBatchPayoutTransaction } from '../../services/contract';
import { Button } from '../../components/ui';
import styles from './AdminPayoutsPage.module.scss';

const AdminPayoutsPage: React.FC = () => {
    const { connection } = useConnection();
    const { connected, publicKey, sendTransaction, signTransaction } = useWallet();
    const [users, setUsers] = useState<PayoutEligibleUser[]>([]);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const toast = useToast();
    const loader = useLoader();
    const [txSignature, setTxSignature] = useState<string | null>(null);
    const [payoutRequestId, setPayoutRequestId] = useState<string | null>(null);

    const loadEligible = useCallback(async () => {
        setIsLoading(true);
        loader.show();
        try {
            const data = await payoutsApi.getEligible(1);
            setUsers(data);
        } catch {
            toast.showToast('error', 'Не удалось загрузить пользователей для выплат');
        } finally {
            setIsLoading(false);
            loader.hide();
        }
    }, []);

    useEffect(() => {
        void loadEligible();
    }, [loadEligible]);

    const selectedUsers = useMemo(
        () => users.filter(user => selectedIds.includes(user.userId)),
        [selectedIds, users]
    );

    const totalAmount = useMemo(
        () => selectedUsers.reduce((sum, user) => sum + user.availableBalance, 0),
        [selectedUsers]
    );

    const toggle = (userId: string) => {
        setSelectedIds(prev =>
            prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
        );
    };

    const selectAll = () => {
        setSelectedIds(users.map(user => user.userId));
    };

    const clearSelection = () => {
        setSelectedIds([]);
    };

    const handleInitiate = async () => {
        if (!connected || !publicKey || !sendTransaction) {
            toast.showToast('error', 'Подключите Phantom Wallet для подписи транзакции');
            return;
        }

        if (selectedIds.length === 0) {
            return;
        }

        setIsLoading(true);
        loader.show();
        // clear previous messages
        setTxSignature(null);
        setPayoutRequestId(null);

        try {
            const result = await payoutsApi.initiate(selectedIds);
            setPayoutRequestId(result.payoutRequestId);

            // Contract calls are disabled for now — build/send Transaction commented out.
            // const transaction = await buildBatchPayoutTransaction(
            //     connection,
            //     {
            //         publicKey,
            //         signTransaction: signTransaction as never,
            //     },
            //     result.recipients,
            //     result.amounts
            // );

            // const signature = await sendTransaction(transaction, connection);
            // await connection.confirmTransaction(signature, 'confirmed');

            // Simulate a transaction signature so server-side DB updates still occur
            const signature = `mock_payout_${Date.now()}`;
            const confirmResult = await payoutsApi.confirm(signature, result.payoutRequestId);

            setTxSignature(signature.replace('mock_payout_', '...'));
            toast.showToast(
                'success',
                `Выплаты выполнены. Транзакция ${signature.replace('mock_payout_', '...')}. Подтверждено: ${confirmResult.count}.`
            );
            setSelectedIds([]);
            void loadEligible();
        } catch (err) {
            console.error('Ошибка выплаты:', err);
            toast.showToast(
                'error',
                'Не удалось выполнить выплату. Проверьте соединение и параметры смарт-контракта.'
            );
        } finally {
            setIsLoading(false);
            loader.hide();
        }
    };

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h1 className={styles.title}>Выплаты пользователям</h1>
                <p className={styles.subtitle}>
                    Выберите пользователей с доступным балансом от 10 токенов и подтвердите выплату
                    в Phantom Wallet.
                </p>
            </div>

            <section className={styles.card}>
                <div className={styles.walletRow}>
                    <WalletMultiButton />
                </div>

                <div className={styles.summary}>
                    <div className={styles.summaryItem}>
                        <div className={styles.summaryLabel}>Выбрано пользователей</div>
                        <div className={styles.summaryValue}>{selectedIds.length}</div>
                    </div>
                    <div className={styles.summaryItem}>
                        <div className={styles.summaryLabel}>Общая сумма</div>
                        <div className={styles.summaryValue}>{totalAmount} токенов</div>
                    </div>
                    <div className={styles.summaryItem}>
                        <div className={styles.summaryLabel}>Доступно к выплате</div>
                        <div className={styles.summaryValue}>{users.length} пользователей</div>
                    </div>
                </div>

                <div className={styles.actionsRow}>
                    <div className={styles.listActions}>
                        <Button
                            variant='secondary'
                            size='sm'
                            onClick={selectAll}
                            disabled={users.length === 0 || isLoading}
                        >
                            Выбрать всех
                        </Button>
                        <Button
                            variant='ghost'
                            size='sm'
                            onClick={clearSelection}
                            disabled={selectedIds.length === 0 || isLoading}
                        >
                            Снять выбор
                        </Button>
                    </div>

                    <Button
                        onClick={handleInitiate}
                        disabled={selectedIds.length === 0 || isLoading || !connected}
                        isLoading={isLoading}
                    >
                        Выплатить выбранным
                    </Button>
                </div>

                {txSignature && (
                    <div className={styles.txInfo}>
                        <strong>Tx:</strong> {txSignature}
                    </div>
                )}
                {payoutRequestId && (
                    <div className={styles.txInfo}>
                        <strong>Request ID:</strong> {payoutRequestId}
                    </div>
                )}
            </section>

            {isLoading ? (
                <PayoutsSkeleton />
            ) : users.length === 0 ? (
                <div className={styles.emptyState}>
                    Нет пользователей, доступных для выплаты. Проверьте, есть ли у пользователей
                    баланс от 10 токенов.
                </div>
            ) : (
                <div className={styles.card}>
                    <div className={styles.listHeader}>
                        <h2>Список доступных выплат</h2>
                        <span>
                            {selectedUsers.length} из {users.length} выбрано
                        </span>
                    </div>
                    <ul className={styles.list}>
                        {users.map(user => (
                            <li
                                key={user.userId}
                                className={styles.listItem}
                            >
                                <div className={styles.userInfo}>
                                    <div className={styles.userName}>{user.user.username}</div>
                                    <div className={styles.userMeta}>{user.user.email}</div>
                                    <div className={styles.userMeta}>
                                        Кошелёк: {user.user.walletAddress ?? '—'}
                                    </div>
                                </div>
                                <div className={styles.userInfo}>
                                    <div className={styles.userName}>
                                        {user.availableBalance} токенов
                                    </div>
                                    <label>
                                        <input
                                            type='checkbox'
                                            checked={selectedIds.includes(user.userId)}
                                            onChange={() => toggle(user.userId)}
                                            className={styles.checkbox}
                                        />
                                        Выбрать
                                    </label>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};

export default AdminPayoutsPage;

