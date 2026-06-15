````markdown
# CRYPTO MUSIC PLATFORM — ИНСТРУКЦИОННЫЙ ФАЙЛ ДЛЯ ИИ-АГЕНТА

## 1. ОБЩЕЕ ОПИСАНИЕ ПРОЕКТА

Fullstack веб-приложение для прослушивания музыки с механикой начисления криптовалюты артистам за подтверждённые прослушивания.

**Архитектура:**

- client/ (React + TypeScript, порт 3000)
- server/ (NestJS + Prisma, порт 5000)
- crypto/ (Solana + Anchor смарт-контракты)
- PostgreSQL (порт 5432)
- Nginx (раздача статики + проксирование)
- Docker Compose (локальная разработка)

**Основная идея:**
Пользователи слушают музыку. Артисты получают токены за подтверждённые прослушивания (≥30 секунд, уникальное прослушивание раз в 24 часа). Администратор выполняет batch-выплаты через смарт-контракт Solana.

---

## 2. ГЛОБАЛЬНЫЕ АРХИТЕКТУРНЫЕ ПРИНЦИПЫ

- Строгое разделение ответственности
- В контроллерах (server) не допускается бизнес-логика
- В JSX запрещены инлайн-функции
- Всё переиспользуемое обязательно выносить
- Валидация на всех уровнях (DTO + Yup)
- Побочные эффекты изолировать (services, hooks)
- Логирование всех критичных операций
- Аудит-логирование через PostgreSQL-триггеры
- Безопасность — приоритет

---

## 3. КЛИЕНТСКАЯ ЧАСТЬ (React 19 + TypeScript)

### Стек

React, TypeScript, Redux Toolkit, React Router, SCSS modules, Axios, React Hook Form, Yup, redux-persist, normalizr, react-window, Phantom Wallet Adapter, Cypress, Jest

### Правила структуры

└───src
├───api
├───assets
├───components
│ └───ui // Button, Input, Modal, Card и т.д.
├───constants
├───data
├───hooks
├───pages
├───services
├───store
│ ├───slices
│ └───entities // нормализованные данные
├───styles
│ ├───global.scss
│ └───variables.scss
├───types
└───utils

text

### UI-требования

**КРИТИЧЕСКИ ВАЖНО:**

- **ВСЕ тексты интерфейса ОБЯЗАТЕЛЬНО на РУССКОМ языке**
- Кнопки: "Войти", "Зарегистрироваться", "Загрузить трек"
- Placeholder'ы: "Введите email", "Название трека"
- Сообщения об ошибках: "Неверный email или пароль"
- Системные уведомления: "Трек успешно загружен"
- Исключения: названия треков, альбомов, имена артистов (пользовательский контент)

**Общие требования:**

- Интерфейс должен быть стилистически близок к Spotify Web
- У каждого интерактивного элемента ОБЯЗАТЕЛЬНО :hover и :active
- Минимизировать использование px для размеров блоков (разрешены для padding/margin/border)
- Использовать flex/grid
- Обязательны skeleton-загрузчики
- Длинные списки — только через react-window
- Очередь воспроизведения полностью хранится в Redux

### State Management

- Redux Toolkit для глобального состояния
- Нормализация через normalizr:

