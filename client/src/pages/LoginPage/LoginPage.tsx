import { yupResolver } from '@hookform/resolvers/yup';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import * as yup from 'yup';

import { authApi } from '../../api/auth';
import { Button, Input } from '../../components/ui';
import { useAppDispatch } from '../../store/hooks';
import { login } from '../../store/slices/authSlice';
import styles from './LoginPage.module.scss';

const schema = yup.object({
    identifier: yup
        .string()
        .test('email-or-phone', 'Введите email или телефон', value => {
            if (!value) return false;
            return value.includes('@') || value.startsWith('+');
        })
        .required('Обязательно'),
    password: yup
        .string()
        .min(6, 'Пароль должен содержать минимум 6 символов')
        .required('Пароль обязателен для заполнения'),
});

type LoginFormData = yup.InferType<typeof schema>;

const LoginPage: React.FC = () => {
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const [loginError, setLoginError] = useState<string | null>(null);

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<LoginFormData>({
        resolver: yupResolver(schema),
        mode: 'onBlur',
    });

    const onSubmit = async (data: LoginFormData) => {
        setLoginError(null);
        try {
            const response = await authApi.login({
                identifier: data.identifier,
                password: data.password,
            });

            dispatch(login({ user: response.user, tokens: response }));
            navigate('/');
        } catch (error: unknown) {
            console.error('Ошибка входа:', error);
            const apiError = error as { response?: { data?: { message?: string | string[] } } };
            const message = apiError.response?.data?.message;
            if (Array.isArray(message)) {
                setLoginError(message.join(', '));
            } else if (typeof message === 'string') {
                setLoginError(message);
            } else {
                setLoginError('Неверный email/телефон или пароль');
            }
        }
    };

    return (
        <div className={styles.container}>
            <div className={styles.card}>
                <h1 className={styles.title}>Вход</h1>

                {loginError && <div className={styles.errorBanner}>{loginError}</div>}

                <form
                    onSubmit={handleSubmit(onSubmit)}
                    className={styles.form}
                    noValidate
                >
                    <Input
                        label='Email или телефон'
                        type='text'
                        placeholder='example@mail.com или +375...'
                        error={errors.identifier?.message}
                        {...register('identifier')}
                    />

                    <Input
                        label='Пароль'
                        type='password'
                        placeholder='Введите пароль'
                        error={errors.password?.message}
                        {...register('password')}
                    />

                    <Button
                        type='submit'
                        variant='primary'
                        size='lg'
                        fullWidth
                        isLoading={isSubmitting}
                    >
                        Войти
                    </Button>
                </form>

                <p className={styles.footerText}>
                    Нет аккаунта?{' '}
                    <Link
                        to='/register'
                        className={styles.link}
                    >
                        Зарегистрироваться
                    </Link>
                </p>
            </div>
        </div>
    );
};

export default LoginPage;

