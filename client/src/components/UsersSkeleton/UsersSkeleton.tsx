import styles from './UsersSkeleton.module.scss';

const UsersSkeleton: React.FC<{ count?: number }> = ({ count = 8 }) => {
    return (
        <div className={styles.skeletonList}>
            {Array.from({ length: count }).map((_, i) => (
                <div
                    key={i}
                    className={styles.skeletonItem}
                >
                    <div className={`${styles.avatar} ${styles.pulse}`} />
                    <div className={styles.info}>
                        <div className={`${styles.line} ${styles.lineTitle} ${styles.pulse}`} />
                        <div className={`${styles.line} ${styles.lineSubtitle} ${styles.pulse}`} />
                    </div>
                </div>
            ))}
        </div>
    );
};

export default UsersSkeleton;
