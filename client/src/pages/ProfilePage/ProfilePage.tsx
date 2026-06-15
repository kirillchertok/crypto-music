/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from 'react';
import { FiSettings } from 'react-icons/fi';
import { FiPlus } from 'react-icons/fi';
import { HiOutlineCreditCard } from 'react-icons/hi';
import { Link } from 'react-router-dom';

import { userBalanceApi, type UserBalanceResponse } from '../../api/listenings';
import { useAppSelector } from '../../store/hooks';
import styles from './ProfilePage.module.scss';

const ProfilePage: React.FC = () => {
    const { isAuthenticated, user } = useAppSelector(state => state.auth);
    const [balance, setBalance] = useState<UserBalanceResponse | null>(null);

    // Wallet state from user object
    const walletAddress = (user as any)?.walletAddress || null;

    useEffect(() => {
        if (!isAuthenticated || !user) {
            return;
        }

        const loadBalance = async () => {
            try {
                const data = await userBalanceApi.getMyBalance();
                setBalance(data);
            } catch {
                setBalance(null);
            }
        };

        void loadBalance();
    }, [isAuthenticated, user]);

    if (!isAuthenticated || !user) {
        return <div className={styles.container}>Пожалуйста, войдите в аккаунт</div>;
    }

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <h1 className={styles.title}>Профиль</h1>
                <Link
                    to='/profile/settings'
                    className={styles.settingsBtn}
                    title='Настройки'
                >
                    <FiSettings />
                    <span>Настройки</span>
                </Link>
            </header>

            <div className={styles.card}>
                <div className={styles.avatarSection}>
                    <div className={styles.avatarWrapper}>
                        {(user as any).avatarPath ? (
                            <img
                                src={`/uploads/${(user as any).avatarPath}`}
                                alt='Аватар'
                                className={styles.avatarImg}
                            />
                        ) : (
                            <div className={styles.avatar}>
                                {user.username.charAt(0).toUpperCase()}
                            </div>
                        )}
                    </div>
                    <h2 className={styles.username}>{user.username}</h2>
                    <span className={styles.role}>
                        {user.role === 'ADMIN' ? 'Администратор' : 'Пользователь'}
                    </span>
                </div>

                <div className={styles.info}>
                    <div className={styles.section}>
                        <h3 className={styles.sectionTitle}>Личная информация</h3>
                        <div className={styles.field}>
                            <span className={styles.label}>Email</span>
                            <span className={styles.value}>{user.email}</span>
                        </div>
                        {user.firstName && (
                            <div className={styles.field}>
                                <span className={styles.label}>Имя</span>
                                <span className={styles.value}>{user.firstName}</span>
                            </div>
                        )}
                        {user.lastName && (
                            <div className={styles.field}>
                                <span className={styles.label}>Фамилия</span>
                                <span className={styles.value}>{user.lastName}</span>
                            </div>
                        )}
                        {user.location && (
                            <div className={styles.field}>
                                <span className={styles.label}>Место жительства</span>
                                <span className={styles.value}>{user.location}</span>
                            </div>
                        )}
                        {user.isArtist && (
                            <div className={styles.field}>
                                <span className={styles.label}>Артист</span>
                                <span className={`${styles.value} ${styles.success}`}>Да</span>
                            </div>
                        )}
                    </div>

                    <div className={styles.section}>
                        <h3 className={styles.sectionTitle}>Баланс токенов</h3>
                        <div className={styles.field}>
                            <span className={styles.label}>Доступно к выплате</span>
                            <span className={styles.value}>{balance?.availableBalance ?? 0}</span>
                        </div>
                        <div className={styles.field}>
                            <span className={styles.label}>Всего заработано</span>
                            <span className={styles.value}>{balance?.totalEarned ?? 0}</span>
                        </div>
                    </div>

                    <div className={styles.section}>
                        <h3 className={styles.sectionTitle}>Кошелёк</h3>
                        {walletAddress ? (
                            <div className={styles.walletConnected}>
                                <HiOutlineCreditCard className={styles.walletIcon} />
                                <div>
                                    <p className={styles.walletStatus}>Подключён</p>
                                    <code className={styles.walletAddress}>
                                        {walletAddress.slice(0, 10)}...{walletAddress.slice(-8)}
                                    </code>
                                </div>
                            </div>
                        ) : (
                            <div className={styles.walletNotConnected}>
                                <p>Кошелёк не подключён</p>
                                <Link
                                    to='/settings/wallet'
                                    className={styles.linkBtn}
                                >
                                    Подключить
                                </Link>
                            </div>
                        )}
                    </div>

                    {!user.isArtist && (
                        <Link
                            to='/become-artist'
                            className={styles.becomeArtistBtn}
                        >
                            <FiPlus />
                            <span>Стать исполнителем</span>
                        </Link>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ProfilePage;

