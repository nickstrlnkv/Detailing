# 🐳 Деплой приложения Detailing с помощью Docker

Это руководство поможет вам развернуть приложение на любом сервере с Docker.

## 📋 Требования

- **Docker** версии 20.10 или выше
- **Docker Compose** версии 2.0 или выше
- Минимум **2GB RAM** и **10GB** свободного места на диске
- Открытые порты: **80** (HTTP), **443** (HTTPS - опционально)

## 🚀 Быстрый старт

### 1. Клонируйте репозиторий на сервер

```bash
git clone <your-repo-url>
cd Detailing
```

### 2. Настройте переменные окружения

```bash
# Скопируйте файл с примером
cp .env.example .env

# Отредактируйте .env файл
nano .env
```

**Важно!** Измените следующие значения для production:

```env
# PostgreSQL Configuration
POSTGRES_PASSWORD=ваш_безопасный_пароль_для_БД

# JWT Configuration (минимум 64 символа)
JWT_SECRET_KEY=ваш_очень_длинный_и_безопасный_секретный_ключ_для_JWT_токенов

# Activation Key (минимум 20 символов)
ACTIVATION_KEY=ваш_уникальный_ключ_активации_программы
```

### 3. Запустите приложение

```bash
# Соберите и запустите все контейнеры
docker-compose up -d

# Проверьте статус контейнеров
docker-compose ps
```

### 4. Проверьте работу

Откройте браузер и перейдите по адресу:
- **Frontend**: http://your-server-ip
- **Backend API**: http://your-server-ip/api

## 📦 Структура контейнеров

Приложение состоит из 3 контейнеров:

1. **postgres** - База данных PostgreSQL 16
   - Порт: 5432
   - Volume: `postgres_data` (постоянное хранилище)

2. **backend** - .NET 8.0 API
   - Внутренний порт: 80
   - Доступен через Nginx proxy

3. **frontend** - React + Vite + Nginx
   - Порт: 80 (внешний)
   - Проксирует `/api` запросы на backend

## 🔧 Управление контейнерами

### Просмотр логов

```bash
# Все контейнеры
docker-compose logs -f

# Только backend
docker-compose logs -f backend

# Только frontend
docker-compose logs -f frontend

# Только база данных
docker-compose logs -f postgres
```

### Перезапуск сервисов

```bash
# Перезапустить все
docker-compose restart

# Перезапустить конкретный сервис
docker-compose restart backend
docker-compose restart frontend
```

### Остановка и удаление

```bash
# Остановить контейнеры
docker-compose stop

# Остановить и удалить контейнеры (данные БД сохранятся)
docker-compose down

# Удалить контейнеры И данные БД (ОСТОРОЖНО!)
docker-compose down -v
```

## 🔄 Обновление приложения

### Обновление кода

```bash
# 1. Получите последние изменения
git pull origin main

# 2. Пересоберите и перезапустите контейнеры
docker-compose up -d --build

# 3. Проверьте логи
docker-compose logs -f
```

### Обновление только Backend

```bash
docker-compose up -d --build --no-deps backend
```

### Обновление только Frontend

```bash
docker-compose up -d --build --no-deps frontend
```

## 💾 Резервное копирование базы данных

### Создание бэкапа

```bash
# Создать дамп БД
docker-compose exec postgres pg_dump -U postgres detailing_database > backup_$(date +%Y%m%d_%H%M%S).sql

# Или с сжатием
docker-compose exec postgres pg_dump -U postgres detailing_database | gzip > backup_$(date +%Y%m%d_%H%M%S).sql.gz
```

### Восстановление из бэкапа

```bash
# Из обычного дампа
docker-compose exec -T postgres psql -U postgres detailing_database < backup.sql

# Из сжатого дампа
gunzip -c backup.sql.gz | docker-compose exec -T postgres psql -U postgres detailing_database
```

## 🔒 Настройка HTTPS (SSL/TLS)

Для production рекомендуется использовать HTTPS. Есть несколько вариантов:

### Вариант 1: Nginx Reverse Proxy с Let's Encrypt

Создайте отдельный Nginx контейнер с Certbot:

```yaml
# Добавьте в docker-compose.yml
  nginx-proxy:
    image: nginx:alpine
    ports:
      - "443:443"
      - "80:80"
    volumes:
      - ./nginx-proxy.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - frontend
```

### Вариант 2: Cloudflare или другой CDN

Используйте Cloudflare для автоматического SSL и защиты от DDoS.

