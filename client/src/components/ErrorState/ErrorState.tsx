import { FiAlertCircle, FiRefreshCw } from 'react-icons/fi';

import styles from './ErrorState.module.scss';

interface ErrorStateProps {
    title?: string;
    message?: string;
    onRetry?: () => void;
}

const ErrorState: React.FC<ErrorStateProps> = ({
    title = 'Произошла ошибка',
    message = 'Не удалось загрузить данные. Попробуйте ещё раз.',
    onRetry,
}) => {
    return (
        <div className={styles.container}>
            <FiAlertCircle className={styles.icon} />
            <h2 className={styles.title}>{title}</h2>
            <p className={styles.message}>{message}</p>
            {onRetry && (
                <button
                    type='button'
                    className={styles.retryButton}
                    onClick={onRetry}
                >
                    <FiRefreshCw />
                    <span>Повторить</span>
                </button>
            )}
        </div>
    );
};

export default ErrorState;
