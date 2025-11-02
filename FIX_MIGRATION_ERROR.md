# 🔧 Исправление ошибки миграции

## Проблема

При запуске Docker контейнеров возникает ошибка:
```
ERROR: column "commission_percent" of relation "users" already exists
```

Это происходит потому, что SQL-скрипты миграций конфликтуют с автоматическим созданием таблиц через Entity Framework.

## ✨ Решение

Теперь приложение **полностью использует Entity Framework** для создания таблиц:
- ✅ Все таблицы создаются автоматически из C# моделей
- ✅ Нет конфликтов между SQL-скриптами и EF
- ✅ Гарантированная синхронизация схемы БД с кодом

## 🚀 Инструкция по обновлению

### Вариант 1: Пересоздать базу данных (рекомендуется для нового сервера)

Если это новый сервер и в базе нет важных данных:

```bash
# 1. Остановить и удалить контейнеры вместе с данными БД
cd ~/detailing_web/Detailing
docker compose down -v

# 2. Получить последние изменения (с исправленной миграцией)
git pull origin main

# 3. Запустить заново
docker compose up -d

# 4. Проверить статус
docker compose ps

# 5. Проверить логи
docker compose logs -f
```

### Вариант 2: Исправить миграцию вручную (если есть данные)

Если в базе уже есть важные данные:

```bash
# 1. Остановить контейнеры
docker compose down

# 2. Обновить код с исправленной миграцией
git pull origin main

# 3. Запустить только PostgreSQL
docker compose up -d postgres

# 4. Подождать пока PostgreSQL запустится
sleep 5

# 5. Запустить остальные сервисы
docker compose up -d

# 6. Проверить логи
docker compose logs -f
```

### Вариант 3: Удалить проблемную миграцию из контейнера

Если не можете обновить код:

```bash
# 1. Остановить контейнеры
docker compose down

# 2. Удалить volume с данными PostgreSQL
docker volume rm detailing_postgres_data

# 3. Временно переименовать проблемную миграцию
cd ~/detailing_web/Detailing/Detailing.Core/Migrations
mv AddCommissionPercentToUsers.sql AddCommissionPercentToUsers.sql.bak

# 4. Запустить контейнеры
cd ~/detailing_web/Detailing
docker compose up -d

# 5. Вернуть миграцию обратно (она уже не нужна, т.к. колонка есть в начальной схеме)
cd Detailing.Core/Migrations
mv AddCommissionPercentToUsers.sql.bak AddCommissionPercentToUsers.sql
```

## 🔍 Проверка результата

После любого из вариантов проверьте:

```bash
# Статус контейнеров (все должны быть Up и healthy)
docker compose ps

# Логи backend (не должно быть ошибок)
docker compose logs backend | tail -50

# Логи postgres (не должно быть ERROR)
docker compose logs postgres | tail -50

# Проверка доступности приложения
curl http://localhost
curl http://localhost/api
```

Все 3 контейнера должны быть в статусе **Up**:
```
NAME                  STATUS
detailing-postgres    Up (healthy)
detailing-backend     Up
detailing-frontend    Up (healthy)
```

## 🌐 Доступ к приложению

После успешного запуска приложение будет доступно:
- **Frontend**: http://your-server-ip
- **Backend API**: http://your-server-ip/api

## 📝 Что было исправлено

Миграция `AddCommissionPercentToUsers.sql` была обновлена и теперь проверяет существование колонки перед добавлением:

```sql
-- Старая версия (вызывала ошибку)
ALTER TABLE users ADD COLUMN commission_percent NUMERIC(5,2) DEFAULT 0;

-- Новая версия (идемпотентная)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'users' AND column_name = 'commission_percent'
    ) THEN
        ALTER TABLE users ADD COLUMN commission_percent NUMERIC(5,2) DEFAULT 0;
    END IF;
END $$;
```

## ⚠️ Важно

- **Вариант 1** удалит все данные из базы - используйте только для нового сервера
- **Вариант 2** сохранит данные, но требует обновления кода
- **Вариант 3** - временное решение, лучше использовать Вариант 1 или 2

## 🔄 Если проблема повторяется

Если после всех действий проблема остается:

```bash
# Полная очистка и перезапуск
docker compose down -v
docker system prune -a -f
git pull origin main
docker compose up -d --build
```

---

**После исправления приложение должно запуститься без ошибок!** 🎉
