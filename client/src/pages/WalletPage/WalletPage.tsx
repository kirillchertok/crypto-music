import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { useCallback, useState } from 'react';
import { useToast } from '../../components/ui/Toast/ToastContext';
import { useLoader } from '../../components/ui/Loader/GlobalLoader';

import { api } from '../../api/instance';
import { Button } from '../../components/ui';
import { useAppSelector } from '../../store/hooks';
import styles from './WalletPage.module.scss';

const WalletPage: React.FC = () => {
    const { publicKey, connected, signMessage, wallet } = useWallet();
    const user = useAppSelector(state => state.auth.user);
    const [isLinking, setIsLinking] = useState(false);
    const [linkedWallet, setLinkedWallet] = useState<string | null>(null);
    const toast = useToast();
    const loader = useLoader();

    const handleLinkWallet = useCallback(async () => {
        if (!connected || !publicKey || !user || !signMessage) {
            toast.showToast('error', 'Подключите кошелёк и войдите в аккаунт');
            return;
        }

        setIsLinking(true);
        loader.show();

        try {
            // Формируем сообщение для подписи
            const message = `Link wallet to account ${user.id}`;
            const messageBytes = new TextEncoder().encode(message);

            // Подписываем сообщение через Phantom
            const signature = await signMessage(messageBytes);

            // Отправляем на сервер для верификации
            void api.post('/wallet/link', {
                walletAddress: publicKey.toBase58(),
                signature: btoa(String.fromCharCode(...signature)),
                message,
            });
            setLinkedWallet(publicKey.toBase58());
            toast.showToast('success', 'Кошелёк успешно привязан');
        } catch (err) {
            console.error('Ошибка привязки кошелька:', err);
            toast.showToast('error', 'Не удалось привязать кошелёк');
        } finally {
            setIsLinking(false);
            loader.hide();
        }
    }, [connected, publicKey, user, signMessage]);

    const handleUnlinkWallet = useCallback(async () => {
        setIsLinking(true);
        loader.show();

        try {
            await api.post('/wallet/unlink');
            setLinkedWallet(null);
            toast.showToast('success', 'Кошелёк отвязан');
        } catch (err) {
            console.error('Ошибка отвязки кошелька:', err);
            toast.showToast('error', 'Не удалось отвязать кошелёк');
        } finally {
            setIsLinking(false);
            loader.hide();
        }
    }, []);

    return (
        <div className={styles.container}>
            <h1 className={styles.title}>Привязка кошелька</h1>

            <div className={styles.card}>
                <h2 className={styles.sectionTitle}>Подключение Phantom Wallet</h2>

                <div className={styles.walletSection}>
                    <WalletMultiButton className={styles.walletButton} />

                    {connected && publicKey && (
                        <div className={styles.connectedInfo}>
                            <span className={styles.connectedIcon}>✅</span>
                            <span className={styles.connectedText}>
                                Подключён: {publicKey.toBase58().slice(0, 8)}...
                                {publicKey.toBase58().slice(-6)}
                            </span>
                            {wallet && (
                                <span className={styles.walletName}>{wallet.adapter.name}</span>
                            )}
                        </div>
                    )}
                </div>

                {!connected && (
                    <p className={styles.hint}>
                        Подключите Phantom Wallet, чтобы привязать его к аккаунту
                    </p>
                )}

                <div className={styles.section}>
                    <h3 className={styles.sectionSubtitle}>Привязка к аккаунту</h3>

                    {linkedWallet ? (
                        <div className={styles.linkedInfo}>
                            <span className={styles.linkedIcon}>🔗</span>
                            <div>
                                <p className={styles.linkedText}>Кошелёк привязан</p>
                                <code className={styles.linkedAddress}>{linkedWallet}</code>
                            </div>
                            <Button
                                variant='secondary'
                                onClick={handleUnlinkWallet}
                                isLoading={isLinking}
                            >
                                Отвязать
                            </Button>
                        </div>
                    ) : (
                        <div className={styles.linkSection}>
                            <p className={styles.linkHint}>
                                При привязке вы подпишете сообщение{' '}
                                <code>Link wallet to account {user?.id}</code> для подтверждения
                                владения кошельком
                            </p>
                            <Button
                                variant='primary'
                                size='lg'
                                onClick={handleLinkWallet}
                                isLoading={isLinking}
                                disabled={!connected}
                            >
                                Привязать кошелёк
                            </Button>
                        </div>
                    )}
                </div>

                {/* Notifications handled by ToastProvider */}
            </div>
        </div>
    );
};

export default WalletPage;

