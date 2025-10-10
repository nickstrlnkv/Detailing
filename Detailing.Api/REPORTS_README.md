# ReportService API Documentation

## Обзор

ReportService предоставляет комплексную систему отчетности для деталинг-центра, включая аналитику по выручке, услугам, работникам, инвентарю, заказам и клиентам.

## Основные возможности

### 📊 Отчеты по выручке
- Месячные отчеты по выручке с возможностью фильтрации по году
- Отчеты по выручке за произвольный период
- Расчет прибыли и маржинальности

### 🛠️ Отчеты по услугам
- Топ услуг по популярности и выручке
- Статистика услуг за период
- Средняя цена услуг

### 👥 Отчеты по работникам
- Топ работников по заработку
- Статистика работников за период
- Средний заработок на заказ

### 📦 Отчеты по инвентарю
- Месячное использование инвентаря
- Использование инвентаря за период
- Расчет стоимости использованного инвентаря

### 📋 Отчеты по заказам
- Общая статистика заказов
- Статистика заказов за период
- Количество заказов по статусам

### 👤 Отчеты по клиентам
- Общая статистика клиентов
- Статистика клиентов за период
- Аналитика по автомобилям клиентов

### 🎯 Dashboard отчеты
- Сводные данные для дашборда (текущий месяц)
- Сводные данные за произвольный период

## API Endpoints

### Base URL
```
/api/report
```

### Revenue Reports

#### GET /revenue/monthly
Получить месячные отчеты по выручке
- **Query Parameters:**
  - `year` (optional): Год для фильтрации
- **Response:** `RevenueReportDto[]`

#### GET /revenue/period
Получить отчет по выручке за период
- **Query Parameters:**
  - `startDate`: Начальная дата
  - `endDate`: Конечная дата
- **Response:** `RevenueReportDto`

### Service Reports

#### GET /services/top
Получить топ услуг по популярности
- **Query Parameters:**
  - `limit` (default: 10): Количество услуг в отчете
- **Response:** `ServiceStatsDto[]`

#### GET /services/period
Получить статистику услуг за период
- **Query Parameters:**
  - `startDate`: Начальная дата
  - `endDate`: Конечная дата
- **Response:** `ServiceStatsDto[]`

### Worker Reports

#### GET /workers/top
Получить топ работников по заработку
- **Query Parameters:**
  - `limit` (default: 10): Количество работников в отчете
- **Response:** `WorkerStatsDto[]`

#### GET /workers/period
Получить статистику работников за период
- **Query Parameters:**
  - `startDate`: Начальная дата
  - `endDate`: Конечная дата
- **Response:** `WorkerStatsDto[]`

### Inventory Reports

#### GET /inventory/monthly
Получить месячное использование инвентаря
- **Query Parameters:**
  - `year` (optional): Год для фильтрации
- **Response:** `InventoryUsageDto[]`

#### GET /inventory/period
Получить использование инвентаря за период
- **Query Parameters:**
  - `startDate`: Начальная дата
  - `endDate`: Конечная дата
- **Response:** `InventoryUsageDto[]`

### Order Reports

#### GET /orders/stats
Получить общую статистику заказов
- **Response:** `OrderStatsDto`

#### GET /orders/stats/period
Получить статистику заказов за период
- **Query Parameters:**
  - `startDate`: Начальная дата
  - `endDate`: Конечная дата
- **Response:** `OrderStatsDto`

#### GET /orders/status-counts
Получить количество заказов по статусам
- **Response:** `OrderStatusCountDto[]`

### Client Reports

#### GET /clients/stats
Получить общую статистику клиентов
- **Response:** `ClientStatsDto`

#### GET /clients/stats/period
Получить статистику клиентов за период
- **Query Parameters:**
  - `startDate`: Начальная дата
  - `endDate`: Конечная дата
- **Response:** `ClientStatsDto`

### Dashboard Reports

#### GET /dashboard
Получить данные для дашборда (текущий месяц)
- **Response:** Dashboard data object

#### GET /dashboard/period
Получить данные для дашборда за период
- **Query Parameters:**
  - `startDate`: Начальная дата
  - `endDate`: Конечная дата
- **Response:** Dashboard data object

## Data Transfer Objects (DTOs)

### RevenueReportDto
```csharp
{
    "totalRevenue": decimal,
    "totalCost": decimal,
    "totalProfit": decimal,
    "totalOrders": int,
    "uniqueClients": int,
    "month": DateOnly,
    "profitMargin": decimal // Calculated property
}
```

### ServiceStatsDto
```csharp
{
    "serviceId": int,
    "serviceName": string,
    "basePrice": decimal,
    "timesUsed": long,
    "totalRevenue": decimal,
    "averagePrice": decimal // Calculated property
}
```

### WorkerStatsDto
```csharp
{
    "userId": int,
    "username": string,
    "role": string,
    "ordersCompleted": long,
    "totalEarned": decimal,
    "averageEarningPerOrder": decimal // Calculated property
}
```

### InventoryUsageDto
```csharp
{
    "month": DateOnly,
    "inventoryItemId": int,
    "inventoryItemName": string,
    "totalUsed": decimal,
    "costPrice": decimal,
    "totalCost": decimal // Calculated property
}
```

### OrderStatsDto
```csharp
{
    "totalOrders": int,
    "createdOrders": int,
    "inGarageOrders": int,
    "inProgressOrders": int,
    "doneOrders": int,
    "takenOrders": int,
    "averageOrderValue": decimal,
    "firstOrderDate": DateOnly?,
    "lastOrderDate": DateOnly?
}
```

### OrderStatusCountDto
```csharp
{
    "status": OrderStatus,
    "count": int,
    "totalValue": decimal
}
```

### ClientStatsDto
```csharp
{
    "totalClients": int,
    "newClientsThisMonth": int,
    "activeClients": int,
    "averageOrdersPerClient": decimal,
    "averageOrderValuePerClient": decimal,
    "topCarManufacturer": string?,
    "topCarModel": string?,
    "mostCommonCarColor": string?
}
```

## Примеры использования

### Получение месячной выручки за 2024 год
```http
GET /api/report/revenue/monthly?year=2024
```

### Получение топ-5 услуг
```http
GET /api/report/services/top?limit=5
```

### Получение статистики за последний квартал
```http
GET /api/report/dashboard/period?startDate=2024-01-01&endDate=2024-03-31
```

## Особенности реализации

### Использование представлений базы данных
ReportService активно использует существующие представления PostgreSQL:
- `monthly_stats` - для месячной статистики
- `monthly_inventory_usage` - для месячного использования инвентаря
- `top_services` - для топ услуг
- `top_workers` - для топ работников

### Производительность
- Все запросы оптимизированы для работы с большими объемами данных
- Используются индексы базы данных для быстрого поиска
- Группировка и агрегация выполняются на уровне базы данных

### Безопасность
- Все endpoints требуют аутентификации (JWT Bearer token)
- Валидация входных параметров
- Обработка ошибок с возвратом соответствующих HTTP статусов

## Обработка ошибок

API возвращает следующие HTTP статусы:
- `200 OK` - Успешный запрос
- `400 Bad Request` - Некорректные параметры запроса
- `401 Unauthorized` - Отсутствует или недействительный токен
- `500 Internal Server Error` - Внутренняя ошибка сервера

Все ошибки возвращаются в формате:
```json
{
    "message": "Описание ошибки"
}
```
