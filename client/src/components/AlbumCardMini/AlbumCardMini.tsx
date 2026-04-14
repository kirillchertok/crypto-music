import { FiMusic } from 'react-icons/fi';
import { Link } from 'react-router-dom';

import styles from './AlbumCardMini.module.scss';

interface AlbumCardMiniProps {
    album: {
        id: string;
        title: string;
        coverPath: string | null;
        artist: {
            artistName: string;
        };
    };
}

const AlbumCardMini: React.FC<AlbumCardMiniProps> = ({ album }) => {
    return (
        <Link to={`/albums/${album.id}`} className={styles.card}>
            <div className={styles.coverWrapper}>
                {album.coverPath ? (
                    <img
                        src={`/uploads/${album.coverPath}`}
                        alt={album.title}
                        className={styles.cover}
                    />
                ) : (
                    <div className={styles.placeholder}>
                        <FiMusic />
                    </div>
                )}
            </div>
            <div className={styles.info}>
                <h3 className={styles.title} title={album.title}>{album.title}</h3>
                <span className={styles.artist}>{album.artist.artistName}</span>
            </div>
        </Link>
    );
};

export default AlbumCardMini;
