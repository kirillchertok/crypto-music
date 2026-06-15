import { useCallback, useEffect, useState } from 'react';
import { useToast } from '../../components/ui/Toast/ToastContext';
import { useLoader } from '../../components/ui/Loader/GlobalLoader';
import { FiArrowLeft } from 'react-icons/fi';
import { Link } from 'react-router-dom';

import { usersApi } from '../../api/users';
import { Button, Input } from '../../components/ui';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { updateUser } from '../../store/slices/authSlice';
import styles from './ProfileSettingsPage.module.scss';

const ProfileSettingsPage: React.FC = () => {
    const { user } = useAppSelector(state => state.auth);
    const dispatch = useAppDispatch();

    const [username, setUsername] = useState('');
    const [email] = useState(user?.email || '');
    const [phone, setPhone] = useState('');
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [location, setLocation] = useState('');
    const [twoFaEnabled, setTwoFaEnabled] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const toast = useToast();
    const loader = useLoader();

    // Загружаем данные пользователя из Redux при монтировании
    useEffect(() => {
        if (user) {
            setUsername(user.username || '');
            setPhone(user.phone || '');
            setFirstName(user.firstName || '');
            setLastName(user.lastName || '');
            setLocation(user.location || '');
        }
    }, [user]);

    const handleSave = useCallback(async () => {
        setIsSaving(true);
        setError(null);
        setSuccessMsg(null);
        loader.show();
        try {
            const response = await usersApi.updateProfile({
                username,
                phone,
                firstName,
                lastName,
                location,
            });

            // Обновляем данные пользователя в Redux
            dispatch(updateUser(response.user));
            toast.showToast('success', 'Данные успешно сохранены');
        } catch (err) {
            console.error('Error saving profile:', err);
            toast.showToast('error', 'Не удалось сохранить данные');
        } finally {
            setIsSaving(false);
            loader.hide();
        }
    }, [username, phone, firstName, lastName, location, dispatch]);

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <Link
                    to='/profile'
                    className={styles.backBtn}
                >
                    <FiArrowLeft />
                    <span>Назад к профилю</span>
                </Link>
                <h1 className={styles.title}>Настройки профиля</h1>
            </header>

            {/* Notifications handled by ToastProvider */}

            <div className={styles.card}>
                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>Основные данные</h2>
                    <div className={styles.form}>
                        <Input
                            label='Имя пользователя'
                            type='text'
                            value={username}
                            onChange={e => setUsername(e.target.value)}
                            placeholder='username'
                        />
                        <Input
                            label='Email'
                            type='email'
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            placeholder='email@example.com'
                            disabled
                        />
                    </div>
                </section>

                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>Личная информация</h2>
                    <div className={styles.form}>
                        <Input
                            label='Имя'
                            type='text'
                            value={firstName}
                            onChange={e => setFirstName(e.target.value)}
                            placeholder='Иван'
                        />
                        <Input
                            label='Фамилия'
                            type='text'
                            value={lastName}
                            onChange={e => setLastName(e.target.value)}
                            placeholder='Иванов'
                        />
                        <Input
                            label='Телефон'
                            type='tel'
                            value={phone}
                            onChange={e => setPhone(e.target.value)}
                            placeholder='+375 (29) 123-45-67'
                        />
                        <Input
                            label='Место жительства'
                            type='text'
                            value={location}
                            onChange={e => setLocation(e.target.value)}
                            placeholder='Минск, Беларусь'
                        />
                    </div>
                </section>

                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>Безопасность</h2>
                    <div className={styles.twoFaSection}>
                        <div className={styles.twoFaInfo}>
                            <h3 className={styles.twoFaTitle}>Двухфакторная аутентификация</h3>
                            <p className={styles.twoFaDesc}>
                                Дополнительный уровень защиты для вашего аккаунта. (В разработке)
                            </p>
                        </div>
                        <label className={styles.toggleLabel}>
                            <input
                                type='checkbox'
                                checked={twoFaEnabled}
                                onChange={e => setTwoFaEnabled(e.target.checked)}
                                disabled
                            />
                            <span className={styles.toggleText}>
                                {twoFaEnabled ? 'Включена' : 'Выключена'}
                            </span>
                        </label>
                    </div>
                </section>

                <div className={styles.actions}>
                    <Button
                        variant='primary'
                        size='lg'
                        onClick={handleSave}
                        isLoading={isSaving}
                    >
                        Сохранить изменения
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default ProfileSettingsPage;

