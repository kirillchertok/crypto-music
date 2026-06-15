ФАЙЛ 1: ОБЩАЯ ИНФОРМАЦИЯ О ПРОЕКТЕ (ИСПРАВЛЕННАЯ ВЕРСИЯ)
Markdown

# CRYPTO MUSIC PLATFORM — ОБЩАЯ ИНФОРМАЦИЯ О ПРОЕКТЕ

## ОПИСАНИЕ ПРОЕКТА

Проект представляет собой fullstack веб-приложение для прослушивания музыки с механикой получения криптовалюты. В приложении будет разделение на роли — пользователь и администратор. Пользователь может стать артистом (флаг isArtist = true при загрузке первого трека, отдельная таблица ArtistProfile с артистическим именем, био, аватаром и адресом кошелька). Пользователи смогут использовать весь базовый функционал веб-плееров: прослушивание музыки, регистрация/вход, создание плейлистов, добавление треков в избранные, просмотр карточек артистов. Со стороны артиста будет доступно: загружать свои музыкальные композиции (только MP3, обложка обязательна), собирать музыкальные композиции в альбомы и отслеживать статистику по прослушиваниям. Под механикой получения криптовалюты понимается следующее — артисты смогут получать определенное количество токенов (токен будет создаваться при разработке) за прослушивание их музыкальных композиций.

---

## КЛИЕНТСКАЯ ЧАСТЬ (папка client, порт 3000)

### Стек

React, TypeScript, модульный SCSS, HTML, Axios, Yup, React-Hook-Form, Redux Toolkit, Phantom Wallet Adapter, react-router, redux-persist, Cypress, Jest, react-window

### Структура проекта

└───src
├───api
├───assets
├───components
│ └───ui // Button, Input, CheckBox, Modal, Card и т.д.
├───constants
├───data
├───hooks
├───pages
├───services
├───store
├───styles
│ ├───global.scss
│ └───variables.scss
├───types
└───utils

text

### Общий вид компонентов

└───Component
├───Component.module.scss
└───Component.tsx

text

### Требования

**ЯЗЫК ИНТЕРФЕЙСА (КРИТИЧЕСКИ ВАЖНО):**

- ВСЕ тексты интерфейса должны быть на РУССКОМ языке
- Кнопки, placeholder'ы, заголовки, сообщения об ошибках, уведомления — всё на русском
- Исключения: названия треков, альбомов, имена артистов (пользовательский контент)

**Общие требования:**

- Клиентская часть должна быть реализована с оглядкой на Spotify Web — похожие стили, экраны, возможности (или большая их часть)
- Покрывать тестами большую часть кода, но не всё
- Использовать актуальные решения и соблюдать декомпозицию — всё, что можно вынести, должно быть вынесено в соответствующую папку (исключение — пропсы: типы для пропсов можно оставлять внутри компонента/хука/утилиты и не выносить в папку types)
- Базовые анимации обязательны — у каждой интерактивной кнопки ВСЕГДА должен быть :hover и :active
- Для нужных компонентов добавлять скелетоны при загрузке
- ОБЯЗАТЕЛЬНО создать общие UI-компоненты в папке components/ui (Button, Input, CheckBox и т.д.) с несколькими вариациями по стилям, переиспользовать их везде, не дублировать код
- При создании стилей минимизировать использование px для размеров блоков. Использовать display: flex/grid, проценты, min/max-width для удобного адаптива. px допустимы для padding, margin, border
- В assets/styles создать global.scss и variables.scss, вынести туда общую схему стилей: несколько видов отступов, размеров шрифта, цветов, размеров блоков
- НИКАКИХ инлайн-функций в JSX и подобных антипаттернов
- Для отображения длинных списков использовать библиотеки виртуализации (react-window)
- Искать оптимальные и/или готовые решения вместо написания собственных (исключение — вёрстка, все компоненты пишутся вручную)
- Очередь воспроизведения (queue, shuffle, repeat) реализуется как клиентская логика и хранится в Redux

**State Management:**

- Redux Toolkit для глобального состояния
- Нормализация данных: entities структура с разделением на users, tracks, albums, playlists
- normalizr для нормализации данных от API
- redux-persist для сохранения аутентификации и настроек плеера

**Адаптивность:**

- Полностью адаптивный дизайн (mobile-first подход)
- Breakpoints: 320px (mobile), 768px (tablet), 1024px (desktop), 1440px (large desktop)
- РЕАЛИЗУЕТСЯ В ПОСЛЕДНЮЮ ОЧЕРЕДЬ после завершения desktop-версии

---

## СЕРВЕРНАЯ ЧАСТЬ (папка server, порт 5000)

### Стек

NestJS, TypeScript, Prisma, class-validator, class-transformer, bcrypt, Passport, passport-jwt, @nestjs/jwt, dotenv, Jest, Nodemailer, @nestjs-modules/mailer, Handlebars (шаблоны email), music-metadata (парсинг метаданных аудио), multer (загрузка файлов)

### Структура проекта

src/
├── modules/
│ ├── auth/
│ │ ├── dto/
│ │ ├── guards/
│ │ ├── strategies/
│ │ ├── auth.controller.ts
│ │ ├── auth.service.ts
│ │ └── auth.module.ts
│ ├── users/
│ │ ├── dto/
│ │ ├── users.controller.ts
│ │ ├── users.service.ts
│ │ ├── users.repository.ts
│ │ └── users.module.ts
│ ├── tracks/
│ ├── albums/
│ ├── playlists/
│ ├── listenings/
│ ├── search/
│ ├── subscriptions/
│ ├── payouts/
│ ├── admin/
│ ├── email/
│ └── files/ // Новый модуль для управления файлами
├── common/
│ ├── filters/
│ ├── guards/
│ ├── interceptors/
│ ├── pipes/
│ ├── decorators/
│ └── utils/
├── config/
├── database/
├── app.module.ts
└── main.ts

