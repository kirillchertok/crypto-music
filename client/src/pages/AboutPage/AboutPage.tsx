import styles from './AboutPage.module.scss';

const AboutPage: React.FC = () => {
    return (
        <div className={styles.container}>
            <h1 className={styles.title}>О нас</h1>

            <div className={styles.content}>
                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>Что такое CryptoMusic?</h2>
                    <p className={styles.text}>
                        CryptoMusic — это современная платформа для прослушивания и распространения
                        музыки, где пользователи получают токены за подтверждённые прослушивания. Мы
                        используем технологию блокчейна Solana для обеспечения прозрачных и
                        мгновенных выплат.
                    </p>
                </section>

                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>Как это работает?</h2>
                    <p className={styles.text}>
                        Артисты загружают свою музыку, слушатели наслаждаются треками. За каждое
                        подтверждённое прослушивание (от 30 секунд) пользователь получает 1 токен.
                        Выплаты производятся автоматически через смарт-контракты на кошелёк
                        пользователя.
                    </p>
                </section>

                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>Для слушателей</h2>
                    <p className={styles.text}>
                        С подпиской вы получаете доступ к каталогу треков, возможность создавать
                        плейлисты и открывать для себя новых исполнителей. Без подписки доступен
                        просмотр каталога.
                    </p>
                </section>

                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>Для артистов</h2>
                    <p className={styles.text}>
                        Загружайте треки и альбомы, отслеживайте статистику прослушиваний и
                        управляйте своим каталогом. Начисления за прослушивания теперь идут
                        слушателям, а не исполнителям.
                    </p>
                </section>

                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>Наша миссия</h2>
                    <p className={styles.text}>
                        Мы верим, что музыканты deserve справедливой оплаты за свой труд. Наша цель
                        — создать экосистему, где каждый прослушанный трек приносит реальную
                        ценность его создателю, без посредников и скрытых комиссий.
                    </p>
                </section>
            </div>
        </div>
    );
};

export default AboutPage;

