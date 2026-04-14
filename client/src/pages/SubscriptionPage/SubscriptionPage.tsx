import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { useCallback,useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { api } from '../../api/instance';
import { Button } from '../../components/ui';
import { ROUTES } from '../../constants/routes';
import { useAppSelector } from '../../store/hooks';
import styles from './SubscriptionPage.module.scss';

interface SubscriptionPrice {
    usd: number;
    sol: number;
    rate: number;
}

const SubscriptionPage: React.FC = () => {
    const { connected, publicKey } = useWallet();
    const isAuthenticated = useAppSelector(state => state.auth.isAuthenticated);
    const navigate = useNavigate();

    const [price, setPrice] = useState<SubscriptionPrice | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    useEffect(() => {
        api.get('/subscriptions/price')
            .then(({ data }) => setPrice(data))
            .catch(() => {});
    }, []);

    const handleSubscribe = useCallback(async () => {
        if (!connected || !publicKey) {
            setError('Подключите кошелёк');
            return;
        }

        setIsLoading(true);
        setError(null);
        setSuccess(null);

        try {
            // Для демо — мок транзакции
            // В реальности здесь вызов смарт-контракта
            const mockSignature = 'mock_signature_' + Date.now();

            await api.post('/subscriptions/verify', {
                signature: mockSignature,
                walletAddress: publicKey.toBase58(),
            });

            setSuccess('Подписка успешно оформлена!');
            setTimeout(() => navigate(ROUTES.HOME), 2000);
        } catch (err) {
            console.error('Ошибка оплаты:', err);
            setError('Не удалось оформить подписку');
        } finally {
            setIsLoading(false);
        }
    }, [connected, publicKey, navigate]);

    if (!isAuthenticated) {
        return (
            <div className={styles.container}>
                <p className={styles.error}>Войдите в аккаунт для оформления подписки</p>
                <Link to={ROUTES.LOGIN}>
                    <Button variant='primary'>Войти</Button>
                </Link>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <Link
                to={ROUTES.HOME}
                className={styles.backLink}
            >
                ← Назад к каталогу
            </Link>

            <h1 className={styles.title}>Оформление подписки</h1>

            <div className={styles.card}>
                <div className={styles.priceSection}>
                    <h2 className={styles.priceLabel}>Стоимость подписки</h2>
                    {price ? (
                        <div className={styles.priceInfo}>
                            <span className={styles.usdPrice}>${price.usd}/мес</span>
                            <span className={styles.solPrice}>≈ {price.sol} SOL</span>
                            <span className={styles.rate}>Курс: {price.rate} SOL/USD</span>
                        </div>
                    ) : (
                        <div className={styles.loading}>Загрузка цены...</div>
                    )}
                </div>

                <div className={styles.walletSection}>
                    <h3 className={styles.sectionTitle}>Подключите кошелёк</h3>
                    <WalletMultiButton className={styles.walletButton} />

                    {connected && publicKey && (
                        <p className={styles.connectedText}>
                            Подключён: {publicKey.toBase58().slice(0, 8)}...
                            {publicKey.toBase58().slice(-6)}
                        </p>
                    )}
                </div>

                <div className={styles.features}>
                    <h3 className={styles.featuresTitle}>Что даёт подписка:</h3>
                    <ul className={styles.featuresList}>
                        <li>✅ Прослушивание музыки</li>
                        <li>✅ Загрузка собственных треков</li>
                        <li>✅ Создание плейлистов</li>
                        <li>✅ Получение токенов за прослушивания</li>
                        <li>✅ Расширенная статистика</li>
                    </ul>
                </div>

                <Button
                    variant='primary'
                    size='lg'
                    fullWidth
                    onClick={handleSubscribe}
                    isLoading={isLoading}
                    disabled={!connected}
                >
                    Оплатить подписку
                </Button>

                {!connected && <p className={styles.hint}>Подключите Phantom Wallet для оплаты</p>}

                {error && <div className={styles.error}>{error}</div>}
                {success && <div className={styles.success}>{success}</div>}
            </div>
        </div>
    );
};

export default SubscriptionPage;

