# 🚀 Быстрый старт с Docker

## Запуск за 3 команды

```bash
# 1. Создайте .env файл (содержит ключ активации)
cp .env.example .env

# 2. Запустите приложение
docker-compose up -d

# 3. Откройте браузер
# http://localhost
```

> **Примечание:** Приложение автоматически активируется при запуске через переменную окружения `ACTIVATION_KEY` из `.env` файла.

## Что происходит?

Docker автоматически:
- ✅ Скачает и настроит PostgreSQL 16
- ✅ Соберет и запустит .NET 8.0 API
- ✅ Соберет и запустит React frontend
- ✅ Настроит сеть между контейнерами
- ✅ Инициализирует базу данных
- ✅ Активирует приложение через ключ из `.env`

## Полезные команды

```bash
# Просмотр логов
docker-compose logs -f

# Остановка
docker-compose stop

# Перезапуск
docker-compose restart

# Удаление (данные БД сохранятся)
docker-compose down
```

## Порты

- **Frontend**: http://localhost:80
- **Backend API**: http://localhost:80/api
- **PostgreSQL**: localhost:5432 (для локального доступа)

## Проблемы?

- **Активация**: [ACTIVATION_GUIDE.md](./ACTIVATION_GUIDE.md)
- **Деплой**: [DOCKER_DEPLOYMENT.md](./DOCKER_DEPLOYMENT.md)
