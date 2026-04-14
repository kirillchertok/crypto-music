import styles from './PrivacyPage.module.scss';

const PrivacyPage: React.FC = () => {
    return (
        <div className={styles.container}>
            <h1 className={styles.title}>Политика конфиденциальности</h1>

            <div className={styles.content}>
                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>1. Общие положения</h2>
                    <p className={styles.text}>
                        Настоящая Политика конфиденциальности описывает, как CryptoMusic («мы»,
                        «наш») собирает, использует и защищает вашу личную информацию при
                        использовании нашего сервиса.
                    </p>
                </section>

                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>2. Какие данные мы собираем</h2>
                    <p className={styles.text}>
                        Мы собираем информацию, которую вы предоставляете при регистрации: email,
                        имя пользователя, номер телефона, а также данные о вашей активности на
                        платформе — историю прослушиваний, созданные плейлисты и загруженные треки.
                    </p>
                </section>

                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>3. Как мы используем данные</h2>
                    <p className={styles.text}>
                        Собранные данные используются для предоставления и улучшения наших услуг,
                        персонализации рекомендаций, обработки платежей и обеспечения безопасности
                        платформы.
                    </p>
                </section>

                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>4. Блокчейн и кошельки</h2>
                    <p className={styles.text}>
                        При привязке кошелька Solana мы сохраняем только публичный адрес вашего
                        кошелька. Мы не имеем доступа к приватным ключам и не храним их. Все
                        транзакции обрабатываются через смарт-контракты в блокчейне Solana.
                    </p>
                </section>

                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>5. Защита данных</h2>
                    <p className={styles.text}>
                        Мы принимаем технические и организационные меры для защиты вашей информации
                        от несанкционированного доступа, изменения, раскрытия или уничтожения.
                    </p>
                </section>

                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>6. Ваши права</h2>
                    <p className={styles.text}>
                        Вы имеете право запросить, изменить или удалить ваши персональные данные.
                        Для этого свяжитесь с нами через настройки профиля или напишите на
                        support@musicplatform.com.
                    </p>
                </section>

                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>7. Изменения политики</h2>
                    <p className={styles.text}>
                        Мы можем обновлять данную политику время от времени. О значительных
                        изменениях мы уведомим вас через email или уведомление на платформе.
                    </p>
                </section>
            </div>
        </div>
    );
};

export default PrivacyPage;