text

### Требования

**Безопасность:**

- JWT-аутентификация: access token (15 мин) + refresh token (7 дней). Поле tokenVersion в таблице User для инвалидации всех токенов при необходимости (смена пароля, бан)
- Глобальный ValidationPipe с whitelist: true, forbidNonWhitelisted: true, transform: true
- Глобальный Exception Filter для единообразной обработки ошибок. В production не раскрывать стектрейсы
- Кастомные бизнес-исключения (InsufficientBalanceException, SubscriptionExpiredException и т.д.)
- Rate limiting (@nestjs/throttler, in-memory). НЕ ИСПОЛЬЗОВАТЬ Redis
- Кастомный guard для user-based rate limiting (не по IP, а по userId)
- CORS, Helmet, compression

**Кэширование:**

- In-memory кэширование через CacheModule
- НЕ ИСПОЛЬЗОВАТЬ Redis, только встроенные возможности NestJS

**Сериализация и валидация:**

- ClassSerializerInterceptor + декоратор @Exclude() для чувствительных полей (passwordHash, tokenVersion)
- Health Checks (БД, диск, память)

**Тестирование:**

- Бизнес-логика (services) — 85–95% покрытие
- Контроллеры — 60–70% (E2E)
- Guards, pipes, filters — 80%+
- Общее — 70–80%
- Приоритетные модули для тестирования:
  1. Heartbeat-система + антифрод
  2. Аутентификация (JWT, refresh tokens)
  3. Расчёт выплат и балансов артистов
  4. Guards и права доступа
  5. Подписка (проверка транзакций Solana)

**Email:**

- Отправка email через Nodemailer + SMTP (для разработки — Mailtrap или Ethereal)
- Шаблоны через Handlebars
- Отправка асинхронно (fire-and-forget с логированием ошибок), без очередей
- Email отправляется только при бане пользователя и удалении трека администратором

**Docker:**

- Docker Compose для локальной разработки включает:
  - PostgreSQL
  - NestJS-приложение (server)
  - React-приложение (client)
  - Nginx (раздача файлов, проксирование)
  - MailHog (для тестирования email локально)

### Хранение файлов

**ВАЖНО: Используется файловая система сервера (НЕ S3/MinIO)**

Аудиофайлы и изображения хранятся на файловой системе сервера. В БД хранятся только метаданные (путь, размер, длительность, MIME-тип). Nginx используется для раздачи статических файлов. Для подписчиков — проверка доступа через auth_request.

**Структура:**
uploads/
├── tracks/
│ └── {uuid}.mp3
├── covers/
│ ├── {uuid}\_300.jpg // обложки треков и альбомов
│ └── {uuid}\_64.jpg // миниатюры для списков
└── avatars/
└── {uuid}.jpg

text

**Модуль Files:**

- Абстрактный FileStorageService с интерфейсом IFileStorage
- Реализация LocalFileStorage для работы с файловой системой
- Архитектура позволяет в будущем добавить S3FileStorage без изменения бизнес-логики
- Сервис управляет созданием, чтением, удалением файлов
- Поддержка транзакционности: при ошибке сохранения в БД файлы откатываются

**При загрузке трека:**

- Файл сохраняется в uploads/tracks/
- Обложка ресайзится (sharp) и сохраняется в uploads/covers/ (300x300 и 64x64)
- Длительность и метаданные парсятся библиотекой music-metadata
- Поддерживаемый формат — MP3
- Максимальный размер файла — 50 MB
- Обложка обязательна

**Удаление файлов:**

- При удалении трека администратором — HARD DELETE
- Физическое удаление всех связанных файлов (трек + обложки)
- Удаление записи из БД
- Восстановление невозможно
- Endpoint для администратора: `POST /admin/files/cleanup` — сканирует uploads/ и удаляет файлы без ссылок в БД (orphaned files)

### Регистрация прослушиваний (heartbeat-система)

**Клиент:**

- `POST /api/v1/listenings/start` → { trackId } → получает listeningId
- `POST /api/v1/listenings/heartbeat` → { listeningId } каждые 10 сек
- `POST /api/v1/listenings/end` → { listeningId } при остановке/переключении

**Сервер:**

- При start: создаёт запись Listening(status: IN_PROGRESS)
- При heartbeat: обновляет lastHeartbeatAt, инкрементирует heartbeats
- При 3-м heartbeat (≥30 сек): меняет status на COMPLETED, инкрементирует playsCount трека
- **ВАЖНО:** При проверке дубликатов исключать текущее прослушивание (WHERE completedAt < currentListening.startedAt)

**CRON-задачи НЕ ИСПОЛЬЗУЮТСЯ. Вместо этого:**

- При каждом heartbeat также проверяются "зависшие" сессии текущего пользователя
- Если найдены сессии с lastHeartbeatAt > 2 мин назад и status = IN_PROGRESS, они закрываются как ABANDONED

**Антифрод:**

- 1 пользователь + 1 трек = максимум 1 засчитанное прослушивание в 24 часа
- Rate limit: максимум 50 прослушиваний в час с одного аккаунта (через user-based throttler guard)

### Подписка

Система подписки стоит $10 в месяц. **Курс SOL к USD устанавливается ВРУЧНУЮ администратором** через специальный endpoint в админ-панели.

Без подписки пользователю доступен лишь просмотр каталога треков. С подпиской открывается полный функционал, в том числе прослушивание и выкладывание собственной музыки.

**Логика работы:**