## 🐛 Troubleshooting

### Контейнер не запускается

```bash
# Проверьте логи
docker-compose logs backend

# Проверьте статус
docker-compose ps
```

### База данных не инициализируется

```bash
# Удалите volume и пересоздайте
docker-compose down -v
docker-compose up -d
```

### Ошибка подключения к БД

Проверьте:
1. Контейнер postgres запущен: `docker-compose ps postgres`
2. Переменные окружения в `.env` корректны
3. Backend ждет готовности БД (healthcheck)

### Frontend не может подключиться к API

Проверьте:
1. Backend контейнер запущен: `docker-compose ps backend`
2. Nginx правильно проксирует `/api` запросы
3. Откройте DevTools браузера и проверьте Network tab

### Порт 80 уже занят

Измените порт в `docker-compose.yml`:

```yaml
frontend:
  ports:
    - "8080:80"  # Вместо 80:80
```

### Ошибки 400 в логах Nginx (HTTPS на HTTP порт)

Если вы видите ошибки вида:
```
"\x16\x03\x01..." 400 157 "-" "-" "-"
```

Это **нормально** - это боты/сканеры пытаются подключиться по HTTPS к HTTP порту. Эти ошибки можно игнорировать, они не влияют на работу приложения.

Чтобы скрыть эти ошибки в логах, добавьте в `nginx.conf`:

```nginx
server {
    listen 80;
    
    # Игнорировать SSL ошибки в логах
    error_log /var/log/nginx/error.log crit;
    
    # ... остальная конфигурация
}
```

## 📊 Мониторинг

### Использование ресурсов

```bash
# Статистика контейнеров
docker stats

# Использование дискового пространства
docker system df
```

### Health checks

```bash
# Проверка здоровья контейнеров
docker-compose ps

# Ручная проверка
curl http://localhost/api/health
```

## 🔐 Безопасность

### Рекомендации для production:

1. **Измените все пароли** в `.env` файле
2. **Используйте HTTPS** (SSL/TLS)
3. **Настройте firewall** (разрешите только 80, 443 порты)
4. **Регулярно обновляйте** Docker образы
5. **Делайте бэкапы** базы данных
6. **Ограничьте доступ** к PostgreSQL порту (5432)
7. **Используйте Docker secrets** для чувствительных данных

### Закрыть порт PostgreSQL

В `docker-compose.yml` удалите или закомментируйте:

```yaml
postgres:
  # ports:
  #   - "5432:5432"  # Закомментируйте эту строку
```

## 🌐 Настройка домена

### 1. Настройте DNS

Добавьте A-запись, указывающую на IP вашего сервера:

```
A    @    your-server-ip
A    www  your-server-ip
```

### 2. Обновите Nginx конфигурацию

В `Detailing.Frontend/nginx.conf` измените `server_name`:

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    # ...
}
```

### 3. Пересоберите frontend

```bash
docker-compose up -d --build frontend
```

## 📈 Масштабирование

### Горизонтальное масштабирование Backend

```bash
# Запустить несколько экземпляров backend
docker-compose up -d --scale backend=3
```

Для этого потребуется настроить load balancer (например, Nginx или HAProxy).

## 📞 Поддержка

При возникновении проблем:

1. Проверьте логи: `docker-compose logs -f`
2. Проверьте статус: `docker-compose ps`
3. Проверьте переменные окружения в `.env`
4. Убедитесь, что все порты свободны

## 📝 Дополнительные команды

```bash
# Войти в контейнер
docker-compose exec backend bash
docker-compose exec postgres psql -U postgres detailing_database

# Очистить неиспользуемые образы
docker image prune -a

# Очистить всё (ОСТОРОЖНО!)
docker system prune -a --volumes

# Экспорт/импорт образов
docker save detailing-backend > backend.tar
docker load < backend.tar
```

## ✅ Чеклист перед production

- [ ] Изменены все пароли в `.env`
- [ ] Изменен `ACTIVATION_KEY` на уникальный
- [ ] Настроен HTTPS (SSL/TLS)
- [ ] Настроен firewall
- [ ] Закрыт порт PostgreSQL (5432)
- [ ] Настроены регулярные бэкапы
- [ ] Настроен мониторинг
- [ ] Протестирована работа приложения
- [ ] Настроен домен и DNS
- [ ] Проверены логи на ошибки
- [ ] Проверена активация приложения

---

**Готово!** Ваше приложение развернуто и готово к использованию. 🎉