```typescript
entities: {
  users: { [id]: User },
  tracks: { [id]: Track },
  albums: { [id]: Album },
  playlists: { [id]: Playlist }
}
redux-persist для аутентификации и настроек плеера
Адаптивность
Полностью адаптивный дизайн (mobile-first)
Breakpoints: 320px, 768px, 1024px, 1440px
РЕАЛИЗУЕТСЯ В ПОСЛЕДНЮЮ ОЧЕРЕДЬ после desktop-версии
Аутентификация
accessToken — 15 минут
refreshToken — 7 дней
хранение через redux-persist
Axios interceptor автоматически обновляет токены
Подписка
Без подписки:

доступен только просмотр каталога
С подпиской:

прослушивание
загрузка треков
создание плейлистов
UI должен:

При входе получать данные о подписке от сервера
Если осталось 1-3 дня — показывать баннер в шапке: "Ваша подписка истекает через {X} дней. Продлить"
Если подписка истекла — редирект на страницу продления
Прослушивание (Heartbeat)
start → POST /listenings/start
heartbeat каждые 10 секунд
после 3-го heartbeat — засчитывается
end → POST /listenings/end
Клиент обязан:

останавливать heartbeat при паузе/переключении
корректно обрабатывать переподключения
4. СЕРВЕРНАЯ ЧАСТЬ (NestJS 11)
Безопасность
Helmet
Compression
CORS
Глобальный ValidationPipe
Глобальный Exception Filter
ClassSerializerInterceptor
Rate limiting (@nestjs/throttler, in-memory)
НЕ ИСПОЛЬЗОВАТЬ Redis
JWT
access — 15 минут
refresh — 7 дней
tokenVersion для инвалидации
Бизнес-правила
1 пользователь + 1 трек = максимум 1 засчитанное прослушивание за 24 часа
максимум 50 прослушиваний в час на аккаунт (user-based rate limiting)
минимум 100 токенов для выплаты
кошелёк обязателен для крипто-операций
Хранение файлов
ВАЖНО: Только файловая система (НЕ S3/MinIO)

text

uploads/
├── tracks/{uuid}.mp3
├── covers/{uuid}_300.jpg
├── covers/{uuid}_64.jpg
└── avatars/{uuid}.jpg
Модуль Files:

Абстрактный интерфейс IFileStorage
Реализация LocalFileStorageService
Архитектура позволяет в будущем добавить S3FileStorage
При загрузке трека:

Файл сохраняется в uploads/tracks/
Обложка ресайзится (sharp) → uploads/covers/ (300x300 и 64x64)
Длительность парсится (music-metadata)
MP3, макс. 50 MB, обложка обязательна
Удаление:

Hard delete (физическое удаление файлов + запись из БД)
Восстановление невозможно
Endpoint для админа: POST /admin/files/cleanup — удаляет orphaned файлы
Подписка
Курс SOL/USD:

Устанавливается ВРУЧНУЮ администратором
Endpoint: POST /admin/settings/sol-rate → { rate: 150.5 }
Хранится в таблице SystemSettings
При создании подписки фиксируется в поле fixedSolRate
Напоминания:

CRON НЕ ИСПОЛЬЗУЕТСЯ
При каждом входе (login endpoint) сервер проверяет срок подписки
Если осталось 1-3 дня — возвращает { needsRenewal: false, daysLeft: 2 }
Клиент показывает баннер
Истечение:

При входе, если подписка истекла — обновляет status на EXPIRED
Возвращает { needsRenewal: true }
Heartbeat-система
Endpoints:

POST /listenings/start → { trackId } → { listeningId }
POST /listenings/heartbeat → { listeningId }
POST /listenings/end → { listeningId }
Логика:

При start: создаёт Listening(status: IN_PROGRESS)
При heartbeat:
Обновляет lastHeartbeatAt, инкрементирует heartbeats
Если heartbeats === 3 → completeListening
Очищает зависшие сессии текущего пользователя (lastHeartbeatAt > 2 мин)
При end: status → ABANDONED
completeListening:

Проверяет дубликаты за 24 часа (WHERE completedAt < currentListening.startedAt)
Если нет дубликатов:
Инкрементирует playsCount трека
Обновляет баланс пользователя (+1 токен)
Антифрод:

1 пользователь + 1 трек = 1 прослушивание в 24 часа
Rate limit: 50 прослушиваний/час (UserRateLimitGuard)
Балансы пользователей
Таблица UserBalance:

prisma

model UserBalance {
  userId           String @unique
  totalEarned      Int @default(0)
  totalPaid        Int @default(0)
  availableBalance Int @default(0)
}
Обновление:

При каждом завершённом прослушивании:
TypeScript

await prisma.userBalance.upsert({
  where: { userId },
  create: { userId, totalEarned: 1, availableBalance: 1 },
  update: {
    totalEarned: { increment: 1 },
    availableBalance: { increment: 1 }
  }
});
Выплаты:

Админ получает список пользователей с availableBalance >= 100
Выбирает пользователей → вызывает смарт-контракт
После успешной транзакции:
TypeScript

await prisma.userBalance.update({
  where: { userId },
  data: {
    totalPaid: { increment: amount },
    availableBalance: { decrement: amount }
  }
});
Администратор
Просмотр:

Пользователи, артисты, треки, логи
Обязательная фильтрация
Функции:

Бан пользователя → increment tokenVersion + email
Удаление трека → hard delete + email
Установка курса SOL/USD
Очистка orphaned файлов
Выплаты токенов
Управление администраторами:

Любой админ может добавить нового
При добавлении:
Повышение роли до ADMIN
Привязка Phantom Wallet
Вызов смарт-контракта add_admin()
Запись в AdminWallet
5. КРИПТО-АРХИТЕКТУРА (Solana + Anchor)
Токен
SPL Token
Pre-mint фиксированного количества на treasury wallet
Смарт-контракты
1. Контракт подписки:

Rust

pub fn subscribe(ctx: Context<Subscribe>, amount: u64) -> Result<()> {
    // Проверка суммы
    // Перевод SOL на кошелёк платформы
    // Возврат signature
}
2. Контракт выплат:

Rust

pub struct PayoutAccounts {
    pub treasury: Account<'info, TokenAccount>,
    pub admin: Signer<'info>,
    pub admin_list: Account<'info, AdminList>,
}

pub fn batch_payout(
    ctx: Context<Payout>,
    recipients: Vec<Pubkey>,
    amounts: Vec<u64>
) -> Result<()> {
    // Проверка, что admin в списке админов
    require!(ctx.accounts.admin_list.contains(ctx.accounts.admin.key()), ErrorCode::Unauthorized);

    // Batch transfer токенов
}

pub fn add_admin(ctx: Context<ManageAdmins>, new_admin: Pubkey) -> Result<()> {
    // Проверка, что вызывающий — существующий админ
    require!(ctx.accounts.admin_list.contains(ctx.accounts.current_admin.key()), ErrorCode::Unauthorized);

    // Добавление нового админа
    ctx.accounts.admin_list.admins.push(new_admin);
}
Синхронизация:

При добавлении админа через UI:
Проверка текущего админа
INSERT в AdminWallet
Вызов add_admin() через Phantom Wallet
Логирование в AuditLog
6. БАЗА ДАННЫХ (PostgreSQL 17 + Prisma)
Изменения в схеме
Новые таблицы:

prisma

model UserBalance {
  id               String @id @default(uuid())
  userId           String @unique
  totalEarned      Int @default(0)
  totalPaid        Int @default(0)
  availableBalance Int @default(0)
  updatedAt        DateTime @updatedAt

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([availableBalance])
}

model SystemSettings {
  id        String @id @default(uuid())
  key       String @unique
  value     String
  updatedBy String?
  updatedAt DateTime @updatedAt

  @@index([key])
}

model AdminWallet {
  id            String @id @default(uuid())
  userId        String @unique
  walletAddress String @unique
  addedBy       String
  addedAt       DateTime @default(now())

  @@index([walletAddress])
}
Изменения в Subscription:

prisma

model Subscription {
  // ...существующие поля
  fixedSolRate Float?  // курс на момент подписки
}
Изменения в Listening:

prisma

model Listening {
  // ...существующие поля
  lastHeartbeatAt DateTime?  // для отслеживания зависших

  @@index([status, lastHeartbeatAt])
}
Триггеры
Добавить триггер на UserBalance
Добавить триггер на SystemSettings
7. ТЕСТИРОВАНИЕ
Приоритеты
1. Heartbeat-система + антифрод (95% покрытие):

Корректность подсчёта heartbeats
Проверка дубликатов за 24 часа
Исключение текущего прослушивания из проверки
Очистка зависших сессий
Rate limiting
2. Аутентификация (90% покрытие):

Регистрация, логин, refresh
Инвалидация токенов при бане
tokenVersion проверка
3. Расчёт выплат и балансов (90% покрытие):

Обновление баланса при прослушивании
Проверка минимума 100 токенов
Корректность вычитания при выплате
4. Guards и права доступа (85% покрытие):

JwtAuthGuard
RolesGuard
UserRateLimitGuard
SubscriptionGuard
5. Подписка (80% покрытие):

Проверка транзакции Solana
Фиксация курса
Логика истечения
8. DEVOPS
Docker Compose
YAML

services:
  postgres:
    image: postgres:17-alpine
    volumes:
      - postgres_data:/var/lib/postgresql/data
    environment:
      POSTGRES_DB: music_platform
      POSTGRES_USER: admin
      POSTGRES_PASSWORD: ${DB_PASSWORD}

  server:
    build: ./server
    depends_on:
      - postgres
    volumes:
      - ./server:/app
      - uploads:/app/uploads
    environment:
      DATABASE_URL: postgresql://admin:${DB_PASSWORD}@postgres:5432/music_platform

  client:
    build: ./client
    volumes:
      - ./client:/app

  nginx:
    image: nginx:1.28-alpine
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - uploads:/var/www/uploads:ro
    depends_on:
      - server
      - client

  mailhog:
    image: mailhog/mailhog
    ports:
      - "8025:8025"

volumes:
  postgres_data:
  uploads:
Nginx конфигурация
nginx

server {
    listen 80;

    # Клиент
    location / {
        proxy_pass http://client:3000;
    }

    # API
    location /api {
        proxy_pass http://server:5000;
    }

    # Файлы (с проверкой подписки)
    location /uploads {
        auth_request /api/v1/auth/verify;
        alias /var/www/uploads;
    }
}
9. ПОШАГОВЫЙ ПЛАН РЕАЛИЗАЦИИ
ФАЗА 0 — ПОДГОТОВКА ИНФРАСТРУКТУРЫ
Шаги:

Создать структуру монорепозитория (client/, server/, crypto/)
Настроить Docker Compose (postgres, server, client, nginx, mailhog)
Настроить переменные окружения (.env.example)
Инициализировать Prisma в server/
Создать начальную миграцию БД (пустая)
Ожидаемый результат:

Запуск docker-compose up поднимает все сервисы
PostgreSQL доступна
Клиент на localhost:3000
Сервер на localhost:5000
ФАЗА 1 — БАЗА ДАННЫХ И АУДИТ
Шаги:
6. Создать полную Prisma-схему (все таблицы из документации)
7. Добавить индексы
8. Добавить fulltext индекс для search
9. Создать миграцию с SQL-триггерами для AuditLog
10. Применить миграцию

Тесты:

Проверка создания всех таблиц
Проверка работы триггеров (INSERT/UPDATE/DELETE в User → запись в AuditLog)
ФАЗА 2 — АУТЕНТИФИКАЦИЯ (SERVER)
Шаги:
11. Создать модуль auth
12. JWT стратегия с проверкой tokenVersion
13. Refresh token логика
14. Регистрация (hash пароля bcrypt)
15. Логин
16. Endpoint refresh токена
17. Глобальный ValidationPipe
18. Глобальный Exception Filter
19. Кастомные бизнес-исключения
20. Health Checks endpoint

Тесты:

Регистрация пользователя
Логин с верными/неверными данными
Refresh token
Инвалидация при increment tokenVersion
Попытка входа с забаненным аккаунтом
Ожидаемый результат:

POST /auth/register, /auth/login, /auth/refresh работают
JWT корректно валидируются
ФАЗА 3 — АУТЕНТИФИКАЦИЯ (CLIENT)
Шаги:
21. Создать UI-компоненты (Button, Input, Modal)
22. Создать global.scss и variables.scss (цвета, шрифты, отступы)
23. Страница регистрации (React Hook Form + Yup)
24. Страница логина
25. Redux slice для auth (user, tokens)
26. redux-persist для tokens
27. Axios instance с interceptor для refresh
28. Приватные роуты (RequireAuth компонент)
29. Проверка подписки при входе (получение subscription данных)
30. Баннер "Подписка истекает через X дней"

Тесты:

E2E: регистрация → логин → редирект на главную
E2E: истёкший access token → автоматический refresh
Unit: валидация форм Yup
ВСЕ ТЕКСТЫ НА РУССКОМ:

Кнопка "Войти", "Зарегистрироваться"
Placeholder "Введите email"
Ошибка "Неверный email или пароль"
ФАЗА 4 — ФАЙЛОВЫЙ МОДУЛЬ (SERVER)
Шаги:
31. Создать модуль files
32. Интерфейс IFileStorage
33. Реализация LocalFileStorageService
34. Методы: save(), delete(), exists(), findOrphaned()
35. Интеграция с multer для загрузки
36. Endpoint для админа: POST /admin/files/cleanup

Тесты:

Загрузка файла
Проверка существования
Удаление
Поиск orphaned файлов
ФАЗА 5 — МУЗЫКА: ТРЕКИ И АРТИСТЫ (SERVER)
Шаги:
37. Создать модуль tracks
38. DTO для создания трека (title, genre, albumId)
39. Загрузка MP3 + обложка (multer)
40. Парсинг метаданных (music-metadata)
41. Ресайз обложки (sharp) → 300x300 и 64x64
42. При первой загрузке — создание ArtistProfile
43. Установка isArtist = true
44. Endpoint GET /tracks (пагинация)
45. Endpoint GET /tracks/:id
46. Endpoint DELETE /tracks/:id (только админ, hard delete)

Тесты:

Загрузка трека с обложкой
Проверка создания ArtistProfile
Парсинг длительности
Удаление трека → удаление файлов
Попытка загрузить без подписки → ошибка
Ожидаемый результат:

Артист может загрузить MP3 с обложкой
Файлы сохраняются в uploads/
Метаданные в БД
ФАЗА 6 — МУЗЫКА: ТРЕКИ (CLIENT)
Шаги:
47. Страница "Каталог треков" (список всех треков)
48. Виртуализация списка (react-window)
49. Skeleton loaders при загрузке
50. Карточка трека (обложка, название, артист, длительность)
51. Форма загрузки трека (артист)
52. Drag-and-drop для файлов
53. Preview обложки перед загрузкой
54. Redux slice для tracks (нормализация через normalizr)

Тексты на русском:

"Каталог треков"
"Загрузить трек"
"Название трека", "Жанр"
"Обложка обязательна"
Тесты:

E2E: загрузка трека
Unit: валидация формы (обложка обязательна)
ФАЗА 7 — АЛЬБОМЫ (SERVER + CLIENT)
Шаги:
55. Модуль albums (server)
56. Endpoint POST /albums (создание)
57. Endpoint GET /albums/:id (треки альбома)
58. Страница альбома (client)
59. Добавление треков в альбом при загрузке

Тесты:

Создание альбома
Добавление треков
ФАЗА 8 — ПЛЕЙЛИСТЫ (SERVER + CLIENT)
Шаги:
60. Модуль playlists (server)
61. При регистрации — автосоздание "Любимые треки" (isDefault = true)
62. Endpoint POST /playlists (создание)
63. Endpoint POST /playlists/:id/tracks (добавление трека)
64. Endpoint DELETE /playlists/:id/tracks/:trackId (удаление из плейлиста)
65. Guard: запретить удаление дефолтного плейлиста
66. Страница "Мои плейлисты" (client)
67. Модальное окно создания плейлиста
68. Кнопка "Добавить в плейлист" на карточке трека

Тексты:

"Мои плейлисты"
"Создать плейлист"
"Любимые треки" (название дефолтного плейлиста)
Тесты:

Автосоздание "Любимые треки"
Добавление/удаление треков
Попытка удалить дефолтный плейлист → ошибка
ФАЗА 9 — HEARTBEAT-СИСТЕМА (SERVER)
Шаги:
69. Модуль listenings
70. Endpoint POST /listenings/start
71. Endpoint POST /listenings/heartbeat
72. Endpoint POST /listenings/end
73. Логика completeListening с проверкой дубликатов
74. Исключение текущего прослушивания (WHERE completedAt < startedAt)
75. Очистка зависших сессий при каждом heartbeat
76. Кастомный guard UserRateLimitGuard
77. Применение throttle (50 req/час)

Тесты:

Последовательность start → 3x heartbeat → status COMPLETED
Проверка дубликата за 24 часа → playsCount не увеличивается
Зависшая сессия (2+ минуты без heartbeat) → ABANDONED
Rate limiting: 51-е прослушивание → ошибка
КРИТИЧЕСКИ ВАЖНЫЕ ТЕСТЫ:

Два прослушивания подряд → только первое засчитывается
Heartbeat на несуществующий listeningId → ошибка
ФАЗА 10 — HEARTBEAT-СИСТЕМА (CLIENT)
Шаги:
78. Компонент AudioPlayer (HTML5 audio)
79. Hook useHeartbeat (отправка heartbeat каждые 10 сек)
80. При play → вызов /listenings/start
81. setInterval для heartbeat
82. При pause/ended/trackChange → вызов /listenings/end + clearInterval
83. Очередь воспроизведения (Redux slice)
84. Кнопки: play, pause, next, prev, shuffle, repeat

Тесты:

E2E: воспроизведение трека → 3 heartbeat → статус COMPLETED
E2E: пауза → heartbeat останавливается
ФАЗА 11 — БАЛАНСЫ СЛУШАТЕЛЕЙ (SERVER)
Шаги:
85. Модуль user-balance
86. Метод incrementBalance (при завершённом прослушивании)
87. Endpoint GET /user-balance/my (для пользователя)
88. Endpoint GET /admin/user-balances (для админа, фильтр >= 100)
89. При completeListening → вызов incrementBalance

Тесты:

Прослушивание → availableBalance +1
Несколько прослушиваний → корректный totalEarned
Фильтр >= 100 токенов
ФАЗА 12 — БАЛАНСЫ И СТАТИСТИКА (CLIENT)
Шаги:
90. Страница "Статистика артиста"
91. Отображение баланса (всего заработано, доступно, выплачено)
92. График прослушиваний по дням (библиотека recharts)
93. Топ треков по playsCount
94. Количество уникальных слушателей (запрос на сервер)

Тексты:

"Статистика"
"Всего заработано: {X} токенов"
"Доступно к выплате: {X}"
"Топ треков"
ФАЗА 13 — ПОДПИСКА: КУРС SOL/USD (SERVER)
Шаги:
95. Модуль system-settings
96. Endpoint POST /admin/settings/sol-rate (guard: только ADMIN)
97. Сохранение в SystemSettings (key: 'sol_usd_rate')
98. Endpoint GET /subscriptions/price → расчёт $10 в SOL по текущему курсу

Тесты:

Установка курса
Получение цены подписки в SOL
ФАЗА 14 — ПОДПИСКА: ПРОВЕРКА ПРИ ВХОДЕ (SERVER)
Шаги:
99. Метод checkAndNotify в subscriptions.service
100. Интеграция в auth.controller (login endpoint)
101. Возврат { subscription: { needsRenewal, daysLeft } }
102. При входе, если подписка истекла → status = EXPIRED

Тесты:

Вход с активной подпиской (осталось 5 дней) → needsRenewal: false
Вход с подпиской (осталось 2 дня) → daysLeft: 2
Вход с истёкшей подпиской → needsRenewal: true, status обновлён
ФАЗА 15 — ПОДПИСКА: PHANTOM WALLET (CLIENT)
Шаги:
103. Интеграция @solana/wallet-adapter-react
104. Компонент ConnectWalletButton
105. Страница привязки кошелька
106. Подпись сообщения "Link wallet to account {userId}"
107. Отправка подписи на сервер → сохранение walletAddress
108. Страница оплаты подписки
109. Получение цены в SOL
110. Вызов смарт-контракта подписки через Phantom
111. Отправка signature на сервер для верификации

Тексты:

"Подключить кошелёк"
"Оплатить подписку"
"Стоимость: {X} SOL (~$10)"
Тесты:

E2E: подключение Phantom Wallet
E2E: оплата подписки (моканье транзакции)
ФАЗА 16 — ПОДПИСКА: ВЕРИФИКАЦИЯ (SERVER)
Шаги:
112. Модуль subscriptions
113. Метод verifyTransaction (проверка signature через Solana RPC)
114. Endpoint POST /subscriptions/verify { signature }
115. Получение курса из SystemSettings (fixedSolRate)
116. Создание/обновление Subscription
117. Установка currentPeriodEnd (+30 дней)

Тесты:

Верификация корректной транзакции
Попытка дважды использовать один signature → ошибка
ФАЗА 17 — ПОИСК (SERVER + CLIENT)
Шаги:
118. Модуль search (server)
119. Endpoint GET /search?q=...&type=all|tracks|artists|playlists
120. Использование ILIKE + fulltext индекса
121. Сортировка по playsCount
122. Компонент SearchBar в шапке (client)
123. Страница результатов поиска
124. Вкладки: Всё, Треки, Артисты, Плейлисты

Тексты:

Placeholder: "Поиск треков, артистов, плейлистов"
"Результаты поиска"
Тесты:

Поиск трека по названию
Поиск артиста
ФАЗА 18 — АДМИН-ПАНЕЛЬ: ПРОСМОТР (SERVER)
Шаги:
125. Модуль admin
126. Guard RolesGuard (проверка role === ADMIN)
127. Endpoint GET /admin/users (фильтры: isBanned, role)
128. Endpoint GET /admin/artists (пользователи с isArtist = true)
129. Endpoint GET /admin/tracks (фильтры: isActive, artistId)
130. Endpoint GET /admin/logs (фильтры: entity, action, userId, date)

Тесты:

Неадмин пытается получить /admin/users → 403
Админ получает список с фильтрами
ФАЗА 19 — АДМИН-ПАНЕЛЬ: ДЕЙСТВИЯ (SERVER)
Шаги:
131. Endpoint POST /admin/users/:id/ban { reason }
132. Инвалидация токенов (increment tokenVersion)
133. Отправка email через Nodemailer
134. Endpoint DELETE /admin/tracks/:id { reason }
135. Hard delete через FileStorageService
136. Отправка email артисту
137. Endpoint POST /admin/files/cleanup
138. Использование findOrphaned() → удаление файлов

Тесты:

Бан пользователя → tokenVersion +1, email отправлен
Удаление трека → файлы удалены, email отправлен
Cleanup → orphaned файлы удалены
ФАЗА 20 — АДМИН-ПАНЕЛЬ: UI (CLIENT)
Шаги:
139. Страница /admin (роут только для ADMIN)
140. Вкладки: Пользователи, Артисты, Треки, Логи
141. Таблицы с фильтрами
142. Модальное окно бана пользователя (textarea причины)
143. Модальное окно удаления трека
144. Кнопка "Очистить файлы"
145. Страница управления курсом SOL/USD

Тексты:

"Админ-панель"
"Заблокировать пользователя"
"Причина бана"
"Удалить трек"
Тесты:

E2E: бан пользователя через админку
ФАЗА 21 — EMAIL-МОДУЛЬ (SERVER)
Шаги:
146. Настройка @nestjs-modules/mailer
147. Конфигурация SMTP (Mailtrap для dev)
148. Шаблоны Handlebars:
- ban-notification.hbs
- track-deletion.hbs
149. Методы sendBanNotification, sendTrackDeletion
150. Fire-and-forget: try/catch с логированием

Тесты:

Отправка email (мок SMTP)
Ошибка SMTP → только лог, без throw
ФАЗА 22 — ТОКЕН SOLANA
Шаги:
151. Инициализация Anchor проекта в crypto/
152. Создание SPL Token через Solana CLI
153. Pre-mint на treasury wallet
154. Сохранение адреса токена в .env

Тесты:

Проверка баланса treasury wallet
ФАЗА 23 — СМАРТ-КОНТРАКТ ПОДПИСКИ
Шаги:
155. Программа subscription в Anchor
156. Функция subscribe(amount: u64)
157. Проверка суммы
158. Перевод SOL на кошелёк платформы
159. Возврат signature
160. Деплой на devnet
161. Тесты Anchor

Тесты:

Вызов subscribe с корректной суммой
Вызов с недостаточной суммой → ошибка
ФАЗА 24 — СМАРТ-КОНТРАКТ ВЫПЛАТ
Шаги:
162. Программа payouts в Anchor
163. Account AdminList { admins: Vec<Pubkey> }
164. Функция initialize(admins: Vec<Pubkey>)
165. Функция batch_payout(recipients, amounts)
166. Проверка, что caller в списке админов
167. Batch transfer токенов
168. Функция add_admin(new_admin: Pubkey)
169. Функция remove_admin(admin: Pubkey)
170. Деплой на devnet
171. Тесты Anchor

Тесты:

Админ вызывает batch_payout → успех
Не-админ вызывает → ошибка
Админ добавляет нового админа → успех
ФАЗА 25 — ВЫПЛАТЫ: ИНТЕГРАЦИЯ (SERVER)
Шаги:
172. Модуль payouts
173. Endpoint GET /admin/payouts/eligible → список пользователей с балансом >= 100
174. Endpoint POST /admin/payouts/initiate { userIds[] }
175. Возврат данных для смарт-контракта (recipients, amounts)
176. Endpoint POST /admin/payouts/confirm { txSignature }
177. Верификация транзакции
178. Создание записей в Payout
179. Обновление UserBalance (decrement availableBalance)
180. Логирование в AuditLog

Тесты:

Получение списка eligible пользователей
Подтверждение выплаты → балансы обновлены
ФАЗА 26 — ВЫПЛАТЫ: UI (CLIENT)
Шаги:
181. Страница /admin/payouts
182. Список пользователей с балансом >= 100
183. Чекбоксы для выбора
184. Кнопка "Выплатить выбранным" / "Выплатить всем"
185. При клике:
- Проверка подключения Phantom Wallet
- Вызов /admin/payouts/initiate
- Вызов смарт-контракта batch_payout через Phantom
- Получение signature
- Вызов /admin/payouts/confirm { signature }
186. Уведомление об успехе

Тексты:

"Выплаты"
"Выбрано артистов: {X}"
"Общая сумма: {X} токенов"
"Подтвердите транзакцию в Phantom Wallet"
"Выплата успешно завершена"
Тесты:

E2E: выплата токенов (мок Phantom)
ФАЗА 27 — УПРАВЛЕНИЕ АДМИНАМИ (SERVER + CLIENT)
Шаги:
187. Endpoint POST /admin/admins/add { userId }
188. Проверка текущего админа
189. Обновление роли пользователя
190. Проверка привязки Phantom Wallet
191. Подготовка данных для add_admin()
192. Endpoint POST /admin/admins/confirm { walletAddress, txSignature }
193. Верификация транзакции
194. Создание AdminWallet
195. Страница /admin/admins (client)
196. Список всех админов
197. Форма добавления нового (поиск по email/username)
198. Вызов смарт-контракта через Phantom

Тексты:

"Управление администраторами"
"Добавить администратора"
"Подтвердите добавление в смарт-контракте"
ФАЗА 28 — ПОЛИРОВКА UI
Шаги:
199. Унификация всех кнопок через UI-компоненты
200. Проверка всех :hover и :active
201. Скелетоны для всех списков
202. Единообразие отступов (использование variables.scss)
203. Анимации переходов между страницами
204. Loader при загрузке данных
205. Toast-уведомления для успеха/ошибок

Проверка:

Все тексты на русском
Все интерактивные элементы с hover
Нет px для размеров блоков (кроме padding/margin)
ФАЗА 29 — ТЕСТИРОВАНИЕ (SERVER)
Шаги:
206. Unit-тесты для всех services (85-95% покрытие)
207. E2E тесты для критичных флоу:
- Регистрация → логин → загрузка трека → прослушивание → выплата
208. Тесты guards
209. Тесты pipes и filters
210. Нагрузочное тестирование heartbeat (100 одновременных)

ФАЗА 30 — ТЕСТИРОВАНИЕ (CLIENT)
Шаги:
211. Unit-тесты компонентов (Jest + React Testing Library)
212. Тесты Redux slices
213. E2E Cypress:
- Регистрация
- Логин
- Навигация
- Загрузка трека
- Воспроизведение
214. Тесты форм (валидация Yup)

ФАЗА 31 — АДАПТИВНОСТЬ (ПОСЛЕДНЯЯ ФАЗА)
Шаги:
215. Адаптация всех страниц под 768px
216. Адаптация под 320px
217. Проверка на реальных устройствах
218. Мобильное меню (бургер)
219. Упрощённый плеер для мобильных

Тесты:

E2E на мобильных разрешениях
10. ФИНАЛЬНЫЕ ПРАВИЛА
КРИТИЧЕСКИ ВАЖНО
ВСЕ тексты интерфейса ТОЛЬКО на русском языке
НЕ использовать Redis — только in-memory
НЕ использовать Cron — логика при событиях
Hard delete файлов при удалении треков
Курс SOL/USD — ручная установка админом
Напоминания о подписке — только UI-баннер при входе
Адаптивность — в последнюю очередь
Администраторы равноправны — каждый может добавлять новых
ЗАПРЕЩЕНО
Инлайн-функции в JSX
Бизнес-логика в контроллерах
Использование react-virtualized (устаревшая, использовать react-window)
Дублирование UI-компонентов
px для размеров блоков (кроме padding/margin/border)
Английские тексты в UI
ОБЯЗАТЕЛЬНО
:hover и :active на всех интерактивных элементах
Скелетоны при загрузке
Валидация на клиенте и сервере
Логирование критичных операций
Аудит-логирование через триггеры
Тестирование по приоритетам
11. ЧЕКЛИСТ ПЕРЕД ЗАВЕРШЕНИЕМ
 Все тексты на русском
 Все UI-компоненты переиспользуются
 Скелетоны на всех страницах со списками
 :hover/:active на всех кнопках
 Покрытие тестами >= 70%
 Health Checks работают
 Email отправляются (ban, track deletion)
 Heartbeat корректно засчитывает прослушивания
 Антифрод работает (24 часа, rate limit)
 Балансы пользователей обновляются
 Выплаты работают через Phantom Wallet
 Администраторы могут добавлять новых админов
 Подписка проверяется при входе
 Баннер показывается за 1-3 дня до истечения
 Orphaned файлы можно удалить
 Docker Compose запускается без ошибок
 Адаптивность работает на всех устройствах
ПРОЕКТ ГОТОВ К ПОЭТАПНОЙ РЕАЛИЗАЦИИ
```
````
