import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import { authApi } from '../../api/auth';
import LoginPage from './LoginPage';

// Mock modules
const mockDispatch = jest.fn();
const mockNavigate = jest.fn();

jest.mock('../../api/auth', () => ({
    authApi: {
        login: jest.fn(),
    },
}));

jest.mock('../../store/hooks', () => ({
    useAppDispatch: () => mockDispatch,
}));

jest.mock('react-router-dom', () => {
    const actual = jest.requireActual('react-router-dom');
    return {
        ...actual,
        useNavigate: () => mockNavigate,
    };
});

const mockAuthApi = authApi as jest.Mocked<typeof authApi>;

const renderWithRouter = (ui: React.ReactElement) => {
    return render(<MemoryRouter>{ui}</MemoryRouter>);
};

describe('LoginPage', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('должен рендерить заголовок "Вход"', () => {
        renderWithRouter(<LoginPage />);
        expect(screen.getByRole('heading', { name: 'Вход' })).toBeInTheDocument();
    });

    it('должен рендерить поле Email или телефон', () => {
        renderWithRouter(<LoginPage />);
        expect(screen.getByLabelText('Email или телефон')).toBeInTheDocument();
    });

    it('должен рендерить поле Пароль', () => {
        renderWithRouter(<LoginPage />);
        expect(screen.getByLabelText('Пароль')).toBeInTheDocument();
    });

    it('должен рендерить кнопку "Войти"', () => {
        renderWithRouter(<LoginPage />);
        expect(screen.getByRole('button', { name: 'Войти' })).toBeInTheDocument();
    });

    it('должен рендерить ссылку на регистрацию', () => {
        renderWithRouter(<LoginPage />);
        expect(screen.getByRole('link', { name: 'Зарегистрироваться' })).toHaveAttribute(
            'href',
            '/register'
        );
    });

    describe('валидация формы', () => {
        it('должен показывать ошибку когда identifier пустой', async () => {
            renderWithRouter(<LoginPage />);

            const submitBtn = screen.getByRole('button', { name: 'Войти' });
            await userEvent.click(submitBtn);

            await waitFor(() => {
                expect(screen.getByText('Введите email или телефон')).toBeInTheDocument();
            });
        });

        it('должен показывать ошибку когда пароль пустой', async () => {
            renderWithRouter(<LoginPage />);

            const identifierInput = screen.getByLabelText('Email или телефон');
            await userEvent.type(identifierInput, 'test@example.com');

            const submitBtn = screen.getByRole('button', { name: 'Войти' });
            await userEvent.click(submitBtn);

            await waitFor(() => {
                // Yup validation shows min length error since "test@example.com" passes identifier validation
                expect(screen.getByText(/минимум 6 символов/i)).toBeInTheDocument();
            });
        });

        it('должен показывать ошибку когда пароль меньше 6 символов', async () => {
            renderWithRouter(<LoginPage />);

            const identifierInput = screen.getByLabelText('Email или телефон');
            await userEvent.type(identifierInput, 'test@example.com');

            const passwordInput = screen.getByLabelText('Пароль');
            await userEvent.type(passwordInput, '12345');

            const submitBtn = screen.getByRole('button', { name: 'Войти' });
            await userEvent.click(submitBtn);

            await waitFor(() => {
                expect(screen.getByText(/минимум 6 символов/i)).toBeInTheDocument();
            });
        });

        it('должен принимать валидный email', async () => {
            renderWithRouter(<LoginPage />);

            const identifierInput = screen.getByLabelText('Email или телефон');
            await userEvent.type(identifierInput, 'test@example.com');

            await userEvent.tab();

            await waitFor(() => {
                expect(screen.queryByText('Введите email или телефон')).not.toBeInTheDocument();
            });
        });

        it('должен принимать валидный телефон', async () => {
            renderWithRouter(<LoginPage />);

            const identifierInput = screen.getByLabelText('Email или телефон');
            await userEvent.type(identifierInput, '+375291234567');

            await userEvent.tab();

            await waitFor(() => {
                expect(screen.queryByText('Введите email или телефон')).not.toBeInTheDocument();
            });
        });
    });

    describe('отправка формы', () => {
        it('должен вызывать login API с правильными данными', async () => {
            const mockResponse = {
                user: {
                    id: 'user-1',
                    email: 'test@example.com',
                    username: 'testuser',
                    role: 'USER' as const,
                    isArtist: false,
                    avatarPath: null,
                    firstName: null,
                    lastName: null,
                    location: null,
                    phone: null,
                },
                accessToken: 'access-token',
                refreshToken: 'refresh-token',
            };
            mockAuthApi.login.mockResolvedValue(mockResponse);

            renderWithRouter(<LoginPage />);

            const identifierInput = screen.getByLabelText('Email или телефон');
            await userEvent.type(identifierInput, 'test@example.com');

            const passwordInput = screen.getByLabelText('Пароль');
            await userEvent.type(passwordInput, 'password123');

            const submitBtn = screen.getByRole('button', { name: 'Войти' });
            await userEvent.click(submitBtn);

            await waitFor(() => {
                expect(mockAuthApi.login).toHaveBeenCalledWith({
                    identifier: 'test@example.com',
                    password: 'password123',
                });
            });
        });

        it('должен вызывать dispatch с login action при успешном входе', async () => {
            const mockResponse = {
                user: {
                    id: 'user-1',
                    email: 'test@example.com',
                    username: 'testuser',
                    role: 'USER' as const,
                    isArtist: false,
                    avatarPath: null,
                    firstName: null,
                    lastName: null,
                    location: null,
                    phone: null,
                },
                accessToken: 'access-token',
                refreshToken: 'refresh-token',
            };
            mockAuthApi.login.mockResolvedValue(mockResponse);

            renderWithRouter(<LoginPage />);

            const identifierInput = screen.getByLabelText('Email или телефон');
            await userEvent.type(identifierInput, 'test@example.com');

            const passwordInput = screen.getByLabelText('Пароль');
            await userEvent.type(passwordInput, 'password123');

            await userEvent.click(screen.getByRole('button', { name: 'Войти' }));

            await waitFor(() => {
                expect(mockDispatch).toHaveBeenCalled();
            });
        });

        it('должен навигировать на главную после успешного входа', async () => {
            const mockResponse = {
                user: {
                    id: 'user-1',
                    email: 'test@example.com',
                    username: 'testuser',
                    role: 'USER' as const,
                    isArtist: false,
                    avatarPath: null,
                    firstName: null,
                    lastName: null,
                    location: null,
                    phone: null,
                },
                accessToken: 'access-token',
                refreshToken: 'refresh-token',
            };
            mockAuthApi.login.mockResolvedValue(mockResponse);

            renderWithRouter(<LoginPage />);

            const identifierInput = screen.getByLabelText('Email или телефон');
            await userEvent.type(identifierInput, 'test@example.com');

            const passwordInput = screen.getByLabelText('Пароль');
            await userEvent.type(passwordInput, 'password123');

            await userEvent.click(screen.getByRole('button', { name: 'Войти' }));

            await waitFor(() => {
                expect(mockNavigate).toHaveBeenCalledWith('/');
            });
        });
    });
});

