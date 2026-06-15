import styles from './LogsSkeleton.module.scss';

const LogsSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => {
    return (
        <div className={styles.skeletonList}>
            {Array.from({ length: count }).map((_, i) => (
                <div
                    key={i}
                    className={styles.skeletonItem}
                >
                    <div className={`${styles.line} ${styles.lineLeft} ${styles.pulse}`} />
                    <div className={`${styles.line} ${styles.lineRight} ${styles.pulse}`} />
                </div>
            ))}
        </div>
    );
};

export default LogsSkeleton;
