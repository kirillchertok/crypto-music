# Crypto Music Platform

Fullstack веб-приложение для прослушивания музыки с механикой начисления криптовалюты артистам за подтверждённые прослушивания.

## Архитектура

- **Client** — React 19 + TypeScript (порт 3000)
- **Server** — NestJS 11 + Prisma (порт 5000)
- **Contract** — Solana + Anchor смарт-контракты
- **PostgreSQL** — порт 5432
- **Nginx** — раздача статики + проксирование (порт 80)
- **MailHog** — тестирование email (порт 8025)

## Локальная разработка

### Требования

- Node.js >= 20
- Docker и Docker Compose
- PostgreSQL (для локального запуска без Docker)

### Быстрый старт (Docker)

```bash
# Запуск всех сервисов
docker-compose up

# Запуск в фоновом режиме
docker-compose up -d

# Остановка
docker-compose down

# Остановка с удалением данных
docker-compose down -v
```

### Локальный запуск (без Docker)

1. **База данных:**
   - Убедитесь, что PostgreSQL запущен на порту 5432
   - Создайте базу данных: `CREATE DATABASE music_platform;`

2. **Сервер:**
   ```bash
   cd server
   cp .env.example .env
   # Отредактируйте DATABASE_URL в .env
   npm install
   npx prisma migrate dev
   npm run start:dev
   ```

3. **Клиент:**
   ```bash
   cd client
   npm install
   npm run dev
   ```

### Порты

| Сервис     | Порт |
|------------|------|
| Client     | 3000 |
| Server     | 5000 |
| PostgreSQL | 5432 |
| Nginx      | 80   |
| MailHog UI | 8025 |

## Структура проекта

```
streaming-service/
├── client/          # React + TypeScript
├── server/          # NestJS + Prisma
├── contract/        # Solana + Anchor
├── docker-compose.yml
├── nginx.conf
└── .env.example
```

## Переменные окружения

Скопируйте `.env.example` в `.env` в корне проекта и настройте значения:

```bash
DB_PASSWORD=your_db_password
SERVER_PORT=5000
JWT_SECRET=your_jwt_secret
```

## Тестирование

```bash
# Сервер
cd server
npm run test

# Клиент
cd client
npm run test
```

## Разработка по фазам

Проект реализуется поэтапно согласно `instruction.md` в папке `info/`.
