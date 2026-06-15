import styles from './ArtistsSkeleton.module.scss';

const ArtistsSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => {
    return (
        <div className={styles.list}>
            {Array.from({ length: count }).map((_, i) => (
                <div
                    key={i}
                    className={styles.item}
                >
                    <div className={`${styles.avatar} ${styles.pulse}`} />
                    <div className={styles.info}>
                        <div className={`${styles.line} ${styles.title} ${styles.pulse}`} />
                        <div className={`${styles.line} ${styles.subtitle} ${styles.pulse}`} />
                    </div>
                </div>
            ))}
        </div>
    );
};

export default ArtistsSkeleton;
