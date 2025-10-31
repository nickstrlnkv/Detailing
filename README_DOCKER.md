# 🐳 Detailing - Docker Deployment

Система управления детейлинг-центром с полной Docker-инфраструктурой для быстрого деплоя.

## 🎯 Возможности

- **Backend**: .NET 8.0 Web API с JWT аутентификацией
- **Frontend**: React 18 + TypeScript + Vite + TailwindCSS
- **Database**: PostgreSQL 16 с автоматической инициализацией
- **Reverse Proxy**: Nginx для production-ready деплоя
- **Docker**: Полная контейнеризация всех сервисов

## 🚀 Быстрый старт

### Локальная разработка (без Docker)

```bash
# Backend
cd Detailing.Api
dotnet run --urls="https://localhost:7000"

# Frontend
cd Detailing.Frontend
npm install
npm run dev
```

### Production деплой с Docker

```bash
# 1. Клонируйте репозиторий
git clone <your-repo-url>
cd Detailing

# 2. Настройте переменные окружения
cp .env.example .env
nano .env  # Измените пароли!

# 3. Запустите
docker-compose up -d

# 4. Откройте браузер
# http://your-server-ip
```

**Подробная инструкция**: [DOCKER_DEPLOYMENT.md](./DOCKER_DEPLOYMENT.md)

## 📦 Структура проекта

```
Detailing/
├── Detailing.Api/              # Backend API (.NET 8.0)
│   ├── Controllers/            # API контроллеры
│   ├── Program.cs              # Точка входа
│   └── Dockerfile              # Docker образ для backend
├── Detailing.Core/             # Бизнес-логика и данные
│   ├── Entities/               # Модели данных
│   ├── Services/               # Сервисы
│   ├── DTOs/                   # Data Transfer Objects
│   └── Migrations/             # SQL миграции
├── Detailing.Frontend/         # Frontend (React + Vite)
│   ├── src/                    # Исходный код
│   ├── Dockerfile              # Docker образ для frontend
│   └── nginx.conf              # Nginx конфигурация
├── docker-compose.yml          # Оркестрация контейнеров
├── .env.example                # Пример переменных окружения
└── DOCKER_DEPLOYMENT.md        # Подробная документация
```

## 🔧 Технологии

### Backend
- .NET 8.0
- Entity Framework Core
- PostgreSQL (Npgsql)
- JWT Authentication
- BCrypt для хеширования паролей

### Frontend
- React 18
- TypeScript
- Vite
- React Router v6
- Axios
- Zustand (state management)
- TanStack Query
- Recharts (графики)
- Lucide React (иконки)
- TailwindCSS

### DevOps
- Docker & Docker Compose
- Nginx (reverse proxy)
- PostgreSQL 16
- Multi-stage builds для оптимизации

## 📚 Документация

- [🚀 Быстрый старт с Docker](./DOCKER_QUICK_START.md)
- [🪟 Запуск на Windows](./WINDOWS_DOCKER_GUIDE.md)
- [📖 Полная инструкция по деплою](./DOCKER_DEPLOYMENT.md)
- [🔐 Руководство по активации](./ACTIVATION_GUIDE.md)
- [⚡ Быстрый старт (без Docker)](./QUICK_START.md)
- [✨ Новые функции](./NEW_FEATURES_README.md)

## 🔐 Безопасность

### Для production обязательно:

1. ✅ Измените `POSTGRES_PASSWORD` в `.env`
2. ✅ Измените `JWT_SECRET_KEY` (минимум 64 символа)
3. ✅ Измените `ACTIVATION_KEY` на уникальный
4. ✅ Настройте HTTPS/SSL
5. ✅ Настройте firewall (разрешите только 80, 443)
6. ✅ Закройте порт PostgreSQL (5432)
7. ✅ Регулярно делайте бэкапы БД

## 📊 Мониторинг

```bash
# Логи всех сервисов
docker-compose logs -f

# Статистика контейнеров
docker stats

# Проверка здоровья
docker-compose ps
```

## 🔄 Обновление

```bash
# Получить последние изменения
git pull origin main

# Пересобрать и перезапустить
docker-compose up -d --build

# Проверить логи
docker-compose logs -f
```

## 💾 Резервное копирование

```bash
# Создать бэкап БД
docker-compose exec postgres pg_dump -U postgres detailing_database > backup.sql

# Восстановить из бэкапа
docker-compose exec -T postgres psql -U postgres detailing_database < backup.sql
```

## 🐛 Troubleshooting

### Порт 80 занят

```yaml
# В docker-compose.yml измените:
frontend:
  ports:
    - "8080:80"  # Вместо 80:80
```

### База данных не инициализируется

```bash
# Удалите volume и пересоздайте
docker-compose down -v
docker-compose up -d
```

### Проблемы с подключением

```bash
# Проверьте логи
docker-compose logs backend
docker-compose logs postgres

# Проверьте сеть
docker network inspect detailing_detailing-network
```

## 📈 Масштабирование

```bash
# Запустить несколько экземпляров backend
docker-compose up -d --scale backend=3
```

Для этого потребуется настроить load balancer.

## 🌐 Примеры использования

### Локальная разработка
```bash
# Запустить только БД
docker-compose up -d postgres

# Backend и Frontend запустить локально
cd Detailing.Api && dotnet run
cd Detailing.Frontend && npm run dev
```

### Production
```bash
# Запустить всё
docker-compose up -d

# Проверить статус
docker-compose ps

# Просмотреть логи
docker-compose logs -f
```

## 📝 Переменные окружения

Создайте `.env` файл из `.env.example`:

```env
# PostgreSQL
POSTGRES_PASSWORD=ваш_безопасный_пароль

# JWT
JWT_SECRET_KEY=ваш_очень_длинный_секретный_ключ_минимум_64_символа
```

## 🤝 Вклад в проект

1. Fork репозиторий
2. Создайте feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit изменения (`git commit -m 'Add some AmazingFeature'`)
4. Push в branch (`git push origin feature/AmazingFeature`)
5. Откройте Pull Request

## 📄 Лицензия

Этот проект создан для внутреннего использования.

## 📞 Контакты

При возникновении проблем создайте Issue в репозитории.

---

**Сделано с ❤️ для эффективного управления детейлинг-центром**
