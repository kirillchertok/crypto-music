import { Link } from 'react-router-dom';

import { ROUTES } from '../../constants/routes';
import styles from './NotFoundPage.module.scss';

const NotFoundPage: React.FC = () => {
    return (
        <div className={styles.container}>
            <div className={styles.content}>
                <span className={styles.code}>404</span>
                <h1 className={styles.title}>Страница не найдена</h1>
                <p className={styles.description}>
                    Страница, которую вы ищете, не существует или была перемещена.
                </p>
                <Link
                    to={ROUTES.HOME}
                    className={styles.backButton}
                >
                    Вернуться на главную
                </Link>
            </div>
        </div>
    );
};

export default NotFoundPage;
