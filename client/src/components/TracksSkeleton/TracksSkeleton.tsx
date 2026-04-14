import styles from './TracksSkeleton.module.scss';

const TracksSkeleton: React.FC<{ count?: number }> = ({ count = 10 }) => {
  return (
    <div className={styles.skeletonList}>
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className={styles.skeletonItem}>
          <div className={`${styles.skeletonCover} ${styles.pulse}`} />
          <div className={styles.skeletonInfo}>
            <div className={`${styles.skeletonLine} ${styles.skeletonTitle} ${styles.pulse}`} />
            <div className={`${styles.skeletonLine} ${styles.skeletonSubtitle} ${styles.pulse}`} />
          </div>
          <div className={styles.skeletonMeta}>
            <div className={`${styles.skeletonLine} ${styles.skeletonDuration} ${styles.pulse}`} />
          </div>
        </div>
      ))}
    </div>
  );
};

export default TracksSkeleton;
