# ReportService API Documentation (Simplified)

## Обзор

Упрощенная версия ReportService предоставляет базовую отчетность для деталинг-центра с двумя основными типами отчетов: по выручке и по услугам.

## Основные возможности

### 📊 Отчеты по выручке
- Отчеты по выручке за произвольный период
- Подсчет общего количества заказов
- Расчет общей выручки

### 🛠️ Отчеты по услугам
- Статистика услуг за период
- Количество заказов по каждой услуге
- Общая выручка от каждой услуги

## API Endpoints

### Base URL
```
/api/report
```

### Revenue Reports

#### GET /revenue
Получить отчет по выручке за период
- **Query Parameters:**
  - `startDate`: Начальная дата (обязательный)
  - `endDate`: Конечная дата (обязательный)
- **Response:** `RevenueReportDto`

**Пример запроса:**
```http
GET /api/report/revenue?startDate=2024-01-01&endDate=2024-12-31
```

### Service Reports

#### GET /services
Получить статистику услуг за период
- **Query Parameters:**
  - `startDate`: Начальная дата (обязательный)
  - `endDate`: Конечная дата (обязательный)
- **Response:** `ServiceStatsDto[]`

**Пример запроса:**
```http
GET /api/report/services?startDate=2024-01-01&endDate=2024-12-31
```

## Data Transfer Objects (DTOs)

### RevenueReportDto
```json
{
    "totalRevenue": 125000.00,
    "totalOrders": 45,
    "startDate": "2024-01-01T00:00:00",
    "endDate": "2024-12-31T23:59:59"
}
```

### ServiceStatsDto
```json
[
    {
        "serviceName": "Полная мойка автомобиля",
        "ordersCount": 25,
        "totalRevenue": 75000.00
    },
    {
        "serviceName": "Детейлинг салона",
        "ordersCount": 15,
        "totalRevenue": 45000.00
    }
]
```

## Примеры использования

### Получение отчета по выручке за 2024 год
```http
GET /api/report/revenue?startDate=2024-01-01&endDate=2024-12-31
Authorization: Bearer your-jwt-token
```

**Ответ:**
```json
{
    "totalRevenue": 250000.00,
    "totalOrders": 120,
    "startDate": "2024-01-01T00:00:00",
    "endDate": "2024-12-31T00:00:00"
}
```

### Получение статистики услуг за январь 2024
```http
GET /api/report/services?startDate=2024-01-01&endDate=2024-01-31
Authorization: Bearer your-jwt-token
```

**Ответ:**
```json
[
    {
        "serviceName": "Полная мойка",
        "ordersCount": 15,
        "totalRevenue": 45000.00
    },
    {
        "serviceName": "Полировка кузова",
        "ordersCount": 8,
        "totalRevenue": 32000.00
    },
    {
        "serviceName": "Детейлинг салона",
        "ordersCount": 12,
        "totalRevenue": 48000.00
    }
]
```

## Особенности реализации

### Простота и эффективность
- Минимальный набор endpoints для базовой отчетности
- Быстрые запросы к базе данных с группировкой
- Легкое расширение при необходимости

### Использование Entity Framework
- Прямые запросы к таблицам `orders` и `orderservices`
- Включение связанных данных через `Include()`
- Группировка и агрегация на уровне базы данных

### Безопасность
- Все endpoints требуют аутентификации (JWT Bearer token)
- Валидация входных параметров (даты)
- Обработка ошибок с возвратом соответствующих HTTP статусов

## Обработка ошибок

API возвращает следующие HTTP статусы:
- `200 OK` - Успешный запрос
- `400 Bad Request` - Некорректные параметры запроса (например, startDate > endDate)
- `401 Unauthorized` - Отсутствует или недействительный токен
- `500 Internal Server Error` - Внутренняя ошибка сервера

Все ошибки возвращаются в формате:
```json
{
    "message": "Описание ошибки"
}
```

## Тестирование

Для тестирования API можно использовать:

1. **Swagger UI** (в режиме разработки): `https://localhost:7000/swagger`
2. **HTTP файл**: `Detailing.Api.http` содержит примеры запросов
3. **Postman** или другие HTTP клиенты

### Пример аутентификации
```http
POST /api/auth/login
Content-Type: application/json

{
    "username": "admin",
    "password": "your-password"
}
```

## Расширение функциональности

При необходимости добавления новых типов отчетов:

1. Добавить новый метод в `IReportService`
2. Реализовать метод в `ReportService`
3. Добавить соответствующий endpoint в `ReportController`
4. Создать необходимые DTO

### Пример добавления отчета по работникам:
```csharp
// В IReportService
Task<List<WorkerStatsDto>> GetWorkerStatsAsync(DateTime startDate, DateTime endDate);

// В ReportService
public async Task<List<WorkerStatsDto>> GetWorkerStatsAsync(DateTime startDate, DateTime endDate)
{
    // Реализация...
}

// В ReportController
[HttpGet("workers")]
public async Task<ActionResult<List<WorkerStatsDto>>> GetWorkerStats(
    [FromQuery] DateTime startDate, 
    [FromQuery] DateTime endDate)
{
    // Реализация...
}
```