- Администратор устанавливает курс SOL/USD через `POST /admin/settings/sol-rate` → { rate: 150.5 }
- Курс сохраняется в таблице SystemSettings
- При запросе стоимости подписки клиент получает актуальную сумму в SOL
- Пользователь переводит SOL на указанный кошелёк через смарт-контракт
- Сервер проверяет транзакцию по подписи (signature) на блокчейне Solana
- В таблице Subscription сохраняется зафиксированный курс (fixedSolRate) для истории

**Напоминания о подписке:**

- CRON НЕ ИСПОЛЬЗУЕТСЯ
- При каждом входе пользователя в систему проверяется срок подписки
- Если до истечения осталось 1-3 дня — показывается баннер в UI (БЕЗ email)
- Если подписка истекла — редирект на страницу продления

**При истечении подписки:**

- Треки артиста остаются, но он не может загружать новые
- Плейлисты сохраняются, но слушать музыку нельзя

### Поиск

Глобальный поиск в шапке страницы. Реализация — PostgreSQL full-text search (ILIKE + индексы). Один эндпоинт: `GET /api/v1/search?q=query&type=all|tracks|artists|playlists`. Ищет по трекам, артистам и публичным плейлистам. Результаты сортируются по популярности (playsCount для треков).

### Система начисления криптовалюты

**Токен:**

- Pre-mint фиксированного количества токенов на treasury wallet
- Фиксированная ставка: **1 токен = 1 засчитанное прослушивание** (≥30 сек, уникальное за 24 часа)

**Балансы пользователей:**

- Отдельная таблица UserBalance с полями:
  - totalEarned (всего заработано токенов)
  - totalPaid (всего выплачено)
  - availableBalance (доступно к выплате)
- Баланс обновляется при каждом завершённом прослушивании пользователя (increment availableBalance)
- Минимум для выплаты: 100 токенов

**Выплаты:**

- Администратор инициирует batch-выплату через UI админ-панели
- Можно выбрать всех пользователей или конкретных (с балансом ≥ 100 токенов)
- Смарт-контракт переводит токены с treasury wallet на кошельки пользователей
- О каждой выплате создаётся запись в таблице Payout
- Баланс пользователя уменьшается (availableBalance -= amount, totalPaid += amount)
- Все операции логируются в AuditLog

### Phantom Wallet — привязка

Регистрация и вход — стандартные (email + password). Привязка кошелька — отдельное действие в профиле:

- Пользователь нажимает "Подключить кошелёк"
- Phantom подписывает сообщение "Link wallet to account {userId}"
- Сервер верифицирует подпись и сохраняет walletAddress в БД
- Для крипто-операций (подписка, получение выплат) — кошелёк обязателен
- Для обычного использования (слушать музыку) — кошелёк не нужен

---

## БАЗА ДАННЫХ (порт 5432)

### Стек

PostgreSQL 17, Prisma (ORM + миграции)

### Требования

- Взаимодействие с БД происходит через Prisma и миграции
- База данных должна отвечать всем требованиям клиентской части и общей логики приложения
- ОБЯЗАТЕЛЬНО таблица аудит-логов (AuditLog), куда заносятся все операции (вставка, удаление, обновление) — реализуется через PostgreSQL-триггеры
- Файлы (треки, обложки, аватары) хранятся на файловой системе, в БД — только метаданные (путь, размер, длительность, MIME-тип)
- Full-text search индексы для поиска
- Индексация всех часто используемых полей

---

## РАБОТА С КРИПТОВАЛЮТОЙ

### Стек

Solana CLI, Solana SDK (@solana/web3.js, @solana/spl-token), Anchor CLI, Rust, TypeScript

### Структура

crypto/
├─ programs/
│ └─ music-token/
│ └─ src/lib.rs
├─ tests/
│ └─ music-token.ts
├─ Anchor.toml
├─ Cargo.toml
└─ package.json

text

### Требования

- Все смарт-контракты в 1 проекте
- Базовые тесты работы смарт-контракта
- Для взаимодействия с блокчейном Solana и вызова контрактов — Solana CLI (подпись через Phantom Wallet)
- SPL Token создаётся при разработке (pre-mint на treasury wallet)

**Смарт-контракт подписки:**

- Принимает SOL от пользователя
- Проверяет сумму (должна быть >= требуемой)
- Переводит SOL на кошелёк платформы
- Возвращает signature транзакции для верификации на сервере

**Смарт-контракт выплат:**

- Переводит токены с treasury wallet на кошелёк пользователя
- В контракте хранится массив кошельков администраторов
- Проверяет, что вызывает один из администраторов
- Поддерживает batch transfer (массовая выплата нескольким артистам)
- **ВАЖНО:** Любой администратор может добавлять новых администраторов через функцию контракта
- НЕТ супер-админа, все администраторы равноправны

**Синхронизация администраторов:**

- При добавлении администратора через UI админ-панели:
  1. Проверяется, что текущий пользователь — админ с привязанным кошельком
  2. Создаётся запись в таблице AdminWallet
  3. Вызывается функция смарт-контра��та для добавления кошелька в массив админов
  4. Транзакция подписывается через Phantom Wallet

---

## БОЛЕЕ ДЕТАЛЬНОЕ ОПИСАНИЕ РАБОТЫ ПРИЛОЖЕНИЯ

### Роли

- **USER** — стандартный пользователь
- **ADMIN** — администратор

**Артист** — это не отдельная роль, а пользователь с флагом `isArtist = true`. При загрузке первого трека автоматически создаётся ArtistProfile (артистическое имя = username, био пустое). Если пользователь удалит все треки, ArtistProfile остаётся, флаг не сбрасывается.

### Пользователь

