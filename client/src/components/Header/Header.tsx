import { FiLogOut, FiMusic, FiUser } from 'react-icons/fi';
import { FiUploadCloud } from 'react-icons/fi';
import { FiBarChart2 } from 'react-icons/fi';
import { FiShield } from 'react-icons/fi';
import { FiCreditCard } from 'react-icons/fi';
import { HiOutlineHome } from 'react-icons/hi';
import { RiPlayListFill } from 'react-icons/ri';
import { Link, useLocation } from 'react-router-dom';

import { ROUTES } from '../../constants/routes';
import type { RootState } from '../../store';
import { clearPersistedAuth } from '../../store/clearPersistedAuth';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { logout } from '../../store/slices/authSlice';
import { stop } from '../../store/slices/playerSlice';
import SearchBar from '../SearchBar/SearchBar';
import styles from './Header.module.scss';

const Header: React.FC = () => {
    const dispatch = useAppDispatch();
    const location = useLocation();
    const { isAuthenticated, user } = useAppSelector((state: RootState) => state.auth);

    const handleLogout = async () => {
        dispatch(stop());
        dispatch(logout());
        await clearPersistedAuth();
        window.location.href = ROUTES.LOGIN;
    };

    const isAdmin = user?.role === 'ADMIN';
    const isArtist = user?.isArtist === true;

    // На каких страницах показывать полный хедер
    const isAuthPage = [ROUTES.LOGIN, ROUTES.REGISTER].includes(location.pathname as never);

    if (isAuthPage) {
        return null;
    }

    return (
        <header className={styles.header}>
            <div className={styles.left}>
                <Link
                    to={ROUTES.HOME}
                    className={styles.logo}
                >
                    CryptoMusic
                </Link>
            </div>

            <nav className={styles.nav}>
                <Link
                    to={ROUTES.HOME}
                    className={styles.navLink}
                    title='Главная'
                >
                    <HiOutlineHome />
                    <span>Главная</span>
                </Link>
                <Link
                    to={ROUTES.CATALOG}
                    className={styles.navLink}
                    title='Каталог'
                >
                    <FiMusic />
                    <span>Каталог</span>
                </Link>

                {isAuthenticated && (
                    <>
                        <Link
                            to={ROUTES.PLAYLISTS}
                            className={styles.navLink}
                            title='Плейлисты'
                        >
                            <RiPlayListFill />
                            <span>Плейлисты</span>
                        </Link>
                        {isArtist && (
                            <Link
                                to={ROUTES.UPLOAD_TRACK}
                                className={styles.navLink}
                                title='Загрузить трек'
                            >
                                <FiUploadCloud />
                                <span>Загрузить трек</span>
                            </Link>
                        )}
                        {isArtist && (
                            <Link
                                to={ROUTES.ARTIST_DASHBOARD}
                                className={styles.navLink}
                                title='Профиль артиста'
                            >
                                <FiBarChart2 />
                                <span>Профиль артиста</span>
                            </Link>
                        )}
                    </>
                )}

                {isAdmin && (
                    <Link
                        to={ROUTES.ADMIN}
                        className={`${styles.navLink} ${styles.adminLink}`}
                        title='Админ-панель'
                    >
                        <FiShield />
                        <span>Админ-панель</span>
                    </Link>
                )}
            </nav>

            <div className={styles.center}>
                <SearchBar />
            </div>

            <div className={styles.right}>
                {!isAuthenticated ? (
                    <Link
                        to={ROUTES.LOGIN}
                        className={styles.loginBtn}
                    >
                        Войти
                    </Link>
                ) : (
                    <>
                        <Link
                            to={ROUTES.SUBSCRIPTION}
                            className={styles.iconBtn}
                            title='Подписка'
                        >
                            <FiCreditCard />
                        </Link>
                        <Link
                            to='/profile'
                            className={styles.iconBtn}
                            title='Профиль'
                        >
                            <FiUser />
                        </Link>
                        <button
                            type='button'
                            className={styles.iconBtn}
                            onClick={handleLogout}
                            title='Выйти'
                        >
                            <FiLogOut />
                        </button>
                    </>
                )}
            </div>
        </header>
    );
};

export default Header;

