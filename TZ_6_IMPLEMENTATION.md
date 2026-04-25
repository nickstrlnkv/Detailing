# 6. Разработка и реализация

## 6.1. Настройка окружения и создание проекта

**Минимальные требования:**
- .NET SDK 8.0
- Node.js 18+
- PostgreSQL 16 (или Docker)

**Инициализация:**
- Backend: `Detailing.Api` (ASP.NET Core Web API).
- Frontend: `Detailing.Frontend` (React + Vite).
- БД: PostgreSQL + миграции в `Detailing.Core/Migrations`.

**Варианты запуска:**
- **Локально:** запуск backend и frontend отдельно.
- **Docker Compose:** единый запуск всех контейнеров (backend, frontend, postgres, nginx).

## 6.2. Реализация по слоям/модулям

### Инфраструктура
- Конфигурация `appsettings.json` и переменных окружения.
- Подключение к БД и логирование.

### Data Access Layer (DAL)
- EF Core модели (Users, Orders, Services, Inventory, Balance и др.).
- Миграции SQL.
- Репозитории на базе DbContext.

### Service Layer
- Бизнес‑сценарии: создание заказов, расчет прибыли, начисления и выплаты зарплат.
- Сервисы: `OrderService`, `BalanceService`, `ReportService`, `UserService` и др.

### API слой
- Контроллеры по доменам: Auth, Users, Clients, Orders, Services, Inventory, Reports, Balance.
- DTO для обмена между слоями.

### UI слой
- React‑страницы: Dashboard, Orders, Inventory, Reports, Expenses, Settings.
- Таблицы, формы и визуализация метрик.

## 6.3. Интеграция компонентов

- **Frontend** взаимодействует с backend через `/api/*`.
- **Backend** работает с PostgreSQL через EF Core.
- Отчеты и аналитика строятся из агрегированных запросов и представлений БД.

## 6.4. Процесс кодирования и рефакторинг

- Разработка итерациями по модулям (users → orders → inventory → balance → reports).
- Регулярный рефакторинг DTO и сервисов после расширения функционала.
- Улучшение UI по мере добавления сценариев (например, модальные окна оценок работников).

## 6.5. Документирование кода

- XML/summary‑комментарии в коде (по необходимости).
- Документация API через Swagger/OpenAPI (при включенной конфигурации).
- Подробные readme‑файлы по функциональности и запуску.
