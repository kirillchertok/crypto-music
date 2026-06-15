import styles from './PayoutsSkeleton.module.scss';

const PayoutsSkeleton: React.FC<{ count?: number }> = ({ count = 8 }) => {
    return (
        <div className={styles.skeletonList}>
            {Array.from({ length: count }).map((_, i) => (
                <div
                    key={i}
                    className={styles.item}
                >
                    <div className={`${styles.checkbox} ${styles.pulse}`} />
                    <div className={styles.info}>
                        <div className={`${styles.line} ${styles.lineShort} ${styles.pulse}`} />
                        <div className={`${styles.line} ${styles.lineLong} ${styles.pulse}`} />
                    </div>
                    <div className={`${styles.amount} ${styles.pulse}`} />
                </div>
            ))}
        </div>
    );
};

export default PayoutsSkeleton;
