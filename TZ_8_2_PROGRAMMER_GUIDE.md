# 8.2. Руководство программиста

## Требования к окружению
- .NET SDK 8.0
- Node.js 18+
- PostgreSQL 16 (или Docker)
- Docker Desktop (для контейнерного запуска)

## Запуск проекта (локально)
1. Backend:
   ```bash
   cd Detailing.Api
   dotnet run --urls="https://localhost:7000"
   ```
2. Frontend:
   ```bash
   cd Detailing.Frontend
   npm install
   npm run dev
   ```

## Запуск проекта (Docker)
```bash
# Создать .env
Copy-Item .env.example .env

# Запуск контейнеров
docker-compose up -d
```

## Конфигурации
- `.env` — переменные окружения (пароли, ключи).
- `appsettings.json` — параметры backend.

## Структура проекта
```
Detailing/
├── Detailing.Api/        # Web API
├── Detailing.Core/       # Бизнес-логика и сущности
├── Detailing.Frontend/   # UI (React)
├── docker-compose.yml
└── .env.example
```

## Основные команды
- `dotnet run` — запуск backend.
- `npm run dev` — запуск frontend.
- `docker-compose up -d` — запуск всех сервисов.
- `docker-compose logs -f` — просмотр логов.

## Рекомендации
- Перед production запуском заменить пароли и ключи.
- Настроить HTTPS и firewall.
- Делать регулярные бэкапы БД.
