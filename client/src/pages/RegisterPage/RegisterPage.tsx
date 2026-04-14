/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/exhaustive-deps */
import { useCallback, useState } from 'react';
import { FiCheck, FiChevronLeft, FiChevronRight, FiUser } from 'react-icons/fi';
import { Link, useNavigate } from 'react-router-dom';

import { authApi } from '../../api/auth';
import { Button, Input } from '../../components/ui';
import { ROUTES } from '../../constants/routes';
import { useAppDispatch } from '../../store/hooks';
import { login } from '../../store/slices/authSlice';
import styles from './RegisterPage.module.scss';

const RegisterPage: React.FC = () => {
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const [step, setStep] = useState(1);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const [formData, setFormData] = useState({
        email: '',
        phone: '',
        username: '',
        password: '',
        confirmPassword: '',
        firstName: '',
        lastName: '',
        location: '',
    });

    const handleChange = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData(prev => ({ ...prev, [field]: e.target.value }));
        setErrors(prev => ({ ...prev, [field]: '' }));
    };

    const validateStep1 = (): boolean => {
        const newErrors: Record<string, string> = {};
        if (!formData.email && !formData.phone) {
            newErrors.emailOrPhone = 'Укажите email или телефон';
        }
        if (formData.email && !formData.email.includes('@')) {
            newErrors.email = 'Неверный формат email';
        }
        if (formData.username.length < 3) {
            newErrors.username = 'Минимум 3 символа';
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const validateStep2 = (): boolean => {
        const newErrors: Record<string, string> = {};
        if (formData.password.length < 6) {
            newErrors.password = 'Минимум 6 символов';
        }
        if (formData.password !== formData.confirmPassword) {
            newErrors.confirmPassword = 'Пароли не совпадают';
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleNext1 = useCallback(() => {
        if (validateStep1()) {
            setStep(2);
        }
    }, [formData]);

    const handleNext2 = useCallback(() => {
        if (validateStep2()) {
            setStep(3);
        }
    }, [formData]);

    const handleRegister = useCallback(async () => {
        setIsSubmitting(true);
        setErrors({});
        try {
            await authApi.register({
                email: formData.email || undefined,
                phone: formData.phone || undefined,
                username: formData.username,
                password: formData.password,
                firstName: formData.firstName || undefined,
                lastName: formData.lastName || undefined,
                location: formData.location || undefined,
            });

            const loginResponse = await authApi.login({
                identifier: formData.email || formData.phone,
                password: formData.password,
            });

            dispatch(login({ user: loginResponse.user, tokens: loginResponse }));
            navigate(ROUTES.HOME);
        } catch (error: any) {
            setErrors({ submit: error.response?.data?.message || 'Ошибка регистрации' });
        } finally {
            setIsSubmitting(false);
        }
    }, [dispatch, formData, navigate]);

    const handleBack = useCallback(() => {
        setStep(prev => Math.max(1, prev - 1));
    }, []);

    return (
        <div className={styles.container}>
            <div className={styles.card}>
                <h1 className={styles.title}>Регистрация</h1>

                {/* Индикатор шагов */}
                <div className={styles.steps}>
                    {[1, 2, 3].map(s => (
                        <div
                            key={s}
                            className={`${styles.step} ${s <= step ? styles.stepActive : ''}`}
                        >
                            <div className={styles.stepCircle}>{s < step ? <FiCheck /> : s}</div>
                        </div>
                    ))}
                </div>

                {/* Ошибка */}
                {errors.submit && <div className={styles.errorBanner}>{errors.submit}</div>}

                {/* Шаг 1: Основная информация */}
                {step === 1 && (
                    <div className={styles.form}>
                        <Input
                            label='Email'
                            type='email'
                            placeholder='example@mail.com'
                            error={errors.email}
                            value={formData.email}
                            onChange={handleChange('email')}
                        />
                        <p className={styles.orText}>или</p>
                        <Input
                            label='Телефон'
                            type='tel'
                            placeholder='+375 (29) 123-45-67'
                            error={errors.phone}
                            value={formData.phone}
                            onChange={handleChange('phone')}
                        />
                        {errors.emailOrPhone && (
                            <p className={styles.fieldError}>{errors.emailOrPhone}</p>
                        )}
                        <Input
                            label='Имя пользователя'
                            type='text'
                            placeholder='username'
                            error={errors.username}
                            value={formData.username}
                            onChange={handleChange('username')}
                        />
                        <Button
                            type='button'
                            variant='primary'
                            size='lg'
                            fullWidth
                            onClick={handleNext1}
                        >
                            Далее <FiChevronRight />
                        </Button>
                    </div>
                )}

                {/* Шаг 2: Пароль */}
                {step === 2 && (
                    <div className={styles.form}>
                        <Input
                            label='Пароль'
                            type='password'
                            placeholder='Минимум 6 символов'
                            error={errors.password}
                            value={formData.password}
                            onChange={handleChange('password')}
                        />
                        <Input
                            label='Подтвердите пароль'
                            type='password'
                            placeholder='Повторите пароль'
                            error={errors.confirmPassword}
                            value={formData.confirmPassword}
                            onChange={handleChange('confirmPassword')}
                        />
                        <div className={styles.navButtons}>
                            <Button
                                type='button'
                                variant='secondary'
                                onClick={handleBack}
                            >
                                <FiChevronLeft /> Назад
                            </Button>
                            <Button
                                type='button'
                                variant='primary'
                                size='lg'
                                onClick={handleNext2}
                            >
                                Далее <FiChevronRight />
                            </Button>
                        </div>
                    </div>
                )}

                {/* Шаг 3: Личная информация */}
                {step === 3 && (
                    <div className={styles.form}>
                        <Input
                            label='Имя'
                            type='text'
                            placeholder='Иван'
                            value={formData.firstName}
                            onChange={handleChange('firstName')}
                        />
                        <Input
                            label='Фамилия'
                            type='text'
                            placeholder='Иванов'
                            value={formData.lastName}
                            onChange={handleChange('lastName')}
                        />
                        <Input
                            label='Место жительства'
                            type='text'
                            placeholder='Минск, Беларусь'
                            value={formData.location}
                            onChange={handleChange('location')}
                        />
                        <div className={styles.navButtons}>
                            <Button
                                type='button'
                                variant='secondary'
                                onClick={handleBack}
                            >
                                <FiChevronLeft /> Назад
                            </Button>
                            <Button
                                type='button'
                                variant='primary'
                                size='lg'
                                isLoading={isSubmitting}
                                onClick={handleRegister}
                            >
                                <FiUser /> Зарегистрироваться
                            </Button>
                        </div>
                    </div>
                )}

                <p className={styles.footerText}>
                    Уже есть аккаунт?{' '}
                    <Link
                        to={ROUTES.LOGIN}
                        className={styles.link}
                    >
                        Войти
                    </Link>
                </p>
            </div>
        </div>
    );
};

export default RegisterPage;

