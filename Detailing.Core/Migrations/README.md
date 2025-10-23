# Database Migrations

Этот каталог содержит SQL-скрипты для инициализации и миграции базы данных.

## Первичная инициализация базы данных

### ⭐ Рекомендуемый способ: Entity Framework (Автоматически)

**Все таблицы создаются на основе Entity Framework моделей через `DatabaseInitializationService`.**

Это основной и рекомендуемый способ инициализации базы данных:

1. Убедитесь, что PostgreSQL запущен
2. Настройте строку подключения в `appsettings.json`:
   ```json
   {
     "ConnectionStrings": {
       "DefaultConnection": "Host=localhost;Database=detailing;Username=your_user;Password=your_password"
     }
   }
   ```
3. Запустите приложение:
   ```bash
   cd Detailing.API
   dotnet run
   ```

4. **Приложение автоматически:**
   - ✅ Создаст все таблицы на основе Entity Framework моделей из `DetailingDatabaseContext`
   - ✅ Создаст все индексы и внешние ключи
   - ✅ Инициализирует начальные данные (balance records)
   - ✅ Создаст пользователя `owner` с случайным паролем
   - ✅ Выведет пароль в консоль (сохраните его!)

**Преимущества этого подхода:**
- Гарантированная синхронизация схемы БД с моделями C#
- Автоматическое применение всех изменений в моделях
- Не требует ручного выполнения SQL-скриптов
- Безопасно для повторного запуска

### Альтернативный способ: Ручная инициализация через SQL

Если по какой-то причине нужно создать схему вручную (не рекомендуется):

```bash
psql -U your_username -d your_database -f "00_initial_schema.sql"
```

⚠️ **Внимание:** Ручной SQL-скрипт может устареть при изменении моделей Entity Framework. Всегда используйте автоматическую инициализацию для гарантии актуальности схемы.

## Миграции

Миграции применяются в следующем порядке:

1. **00_initial_schema.sql** - Первичная схема базы данных (все таблицы)
2. **add_client_vehicles.sql** - Добавление таблицы client_vehicles и поля vehicle_id в orders
3. **add_payment_type_to_orders.sql** - Добавление типа оплаты к заказам
4. **add_balance_system.sql** - Система учета баланса
5. **add_acquiring_fee.sql** - Эквайринговые комиссии
6. **add_inventory_payment_and_order_overhead.sql** - Расходные материалы и накладные расходы
7. **add_worker_ratings_and_user_name.sql** - Рейтинги работников
8. **add_name_field_to_users.sql** - Поле имени для пользователей
9. **AddCommissionPercentToUsers.sql** - Процент комиссии работников
10. **UpdateProfitCalculation.sql** - Обновление расчета прибыли

## Проверка миграций

Для проверки, какие таблицы существуют:

```bash
psql -U your_username -d your_database -f "check_migration.sql"
```

## Структура базы данных

### Основные таблицы:

- **users** - Пользователи системы (владелец, администраторы, работники)
- **clients** - Клиенты
- **client_vehicles** - Автомобили клиентов (множественные)
- **services** - Услуги детейлинга
- **inventory_items** - Расходные материалы
- **orders** - Заказы
- **orderservices** - Услуги в заказе
- **orderworkers** - Работники в заказе
- **orderinventoryusage** - Использование материалов в заказе
- **balance** - Баланс по типам оплаты
- **balance_transaction** - История транзакций
- **worker_ratings** - Оценки работников

### Представления (Views):

- **monthly_stats** - Статистика по месяцам
- **top_services** - Популярные услуги
- **top_workers** - Лучшие работники
- **monthly_inventory_usage** - Использование материалов по месяцам

## Примечания

- Все миграции должны быть идемпотентными (безопасны для повторного запуска)
- Используйте `IF NOT EXISTS` и `ON CONFLICT DO NOTHING` где возможно
- Всегда делайте резервную копию перед применением миграций
- Миграции с префиксом `add_` добавляют новые функции к существующей схеме

## Резервное копирование

Создать резервную копию:
```bash
pg_dump -U your_username -d your_database -F c -f backup.dump
```

Восстановить из резервной копии:
```bash
pg_restore -U your_username -d your_database -c backup.dump
```
