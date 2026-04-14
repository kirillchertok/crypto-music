import { FiInstagram, FiTwitter } from 'react-icons/fi';
import { Link } from 'react-router-dom';

import styles from './Footer.module.scss';

const Footer: React.FC = () => {
    return (
        <footer className={styles.footer}>
            <div className={styles.container}>
                <div className={styles.section}>
                    <h3 className={styles.sectionTitle}>Мы в соцсетях</h3>
                    <div className={styles.socialLinks}>
                        <a
                            href='https://instagram.com'
                            target='_blank'
                            rel='noopener noreferrer'
                            className={styles.socialLink}
                            title='Instagram'
                        >
                            <FiInstagram />
                        </a>
                        <a
                            href='https://twitter.com'
                            target='_blank'
                            rel='noopener noreferrer'
                            className={styles.socialLink}
                            title='Twitter'
                        >
                            <FiTwitter />
                        </a>
                    </div>
                </div>

                <div className={styles.section}>
                    <h3 className={styles.sectionTitle}>Информация</h3>
                    <nav className={styles.nav}>
                        <Link
                            to='/about'
                            className={styles.navLink}
                        >
                            О нас
                        </Link>
                        <Link
                            to='/privacy'
                            className={styles.navLink}
                        >
                            Политика конфиденциальности
                        </Link>
                    </nav>
                </div>

                <div className={styles.section}>
                    <h3 className={styles.sectionTitle}>CryptoMusic</h3>
                    <p className={styles.description}>
                        Слушайте музыку, открывайте новых артистов и поддерживайте их криптовалютой.
                    </p>
                </div>
            </div>

            <div className={styles.bottom}>
                <p className={styles.copyright}>
                    © {new Date().getFullYear()} CryptoMusic. Все права защищены.
                </p>
            </div>
        </footer>
    );
};

export default Footer;