- Регистрация/вход по email + password (JWT: access 15 мин + refresh 7 дней)
- Привязка Phantom Wallet (опционально, но обязательно для крипто-операций)
- Просмотр каталога треков (доступно без подписки)
- Прослушивание музыки (требуется подписка)
- Создание плейлистов
- У каждого пользователя ОБЯЗАТЕЛЬНО есть дефолтный плейлист "Любимые треки" (создаётся автоматически при регистрации, как в Spotify), удалить его нельзя
- Добавление треков в плейлисты и в "Любимые треки"
- Просмотр карточек артистов
- Загрузка собственной музыки (требуется подписка + при первой загрузке создаётся ArtistProfile)
- Для получения криптовалюты за прослушивания необходимо привязать Phantom Wallet

### Артист (пользователь с ArtistProfile)

- Загружать MP3-файлы (обложка обязательна, макс. 50 MB)
- Собирать треки в альбомы
- Отслеживать расширенную статистику:
  - Общее количество прослушиваний
  - Количество уникальных слушателей
  - Заработанные токены (всего, доступно к выплате, история выплат)
  - График прослушиваний по дням/неделям/месяцам
  - Топ треков по прослушиваниям
- Получать выплаты токенов на привязанный кошелёк

### Администратор

**Специальная страница с возможностью просмотра:**

- Пользователей
- Артистов (пользователи с ≥1 треком)
- Треков
- Логов (AuditLog)
- На всё ОБЯЗАТЕЛЬНО фильтрация: можно посмотреть только логи, только треки, только логи связанные с криптовалютой и т.д.

**Базовые функции:**

- Бан пользователей (с указанием причины)
  - Инвалидация всех JWT-токенов (increment tokenVersion)
  - Отправка email с причиной
- Удаление треков (с указанием причины)
  - Hard delete с физическим удалением файлов
  - Отправка email артисту
- Очистка orphaned файлов через endpoint `POST /admin/files/cleanup`
- Установка курса SOL/USD через `POST /admin/settings/sol-rate`

**Управление криптовалютой:**

- Просмотр балансов всех пользователей
- Фильтрация пользователей с балансом ≥ 100 токенов
- Выбор пользователей для выплаты (все или выборочно)
- Инициация batch-выплаты:
  1. Админ подключает Phantom Wallet
  2. Выбирает пользователей для выплаты
  3. Вызывается смарт-контракт через Phantom
  4. Создаются записи в Payout и AuditLog
  5. Обновляются балансы пользователей

**Управление администраторами:**

- Добавление нового администратора:
  1. Повышение роли пользователя до ADMIN в БД
  2. Пользователь привязывает Phantom Wallet
  3. Текущий админ добавляет кошелёк в смарт-контракт
  4. Создаётся запись в AdminWallet
- Удаление администратора (аналогично, но через функцию remove_admin в контракте)

---

## СТРУКТУРА БАЗЫ ДАННЫХ

