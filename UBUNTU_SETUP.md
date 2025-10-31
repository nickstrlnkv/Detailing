# 🚀 Развертывание на Ubuntu Server

Пошаговая инструкция для развертывания приложения Detailing на чистом Ubuntu сервере.

## Шаг 1: Подключение к серверу

```bash
ssh root@your-server-ip
# или
ssh username@your-server-ip
```

## Шаг 2: Обновление системы

```bash
sudo apt update
sudo apt upgrade -y
```

## Шаг 3: Установка Docker

```bash
# Установка необходимых пакетов
sudo apt install -y ca-certificates curl gnupg lsb-release

# Добавление официального GPG ключа Docker
sudo mkdir -p /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg

# Добавление репозитория Docker
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# Установка Docker
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# Проверка установки
sudo docker --version
sudo docker compose version
```

## Шаг 4: Настройка Docker (опционально)

```bash
# Добавить текущего пользователя в группу docker (чтобы не использовать sudo)
sudo usermod -aG docker $USER

# Применить изменения (или перелогиниться)
newgrp docker

# Проверка
docker ps
```

## Шаг 5: Установка Git

```bash
sudo apt install -y git
```

## Шаг 6: Клонирование репозитория

```bash
# Перейти в домашнюю директорию
cd ~

# Клонировать репозиторий
git clone https://github.com/your-username/Detailing.git
# или используйте SSH если настроен
# git clone git@github.com:your-username/Detailing.git

# Перейти в директорию проекта
cd Detailing
```

## Шаг 7: Настройка переменных окружения

```bash
# Скопировать пример конфигурации
cp .env.example .env

# Отредактировать файл
nano .env
```

**Обязательно измените следующие значения:**

```env
# PostgreSQL Configuration
POSTGRES_PASSWORD=ваш_безопасный_пароль_БД_минимум_16_символов

# JWT Configuration (минимум 64 символа)
JWT_SECRET_KEY=ваш_очень_длинный_и_безопасный_секретный_ключ_для_JWT_токенов_минимум_64_символа

# Activation Key (минимум 20 символов)
ACTIVATION_KEY=ваш_уникальный_ключ_активации_программы_минимум_20_символов
```

Сохраните файл: `Ctrl+O`, `Enter`, `Ctrl+X`

## Шаг 8: Настройка Firewall

```bash
# Установка UFW (если не установлен)
sudo apt install -y ufw

# Разрешить SSH (ВАЖНО! Сделайте это первым)
sudo ufw allow 22/tcp

# Разрешить HTTP
sudo ufw allow 80/tcp

# Разрешить HTTPS (для будущего использования)
sudo ufw allow 443/tcp

# Включить firewall
sudo ufw enable

# Проверить статус
sudo ufw status
```

## Шаг 9: Запуск приложения

```bash
# Убедитесь, что вы в директории проекта
cd ~/Detailing

# Запустить все контейнеры
docker compose up -d

# Проверить статус
docker compose ps
```

Вы должны увидеть 3 контейнера в статусе "Up":
- detailing-postgres
- detailing-backend
- detailing-frontend

## Шаг 10: Проверка работы

```bash
# Проверить логи
docker compose logs -f

# Или логи конкретного сервиса
docker compose logs -f backend
docker compose logs -f frontend
docker compose logs -f postgres
```

Откройте браузер и перейдите:
- **Frontend**: `http://your-server-ip`
- **Backend API**: `http://your-server-ip/api`

## 🔧 Полезные команды

### Просмотр статуса

```bash
# Статус контейнеров
docker compose ps

# Использование ресурсов
docker stats

# Логи в реальном времени
docker compose logs -f
```

### Перезапуск

```bash
# Перезапустить все
docker compose restart

# Перезапустить конкретный сервис
docker compose restart backend
```

### Обновление приложения

```bash
# Получить последние изменения
git pull origin main

# Пересобрать и перезапустить
docker compose up -d --build

# Проверить логи
docker compose logs -f
```

### Остановка

