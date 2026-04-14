-- Исправление обратных слешей на прямые в avatarPath
-- Выполнить в PostgreSQL

-- Проверяем текущие данные
SELECT id, username, avatarPath FROM "User" WHERE avatarPath LIKE '%\%';

-- Исправляем
UPDATE "User"
SET "avatarPath" = REPLACE("avatarPath", '\', '/')
WHERE "avatarPath" LIKE '%\%';

-- Проверяем результат
SELECT id, username, "avatarPath" FROM "User" WHERE "avatarPath" IS NOT NULL;
