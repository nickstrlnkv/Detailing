# 4. Проектирование архитектуры

## 4.1. Архитектура приложения

Выбрана **клиент‑серверная архитектура** с разделением на слои:
- **Frontend (React + TypeScript)** — UI и взаимодействие пользователя;
- **Backend (ASP.NET Core Web API)** — бизнес‑логика и REST API;
- **Database (PostgreSQL)** — хранение данных и агрегированных представлений.

Это обеспечивает гибкость, независимое масштабирование и удобство поддержки.

## 4.2. Основные модули и их взаимодействие

**Backend (логические модули):**
- **Auth** — аутентификация и токены.
- **Users** — управление пользователями и ролями.
- **Clients/Vehicles** — карточки клиентов и авто.
- **Orders** — формирование и жизненный цикл заказов.
- **Services** — справочник услуг.
- **Inventory** — учет расходников и себестоимости.
- **Balance** — финансовые операции, балансы, выплаты.
- **Reports** — аналитика и отчеты.
- **WorkerRatings** — оценки работников.
- **Notifications** — уведомления.

**Frontend:**
- страницы Dashboard, Orders, Reports, Inventory, Expenses, Settings, UserProfile и др.

**Взаимодействие:**
1. UI вызывает REST API.
2. API валидирует входные данные и вызывает сервисный слой.
3. Сервисный слой обращается к БД через EF Core.
4. Ответ возвращается в UI в формате JSON.

## 4.3. Структура базы данных

Структура БД отражает основные сущности: пользователи, клиенты, заказы, услуги, расходники, балансы, транзакции, оценки, уведомления. Подробная структура приведена в разделе 3 (информационное обеспечение).

## Диаграммы

### Контекст (C4 Level 1)
```mermaid
flowchart LR
    User[Пользователь] --> UI[Web UI (React)]
    UI --> API[REST API (.NET)]
    API --> DB[(PostgreSQL)]
```

### Контейнеры (C4 Level 2)
```mermaid
flowchart TB
    UI[Frontend контейнер
React + Vite] -->|HTTPS/JSON| API[Backend контейнер
ASP.NET Core]
    API --> DB[(PostgreSQL)]
    API -->|Логи| Logs[Логирование]
```

### Компоненты backend (условно)
```mermaid
flowchart TB
    Controllers --> Services --> Repositories --> DB[(PostgreSQL)]
```

### UML (пример компонентов)
```mermaid
classDiagram
    class OrderService
    class BalanceService
    class ReportService
    class UserService

    OrderService --> Order
    BalanceService --> BalanceTransaction
    ReportService --> Order
    UserService --> User
```

> Диаграммы являются текстовыми аналогами C4/UML‑моделей и могут быть перенесены в Visio/Miro по необходимости.
