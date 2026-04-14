import { Link } from 'react-router-dom';

import styles from './ArtistCardMini.module.scss';

interface ArtistCardMiniProps {
    artist: {
        id: string;
        artistName: string;
        isVerified: boolean;
        avatarPath?: string | null;
    };
}

const ArtistCardMini: React.FC<ArtistCardMiniProps> = ({ artist }) => {
    return (
        <Link
            to={`/artist/${artist.id}`}
            className={styles.card}
        >
            <div className={styles.avatar}>
                {artist.avatarPath ? (
                    <img
                        src={`/uploads/${artist.avatarPath}`}
                        alt={artist.artistName}
                        className={styles.avatarImg}
                    />
                ) : (
                    <div className={styles.avatarPlaceholder}>
                        {artist.artistName.charAt(0).toUpperCase()}
                    </div>
                )}
            </div>
            <span className={styles.name}>{artist.artistName}</span>
        </Link>
    );
};

export default ArtistCardMini;

