# 🔧 Исправление ошибки "column completed_at does not exist"

## Проблема

При создании заказа возникает ошибка:
```
column "completed_at" of relation "orders" does not exist
```

Это происходит потому, что база данных была создана из старых SQL-скриптов, которые не содержали все необходимые колонки.

## ✅ Решение

Добавлен **автоматический механизм миграций** в `DatabaseInitializationService`, который:
- ✅ Проверяет наличие всех необходимых колонок
- ✅ Автоматически добавляет недостающие колонки
- ✅ Безопасен для повторного запуска
- ✅ Не требует ручного вмешательства

## 🚀 Инструкция для сервера

### Вариант 1: Обновить код и перезапустить (рекомендуется)

```bash
# 1. Перейти в директорию проекта
cd ~/detailing_web/Detailing

# 2. Остановить контейнеры
docker compose down

# 3. Получить последние изменения
git pull origin main

# 4. Пересобрать и запустить backend
docker compose up -d --build backend

# 5. Проверить логи (должен добавить недостающие колонки)
docker compose logs -f backend
```

Вы увидите в логах:
```
Проверка и применение миграций...
Добавление колонки completed_at в таблицу orders...
✓ Колонка completed_at добавлена
✓ Все миграции применены успешно
```

### Вариант 2: Пересоздать базу данных (если нет важных данных)

```bash
# 1. Остановить и удалить контейнеры с данными
cd ~/detailing_web/Detailing
docker compose down -v

# 2. Получить обновления
git pull origin main

# 3. Запустить заново
docker compose up -d

# 4. Проверить логи
docker compose logs -f backend
```

## 🔍 Проверка результата

```bash
# Проверить что все контейнеры запущены
docker compose ps

# Проверить структуру таблицы orders
docker compose exec postgres psql -U postgres -d detailing_database -c "\d orders"

# Должны быть колонки:
# - completed_at
# - payment_type
# - acquiring_fee
# - overhead_amount
```

## 📋 Что было добавлено

### DatabaseInitializationService.cs

Новый метод `ApplyMigrationsAsync()` автоматически добавляет:

1. **orders.completed_at** - дата завершения заказа
2. **orders.payment_type** - тип оплаты (Cash/Card/BankTerminal)
3. **orders.acquiring_fee** - комиссия эквайринга
4. **orders.overhead_amount** - накладные расходы
5. **balance.acquiring_fee_percent** - процент комиссии эквайринга

Метод вызывается автоматически при каждом запуске приложения для существующих баз данных.

## 🎯 Как это работает

```
Backend запускается
    ↓
DatabaseInitializationService.InitializeAsync()
    ↓
Проверяет наличие таблиц
    ↓
Если таблицы существуют:
  → ApplyMigrationsAsync()
  → Проверяет каждую колонку
  → Добавляет недостающие
    ↓
Готово! ✅
```

## ⚠️ Важно

- Миграции применяются **автоматически** при запуске backend
- Безопасно для существующих данных
- Идемпотентно (можно запускать многократно)
- Не требует остановки приложения

## 🔄 Если проблема повторяется

Если после обновления ошибка остается:

```bash
# Проверить логи backend
docker compose logs backend | grep -i "migration\|completed_at"

# Вручную добавить колонку (если автоматика не сработала)
docker compose exec postgres psql -U postgres -d detailing_database -c \
  "ALTER TABLE orders ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP WITHOUT TIME ZONE"

# Перезапустить backend
docker compose restart backend
```

## 📚 Дополнительная информация

- **Автоматические миграции**: `DatabaseInitializationService.cs`
- **Entity Framework модели**: `Detailing.Core/Entities/`
- **Конфигурация БД**: `DetailingDatabaseContext.cs`

---

**Теперь приложение автоматически обновляет схему БД при запуске!** 🎉
