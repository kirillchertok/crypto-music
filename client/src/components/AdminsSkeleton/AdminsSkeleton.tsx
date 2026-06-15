import styles from './AdminsSkeleton.module.scss';

const AdminsSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => {
    return (
        <div className={styles.skeletonTable}>
            <div className={styles.headerRow} />
            {Array.from({ length: count }).map((_, i) => (
                <div
                    key={i}
                    className={styles.row}
                >
                    <div className={`${styles.cell} ${styles.pulse}`} />
                    <div className={`${styles.cell} ${styles.pulse}`} />
                    <div className={`${styles.cell} ${styles.pulse}`} />
                    <div className={`${styles.cell} ${styles.pulse}`} />
                </div>
            ))}
        </div>
    );
};

export default AdminsSkeleton;