```bash
# Остановить контейнеры
docker compose stop

# Остановить и удалить контейнеры (данные БД сохранятся)
docker compose down
```

## 🐛 Решение проблем

### Порт 80 занят

Проверьте, что порт свободен:

```bash
sudo lsof -i :80
# или
sudo netstat -tulpn | grep :80
```

Если порт занят Apache или Nginx:

```bash
# Остановить Apache
sudo systemctl stop apache2
sudo systemctl disable apache2

# Или остановить Nginx
sudo systemctl stop nginx
sudo systemctl disable nginx
```

### Контейнер не запускается

```bash
# Проверить логи
docker compose logs backend

# Пересоздать контейнеры
docker compose down
docker compose up -d
```

### Проблемы с правами Docker

```bash
# Добавить пользователя в группу docker
sudo usermod -aG docker $USER

# Перелогиниться
exit
# Подключиться снова
ssh username@your-server-ip
```

## 🔒 Безопасность для Production

### 1. Закрыть порт PostgreSQL

Отредактируйте `docker-compose.yml`:

```bash
nano docker-compose.yml
```

Закомментируйте строки:

```yaml
postgres:
  # ports:
  #   - "5432:5432"
```

Перезапустите:

```bash
docker compose up -d
```

### 2. Настроить автоматические обновления безопасности

```bash
sudo apt install -y unattended-upgrades
sudo dpkg-reconfigure -plow unattended-upgrades
```

### 3. Настроить регулярные бэкапы

Создайте скрипт бэкапа:

```bash
nano ~/backup.sh
```

Содержимое:

```bash
#!/bin/bash
BACKUP_DIR=~/backups
mkdir -p $BACKUP_DIR
cd ~/Detailing
docker compose exec -T postgres pg_dump -U postgres detailing_database | gzip > $BACKUP_DIR/backup_$(date +%Y%m%d_%H%M%S).sql.gz

# Удалить бэкапы старше 7 дней
find $BACKUP_DIR -name "backup_*.sql.gz" -mtime +7 -delete
```

Сделайте исполняемым:

```bash
chmod +x ~/backup.sh
```

Добавьте в cron (ежедневно в 2:00):

```bash
crontab -e
```

Добавьте строку:

```
0 2 * * * /home/your-username/backup.sh
```

## 📊 Мониторинг

### Установка htop для мониторинга ресурсов

```bash
sudo apt install -y htop
htop
```

### Проверка дискового пространства

```bash
df -h
docker system df
```

### Очистка неиспользуемых образов

```bash
docker image prune -a
docker system prune -a
```

## 🌐 Настройка домена (опционально)

### 1. Настройте DNS

В панели управления вашего регистратора доменов добавьте A-запись:

```
Type: A
Name: @
Value: your-server-ip
TTL: 3600
```

### 2. Установите Certbot для SSL

```bash
sudo apt install -y certbot python3-certbot-nginx

# Получить сертификат
sudo certbot certonly --standalone -d yourdomain.com -d www.yourdomain.com
```

### 3. Настройте Nginx с SSL

Это потребует дополнительной конфигурации. См. `DOCKER_DEPLOYMENT.md` для деталей.

## ✅ Чеклист развертывания

- [ ] Ubuntu сервер обновлен
- [ ] Docker и Docker Compose установлены
- [ ] Git установлен
- [ ] Репозиторий склонирован
- [ ] Файл `.env` создан и настроен
- [ ] Firewall настроен (порты 22, 80, 443)
- [ ] Приложение запущено (`docker compose up -d`)
- [ ] Все контейнеры работают (`docker compose ps`)
- [ ] Приложение доступно через браузер
- [ ] Порт PostgreSQL закрыт (для production)
- [ ] Настроены регулярные бэкапы
- [ ] Проверены логи на ошибки

## 📞 Дополнительная помощь

Полная документация доступна в файле `DOCKER_DEPLOYMENT.md`.

---

**Готово!** Ваше приложение развернуто на Ubuntu сервере. 🎉
