import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { useCallback, useEffect, useState } from 'react';
import { buildSubscribeTransaction } from '../../services/contract';
import { useToast } from '../../components/ui/Toast/ToastContext';
import { useLoader } from '../../components/ui/Loader/GlobalLoader';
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
    const { connected, publicKey, signTransaction } = useWallet();
    const { connection } = useConnection();
    const isAuthenticated = useAppSelector(state => state.auth.isAuthenticated);
    const navigate = useNavigate();

    const [price, setPrice] = useState<SubscriptionPrice | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const toast = useToast();
    const loader = useLoader();

    useEffect(() => {
        api.get('/subscriptions/price')
            .then(({ data }) => setPrice(data))
            .catch(() => {});
    }, []);

    const handleSubscribe = useCallback(async () => {
        if (!connected || !publicKey) {
            toast.showToast('error', 'Подключите кошелёк');
            return;
        }

        setIsLoading(true);
        loader.show();

        try {
            // Build/sign/send to blockchain is disabled — skip on-chain transaction
            // const transaction = await buildSubscribeTransaction(
            //     connection,
            //     {
            //         publicKey,
            //         signTransaction: signTransaction as never,
            //     },
            //     1
            // );

            // const signedTransaction = await signTransaction!(transaction);
            // const signatureBytes = signedTransaction.signatures[0]?.signature;
            // const mockSignature = signatureBytes
            //     ? btoa(String.fromCharCode(...signatureBytes))
            //     : `mock_signature_${Date.now()}`;

            const mockSignature = `mock_subscription_${Date.now()}`;

            await api.post('/subscriptions/verify', {
                signature: mockSignature,
                walletAddress: publicKey.toBase58(),
            });

            toast.showToast('success', 'Подписка успешно оформлена!');
            setTimeout(() => navigate(ROUTES.HOME), 2000);
        } catch (err) {
            console.error('Ошибка оплаты:', err);
            toast.showToast('error', 'Не удалось оформить подписку');
        } finally {
            setIsLoading(false);
            loader.hide();
        }
    }, [connected, publicKey, navigate, connection, signTransaction, toast, loader]);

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

                {/* Notifications handled by ToastProvider */}
            </div>
        </div>
    );
};

export default SubscriptionPage;