```prisma
generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["fullTextSearch"]
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ─── ENUMS ──────────────────────────────────────────

enum UserRole {
  USER
  ADMIN
}

enum SubscriptionStatus {
  ACTIVE
  EXPIRED
  CANCELLED
}

enum ListeningStatus {
  IN_PROGRESS
  COMPLETED
  ABANDONED
}

enum PayoutStatus {
  PENDING
  PROCESSING
  COMPLETED
  FAILED
}

enum LogAction {
  INSERT
  UPDATE
  DELETE
}

enum LogEntity {
  USER
  TRACK
  ALBUM
  PLAYLIST
  LISTENING
  SUBSCRIPTION
  PAYOUT
  ARTIST_BALANCE
  SYSTEM_SETTINGS
}

// ─── USERS ──────────────────────────────────────────

model User {
  id            String    @id @default(uuid())
  email         String    @unique
  username      String    @unique
  passwordHash  String
  avatarPath    String?
  role          UserRole  @default(USER)
  isArtist      Boolean   @default(false)
  isBanned      Boolean   @default(false)
  banReason     String?
  walletAddress String?   @unique
  tokenVersion  Int       @default(0)
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  artistProfile    ArtistProfile?
  subscription     Subscription?
  playlists        Playlist[]
  listenings       Listening[]
  favoriteTracks   UserFavoriteTrack[]

  @@index([email])
  @@index([walletAddress])
}

model ArtistProfile {
  id         String  @id @default(uuid())
  userId     String  @unique
  artistName String
  bio        String?
  isVerified Boolean @default(false)

  user    User           @relation(fields: [userId], references: [id], onDelete: Cascade)
  tracks  Track[]
  albums  Album[]
  balance ArtistBalance?

  @@index([artistName])
}

model ArtistBalance {
  id               String   @id @default(uuid())
  artistId         String   @unique
  totalEarned      Int      @default(0)
  totalPaid        Int      @default(0)
  availableBalance Int      @default(0)
  updatedAt        DateTime @updatedAt

  artist ArtistProfile @relation(fields: [artistId], references: [id], onDelete: Cascade)

  @@index([availableBalance])
}

// ─── MUSIC ──────────────────────────────────────────

model Track {
  id         String   @id @default(uuid())
  title      String
  artistId   String
  albumId    String?
  genre      String?
  duration   Int
  filePath   String
  coverPath  String
  fileSize   Int
  mimeType   String   @default("audio/mpeg")
  playsCount Int      @default(0)
  isActive   Boolean  @default(true)
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  artist         ArtistProfile       @relation(fields: [artistId], references: [id])
  album          Album?              @relation(fields: [albumId], references: [id])
  listenings     Listening[]
  playlistTracks PlaylistTrack[]
  favoritedBy    UserFavoriteTrack[]

  @@index([artistId])
  @@index([title])
  @@fulltext([title])
}

model Album {
  id          String   @id @default(uuid())
  title       String
  artistId    String
  coverPath   String?
  releaseDate DateTime @default(now())
  createdAt   DateTime @default(now())

  artist ArtistProfile @relation(fields: [artistId], references: [id])
  tracks Track[]

  @@index([artistId])
}

// ─── PLAYLISTS ──────────────────────────────────────

model Playlist {
  id        String   @id @default(uuid())
  title     String
  userId    String
  coverPath String?
  isDefault Boolean  @default(false)
  isPublic  Boolean  @default(false)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  user   User            @relation(fields: [userId], references: [id], onDelete: Cascade)
  tracks PlaylistTrack[]

  @@index([userId])
  @@index([isPublic])
}

model PlaylistTrack {
  id         String   @id @default(uuid())
  playlistId String
  trackId    String
  order      Int
  addedAt    DateTime @default(now())

  playlist Playlist @relation(fields: [playlistId], references: [id], onDelete: Cascade)
  track    Track    @relation(fields: [trackId], references: [id], onDelete: Cascade)

  @@unique([playlistId, trackId])
  @@index([playlistId])
}

model UserFavoriteTrack {
  id      String   @id @default(uuid())
  userId  String
  trackId String
  addedAt DateTime @default(now())

  user  User  @relation(fields: [userId], references: [id], onDelete: Cascade)
  track Track @relation(fields: [trackId], references: [id], onDelete: Cascade)

  @@unique([userId, trackId])
}

// ─── LISTENINGS ─────────────────────────────────────

model Listening {
  id               String          @id @default(uuid())
  userId           String
  trackId          String
  status           ListeningStatus @default(IN_PROGRESS)
  heartbeats       Int             @default(0)
  startedAt        DateTime        @default(now())
  lastHeartbeatAt  DateTime?
  completedAt      DateTime?

  user  User  @relation(fields: [userId], references: [id])
  track Track @relation(fields: [trackId], references: [id])

  @@index([userId, trackId, startedAt])
  @@index([trackId, completedAt])
  @@index([status, lastHeartbeatAt])
}

// ─── SUBSCRIPTION ───────────────────────────────────

model Subscription {
  id                 String             @id @default(uuid())
  userId             String             @unique
  status             SubscriptionStatus @default(ACTIVE)
  currentPeriodStart DateTime
  currentPeriodEnd   DateTime
  txSignature        String?
  amountSol          Float?
  fixedSolRate       Float?
  createdAt          DateTime           @default(now())
  updatedAt          DateTime           @updatedAt

  user User @relation(fields: [userId], references: [id])

  @@index([status, currentPeriodEnd])
}

// ─── CRYPTO PAYOUTS ─────────────────────────────────

model Payout {
  id              String       @id @default(uuid())
  artistId        String
  adminId         String
  amount          Int
  listeningsCount Int
  periodStart     DateTime
  periodEnd       DateTime
  status          PayoutStatus @default(PENDING)
  txSignature     String?
  errorMessage    String?
  createdAt       DateTime     @default(now())

  @@index([artistId])
  @@index([adminId])
  @@index([status])
  @@index([createdAt])
}

// ─── SYSTEM SETTINGS ────────────────────────────────

model SystemSettings {
  id        String   @id @default(uuid())
  key       String   @unique
  value     String
  updatedBy String?
  updatedAt DateTime @updatedAt

  @@index([key])
}

// ─── AUDIT LOG ──────────────────────────────────────

model AuditLog {
  id        String    @id @default(uuid())
  entity    LogEntity
  entityId  String
  action    LogAction
  oldData   Json?
  newData   Json?
  userId    String?
  ipAddress String?
  userAgent String?
  metadata  Json?
  createdAt DateTime  @default(now())

  @@index([entity, entityId])
  @@index([entity, createdAt])
  @@index([userId])
  @@index([action])
}

// ─── ADMIN WALLETS ──────────────────────────────────

model AdminWallet {
  id            String   @id @default(uuid())
  userId        String   @unique
  walletAddress String   @unique
  addedBy       String
  addedAt       DateTime @default(now())

  @@index([walletAddress])
}
SQL-ТРИГГЕРЫ ДЛЯ АУДИТ-ЛОГИРОВАНИЯ
Создаются в Prisma-миграции (файл migration.sql):

SQL

-- Функция для аудит-логирования
CREATE OR REPLACE FUNCTION audit_trigger_func()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO "AuditLog" (id, entity, "entityId", action, "newData", "createdAt")
    VALUES (
      gen_random_uuid(),
      TG_ARGV[0]::"LogEntity",
      NEW.id,
      'INSERT'::"LogAction",
      to_jsonb(NEW),
      NOW()
    );
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO "AuditLog" (id, entity, "entityId", action, "oldData", "newData", "createdAt")
    VALUES (
      gen_random_uuid(),
      TG_ARGV[0]::"LogEntity",
      NEW.id,
      'UPDATE'::"LogAction",
      to_jsonb(OLD),
      to_jsonb(NEW),
      NOW()
    );
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO "AuditLog" (id, entity, "entityId", action, "oldData", "createdAt")
    VALUES (
      gen_random_uuid(),
      TG_ARGV[0]::"LogEntity",
      OLD.id,
      'DELETE'::"LogAction",
      to_jsonb(OLD),
      NOW()
    );
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Триггеры на ключевые таблицы
CREATE TRIGGER audit_user
  AFTER INSERT OR UPDATE OR DELETE ON "User"
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_func('USER');

CREATE TRIGGER audit_track
  AFTER INSERT OR UPDATE OR DELETE ON "Track"
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_func('TRACK');

CREATE TRIGGER audit_album
  AFTER INSERT OR UPDATE OR DELETE ON "Album"
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_func('ALBUM');

CREATE TRIGGER audit_listening
  AFTER INSERT ON "Listening"
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_func('LISTENING');

CREATE TRIGGER audit_subscription
  AFTER INSERT OR UPDATE ON "Subscription"
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_func('SUBSCRIPTION');

CREATE TRIGGER audit_payout
  AFTER INSERT OR UPDATE ON "Payout"
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_func('PAYOUT');

CREATE TRIGGER audit_artist_balance
  AFTER INSERT OR UPDATE ON "ArtistBalance"
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_func('ARTIST_BALANCE');

CREATE TRIGGER audit_system_settings
  AFTER INSERT OR UPDATE OR DELETE ON "SystemSettings"
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_func('SYSTEM_SETTINGS');
ПРИМЕРЫ КОДОВЫХ РЕАЛИЗАЦИЙ
1. JWT-аутентификация
TypeScript

// auth/strategies/jwt.strategy.ts
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private usersService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: configService.get('JWT_SECRET'),
    });
  }

  async validate(payload: JwtPayload): Promise<User> {
    const user = await this.usersService.findById(payload.sub);
    if (!user || user.tokenVersion !== payload.tokenVersion) {
      throw new UnauthorizedException();
    }
    if (user.isBanned) {
      throw new UnauthorizedException('Аккаунт заблокирован');
    }
    return user;
  }
}

// auth/auth.service.ts
@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
    private usersService: UsersService,
  ) {}

  async login(user: User) {
    const payload: JwtPayload = {
      sub: user.id,
      tokenVersion: user.tokenVersion,
    };

    return {
      accessToken: this.jwtService.sign(payload, { expiresIn: '15m' }),
      refreshToken: this.jwtService.sign(payload, {
        expiresIn: '7d',
        secret: this.configService.get('JWT_REFRESH_SECRET'),
      }),
    };
  }

  async refresh(refreshToken: string) {
    const payload = this.jwtService.verify(refreshToken, {
      secret: this.configService.get('JWT_REFRESH_SECRET'),
    });

    const user = await this.usersService.findById(payload.sub);
    if (!user || user.tokenVersion !== payload.tokenVersion) {
      throw new UnauthorizedException('Неверный refresh token');
    }

    return this.login(user);
  }

  async revokeAllTokens(userId: string) {
    await this.usersService.incrementTokenVersion(userId);
  }
}
2. Глобальный Exception Filter
TypeScript

// common/filters/all-exceptions.filter.ts
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Внутренняя ошибка сервера';
    let errors: any = null;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'object') {
        message = (exceptionResponse as any).message || message;
        errors = (exceptionResponse as any).errors || null;
      } else {
        message = exceptionResponse as string;
      }
    } else if (exception instanceof Error) {
      this.logger.error(exception.message, exception.stack);
    }

    const isDev = process.env.NODE_ENV === 'development';

    response.status(status).json({
      statusCode: status,
      message,
      errors,
      timestamp: new Date().toISOString(),
      path: request.url,
      ...(isDev && exception instanceof Error && {
        stack: exception.stack,
      }),
    });
  }
}
3. Кастомные бизнес-исключения
TypeScript

// common/exceptions/business.exception.ts
export class BusinessException extends HttpException {
  constructor(
    public readonly errorCode: string,
    message: string,
    status: HttpStatus = HttpStatus.BAD_REQUEST,
  ) {
    super({ errorCode, message, statusCode: status }, status);
  }
}

export class SubscriptionExpiredException extends BusinessException {
  constructor() {
    super('SUBSCRIPTION_EXPIRED', 'Ваша подписка истекла', HttpStatus.FORBIDDEN);
  }
}

export class WalletNotLinkedException extends BusinessException {
  constructor() {
    super('WALLET_NOT_LINKED', 'Пожалуйста, привяжите Phantom Wallet', HttpStatus.BAD_REQUEST);
  }
}

export class InsufficientBalanceException extends BusinessException {
  constructor() {
    super('INSUFFICIENT_BALANCE', 'Минимум 100 токенов для выплаты', HttpStatus.BAD_REQUEST);
  }
}

export class OrphanedFileException extends BusinessException {
  constructor() {
    super('ORPHANED_FILE', 'Файл не найден в базе данных', HttpStatus.NOT_FOUND);
  }
}
4. User-based Rate Limiting
TypeScript

// common/guards/user-rate-limit.guard.ts
import { ThrottlerGuard } from '@nestjs/throttler';

@Injectable()
export class UserRateLimitGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, any>): Promise<string> {
    // Если пользователь авторизован, используем userId
    if (req.user && req.user.id) {
      return `user-${req.user.id}`;
    }
    // Иначе по IP (для неавторизованных запросов)
    return req.ip;
  }
}

// Использование в контроллере
@Controller('listenings')
@UseGuards(JwtAuthGuard, UserRateLimitGuard)
@Throttle(50, 3600) // 50 запросов в час
export class ListeningsController {
  // ...
}
5. Heartbeat-система с очисткой зависших сессий
TypeScript

// listenings/listenings.service.ts
@Injectable()
export class ListeningsService {
  private readonly logger = new Logger(ListeningsService.name);

  constructor(
    private prisma: PrismaService,
    private balanceService: ArtistBalanceService,
  ) {}

  async start(userId: string, trackId: string): Promise<{ listeningId: string }> {
    const listening = await this.prisma.listening.create({
      data: {
        userId,
        trackId,
        status: 'IN_PROGRESS',
        lastHeartbeatAt: new Date(),
      },
    });
    return { listeningId: listening.id };
  }

  async heartbeat(listeningId: string, userId: string): Promise<void> {
    const listening = await this.prisma.listening.findFirst({
      where: { id: listeningId, userId, status: 'IN_PROGRESS' },
    });

    if (!listening) {
      throw new NotFoundException('Активная сессия прослушивания не найдена');
    }

    const updated = await this.prisma.listening.update({
      where: { id: listeningId },
      data: {
        heartbeats: { increment: 1 },
        lastHeartbeatAt: new Date(),
      },
    });

    // 3-й heartbeat = 30 сек прослушано
    if (updated.heartbeats === 3) {
      await this.completeListening(updated);
    }

    // Очистка зависших сессий текущего пользователя
    await this.cleanupStaleSessions(userId);
  }

  private async completeListening(listening: Listening): Promise<void> {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    // Проверка антифрод: исключаем текущее прослушивание
    const recentCompleted = await this.prisma.listening.findFirst({
      where: {
        userId: listening.userId,
        trackId: listening.trackId,
        status: 'COMPLETED',
        completedAt: { gte: oneDayAgo, lt: listening.startedAt },
      },
    });

    await this.prisma.listening.update({
      where: { id: listening.id },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
      },
    });

    // Засчитываем прослушивание только если не дубликат
    if (!recentCompleted) {
      const track = await this.prisma.track.update({
        where: { id: listening.trackId },
        data: { playsCount: { increment: 1 } },
        include: { artist: true },
      });

      // Обновляем баланс артиста
      await this.balanceService.incrementBalance(track.artistId, 1);
    }
  }

  async end(listeningId: string, userId: string): Promise<void> {
    await this.prisma.listening.updateMany({
      where: { id: listeningId, userId, status: 'IN_PROGRESS' },
      data: {
        status: 'ABANDONED',
        completedAt: new Date(),
      },
    });
  }

  private async cleanupStaleSessions(userId: string): Promise<void> {
    const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);

    const { count } = await this.prisma.listening.updateMany({
      where: {
        userId,
        status: 'IN_PROGRESS',
        lastHeartbeatAt: { lt: twoMinutesAgo },
      },
      data: { status: 'ABANDONED' },
    });

    if (count > 0) {
      this.logger.log(`Очищено ${count} зависших сессий пользователя ${userId}`);
    }
  }
}
6. Сервис балансов артистов
TypeScript

// artist-balance/artist-balance.service.ts
@Injectable()
export class ArtistBalanceService {
  constructor(private prisma: PrismaService) {}

  async getOrCreate(artistId: string): Promise<ArtistBalance> {
    let balance = await this.prisma.artistBalance.findUnique({
      where: { artistId },
    });

    if (!balance) {
      balance = await this.prisma.artistBalance.create({
        data: { artistId },
      });
    }

    return balance;
  }

  async incrementBalance(artistId: string, amount: number): Promise<void> {
    await this.prisma.artistBalance.upsert({
      where: { artistId },
      create: {
        artistId,
        totalEarned: amount,
        availableBalance: amount,
      },
      update: {
        totalEarned: { increment: amount },
        availableBalance: { increment: amount },
      },
    });
  }

  async processPayouts(payouts: Array<{ artistId: string; amount: number }>): Promise<void> {
    for (const payout of payouts) {
      await this.prisma.artistBalance.update({
        where: { artistId: payout.artistId },
        data: {
          totalPaid: { increment: payout.amount },
          availableBalance: { decrement: payout.amount },
        },
      });
    }
  }

  async getArtistsEligibleForPayout(minAmount: number = 100): Promise<ArtistBalance[]> {
    return this.prisma.artistBalance.findMany({
      where: {
        availableBalance: { gte: minAmount },
      },
      include: {
        artist: {
          include: {
            user: {
              select: {
                walletAddress: true,
                username: true,
              },
            },
          },
        },
      },
    });
  }
}
7. File Storage Service (абстрактный)
TypeScript

// files/interfaces/file-storage.interface.ts
export interface IFileStorage {
  save(file: Express.Multer.File, subfolder: string): Promise<string>;
  delete(filePath: string): Promise<void>;
  exists(filePath: string): Promise<boolean>;
  getFullPath(relativePath: string): string;
}

// files/services/local-file-storage.service.ts
@Injectable()
export class LocalFileStorageService implements IFileStorage {
  private readonly uploadsDir = path.join(process.cwd(), 'uploads');

  async save(file: Express.Multer.File, subfolder: string): Promise<string> {
    const filename = `${uuid()}${path.extname(file.originalname)}`;
    const subfPath = path.join(this.uploadsDir, subfolder);
    const fullPath = path.join(subfPath, filename);

    await fs.mkdir(subfPath, { recursive: true });
    await fs.copyFile(file.path, fullPath);
    await fs.unlink(file.path); // удаляем временный файл

    return path.join(subfolder, filename);
  }

  async delete(filePath: string): Promise<void> {
    const fullPath = this.getFullPath(filePath);
    try {
      await fs.unlink(fullPath);
    } catch (error) {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    }
  }

  async exists(filePath: string): Promise<boolean> {
    try {
      await fs.access(this.getFullPath(filePath));
      return true;
    } catch {
      return false;
    }
  }

  getFullPath(relativePath: string): string {
    return path.join(this.uploadsDir, relativePath);
  }

  async findOrphaned(): Promise<string[]> {
    const orphaned: string[] = [];
    const subfolders = ['tracks', 'covers', 'avatars'];

    for (const subfolder of subfolders) {
      const dirPath = path.join(this.uploadsDir, subfolder);
      const files = await fs.readdir(dirPath);

      for (const file of files) {
        const relativePath = path.join(subfolder, file);
        const isReferenced = await this.isFileReferenced(relativePath);
        if (!isReferenced) {
          orphaned.push(relativePath);
        }
      }
    }

    return orphaned;
  }

  private async isFileReferenced(filePath: string): Promise<boolean> {
    // Проверка в Track
    const trackCount = await this.prisma.track.count({
      where: {
        OR: [{ filePath }, { coverPath: filePath }],
      },
    });
    if (trackCount > 0) return true;

    // Проверка в User (avatars)
    const userCount = await this.prisma.user.count({
      where: { avatarPath: filePath },
    });
    if (userCount > 0) return true;

    // Проверка в Album
    const albumCount = await this.prisma.album.count({
      where: { coverPath: filePath },
    });
    if (albumCount > 0) return true;

    return false;
  }
}

// files/files.module.ts
@Module({
  providers: [
    {
      provide: 'IFileStorage',
      useClass: LocalFileStorageService,
    },
  ],
  exports: ['IFileStorage'],
})
export class FilesModule {}
8. Проверка подписки при входе
TypeScript

// subscriptions/subscriptions.service.ts
@Injectable()
export class SubscriptionsService {
  constructor(private prisma: PrismaService) {}

  async checkAndNotify(userId: string): Promise<{
    needsRenewal: boolean;
    daysLeft?: number;
  }> {
    const subscription = await this.prisma.subscription.findUnique({
      where: { userId },
    });

    if (!subscription || subscription.status !== 'ACTIVE') {
      return { needsRenewal: true };
    }

    const now = new Date();
    const daysLeft = Math.ceil(
      (subscription.currentPeriodEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
    );

    if (daysLeft <= 0) {
      // Подписка истекла
      await this.prisma.subscription.update({
        where: { userId },
        data: { status: 'EXPIRED' },
      });
      return { needsRenewal: true };
    }

    if (daysLeft <= 3) {
      // Показываем баннер
      return { needsRenewal: false, daysLeft };
    }

    return { needsRenewal: false };
  }
}

// auth/auth.controller.ts
@Post('login')
async login(@Body() dto: LoginDto) {
  const user = await this.authService.validateUser(dto.email, dto.password);
  const tokens = await this.authService.login(user);

  // Проверка подписки
  const subscriptionStatus = await this.subscriptionsService.checkAndNotify(user.id);

  return {
    ...tokens,
    user: this.serializeUser(user),
    subscription: subscriptionStatus,
  };
}
ИСПОЛЬЗУЕМЫЕ ТЕХНОЛОГИИ: ВЕРСИИ И ССЫЛКИ
Клиентская часть
Технология	Версия	Ссылка
React	^19.1	https://react.dev
TypeScript	^5.8	https://www.typescriptlang.org
React Router	^7.6	https://reactrouter.com
Redux Toolkit	^2.8	https://redux-toolkit.js.org
redux-persist	^6.0	https://github.com/rt2zz/redux-persist
normalizr	^3.6	https://github.com/paularmstrong/normalizr
React Hook Form	^7.56	https://react-hook-form.com
Yup	^1.6	https://github.com/jquense/yup
Axios	^1.9	https://axios-http.com
SCSS (sass)	^1.89	https://sass-lang.com
react-window	^1.8	https://github.com/bvaughn/react-window
@solana/wallet-adapter-react	^0.15	https://github.com/anza-xyz/wallet-adapter
Cypress	^14.4	https://www.cypress.io
Jest	^29.7	https://jestjs.io
Серверная часть
Технология	Версия	Ссылка
NestJS	^11.0	https://nestjs.com
TypeScript	^5.8	https://www.typescriptlang.org
Prisma	^6.9	https://www.prisma.io
class-validator	^0.14	https://github.com/typestack/class-validator
class-transformer	^0.5	https://github.com/typestack/class-transformer
@nestjs/jwt	^11.0	https://github.com/nestjs/jwt
@nestjs/passport	^11.0	https://github.com/nestjs/passport
passport-jwt	^4.0	https://github.com/mikenicholson/passport-jwt
bcrypt	^6.0	https://github.com/kelektiv/node.bcrypt.js
@nestjs/throttler	^6.4	https://github.com/nestjs/throttler
@nestjs-modules/mailer	^2.0	https://github.com/nest-modules/mailer
Nodemailer	^6.10	https://nodemailer.com
Handlebars	^4.7	https://handlebarsjs.com
helmet	^8.1	https://helmetjs.github.io
compression	^1.8	https://github.com/expressjs/compression
music-metadata	^11.2	https://github.com/borewit/music-metadata
sharp	^0.34	https://sharp.pixelplumbing.com
multer	^1.4	https://github.com/expressjs/multer
@nestjs/schedule	^5.0	https://github.com/nestjs/schedule
@nestjs/terminus	^11.0	https://github.com/nestjs/terminus
Jest	^29.7	https://jestjs.io
dotenv	^16.5	https://github.com/motdotla/dotenv
База данных
Технология	Версия	Ссылка
PostgreSQL	17	https://www.postgresql.org
Prisma (ORM + миграции)	^6.9	https://www.prisma.io
Блокчейн / Криптовалюта
Технология	Версия	Ссылка
Solana CLI	^2.2	https://docs.solanalabs.com/cli
Anchor CLI	^0.31	https://www.anchor-lang.com
Rust	^1.87	https://www.rust-lang.org
@solana/web3.js	^2.1	https://github.com/solana-labs/solana-web3.js
@solana/spl-token	^0.4	https://github.com/solana-labs/solana-program-library
@coral-xyz/anchor (TS client)	^0.31	https://github.com/coral-xyz/anchor
DevOps
Технология	Версия	Ссылка
Docker	^28.2	https://www.docker.com
Docker Compose	^2.36	https://docs.docker.com/compose
Nginx	^1.28	https://nginx.org
ФИНАЛЬНЫЕ ЗАМЕЧАНИЯ
Все UI-тексты на русском языке — это критическое требование, нарушение недопустимо
Не использовать Redis — все кэширование и rate limiting через in-memory
Не использовать Cron — все периодические задачи заменены на событийную логику
Hard delete файлов — при удалении треков все файлы удаляются физически
Курс SOL/USD — устанавливается вручную администратором
Напоминания о подписке — только через UI-баннер при входе, без email
Адаптивность — реализуется в последнюю очередь
Администраторы равноправны — каждый может добавлять новых админов
ПРОЕКТ ГОТОВ К РЕАЛИЗАЦИИ
```
