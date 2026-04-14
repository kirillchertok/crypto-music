import { useCallback } from 'react';
import { Link } from 'react-router-dom';

import styles from './TrackCardMini.module.scss';

interface TrackCardMiniProps {
    track: {
        id: string;
        title: string;
        coverPath: string;
        duration?: number;
        playsCount?: number;
        artist: {
            id: string;
            artistName: string;
        };
    };
    onPlay?: (trackId: string) => void;
}

const TrackCardMini: React.FC<TrackCardMiniProps> = ({ track, onPlay }) => {
    const handleClick = useCallback(() => {
        onPlay?.(track.id);
    }, [onPlay, track.id]);

    return (
        <div
            className={styles.card}
            onClick={handleClick}
            role='button'
            tabIndex={0}
            onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                    handleClick();
                }
            }}
        >
            <div className={styles.coverWrapper}>
                <img
                    src={`/uploads/${track.coverPath}`}
                    alt={track.title}
                    className={styles.cover}
                />
            </div>
            <div className={styles.info}>
                <h3
                    className={styles.title}
                    title={track.title}
                >
                    {track.title}
                </h3>
                <Link
                    to={`/artist/${track.artist.id}`}
                    className={styles.artist}
                    onClick={e => e.stopPropagation()}
                >
                    {track.artist.artistName}
                </Link>
            </div>
        </div>
    );
};

export default TrackCardMini;

